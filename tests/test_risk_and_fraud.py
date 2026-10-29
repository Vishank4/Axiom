"""Tests for document validation, forensics, fraud evaluation, and risk scoring."""

import unittest
from datetime import date
from data.generators.persona_generator import PersonaGenerator
from data.generators.transaction_generator import TransactionGenerator
from data.schemas.document import DocumentMetadata
from data.schemas.transactions import TransactionDirection, TransactionEntry
from services.document_intelligence.forensics import DocumentForensics
from services.document_intelligence.validator import LedgerReconciliationValidator
from services.features.feature_builder import FeatureBuilder
from services.fraud.evaluator import FraudEvaluator
from services.risk.evaluator import RiskScoringEvaluator


class TestRiskAndFraudServices(unittest.TestCase):

    def setUp(self):
        self.p_gen = PersonaGenerator(seed=77)
        self.t_gen = TransactionGenerator(seed=77)
        self.validator = LedgerReconciliationValidator()
        self.forensics = DocumentForensics()
        self.fraud_evaluator = FraudEvaluator()
        self.feature_builder = FeatureBuilder()
        self.risk_evaluator = RiskScoringEvaluator()

    def test_ledger_validator_catches_tampered_chain(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=30)
        
        # Valid statement passes
        res_valid = self.validator.validate_statement_ledger(
            transactions=txs,
            stated_opening_balance=recon.opening_balance,
            stated_closing_balance=recon.closing_balance
        )
        self.assertTrue(res_valid.is_arithmetically_valid)

        # Alter an intermediate running balance
        txs[1].balance_after += 500.0
        res_invalid = self.validator.validate_statement_ledger(
            transactions=txs,
            stated_opening_balance=recon.opening_balance,
            stated_closing_balance=recon.closing_balance
        )
        self.assertFalse(res_invalid.is_arithmetically_valid)

    def test_forensics_catches_unauthorized_producer(self):
        meta = DocumentMetadata(
            filename="statement.pdf",
            file_size_bytes=100_000,
            mime_type="application/pdf",
            sha256_hash="abc123hash",
            pdf_producer="Canva Online PDF Designer v2.0"
        )
        audit, flags = self.forensics.inspect_metadata(meta, application_id="APP-001")
        self.assertTrue(audit.is_producer_suspicious)
        self.assertTrue(any(f.flag_type.value == "METADATA_TAMPERED" for f in flags))

    def test_fraud_evaluator_clean_case(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=60)
        
        assessment = self.fraud_evaluator.assess_case(
            applicant=profile,
            transactions=txs,
            reconciliation=recon,
            document_audits=[]
        )
        self.assertLess(assessment.overall_fraud_score, 0.40)
        self.assertFalse(assessment.hard_block_triggered)

    def test_risk_scoring_evaluator_complete_flow(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=180)
        f_vec = self.feature_builder.build_feature_vector(profile, txs, recon)
        
        result = self.risk_evaluator.evaluate(f_vec)
        
        self.assertGreaterEqual(result.calibrated_probability_of_default, 0.0)
        self.assertLessEqual(result.calibrated_probability_of_default, 1.0)
        self.assertGreaterEqual(result.credit_score_equivalent, 300)
        self.assertLessEqual(result.credit_score_equivalent, 900)
        self.assertIn(result.risk_band.value, ["TIER_1_PRIME", "TIER_2_NEAR_PRIME", "TIER_3_BORDERLINE", "TIER_4_SUBPRIME"])
        self.assertGreater(len(result.top_shap_factors), 0)
        
        # Verify reason codes structure if adverse factors exist
        for rc in result.adverse_reason_codes:
            self.assertTrue(rc.code.startswith("RC_"))
            self.assertGreater(len(rc.description), 10)


if __name__ == "__main__":
    unittest.main()
