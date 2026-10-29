"""Counterfactual what-if simulation tool for credit advisory and scenario modeling."""

from copy import deepcopy
from typing import Dict, Optional
from pydantic import BaseModel, Field

from data.schemas.features import FeatureVector
from data.schemas.risk import RiskScoringResult
from services.risk.evaluator import RiskScoringEvaluator


class ScenarioSimulationRequest(BaseModel):
    average_bank_balance_delta: float = Field(default=0.0, description="e.g. +15000 INR")
    monthly_obligation_reduction_pct: float = Field(default=0.0, ge=0.0, le=1.0, description="e.g. 0.30 for 30% reduction")
    inflow_volatility_reduction_pct: float = Field(default=0.0, ge=0.0, le=1.0, description="e.g. 0.50 for 50% more regular income")
    loan_amount_requested_delta: float = Field(default=0.0, description="e.g. -25000 INR")


class ScenarioSimulationResult(BaseModel):
    original_pd: float
    simulated_pd: float
    pd_delta: float
    original_credit_score: int
    simulated_credit_score: int
    score_delta: int
    original_risk_band: str
    simulated_risk_band: str
    is_upgrade: bool
    actionable_guidance: str


class WhatIfSimulator:
    """Simulates counterfactual financial parameter adjustments using the calibrated risk model."""

    def __init__(self, risk_evaluator: RiskScoringEvaluator = None):
        self.risk_evaluator = risk_evaluator or RiskScoringEvaluator()

    def simulate(
        self,
        base_feature_vector: FeatureVector,
        scenario: ScenarioSimulationRequest
    ) -> ScenarioSimulationResult:
        # Base evaluation
        base_eval: RiskScoringResult = self.risk_evaluator.evaluate(base_feature_vector)

        # Mutate feature vector in simulation mode
        sim_vec = deepcopy(base_feature_vector)
        flat = sim_vec.flattened_vector

        # 1. Adjust ABB
        if scenario.average_bank_balance_delta != 0.0:
            flat["average_bank_balance_abb"] = max(
                0.0, flat["average_bank_balance_abb"] + scenario.average_bank_balance_delta
            )

        # 2. Adjust Debt Obligations / DTI
        if scenario.monthly_obligation_reduction_pct > 0.0:
            flat["debt_to_income_ratio_implied"] = round(
                flat["debt_to_income_ratio_implied"] * (1.0 - scenario.monthly_obligation_reduction_pct), 4
            )
            flat["detected_monthly_emi_obligations"] = round(
                flat["detected_monthly_emi_obligations"] * (1.0 - scenario.monthly_obligation_reduction_pct), 2
            )

        # 3. Adjust Income Volatility
        if scenario.inflow_volatility_reduction_pct > 0.0:
            flat["inflow_coefficient_of_variation"] = round(
                flat["inflow_coefficient_of_variation"] * (1.0 - scenario.inflow_volatility_reduction_pct), 4
            )

        # 4. Adjust Loan Amount Ratio
        if scenario.loan_amount_requested_delta != 0.0:
            declared_inc = max(flat["mean_monthly_inflow"], 1.0)
            cur_ratio = flat["requested_amount_to_income_ratio"]
            cur_amount = cur_ratio * declared_inc
            new_amount = max(5000.0, cur_amount + scenario.loan_amount_requested_delta)
            flat["requested_amount_to_income_ratio"] = round(float(new_amount / declared_inc), 4)

        # Re-evaluate under simulated conditions
        sim_eval: RiskScoringResult = self.risk_evaluator.evaluate(sim_vec)

        pd_delta = round(sim_eval.calibrated_probability_of_default - base_eval.calibrated_probability_of_default, 4)
        score_delta = sim_eval.credit_score_equivalent - base_eval.credit_score_equivalent
        is_upgrade = (sim_eval.credit_score_equivalent > base_eval.credit_score_equivalent) or (pd_delta < 0)

        guidance_parts = []
        if scenario.average_bank_balance_delta > 0:
            guidance_parts.append(f"Maintaining an additional INR {scenario.average_bank_balance_delta:,.0f} average daily balance")
        if scenario.monthly_obligation_reduction_pct > 0:
            guidance_parts.append(f"retiring {scenario.monthly_obligation_reduction_pct*100:.0f}% of existing obligations")
        if scenario.loan_amount_requested_delta < 0:
            guidance_parts.append(f"lowering requested loan by INR {abs(scenario.loan_amount_requested_delta):,.0f}")

        guidance_str = " and ".join(guidance_parts) if guidance_parts else "Proposed adjustments"
        if is_upgrade:
            guidance = f"{guidance_str} would improve credit score by +{score_delta} points (from {base_eval.credit_score_equivalent} to {sim_eval.credit_score_equivalent}), moving risk tier to {sim_eval.risk_band.value}."
        else:
            guidance = f"{guidance_str} results in score change of {score_delta} points."

        return ScenarioSimulationResult(
            original_pd=base_eval.calibrated_probability_of_default,
            simulated_pd=sim_eval.calibrated_probability_of_default,
            pd_delta=pd_delta,
            original_credit_score=base_eval.credit_score_equivalent,
            simulated_credit_score=sim_eval.credit_score_equivalent,
            score_delta=score_delta,
            original_risk_band=base_eval.risk_band.value,
            simulated_risk_band=sim_eval.risk_band.value,
            is_upgrade=is_upgrade,
            actionable_guidance=guidance
        )
