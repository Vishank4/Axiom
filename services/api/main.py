"""FastAPI service exposing underwriting orchestration, evidence explorer, and what-if simulation."""

from typing import Dict, List, Optional
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from data.schemas.applicant import ApplicantProfile, ApplicationStatus
from data.schemas.compliance import FairlearnAuditCard, ReviewDecision, UnderwritingReport
from data.schemas.features import FeatureVector
from data.schemas.orchestrator import OrchestrationState
from services.advisory.what_if_simulator import ScenarioSimulationRequest, ScenarioSimulationResult, WhatIfSimulator
from services.compliance.fairness_auditor import FairnessAuditor
from services.orchestrator.graph import UnderwritingOrchestrator

app = FastAPI(
    title="Agentic Multimodal AI Credit Underwriting Platform",
    description="Explainable, Bias-Audited Digital Lending Decision Support API",
    version="0.1.0"
)

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for active cases
CASE_STORE: Dict[str, OrchestrationState] = {}
orchestrator = UnderwritingOrchestrator()
fairness_auditor = FairnessAuditor()
what_if_simulator = WhatIfSimulator()


class CaseCreateRequest(BaseModel):
    applicant: ApplicantProfile
    initial_documents: List[dict] = Field(default_factory=list)
    initial_transactions: List[dict] = Field(default_factory=list)
    stated_opening_balance: float = 10000.0
    stated_closing_balance: float = 15000.0


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "HEALTHY",
        "service": "agentic-underwriting-api",
        "orchestrator": "LangGraph v1.2",
        "model_version": "v1.0-lgbm-calibrated"
    }


@app.post("/api/applications", status_code=status.HTTP_201_CREATED, tags=["Intake"])
def create_application(request: CaseCreateRequest):
    case_id = f"CASE-{request.applicant.applicant_id}"
    from data.schemas.document import DocumentRecord
    from data.schemas.transactions import StatementReconciliation, TransactionEntry

    docs = [DocumentRecord(**d) for d in request.initial_documents]
    txs = [TransactionEntry(**t) for t in request.initial_transactions]

    initial_recon = StatementReconciliation(
        account_number_masked="XXXX-XXXX-8921",
        statement_start_date=txs[0].date if txs else "2026-01-01",
        statement_end_date=txs[-1].date if txs else "2026-06-30",
        opening_balance=request.stated_opening_balance,
        closing_balance=request.stated_closing_balance,
        total_credits=sum(t.amount for t in txs if t.direction.value == "CREDIT"),
        total_debits=sum(t.amount for t in txs if t.direction.value == "DEBIT"),
        transaction_count=len(txs),
        calculated_closing_balance=request.stated_closing_balance,
        discrepancy_amount=0.0,
        is_arithmetically_valid=True
    )

    state = OrchestrationState(
        case_id=case_id,
        status=ApplicationStatus.SUBMITTED,
        applicant=request.applicant,
        documents=docs,
        transactions=txs,
        reconciliation=initial_recon
    )
    CASE_STORE[case_id] = state
    return {"case_id": case_id, "status": state.status.value, "applicant_id": request.applicant.applicant_id}


@app.post("/api/applications/{case_id}/process", tags=["Orchestration"])
def process_application(case_id: str):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")

    current_state = CASE_STORE[case_id]
    final_state = orchestrator.run_case(current_state)
    CASE_STORE[case_id] = final_state

    return {
        "case_id": final_state.case_id,
        "status": final_state.status.value,
        "policy_route": final_state.final_policy_route,
        "requires_human_review": final_state.requires_human_review,
        "credit_score": final_state.risk_assessment.credit_score_equivalent if final_state.risk_assessment else None,
        "calibrated_pd": final_state.risk_assessment.calibrated_probability_of_default if final_state.risk_assessment else None,
        "fraud_score": final_state.fraud_assessment.overall_fraud_score if final_state.fraud_assessment else None,
        "audit_events_count": len(final_state.audit_trail)
    }


@app.get("/api/applications/{case_id}/status", tags=["Orchestration"])
def get_case_status(case_id: str):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")
    state = CASE_STORE[case_id]
    return state.model_dump(mode="json")


@app.get("/api/applications/{case_id}/evidence", tags=["Underwriting"])
def get_case_evidence(case_id: str):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")
    state = CASE_STORE[case_id]
    if not state.features:
        raise HTTPException(status_code=400, detail="Features have not been computed yet.")

    return {
        "case_id": case_id,
        "features": state.features.model_dump(mode="json"),
        "provenance": state.features.feature_provenance,
        "documents": [d.model_dump(mode="json") for d in state.documents],
        "reconciliation": state.reconciliation.model_dump(mode="json") if state.reconciliation else None
    }


@app.get("/api/applications/{case_id}/report", tags=["Underwriting"])
def get_underwriting_report(case_id: str):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")
    state = CASE_STORE[case_id]
    if not state.compliance_report:
        raise HTTPException(status_code=400, detail="Compliance report not generated yet.")

    return state.compliance_report.model_dump(mode="json")


@app.post("/api/applications/{case_id}/simulate", response_model=ScenarioSimulationResult, tags=["Advisory"])
def run_what_if_simulation(case_id: str, scenario: ScenarioSimulationRequest):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")
    state = CASE_STORE[case_id]
    if not state.features:
        raise HTTPException(status_code=400, detail="Cannot run simulation before case feature generation.")

    result = what_if_simulator.simulate(state.features, scenario)
    return result


@app.post("/api/applications/{case_id}/review", tags=["Human-in-the-Loop"])
def submit_underwriter_review(case_id: str, review: ReviewDecision):
    if case_id not in CASE_STORE:
        raise HTTPException(status_code=404, detail=f"Case '{case_id}' not found.")
    state = CASE_STORE[case_id]
    state.human_review = review
    
    # Update status according to action
    if "APPROVE" in review.action.value:
        state.status = ApplicationStatus.APPROVED
    elif "DECLINE" in review.action.value:
        state.status = ApplicationStatus.DECLINED
    else:
        state.status = ApplicationStatus.REFERRED

    CASE_STORE[case_id] = state
    return {
        "case_id": case_id,
        "final_status": state.status.value,
        "reviewed_by": review.reviewer_id,
        "justification": review.justification_notes
    }


@app.get("/api/fairness/card", response_model=FairlearnAuditCard, tags=["Responsible AI"])
def get_fairness_card(sensitive_attribute: str = "gender"):
    return fairness_auditor.audit_dataset(
        dataset_path="data/generated/test/test_dataset.json",
        sensitive_attribute=sensitive_attribute
    )


@app.get("/api/cases", tags=["Dashboard"])
def list_cases():
    return [
        {
            "case_id": c.case_id,
            "applicant_name": f"{c.applicant.first_name} {c.applicant.last_name}",
            "employment_type": c.applicant.employment_type.value,
            "requested_amount": c.applicant.requested_amount,
            "status": c.status.value,
            "policy_route": c.final_policy_route,
            "credit_score": c.risk_assessment.credit_score_equivalent if c.risk_assessment else None,
            "fraud_score": c.fraud_assessment.overall_fraud_score if c.fraud_assessment else None,
        }
        for c in CASE_STORE.values()
    ]
