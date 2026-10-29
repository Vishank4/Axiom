import { useState } from "react";
import { X, UploadCloud, CheckCircle, ShieldAlert, Sparkles, Loader2 } from "lucide-react";
import type { CaseData } from "../data/sampleCases";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmitNewCase: (newCase: CaseData) => void;
}

export default function NewApplicationModal({
  isOpen,
  onClose,
  onSubmitNewCase,
}: Props) {
  const [selectedPreset, setSelectedPreset] = useState<
    "clean_salaried" | "gig_worker" | "tampered_vendor"
  >("clean_salaried");

  const [applicantName, setApplicantName] = useState("Arjun Nair");
  const [monthlyIncome, setMonthlyIncome] = useState(72000);
  const [requestedAmount, setRequestedAmount] = useState(200000);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handlePresetSelect = (preset: "clean_salaried" | "gig_worker" | "tampered_vendor") => {
    setSelectedPreset(preset);
    if (preset === "clean_salaried") {
      setApplicantName("Arjun Nair");
      setMonthlyIncome(72000);
      setRequestedAmount(200000);
    } else if (preset === "gig_worker") {
      setApplicantName("Pooja Verma");
      setMonthlyIncome(34000);
      setRequestedAmount(50000);
    } else {
      setApplicantName("Rajesh Gupta");
      setMonthlyIncome(110000);
      setRequestedAmount(450000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate pipeline ingestion and processing delay for realistic UX
    await new Promise((resolve) => setTimeout(resolve, 800));

    const idSuffix = Math.floor(100 + Math.random() * 900);
    const caseId = `CASE-APP-${applicantName.toUpperCase().replace(/\s+/g, "-")}-${idSuffix}`;

    let newCase: CaseData;

    if (selectedPreset === "clean_salaried") {
      newCase = {
        caseId,
        applicant: {
          applicantId: `APP-${idSuffix}`,
          applicationId: `APP-${idSuffix}`,
          name: applicantName,
          employmentType: "SALARIED",
          monthlyIncome,
          gender: "MALE",
          ageGroup: "30-40",
          geography: "METRO",
          creditTier: "TIER_1_PRIME",
        },
        loanAmount: requestedAmount,
        loanTenorMonths: 12,
        currency: "INR",
        creditScore: 790,
        document: {
          documentId: `DOC-ICICI-${idSuffix}`,
          documentType: "BANK_STATEMENT",
          tampered: false,
          fields: [
            { fieldId: "f1", label: "Account Holder", value: applicantName.toUpperCase(), status: "VERIFIED", bbox: { x: 48, y: 84, w: 160, h: 24 } },
            { fieldId: "f2", label: "Opening Balance", value: "INR 28,400.00", status: "VERIFIED", bbox: { x: 48, y: 132, w: 130, h: 24 } },
            { fieldId: "f3", label: "Closing Balance", value: "INR 54,200.00", status: "VERIFIED", bbox: { x: 417, y: 132, w: 130, h: 24 } },
            { fieldId: "f4", label: "Salary Credit", value: `INR ${monthlyIncome.toLocaleString("en-IN")}.00`, status: "VERIFIED", bbox: { x: 268, y: 288, w: 140, h: 24 } },
          ],
        },
        shapEntries: [
          { feature: "avg_monthly_balance", feature_value: 38400, shap_value: 0.312 },
          { feature: "monthly_obligation_ratio", feature_value: 0.12, shap_value: 0.245 },
          { feature: "income_stability_index", feature_value: 0.075, shap_value: 0.188 },
          { feature: "credit_debit_ratio", feature_value: 1.08, shap_value: 0.082 },
        ],
        fraud: {
          flags: [],
          overallRisk: "CLEAR",
        },
        report: {
          summary: `Application ${caseId} evaluated with Credit Score 790 (TIER_1_PRIME). Stable salaried inflow and healthy average balance observed. Verified arithmetic reconciliation.`,
          claims: [
            { statement: `Verified monthly salary credit of INR ${monthlyIncome.toLocaleString("en-IN")}.`, status: "VERIFIED", category: "INCOME" },
            { statement: "Arithmetic ledger reconciliation passed with zero discrepancy.", status: "VERIFIED", category: "INTEGRITY" },
            { statement: "Zero bounce or return penalty debits detected.", status: "VERIFIED", category: "BEHAVIOR" },
          ],
        },
        decision: {
          status: "APPROVED",
          recommendation: "APPROVE",
          adverseReasons: [],
        },
        workflow: [
          { nodeId: "document_intelligence", status: "COMPLETED", durationMs: 94, detail: "Reconciliation PASSED." },
          { nodeId: "feature_builder", status: "COMPLETED", durationMs: 14, detail: "22 features extracted." },
          { nodeId: "risk_scoring", status: "COMPLETED", durationMs: 76, detail: "Score 790, PD 4.1%." },
          { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 31, detail: "Risk: CLEAR." },
          { nodeId: "compliance_check", status: "COMPLETED", durationMs: 39, detail: "All claims faithful." },
          { nodeId: "advisory", status: "COMPLETED", durationMs: 10, detail: "Advisory complete." },
          { nodeId: "policy_router", status: "COMPLETED", durationMs: 5, detail: "Routed: APPROVE." },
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
    } else if (selectedPreset === "gig_worker") {
      newCase = {
        caseId,
        applicant: {
          applicantId: `APP-${idSuffix}`,
          applicationId: `APP-${idSuffix}`,
          name: applicantName,
          employmentType: "GIG_WORKER",
          monthlyIncome,
          gender: "FEMALE",
          ageGroup: "20-30",
          geography: "METRO",
          creditTier: "TIER_3_BORDERLINE",
        },
        loanAmount: requestedAmount,
        loanTenorMonths: 6,
        currency: "INR",
        creditScore: 620,
        document: {
          documentId: `DOC-PAYTM-${idSuffix}`,
          documentType: "BANK_STATEMENT",
          tampered: false,
          fields: [
            { fieldId: "f1", label: "Account Holder", value: applicantName.toUpperCase(), status: "VERIFIED", bbox: { x: 48, y: 84, w: 150, h: 24 } },
            { fieldId: "f2", label: "Opening Balance", value: "INR 2,800.00", status: "VERIFIED", bbox: { x: 48, y: 132, w: 120, h: 24 } },
            { fieldId: "f3", label: "Closing Balance", value: "INR 5,900.00", status: "VERIFIED", bbox: { x: 417, y: 132, w: 120, h: 24 } },
          ],
        },
        shapEntries: [
          { feature: "income_stability_index", feature_value: 0.485, shap_value: -0.292 },
          { feature: "avg_monthly_balance", feature_value: 4950, shap_value: -0.215 },
          { feature: "balance_volatility", feature_value: 0.68, shap_value: -0.165 },
          { feature: "credit_debit_ratio", feature_value: 1.02, shap_value: -0.075 },
        ],
        fraud: {
          flags: [],
          overallRisk: "LOW",
        },
        report: {
          summary: `Application ${caseId} evaluated with Credit Score 620 (TIER_3_BORDERLINE). High income variability across multi-app gig platforms warrants underwriter discretion.`,
          claims: [
            { statement: "Inflow arrives in irregular weekly bursts.", status: "PARTIAL", category: "INCOME" },
            { statement: "Zero bounce records observed.", status: "VERIFIED", category: "BEHAVIOR" },
          ],
        },
        decision: {
          status: "REFERRED",
          recommendation: "REFER_TO_HUMAN",
          adverseReasons: [
            "RC_INCOME_VOLATILITY: High variation in weekly gig payouts exceeds automated approval threshold.",
            "RC_LOW_AVG_BALANCE: Thin daily liquidity buffer leaves limited EMI cushion.",
          ],
        },
        workflow: [
          { nodeId: "document_intelligence", status: "COMPLETED", durationMs: 88, detail: "Reconciliation PASSED." },
          { nodeId: "feature_builder", status: "COMPLETED", durationMs: 15, detail: "Features calculated." },
          { nodeId: "risk_scoring", status: "COMPLETED", durationMs: 82, detail: "Score 620, PD 26.1%." },
          { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 29, detail: "Risk: LOW." },
          { nodeId: "compliance_check", status: "COMPLETED", durationMs: 37, detail: "Borderline referral." },
          { nodeId: "advisory", status: "COMPLETED", durationMs: 11, detail: "Advisory generated." },
          { nodeId: "policy_router", status: "COMPLETED", durationMs: 6, detail: "Routed: REFER_TO_HUMAN." },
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
    } else {
      newCase = {
        caseId,
        applicant: {
          applicantId: `APP-${idSuffix}`,
          applicationId: `APP-${idSuffix}`,
          name: applicantName,
          employmentType: "MICRO_VENDOR",
          monthlyIncome,
          gender: "MALE",
          ageGroup: "40-50",
          geography: "METRO",
          creditTier: "TIER_4_SUBPRIME",
        },
        loanAmount: requestedAmount,
        loanTenorMonths: 18,
        currency: "INR",
        creditScore: 395,
        document: {
          documentId: `DOC-TAMPERED-${idSuffix}`,
          documentType: "BANK_STATEMENT",
          tampered: true,
          fields: [
            { fieldId: "f1", label: "Account Holder", value: applicantName.toUpperCase(), status: "VERIFIED", bbox: { x: 48, y: 84, w: 150, h: 24 } },
            { fieldId: "f2", label: "Opening Balance", value: "INR 10,000.00", status: "ANOMALOUS", bbox: { x: 48, y: 132, w: 120, h: 24 } },
            { fieldId: "f3", label: "Closing Balance", value: "INR 220,000.00", status: "ANOMALOUS", bbox: { x: 417, y: 132, w: 120, h: 24 } },
          ],
        },
        shapEntries: [
          { feature: "round_trip_transfer_ratio", feature_value: 0.91, shap_value: -0.52 },
          { feature: "declared_income_discrepancy", feature_value: 0.88, shap_value: -0.41 },
        ],
        fraud: {
          overallRisk: "HARD_BLOCK",
          flags: [
            {
              ruleId: "ARITHMETIC_MISMATCH",
              severity: "CRITICAL",
              description: "Stated closing balance differs from transaction ledger sum by INR 75,000.",
              evidence: "Closing stated INR 2,20,000 != calculated ledger INR 1,45,000",
            },
            {
              ruleId: "METADATA_TAMPERED",
              severity: "HIGH",
              description: "PDF Producer metadata: 'Photoshop PDF Export v24.1'.",
            },
          ],
        },
        report: {
          summary: `CRITICAL FORENSIC BLOCK: Application ${caseId} failed arithmetic ledger verification. Forged closing balance and photo-editing tool metadata detected. Hard decline issued.`,
          claims: [
            { statement: "Ledger discrepancy of INR 75,000 detected.", status: "UNVERIFIED", category: "INTEGRITY" },
            { statement: "Non-institutional PDF creator software detected.", status: "UNVERIFIED", category: "INTEGRITY" },
          ],
        },
        decision: {
          status: "FRAUD_BLOCK",
          recommendation: "HARD_DECLINE",
          adverseReasons: [
            "RC_DOCUMENT_ARITHMETIC_MISMATCH: Stated closing balance differs from transaction ledger.",
            "RC_METADATA_TAMPERED: Altered document metadata detected.",
          ],
        },
        workflow: [
          { nodeId: "document_intelligence", status: "ERROR", durationMs: 104, detail: "Reconciliation FAILED. Discrepancy INR 75,000." },
          { nodeId: "feature_builder", status: "SKIPPED", detail: "Bypassed — fraud interception." },
          { nodeId: "risk_scoring", status: "SKIPPED", detail: "Bypassed — fraud interception." },
          { nodeId: "fraud_evaluation", status: "COMPLETED", durationMs: 25, detail: "HARD_BLOCK triggered." },
          { nodeId: "compliance_check", status: "COMPLETED", durationMs: 32, detail: "Adverse reason logged." },
          { nodeId: "advisory", status: "SKIPPED", detail: "N/A for hard decline." },
          { nodeId: "policy_router", status: "COMPLETED", durationMs: 8, detail: "Routed: HARD_DECLINE." },
          { nodeId: "human_review", status: "ACTIVE", detail: "Fraud security notice filed." },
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
    }

    setIsSubmitting(false);
    onSubmitNewCase(newCase);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian/80 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-warm/15 border border-amber-warm/30 flex items-center justify-center text-amber-warm">
              <UploadCloud size={16} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-warm-bone">
                Ingest New Application
              </h3>
              <p className="text-[11px] text-warm-bone/45">
                Simulate ingestion through LangGraph orchestrator
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-md text-warm-bone/40 hover:text-warm-bone hover:bg-surface-elevated transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Preset Selector */}
        <div className="space-y-2">
          <label className="text-[11px] uppercase tracking-wider font-mono text-warm-bone/40">
            Select Simulation Archetype
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handlePresetSelect("clean_salaried")}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedPreset === "clean_salaried"
                  ? "border-emerald-clean bg-emerald-clean/10 text-warm-bone"
                  : "border-border-subtle bg-surface-elevated/50 text-warm-bone/60 hover:border-border-subtle/80"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-clean mb-1">
                <CheckCircle size={13} />
                <span>Salaried</span>
              </div>
              <p className="text-[10px] text-warm-bone/40 leading-tight">
                Prime borrower, clean HDFC PDF
              </p>
            </button>

            <button
              type="button"
              onClick={() => handlePresetSelect("gig_worker")}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedPreset === "gig_worker"
                  ? "border-amber-warm bg-amber-warm/10 text-warm-bone"
                  : "border-border-subtle bg-surface-elevated/50 text-warm-bone/60 hover:border-border-subtle/80"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-warm mb-1">
                <Sparkles size={13} />
                <span>Gig Worker</span>
              </div>
              <p className="text-[10px] text-warm-bone/40 leading-tight">
                Volatile inflow, borderline tier
              </p>
            </button>

            <button
              type="button"
              onClick={() => handlePresetSelect("tampered_vendor")}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedPreset === "tampered_vendor"
                  ? "border-crimson-warn bg-crimson-warn/10 text-warm-bone"
                  : "border-border-subtle bg-surface-elevated/50 text-warm-bone/60 hover:border-border-subtle/80"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-crimson-warn mb-1">
                <ShieldAlert size={13} />
                <span>Tampered</span>
              </div>
              <p className="text-[10px] text-warm-bone/40 leading-tight">
                Canva export with forged closing
              </p>
            </button>
          </div>
        </div>

        {/* Input Details */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-warm-bone/70">
              Applicant Full Name
            </label>
            <input
              type="text"
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              required
              className="w-full rounded-lg bg-surface-elevated border border-border-subtle px-3 py-2 text-xs text-warm-bone focus:outline-none focus:border-amber-warm/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-warm-bone/70">
                Monthly Income (INR)
              </label>
              <input
                type="number"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                required
                className="w-full rounded-lg bg-surface-elevated border border-border-subtle px-3 py-2 text-xs font-mono text-warm-bone focus:outline-none focus:border-amber-warm/60"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-warm-bone/70">
                Requested Loan (INR)
              </label>
              <input
                type="number"
                value={requestedAmount}
                onChange={(e) => setRequestedAmount(Number(e.target.value))}
                required
                className="w-full rounded-lg bg-surface-elevated border border-border-subtle px-3 py-2 text-xs font-mono text-warm-bone focus:outline-none focus:border-amber-warm/60"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-medium text-warm-bone/50 hover:text-warm-bone transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-warm text-xs font-semibold text-obsidian hover:bg-[#E89552] transition-colors shadow-md disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Processing Graph...</span>
                </>
              ) : (
                <span>Ingest & Process</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
