"""Fraud, document tampering forensics, and behavioral anomaly schemas."""

from datetime import datetime, timezone
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class FlagSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class FlagType(str, Enum):
    METADATA_TAMPERED = "METADATA_TAMPERED"
    FONT_INCONSISTENCY = "FONT_INCONSISTENCY"
    PIXEL_EDIT_SUSPECTED = "PIXEL_EDIT_SUSPECTED"
    DUPLICATE_DOCUMENT = "DUPLICATE_DOCUMENT"
    ARITHMETIC_MISMATCH = "ARITHMETIC_MISMATCH"
    ROUND_TRIPPING_BURST = "ROUND_TRIPPING_BURST"
    WINDOW_DRESSING_SPIKE = "WINDOW_DRESSING_SPIKE"
    SALARY_SLIP_DISCREPANCY = "SALARY_SLIP_DISCREPANCY"


class FraudFlag(BaseModel):
    flag_id: str
    flag_type: FlagType
    severity: FlagSeverity
    title: str
    description: str
    evidence_snippet: str
    is_hard_block: bool = False


class DocumentIntegrityAudit(BaseModel):
    document_id: str
    sha256_hash: str
    pdf_producer: Optional[str] = None
    is_producer_suspicious: bool = False
    perceptual_hash: Optional[str] = None
    is_duplicate: bool = False
    duplicate_application_id: Optional[str] = None
    font_count: int = 1
    font_anomaly_score: float = Field(default=0.0, ge=0.0, le=1.0)
    pixel_compression_artifact_score: float = Field(default=0.0, ge=0.0, le=1.0)


class TransactionAnomalyAudit(BaseModel):
    isolation_forest_anomaly_score: float = Field(..., ge=-1.0, le=1.0)
    autoencoder_reconstruction_error: float = Field(..., ge=0.0)
    sudden_inflow_spike_ratio: float = Field(default=1.0, ge=0.0)
    round_trip_volume: float = Field(default=0.0, ge=0.0)
    consecutive_zero_balance_streak: int = Field(default=0, ge=0)


class FraudAssessment(BaseModel):
    application_id: str
    overall_fraud_score: float = Field(..., ge=0.0, le=1.0, description="0.0 (safe) to 1.0 (fraud)")
    hard_block_triggered: bool = False
    flags: List[FraudFlag] = Field(default_factory=list)
    document_audits: List[DocumentIntegrityAudit] = Field(default_factory=list)
    transaction_audit: Optional[TransactionAnomalyAudit] = None
    assessed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
