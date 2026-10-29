"""Compliance report, Fairlearn bias auditing, and faithfulness verification schemas."""

from datetime import datetime, timezone
from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field
from data.schemas.risk import DecisionRecommendation


class ReviewerAction(str, Enum):
    CONFIRM_APPROVE = "CONFIRM_APPROVE"
    CONFIRM_DECLINE = "CONFIRM_DECLINE"
    OVERRIDE_APPROVE = "OVERRIDE_APPROVE"
    OVERRIDE_DECLINE = "OVERRIDE_DECLINE"
    REQUEST_MORE_INFO = "REQUEST_MORE_INFO"


class ReviewDecision(BaseModel):
    application_id: str
    reviewer_id: str
    action: ReviewerAction
    justification_notes: str = Field(..., min_length=10)
    reviewed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ClaimVerification(BaseModel):
    claim_id: str
    claim_text: str
    claim_type: str = Field(..., description="NUMERIC, DIRECTIONAL, REASONING")
    is_faithful_to_shap: bool
    is_faithful_to_features: bool
    verification_evidence: str


class UnderwritingReport(BaseModel):
    application_id: str
    model_version: str
    executive_summary: str
    document_verification_summary: str
    financial_capacity_analysis: str
    key_positive_factors: List[str]
    key_risk_factors: List[str]
    fraud_and_integrity_findings: str
    recommended_action: DecisionRecommendation
    all_claims_verified: bool = True
    verified_claims: List[ClaimVerification] = Field(default_factory=list)
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FairlearnGroupMetrics(BaseModel):
    group_name: str
    selection_rate: float
    true_positive_rate: float
    false_positive_rate: float
    sample_count: int


class FairlearnAuditCard(BaseModel):
    model_version: str
    sensitive_attribute: str
    demographic_parity_difference: float
    equalized_odds_difference: float
    equal_opportunity_difference: float
    selection_rate_ratio: float = Field(..., description="Four-fifths rule threshold is >= 0.80")
    passes_disparate_impact_screen: bool
    group_metrics: Dict[str, FairlearnGroupMetrics] = Field(default_factory=dict)
    mitigation_strategy_applied: Optional[str] = None
    audited_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

