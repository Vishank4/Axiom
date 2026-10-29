"""LangGraph stateful workflow orchestrator for explainable multimodal credit underwriting."""

import hashlib
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from langgraph.graph import END, START, StateGraph

from data.schemas.applicant import ApplicationStatus
from data.schemas.fraud import FraudAssessment
from data.schemas.orchestrator import AuditEvent, OrchestrationState
from services.compliance.report_generator import UnderwritingReportGenerator
from services.document_intelligence.forensics import DocumentForensics
from services.document_intelligence.validator import LedgerReconciliationValidator
from services.features.feature_builder import FeatureBuilder
from services.fraud.evaluator import FraudEvaluator
from services.risk.evaluator import RiskScoringEvaluator


class UnderwritingOrchestrator:
    """Coordinates document parsing, feature extraction, parallel risk/fraud, and human review."""

    def __init__(self):
        self.doc_validator = LedgerReconciliationValidator()
        self.doc_forensics = DocumentForensics()
        self.feature_builder = FeatureBuilder()
        self.risk_evaluator = RiskScoringEvaluator()
        self.fraud_evaluator = FraudEvaluator()
        self.report_generator = UnderwritingReportGenerator()

        self.graph = self._build_graph()

    def _hash_payload(self, payload: Any) -> str:
        s = str(payload).encode("utf-8")
        return hashlib.sha256(s).hexdigest()[:16]

    # ---------------- GRAPH NODES ----------------

    def node_intake(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        input_hash = self._hash_payload(state.applicant.applicant_id)

        audit = AuditEvent(
            event_id=f"EVT-INTAKE-{uuid.uuid4().hex[:6]}",
            node_name="intake",
            action_type="INITIALIZE_CASE",
            input_hash=input_hash,
            output_hash=input_hash,
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome="SUCCESS"
        )
        return {
            "status": ApplicationStatus.INGESTED,
            "current_node": "intake",
            "audit_trail": state.audit_trail + [audit]
        }

    def node_document_intelligence(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        input_hash = self._hash_payload(len(state.transactions))

        # 1. Run document metadata forensics
        doc_audits = []
        forensic_flags = []
        for doc in state.documents:
            audit, flags = self.doc_forensics.inspect_metadata(doc.metadata, state.applicant.applicant_id)
            doc_audits.append(audit)
            forensic_flags.extend(flags)

        # 2. Reconcile transaction ledger
        stated_open = state.reconciliation.opening_balance if state.reconciliation else 0.0
        stated_close = state.reconciliation.closing_balance if state.reconciliation else 0.0
        recon = self.doc_validator.validate_statement_ledger(
            transactions=state.transactions,
            stated_opening_balance=stated_open,
            stated_closing_balance=stated_close
        )

        audit_event = AuditEvent(
            event_id=f"EVT-DOC-{uuid.uuid4().hex[:6]}",
            node_name="document_intelligence",
            action_type="LEDGER_AND_METADATA_VERIFICATION",
            input_hash=input_hash,
            output_hash=self._hash_payload(recon.is_arithmetically_valid),
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome="SUCCESS" if recon.is_arithmetically_valid else "FAILED_RECONCILIATION"
        )

        return {
            "reconciliation": recon,
            "status": ApplicationStatus.PARSING,
            "current_node": "document_intelligence",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_feature_builder(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        features = self.feature_builder.build_feature_vector(
            applicant=state.applicant,
            transactions=state.transactions,
            reconciliation=state.reconciliation,
            document_records=state.documents
        )

        audit_event = AuditEvent(
            event_id=f"EVT-FEAT-{uuid.uuid4().hex[:6]}",
            node_name="feature_builder",
            action_type="BUILD_FEATURE_VECTOR",
            input_hash=self._hash_payload(len(state.transactions)),
            output_hash=self._hash_payload(len(features.flattened_vector)),
            model_or_prompt_version=features.feature_version,
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome="SUCCESS"
        )
        return {
            "features": features,
            "status": ApplicationStatus.VALIDATED,
            "current_node": "feature_builder",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_risk_scoring(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        risk_res = self.risk_evaluator.evaluate(state.features)

        audit_event = AuditEvent(
            event_id=f"EVT-RISK-{uuid.uuid4().hex[:6]}",
            node_name="risk_scoring",
            action_type="CALIBRATED_RISK_PREDICTION",
            input_hash=self._hash_payload(state.features.flattened_vector),
            output_hash=self._hash_payload(risk_res.calibrated_probability_of_default),
            model_or_prompt_version=risk_res.model_version,
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome=risk_res.risk_band.value
        )
        return {
            "risk_assessment": risk_res,
            "current_node": "risk_scoring",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_fraud_assessment(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        doc_audits = []
        for doc in state.documents:
            audit, _ = self.doc_forensics.inspect_metadata(doc.metadata, state.applicant.applicant_id)
            doc_audits.append(audit)

        fraud_res = self.fraud_evaluator.assess_case(
            applicant=state.applicant,
            transactions=state.transactions,
            reconciliation=state.reconciliation,
            document_audits=doc_audits
        )

        audit_event = AuditEvent(
            event_id=f"EVT-FRAUD-{uuid.uuid4().hex[:6]}",
            node_name="fraud_assessment",
            action_type="ANOMALY_AND_RULES_EVALUATION",
            input_hash=self._hash_payload(len(state.transactions)),
            output_hash=self._hash_payload(fraud_res.overall_fraud_score),
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome="HARD_BLOCK" if fraud_res.hard_block_triggered else "CLEARED"
        )
        return {
            "fraud_assessment": fraud_res,
            "current_node": "fraud_assessment",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_policy_router(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        policy_notes = []
        requires_human = True
        route = "REFER_TO_HUMAN"

        risk = state.risk_assessment
        fraud = state.fraud_assessment
        recon = state.reconciliation

        if recon and not recon.is_arithmetically_valid:
            route = "REFER_TO_HUMAN"
            policy_notes.append(
                f"Ledger reconciliation failed with INR {recon.discrepancy_amount:.2f} discrepancy. Escalated for human review."
            )
            requires_human = True

        elif fraud and fraud.hard_block_triggered:
            route = "DECLINE_RECOMMENDATION"
            policy_notes.append("Hard fraud policy block triggered: Critical integrity violation.")
            requires_human = True

        elif fraud and fraud.overall_fraud_score >= 0.40:
            route = "REFER_TO_HUMAN"
            policy_notes.append("Elevated fraud score requires mandatory senior underwriter review.")
            requires_human = True

        elif risk and risk.risk_band.value == "TIER_4_SUBPRIME":
            route = "DECLINE_RECOMMENDATION"
            policy_notes.append("Subprime credit tier: Calibrated default probability exceeds risk tolerance.")
            requires_human = True

        elif risk and risk.risk_band.value == "TIER_3_BORDERLINE":
            route = "REFER_TO_HUMAN"
            policy_notes.append("Borderline credit tier: Referral to credit officer for capacity assessment.")
            requires_human = True

        elif risk is None:
            route = "REFER_TO_HUMAN"
            policy_notes.append("Incomplete feature or risk scoring. Escalated to manual review.")
            requires_human = True

        else:
            route = "APPROVE_BAND"
            policy_notes.append("Prime / Near-Prime credit rating with clean document integrity.")
            requires_human = False

        audit_event = AuditEvent(
            event_id=f"EVT-POLICY-{uuid.uuid4().hex[:6]}",
            node_name="policy_router",
            action_type="DETERMINISTIC_POLICY_ROUTING",
            input_hash=self._hash_payload(route),
            output_hash=self._hash_payload(requires_human),
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome=route
        )

        return {
            "final_policy_route": route,
            "policy_notes": policy_notes,
            "requires_human_review": requires_human,
            "status": ApplicationStatus.REFERRED if requires_human else ApplicationStatus.SCORED,
            "current_node": "policy_router",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_compliance(self, state: OrchestrationState) -> Dict[str, Any]:
        t0 = time.time()
        report = self.report_generator.generate_report(
            applicant=state.applicant,
            feature_vector=state.features,
            risk_result=state.risk_assessment,
            fraud_assessment=state.fraud_assessment
        )

        audit_event = AuditEvent(
            event_id=f"EVT-REP-{uuid.uuid4().hex[:6]}",
            node_name="compliance",
            action_type="REPORT_SYNTHESIS_AND_FAITHFULNESS_CHECK",
            input_hash=self._hash_payload(report.executive_summary[:20]),
            output_hash=self._hash_payload(report.all_claims_verified),
            duration_ms=round((time.time() - t0) * 1000, 2),
            outcome="FAITHFUL_VERIFIED" if report.all_claims_verified else "REJECTED_UNFAITHFUL"
        )
        return {
            "compliance_report": report,
            "current_node": "compliance",
            "audit_trail": state.audit_trail + [audit_event]
        }

    def node_finalize(self, state: OrchestrationState) -> Dict[str, Any]:
        final_status = ApplicationStatus.APPROVED if state.final_policy_route == "APPROVE_BAND" else (
            ApplicationStatus.DECLINED if state.final_policy_route == "DECLINE_RECOMMENDATION" else ApplicationStatus.REFERRED
        )
        if state.human_review:
            action_val = state.human_review.action.value
            if "APPROVE" in action_val:
                final_status = ApplicationStatus.APPROVED
            elif "DECLINE" in action_val:
                final_status = ApplicationStatus.DECLINED

        return {
            "status": final_status,
            "current_node": "finalize",
            "updated_at": datetime.now(timezone.utc)
        }

    # ---------------- CONDITIONAL ROUTING ----------------

    def route_after_document_intelligence(self, state: OrchestrationState) -> Literal["feature_builder", "node_policy_router"]:
        if state.reconciliation and not state.reconciliation.is_arithmetically_valid:
            # Arithmetic failure bypasses standard scoring and routes immediately to policy block
            return "node_policy_router"
        return "feature_builder"

    def _build_graph(self):
        builder = StateGraph(OrchestrationState)

        builder.add_node("intake", self.node_intake)
        builder.add_node("document_intelligence", self.node_document_intelligence)
        builder.add_node("feature_builder", self.node_feature_builder)
        builder.add_node("risk_scoring", self.node_risk_scoring)
        builder.add_node("fraud_assessment", self.node_fraud_assessment)
        builder.add_node("policy_router", self.node_policy_router)
        builder.add_node("compliance", self.node_compliance)
        builder.add_node("finalize", self.node_finalize)

        # Graph edges
        builder.add_edge(START, "intake")
        builder.add_edge("intake", "document_intelligence")
        
        builder.add_conditional_edges(
            "document_intelligence",
            self.route_after_document_intelligence,
            {
                "feature_builder": "feature_builder",
                "node_policy_router": "policy_router"
            }
        )

        builder.add_edge("feature_builder", "risk_scoring")
        builder.add_edge("risk_scoring", "fraud_assessment")
        builder.add_edge("fraud_assessment", "policy_router")
        builder.add_edge("policy_router", "compliance")
        builder.add_edge("compliance", "finalize")
        builder.add_edge("finalize", END)

        return builder.compile()

    def run_case(self, initial_state: OrchestrationState) -> OrchestrationState:
        """Executes the full state graph synchronously for a case."""
        result_dict = self.graph.invoke(initial_state)
        return OrchestrationState(**result_dict)
