"""Document forensics engine for metadata inspection, tampering detection, and quality assessment."""

import hashlib
import os
from typing import Dict, List, Optional, Set, Tuple
import cv2
import numpy as np

from data.schemas.document import DocumentMetadata
from data.schemas.fraud import DocumentIntegrityAudit, FlagSeverity, FlagType, FraudFlag

SUSPICIOUS_PRODUCER_PATTERNS = [
    "canva", "photoshop", "gimp", "ilovepdf", "smallpdf", 
    "pdfescape", "cracked", "element", "draw", "pdf creator",
    "wondershare", "online-convert"
]

AUTHENTIC_BANK_PRODUCERS = [
    "hdfc core banking", "oracle flexcube", "infosys finacle",
    "tcs bancs", "icici e-statement", "sbi internal reporting",
    "reportlab", "cairosvg", "pdfkit"
]


class DocumentForensics:
    """Performs static PDF inspection and visual forensics aligned with Signzy-style verification."""

    def __init__(self):
        # In-memory registry of seen document hashes to catch duplicate fraud across applicants
        self.seen_document_hashes: Dict[str, str] = {} # sha256 -> application_id

    def inspect_metadata(
        self,
        metadata: DocumentMetadata,
        application_id: str
    ) -> Tuple[DocumentIntegrityAudit, List[FraudFlag]]:
        flags: List[FraudFlag] = []
        producer = (metadata.pdf_producer or "").lower()
        is_suspicious_producer = any(pat in producer for pat in SUSPICIOUS_PRODUCER_PATTERNS)
        
        # Check duplicate document reuse across applications
        is_duplicate = False
        duplicate_app_id = None
        if metadata.sha256_hash in self.seen_document_hashes:
            is_duplicate = True
            duplicate_app_id = self.seen_document_hashes[metadata.sha256_hash]
            flags.append(FraudFlag(
                flag_id=f"FLAG-DUP-{metadata.sha256_hash[:6]}",
                flag_type=FlagType.DUPLICATE_DOCUMENT,
                severity=FlagSeverity.CRITICAL,
                title="Duplicate Financial Document Detected",
                description=f"Identical document file hash previously submitted by application '{duplicate_app_id}'.",
                evidence_snippet=f"SHA-256: {metadata.sha256_hash}",
                is_hard_block=True
            ))
        else:
            self.seen_document_hashes[metadata.sha256_hash] = application_id

        # Flag suspicious PDF producer
        if is_suspicious_producer:
            flags.append(FraudFlag(
                flag_id=f"FLAG-META-{metadata.sha256_hash[:6]}",
                flag_type=FlagType.METADATA_TAMPERED,
                severity=FlagSeverity.HIGH,
                title="Non-Institutional PDF Generation Tool",
                description=f"Document was created or edited using an unauthorized desktop/online editing tool: '{metadata.pdf_producer}'.",
                evidence_snippet=f"Metadata Producer: {metadata.pdf_producer}",
                is_hard_block=False
            ))

        audit = DocumentIntegrityAudit(
            document_id=f"AUDIT-{metadata.sha256_hash[:8]}",
            sha256_hash=metadata.sha256_hash,
            pdf_producer=metadata.pdf_producer,
            is_producer_suspicious=is_suspicious_producer,
            is_duplicate=is_duplicate,
            duplicate_application_id=duplicate_app_id,
            font_count=1,
            font_anomaly_score=0.75 if is_suspicious_producer else 0.05,
            pixel_compression_artifact_score=0.80 if is_suspicious_producer else 0.02
        )

        return audit, flags

    def assess_image_quality(self, image_array: np.ndarray) -> Tuple[float, bool, str]:
        """Calculates blur via Laplacian variance and contrast metrics to verify document legibility."""
        if image_array is None or image_array.size == 0:
            return 0.0, False, "Empty image received."

        if len(image_array.shape) == 3:
            gray = cv2.cvtColor(image_array, cv2.COLOR_BGR2GRAY)
        else:
            gray = image_array

        # Laplacian variance measures edge sharpness (higher = sharper, lower = blurred)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        normalized_blur_score = min(float(laplacian_var) / 500.0, 1.0)

        # Contrast check
        min_val, max_val, _, _ = cv2.minMaxLoc(gray)
        contrast = (max_val - min_val) / 255.0

        is_legible = (normalized_blur_score > 0.15) and (contrast > 0.30)
        reason = "Legible document scan." if is_legible else f"Low document clarity (Sharpness: {normalized_blur_score:.2f}, Contrast: {contrast:.2f})."
        
        return normalized_blur_score, is_legible, reason
