"""
RQ1 Evaluation: Document Extraction and Reconciliation Accuracy.
Research Question 1:
Does dedicated document-parsing and arithmetic ledger verification outperform
naive extraction, and what is the reconciliation pass rate, latency, and failure mode breakdown?
"""

import json
import time
from pathlib import Path
from typing import Dict, Any, List

from data.schemas.document import DocumentMetadata
from data.schemas.transactions import TransactionEntry
from services.document_intelligence.validator import LedgerReconciliationValidator
from services.document_intelligence.forensics import DocumentForensics


def evaluate_rq1(
    test_path: str = "data/generated/test/test_dataset.json",
    adversarial_path: str = "data/generated/adversarial/adversarial_dataset.json",
) -> Dict[str, Any]:
    validator = LedgerReconciliationValidator()
    forensics = DocumentForensics()

    results = {
        "benchmark": "RQ1: Document Extraction & Ledger Reconciliation Integrity",
        "clean_test_set": {},
        "adversarial_set": {},
        "overall": {},
    }

    # 1. Clean test set
    with open(test_path, "r", encoding="utf-8") as f:
        clean_cases = json.load(f)

    clean_latencies = []
    clean_reconciled = 0
    clean_total = len(clean_cases)

    for case in clean_cases:
        t0 = time.perf_counter()
        tx_entries = [TransactionEntry(**t) for t in case.get("transactions", [])]
        recon_data = case.get("reconciliation", {})
        
        opening = float(recon_data.get("opening_balance", 0.0))
        closing = float(recon_data.get("closing_balance", 0.0))
        credits = float(recon_data.get("total_credits", 0.0))
        debits = float(recon_data.get("total_debits", 0.0))
        
        # Validate ledger arithmetic
        val_result = validator.validate_statement_ledger(
            tx_entries, opening, closing, credits, debits
        )
        elapsed = (time.perf_counter() - t0) * 1000.0
        clean_latencies.append(elapsed)

        if val_result.is_arithmetically_valid:
            clean_reconciled += 1

    clean_pass_rate = (clean_reconciled / clean_total) * 100.0 if clean_total > 0 else 0.0
    results["clean_test_set"] = {
        "total_cases": clean_total,
        "reconciled_cases": clean_reconciled,
        "reconciliation_pass_rate_pct": round(clean_pass_rate, 2),
        "mean_latency_ms": round(sum(clean_latencies) / len(clean_latencies), 3),
        "p95_latency_ms": round(sorted(clean_latencies)[int(0.95 * len(clean_latencies))], 3),
    }

    # 2. Adversarial set
    with open(adversarial_path, "r", encoding="utf-8") as f:
        adv_cases = json.load(f)

    adv_latencies = []
    adv_tamper_detected = 0
    adv_reconciled = 0
    adv_total = len(adv_cases)
    failure_breakdown = {
        "ARITHMETIC_MISMATCH": 0,
        "METADATA_SUSPICIOUS": 0,
        "PASSED_CHECKS": 0,
    }

    for case in adv_cases:
        t0 = time.perf_counter()
        tx_entries = [TransactionEntry(**t) for t in case.get("transactions", [])]
        recon_data = case.get("reconciliation", {})
        meta_dict = case.get("document_metadata", {})

        opening = float(recon_data.get("opening_balance", 0.0))
        closing = float(recon_data.get("closing_balance", 0.0))
        credits = float(recon_data.get("total_credits", 0.0))
        debits = float(recon_data.get("total_debits", 0.0))

        # Validate ledger
        val_result = validator.validate_statement_ledger(
            tx_entries, opening, closing, credits, debits
        )
        # Validate metadata forensics
        metadata = DocumentMetadata(
            filename=meta_dict.get("filename", "statement.pdf"),
            file_size_bytes=meta_dict.get("file_size_bytes", 120000),
            mime_type="application/pdf",
            sha256_hash=meta_dict.get("sha256", "hash_test"),
            pdf_producer=meta_dict.get("producer", "Canva Editor"),
        )
        app_id = case.get("applicant", {}).get("applicant_id", "APP-UNKNOWN")
        audit, flags = forensics.inspect_metadata(metadata, app_id)

        elapsed = (time.perf_counter() - t0) * 1000.0
        adv_latencies.append(elapsed)

        is_arithmetic_fail = not val_result.is_arithmetically_valid
        is_metadata_fail = audit.is_producer_suspicious or audit.is_duplicate or len(flags) > 0

        if is_arithmetic_fail:
            failure_breakdown["ARITHMETIC_MISMATCH"] += 1
        elif is_metadata_fail:
            failure_breakdown["METADATA_SUSPICIOUS"] += 1
        else:
            failure_breakdown["PASSED_CHECKS"] += 1

        if is_arithmetic_fail or is_metadata_fail:
            adv_tamper_detected += 1
        if val_result.is_arithmetically_valid:
            adv_reconciled += 1

    adv_detect_rate = (adv_tamper_detected / adv_total) * 100.0 if adv_total > 0 else 0.0
    results["adversarial_set"] = {
        "total_cases": adv_total,
        "tamper_detected_cases": adv_tamper_detected,
        "tamper_detection_rate_pct": round(adv_detect_rate, 2),
        "failure_mode_breakdown": failure_breakdown,
        "mean_latency_ms": round(sum(adv_latencies) / len(adv_latencies), 3),
    }

    results["overall"] = {
        "clean_reconciliation_pass_rate": f"{results['clean_test_set']['reconciliation_pass_rate_pct']}%",
        "adversarial_tamper_detection_rate": f"{results['adversarial_set']['tamper_detection_rate_pct']}%",
        "avg_pipeline_overhead_ms": f"{results['clean_test_set']['mean_latency_ms']} ms",
    }

    return results


if __name__ == "__main__":
    report = evaluate_rq1()
    print(json.dumps(report, indent=2))
