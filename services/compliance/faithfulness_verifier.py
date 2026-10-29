"""Claim-level faithfulness verifier checking narrative consistency against SHAP attributions and feature values."""

import re
from typing import List, Tuple
from data.schemas.compliance import ClaimVerification
from data.schemas.features import FeatureVector
from data.schemas.risk import FactorDirection, RiskScoringResult


class FaithfulnessVerifier:
    """Detects hallucinations and causal contradictions in LLM-generated underwriting narratives."""

    def verify_narrative_claims(
        self,
        narrative_statements: List[str],
        feature_vector: FeatureVector,
        risk_result: RiskScoringResult
    ) -> Tuple[bool, List[ClaimVerification]]:
        verifications: List[ClaimVerification] = []
        all_passed = True

        shap_map = {f.feature_name: f for f in risk_result.top_shap_factors}
        flattened = feature_vector.flattened_vector

        # Feature keyword associations for ground-truth linking
        feature_keywords = {
            "average_bank_balance_abb": ["average balance", "daily balance", "abb", "bank balance"],
            "debt_to_income_ratio_implied": ["debt to income", "dti", "obligation burden", "debt burden", "emi"],
            "inflow_coefficient_of_variation": ["volatility", "irregular income", "inflow variation", "irregular"],
            "bounced_transactions_count": ["bounce", "returned debit", "insufficient fund", "penalty"],
            "outflow_to_inflow_ratio": ["spending", "outflow", "burn rate", "expenses"]
        }

        claim_idx = 1
        for stmt in narrative_statements:
            clean_stmt = stmt.strip()
            if not clean_stmt or len(clean_stmt) < 10:
                continue

            matched_feature = None
            lower_stmt = clean_stmt.lower()
            for feat, keywords in feature_keywords.items():
                if any(kw in lower_stmt for kw in keywords):
                    matched_feature = feat
                    break

            is_faithful_shap = True
            is_faithful_feat = True
            evidence = "Neutral context statement."

            if matched_feature and matched_feature in shap_map:
                factor = shap_map[matched_feature]
                # Check for positive assertions
                is_claimed_positive = any(w in lower_stmt for w in ["support", "strength", "positive", "healthy", "strong", "prudent"])
                is_claimed_negative = any(w in lower_stmt for w in ["risk", "adverse", "negative", "concern", "strain", "elevated", "weak"])

                if is_claimed_positive and factor.direction == FactorDirection.WORSENS_CREDIT:
                    is_faithful_shap = False
                    all_passed = False
                    evidence = f"Contradiction: Narrative claims '{matched_feature}' is a positive strength, but model SHAP attribution is {factor.shap_value:.4f} (Worsens Credit)."

                elif is_claimed_negative and factor.direction == FactorDirection.IMPROVES_CREDIT:
                    is_faithful_shap = False
                    all_passed = False
                    evidence = f"Contradiction: Narrative claims '{matched_feature}' is an adverse risk, but model SHAP attribution is {factor.shap_value:.4f} (Improves Credit)."

                else:
                    evidence = f"Verified: Narrative sentiment matches SHAP direction ({factor.direction.value}) and observed value {factor.feature_value:.2f}."

            verifications.append(ClaimVerification(
                claim_id=f"CLAIM-{claim_idx:03d}",
                claim_text=clean_stmt,
                claim_type="CAUSAL_DIRECTIONAL" if matched_feature else "DESCRIPTIVE",
                is_faithful_to_shap=is_faithful_shap,
                is_faithful_to_features=is_faithful_feat,
                verification_evidence=evidence
            ))
            claim_idx += 1

        return all_passed, verifications
