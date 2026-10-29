"""SHAP attribution explainer mapping feature attributions to plain-language reason codes."""

import pickle
from pathlib import Path
from typing import Dict, List, Tuple
import numpy as np
import shap

from data.schemas.features import FeatureVector
from data.schemas.risk import FactorDirection, ReasonCode, SHAPFactor
from services.risk.model_trainer import FEATURE_COLUMNS, MODEL_DIR
from services.risk.reason_catalog import map_feature_to_reason_code

DISPLAY_NAMES = {
    "average_bank_balance_abb": "Average Daily Bank Balance",
    "net_monthly_cash_flow": "Monthly Net Cash Flow",
    "minimum_recorded_balance": "Minimum Balance in Period",
    "zero_balance_days_count": "Zero-Balance Days",
    "outflow_to_inflow_ratio": "Spending-to-Inflow Ratio",
    "mean_monthly_inflow": "Mean Monthly Inflows",
    "inflow_coefficient_of_variation": "Income Inflow Volatility (CV)",
    "primary_income_share": "Concentration in Primary Income Source",
    "distinct_income_sources_count": "Distinct Inflow Sources",
    "salary_regularity_days_std": "Salary Payout Date Variance",
    "detected_monthly_emi_obligations": "Existing Recurring EMI Commitments",
    "debt_to_income_ratio_implied": "Implied Debt-to-Income (DTI)",
    "utility_bills_on_time_ratio": "On-Time Utility Payment Consistency",
    "rent_regularity_score": "Rent Regularity Track Record",
    "bounced_transactions_count": "Payment Return/Bounce Count",
    "min_balance_penalty_count": "Minimum Balance Penalty Charges",
    "round_tripping_transfer_ratio": "Suspicious Circular Transfer Ratio",
    "mean_extraction_confidence": "Document Extraction Confidence",
    "arithmetic_reconciliation_passed": "Document Arithmetic Integrity",
    "tamper_heuristic_score": "Document Integrity Risk Score",
    "applicant_age": "Applicant Age",
    "requested_amount_to_income_ratio": "Requested Loan to Monthly Income Ratio"
}


class CreditSHAPExplainer:
    """Computes exact Tree SHAP attributions and generates structured reason codes."""

    def __init__(self, model_bundle_path: str = "services/risk/models/risk_model_v1.pkl"):
        bundle_file = Path(model_bundle_path)
        if not bundle_file.exists():
            raise FileNotFoundError(f"Model bundle not found at {bundle_file}. Run model_trainer first.")

        with open(bundle_file, "rb") as f:
            self.bundle = pickle.load(f)

        self.base_model = self.bundle["base_model"]
        self.calibrator = self.bundle["calibrator"]
        self.feature_columns = self.bundle["feature_columns"]
        
        # Initialize SHAP TreeExplainer
        self.explainer = shap.TreeExplainer(self.base_model)

    def explain_case(
        self,
        feature_vector: FeatureVector,
        top_k: int = 5
    ) -> Tuple[List[SHAPFactor], List[ReasonCode]]:
        row = np.array([[feature_vector.flattened_vector[col] for col in self.feature_columns]], dtype=np.float32)
        
        # Calculate raw SHAP values
        shap_values = self.explainer.shap_values(row)
        
        # Handle binary classification output formats in shap
        if isinstance(shap_values, list) and len(shap_values) == 2:
            vals = shap_values[1][0] # Positive class (default)
        elif len(shap_values.shape) == 3:
            vals = shap_values[0, :, 1]
        else:
            vals = shap_values[0]

        factors: List[SHAPFactor] = []
        adverse_candidates: List[Tuple[str, float, float]] = [] # (feat, val, shap)

        for col, s_val in zip(self.feature_columns, vals):
            feat_val = feature_vector.flattened_vector[col]
            disp_name = DISPLAY_NAMES.get(col, col)
            
            # Positive SHAP value increases log-odds of default (worsens credit)
            direction = FactorDirection.WORSENS_CREDIT if s_val > 0 else FactorDirection.IMPROVES_CREDIT
            
            plain_desc = (
                f"{disp_name} (observed {feat_val:.2f}) elevates credit risk."
                if direction == FactorDirection.WORSENS_CREDIT
                else f"{disp_name} (observed {feat_val:.2f}) supports creditworthiness."
            )

            factors.append(SHAPFactor(
                feature_name=col,
                feature_display_name=disp_name,
                feature_value=round(float(feat_val), 2),
                shap_value=round(float(s_val), 4),
                direction=direction,
                plain_language_explanation=plain_desc
            ))

            if direction == FactorDirection.WORSENS_CREDIT:
                adverse_candidates.append((col, feat_val, float(s_val)))

        # Sort all factors by absolute SHAP impact
        factors.sort(key=lambda x: abs(x.shap_value), reverse=True)

        # Sort adverse candidates by largest positive SHAP (highest risk contributors)
        adverse_candidates.sort(key=lambda x: x[2], reverse=True)
        
        reason_codes: List[ReasonCode] = []
        rank = 1
        for col, val, _ in adverse_candidates[:top_k]:
            rc = map_feature_to_reason_code(col, val, rank=rank)
            if rc:
                reason_codes.append(rc)
                rank += 1

        return factors[:top_k], reason_codes
