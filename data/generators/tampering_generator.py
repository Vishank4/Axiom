"""Tampering and fraud vector injector for benchmarking document and behavioral forensics."""

import random
import uuid
from copy import deepcopy
from datetime import timedelta
from typing import List, Tuple

from data.schemas.document import DocumentMetadata
from data.schemas.fraud import FlagSeverity, FlagType, FraudFlag
from data.schemas.transactions import (
    StatementReconciliation,
    TransactionCategory,
    TransactionDirection,
    TransactionEntry,
)

SUSPICIOUS_PDF_PRODUCERS = [
    "Canva PDF Export Engine v2.4",
    "Adobe Acrobat Pro 2024 (Cracked Edition)",
    "iLovePDF Desktop Tool",
    "Smallpdf Online Editor",
    "Wondershare PDFelement 10.1",
    "LibreOffice Draw 7.2 Template"
]


class TamperingInjector:
    """Injects calibrated fraud patterns into clean bank statements and document metadata."""

    def __init__(self, seed: int = 42):
        self.rng = random.Random(seed)

    def inject_metadata_tampering(
        self,
        metadata: DocumentMetadata
    ) -> Tuple[DocumentMetadata, FraudFlag]:
        """Simulates tampering detected via PDF producer tag and editing indicators."""
        tampered_meta = deepcopy(metadata)
        fake_producer = self.rng.choice(SUSPICIOUS_PDF_PRODUCERS)
        tampered_meta.pdf_producer = fake_producer
        tampered_meta.is_tampered_metadata = True

        flag = FraudFlag(
            flag_id=f"FLAG-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:8].upper()}",
            flag_type=FlagType.METADATA_TAMPERED,
            severity=FlagSeverity.HIGH,
            title="Suspicious PDF Generation Tool",
            description=f"Document was generated or edited using '{fake_producer}' instead of a recognized core banking platform.",
            evidence_snippet=f"PDF Producer Tag: {fake_producer}",
            is_hard_block=False
        )
        return tampered_meta, flag

    def inject_arithmetic_tampering(
        self,
        transactions: List[TransactionEntry],
        reconciliation: StatementReconciliation
    ) -> Tuple[List[TransactionEntry], StatementReconciliation, FraudFlag]:
        """Edits an inflow amount on the document without updating the running balance, creating an arithmetic discrepancy."""
        tampered_txs = deepcopy(transactions)
        tampered_recon = deepcopy(reconciliation)

        # Locate a salary or credit transaction
        credit_indices = [
            i for i, tx in enumerate(tampered_txs) 
            if tx.direction == TransactionDirection.CREDIT
        ]
        if not credit_indices:
            idx = 0
        else:
            idx = self.rng.choice(credit_indices)

        target_tx = tampered_txs[idx]
        original_amount = target_tx.amount
        # Artificially inflate the amount shown on statement line item
        inflated_amount = round(original_amount * self.rng.uniform(2.0, 3.5), 2)
        target_tx.amount = inflated_amount

        # Note: Do NOT update running balance or total_credits
        # Recalculate verification to catch the fraud
        tampered_recon.total_credits = round(tampered_recon.total_credits + (inflated_amount - original_amount), 2)
        tampered_recon.calculated_closing_balance = round(
            tampered_recon.opening_balance + tampered_recon.total_credits - tampered_recon.total_debits, 2
        )
        tampered_recon.discrepancy_amount = round(
            abs(tampered_recon.closing_balance - tampered_recon.calculated_closing_balance), 2
        )
        tampered_recon.is_arithmetically_valid = False
        tampered_recon.validation_notes.append(
            f"Arithmetic discrepancy detected: Stated closing balance ({tampered_recon.closing_balance}) does not match calculated balance ({tampered_recon.calculated_closing_balance})."
        )

        flag = FraudFlag(
            flag_id=f"FLAG-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:8].upper()}",
            flag_type=FlagType.ARITHMETIC_MISMATCH,
            severity=FlagSeverity.CRITICAL,
            title="Statement Arithmetic Ledger Discrepancy",
            description=f"Running balance calculation fails by INR {tampered_recon.discrepancy_amount}. Individual transaction amount was altered without ledger reconciliation.",
            evidence_snippet=f"Transaction {target_tx.transaction_id} line amount INR {inflated_amount} breaks balance chain.",
            is_hard_block=True
        )
        return tampered_txs, tampered_recon, flag

    def inject_round_tripping(
        self,
        transactions: List[TransactionEntry]
    ) -> Tuple[List[TransactionEntry], FraudFlag]:
        """Injects circular transactions (inflow followed by immediate equal outflow to mirror entity)."""
        tampered_txs = deepcopy(transactions)
        target_date = tampered_txs[-1].date - timedelta(days=self.rng.randint(5, 15))
        round_trip_amount = round(self.rng.choice([50_000.0, 85_000.0, 120_000.0, 200_000.0]), 2)
        
        last_balance = tampered_txs[-1].balance_after
        inflow_balance = round(last_balance + round_trip_amount, 2)
        outflow_balance = last_balance

        inflow_tx = TransactionEntry(
            transaction_id=f"TXN-RT-IN-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:6].upper()}",
            date=target_date,
            narration="IMPS/CIRCULAR_CR/SHREE_TRADERS_AC/CR",
            direction=TransactionDirection.CREDIT,
            amount=round_trip_amount,
            balance_after=inflow_balance,
            category=TransactionCategory.CIRCULAR_TRANSFER,
            counterparty_vpa="shree.traders@axis",
            is_suspicious_round_trip=True
        )

        outflow_tx = TransactionEntry(
            transaction_id=f"TXN-RT-OUT-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:6].upper()}",
            date=target_date,
            narration="IMPS/CIRCULAR_DR/SHREE_TRADERS_AC/DR",
            direction=TransactionDirection.DEBIT,
            amount=round_trip_amount,
            balance_after=outflow_balance,
            category=TransactionCategory.CIRCULAR_TRANSFER,
            counterparty_vpa="shree.traders@axis",
            is_suspicious_round_trip=True
        )

        tampered_txs.append(inflow_tx)
        tampered_txs.append(outflow_tx)
        tampered_txs.sort(key=lambda x: x.date)

        flag = FraudFlag(
            flag_id=f"FLAG-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:8].upper()}",
            flag_type=FlagType.ROUND_TRIPPING_BURST,
            severity=FlagSeverity.HIGH,
            title="Circular Round-Tripping Transaction Pattern",
            description=f"Rapid inflow and identical outflow of INR {round_trip_amount} observed on {target_date} with counterparty 'SHREE_TRADERS_AC'.",
            evidence_snippet=f"Paired transactions: {inflow_tx.transaction_id} and {outflow_tx.transaction_id}",
            is_hard_block=False
        )
        return tampered_txs, flag

    def inject_window_dressing(
        self,
        transactions: List[TransactionEntry]
    ) -> Tuple[List[TransactionEntry], FraudFlag]:
        """Artificially pumps balance 2 days before statement closing to game underwriting criteria."""
        tampered_txs = deepcopy(transactions)
        penultimate_date = tampered_txs[-1].date - timedelta(days=2)
        pump_amount = round(self.rng.choice([75_000.0, 150_000.0, 250_000.0]), 2)
        
        last_balance = tampered_txs[-1].balance_after
        new_balance = round(last_balance + pump_amount, 2)

        pump_tx = TransactionEntry(
            transaction_id=f"TXN-WD-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:6].upper()}",
            date=penultimate_date,
            narration="IMPS/INSTANT_TRANSFER/PRIVATE_CREDIT/CR",
            direction=TransactionDirection.CREDIT,
            amount=pump_amount,
            balance_after=new_balance,
            category=TransactionCategory.BUSINESS_INFLOW,
            counterparty_vpa="private.funding@okhdfc"
        )
        tampered_txs.append(pump_tx)
        tampered_txs.sort(key=lambda x: x.date)

        flag = FraudFlag(
            flag_id=f"FLAG-{uuid.UUID(int=self.rng.getrandbits(128)).hex[:8].upper()}",
            flag_type=FlagType.WINDOW_DRESSING_SPIKE,
            severity=FlagSeverity.MEDIUM,
            title="Pre-Application Balance Inflation Spike",
            description=f"Uncharacteristic large credit of INR {pump_amount} received 2 days before application submission.",
            evidence_snippet=f"Txn {pump_tx.transaction_id} caused an isolated 400%+ spike in closing balance.",
            is_hard_block=False
        )
        return tampered_txs, flag
