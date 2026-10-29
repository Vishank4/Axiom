"""Transaction schemas with Perfios-style categorization taxonomy."""

from datetime import date, datetime
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field
from data.schemas.document import FieldProvenance


class TransactionDirection(str, Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"


class TransactionCategory(str, Enum):
    SALARY = "SALARY"
    GIG_PAYOUT = "GIG_PAYOUT"
    BUSINESS_INFLOW = "BUSINESS_INFLOW"
    RENT = "RENT"
    UTILITY_BILL = "UTILITY_BILL"
    LOAN_EMI = "LOAN_EMI"
    CREDIT_CARD_PAYMENT = "CREDIT_CARD_PAYMENT"
    GROCERIES_AND_ESSENTIALS = "GROCERIES_AND_ESSENTIALS"
    DISCRETIONARY_SHOPPING = "DISCRETIONARY_SHOPPING"
    FOOD_AND_DINING = "FOOD_AND_DINING"
    CASH_WITHDRAWAL = "CASH_WITHDRAWAL"
    ECS_RETURN_PENALTY = "ECS_RETURN_PENALTY"
    MIN_BALANCE_PENALTY = "MIN_BALANCE_PENALTY"
    CIRCULAR_TRANSFER = "CIRCULAR_TRANSFER"
    INVESTMENT = "INVESTMENT"
    OTHER = "OTHER"


class TransactionEntry(BaseModel):
    transaction_id: str
    date: date
    narration: str
    direction: TransactionDirection
    amount: float = Field(..., gt=0.0)
    balance_after: float
    category: TransactionCategory = TransactionCategory.OTHER
    counterparty_vpa: Optional[str] = None
    is_suspicious_round_trip: bool = False
    provenance: Optional[FieldProvenance] = None


class StatementReconciliation(BaseModel):
    """Deterministic mathematical validation of the bank statement."""
    account_number_masked: str
    statement_start_date: date
    statement_end_date: date
    opening_balance: float
    closing_balance: float
    total_credits: float
    total_debits: float
    transaction_count: int
    calculated_closing_balance: float
    discrepancy_amount: float
    is_arithmetically_valid: bool = True
    salary_slip_amount_matches: Optional[bool] = None
    validation_notes: List[str] = Field(default_factory=list)
