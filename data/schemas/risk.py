"""Credit risk scoring, SHAP attributions, and reason code schemas."""

from datetime import datetime, timezone
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class RiskBand(str, Enum):
    TIER_1_PRIME = "TIER_1_PRIME"          # Calibrated PD <= 0.05
    TIER_2_NEAR_PRIME = "TIER_2_NEAR_PRIME" # 0.05 < Calibrated PD <= 0.15
    TIER_3_BORDERLINE = "TIER_3_BORDERLINE" # 0.15 < Calibrated PD <= 0.30
    TIER_4_SUBPRIME = "TIER_4_SUBPRIME"     # Calibrated PD > 0.30


class DecisionRecommendation(str, Enum):
    APPROVE_BAND = "APPROVE_BAND"
    REFER_TO_HUMAN = "REFER_TO_HUMAN"
    DECLINE_RECOMMENDATION = "DECLINE_RECOMMENDATION"


class FactorDirection(str, Enum):
    IMPROVES_CREDIT = "IMPROVES_CREDIT"  # Lowers default probability
    WORSENS_CREDIT = "WORSENS_CREDIT"    # Raises default probability


class SHAPFactor(BaseModel):
    feature_name: str
    feature_display_name: str
    feature_value: float
    shap_value: float = Field(..., description="Log-odds or probability contribution")
    direction: FactorDirection
    plain_language_explanation: str


class ReasonCode(BaseModel):
    code: str = Field(..., description="e.g. RC_HIGH_INFLOW_VOLATILITY")
    rank: int = Field(..., ge=1, le=5)
    title: str
    description: str
    associated_feature: str
    feature_value_observed: float
    benchmark_threshold: Optional[float] = None


class RiskScoringResult(BaseModel):
    application_id: str
    model_name: str
    model_version: str
    calibrated_probability_of_default: float = Field(..., ge=0.0, le=1.0)
    credit_score_equivalent: int = Field(..., ge=300, le=900, description="Scaled 300-900 score")
    risk_band: RiskBand
    recommendation: DecisionRecommendation
    uncertainty_conformal_range: List[float] = Field(
        ..., min_length=2, max_length=2, 
        description="[lower_pd, upper_pd] with 90% confidence"
    )
    top_shap_factors: List[SHAPFactor] = Field(default_factory=list)
    adverse_reason_codes: List[ReasonCode] = Field(default_factory=list)
    evaluated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
