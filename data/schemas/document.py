"""Document metadata, layout bounding box, and extraction schemas."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DocumentType(str, Enum):
    BANK_STATEMENT = "BANK_STATEMENT"
    SALARY_SLIP = "SALARY_SLIP"
    UPI_SCREENSHOT = "UPI_SCREENSHOT"
    UTILITY_BILL = "UTILITY_BILL"
    UNKNOWN = "UNKNOWN"


class ParseStatus(str, Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    SUCCESS = "SUCCESS"
    LOW_CONFIDENCE = "LOW_CONFIDENCE"
    FAILED = "FAILED"
    TAMPER_SUSPECTED = "TAMPER_SUSPECTED"


class BoundingBox(BaseModel):
    """Normalized coordinates [0.0 - 1.0] for provenance visual rendering in the UI."""
    page_number: int = Field(default=1, ge=1)
    x_min: float = Field(..., ge=0.0, le=1.0)
    y_min: float = Field(..., ge=0.0, le=1.0)
    x_max: float = Field(..., ge=0.0, le=1.0)
    y_max: float = Field(..., ge=0.0, le=1.0)


class FieldProvenance(BaseModel):
    field_name: str
    extracted_value: Any
    raw_text: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    bounding_box: Optional[BoundingBox] = None
    source_document_id: str


class DocumentMetadata(BaseModel):
    filename: str
    file_size_bytes: int
    mime_type: str
    sha256_hash: str
    page_count: int = 1
    pdf_producer: Optional[str] = None
    creation_date: Optional[datetime] = None
    modification_date: Optional[datetime] = None
    is_tampered_metadata: bool = False


class DocumentRecord(BaseModel):
    document_id: str
    application_id: str
    document_type: DocumentType
    storage_path: str
    metadata: DocumentMetadata
    quality_score: float = Field(default=1.0, ge=0.0, le=1.0, description="Image blur/contrast score")
    parse_status: ParseStatus = ParseStatus.PENDING
    field_provenance: List[FieldProvenance] = Field(default_factory=list)
    raw_extracted_json: Dict[str, Any] = Field(default_factory=dict)
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
