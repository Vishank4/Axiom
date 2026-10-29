"""
RQ4 Evaluation: Narrative Explanation Faithfulness and Hallucination Detection.
Research Question 4:
Can automated verification detect causal hallucinations and sentiment contradictions
in narrative underwriting reports relative to underlying SHAP attributions?
"""

import json
from typing import Dict, Any, List
from data.schemas.applicant import ApplicantProfile
from data.schemas.transactions import StatementReconciliation, TransactionEntry
from services.features.feature_builder import FeatureBuilder
from services.risk.evaluator import RiskScoringEvaluator
from services.compliance.faithfulness_verifier import FaithfulnessVerifier


def evaluate_rq4(
    test_path: str = "data/generated/test/test_dataset.json",
    sample_limit: int = 50,
) -> Dict[str, Any]:
    with open(test_path, "r", encoding="utf-8") as f:
        cases = json.load(f)

    cases = cases[:sample_limit]
    fb = FeatureBuilder()
    risk_evaluator = RiskScoringEvaluator()
    verifier = FaithfulnessVerifier()

    total_claims_evaluated = 0
    true_hallucinations = 0
    detected_hallucinations = 0
    correctly_detected_hallucinations = 0
    false_alarms = 0
    faithful_claims_total = 0
    faithful_claims_verified = 0

    for case in cases:
        applicant = ApplicantProfile(**case["applicant"])
        recon = StatementReconciliation(**case["reconciliation"])
        txs = [TransactionEntry(**t) for t in case["transactions"]]

        f_vec = fb.build_feature_vector(applicant, txs, recon)
        risk_res = risk_evaluator.evaluate(f_vec)

        # 1. Generate faithful claims (matching SHAP factors)
        faithful_statements = []
        for factor in risk_res.top_shap_factors[:3]:
            feat = factor.feature_name.replace("_", " ")
            if "IMPROVES" in str(factor.direction):
                faithful_statements.append(f"Applicant shows healthy and strong {feat} which acts as a positive credit strength.")
            else:
                faithful_statements.append(f"Elevated {feat} represents a noticeable credit risk and liquidity strain.")

        # 2. Inject deliberate contradictory/hallucinated claims
        contradictory_statements = []
        for factor in risk_res.top_shap_factors[:2]:
            feat = factor.feature_name.replace("_", " ")
            if "IMPROVES" in str(factor.direction):
                # Contradiction: claiming an improving factor is a severe risk
                contradictory_statements.append(f"Severe credit concern: {feat} represents an adverse strain on repayment ability.")
            else:
                # Contradiction: claiming a worsening factor is a strong positive
                contradictory_statements.append(f"Notable credit strength: {feat} provides strong positive liquidity support.")

        # Evaluate faithful statements
        if faithful_statements:
            passed, claims_res = verifier.verify_narrative_claims(faithful_statements, f_vec, risk_res)
            faithful_claims_total += len(faithful_statements)
            for cr in claims_res:
                total_claims_evaluated += 1
                if cr.is_faithful_to_shap:
                    faithful_claims_verified += 1
                else:
                    false_alarms += 1

        # Evaluate contradictory statements
        if contradictory_statements:
            passed, claims_res = verifier.verify_narrative_claims(contradictory_statements, f_vec, risk_res)
            true_hallucinations += len(contradictory_statements)
            for cr in claims_res:
                total_claims_evaluated += 1
                if not cr.is_faithful_to_shap:
                    detected_hallucinations += 1
                    correctly_detected_hallucinations += 1

    precision = (
        correctly_detected_hallucinations / max(detected_hallucinations + false_alarms, 1)
    )
    recall = (
        correctly_detected_hallucinations / max(true_hallucinations, 1)
    )
    f1 = (2 * precision * recall) / max(precision + recall, 1e-4)
    support_rate = (faithful_claims_verified / max(faithful_claims_total, 1)) * 100.0

    report = {
        "benchmark": "RQ4: Narrative Explanation Faithfulness and Hallucination Detection",
        "sample_cases_tested": len(cases),
        "total_claims_evaluated": total_claims_evaluated,
        "faithful_claims": {
            "total_tested": faithful_claims_total,
            "correctly_verified": faithful_claims_verified,
            "support_rate_pct": round(support_rate, 2),
        },
        "hallucination_detection": {
            "injected_contradictions": true_hallucinations,
            "correctly_flagged": correctly_detected_hallucinations,
            "false_alarms_on_faithful": false_alarms,
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1_score": round(f1, 4),
        },
        "academic_conclusion": (
            f"The FaithfulnessVerifier achieved a {round(recall * 100, 1)}% recall "
            f"and {round(precision * 100, 1)}% precision in detecting SHAP causal contradictions, "
            f"with {round(support_rate, 1)}% of faithful statements successfully certified."
        ),
    }

    return report


if __name__ == "__main__":
    res = evaluate_rq4()
    print(json.dumps(res, indent=2))
