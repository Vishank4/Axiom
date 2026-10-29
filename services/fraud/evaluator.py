"""Unified fraud assessment evaluator integrating document forensics, behavioral anomalies, and rule policies."""

from typing import List, Optional
from datetime import datetime, timezone
from data.schemas.applicant import ApplicantProfile
from data.schemas.fraud import (
    DocumentIntegrityAudit,
    FraudAssessment,
    FraudFlag,
    TransactionAnomalyAudit,
)
from data.schemas.transactions import StatementReconciliation, TransactionEntry
from services.fraud.anomaly_detector import TransactionAnomalyDetector
from services.fraud.rules_engine import FraudRulesEngine


class FraudEvaluator:
    """Evaluates comprehensive fraud risk across document and behavioral dimensions."""

    def __init__(self):
        self.anomaly_detector = TransactionAnomalyDetector()
        self.rules_engine = FraudRulesEngine()

    def assess_case(
        self,
        applicant: ApplicantProfile,
        transactions: List[TransactionEntry],
        reconciliation: StatementReconciliation,
        document_audits: List[DocumentIntegrityAudit]
    ) -> FraudAssessment:
        # 1. Behavioral anomaly analysis
        txn_audit = self.anomaly_detector.evaluate_stream(
            transactions=transactions,
            declared_monthly_income=applicant.declared_monthly_income
        )

        # 2. Rule evaluation
        rule_flags, hard_block = self.rules_engine.evaluate_rules(
            applicant=applicant,
            reconciliation=reconciliation,
            doc_audits=document_audits,
            txn_audit=txn_audit
        )

        # 3. Overall fraud score calculation [0.0 - 1.0]
        # Base penalty per flag severity
        severity_weights = {
            "LOW": 0.10,
            "MEDIUM": 0.25,
            "HIGH": 0.50,
            "CRITICAL": 0.85
        }
        score = 0.05 # Baseline clean score
        for flag in rule_flags:
            score += severity_weights.get(flag.severity.value, 0.20)

        # Boost score if ML isolation forest indicates extreme outlier
        if txn_audit.isolation_forest_anomaly_score < -0.15:
            score += 0.25

        overall_score = min(round(score, 4), 1.0)
        if hard_block:
            overall_score = max(overall_score, 0.90)

        return FraudAssessment(
            application_id=applicant.applicant_id,
            overall_fraud_score=overall_score,
            hard_block_triggered=hard_block,
            flags=rule_flags,
            document_audits=document_audits,
            transaction_audit=txn_audit,
            assessed_at=datetime.now(timezone.utc)
        )
