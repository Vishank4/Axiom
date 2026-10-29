"""Deterministic fraud and anomaly rule engine."""

import uuid
from typing import List, Tuple
from data.schemas.applicant import ApplicantProfile
from data.schemas.fraud import (
    DocumentIntegrityAudit,
    FlagSeverity,
    FlagType,
    FraudFlag,
    TransactionAnomalyAudit,
)
from data.schemas.transactions import StatementReconciliation


class FraudRulesEngine:
    """Evaluates explicit, auditable fraud policies against extracted financial evidence."""

    def evaluate_rules(
        self,
        applicant: ApplicantProfile,
        reconciliation: StatementReconciliation,
        doc_audits: List[DocumentIntegrityAudit],
        txn_audit: TransactionAnomalyAudit
    ) -> Tuple[List[FraudFlag], bool]:
        flags: List[FraudFlag] = []
        hard_block = False

        # Rule 1: Arithmetic Reconciliation Failure (Hard Block)
        if not reconciliation.is_arithmetically_valid or reconciliation.discrepancy_amount > 0.05:
            flags.append(FraudFlag(
                flag_id=f"FLAG-ARITH-{uuid.uuid4().hex[:6]}",
                flag_type=FlagType.ARITHMETIC_MISMATCH,
                severity=FlagSeverity.CRITICAL,
                title="Statement Ledger Discrepancy",
                description=f"Ledger reconciliation failed with an unexplained discrepancy of INR {reconciliation.discrepancy_amount:.2f}.",
                evidence_snippet=f"Opening: {reconciliation.opening_balance}, Calculated Closing: {reconciliation.calculated_closing_balance}, Stated Closing: {reconciliation.closing_balance}",
                is_hard_block=True
            ))
            hard_block = True

        # Rule 2: Window Dressing (Balance Inflation right before application)
        if txn_audit.sudden_inflow_spike_ratio >= 2.5:
            flags.append(FraudFlag(
                flag_id=f"FLAG-WD-{uuid.uuid4().hex[:6]}",
                flag_type=FlagType.WINDOW_DRESSING_SPIKE,
                severity=FlagSeverity.HIGH,
                title="Pre-Application Balance Inflation",
                description=f"An isolated credit of {txn_audit.sudden_inflow_spike_ratio:.1f}x declared monthly income occurred within 5 days of statement close.",
                evidence_snippet=f"Inflow Spike Ratio: {txn_audit.sudden_inflow_spike_ratio:.2f}",
                is_hard_block=False
            ))

        # Rule 3: Circular Round-Tripping Transfers
        if txn_audit.round_trip_volume > 0.5 * applicant.declared_monthly_income:
            flags.append(FraudFlag(
                flag_id=f"FLAG-RT-{uuid.uuid4().hex[:6]}",
                flag_type=FlagType.ROUND_TRIPPING_BURST,
                severity=FlagSeverity.HIGH,
                title="Suspicious Circular Round-Trip Volume",
                description=f"Detected circular paired transfers totaling INR {txn_audit.round_trip_volume:.2f}.",
                evidence_snippet=f"Total Round Trip Volume: INR {txn_audit.round_trip_volume:.2f}",
                is_hard_block=False
            ))

        # Rule 4: Duplicate Document Reuse (Hard Block)
        for doc_audit in doc_audits:
            if doc_audit.is_duplicate:
                flags.append(FraudFlag(
                    flag_id=f"FLAG-DUP-{uuid.uuid4().hex[:6]}",
                    flag_type=FlagType.DUPLICATE_DOCUMENT,
                    severity=FlagSeverity.CRITICAL,
                    title="Document File Hash Reused",
                    description=f"Document SHA-256 hash was previously submitted under application '{doc_audit.duplicate_application_id}'.",
                    evidence_snippet=f"SHA-256: {doc_audit.sha256_hash}",
                    is_hard_block=True
                ))
                hard_block = True

        # Rule 5: Non-Institutional Document Generator
        for doc_audit in doc_audits:
            if doc_audit.is_producer_suspicious:
                flags.append(FraudFlag(
                    flag_id=f"FLAG-META-{uuid.uuid4().hex[:6]}",
                    flag_type=FlagType.METADATA_TAMPERED,
                    severity=FlagSeverity.HIGH,
                    title="Suspicious PDF Authoring Tool",
                    description=f"Document generated using unauthorized editor: {doc_audit.pdf_producer}.",
                    evidence_snippet=f"Producer: {doc_audit.pdf_producer}",
                    is_hard_block=False
                ))

        return flags, hard_block
