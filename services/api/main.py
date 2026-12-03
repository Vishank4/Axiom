"""FastAPI service exposing underwriting orchestration, evidence explorer, OCR upload, and what-if simulation."""

import os
import shutil
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from data.schemas.applicant import ApplicantProfile, ApplicationStatus
from data.schemas.compliance import FairlearnAuditCard, ReviewDecision, UnderwritingReport
from data.schemas.document import DocumentRecord
from data.schemas.features import FeatureVector
from data.schemas.orchestrator import OrchestrationState
from data.schemas.transactions import StatementReconciliation, TransactionEntry
from services.advisory.what_if_simulator import ScenarioSimulationRequest, ScenarioSimulationResult, WhatIfSimulator
from services.api.demo_seeder import get_all_demo_cases, get_riya_case, get_sanjay_case, get_vikram_case
from services.compliance.fairness_auditor import FairnessAuditor
from services.compliance.loan_policy import calculate_monthly_emi, evaluate_loan_proof_sufficiency
from services.document_intelligence.ocr_extractor import DocumentOCRExtractor
from services.orchestrator.graph import UnderwritingOrchestrator

app = FastAPI(
    title="Agentic Multimodal AI Credit Underwriting Platform",
    description="Explainable, Bias-Audited Digital Lending Decision Support API with OCR Ingestion",
    version="0.2.0"
)

# Enable CORS for React/Vite and external frontends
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
ocr_extractor = DocumentOCRExtractor(upload_dir="uploads")

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Mount uploads directory for document preview
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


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
        "model_version": "v1.0-lgbm-calibrated",
        "active_cases_count": len(CASE_STORE),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Real File Upload & OCR Ingestion Endpoint
# ─────────────────────────────────────────────────────────────────────────────

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB per file guard for free-tier stability


def _public_base(request: Request) -> str:
    env_base = os.getenv("PUBLIC_BASE_URL", "").strip().rstrip("/")
    return env_base if env_base else str(request.base_url).rstrip("/")


def _validate_upload_ext(filename: str) -> str:
    safe_name = os.path.basename(filename or "upload.bin").replace(" ", "_")
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )
    return safe_name


@app.post("/api/upload", tags=["Document Ingestion"])
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    requested_amount: float = Form(default=100000.0),
    tenure_months: int = Form(default=12),
    declared_monthly_income: float = Form(default=50000.0),
    statement_period_months: int = Form(default=1)
):
    """Receives unstructured PDF or image (PNG, JPG) bank statement and runs OCR extraction."""
    safe_filename = _validate_upload_ext(file.filename)
    target_path = UPLOAD_DIR / safe_filename

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File '{safe_filename}' exceeds 15 MB limit ({len(content) // (1024 * 1024)} MB).",
        )
    target_path.write_bytes(content)

    # Run OCR & financial parser
    try:
        extracted = ocr_extractor.extract_from_file(str(target_path), safe_filename)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"OCR extraction failed for file '{safe_filename}': {str(exc)}"
        )

    verified_inflow = extracted.get("total_credits", 0.0)
    doc_type = extracted.get("document_type", "BANK_STATEMENT")
    extracted_months = extracted.get("statement_period_months", 1)
    if extracted_months > 1 and statement_period_months == 1:
        statement_period_months = extracted_months

    policy_check = evaluate_loan_proof_sufficiency(
        requested_amount=requested_amount,
        tenure_months=tenure_months,
        declared_monthly_income=declared_monthly_income,
        verified_inflow=verified_inflow,
        document_count=1,
        document_types=[doc_type],
        statement_period_months=statement_period_months
    )

    base_url = _public_base(request)
    preview_fn = extracted.get("preview_filename")
    preview_url = f"{base_url}/uploads/{preview_fn}" if preview_fn else f"{base_url}/uploads/{safe_filename}"

    return {
        "filename": safe_filename,
        "saved_path": str(target_path),
        "file_url": preview_url if safe_filename.lower().endswith(".pdf") else f"{base_url}/uploads/{safe_filename}",
        "raw_file_url": f"{base_url}/uploads/{safe_filename}",
        "preview_url": preview_url,
        "document_type": doc_type,
        "account_holder": extracted.get("account_holder"),
        "bank_name": extracted.get("bank_name"),
        "account_number": extracted.get("account_number"),
        "statement_period": extracted.get("statement_period"),
        "statement_period_months": statement_period_months,
        "opening_balance": extracted.get("opening_balance"),
        "closing_balance": extracted.get("closing_balance"),
        "total_credits": verified_inflow,
        "total_debits": extracted.get("total_debits"),
        "transaction_count": extracted.get("transaction_count"),
        "extraction_method": extracted.get("extraction_method"),
        "confidence": extracted.get("confidence"),
        "transactions_preview": extracted.get("transactions", [])[:5],
        "extracted_fields": extracted.get("fields", []),
        "raw_text": extracted.get("raw_text_snippet", ""),
        "policy_check": policy_check,
    }


@app.post("/api/upload-batch", tags=["Document Ingestion"])
async def upload_batch_documents(
    request: Request,
    files: List[UploadFile] = File(...),
    requested_amount: float = Form(default=100000.0),
    tenure_months: int = Form(default=12),
    declared_monthly_income: float = Form(default=50000.0),
    statement_period_months: int = Form(default=1)
):
    """Processes multiple document uploads (multiple UPI screenshots, statements) and aggregates verified turnover."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided for batch processing.")

    base_url = _public_base(request)
    processed_docs = []
    seen_tx_ids = set()
    aggregated_transactions = []
    total_verified_credits = 0.0
    doc_types = []
    combined_holder_names = []
    max_extracted_months = statement_period_months  # track max period detected across all docs

    for file in files:
        safe_filename = _validate_upload_ext(file.filename)
        target_path = UPLOAD_DIR / safe_filename

        content = await file.read()
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"File '{safe_filename}' exceeds 15 MB limit.",
            )
        target_path.write_bytes(content)

        try:
            extracted = ocr_extractor.extract_from_file(str(target_path), safe_filename)
        except Exception:
            # Continue processing others if one file fails
            continue

        doc_type = extracted.get("document_type", "BANK_STATEMENT")
        doc_types.append(doc_type)
        holder = extracted.get("account_holder")
        if holder and holder not in combined_holder_names:
            combined_holder_names.append(holder)

        # De-duplicate transactions across screenshots by ID or UTR
        for tx in extracted.get("transactions", []):
            tx_id = tx.get("transaction_id")
            if tx_id and tx_id not in seen_tx_ids:
                seen_tx_ids.add(tx_id)
                aggregated_transactions.append(tx)
                if tx.get("direction") == "CREDIT":
                    total_verified_credits += tx.get("amount", 0.0)

        # Auto-update max detected statement period from PDF extraction
        extracted_months = extracted.get("statement_period_months", 1)
        if extracted_months > max_extracted_months:
            max_extracted_months = extracted_months

        preview_fn = extracted.get("preview_filename")
        doc_preview = f"{base_url}/uploads/{preview_fn}" if preview_fn else f"{base_url}/uploads/{safe_filename}"
        processed_docs.append({
            "filename": safe_filename,
            "file_url": doc_preview if safe_filename.lower().endswith(".pdf") else f"{base_url}/uploads/{safe_filename}",
            "raw_file_url": f"{base_url}/uploads/{safe_filename}",
            "preview_url": doc_preview,
            "document_type": doc_type,
            "account_holder": holder,
            "bank_name": extracted.get("bank_name"),
            "total_credits": extracted.get("total_credits", 0.0),
            "confidence": extracted.get("confidence", 0.90),
            "fields": extracted.get("fields", []),
            "transaction_count": len(extracted.get("transactions", [])),
        })

    policy_check = evaluate_loan_proof_sufficiency(
        requested_amount=requested_amount,
        tenure_months=tenure_months,
        declared_monthly_income=declared_monthly_income,
        verified_inflow=round(total_verified_credits, 2),
        document_count=len(processed_docs),
        document_types=doc_types,
        statement_period_months=max_extracted_months
    )

    primary_name = combined_holder_names[0] if combined_holder_names else "Verified Applicant"

    return {
        "documents_count": len(processed_docs),
        "documents": processed_docs,
        "account_holder": primary_name,
        "total_verified_credits": round(total_verified_credits, 2),
        "total_transactions_count": len(aggregated_transactions),
        "aggregated_transactions": aggregated_transactions,
        "policy_check": policy_check,
        "statement_period_months": max_extracted_months,
    }


class ProofCheckRequest(BaseModel):
    requested_amount: float
    tenure_months: int = 12
    declared_monthly_income: float = 50000.0
    verified_inflow: float
    document_count: int = 1
    document_types: List[str] = Field(default_factory=list)
    statement_period_months: int = 1


@app.post("/api/policy/check-proof", tags=["Policy"])
def check_proof_sufficiency(req: ProofCheckRequest):
    """Recalculates minimum required turnover & proof sufficiency dynamically when loan terms change."""
    return evaluate_loan_proof_sufficiency(
        requested_amount=req.requested_amount,
        tenure_months=req.tenure_months,
        declared_monthly_income=req.declared_monthly_income,
        verified_inflow=req.verified_inflow,
        document_count=req.document_count,
        document_types=req.document_types,
        statement_period_months=req.statement_period_months
    )


# ─────────────────────────────────────────────────────────────────────────────
# Demo Seeding Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/demo/archetypes", tags=["Demo"])
def list_demo_archetypes():
    return [
        {
            "id": "sanjay_prime",
            "name": "Sanjay Kumar (Salaried / Prime)",
            "description": "Clean HDFC statement, 85k salary credit, zero discrepancies. Clear automated APPROVAL.",
            "employment_type": "SALARIED",
            "risk_tier": "TIER_1_PRIME",
        },
        {
            "id": "riya_borderline",
            "name": "Riya Sharma (Gig Worker / Borderline)",
            "description": "Multi-platform Swiggy/Zomato payouts, variable income CV=0.44. Escalated to HUMAN REFERRAL.",
            "employment_type": "GIG_WORKER",
            "risk_tier": "TIER_3_BORDERLINE",
        },
        {
            "id": "vikram_fraud",
            "name": "Vikram Patel (Micro Vendor / Tampered)",
            "description": "Canva-generated PDF, circular transfers, INR 50,000 ledger discrepancy. HARD BLOCK decline.",
            "employment_type": "MICRO_VENDOR",
            "risk_tier": "TIER_4_SUBPRIME",
        },
    ]


def _seed_single_case(case_data: Dict[str, Any]) -> OrchestrationState:
    applicant = case_data["applicant"]
    txs = case_data["transactions"]
    docs = case_data.get("documents", [])
    open_bal = case_data["opening_balance"]
    close_bal = case_data["closing_balance"]

    sum_credits = sum(t.amount for t in txs if t.direction.value == "CREDIT")
    sum_debits = sum(t.amount for t in txs if t.direction.value == "DEBIT")
    calc_close = round(open_bal + sum_credits - sum_debits, 2)
    discrepancy = round(abs(close_bal - calc_close), 2)
    is_valid = discrepancy < 0.05

    recon = StatementReconciliation(
        account_number_masked="XXXX-XXXX-8921",
        statement_start_date=txs[0].date if txs else "2026-01-01",
        statement_end_date=txs[-1].date if txs else "2026-06-30",
        opening_balance=open_bal,
        closing_balance=close_bal,
        total_credits=round(sum_credits, 2),
        total_debits=round(sum_debits, 2),
        transaction_count=len(txs),
        calculated_closing_balance=calc_close,
        discrepancy_amount=discrepancy,
        is_arithmetically_valid=is_valid,
        validation_notes=["Seeded archetype case."],
    )

    case_id = f"CASE-{applicant.applicant_id}"
    initial_state = OrchestrationState(
        case_id=case_id,
        status=ApplicationStatus.SUBMITTED,
        applicant=applicant,
        documents=docs,
        transactions=txs,
        reconciliation=recon,
    )

    # Run the full LangGraph pipeline
    final_state = orchestrator.run_case(initial_state)
    CASE_STORE[case_id] = final_state
    return final_state


@app.post("/api/demo/seed", tags=["Demo"])
def seed_all_demos():
    """Seeds all 3 core borrower archetypes through the LangGraph pipeline into CASE_STORE."""
    all_cases = get_all_demo_cases()
    results = []
    for c in all_cases:
        final_state = _seed_single_case(c)
        results.append({
            "case_id": final_state.case_id,
            "applicant_name": f"{final_state.applicant.first_name} {final_state.applicant.last_name}",
            "status": final_state.status.value,
            "policy_route": final_state.final_policy_route,
            "credit_score": final_state.risk_assessment.credit_score_equivalent if final_state.risk_assessment else None,
            "fraud_score": final_state.fraud_assessment.overall_fraud_score if final_state.fraud_assessment else None,
        })
    return {"seeded_cases": results, "total_seeded": len(results)}


@app.post("/api/demo/seed/{archetype}", tags=["Demo"])
def seed_archetype(archetype: str):
    """Seeds a single specific archetype case."""
    if archetype in ["sanjay_prime", "sanjay"]:
        case_data = get_sanjay_case()
    elif archetype in ["riya_borderline", "riya"]:
        case_data = get_riya_case()
    elif archetype in ["vikram_fraud", "vikram"]:
        case_data = get_vikram_case()
    else:
        raise HTTPException(status_code=400, detail=f"Unknown archetype: '{archetype}'. Choose from sanjay_prime, riya_borderline, vikram_fraud.")

    final_state = _seed_single_case(case_data)
    return {
        "case_id": final_state.case_id,
        "status": final_state.status.value,
        "policy_route": final_state.final_policy_route,
        "credit_score": final_state.risk_assessment.credit_score_equivalent if final_state.risk_assessment else None,
        "fraud_score": final_state.fraud_assessment.overall_fraud_score if final_state.fraud_assessment else None,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Standard Underwriting Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/api/applications", status_code=status.HTTP_201_CREATED, tags=["Intake"])
def create_application(request: CaseCreateRequest):
    case_id = f"CASE-{request.applicant.applicant_id}"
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
    
    action_val = review.action.value if hasattr(review.action, "value") else str(review.action)
    if "APPROVE" in action_val:
        state.status = ApplicationStatus.APPROVED
    elif "DECLINE" in action_val:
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
