"""Orchestrates generation of training, validation, test, and adversarial dataset splits."""

import json
import os
from pathlib import Path
from typing import Dict, List

from data.generators.persona_generator import PersonaGenerator
from data.generators.tampering_generator import TamperingInjector
from data.generators.transaction_generator import TransactionGenerator
from data.schemas.document import DocumentMetadata, DocumentRecord, DocumentType, ParseStatus
from data.schemas.fraud import FraudAssessment


class DataGenerationPipeline:
    """End-to-end generator producing structured cases with synthetic ground truth."""

    def __init__(self, output_dir: str = "data/generated", seed: int = 42):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.persona_gen = PersonaGenerator(seed=seed)
        self.txn_gen = TransactionGenerator(seed=seed)
        self.tamper_gen = TamperingInjector(seed=seed)

    def generate_single_case(self, case_idx: int, is_tampered: bool = False, force_high_risk: bool = False) -> dict:
        applicant, demographics, latent_params = self.persona_gen.generate_applicant(
            force_high_risk=force_high_risk
        )
        transactions, reconciliation = self.txn_gen.generate_statement(
            applicant=applicant,
            latent_params=latent_params,
            days_of_history=180
        )

        flags = []
        doc_metadata = DocumentMetadata(
            filename=f"statement_{applicant.applicant_id}.pdf",
            file_size_bytes=245_120,
            mime_type="application/pdf",
            sha256_hash=f"hash_{applicant.applicant_id.lower()}_e9b3a",
            page_count=4,
            pdf_producer="HDFC Core Banking Document Service v4.2"
        )

        if is_tampered:
            # Randomly select a tampering mode
            tamper_mode = (case_idx % 3)
            if tamper_mode == 0:
                doc_metadata, flag = self.tamper_gen.inject_metadata_tampering(doc_metadata)
                flags.append(flag)
            elif tamper_mode == 1:
                transactions, reconciliation, flag = self.tamper_gen.inject_arithmetic_tampering(
                    transactions, reconciliation
                )
                flags.append(flag)
            else:
                transactions, flag = self.tamper_gen.inject_round_tripping(transactions)
                flags.append(flag)

        fraud_score = 0.85 if is_tampered else (0.45 if force_high_risk else 0.05)
        fraud_assessment = FraudAssessment(
            application_id=applicant.applicant_id,
            overall_fraud_score=fraud_score,
            hard_block_triggered=any(f.is_hard_block for f in flags),
            flags=flags
        )

        doc_record = DocumentRecord(
            document_id=f"DOC-{applicant.applicant_id}-01",
            application_id=applicant.applicant_id,
            document_type=DocumentType.BANK_STATEMENT,
            storage_path=f"documents/{applicant.applicant_id}/statement.pdf",
            metadata=doc_metadata,
            quality_score=0.95 if not is_tampered else 0.72,
            parse_status=ParseStatus.SUCCESS if reconciliation.is_arithmetically_valid else ParseStatus.TAMPER_SUSPECTED
        )

        case_dict = {
            "applicant": applicant.model_dump(mode="json"),
            "demographics": demographics.model_dump(mode="json"),
            "latent_params": latent_params,
            "document": doc_record.model_dump(mode="json"),
            "reconciliation": reconciliation.model_dump(mode="json"),
            "transactions": [tx.model_dump(mode="json") for tx in transactions],
            "fraud_assessment": fraud_assessment.model_dump(mode="json"),
            "ground_truth_default": 1 if (force_high_risk or is_tampered) else 0
        }
        return case_dict

    def generate_split(self, split_name: str, total_count: int, fraud_ratio: float = 0.10, high_risk_ratio: float = 0.20):
        split_dir = self.output_dir / split_name
        split_dir.mkdir(parents=True, exist_ok=True)
        cases = []

        print(f"Generating split '{split_name}' with {total_count} cases...")
        for i in range(total_count):
            is_fraud = (i < int(total_count * fraud_ratio))
            is_high_risk = (not is_fraud and i < int(total_count * (fraud_ratio + high_risk_ratio)))
            case = self.generate_single_case(case_idx=i, is_tampered=is_fraud, force_high_risk=is_high_risk)
            cases.append(case)

        output_file = split_dir / f"{split_name}_dataset.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(cases, f, indent=2, default=str)

        print(f"Split '{split_name}' saved to {output_file} ({len(cases)} records)")
        return cases


if __name__ == "__main__":
    pipeline = DataGenerationPipeline(output_dir="data/generated", seed=101)
    # Generate balanced initial training, validation, and test datasets
    pipeline.generate_split("train", total_count=300, fraud_ratio=0.10, high_risk_ratio=0.25)
    pipeline.generate_split("validation", total_count=60, fraud_ratio=0.10, high_risk_ratio=0.25)
    pipeline.generate_split("test", total_count=100, fraud_ratio=0.10, high_risk_ratio=0.25)
    pipeline.generate_split("adversarial", total_count=40, fraud_ratio=0.50, high_risk_ratio=0.40)
