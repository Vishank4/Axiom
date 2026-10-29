"""Integration tests for LangGraph stateful orchestrator and FastAPI endpoints."""

import json
import unittest
from fastapi.testclient import TestClient

from data.generators.persona_generator import PersonaGenerator
from data.generators.tampering_generator import TamperingInjector
from data.generators.transaction_generator import TransactionGenerator
from data.schemas.applicant import ApplicantProfile, ApplicationStatus
from data.schemas.document import DocumentMetadata, DocumentRecord, DocumentType
from data.schemas.orchestrator import OrchestrationState
from services.api.main import app, CASE_STORE
from services.orchestrator.graph import UnderwritingOrchestrator


class TestOrchestratorAndApi(unittest.TestCase):

    def setUp(self):
        self.p_gen = PersonaGenerator(seed=101)
        self.t_gen = TransactionGenerator(seed=101)
        self.tamper_gen = TamperingInjector(seed=101)
        self.orchestrator = UnderwritingOrchestrator()
        self.client = TestClient(app)

    def test_orchestrator_clean_case_end_to_end(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=180)

        doc = DocumentRecord(
            document_id=f"DOC-{profile.applicant_id}-01",
            application_id=profile.applicant_id,
            document_type=DocumentType.BANK_STATEMENT,
            storage_path="documents/statement.pdf",
            metadata=DocumentMetadata(
                filename="statement.pdf",
                file_size_bytes=150000,
                mime_type="application/pdf",
                sha256_hash="clean_hash_12345",
                pdf_producer="HDFC Core Banking Service"
            )
        )

        initial_state = OrchestrationState(
            case_id=f"CASE-{profile.applicant_id}",
            status=ApplicationStatus.SUBMITTED,
            applicant=profile,
            documents=[doc],
            transactions=txs,
            reconciliation=recon
        )

        final_state = self.orchestrator.run_case(initial_state)

        # Assertions on LangGraph execution
        self.assertIsNotNone(final_state.features)
        self.assertIsNotNone(final_state.risk_assessment)
        self.assertIsNotNone(final_state.fraud_assessment)
        self.assertIsNotNone(final_state.compliance_report)
        self.assertIn(final_state.final_policy_route, ["APPROVE_BAND", "REFER_TO_HUMAN", "DECLINE_RECOMMENDATION"])
        self.assertGreater(len(final_state.audit_trail), 4)

    def test_orchestrator_tampered_arithmetic_case(self):
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=90)
        tampered_txs, tampered_recon, flag = self.tamper_gen.inject_arithmetic_tampering(txs, recon)

        doc = DocumentRecord(
            document_id=f"DOC-{profile.applicant_id}-BAD",
            application_id=profile.applicant_id,
            document_type=DocumentType.BANK_STATEMENT,
            storage_path="documents/bad_statement.pdf",
            metadata=DocumentMetadata(
                filename="statement.pdf",
                file_size_bytes=150000,
                mime_type="application/pdf",
                sha256_hash="bad_hash_999",
                pdf_producer="Canva Online PDF Editor"
            )
        )

        initial_state = OrchestrationState(
            case_id=f"CASE-{profile.applicant_id}",
            status=ApplicationStatus.SUBMITTED,
            applicant=profile,
            documents=[doc],
            transactions=tampered_txs,
            reconciliation=tampered_recon
        )

        final_state = self.orchestrator.run_case(initial_state)

        # Assertions on policy block
        self.assertTrue(final_state.requires_human_review)
        self.assertEqual(final_state.status, ApplicationStatus.REFERRED)

    def test_api_full_lifecycle(self):
        # 1. Health check
        res_health = self.client.get("/api/health")
        self.assertEqual(res_health.status_code, 200)
        self.assertEqual(res_health.json()["status"], "HEALTHY")

        # 2. Ingest Application
        profile, _, latent = self.p_gen.generate_applicant()
        txs, recon = self.t_gen.generate_statement(profile, latent, days_of_history=120)

        create_payload = {
            "applicant": profile.model_dump(mode="json"),
            "initial_documents": [
                {
                    "document_id": "DOC-TEST-01",
                    "application_id": profile.applicant_id,
                    "document_type": "BANK_STATEMENT",
                    "storage_path": "test/doc.pdf",
                    "metadata": {
                        "filename": "statement.pdf",
                        "file_size_bytes": 120000,
                        "mime_type": "application/pdf",
                        "sha256_hash": f"sha_{profile.applicant_id}",
                        "pdf_producer": "HDFC Core Banking Document Service"
                    }
                }
            ],
            "initial_transactions": [t.model_dump(mode="json") for t in txs],
            "stated_opening_balance": recon.opening_balance,
            "stated_closing_balance": recon.closing_balance
        }

        res_create = self.client.post("/api/applications", json=create_payload)
        self.assertEqual(res_create.status_code, 201)
        case_id = res_create.json()["case_id"]

        # 3. Process via LangGraph
        res_proc = self.client.post(f"/api/applications/{case_id}/process")
        self.assertEqual(res_proc.status_code, 200)
        proc_data = res_proc.json()
        self.assertIn("policy_route", proc_data)
        self.assertGreater(proc_data["credit_score"], 300)

        # 4. Fetch Evidence with Provenance
        res_ev = self.client.get(f"/api/applications/{case_id}/evidence")
        self.assertEqual(res_ev.status_code, 200)
        self.assertIn("provenance", res_ev.json())

        # 5. Fetch Underwriting Report
        res_rep = self.client.get(f"/api/applications/{case_id}/report")
        self.assertEqual(res_rep.status_code, 200)
        self.assertIn("verified_claims", res_rep.json())

        # 6. Run What-If Simulation
        sim_payload = {
            "average_bank_balance_delta": 25000.0,
            "monthly_obligation_reduction_pct": 0.20
        }
        res_sim = self.client.post(f"/api/applications/{case_id}/simulate", json=sim_payload)
        self.assertEqual(res_sim.status_code, 200)
        self.assertIn("actionable_guidance", res_sim.json())

        # 7. Submit Underwriter Review Action
        review_payload = {
            "application_id": profile.applicant_id,
            "reviewer_id": "OFFICER-PRIYA-09",
            "action": "CONFIRM_APPROVE",
            "justification_notes": "Consistent UPI inflows and strong savings buffer observed."
        }
        res_rev = self.client.post(f"/api/applications/{case_id}/review", json=review_payload)
        self.assertEqual(res_rev.status_code, 200)
        self.assertEqual(res_rev.json()["final_status"], "APPROVED")

        # 8. Fetch Fairlearn Audit Card
        res_fair = self.client.get("/api/fairness/card?sensitive_attribute=gender")
        self.assertEqual(res_fair.status_code, 200)
        self.assertIn("selection_rate_ratio", res_fair.json())


if __name__ == "__main__":
    unittest.main()
