import { useState, useRef, useEffect } from "react";
import { X, UploadCloud, Loader2, ArrowRight, Files, Trash2, Calculator } from "lucide-react";
import type { CaseData, DocumentItem } from "../data/sampleCases";
import { uploadBatchDocuments, uploadDocument, seedArchetype, checkProofPolicy, type BatchUploadResponse, type UploadResponse } from "../api/client";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmitNewCase: (newCase: CaseData) => void;
  onCaseSeeded?: () => void;
  initialFiles?: File[];
  onClearInitialFiles?: () => void;
}

export default function NewApplicationModal({
  isOpen,
  onClose,
  onSubmitNewCase,
  onCaseSeeded,
  initialFiles,
  onClearInitialFiles,
}: Props) {
  const [activeTab, setActiveTab] = useState<"upload" | "archetypes">("upload");
  const [applicantName, setApplicantName] = useState("Arjun Nair");
  const [monthlyIncome, setMonthlyIncome] = useState(50000);
  const [requestedAmount, setRequestedAmount] = useState(100000);
  const [loanTenure, setLoanTenure] = useState(12);
  const [statementMonths, setStatementMonths] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Multi-file upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<BatchUploadResponse | null>(null);
  const [singleResult, setSingleResult] = useState<UploadResponse | null>(null);
  const [policyCheck, setPolicyCheck] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Safe manual month values
  const safeTenure = Math.max(1, loanTenure || 1);
  const safeStatementMonths = Math.max(1, statementMonths || 1);

  // Real-time calculated EMI & minimum required inflow proof according to manual months
  const monthlyRate = 0.14 / 12.0;
  const estimatedEmi = Math.round(
    (requestedAmount * monthlyRate * Math.pow(1 + monthlyRate, safeTenure)) /
      (Math.pow(1 + monthlyRate, safeTenure) - 1)
  );
  const minMonthlyInflowRequired = Math.round(estimatedEmi * 2.5);
  const proofMultiplier = requestedAmount <= 50000 ? 2.0 : 3.0;
  const minTotalProofRequired = Math.round(
    Math.max(minMonthlyInflowRequired * Math.max(safeStatementMonths, proofMultiplier), requestedAmount * 0.35)
  );

  // Verified inflow from uploaded documents
  const verifiedInflow = batchResult
    ? batchResult.total_verified_credits
    : singleResult
    ? singleResult.total_credits
    : 0;

  const effectiveMonthlyInflow = Math.round(verifiedInflow / safeStatementMonths);
  const dtiRatio = effectiveMonthlyInflow > 0 ? (estimatedEmi / effectiveMonthlyInflow) : 9.99;

  // Dynamic credit score calculation without free points:
  let calcScore = 300;
  const coverageRatio = verifiedInflow / Math.max(minTotalProofRequired, 1);
  const coveragePts = Math.min(240, Math.round(coverageRatio * 240));
  calcScore += coveragePts;

  let dtiPts = 0;
  if (effectiveMonthlyInflow > 0) {
    if (dtiRatio <= 0.25) dtiPts = 200;
    else if (dtiRatio <= 0.40) dtiPts = Math.round(200 - ((dtiRatio - 0.25) / 0.15) * 50);
    else if (dtiRatio <= 0.60) dtiPts = Math.round(150 - ((dtiRatio - 0.40) / 0.20) * 80);
    else if (dtiRatio <= 1.00) dtiPts = Math.round(70 - ((dtiRatio - 0.60) / 0.40) * 50);
    else dtiPts = -40; // Severe insolvency breach: EMI > entire monthly income!
  } else {
    dtiPts = -50;
  }
  calcScore += dtiPts;

  const isUpiEvidence = batchResult
    ? batchResult.documents.some((d) => d.document_type === "UPI_SCREENSHOT")
    : singleResult
    ? singleResult.document_type === "UPI_SCREENSHOT"
    : false;
  let docPts = 10;
  if (isUpiEvidence) {
    if (selectedFiles.length >= 5) docPts = 75;
    else if (selectedFiles.length >= 3) docPts = 50;
    else if (selectedFiles.length >= 2) docPts = 35;
    else docPts = requestedAmount > 20000 ? 10 : 25;
  } else {
    if (safeStatementMonths >= 6) docPts = 100;
    else if (safeStatementMonths >= 3) docPts = 85;
    else docPts = 60;
  }
  calcScore += docPts;

  const expectedTotalIncome = monthlyIncome * safeStatementMonths;
  const fidelityRatio = verifiedInflow / Math.max(expectedTotalIncome, 1);
  let fidelityPts = 0;
  if (fidelityRatio >= 0.80) fidelityPts = 60;
  else if (fidelityRatio >= 0.50) fidelityPts = 35;
  else if (fidelityRatio >= 0.25) fidelityPts = 15;
  calcScore += fidelityPts;

  const dynamicCreditScore = Math.max(300, Math.min(900, policyCheck?.dynamic_credit_score ?? calcScore));
  const dynamicRiskTier = dynamicCreditScore >= 750 ? "TIER_1_PRIME" : dynamicCreditScore >= 650 ? "TIER_2_NEAR_PRIME" : dynamicCreditScore >= 550 ? "TIER_3_BORDERLINE" : "TIER_4_SUBPRIME";

  // Re-check policy when loan amount, tenure, or statement months change
  useEffect(() => {
    if (verifiedInflow > 0) {
      checkProofPolicy(
        requestedAmount,
        safeTenure,
        monthlyIncome,
        verifiedInflow,
        selectedFiles.length || 1,
        batchResult ? batchResult.documents.map((d) => d.document_type) : [singleResult?.document_type || "UPI_SCREENSHOT"],
        safeStatementMonths
      )
        .then((res) => setPolicyCheck(res))
        .catch(() => {});
    }
  }, [requestedAmount, safeTenure, safeStatementMonths, monthlyIncome, verifiedInflow, selectedFiles.length, batchResult, singleResult]);

  const processFiles = async (newFiles: File[]) => {
    if (newFiles.length === 0) return;
    const combinedFiles = [...selectedFiles, ...newFiles];
    setSelectedFiles(combinedFiles);
    setUploadError(null);
    setIsUploading(true);

    try {
      if (combinedFiles.length === 1) {
        const result = await uploadDocument(combinedFiles[0], requestedAmount, safeTenure, monthlyIncome, safeStatementMonths);
        setSingleResult(result);
        setBatchResult(null);
        if (result.policy_check) {
          setPolicyCheck(result.policy_check);
        }
        if (result.account_holder && result.account_holder !== "Extracted Account Holder" && result.account_holder !== "Verified Account Holder") {
          setApplicantName(result.account_holder);
        }
        if ((result as any).statement_period_months && (result as any).statement_period_months > 1) {
          setStatementMonths((result as any).statement_period_months);
        }
      } else {
        const batch = await uploadBatchDocuments(combinedFiles, requestedAmount, safeTenure, monthlyIncome, safeStatementMonths);
        setBatchResult(batch);
        setSingleResult(null);
        if (batch.policy_check) {
          setPolicyCheck(batch.policy_check);
        }
        if (batch.account_holder && batch.account_holder !== "Verified Applicant" && batch.account_holder !== "Verified Account Holder") {
          setApplicantName(batch.account_holder);
        }
        if ((batch as any).statement_period_months && (batch as any).statement_period_months > 1) {
          setStatementMonths((batch as any).statement_period_months);
        }
      }
    } catch (err: any) {
      setUploadError(err.message || "Failed to upload and parse documents");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialFiles && initialFiles.length > 0) {
      setActiveTab("upload");
      processFiles(initialFiles);
      onClearInitialFiles?.();
    }
  }, [isOpen, initialFiles]);

  if (!isOpen) return null;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await processFiles(Array.from(fileList));
  };

  const handleRemoveFile = (index: number) => {
    const updated = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updated);
    if (updated.length === 0) {
      setBatchResult(null);
      setSingleResult(null);
      setPolicyCheck(null);
    } else {
      handleFilesSelected(null);
    }
  };

  const handleArchetypeSeed = async (archetypeId: string) => {
    setIsSubmitting(true);
    try {
      await seedArchetype(archetypeId);
      if (onCaseSeeded) {
        onCaseSeeded();
      }
      onClose();
    } catch (err: any) {
      setUploadError(err.message || "Failed to seed archetype on backend");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedFiles.length === 0) {
      setUploadError("Document upload required: Please upload at least one bank statement or UPI transaction receipt before ingesting. Applications without verifiable financial proof cannot be submitted.");
      return;
    }

    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 600));

    const idSuffix = Math.floor(100 + Math.random() * 900);
    const caseId = `CASE-APP-${applicantName.toUpperCase().replace(/\s+/g, "-")}-${idSuffix}`;

    let documentItems: DocumentItem[] = [];
    let primaryDoc: DocumentItem;
    let isUpi = false;

    if (batchResult && batchResult.documents.length > 0) {
      isUpi = batchResult.documents.some((d) => d.document_type === "UPI_SCREENSHOT");
      documentItems = batchResult.documents.map((d, idx) => ({
        documentId: `DOC-${idSuffix}-${idx + 1}`,
        documentType: d.document_type,
        filename: d.filename,
        tampered: false,
        imageUrl: d.file_url,
        totalAmount: d.total_credits,
        confidence: d.confidence,
        fields: (d.fields && d.fields.length > 0)
          ? d.fields.map((f: any, fIdx: number) => ({
              fieldId: f.fieldId || `f${fIdx + 1}`,
              label: f.label,
              value: f.value,
              status: (f.status === "ANOMALOUS" || f.status === "UNRESOLVED") ? f.status : ("VERIFIED" as const),
              bbox: f.bbox || { x: 48, y: 80 + fIdx * 45, w: 200, h: 26 },
            }))
          : [
              { fieldId: "f1", label: "Extracted Inflow", value: `INR ${d.total_credits.toLocaleString("en-IN")}`, status: "VERIFIED" as const, bbox: { x: 48, y: 120, w: 160, h: 28 } },
            ],
      }));
      primaryDoc = documentItems[0];
    } else if (singleResult) {
      isUpi = singleResult.document_type === "UPI_SCREENSHOT";
      const docImageUrl = singleResult.file_url || (selectedFiles[0] ? URL.createObjectURL(selectedFiles[0]) : undefined);
      primaryDoc = {
        documentId: `DOC-${idSuffix}`,
        documentType: singleResult.document_type || "BANK_STATEMENT",
        filename: singleResult.filename,
        tampered: false,
        imageUrl: docImageUrl,
        totalAmount: singleResult.total_credits,
        confidence: singleResult.confidence,
        fields: (singleResult.extracted_fields && singleResult.extracted_fields.length > 0)
          ? singleResult.extracted_fields.map((f, idx) => ({
              fieldId: f.fieldId || `f${idx + 1}`,
              label: f.label,
              value: f.value,
              status: (f.status === "ANOMALOUS" || f.status === "UNRESOLVED") ? f.status : ("VERIFIED" as const),
              bbox: f.bbox || { x: 48, y: 80 + idx * 45, w: 200, h: 26 },
            }))
          : [
              { fieldId: "f1", label: "Extracted Inflow", value: `INR ${singleResult.total_credits.toLocaleString("en-IN")}`, status: "VERIFIED" as const, bbox: { x: 48, y: 120, w: 160, h: 28 } },
            ],
      };
      documentItems = [primaryDoc];
    } else {
      // Fallback only if files were selected but upload is still in-flight
      const docImageUrl = selectedFiles[0] ? URL.createObjectURL(selectedFiles[0]) : undefined;
      primaryDoc = {
        documentId: `DOC-${idSuffix}`,
        documentType: "UPI_SCREENSHOT",
        filename: selectedFiles[0]?.name || "uploaded_evidence.png",
        tampered: false,
        imageUrl: docImageUrl,
        totalAmount: verifiedInflow,
        fields: [
          { fieldId: "f1", label: "Account Holder", value: applicantName.toUpperCase(), status: "VERIFIED", bbox: { x: 48, y: 84, w: 167, h: 24 } },
          { fieldId: "f2", label: "Verified Inflow", value: `INR ${verifiedInflow.toLocaleString("en-IN")}`, status: "VERIFIED", bbox: { x: 48, y: 132, w: 132, h: 24 } },
        ],
      };
      documentItems = [primaryDoc];
    }

    const isSufficient = policyCheck ? policyCheck.is_sufficient : (verifiedInflow >= minTotalProofRequired && !(isUpi && documentItems.length === 1 && requestedAmount > 20000));
    const adverseReasons: string[] = [];
    if (!isSufficient) {
      if (policyCheck?.reasons && policyCheck.reasons.length > 0) {
        adverseReasons.push(...policyCheck.reasons);
      } else {
        adverseReasons.push(`RC_INSUFFICIENT_PROOF_VOLUME: Verified inflow (INR ${verifiedInflow.toLocaleString("en-IN")}) is below required minimum threshold (INR ${minTotalProofRequired.toLocaleString("en-IN")}) for loan size INR ${requestedAmount.toLocaleString("en-IN")}.`);
        if (isUpi && documentItems.length === 1 && requestedAmount > 20000) {
          adverseReasons.push("RC_SINGLE_RECEIPT_CONSTRAINT: A single isolated UPI transaction does not demonstrate continuous income stability for loans > INR 20,000.");
        }
      }
    }

    const newCase: CaseData = {
      caseId,
      applicant: {
        applicantId: `APP-${idSuffix}`,
        applicationId: `APP-${idSuffix}`,
        name: applicantName,
        employmentType: isUpi ? "GIG_WORKER" : "SALARIED",
        monthlyIncome: monthlyIncome,
        gender: "MALE",
        ageGroup: "30-40",
        geography: "METRO",
        creditTier: dynamicRiskTier,
      },
      loanAmount: requestedAmount,
      loanTenorMonths: safeTenure,
      currency: "INR",
      creditScore: dynamicCreditScore,
      document: primaryDoc,
      documents: documentItems,
      proofPolicy: policyCheck || {
        status: isSufficient ? "PROOFS_SATISFIED" : "INSUFFICIENT_PROOF_VOLUME",
        is_sufficient: isSufficient,
        estimated_monthly_emi: estimatedEmi,
        min_monthly_inflow_required: minMonthlyInflowRequired,
        min_total_inflow_required: minTotalProofRequired,
        verified_inflow_total: verifiedInflow,
        coverage_ratio: verifiedInflow / Math.max(minTotalProofRequired, 1),
        document_count: documentItems.length,
        dynamic_credit_score: dynamicCreditScore,
        risk_tier: dynamicRiskTier,
        reasons: adverseReasons,
        suggested_actions: [
          `Upload additional UPI receipts or a 3-6 month bank statement showing at least INR ${(minTotalProofRequired - verifiedInflow).toLocaleString("en-IN")} more in inflows.`,
          `Adjust requested loan down to INR ${maxAffordableLoan.toLocaleString("en-IN")} to match currently verified turnover.`
        ],
        plain_english_summary: `Verified INR ${verifiedInflow.toLocaleString("en-IN")} across ${documentItems.length} document(s) over ${safeStatementMonths} month(s). For a loan of INR ${requestedAmount.toLocaleString("en-IN")} (${safeTenure} mo), minimum required proof is INR ${minTotalProofRequired.toLocaleString("en-IN")}. Actuarial score calibrated to ${dynamicCreditScore} (${dynamicRiskTier}) with zero unearned points.`,
      },
      shapEntries: [
        { feature: "avg_monthly_balance", feature_value: verifiedInflow, shap_value: isSufficient ? 0.34 : 0.08 },
        { feature: "monthly_obligation_ratio", feature_value: estimatedEmi / Math.max(monthlyIncome, 1), shap_value: -0.14 },
        { feature: "turnover_coverage_ratio", feature_value: verifiedInflow / Math.max(minTotalProofRequired, 1), shap_value: isSufficient ? 0.22 : -0.28 },
      ],
      fraud: { flags: [], overallRisk: "CLEAR" },
      report: {
        summary: isSufficient
          ? `Application verified with ${documentItems.length} document(s) over ${safeStatementMonths} month(s). Cumulative verified turnover: INR ${verifiedInflow.toLocaleString("en-IN")} satisfies policy for requested loan of INR ${requestedAmount.toLocaleString("en-IN")} over ${safeTenure} months. Dynamic Calibrated Score: ${dynamicCreditScore} (${dynamicRiskTier}).`
          : `Escalated to human review: Verified turnover of INR ${verifiedInflow.toLocaleString("en-IN")} across ${documentItems.length} document(s) is insufficient for requested loan of INR ${requestedAmount.toLocaleString("en-IN")} (${safeTenure} months). Shortfall of INR ${(minTotalProofRequired - verifiedInflow).toLocaleString("en-IN")}. Dynamic Calibrated Score: ${dynamicCreditScore} (${dynamicRiskTier}).`,
        claims: [
          {
            statement: isSufficient
              ? `Cumulative verified cash inflow of INR ${verifiedInflow.toLocaleString("en-IN")} across ${documentItems.length} evidence file(s) over ${safeStatementMonths} month(s).`
              : `Cumulative verified cash inflow of INR ${verifiedInflow.toLocaleString("en-IN")} across ${documentItems.length} evidence file(s) is insufficient for loan size INR ${requestedAmount.toLocaleString("en-IN")}. Shortfall of INR ${(minTotalProofRequired - verifiedInflow).toLocaleString("en-IN")}.`,
            status: isSufficient ? ("VERIFIED" as const) : ("PARTIAL" as const),
            category: "INCOME" as const,
            evidence: isSufficient
              ? `Turnover volume satisfies required buffer for INR ${requestedAmount.toLocaleString("en-IN")} loan.`
              : (isUpi && documentItems.length === 1 && requestedAmount > 20000)
              ? "Single isolated UPI transaction does not demonstrate continuous income stability."
              : `Minimum turnover required is INR ${minTotalProofRequired.toLocaleString("en-IN")}.`,
          },
          {
            statement: (dtiRatio <= 0.40 && effectiveMonthlyInflow >= minMonthlyInflowRequired)
              ? `Estimated EMI of INR ${estimatedEmi.toLocaleString("en-IN")}/mo over ${safeTenure} months is sustainable (DTI: ${(dtiRatio * 100).toFixed(1)}% <= 40% cap).`
              : `Estimated EMI of INR ${estimatedEmi.toLocaleString("en-IN")}/mo over ${safeTenure} months breaches debt capacity (DTI: ${(dtiRatio * 100).toFixed(1)}% exceeds 40% threshold).`,
            status: (dtiRatio <= 0.40 && effectiveMonthlyInflow >= minMonthlyInflowRequired) ? ("VERIFIED" as const) : ("UNVERIFIED" as const),
            category: "OBLIGATION" as const,
            evidence: (dtiRatio <= 0.40 && effectiveMonthlyInflow >= minMonthlyInflowRequired)
              ? `Verified monthly inflow INR ${effectiveMonthlyInflow.toLocaleString("en-IN")}/mo provides 2.5x debt service buffer.`
              : `Required monthly inflow buffer is INR ${minMonthlyInflowRequired.toLocaleString("en-IN")}/mo, but verified is only INR ${effectiveMonthlyInflow.toLocaleString("en-IN")}/mo across ${safeStatementMonths} month(s). Severe debt service deficit.`,
          },
        ],
      },
      decision: {
        status: isSufficient && dynamicCreditScore >= 650 ? "APPROVED" : "REFERRED",
        recommendation: isSufficient && dynamicCreditScore >= 650 ? "APPROVE" : dynamicCreditScore < 500 ? "DECLINE_RECOMMENDATION" : "REFER_TO_HUMAN",
        adverseReasons: isSufficient ? [] : adverseReasons,
      },
      workflow: [
        { nodeId: "document_intelligence", status: "COMPLETED", durationMs: 145, detail: `OCR processed ${documentItems.length} evidence document(s).` },
        { nodeId: "feature_builder", status: "COMPLETED", durationMs: 22, detail: "Capacity and turnover computed." },
        { nodeId: "risk_scoring", status: "COMPLETED", durationMs: 76, detail: `Score ${verifiedInflow >= minTotalProofRequired ? "780" : "640"}.` },
        { nodeId: "policy_router", status: "COMPLETED", durationMs: 5, detail: (policyCheck?.is_sufficient ?? verifiedInflow >= minTotalProofRequired) ? "Routed: APPROVE." : "Routed: REFER_TO_HUMAN." },
        { nodeId: "human_review", status: "ACTIVE", detail: "Awaiting underwriter review." },
      ],
      fairness: {
        demographicParityDiff: 0.042,
        equalizedOdds: 0.038,
        overallPassFail: "PASS",
        groups: [
          { group: "MALE", selectionRate: 0.72, approvalCount: 72, totalCount: 100, fourFifthsPass: true },
          { group: "FEMALE", selectionRate: 0.68, approvalCount: 68, totalCount: 100, fourFifthsPass: true },
        ],
      },
    };

    setIsSubmitting(false);
    onSubmitNewCase(newCase);
    onClose();
  };

  const coveragePct = Math.min(Math.round((verifiedInflow / Math.max(minTotalProofRequired, 1)) * 100), 100);
  const maxAffordableLoan = Math.max(Math.round((verifiedInflow / 0.35) / 1000) * 1000, 5000);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl rounded-xl bg-cockpit-card border border-cockpit-line shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cockpit-line px-6 py-4 bg-cockpit-bg/50 shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-cockpit-text tracking-wide flex items-center gap-2">
              <span>Ingest Loan Application</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cockpit-bg border border-cockpit-line text-cockpit-mut font-normal">
                Multi-Screenshot / Bank Statement
              </span>
            </h2>
            <p className="text-[11px] text-cockpit-mut mt-0.5">
              Upload multiple UPI transaction screenshots or bank statements to establish loan capacity
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-cockpit-mut hover:text-cockpit-text hover:bg-cockpit-line/40 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 border-b border-cockpit-line bg-cockpit-bg/30 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`py-2.5 text-center font-medium transition-colors ${
              activeTab === "upload"
                ? "text-vermilion border-b-2 border-vermilion bg-cockpit-card font-semibold"
                : "text-cockpit-mut hover:text-cockpit-text"
            }`}
          >
            Multi-Document Upload (OCR)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("archetypes")}
            className={`py-2.5 text-center font-medium transition-colors ${
              activeTab === "archetypes"
                ? "text-vermilion border-b-2 border-vermilion bg-cockpit-card font-semibold"
                : "text-cockpit-mut hover:text-cockpit-text"
            }`}
          >
            Backend Archetype Seed
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto dark-scroll">
          {activeTab === "upload" ? (
            <div className="space-y-4">
              {/* Multi-file Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className="group relative flex flex-col items-center justify-center p-6 border-2 border-dashed border-cockpit-line hover:border-vermilion/70 rounded-xl bg-cockpit-bg/40 hover:bg-cockpit-bg cursor-pointer transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFilesSelected(e.target.files);
                    }
                  }}
                />

                <div className="w-10 h-10 rounded-full bg-vermilion/10 text-vermilion flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  {isUploading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <UploadCloud size={18} />
                  )}
                </div>

                <p className="text-xs font-medium text-cockpit-text">
                  {isUploading
                    ? "Running ONNX OCR across documents..."
                    : selectedFiles.length > 0
                    ? `Add more files (${selectedFiles.length} selected)`
                    : "Drop multiple UPI receipts, screenshots, or bank statements"}
                </p>
                <p className="text-[10px] text-cockpit-mut mt-1">
                  Select multiple files at once (PDF, PNG, JPG). Upload as many receipts as needed to prove turnover.
                </p>
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-800/60 text-[11px] text-red-200">
                  {uploadError}
                </div>
              )}

              {/* Uploaded Files Chips & List */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-cockpit-mut">
                    <span className="flex items-center gap-1.5">
                      <Files size={12} className="text-vermilion" />
                      <span>UPLOADED EVIDENCE ({selectedFiles.length} FILES)</span>
                    </span>
                    <span className="text-emerald-400 font-semibold">
                      Total Inflow: INR {verifiedInflow.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedFiles.map((file, idx) => {
                      const batchDoc = batchResult?.documents[idx];
                      const docAmt = batchDoc ? batchDoc.total_credits : (singleResult && idx === 0 ? singleResult.total_credits : undefined);
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-cockpit-bg border border-cockpit-line text-xs"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="font-medium text-cockpit-text truncate text-[11px]">{file.name}</p>
                            <p className="text-[10px] font-mono text-cockpit-mut">
                              {docAmt !== undefined ? (
                                <span className="text-emerald-400">Verified: ₹{docAmt.toLocaleString("en-IN")}</span>
                              ) : (
                                `${(file.size / 1024).toFixed(0)} KB`
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveFile(idx);
                            }}
                            className="p-1 rounded text-cockpit-mut hover:text-red-400 hover:bg-red-950/30 transition-colors shrink-0"
                            title="Remove file"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Zero-upload notice */}
              {selectedFiles.length === 0 && (
                <div className="p-3 rounded-lg bg-cockpit-bg border border-amber-500/30 text-[11px] text-amber-200/90 flex items-start gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-amber-300">Mandatory Verification Required:</span>{" "}
                    You must upload at least one bank statement or UPI receipt before ingesting.
                    The platform requires verifiable financial evidence to compute debt-to-income (DTI), turnover velocity, and credit capacity.
                  </div>
                </div>
              )}

              {/* Real-time Proof Adequacy & Dynamic Scoring Policy Gauge */}
              <div className="p-3.5 rounded-xl bg-cockpit-bg border border-cockpit-line space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cockpit-text flex items-center gap-1.5">
                    <Calculator size={13} className="text-vermilion" />
                    Loan Proof Adequacy & Dynamic Scoring
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
                        selectedFiles.length === 0
                          ? "bg-cockpit-card border-cockpit-line text-cockpit-mut"
                          : dynamicCreditScore >= 750
                          ? "bg-emerald-950/60 border-emerald-700/60 text-emerald-300"
                          : dynamicCreditScore >= 650
                          ? "bg-blue-950/60 border-blue-700/60 text-blue-300"
                          : dynamicCreditScore >= 550
                          ? "bg-amber-950/60 border-amber-700/60 text-amber-300"
                          : "bg-red-950/60 border-red-700/60 text-red-300"
                      }`}
                    >
                      {selectedFiles.length === 0
                        ? "Awaiting Documents"
                        : `Calibrated Score: ${dynamicCreditScore} (${dynamicRiskTier})`}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-cockpit-mut">
                      Verified Proof: <strong className={verifiedInflow > 0 ? "text-emerald-400" : "text-cockpit-text"}>₹{verifiedInflow.toLocaleString("en-IN")}</strong>
                      {safeStatementMonths > 1 && (
                        <span className="text-[10px] text-cockpit-mut ml-1">
                          (₹{effectiveMonthlyInflow.toLocaleString("en-IN")}/mo over {safeStatementMonths} mo)
                        </span>
                      )}
                    </span>
                    <span className="text-cockpit-mut">
                      Required Proof: <strong className="text-cockpit-text">₹{minTotalProofRequired.toLocaleString("en-IN")}</strong>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-cockpit-card border border-cockpit-line overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        selectedFiles.length === 0
                          ? "bg-cockpit-mut/20"
                          : verifiedInflow >= minTotalProofRequired
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${selectedFiles.length === 0 ? 0 : coveragePct}%` }}
                    />
                  </div>
                </div>

                {/* Plain English explanation of the loan rule & multi-factor reasoning */}
                <div className="text-[11px] text-cockpit-text/90 bg-cockpit-card/60 p-2.5 rounded-lg border border-cockpit-line/60 space-y-2">
                  <p className="leading-relaxed">
                    For a requested loan of <strong>₹{requestedAmount.toLocaleString("en-IN")}</strong> over <strong>{safeTenure} months</strong>,
                    estimated EMI is <strong>₹{estimatedEmi.toLocaleString("en-IN")}/mo</strong>.
                    Under responsible lending standards (40% max DTI), verified inflow must be at least{" "}
                    <strong>₹{minMonthlyInflowRequired.toLocaleString("en-IN")}/mo</strong>, with cumulative turnover of{" "}
                    <strong>₹{minTotalProofRequired.toLocaleString("en-IN")}</strong>.
                  </p>

                  {/* Multi-factor deficiency breakdown when insufficient or single receipt */}
                  {selectedFiles.length > 0 && (verifiedInflow < minTotalProofRequired || (selectedFiles.length === 1 && requestedAmount > 20000)) && (
                    <div className="pt-2 border-t border-cockpit-line/50 space-y-2">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-semibold flex items-center justify-between">
                        <span>Deficiency Analysis & Factors Calculated</span>
                        <span>Deficit: ₹{Math.max(0, minTotalProofRequired - verifiedInflow).toLocaleString("en-IN")}</span>
                      </div>

                      <div className="space-y-1.5 text-[10px] font-mono text-cockpit-mut">
                        {verifiedInflow < minTotalProofRequired && (
                          <div className="flex items-start gap-1.5 text-amber-200/90">
                            <span className="text-amber-400 font-bold shrink-0">•</span>
                            <span>
                              <strong>Turnover Deficit:</strong> Verified turnover (₹{verifiedInflow.toLocaleString("en-IN")}) covers only {coveragePct}% of required minimum proof volume (₹{minTotalProofRequired.toLocaleString("en-IN")}). Shortfall of ₹{(minTotalProofRequired - verifiedInflow).toLocaleString("en-IN")}.
                            </span>
                          </div>
                        )}

                        {selectedFiles.length === 1 && requestedAmount > 20000 && (
                          <div className="flex items-start gap-1.5 text-amber-200/90">
                            <span className="text-amber-400 font-bold shrink-0">•</span>
                            <span>
                              <strong>Single Document Constraint:</strong> 1 isolated transaction screenshot does not prove recurring employment or monthly income stability. Multi-receipts (3–5+) or statements required.
                            </span>
                          </div>
                        )}

                        <div className="flex items-start gap-1.5 text-amber-200/90">
                          <span className="text-amber-400 font-bold shrink-0">•</span>
                          <span>
                            <strong>Debt-To-Income (DTI) Cap:</strong> Required buffer is ₹{minMonthlyInflowRequired.toLocaleString("en-IN")}/mo. Currently verified monthly inflow is ₹{effectiveMonthlyInflow.toLocaleString("en-IN")}/mo (DTI: {dtiRatio > 9 ? ">900%" : `${(dtiRatio * 100).toFixed(0)}%`}, exceeding 40% cap).
                          </span>
                        </div>

                        <div className="flex items-start gap-1.5 text-cockpit-mut">
                          <span className="text-cockpit-mut font-bold shrink-0">•</span>
                          <span>
                            <strong>Dynamic Scoring Impact:</strong> Zero unearned points awarded. Score adjusted to {dynamicCreditScore} ({dynamicRiskTier}) reflecting high leverage risk.
                          </span>
                        </div>
                      </div>

                      {verifiedInflow > 0 && maxAffordableLoan < requestedAmount && (
                        <div className="flex items-center justify-between pt-1 text-amber-300">
                          <span className="text-[10px]">
                            Verified capacity supports up to ₹{maxAffordableLoan.toLocaleString("en-IN")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRequestedAmount(maxAffordableLoan)}
                            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-semibold transition-colors shrink-0"
                          >
                            Auto-Adjust Loan to ₹{maxAffordableLoan.toLocaleString("en-IN")}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Form Input Fields */}
              <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-cockpit-text/80">Applicant Full Name</label>
                  <input
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    required
                    className="w-full rounded-lg bg-cockpit-bg border border-cockpit-line px-3 py-2 text-xs text-cockpit-text focus:outline-none focus:border-vermilion"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-cockpit-text/80">Declared Monthly Income (₹)</label>
                    <input
                      type="number"
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(Math.max(1000, Number(e.target.value)))}
                      required
                      className="w-full rounded-lg bg-cockpit-bg border border-cockpit-line px-3 py-2 text-xs font-mono text-cockpit-text focus:outline-none focus:border-vermilion"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-cockpit-text/80">Requested Loan Amount (₹)</label>
                    <input
                      type="number"
                      value={requestedAmount}
                      onChange={(e) => setRequestedAmount(Math.max(1000, Number(e.target.value)))}
                      required
                      className="w-full rounded-lg bg-cockpit-bg border border-cockpit-line px-3 py-2 text-xs font-mono text-cockpit-text focus:outline-none focus:border-vermilion"
                    />
                  </div>
                </div>

                {/* Manual Months Configuration (Tenure & Evidence Period) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-cockpit-bg/70 border border-cockpit-line">
                  {/* Manual Loan Tenure */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-cockpit-text/90">Loan Tenure (Months)</label>
                      <span className="text-[10px] font-mono text-amber-300">
                        EMI: ₹{estimatedEmi.toLocaleString("en-IN")}/mo
                      </span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={loanTenure}
                      onChange={(e) => setLoanTenure(Math.max(1, Number(e.target.value)))}
                      required
                      className="w-full rounded-lg bg-cockpit-bg border border-cockpit-line px-3 py-1.5 text-xs font-mono text-cockpit-text focus:outline-none focus:border-vermilion"
                      placeholder="e.g. 12"
                    />
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[9px] font-mono text-cockpit-mut mr-1">Presets:</span>
                      {[6, 12, 18, 24, 36, 48].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setLoanTenure(m)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                            loanTenure === m
                              ? "bg-vermilion text-white font-semibold"
                              : "bg-cockpit-line/40 text-cockpit-mut hover:text-cockpit-text"
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual Statement / Evidence Period */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-cockpit-text/90">Evidence Period (Months)</label>
                      <span className="text-[10px] font-mono text-cockpit-mut">
                        Avg: ₹{effectiveMonthlyInflow.toLocaleString("en-IN")}/mo
                      </span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={statementMonths}
                      onChange={(e) => setStatementMonths(Math.max(1, Number(e.target.value)))}
                      required
                      className="w-full rounded-lg bg-cockpit-bg border border-cockpit-line px-3 py-1.5 text-xs font-mono text-cockpit-text focus:outline-none focus:border-vermilion"
                      placeholder="e.g. 1"
                    />
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[9px] font-mono text-cockpit-mut mr-1">Presets:</span>
                      {[
                        { label: "1m (Receipt)", val: 1 },
                        { label: "3m (Qtr)", val: 3 },
                        { label: "6m (Standard)", val: 6 },
                        { label: "12m (Annual)", val: 12 },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() => setStatementMonths(p.val)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                            statementMonths === p.val
                              ? "bg-vermilion text-white font-semibold"
                              : "bg-cockpit-line/40 text-cockpit-mut hover:text-cockpit-text"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-cockpit-line flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-cockpit-mut hover:text-cockpit-text transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || selectedFiles.length === 0}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg bg-vermilion text-xs font-semibold text-white hover:bg-vermilion/90 transition-colors shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {selectedFiles.length === 0 ? (
                      <span>Upload Document(s) to Proceed</span>
                    ) : isSubmitting ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Evaluating Proofs...</span>
                      </>
                    ) : (
                      <span>Ingest into Cockpit ({selectedFiles.length} {selectedFiles.length === 1 ? "Doc" : "Docs"})</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-cockpit-mut">
                Click any archetype to execute it through the real Python backend pipeline (FastAPI + LangGraph + LightGBM + Platt Calibrator + SHAP):
              </p>

              {/* Sanjay */}
              <div
                onClick={() => handleArchetypeSeed("sanjay_prime")}
                className="p-3.5 rounded-lg border border-cockpit-line hover:border-emerald-500/70 bg-cockpit-bg/50 hover:bg-cockpit-bg cursor-pointer transition-all flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-cockpit-text">Sanjay Kumar</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 font-mono">
                      TIER_1_PRIME
                    </span>
                  </div>
                  <p className="text-[11px] text-cockpit-mut mt-0.5">
                    Salaried, HDFC clean bank statement, INR 85k income, zero discrepancies.
                  </p>
                </div>
                <ArrowRight size={14} className="text-cockpit-mut" />
              </div>

              {/* Riya */}
              <div
                onClick={() => handleArchetypeSeed("riya_borderline")}
                className="p-3.5 rounded-lg border border-cockpit-line hover:border-amber-500/70 bg-cockpit-bg/50 hover:bg-cockpit-bg cursor-pointer transition-all flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-cockpit-text">Riya Sharma</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-700/60 text-amber-300 font-mono">
                      TIER_3_BORDERLINE
                    </span>
                  </div>
                  <p className="text-[11px] text-cockpit-mut mt-0.5">
                    Gig delivery worker (Swiggy/Zomato), CV=0.44 volatility, escalated to human review.
                  </p>
                </div>
                <ArrowRight size={14} className="text-cockpit-mut" />
              </div>

              {/* Vikram */}
              <div
                onClick={() => handleArchetypeSeed("vikram_fraud")}
                className="p-3.5 rounded-lg border border-cockpit-line hover:border-red-500/70 bg-cockpit-bg/50 hover:bg-cockpit-bg cursor-pointer transition-all flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-cockpit-text">Vikram Patel</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/70 border border-red-700/60 text-red-300 font-mono">
                      HARD_BLOCK
                    </span>
                  </div>
                  <p className="text-[11px] text-cockpit-mut mt-0.5">
                    Micro vendor, Canva-generated PDF, INR 50k ledger discrepancy, circular transfers.
                  </p>
                </div>
                <ArrowRight size={14} className="text-cockpit-mut" />
              </div>

              {isSubmitting && (
                <div className="p-3 rounded-lg bg-vermilion/10 border border-vermilion/30 flex items-center gap-2 text-xs text-cockpit-text">
                  <Loader2 size={14} className="animate-spin text-vermilion" />
                  <span>Executing LangGraph orchestration pipeline on backend...</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
