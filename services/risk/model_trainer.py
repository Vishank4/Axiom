"""Model training and probability calibration pipeline with monotonic domain constraints."""

import json
import os
import pickle
from pathlib import Path
from typing import Dict, List, Tuple
import lightgbm as lgb
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import brier_score_loss, roc_auc_score

from data.schemas.applicant import ApplicantProfile
from data.schemas.document import DocumentRecord
from data.schemas.transactions import StatementReconciliation, TransactionEntry
from services.features.feature_builder import FeatureBuilder

MODEL_DIR = Path("services/risk/models")
MODEL_DIR.mkdir(parents=True, exist_ok=True)

# Fixed feature order for reproducible matrices
FEATURE_COLUMNS = [
    "average_bank_balance_abb",
    "net_monthly_cash_flow",
    "minimum_recorded_balance",
    "zero_balance_days_count",
    "outflow_to_inflow_ratio",
    "mean_monthly_inflow",
    "inflow_coefficient_of_variation",
    "primary_income_share",
    "distinct_income_sources_count",
    "salary_regularity_days_std",
    "detected_monthly_emi_obligations",
    "debt_to_income_ratio_implied",
    "utility_bills_on_time_ratio",
    "rent_regularity_score",
    "bounced_transactions_count",
    "min_balance_penalty_count",
    "round_tripping_transfer_ratio",
    "mean_extraction_confidence",
    "arithmetic_reconciliation_passed",
    "tamper_heuristic_score",
    "applicant_age",
    "requested_amount_to_income_ratio"
]

# Monotonic constraints: -1 = monotonic decreasing, +1 = monotonic increasing, 0 = unconstrained
MONOTONIC_CONSTRAINTS = [
    -1, # average_bank_balance_abb (higher balance -> lower default)
    -1, # net_monthly_cash_flow (higher surplus -> lower default)
    -1, # minimum_recorded_balance
     1, # zero_balance_days_count (more zero days -> higher default)
     1, # outflow_to_inflow_ratio (higher outflow -> higher default)
    -1, # mean_monthly_inflow
     1, # inflow_coefficient_of_variation (higher volatility -> higher default)
     0, # primary_income_share
     0, # distinct_income_sources_count
     1, # salary_regularity_days_std (higher delay variance -> higher default)
     1, # detected_monthly_emi_obligations
     1, # debt_to_income_ratio_implied (higher DTI -> higher default)
    -1, # utility_bills_on_time_ratio (on-time bills -> lower default)
    -1, # rent_regularity_score
     1, # bounced_transactions_count (more bounces -> higher default)
     1, # min_balance_penalty_count
     1, # round_tripping_transfer_ratio
    -1, # mean_extraction_confidence
    -1, # arithmetic_reconciliation_passed (passed ledger -> lower default)
     1, # tamper_heuristic_score
     0, # applicant_age
     1  # requested_amount_to_income_ratio (higher loan multiplier -> higher default)
]


class CreditRiskTrainer:
    """Trains calibrated LightGBM model with monotonic guardrails and probability scaling."""

    def __init__(self):
        self.feature_builder = FeatureBuilder()

    def load_dataset(self, json_path: str) -> Tuple[np.ndarray, np.ndarray]:
        with open(json_path, "r", encoding="utf-8") as f:
            cases = json.load(f)

        X_list = []
        y_list = []

        for case in cases:
            applicant = ApplicantProfile(**case["applicant"])
            recon = StatementReconciliation(**case["reconciliation"])
            txs = [TransactionEntry(**t) for t in case["transactions"]]
            doc = DocumentRecord(**case["document"]) if "document" in case else None

            f_vec = self.feature_builder.build_feature_vector(
                applicant=applicant,
                transactions=txs,
                reconciliation=recon,
                document_records=[doc] if doc else None
            )

            row = [f_vec.flattened_vector[col] for col in FEATURE_COLUMNS]
            X_list.append(row)
            y_list.append(case.get("ground_truth_default", 0))

        return np.array(X_list, dtype=np.float32), np.array(y_list, dtype=np.int32)

    def train_and_calibrate(
        self,
        train_path: str = "data/generated/train/train_dataset.json",
        val_path: str = "data/generated/validation/validation_dataset.json"
    ) -> Dict[str, float]:
        X_train, y_train = self.load_dataset(train_path)
        X_val, y_val = self.load_dataset(val_path)

        # Initialize LightGBM with monotonic constraints
        base_estimator = lgb.LGBMClassifier(
            n_estimators=120,
            learning_rate=0.04,
            max_depth=5,
            num_leaves=20,
            min_child_samples=10,
            monotone_constraints=MONOTONIC_CONSTRAINTS,
            class_weight="balanced",
            random_state=42,
            verbosity=-1
        )

        base_estimator.fit(X_train, y_train)

        # Calibrate probabilities using 5-fold cross-validation with Platt scaling
        calibrator = CalibratedClassifierCV(
            estimator=base_estimator,
            method="sigmoid",
            cv=5
        )
        calibrator.fit(X_train, y_train)

        # Evaluate performance on validation set
        val_probs = calibrator.predict_proba(X_val)[:, 1]
        auc = roc_auc_score(y_val, val_probs)
        brier = brier_score_loss(y_val, val_probs)

        # Save model bundle
        model_bundle = {
            "base_model": base_estimator,
            "calibrator": calibrator,
            "feature_columns": FEATURE_COLUMNS,
            "version": "v1.0-lgbm-calibrated",
            "val_auc": float(auc),
            "val_brier": float(brier)
        }
        output_path = MODEL_DIR / "risk_model_v1.pkl"
        with open(output_path, "wb") as f:
            pickle.dump(model_bundle, f)

        print(f"Model saved to {output_path} | Val AUC: {auc:.4f} | Brier Score: {brier:.4f}")
        return {"val_auc": float(auc), "val_brier": float(brier)}


if __name__ == "__main__":
    trainer = CreditRiskTrainer()
    trainer.train_and_calibrate()
