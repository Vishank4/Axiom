"""Pre-configured demo cases representing key borrower archetypes for live demonstration."""

from datetime import date, datetime, timezone
from typing import Any, Dict, List

from data.schemas.applicant import ApplicantProfile, EmploymentType
from data.schemas.document import (
    BoundingBox,
    DocumentMetadata,
    DocumentRecord,
    DocumentType,
    FieldProvenance,
    ParseStatus,
)
from data.schemas.transactions import (
    StatementReconciliation,
    TransactionCategory,
    TransactionDirection,
    TransactionEntry,
)


def get_sanjay_case() -> Dict[str, Any]:
    """Archetype 1: Prime Salaried professional. High credit score, clean verification."""
    applicant = ApplicantProfile(
        applicant_id="APP-SANJAY-01",
        first_name="Sanjay",
        last_name="Kumar",
        email="sanjay.kumar@techcorp.in",
        phone_masked="+91-98****1234",
        age=34,
        employment_type=EmploymentType.SALARIED,
        declared_monthly_income=85000.0,
        requested_amount=250000.0,
        requested_tenure_months=18,
        existing_monthly_obligations=12000.0,
    )

    transactions = [
        TransactionEntry(transaction_id="TXN-SK-01", date=date(2026, 1, 5), narration="SALARY CREDIT - INFOSYS TECHNOLOGIES", direction=TransactionDirection.CREDIT, amount=84200.0, balance_after=118450.0, category=TransactionCategory.SALARY),
        TransactionEntry(transaction_id="TXN-SK-02", date=date(2026, 1, 7), narration="RENT PAYMENT VIA NEFT", direction=TransactionDirection.DEBIT, amount=22000.0, balance_after=96450.0, category=TransactionCategory.RENT),
        TransactionEntry(transaction_id="TXN-SK-03", date=date(2026, 1, 10), narration="HDFC CAR LOAN EMI AUTO DEBIT", direction=TransactionDirection.DEBIT, amount=12000.0, balance_after=84450.0, category=TransactionCategory.LOAN_EMI),
        TransactionEntry(transaction_id="TXN-SK-04", date=date(2026, 1, 15), narration="BESCOM ELECTRICITY BILL", direction=TransactionDirection.DEBIT, amount=2450.0, balance_after=82000.0, category=TransactionCategory.UTILITY_BILL),
        TransactionEntry(transaction_id="TXN-SK-05", date=date(2026, 2, 5), narration="SALARY CREDIT - INFOSYS TECHNOLOGIES", direction=TransactionDirection.CREDIT, amount=84200.0, balance_after=166200.0, category=TransactionCategory.SALARY),
        TransactionEntry(transaction_id="TXN-SK-06", date=date(2026, 2, 7), narration="RENT PAYMENT VIA NEFT", direction=TransactionDirection.DEBIT, amount=22000.0, balance_after=144200.0, category=TransactionCategory.RENT),
        TransactionEntry(transaction_id="TXN-SK-07", date=date(2026, 2, 10), narration="HDFC CAR LOAN EMI AUTO DEBIT", direction=TransactionDirection.DEBIT, amount=12000.0, balance_after=132200.0, category=TransactionCategory.LOAN_EMI),
        TransactionEntry(transaction_id="TXN-SK-08", date=date(2026, 3, 5), narration="SALARY CREDIT - INFOSYS TECHNOLOGIES", direction=TransactionDirection.CREDIT, amount=85100.0, balance_after=217300.0, category=TransactionCategory.SALARY),
        TransactionEntry(transaction_id="TXN-SK-09", date=date(2026, 3, 7), narration="RENT PAYMENT VIA NEFT", direction=TransactionDirection.DEBIT, amount=22000.0, balance_after=195300.0, category=TransactionCategory.RENT),
        TransactionEntry(transaction_id="TXN-SK-10", date=date(2026, 3, 10), narration="HDFC CAR LOAN EMI AUTO DEBIT", direction=TransactionDirection.DEBIT, amount=12000.0, balance_after=183300.0, category=TransactionCategory.LOAN_EMI),
    ]

    opening = 34250.0
    closing = 183300.0

    doc_meta = DocumentMetadata(
        filename="hdfc_bank_statement_sanjay.pdf",
        file_size_bytes=248102,
        mime_type="application/pdf",
        sha256_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        page_count=3,
        pdf_producer="HDFC Core Banking Document Service v4.1",
        is_tampered_metadata=False,
    )

    doc = DocumentRecord(
        document_id="DOC-HDFC-SANJAY-01",
        application_id=applicant.applicant_id,
        document_type=DocumentType.BANK_STATEMENT,
        storage_path="uploads/hdfc_bank_statement_sanjay.pdf",
        metadata=doc_meta,
        quality_score=0.98,
        parse_status=ParseStatus.SUCCESS,
    )

    return {
        "applicant": applicant,
        "transactions": transactions,
        "opening_balance": opening,
        "closing_balance": closing,
        "documents": [doc],
    }


def get_riya_case() -> Dict[str, Any]:
    """Archetype 2: Gig economy worker. Multi-platform earnings, variable income, referral route."""
    applicant = ApplicantProfile(
        applicant_id="APP-RIYA-02",
        first_name="Riya",
        last_name="Sharma",
        email="riya.sharma@deliverypartners.in",
        phone_masked="+91-97****5678",
        age=24,
        employment_type=EmploymentType.GIG_WORKER,
        declared_monthly_income=38000.0,
        requested_amount=65000.0,
        requested_tenure_months=6,
        existing_monthly_obligations=4500.0,
    )

    transactions = [
        TransactionEntry(transaction_id="TXN-RS-01", date=date(2026, 1, 4), narration="SWIGGY WEEKLY PAYOUT", direction=TransactionDirection.CREDIT, amount=7450.0, balance_after=11570.0, category=TransactionCategory.GIG_PAYOUT),
        TransactionEntry(transaction_id="TXN-RS-02", date=date(2026, 1, 11), narration="ZOMATO DELIVERY EARNINGS", direction=TransactionDirection.CREDIT, amount=6200.0, balance_after=17770.0, category=TransactionCategory.GIG_PAYOUT),
        TransactionEntry(transaction_id="TXN-RS-03", date=date(2026, 1, 15), narration="TWO WHEELER EMI BAJAJ FIN", direction=TransactionDirection.DEBIT, amount=4500.0, balance_after=13270.0, category=TransactionCategory.LOAN_EMI),
        TransactionEntry(transaction_id="TXN-RS-04", date=date(2026, 1, 18), narration="ZEPTO HYPERLOCAL SETTLEMENT", direction=TransactionDirection.CREDIT, amount=5100.0, balance_after=18370.0, category=TransactionCategory.GIG_PAYOUT),
        TransactionEntry(transaction_id="TXN-RS-05", date=date(2026, 1, 25), narration="PETROL PUMP HPCL UPI", direction=TransactionDirection.DEBIT, amount=2800.0, balance_after=15570.0, category=TransactionCategory.OTHER),
        TransactionEntry(transaction_id="TXN-RS-06", date=date(2026, 2, 4), narration="SWIGGY WEEKLY PAYOUT", direction=TransactionDirection.CREDIT, amount=8100.0, balance_after=23670.0, category=TransactionCategory.GIG_PAYOUT),
        TransactionEntry(transaction_id="TXN-RS-07", date=date(2026, 2, 11), narration="ZOMATO DELIVERY EARNINGS", direction=TransactionDirection.CREDIT, amount=4200.0, balance_after=27870.0, category=TransactionCategory.GIG_PAYOUT),
        TransactionEntry(transaction_id="TXN-RS-08", date=date(2026, 2, 15), narration="TWO WHEELER EMI BAJAJ FIN", direction=TransactionDirection.DEBIT, amount=4500.0, balance_after=23370.0, category=TransactionCategory.LOAN_EMI),
        TransactionEntry(transaction_id="TXN-RS-09", date=date(2026, 2, 28), narration="UPI ATM CASH WITHDRAWAL", direction=TransactionDirection.DEBIT, amount=15000.0, balance_after=8370.0, category=TransactionCategory.CASH_WITHDRAWAL),
    ]

    opening = 4120.0
    closing = 8370.0

    doc_meta = DocumentMetadata(
        filename="axis_statement_riya.pdf",
        file_size_bytes=184320,
        mime_type="application/pdf",
        sha256_hash="d41d8cd98f00b204e9800998ecf8427e1234567890abcdef1234567890abcdef",
        page_count=2,
        pdf_producer="Axis Bank Online Statement Generator",
        is_tampered_metadata=False,
    )

    doc = DocumentRecord(
        document_id="DOC-AXIS-RIYA-02",
        application_id=applicant.applicant_id,
        document_type=DocumentType.BANK_STATEMENT,
        storage_path="uploads/axis_statement_riya.pdf",
        metadata=doc_meta,
        quality_score=0.92,
        parse_status=ParseStatus.SUCCESS,
    )

    return {
        "applicant": applicant,
        "transactions": transactions,
        "opening_balance": opening,
        "closing_balance": closing,
        "documents": [doc],
    }


def get_vikram_case() -> Dict[str, Any]:
    """Archetype 3: Fraud case. Tampered document via Canva, arithmetic discrepancy of INR 50k."""
    applicant = ApplicantProfile(
        applicant_id="APP-VIKRAM-03",
        first_name="Vikram",
        last_name="Patel",
        email="vikram.patel@vendorstore.in",
        phone_masked="+91-99****9012",
        age=42,
        employment_type=EmploymentType.MICRO_VENDOR,
        declared_monthly_income=95000.0,
        requested_amount=350000.0,
        requested_tenure_months=12,
        existing_monthly_obligations=8000.0,
    )

    # Note the intentional discrepancy:
    # Opening 12,000 + Credits (1,20,000 + 45,000 + 80,000 = 2,45,000) - Debits (65,000 + 57,000 = 1,22,000)
    # Calculated closing = 12,000 + 2,45,000 - 1,22,000 = 1,35,000
    # But stated closing balance is 1,85,000! Discrepancy = INR 50,000.
    transactions = [
        TransactionEntry(transaction_id="TXN-VP-01", date=date(2026, 1, 5), narration="CUSTOMER BULK ORDER CASH CREDIT", direction=TransactionDirection.CREDIT, amount=120000.0, balance_after=132000.0, category=TransactionCategory.BUSINESS_INFLOW, is_suspicious_round_trip=True),
        TransactionEntry(transaction_id="TXN-VP-02", date=date(2026, 1, 6), narration="IMPS TRANSFER TO SAME PARTY ACCT", direction=TransactionDirection.DEBIT, amount=65000.0, balance_after=67000.0, category=TransactionCategory.CIRCULAR_TRANSFER, is_suspicious_round_trip=True),
        TransactionEntry(transaction_id="TXN-VP-03", date=date(2026, 1, 15), narration="LOCAL VENDOR PAYMENT", direction=TransactionDirection.DEBIT, amount=57000.0, balance_after=10000.0, category=TransactionCategory.OTHER),
        TransactionEntry(transaction_id="TXN-VP-04", date=date(2026, 2, 3), narration="INFLATED CREDIT INFLOW", direction=TransactionDirection.CREDIT, amount=45000.0, balance_after=55000.0, category=TransactionCategory.BUSINESS_INFLOW, is_suspicious_round_trip=True),
        TransactionEntry(transaction_id="TXN-VP-05", date=date(2026, 2, 20), narration="RTGS BULK FUNDS TRANSFER", direction=TransactionDirection.CREDIT, amount=80000.0, balance_after=135000.0, category=TransactionCategory.BUSINESS_INFLOW),
    ]

    opening = 12000.0
    stated_closing = 185000.0  # Intentional discrepancy of 50,000

    doc_meta = DocumentMetadata(
        filename="bank_statement_vikram_edited.pdf",
        file_size_bytes=104857,
        mime_type="application/pdf",
        sha256_hash="fa12bc448900acfe1299887766554433221100aabbccddeeff00112233445566",
        page_count=1,
        pdf_producer="Canva PDF Export Engine v2.4",  # Suspicious editor
        is_tampered_metadata=True,
    )

    doc = DocumentRecord(
        document_id="DOC-TAMPERED-VIKRAM-03",
        application_id=applicant.applicant_id,
        document_type=DocumentType.BANK_STATEMENT,
        storage_path="uploads/bank_statement_vikram_edited.pdf",
        metadata=doc_meta,
        quality_score=0.65,
        parse_status=ParseStatus.TAMPER_SUSPECTED,
    )

    return {
        "applicant": applicant,
        "transactions": transactions,
        "opening_balance": opening,
        "closing_balance": stated_closing,
        "documents": [doc],
    }


def get_all_demo_cases() -> List[Dict[str, Any]]:
    return [get_sanjay_case(), get_riya_case(), get_vikram_case()]
