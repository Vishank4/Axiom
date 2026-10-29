"""Tests for compliance reporting, Fairlearn bias auditing, faithfulness verification, and what-if simulation."""

import unittest
from data.generators.persona_generator import PersonaGenerator
from data.generators.transaction_generator import TransactionGenerator
from data.schemas.fraud import FraudAssessment
from data.schemas.risk import (
    DecisionRecommendation,
    FactorDirection,
    ReasonCode,
    RiskBand,
    RiskScoringResult,
    SHAPFactor,
)
from services.advisory.what_if_simulator import ScenarioSimulationRequest, WhatIfSimulator
from services.compliance.fairness_auditor import FairnessAuditor
from services.compliance.faithfulness_verifier import FaithfulnessVerifier
from services.compliance.report_generator import UnderwritingReportGenerator
from services.features.feature_builder import FeatureBuilder
from services.risk.evaluator import RiskScoringEvaluator


class TestComplianceAndAdvisoryServices(unittest.TestCase):

    def setUp(self):
        self.p_gen = PersonaGenerator(seed=88)
        self.t_gen = TransactionGenerator(seed=88)
        self.fb = FeatureBuilder()
        self.risk_eval = RiskScoringEvaluator()
        self.report_gen = UnderwritingReportGenerator()
        self.verifier = FaithfulnessVerifier()
        self.simulator = WhatIfSimulator(self.risk_eval)
        self.auditor = FairnessAuditor(self.risk_eval)

    def test_fairness_auditor(self):
        audit_card = self.auditor.audit_dataset(
            dataset_path="data/generated/test/test_dataset.json",
            sensitive_attribute="gender"
        )
        self.assertIn("MALE", audit_card.group_metrics)
        self.assertIn("FEMALE", audit_card.group_metrics)
        self.assertGreaterEqual(audit_card.selection_rate_ratio, 0.0)
        self.assertLessEqual(audit_card.demographic_parity_difference, 1.0)

    def test_faithfulness_verifier_catches_contradiction(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=180)
        f_vec = self.fb.build_feature_vector(profile, txs, recon)
        
        # Artificial risk result where average_bank_balance_abb WORSENS credit
        mock_risk = RiskScoringResult(
            application_id=profile.applicant_id,
            model_name="mock",
            model_version="v1",
            calibrated_probability_of_default=0.45,
            credit_score_equivalent=520,
            risk_band=RiskBand.TIER_3_BORDERLINE,
            recommendation=DecisionRecommendation.REFER_TO_HUMAN if hasattr(RiskBand, "REFER_TO_HUMAN") else "REFER_TO_HUMAN",
            uncertainty_conformal_range=[0.35, 0.55],
            top_shap_factors=[
                SHAPFactor(
                    feature_name="average_bank_balance_abb",
                    feature_display_name="Average Daily Bank Balance",
                    feature_value=5000.0,
                    shap_value=0.25,
                    direction=FactorDirection.WORSENS_CREDIT,
                    plain_language_explanation="Low balance raises risk."
                )
            ]
        )

        # Contradictory narrative claiming average balance is a strong positive
        bad_narrative = ["The applicant has a strong, healthy average daily balance supporting their profile."]
        passed, claims = self.verifier.verify_narrative_claims(bad_narrative, f_vec, mock_risk)
        self.assertFalse(passed)
        self.assertFalse(claims[0].is_faithful_to_shap)

    def test_underwriting_report_generation(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=180)
        f_vec = self.fb.build_feature_vector(profile, txs, recon)
        risk_res = self.risk_eval.evaluate(f_vec)
        fraud_mock = FraudAssessment(
            application_id=profile.applicant_id,
            overall_fraud_score=0.08,
            hard_block_triggered=False
        )

        report = self.report_gen.generate_report(profile, f_vec, risk_res, fraud_mock)
        self.assertTrue(report.all_claims_verified)
        self.assertGreater(len(report.executive_summary), 20)
        self.assertGreater(len(report.verified_claims), 0)

    def test_what_if_simulator(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=180)
        f_vec = self.fb.build_feature_vector(profile, txs, recon)

        scenario = ScenarioSimulationRequest(
            average_bank_balance_delta=30000.0,
            monthly_obligation_reduction_pct=0.40
        )
        sim_res = self.simulator.simulate(f_vec, scenario)
        
        self.assertGreater(len(sim_res.actionable_guidance), 15)
        # Monotonicity check: increasing ABB and reducing DTI should not worsen credit
        self.assertLessEqual(sim_res.simulated_pd, sim_res.original_pd + 0.01)


if __name__ == "__main__":
    unittest.main()
