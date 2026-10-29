"""Standardized catalog of plain-language adverse reason codes for explainable credit decisions."""

from typing import Dict, Optional
from data.schemas.risk import ReasonCode

REASON_CATALOG: Dict[str, dict] = {
    "average_bank_balance_abb": {
        "code": "RC_LOW_AVG_BALANCE",
        "title": "Low Average Bank Balance",
        "template": "Average daily bank balance (observed INR {val:.2f}) is low relative to requested loan size.",
        "benchmark": 15000.0,
        "direction": "negative_when_lower"
    },
    "debt_to_income_ratio_implied": {
        "code": "RC_HIGH_DEBT_BURDEN",
        "title": "High Debt-to-Income Burden",
        "template": "Detected monthly obligations consume {val:.1f}% of monthly inflow, indicating strained debt capacity.",
        "benchmark": 0.45,
        "direction": "negative_when_higher"
    },
    "inflow_coefficient_of_variation": {
        "code": "RC_INCOME_VOLATILITY",
        "title": "Irregular Income Cash Flow",
        "template": "Income arrives with high variation (CV of {val:.2f}), indicating cash flow instability.",
        "benchmark": 0.30,
        "direction": "negative_when_higher"
    },
    "zero_balance_days_count": {
        "code": "RC_FREQUENT_DEPLETED_BALANCE",
        "title": "Frequent Zero-Balance Days",
        "template": "Account was depleted below buffer threshold on {val:.0f} distinct days during statement period.",
        "benchmark": 5.0,
        "direction": "negative_when_higher"
    },
    "outflow_to_inflow_ratio": {
        "code": "RC_ELEVATED_OUTFLOW_RATIO",
        "title": "High Spending-to-Income Ratio",
        "template": "Outflows represent {val:.1f}% of total inflows, leaving minimal discretionary savings buffer.",
        "benchmark": 0.90,
        "direction": "negative_when_higher"
    },
    "bounced_transactions_count": {
        "code": "RC_PAYMENT_BOUNCES",
        "title": "Prior Unpaid Return Penalties",
        "template": "Statement shows {val:.0f} instances of returned debits or insufficient fund penalties.",
        "benchmark": 0.0,
        "direction": "negative_when_higher"
    },
    "requested_amount_to_income_ratio": {
        "code": "RC_HIGH_LOAN_TO_INCOME",
        "title": "Requested Amount Exceeds Prudent Ratio",
        "template": "Requested loan amount is {val:.1f}x declared monthly earnings.",
        "benchmark": 3.0,
        "direction": "negative_when_higher"
    },
    "arithmetic_reconciliation_passed": {
        "code": "RC_DOCUMENT_ARITHMETIC_MISMATCH",
        "title": "Document Financial Inconsistency",
        "template": "Extracted transaction ledger failed internal arithmetic verification.",
        "benchmark": 1.0,
        "direction": "negative_when_lower"
    }
}


def map_feature_to_reason_code(feature_name: str, feature_value: float, rank: int) -> Optional[ReasonCode]:
    meta = REASON_CATALOG.get(feature_name)
    if not meta:
        return None

    desc = meta["template"].format(val=feature_value)
    return ReasonCode(
        code=meta["code"],
        rank=rank,
        title=meta["title"],
        description=desc,
        associated_feature=feature_name,
        feature_value_observed=round(feature_value, 2),
        benchmark_threshold=meta.get("benchmark")
    )
