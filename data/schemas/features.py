"""Feature vector schema and feature provenance mappings for risk scoring."""

from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class CashFlowFeatures(BaseModel):
    average_bank_balance_abb: float = Field(..., description="Average daily bank balance")
    net_monthly_cash_flow: float = Field(..., description="Mean monthly credits minus debits")
    minimum_recorded_balance: float = Field(..., description="Lowest balance during statement period")
    zero_balance_days_count: int = Field(default=0, ge=0)
    outflow_to_inflow_ratio: float = Field(..., ge=0.0)


class IncomeStabilityFeatures(BaseModel):
    mean_monthly_inflow: float = Field(..., ge=0.0)
    inflow_coefficient_of_variation: float = Field(..., ge=0.0, description="std(inflows) / mean(inflows)")
    primary_income_share: float = Field(..., ge=0.0, le=1.0, description="Share of inflow from top source")
    distinct_income_sources_count: int = Field(default=1, ge=1)
    salary_regularity_days_std: float = Field(default=0.0, ge=0.0, description="Std dev of days between salary credits")


class ObligationFeatures(BaseModel):
    detected_monthly_emi_obligations: float = Field(default=0.0, ge=0.0)
    debt_to_income_ratio_implied: float = Field(..., ge=0.0)
    utility_bills_on_time_ratio: float = Field(default=1.0, ge=0.0, le=1.0)
    rent_regularity_score: float = Field(default=1.0, ge=0.0, le=1.0)


class NegativeSignalsFeatures(BaseModel):
    bounced_transactions_count: int = Field(default=0, ge=0, description="ECS/NACH return charges")
    min_balance_penalty_count: int = Field(default=0, ge=0)
    round_tripping_transfer_ratio: float = Field(default=0.0, ge=0.0, le=1.0)
    late_night_transaction_ratio: float = Field(default=0.0, ge=0.0, le=1.0)


class DocumentTrustFeatures(BaseModel):
    mean_extraction_confidence: float = Field(..., ge=0.0, le=1.0)
    arithmetic_reconciliation_passed: bool = True
    cross_document_amount_discrepancy_pct: float = Field(default=0.0, ge=0.0)
    tamper_heuristic_score: float = Field(default=0.0, ge=0.0, le=1.0)


class FeatureVector(BaseModel):
    application_id: str
    feature_version: str = "v1.0"
    computed_at: datetime = Field(default_factory=datetime.utcnow)
    
    cash_flow: CashFlowFeatures
    income_stability: IncomeStabilityFeatures
    obligations: ObligationFeatures
    negative_signals: NegativeSignalsFeatures
    document_trust: DocumentTrustFeatures
    
    # Flattened dictionary representation for model input
    flattened_vector: Dict[str, float] = Field(default_factory=dict)
    feature_provenance: Dict[str, str] = Field(
        default_factory=dict, 
        description="Feature name -> human readable explanation of derivation source"
    )
