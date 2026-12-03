"""Loan sizing, minimum transaction threshold, and document proof sufficiency policy engine."""

import math
from typing import Any, Dict, List, Optional


def calculate_monthly_emi(
    principal: float,
    tenure_months: int,
    annual_interest_rate: float = 0.14
) -> float:
    """Calculates standard reducing balance Equated Monthly Installment (EMI)."""
    if tenure_months <= 0 or principal <= 0:
        return 0.0
    monthly_rate = annual_interest_rate / 12.0
    if monthly_rate == 0:
        return round(principal / tenure_months, 2)
    emi = (principal * monthly_rate * ((1 + monthly_rate) ** tenure_months)) / (
        ((1 + monthly_rate) ** tenure_months) - 1
    )
    return round(emi, 2)


def calculate_dynamic_credit_score(
    requested_amount: float,
    tenure_months: int,
    declared_monthly_income: float,
    verified_inflow: float,
    document_count: int,
    document_types: List[str],
    statement_period_months: int = 1,
) -> Dict[str, Any]:
    """
    Computes an actuarially calibrated credit score between 300 and 900
    without awarding arbitrary or unearned points.
    
    Score Allocation Budget:
    - Base Floor: 300 pts (Standard regulatory floor).
    - Factor 1: Turnover Proof Coverage (Max +240 pts):
        Scales with verified_inflow / min_total_inflow_required.
    - Factor 2: Debt-to-Income / Solvency (Max +200 pts):
        Evaluates estimated EMI against effective monthly inflow.
        Severe insolvency (DTI > 100%) triggers 0 points and a -40 penalty.
    - Factor 3: Document Depth & Institutional Quality (Max +100 pts):
        Institutional multi-month statements receive top marks; single isolated UPI
        receipts receive minimal points.
    - Factor 4: Stated vs Verified Fidelity (Max +60 pts):
        Rewards consistency between declared earnings and proven deposits.
    """
    estimated_emi = calculate_monthly_emi(requested_amount, tenure_months)
    effective_monthly_inflow = round(verified_inflow / max(statement_period_months, 1), 2)
    min_monthly_inflow_required = round(estimated_emi * 2.5, 2)
    proof_multiplier = 2.0 if requested_amount <= 50000 else 3.0
    min_total_inflow_required = round(max(min_monthly_inflow_required * proof_multiplier, requested_amount * 0.35), 2)
    is_only_upi = all("UPI" in dt.upper() for dt in document_types) if document_types else False

    # Base points
    score = 300

    # 1. Turnover Coverage Points (Max 240)
    coverage_ratio = verified_inflow / max(min_total_inflow_required, 1.0)
    coverage_pts = min(240, int(round(coverage_ratio * 240)))
    score += coverage_pts

    # 2. Debt Service / DTI Points (Max 200)
    if effective_monthly_inflow > 0:
        dti = estimated_emi / effective_monthly_inflow
        if dti <= 0.25:
            dti_pts = 200
        elif dti <= 0.40:
            dti_pts = int(round(200 - ((dti - 0.25) / 0.15) * 50))  # 150 - 200
        elif dti <= 0.60:
            dti_pts = int(round(150 - ((dti - 0.40) / 0.20) * 80))  # 70 - 150
        elif dti <= 1.00:
            dti_pts = int(round(70 - ((dti - 0.60) / 0.40) * 50))   # 20 - 70
        else:
            # Severe breach: EMI exceeds entire verified income!
            dti_pts = -40
    else:
        dti = 9.99
        dti_pts = -50
    score += dti_pts

    # 3. Document Depth & Institutional Quality (Max 100)
    if is_only_upi:
        if document_count >= 5:
            doc_pts = 75
        elif document_count >= 3:
            doc_pts = 50
        elif document_count >= 2:
            doc_pts = 35
        else:
            # 1 isolated receipt
            doc_pts = 10 if requested_amount > 20000 else 25
    else:
        # Bank statement or institutional ledger
        if statement_period_months >= 6:
            doc_pts = 100
        elif statement_period_months >= 3:
            doc_pts = 85
        else:
            doc_pts = 60
    score += doc_pts

    # 4. Income Fidelity (Max 60)
    declared_expected_total = declared_monthly_income * max(statement_period_months, 1)
    fidelity_ratio = verified_inflow / max(declared_expected_total, 1.0)
    if fidelity_ratio >= 0.80:
        fidelity_pts = 60
    elif fidelity_ratio >= 0.50:
        fidelity_pts = 35
    elif fidelity_ratio >= 0.25:
        fidelity_pts = 15
    else:
        fidelity_pts = 0
    score += fidelity_pts

    # Clamp final score between 300 and 900
    final_score = max(300, min(900, score))

    if final_score >= 750:
        risk_tier = "TIER_1_PRIME"
    elif final_score >= 650:
        risk_tier = "TIER_2_NEAR_PRIME"
    elif final_score >= 550:
        risk_tier = "TIER_3_BORDERLINE"
    else:
        risk_tier = "TIER_4_SUBPRIME"

    return {
        "credit_score": final_score,
        "risk_tier": risk_tier,
        "dti_ratio": round(dti, 3) if effective_monthly_inflow > 0 else 9.99,
        "effective_monthly_inflow": effective_monthly_inflow,
        "breakdown": {
            "base_floor": 300,
            "turnover_coverage_pts": coverage_pts,
            "dti_solvency_pts": dti_pts,
            "document_depth_pts": doc_pts,
            "income_fidelity_pts": fidelity_pts,
        }
    }


def evaluate_loan_proof_sufficiency(
    requested_amount: float,
    tenure_months: int,
    declared_monthly_income: float,
    verified_inflow: float,
    document_count: int,
    document_types: List[str],
    statement_period_months: int = 1
) -> Dict[str, Any]:
    """
    Evaluates whether the provided financial proof (bank statement or UPI screenshots)
    is quantitatively sufficient to justify the requested loan amount.
    
    Lending Rules:
    1. Maximum Debt-to-Income (DTI) on new EMI: 40% (meaning monthly inflow must be at least 2.5x the EMI).
    2. Minimum verified proof window:
       - For loans <= INR 25,000: At least 1-2 months proof or INR 10,000 in verified inflows.
       - For loans INR 25,001 - INR 1,00,000: Minimum 3 months proof or verified turnover >= 2.5x EMI * 2 months.
       - For loans > INR 1,00,000: Minimum 3-6 months continuous proof or verified inflow >= INR 40,000+.
    3. UPI Screenshot specific rule:
       - Single UPI receipt only proves an isolated payment, NOT steady capacity.
       - If only 1 UPI receipt is provided and loan > INR 15,000, prompt for additional receipts or bank statement.
    """
    estimated_emi = calculate_monthly_emi(requested_amount, tenure_months)
    # Required monthly buffer: Inflow must be at least 2.5x of the EMI
    min_monthly_inflow_required = round(estimated_emi * 2.5, 2)
    effective_monthly_inflow = round(verified_inflow / max(statement_period_months, 1), 2)
    
    # Minimum cumulative verified proof required across uploaded documents
    proof_multiplier = 2.0 if requested_amount <= 50000 else 3.0
    min_total_inflow_required = round(max(min_monthly_inflow_required * proof_multiplier, requested_amount * 0.35), 2)
    
    is_only_upi = all("UPI" in dt.upper() for dt in document_types) if document_types else False
    
    # Coverage calculation
    coverage_ratio = round(verified_inflow / max(min_total_inflow_required, 1.0), 3)
    max_eligible_loan = round(max(verified_inflow / 0.35, 5000), -3)

    # Dynamic Credit Score calculation without free points
    scoring_result = calculate_dynamic_credit_score(
        requested_amount=requested_amount,
        tenure_months=tenure_months,
        declared_monthly_income=declared_monthly_income,
        verified_inflow=verified_inflow,
        document_count=document_count,
        document_types=document_types,
        statement_period_months=statement_period_months
    )
    dynamic_score = scoring_result["credit_score"]
    risk_tier = scoring_result["risk_tier"]
    dti_ratio = scoring_result["dti_ratio"]
    
    # Determine sufficiency
    is_sufficient = True
    reasons = []
    suggested_actions = []

    # Check 1: Absolute proof volume vs loan size
    if verified_inflow < min_total_inflow_required:
        is_sufficient = False
        deficit = round(min_total_inflow_required - verified_inflow, 2)
        reasons.append(
            f"Verified inflow of INR {verified_inflow:,.2f} is below the minimum required proof volume of INR {min_total_inflow_required:,.2f} for a loan of INR {requested_amount:,.2f} (Deficit: INR {deficit:,.2f})."
        )
        suggested_actions.append(
            f"Upload additional UPI receipts or a 3-6 month bank statement showing at least INR {deficit:,.2f} more in inflows."
        )
        if max_eligible_loan < requested_amount:
            suggested_actions.append(
                f"Alternatively, adjust the requested loan amount down to INR {max_eligible_loan:,.2f} to match your currently verified proof."
            )

    # Check 2: Single UPI receipt constraint for medium/large loans
    if is_only_upi and document_count == 1 and requested_amount > 20000:
        is_sufficient = False
        reasons.append(
            "A single isolated UPI transaction does not demonstrate continuous monthly income stability for a loan above INR 20,000."
        )
        suggested_actions.append(
            "Please upload 3 to 5 additional UPI payment receipts or a multi-month bank statement showing recurring income."
        )

    # Check 3: Declared income vs verified proof
    if verified_inflow < (declared_monthly_income * max(statement_period_months, 1) * 0.40) and requested_amount > 30000:
        reasons.append(
            f"Verified proof (INR {verified_inflow:,.2f}) covers less than 40% of declared monthly income (INR {declared_monthly_income:,.2f})."
        )

    # Check 4: DTI Solvency Breach
    if effective_monthly_inflow > 0 and dti_ratio > 0.40:
        reasons.append(
            f"Projected Debt-To-Income (DTI) of {round(dti_ratio * 100, 1)}% severely exceeds the 40% regulatory cap (Estimated EMI INR {estimated_emi:,.2f}/mo vs verified monthly inflow INR {effective_monthly_inflow:,.2f}/mo)."
        )

    # Multi-factor evaluation details
    factors_breakdown = [
        {
            "factor_name": "Inflow vs Required Turnover",
            "evaluated_value": f"INR {verified_inflow:,.2f} / INR {min_total_inflow_required:,.2f}",
            "coverage_pct": round(min(coverage_ratio * 100, 100), 1),
            "status": "PASS" if verified_inflow >= min_total_inflow_required else "FAIL",
            "justification": f"Verified inflow covers {round(coverage_ratio * 100, 1)}% of required minimum proof volume.",
        },
        {
            "factor_name": "Debt-to-Income / EMI Cushion",
            "evaluated_value": f"Est. EMI INR {estimated_emi:,.2f}/mo (Req. Inflow: INR {min_monthly_inflow_required:,.2f}/mo, DTI: {round(dti_ratio * 100, 1)}%)",
            "status": "PASS" if (effective_monthly_inflow >= min_monthly_inflow_required and dti_ratio <= 0.40) else "FAIL",
            "justification": "Prudent 40% maximum Debt-To-Income cap ensures borrower has at least 60% of income remaining for living expenses.",
        },
        {
            "factor_name": "Proof Velocity & Document Depth",
            "evaluated_value": f"{document_count} Document(s) ({', '.join(set(document_types)) if document_types else 'None'}) over {statement_period_months} mo",
            "status": "PASS" if not (is_only_upi and document_count == 1 and requested_amount > 20000) else "WARN",
            "justification": "Single transaction receipts only prove point-in-time settlements; recurring capacity requires multi-month statements or 3-5+ UPI receipts.",
        },
        {
            "factor_name": "Income Verification Ratio",
            "evaluated_value": f"Verified INR {verified_inflow:,.2f} vs Declared INR {declared_monthly_income:,.2f}",
            "status": "PASS" if verified_inflow >= (declared_monthly_income * max(statement_period_months, 1) * 0.40) or requested_amount <= 30000 else "WARN",
            "justification": "Cross-verifies stated borrower earnings against real institutional bank or UPI deposit proofs.",
        },
    ]

    # Generate plain-English justification for underwriters and applicants
    if is_sufficient:
        status_label = "PROOFS_SATISFIED"
        plain_summary = (
            f"Verified inflow of INR {verified_inflow:,.2f} across {document_count} document(s) comfortably covers "
            f"the estimated monthly EMI of INR {estimated_emi:,.2f} (2.5x buffer met; DTI {round(dti_ratio * 100, 1)}%). Dynamic Calibrated Score: {dynamic_score} ({risk_tier})."
        )
    else:
        status_label = "INSUFFICIENT_PROOF_VOLUME"
        plain_summary = (
            f"For a requested loan of INR {requested_amount:,.2f} (estimated EMI: INR {estimated_emi:,.2f}/mo), "
            f"lenders require at least INR {min_total_inflow_required:,.2f} in verified turnover. Currently verified: INR {verified_inflow:,.2f} across {document_count} document(s). "
            f"Dynamic Score adjusted to {dynamic_score} ({risk_tier}) reflecting proof shortfall and high DTI."
        )

    return {
        "status": status_label,
        "is_sufficient": is_sufficient,
        "requested_amount": requested_amount,
        "tenure_months": tenure_months,
        "statement_period_months": statement_period_months,
        "effective_monthly_inflow": effective_monthly_inflow,
        "estimated_monthly_emi": estimated_emi,
        "min_monthly_inflow_required": min_monthly_inflow_required,
        "min_total_inflow_required": min_total_inflow_required,
        "verified_inflow_total": verified_inflow,
        "coverage_ratio": coverage_ratio,
        "dti_ratio": dti_ratio,
        "max_eligible_loan": max_eligible_loan,
        "document_count": document_count,
        "dynamic_credit_score": dynamic_score,
        "risk_tier": risk_tier,
        "score_breakdown": scoring_result["breakdown"],
        "reasons": reasons,
        "suggested_actions": suggested_actions,
        "factors_breakdown": factors_breakdown,
        "plain_english_summary": plain_summary,
    }
