"""Applicant and demographic schemas for digital credit underwriting."""

from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class EmploymentType(str, Enum):
    SALARIED = "SALARIED"
    GIG_WORKER = "GIG_WORKER"
    MICRO_VENDOR = "MICRO_VENDOR"
    STUDENT = "STUDENT"
    FIRST_TIME_EARNER = "FIRST_TIME_EARNER"


class RegionTier(str, Enum):
    TIER_1 = "TIER_1"
    TIER_2 = "TIER_2"
    TIER_3 = "TIER_3"
    RURAL = "RURAL"


class ApplicationStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    INGESTED = "INGESTED"
    PARSING = "PARSING"
    VALIDATED = "VALIDATED"
    SCORED = "SCORED"
    AUDITED = "AUDITED"
    REFERRED = "REFERRED"
    APPROVED = "APPROVED"
    DECLINED = "DECLINED"
    OVERRIDDEN = "OVERRIDDEN"


class ApplicantProfile(BaseModel):
    applicant_id: str = Field(..., description="Unique alphanumeric identifier for applicant")
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    email: str = Field(..., pattern=r"^[\w\.-]+@[\w\.-]+\.\w+$")
    phone_masked: str = Field(..., pattern=r"^\+91-\d{2}\*{4}\d{4}$", description="e.g. +91-98****1234")
    age: int = Field(..., ge=18, le=100)
    employment_type: EmploymentType
    declared_monthly_income: float = Field(..., ge=0.0)
    requested_amount: float = Field(..., gt=0.0)
    requested_tenure_months: int = Field(..., ge=1, le=60)
    existing_monthly_obligations: float = Field(default=0.0, ge=0.0)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DemographicAuditData(BaseModel):
    """Synthetic sensitive attributes strictly reserved for Fairlearn bias auditing.
    Never used as input features to credit risk or fraud models."""
    applicant_id: str
    gender: str = Field(..., description="MALE, FEMALE, NON_BINARY")
    age_group: str = Field(..., description="18-25, 26-35, 36-50, 50+")
    region_tier: RegionTier
    employment_category: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Application(BaseModel):
    application_id: str
    applicant: ApplicantProfile
    status: ApplicationStatus = ApplicationStatus.SUBMITTED
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

