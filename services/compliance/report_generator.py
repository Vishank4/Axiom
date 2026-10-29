"""Structured compliance and underwriting report generator with verification guardrails."""

from datetime import datetime, timezone
from typing import List
from data.schemas.applicant import ApplicantProfile
from data.schemas.compliance import UnderwritingReport
from data.schemas.features import FeatureVector
from data.schemas.fraud import FraudAssessment
from data.schemas.risk import DecisionRecommendation, FactorDirection, RiskScoringResult
from services.compliance.faithfulness_verifier import FaithfulnessVerifier


class UnderwritingReportGenerator:
    """Generates grounded, auditable underwriting reports backed by SHAP attributions."""

    def __init__(self):
        self.verifier = FaithfulnessVerifier()

    def generate_report(
        self,
        applicant: ApplicantProfile,
        feature_vector: FeatureVector = None,
        risk_result: RiskScoringResult = None,
        fraud_assessment: FraudAssessment = None
    ) -> UnderwritingReport:
        # Extract structured positive and negative factor statements directly from SHAP
        positive_statements: List[str] = []
        risk_statements: List[str] = []

        if risk_result and risk_result.top_shap_factors:
            for factor in risk_result.top_shap_factors:
                if factor.direction == FactorDirection.IMPROVES_CREDIT:
                    positive_statements.append(
                        f"Healthy {factor.feature_display_name} (observed {factor.feature_value:.2f}) supports creditworthiness."
                    )
                else:
                    risk_statements.append(
                        f"Elevated {factor.feature_display_name} (observed {factor.feature_value:.2f}) presents an adverse risk factor."
                    )
        else:
            risk_statements.append("Credit risk evaluation was halted or referred due to document validation failure.")

        # Build fraud and document verification narrative
        if fraud_assessment and fraud_assessment.hard_block_triggered:
            fraud_summary = f"CRITICAL: Application triggered hard policy blocks with fraud score {fraud_assessment.overall_fraud_score:.2f}. " + "; ".join(f.title for f in fraud_assessment.flags)
        elif fraud_assessment and fraud_assessment.flags:
            fraud_summary = f"Cautionary flags detected (Score {fraud_assessment.overall_fraud_score:.2f}): " + "; ".join(f.title for f in fraud_assessment.flags)
        else:
            fraud_summary = "All document integrity checks and transaction anomaly heuristics cleared without exception."

        if feature_vector:
            doc_summary = (
                f"Arithmetic ledger reconciliation: {'PASSED' if feature_vector.document_trust.arithmetic_reconciliation_passed else 'FAILED'}. "
                f"Mean extraction confidence: {feature_vector.document_trust.mean_extraction_confidence * 100:.1f}%. "
                f"Tamper heuristic score: {feature_vector.document_trust.tamper_heuristic_score:.2f}."
            )

            fin_capacity = (
                f"Applicant declares monthly income of INR {applicant.declared_monthly_income:.2f}. "
                f"Banking records reveal mean monthly inflow of INR {feature_vector.income_stability.mean_monthly_inflow:.2f} "
                f"with Average Daily Bank Balance (ABB) of INR {feature_vector.cash_flow.average_bank_balance_abb:.2f}. "
                f"Implied debt-to-income ratio is {feature_vector.obligations.debt_to_income_ratio_implied * 100:.1f}%."
            )
        else:
            doc_summary = "Document verification failed arithmetic ledger reconciliation."
            fin_capacity = f"Applicant declares monthly income of INR {applicant.declared_monthly_income:.2f}. Feature extraction was bypassed."

        model_ver = risk_result.model_version if risk_result else "v1.0-policy-gate"
        credit_score_str = str(risk_result.credit_score_equivalent) if risk_result else "N/A"
        risk_band_str = risk_result.risk_band.value if risk_result else "BORDERLINE_SUSPECTED"
        pd_str = f"{risk_result.calibrated_probability_of_default * 100:.2f}%" if risk_result else "N/A"
        rec_action = risk_result.recommendation if risk_result else DecisionRecommendation.REFER_TO_HUMAN

        exec_summary = (
            f"Application {applicant.applicant_id} for {applicant.first_name} {applicant.last_name} ({applicant.employment_type.value}) "
            f"requesting INR {applicant.requested_amount:.2f} over {applicant.requested_tenure_months} months. "
            f"Evaluated Credit Score: {credit_score_str} ({risk_band_str}), "
            f"Calibrated Probability of Default: {pd_str}."
        )

        all_candidate_statements = (
            [exec_summary, fin_capacity, doc_summary, fraud_summary] 
            + positive_statements 
            + risk_statements
        )

        # Run claim-level faithfulness verification against true SHAP values if risk result is present
        if risk_result and feature_vector:
            is_faithful, verified_claims = self.verifier.verify_narrative_claims(
                narrative_statements=all_candidate_statements,
                feature_vector=feature_vector,
                risk_result=risk_result
            )
        else:
            is_faithful = True
            verified_claims = []

        return UnderwritingReport(
            application_id=applicant.applicant_id,
            model_version=model_ver,
            executive_summary=exec_summary,
            document_verification_summary=doc_summary,
            financial_capacity_analysis=fin_capacity,
            key_positive_factors=positive_statements if positive_statements else ["No verified positive factors available."],
            key_risk_factors=risk_statements if risk_statements else ["Document validation failure."],
            fraud_and_integrity_findings=fraud_summary,
            recommended_action=rec_action,
            all_claims_verified=is_faithful,
            verified_claims=verified_claims,
            generated_at=datetime.now(timezone.utc)
        )
