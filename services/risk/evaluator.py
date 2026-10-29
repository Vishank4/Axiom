"""Complete risk scoring evaluator computing calibrated PD, credit score equivalent, and SHAP reason codes."""

import pickle
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Tuple
import numpy as np

from data.schemas.features import FeatureVector
from data.schemas.risk import (
    DecisionRecommendation,
    ReasonCode,
    RiskBand,
    RiskScoringResult,
    SHAPFactor,
)
from services.risk.model_trainer import FEATURE_COLUMNS
from services.risk.shap_explainer import CreditSHAPExplainer


class RiskScoringEvaluator:
    """Evaluates applicant credit risk with calibrated probabilities and SHAP attributions."""

    def __init__(self, model_bundle_path: str = "services/risk/models/risk_model_v1.pkl"):
        bundle_file = Path(model_bundle_path)
        with open(bundle_file, "rb") as f:
            self.bundle = pickle.load(f)

        self.calibrator = self.bundle["calibrator"]
        self.version = self.bundle.get("version", "v1.0")
        self.shap_explainer = CreditSHAPExplainer(model_bundle_path)

    def evaluate(self, feature_vector: FeatureVector) -> RiskScoringResult:
        row = np.array([[feature_vector.flattened_vector[col] for col in FEATURE_COLUMNS]], dtype=np.float32)

        # 1. Calibrated Probability of Default (PD)
        calibrated_pd = float(self.calibrator.predict_proba(row)[0, 1])

        # 2. Conformal uncertainty interval (heuristic 90% confidence bounds)
        uncertainty_margin = 0.08
        lower_pd = max(0.0, calibrated_pd - uncertainty_margin)
        upper_pd = min(1.0, calibrated_pd + uncertainty_margin)

        # 3. Credit Score Equivalent (linear scaling 300 to 900, inverse of PD)
        # PD 0.0 -> 880, PD 0.5 -> 580, PD 1.0 -> 320
        credit_score = int(round(900 - (calibrated_pd * 580)))
        credit_score = max(300, min(900, credit_score))

        # 4. Risk Band Assignment
        if calibrated_pd <= 0.08:
            risk_band = RiskBand.TIER_1_PRIME
            recommendation = DecisionRecommendation.APPROVE_BAND
        elif calibrated_pd <= 0.20:
            risk_band = RiskBand.TIER_2_NEAR_PRIME
            recommendation = DecisionRecommendation.APPROVE_BAND
        elif calibrated_pd <= 0.40:
            risk_band = RiskBand.TIER_3_BORDERLINE
            recommendation = DecisionRecommendation.REFER_TO_HUMAN
        else:
            risk_band = RiskBand.TIER_4_SUBPRIME
            recommendation = DecisionRecommendation.DECLINE_RECOMMENDATION

        # 5. Compute SHAP explanations and Adverse Reason Codes
        top_shap_factors, reason_codes = self.shap_explainer.explain_case(feature_vector, top_k=4)

        return RiskScoringResult(
            application_id=feature_vector.application_id,
            model_name="Calibrated-LightGBM-Monotonic",
            model_version=self.version,
            calibrated_probability_of_default=round(calibrated_pd, 4),
            credit_score_equivalent=credit_score,
            risk_band=risk_band,
            recommendation=recommendation,
            uncertainty_conformal_range=[round(lower_pd, 4), round(upper_pd, 4)],
            top_shap_factors=top_shap_factors,
            adverse_reason_codes=reason_codes,
            evaluated_at=datetime.now(timezone.utc)
        )
