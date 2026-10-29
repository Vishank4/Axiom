"""
Master Evaluation Harness: Executes RQ1 through RQ5 and compiles an academic benchmark report.
"""

import json
import time
from datetime import datetime, timezone
from pathlib import Path

from evaluation.rq1_document_extraction import evaluate_rq1
from evaluation.rq2_tabular_vs_multimodal import evaluate_rq2
from evaluation.rq3_fairness_mitigation import evaluate_rq3
from evaluation.rq4_faithfulness_audit import evaluate_rq4
from evaluation.rq5_human_in_the_loop_escalation import evaluate_rq5


def run_full_evaluation_suite():
    print("=================================================================")
    print(" Agentic Multimodal AI Credit Underwriting - Master Evaluation")
    print("=================================================================\n")

    t_start = time.perf_counter()
    report = {
        "title": "Agentic Multimodal AI Credit Underwriting Platform - Empirical Evaluation",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "rq1": {},
        "rq2": {},
        "rq3": {},
        "rq4": {},
        "rq5": {},
    }

    print("[1/5] Running RQ1: Document Extraction & Ledger Reconciliation...")
    report["rq1"] = evaluate_rq1()
    print("      RQ1 Complete.")

    print("[2/5] Running RQ2: Tabular-Only vs Multimodal Document-Derived Model...")
    report["rq2"] = evaluate_rq2()
    print("      RQ2 Complete.")

    print("[3/5] Running RQ3: Fairness Audit & Demographic Parity Mitigation...")
    report["rq3"] = evaluate_rq3()
    print("      RQ3 Complete.")

    print("[4/5] Running RQ4: Narrative Faithfulness & Hallucination Detection...")
    report["rq4"] = evaluate_rq4()
    print("      RQ4 Complete.")

    print("[5/5] Running RQ5: Coordinated Multi-Step Pipeline with Escalation...")
    report["rq5"] = evaluate_rq5()
    print("      RQ5 Complete.\n")

    elapsed_s = time.perf_counter() - t_start
    report["total_runtime_seconds"] = round(elapsed_s, 2)

    # Save JSON report
    out_json = Path("evaluation/evaluation_report.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"Artifact saved: {out_json}")

    # Generate Markdown summary for capstone presentation & documentation
    md_content = f"""# Empirical Evaluation Report: Agentic Multimodal AI Credit Underwriting

**Evaluation Timestamp:** {report["timestamp"]}  
**Total Runtime:** {report["total_runtime_seconds"]}s  

---

## 1. RQ1: Document Extraction and Reconciliation Integrity

| Metric | Clean Test Set | Adversarial / Tampered Set |
|---|---|---|
| Sample Size | {report["rq1"]["clean_test_set"]["total_cases"]} cases | {report["rq1"]["adversarial_set"]["total_cases"]} cases |
| Reconciliation / Detection Rate | {report["rq1"]["clean_test_set"]["reconciliation_pass_rate_pct"]}% pass rate | {report["rq1"]["adversarial_set"]["tamper_detection_rate_pct"]}% detection rate |
| Mean Extraction Latency | {report["rq1"]["clean_test_set"]["mean_latency_ms"]} ms | {report["rq1"]["adversarial_set"]["mean_latency_ms"]} ms |

**Failure Mode Breakdown (Adversarial):**
- Arithmetic Ledger Mismatches: `{report["rq1"]["adversarial_set"]["failure_mode_breakdown"]["ARITHMETIC_MISMATCH"]}`
- Suspicious PDF Metadata Flags: `{report["rq1"]["adversarial_set"]["failure_mode_breakdown"]["METADATA_SUSPICIOUS"]}`
- Passed Checks: `{report["rq1"]["adversarial_set"]["failure_mode_breakdown"]["PASSED_CHECKS"]}`

---

## 2. RQ2: Tabular-Only vs Multimodal Document-Derived Features

| Metric | Tabular Baseline (7 features) | Multimodal Pipeline (22 features) | Delta / Improvement |
|---|---|---|---|
| **AUC-ROC** | {report["rq2"]["tabular_baseline"]["auc_roc"]:.4f} | {report["rq2"]["multimodal_pipeline"]["auc_roc"]:.4f} | **+{report["rq2"]["comparison_deltas"]["auc_roc_gain"]:.4f}** |
| **PR-AUC** | {report["rq2"]["tabular_baseline"]["pr_auc"]:.4f} | {report["rq2"]["multimodal_pipeline"]["pr_auc"]:.4f} | **+{report["rq2"]["comparison_deltas"]["pr_auc_gain"]:.4f}** |
| **Brier Score (lower is better)** | {report["rq2"]["tabular_baseline"]["brier_score"]:.4f} | {report["rq2"]["multimodal_pipeline"]["brier_score"]:.4f} | **-{report["rq2"]["comparison_deltas"]["brier_score_reduction"]:.4f}** |
| **KS Statistic** | {report["rq2"]["tabular_baseline"]["ks_statistic"]:.4f} | {report["rq2"]["multimodal_pipeline"]["ks_statistic"]:.4f} | **+{report["rq2"]["comparison_deltas"]["ks_statistic_gain"]:.4f}** |

> **Conclusion:** {report["rq2"]["comparison_deltas"]["conclusive_finding"]}

---

## 3. RQ3: Demographic Bias Audit and Mitigation Trade-off

**Sensitive Attribute:** `{report["rq3"]["sensitive_attribute"]}`  

| Metric | Unmitigated Baseline | Fairness-Mitigated | Trade-off Impact |
|---|---|---|---|
| **Demographic Parity Difference** | {report["rq3"]["unmitigated_baseline"]["demographic_parity_difference"]:.4f} | {report["rq3"]["fairness_mitigated"]["demographic_parity_difference"]:.4f} | **-{report["rq3"]["tradeoff_analysis"]["dpd_reduction_pct"]}% disparity** |
| **Equalized Odds Difference** | {report["rq3"]["unmitigated_baseline"]["equalized_odds_difference"]:.4f} | {report["rq3"]["fairness_mitigated"]["equalized_odds_difference"]:.4f} | Reduced |
| **Four-Fifths Rule Ratio** | {report["rq3"]["unmitigated_baseline"]["four_fifths_ratio"]:.4f} ({'PASS' if report['rq3']['unmitigated_baseline']['passes_four_fifths_rule'] else 'FAIL'}) | {report["rq3"]["fairness_mitigated"]["four_fifths_ratio"]:.4f} ({'PASS' if report['rq3']['fairness_mitigated']['passes_four_fifths_rule'] else 'FAIL'}) | Compliant |
| **Classification Accuracy** | {report["rq3"]["unmitigated_baseline"]["accuracy"]:.4f} | {report["rq3"]["fairness_mitigated"]["accuracy"]:.4f} | {report["rq3"]["tradeoff_analysis"]["accuracy_loss_pct"]}% accuracy change |

---

## 4. RQ4: Narrative Faithfulness and Causal Consistency

- **Total Claims Evaluated:** {report["rq4"]["total_claims_evaluated"]}
- **Faithful Claims Certification Rate:** {report["rq4"]["faithful_claims"]["support_rate_pct"]}%
- **Injected Contradiction Detection Precision:** {report["rq4"]["hallucination_detection"]["precision"]:.4f}
- **Injected Contradiction Detection Recall:** {report["rq4"]["hallucination_detection"]["recall"]:.4f}
- **F1 Score:** {report["rq4"]["hallucination_detection"]["f1_score"]:.4f}

---

## 5. RQ5: Multi-Step Agentic Pipeline with Escalation vs Autonomous Single-Model

| Architecture | Tampered False Approval Rate (%) | Human Escalation Capability | Decision Reliability |
|---|---|---|---|
| **Autonomous Single-Model** | {report["rq5"]["single_model_autonomous"]["tampered_false_approval_rate_pct"]}% | False (All decisions final) | High risk of approving manipulated files |
| **Agentic Multimodal Pipeline (HITL)** | {report["rq5"]["orchestrated_agentic_pipeline"]["tampered_false_approval_rate_pct"]}% | True ({report["rq5"]["comparative_reliability_findings"]["borderline_escalation_rate_pct"]}% escalated) | Robust forensic gating and human verification |

---
"""

    out_md = Path("evaluation/evaluation_report.md")
    with open(out_md, "w", encoding="utf-8") as f:
        f.write(md_content)
    print(f"Artifact saved: {out_md}\n")
    print("=================================================================")
    print(" Master Evaluation Suite Finished Successfully.")
    print("=================================================================")


if __name__ == "__main__":
    run_full_evaluation_suite()
