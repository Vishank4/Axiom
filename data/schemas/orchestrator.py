"""Typed state schema for the LangGraph orchestration engine."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from data.schemas.applicant import ApplicantProfile, ApplicationStatus
from data.schemas.document import DocumentRecord
from data.schemas.transactions import StatementReconciliation, TransactionEntry
from data.schemas.features import FeatureVector
from data.schemas.risk import RiskScoringResult
from data.schemas.fraud import FraudAssessment
from data.schemas.compliance import FairlearnAuditCard, ReviewDecision, UnderwritingReport


class AuditEvent(BaseModel):
    event_id: str
    node_name: str
    action_type: str
    input_hash: str
    output_hash: str
    model_or_prompt_version: Optional[str] = None
    duration_ms: float
    outcome: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class OrchestrationState(BaseModel):
    """The central state dictionary passed and mutated across all LangGraph nodes."""
    case_id: str
    status: ApplicationStatus = ApplicationStatus.SUBMITTED
    current_node: str = "intake"
    
    # Applicant & Input Documents
    applicant: ApplicantProfile
    documents: List[DocumentRecord] = Field(default_factory=list)
    
    # Extracted & Reconciled Data
    reconciliation: Optional[StatementReconciliation] = None
    transactions: List[TransactionEntry] = Field(default_factory=list)
    
    # Feature Store
    features: Optional[FeatureVector] = None
    
    # Core Tools Outputs
    risk_assessment: Optional[RiskScoringResult] = None
    fraud_assessment: Optional[FraudAssessment] = None
    
    # Policy Decision
    final_policy_route: Optional[str] = None
    policy_notes: List[str] = Field(default_factory=list)
    requires_human_review: bool = True
    
    # Compliance & Explainability
    compliance_report: Optional[UnderwritingReport] = None
    fairness_audit: Optional[FairlearnAuditCard] = None
    
    # Human in the Loop Review
    human_review: Optional[ReviewDecision] = None
    
    # Execution Tracking & Resilience
    retry_counts: Dict[str, int] = Field(default_factory=dict)
    errors: List[str] = Field(default_factory=list)
    audit_trail: List[AuditEvent] = Field(default_factory=list)
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

