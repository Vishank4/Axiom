import { useState } from "react";
import { SAMPLE_CASES } from "./data/sampleCases";
import type { CaseData } from "./data/sampleCases";
import Sidebar from "./components/Sidebar";
import ApplicantProfile from "./components/ApplicantProfile";
import CreditGauge from "./components/CreditGauge";
import SHAPWaterfall from "./components/SHAPWaterfall";
import WorkflowTelemetry from "./components/WorkflowTelemetry";
import FraudAssessmentPanel from "./components/FraudAssessmentPanel";
import ReportPanel from "./components/ReportPanel";
import WhatIfSimulator from "./components/WhatIfSimulator";
import FairnessCard from "./components/FairnessCard";
import DocumentViewer from "./components/DocumentViewer";

// ─────────────────────────────────────────────────────────────────────────────
// Tab definitions
// ─────────────────────────────────────────────────────────────────────────────
type Tab = "cockpit" | "simulator" | "fairness";

const TABS: { id: Tab; label: string }[] = [
  { id: "cockpit", label: "Underwriter Cockpit" },
  { id: "simulator", label: "Advisory Simulator" },
  { id: "fairness", label: "Fairness Observatory" },
];

// ─────────────────────────────────────────────────────────────────────────────
// App
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    SAMPLE_CASES[0].caseId
  );
  const [activeTab, setActiveTab] = useState<Tab>("cockpit");
  const [reviewedCases, setReviewedCases] = useState<
    Record<string, "APPROVED" | "DECLINED" | "REFERRED">
  >({});

  const caseData: CaseData =
    SAMPLE_CASES.find((c) => c.caseId === selectedCaseId) ?? SAMPLE_CASES[0];

  // Build displayable cases list with any underwriter overrides applied
  const displayCases = SAMPLE_CASES.map((c) => {
    const override = reviewedCases[c.caseId];
    if (!override) return c;
    return {
      ...c,
      decision: { ...c.decision, status: override },
    };
  });

  const handleApprove = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "APPROVED" }));
  const handleDecline = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "DECLINED" }));
  const handleRefer = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "REFERRED" }));

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian text-warm-bone">
      {/* ── Left sidebar ───────────────────────────────────────────────────── */}
      <Sidebar
        cases={displayCases}
        selectedId={selectedCaseId}
        onSelect={(id) => {
          setSelectedCaseId(id);
          setActiveTab("cockpit");
        }}
      />

      {/* ── Main content area ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="shrink-0 h-14 border-b border-border-subtle flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold text-warm-bone/80">
              {caseData.applicant.name}
            </h1>
            <span className="text-xs font-mono text-warm-bone/25">
              {caseData.caseId}
            </span>
          </div>

          {/* Tab strip */}
          <nav className="flex items-center gap-1 rounded-lg bg-surface-elevated border border-border-subtle p-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
                  activeTab === tab.id
                    ? "bg-obsidian text-warm-bone border border-border-subtle shadow-sm"
                    : "text-warm-bone/40 hover:text-warm-bone/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Status pill */}
          <StatusPill status={reviewedCases[selectedCaseId] ?? caseData.decision.status} />
        </header>

        {/* Tab content */}
        <main className="flex-1 overflow-auto p-5">
          {activeTab === "cockpit" && (
            <CockpitTab
              caseData={caseData}
              onApprove={handleApprove}
              onDecline={handleDecline}
              onRefer={handleRefer}
            />
          )}
          {activeTab === "simulator" && (
            <SimulatorTab caseData={caseData} />
          )}
          {activeTab === "fairness" && (
            <FairnessTab caseData={caseData} />
          )}
        </main>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Cockpit Tab — 3-pane layout
// ─────────────────────────────────────────────────────────────────────────────
function CockpitTab({
  caseData,
  onApprove,
  onDecline,
  onRefer,
}: {
  caseData: CaseData;
  onApprove: () => void;
  onDecline: () => void;
  onRefer: () => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_320px_1fr] gap-4 h-full min-h-0">
      {/* ── Left column: Document + Workflow ────────────────────────────── */}
      <div className="flex flex-col gap-4 overflow-y-auto">
        <DocumentViewer
          documentId={caseData.document.documentId}
          documentType={caseData.document.documentType}
          fields={caseData.document.fields}
          tampered={caseData.document.tampered}
        />
        <WorkflowTelemetry nodes={caseData.workflow} />
      </div>

      {/* ── Centre column: Profile + Gauge + SHAP ───────────────────────── */}
      <div className="flex flex-col gap-4 overflow-y-auto">
        <ApplicantProfile caseData={caseData} />

        <div className="rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium mb-3">
            Credit Score
          </p>
          <CreditGauge
            score={caseData.creditScore}
            label="Calibrated Score"
          />
        </div>

        <SHAPWaterfall entries={caseData.shapEntries} />
        <FraudAssessmentPanel
          flags={caseData.fraud.flags}
          overallRisk={caseData.fraud.overallRisk}
        />
      </div>

      {/* ── Right column: Report + Actions ──────────────────────────────── */}
      <div className="flex flex-col gap-4 overflow-y-auto">
        <ReportPanel
          caseData={caseData}
          onApprove={onApprove}
          onDecline={onDecline}
          onRefer={onRefer}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Simulator Tab — single column, centered
// ─────────────────────────────────────────────────────────────────────────────
function SimulatorTab({ caseData }: { caseData: CaseData }) {
  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="rounded-xl border border-border-subtle bg-surface p-4">
        <p className="text-[11px] text-warm-bone/40 leading-relaxed">
          The Advisory Simulator generates counterfactual projections to help
          applicants understand what financial changes could improve their credit
          standing. These are advisory projections only and do not constitute a
          credit offer.
        </p>
      </div>
      <div className="flex justify-center">
        <div className="w-56">
          <CreditGauge
            score={caseData.creditScore}
            label="Current Score"
          />
        </div>
      </div>
      <WhatIfSimulator caseData={caseData} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Fairness Tab — full width card
// ─────────────────────────────────────────────────────────────────────────────
function FairnessTab({ caseData }: { caseData: CaseData }) {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="rounded-xl border border-border-subtle bg-surface p-4">
        <p className="text-[11px] text-warm-bone/40 leading-relaxed">
          The Fairness Observatory computes demographic parity and equalized odds
          metrics across protected attribute groups using Fairlearn. These metrics
          are computed on the validation dataset, not on individual applicant
          attributes. Demographic data is never used as a credit feature.
        </p>
      </div>
      <FairnessCard metrics={caseData.fairness} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Status pill helper
// ─────────────────────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    APPROVED:
      "border-emerald-clean/30 bg-emerald-clean/10 text-emerald-clean",
    DECLINED:
      "border-crimson-warn/30 bg-crimson-warn/10 text-crimson-warn",
    FRAUD_BLOCK:
      "border-crimson-warn/30 bg-crimson-warn/10 text-crimson-warn",
    REFERRED:
      "border-amber-warm/30 bg-amber-warm/10 text-amber-warm",
    PENDING:
      "border-border-subtle bg-surface-elevated text-warm-bone/40",
  };

  return (
    <span
      className={`rounded border px-2.5 py-1 text-[10px] font-medium ${
        styles[status] ?? styles.PENDING
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
