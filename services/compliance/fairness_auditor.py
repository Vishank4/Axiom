"""Fairlearn bias auditor evaluating demographic parity and equalized odds."""

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List
import numpy as np
import pandas as pd
from fairlearn.metrics import (
    MetricFrame,
    demographic_parity_difference,
    equal_opportunity_difference,
    equalized_odds_difference,
    selection_rate,
    true_positive_rate,
    false_positive_rate,
)

from data.schemas.compliance import FairlearnAuditCard, FairlearnGroupMetrics
from services.features.feature_builder import FeatureBuilder
from services.risk.evaluator import RiskScoringEvaluator


class FairnessAuditor:
    """Audits credit underwriting models for disparate impact across protected demographic groups."""

    def __init__(self, risk_evaluator: RiskScoringEvaluator = None):
        self.risk_evaluator = risk_evaluator or RiskScoringEvaluator()

    def audit_dataset(
        self,
        dataset_path: str = "data/generated/test/test_dataset.json",
        sensitive_attribute: str = "gender" # gender, age_group, region_tier
    ) -> FairlearnAuditCard:
        with open(dataset_path, "r", encoding="utf-8") as f:
            cases = json.load(f)

        fb = FeatureBuilder()
        y_true_list = []
        y_pred_approve = []
        sensitive_vals = []

        for case in cases:
            from data.schemas.applicant import ApplicantProfile
            from data.schemas.transactions import StatementReconciliation, TransactionEntry

            applicant = ApplicantProfile(**case["applicant"])
            recon = StatementReconciliation(**case["reconciliation"])
            txs = [TransactionEntry(**t) for t in case["transactions"]]
            demographics = case.get("demographics", {})

            f_vec = fb.build_feature_vector(applicant, txs, recon)
            risk_res = self.risk_evaluator.evaluate(f_vec)

            # Approval policy: Approved if calibrated PD <= 0.20
            is_approved = 1 if risk_res.calibrated_probability_of_default <= 0.20 else 0
            # Ground truth good borrower = 1 - default
            is_good_borrower = 1 - case.get("ground_truth_default", 0)

            y_true_list.append(is_good_borrower)
            y_pred_approve.append(is_approved)
            sensitive_vals.append(demographics.get(sensitive_attribute, "UNKNOWN"))

        y_true = np.array(y_true_list)
        y_pred = np.array(y_pred_approve)
        sensitive_series = pd.Series(sensitive_vals, name=sensitive_attribute)

        # 1. Demographic Parity Difference (max difference in selection rate across groups)
        dp_diff = float(demographic_parity_difference(y_true, y_pred, sensitive_features=sensitive_series))

        # 2. Equalized Odds Difference
        eq_odds = float(equalized_odds_difference(y_true, y_pred, sensitive_features=sensitive_series))

        # 3. Equal Opportunity Difference
        eq_opp = float(equal_opportunity_difference(y_true, y_pred, sensitive_features=sensitive_series))

        # 4. Group-level metrics frame
        metric_frame = MetricFrame(
            metrics={
                "selection_rate": selection_rate,
                "tpr": true_positive_rate,
                "fpr": false_positive_rate
            },
            y_true=y_true,
            y_pred=y_pred,
            sensitive_features=sensitive_series
        )

        group_metrics: Dict[str, FairlearnGroupMetrics] = {}
        selection_rates = []
        for group_name in sensitive_series.unique():
            sub_sel = float(metric_frame.by_group.loc[group_name, "selection_rate"])
            sub_tpr = float(metric_frame.by_group.loc[group_name, "tpr"]) if not np.isnan(metric_frame.by_group.loc[group_name, "tpr"]) else 0.0
            sub_fpr = float(metric_frame.by_group.loc[group_name, "fpr"]) if not np.isnan(metric_frame.by_group.loc[group_name, "fpr"]) else 0.0
            sub_count = int((sensitive_series == group_name).sum())
            
            selection_rates.append(sub_sel)
            group_metrics[str(group_name)] = FairlearnGroupMetrics(
                group_name=str(group_name),
                selection_rate=round(sub_sel, 4),
                true_positive_rate=round(sub_tpr, 4),
                false_positive_rate=round(sub_fpr, 4),
                sample_count=sub_count
            )

        # 5. Selection Rate Ratio (Four-Fifths Rule Screen)
        min_rate = min(selection_rates) if selection_rates else 0.0
        max_rate = max(selection_rates) if selection_rates else 1.0
        sr_ratio = float(min_rate / max(max_rate, 1e-4))
        passes_four_fifths = (sr_ratio >= 0.80)

        return FairlearnAuditCard(
            model_version=self.risk_evaluator.version,
            sensitive_attribute=sensitive_attribute,
            demographic_parity_difference=round(dp_diff, 4),
            equalized_odds_difference=round(eq_odds, 4),
            equal_opportunity_difference=round(eq_opp, 4),
            selection_rate_ratio=round(sr_ratio, 4),
            passes_disparate_impact_screen=passes_four_fifths,
            group_metrics=group_metrics,
            mitigation_strategy_applied="Threshold Tuning Evaluated",
            audited_at=datetime.now(timezone.utc)
        )
