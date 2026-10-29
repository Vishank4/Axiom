"""Pydantic v2 schemas and data contracts for the underwriting platform."""

from data.schemas.applicant import (
    ApplicantProfile,
    DemographicAuditData,
    Application,
    EmploymentType,
    RegionTier,
    ApplicationStatus,
)
from data.schemas.document import (
    DocumentType,
    ParseStatus,
    BoundingBox,
    FieldProvenance,
    DocumentMetadata,
    DocumentRecord,
)
from data.schemas.transactions import (
    TransactionDirection,
    TransactionCategory,
    TransactionEntry,
    StatementReconciliation,
)
from data.schemas.features import (
    CashFlowFeatures,
    IncomeStabilityFeatures,
    ObligationFeatures,
    NegativeSignalsFeatures,
    DocumentTrustFeatures,
    FeatureVector,
)
from data.schemas.risk import (
    RiskBand,
    DecisionRecommendation,
    FactorDirection,
    SHAPFactor,
    ReasonCode,
    RiskScoringResult,
)
from data.schemas.fraud import (
    FlagSeverity,
    FlagType,
    FraudFlag,
    DocumentIntegrityAudit,
    TransactionAnomalyAudit,
    FraudAssessment,
)
from data.schemas.compliance import (
    ReviewerAction,
    ReviewDecision,
    ClaimVerification,
    UnderwritingReport,
    FairlearnGroupMetrics,
    FairlearnAuditCard,
)
from data.schemas.orchestrator import (
    AuditEvent,
    OrchestrationState,
)

__all__ = [
    "ApplicantProfile",
    "DemographicAuditData",
    "Application",
    "EmploymentType",
    "RegionTier",
    "ApplicationStatus",
    "DocumentType",
    "ParseStatus",
    "BoundingBox",
    "FieldProvenance",
    "DocumentMetadata",
    "DocumentRecord",
    "TransactionDirection",
    "TransactionCategory",
    "TransactionEntry",
    "StatementReconciliation",
    "CashFlowFeatures",
    "IncomeStabilityFeatures",
    "ObligationFeatures",
    "NegativeSignalsFeatures",
    "DocumentTrustFeatures",
    "FeatureVector",
    "RiskBand",
    "DecisionRecommendation",
    "FactorDirection",
    "SHAPFactor",
    "ReasonCode",
    "RiskScoringResult",
    "FlagSeverity",
    "FlagType",
    "FraudFlag",
    "DocumentIntegrityAudit",
    "TransactionAnomalyAudit",
    "FraudAssessment",
    "ReviewerAction",
    "ReviewDecision",
    "ClaimVerification",
    "UnderwritingReport",
    "FairlearnGroupMetrics",
    "FairlearnAuditCard",
    "AuditEvent",
    "OrchestrationState",
]
