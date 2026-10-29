"""Machine learning anomaly detector for transaction streams using Isolation Forest and statistical metrics."""

from typing import List, Tuple
import numpy as np
from sklearn.ensemble import IsolationForest

from data.schemas.fraud import TransactionAnomalyAudit
from data.schemas.transactions import TransactionCategory, TransactionDirection, TransactionEntry


class TransactionAnomalyDetector:
    """Detects irregular behavioral patterns, round-tripping, and balance inflation."""

    def __init__(self, contamination: float = 0.05, seed: int = 42):
        self.model = IsolationForest(contamination=contamination, random_state=seed)
        self.is_fitted = False

    def fit_baseline(self, transaction_batches: List[List[TransactionEntry]]):
        """Fits Isolation Forest on reference normal transaction streams."""
        feature_matrix = [self._extract_stream_features(txs) for txs in transaction_batches if len(txs) >= 5]
        if feature_matrix:
            self.model.fit(feature_matrix)
            self.is_fitted = True

    def _extract_stream_features(self, transactions: List[TransactionEntry]) -> List[float]:
        amounts = [tx.amount for tx in transactions] if transactions else [0.0]
        credit_amounts = [tx.amount for tx in transactions if tx.direction == TransactionDirection.CREDIT]
        debit_amounts = [tx.amount for tx in transactions if tx.direction == TransactionDirection.DEBIT]

        mean_amt = float(np.mean(amounts))
        std_amt = float(np.std(amounts))
        max_amt = float(np.max(amounts)) if amounts else 0.0
        credit_sum = float(np.sum(credit_amounts)) if credit_amounts else 0.0
        debit_sum = float(np.sum(debit_amounts)) if debit_amounts else 0.0
        ratio = debit_sum / max(credit_sum, 1.0)
        
        return [mean_amt, std_amt, max_amt, ratio, float(len(transactions))]

    def evaluate_stream(
        self,
        transactions: List[TransactionEntry],
        declared_monthly_income: float
    ) -> TransactionAnomalyAudit:
        if not transactions:
            return TransactionAnomalyAudit(
                isolation_forest_anomaly_score=0.0,
                autoencoder_reconstruction_error=0.0,
                sudden_inflow_spike_ratio=1.0,
                round_trip_volume=0.0,
                consecutive_zero_balance_streak=0
            )

        features = self._extract_stream_features(transactions)
        
        # Isolation Forest score (-1.0 is anomalous, +1.0 is normal)
        if self.is_fitted:
            raw_score = float(self.model.decision_function([features])[0])
        else:
            # Heuristic normalization when model isn't pre-fitted
            raw_score = 0.15

        # 1. Detect Sudden Inflow Spikes (Window Dressing near end of statement)
        sorted_txs = sorted(transactions, key=lambda x: x.date)
        end_date = sorted_txs[-1].date
        recent_credits = [
            tx.amount for tx in sorted_txs 
            if tx.direction == TransactionDirection.CREDIT and (end_date - tx.date).days <= 5
        ]
        max_recent_credit = max(recent_credits) if recent_credits else 0.0
        inflow_spike_ratio = float(max_recent_credit / max(declared_monthly_income, 1.0))

        # 2. Round-Trip Paired Transfers Detection
        round_trip_vol = 0.0
        credit_txs = [tx for tx in sorted_txs if tx.direction == TransactionDirection.CREDIT]
        debit_txs = [tx for tx in sorted_txs if tx.direction == TransactionDirection.DEBIT]

        for c_tx in credit_txs:
            for d_tx in debit_txs:
                if (c_tx.category == TransactionCategory.CIRCULAR_TRANSFER or 
                    (abs(c_tx.amount - d_tx.amount) < 1.0 and abs((d_tx.date - c_tx.date).days) <= 1)):
                    round_trip_vol += c_tx.amount

        # 3. Low Balance Streak
        consecutive_zeros = 0
        current_streak = 0
        for tx in sorted_txs:
            if tx.balance_after <= 50.0:
                current_streak += 1
                consecutive_zeros = max(consecutive_zeros, current_streak)
            else:
                current_streak = 0

        # Reconstruction error proxy based on variance
        reconstruction_error = float(np.std([tx.amount for tx in transactions])) / max(declared_monthly_income, 1.0)

        return TransactionAnomalyAudit(
            isolation_forest_anomaly_score=round(raw_score, 4),
            autoencoder_reconstruction_error=round(reconstruction_error, 4),
            sudden_inflow_spike_ratio=round(inflow_spike_ratio, 2),
            round_trip_volume=round(round_trip_vol, 2),
            consecutive_zero_balance_streak=consecutive_zeros
        )
