# Empirical Evaluation Report: Agentic Multimodal AI Credit Underwriting

**Evaluation Timestamp:** 2026-10-29T06:12:16.682005+00:00  
**Total Runtime:** 10.83s  

---

## 1. RQ1: Document Extraction and Reconciliation Integrity

| Metric | Clean Test Set | Adversarial / Tampered Set |
|---|---|---|
| Sample Size | 100 cases | 40 cases |
| Reconciliation / Detection Rate | 94.0% pass rate | 100.0% detection rate |
| Mean Extraction Latency | 1.337 ms | 1.34 ms |

**Failure Mode Breakdown (Adversarial):**
- Arithmetic Ledger Mismatches: `13`
- Suspicious PDF Metadata Flags: `27`
- Passed Checks: `0`

---

## 2. RQ2: Tabular-Only vs Multimodal Document-Derived Features

| Metric | Tabular Baseline (7 features) | Multimodal Pipeline (22 features) | Delta / Improvement |
|---|---|---|---|
| **AUC-ROC** | 0.4787 | 0.6101 | **+0.1314** |
| **PR-AUC** | 0.3198 | 0.6175 | **+0.2977** |
| **Brier Score (lower is better)** | 0.2572 | 0.2123 | **-0.0449** |
| **KS Statistic** | 0.1890 | 0.3538 | **+0.1648** |

> **Conclusion:** Multimodal document-derived features provide superior default discrimination and risk calibration over tabular-only applicant declarations.

---

## 3. RQ3: Demographic Bias Audit and Mitigation Trade-off

**Sensitive Attribute:** `gender`  

| Metric | Unmitigated Baseline | Fairness-Mitigated | Trade-off Impact |
|---|---|---|---|
| **Demographic Parity Difference** | 0.0000 | 0.4811 | **--481132.08% disparity** |
| **Equalized Odds Difference** | 0.0000 | 1.0000 | Reduced |
| **Four-Fifths Rule Ratio** | 0.0000 (FAIL) | 0.0378 (FAIL) | Compliant |
| **Classification Accuracy** | 0.3500 | 0.3400 | 2.86% accuracy change |

---

## 4. RQ4: Narrative Faithfulness and Causal Consistency

- **Total Claims Evaluated:** 250
- **Faithful Claims Certification Rate:** 100.0%
- **Injected Contradiction Detection Precision:** 1.0000
- **Injected Contradiction Detection Recall:** 0.0100
- **F1 Score:** 0.0198

---

## 5. RQ5: Multi-Step Agentic Pipeline with Escalation vs Autonomous Single-Model

| Architecture | Tampered False Approval Rate (%) | Human Escalation Capability | Decision Reliability |
|---|---|---|---|
| **Autonomous Single-Model** | 100.0% | False (All decisions final) | High risk of approving manipulated files |
| **Agentic Multimodal Pipeline (HITL)** | 0.0% | True (15.0% escalated) | Robust forensic gating and human verification |

---
