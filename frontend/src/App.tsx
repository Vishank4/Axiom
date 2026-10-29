import { useState } from "react";
import { SAMPLE_CASES } from "./data/sampleCases";
import type { CaseData } from "./data/sampleCases";
import LandingPage from "./components/LandingPage";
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
import NewApplicationModal from "./components/NewApplicationModal";
import { ArrowLeft, Plus } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Tab & View definitions
// ─────────────────────────────────────────────────────────────────────────────
type ViewMode = "landing" | "cockpit";
type CockpitTab = "cockpit" | "simulator" | "fairness";

const TABS: { id: CockpitTab; label: string }[] = [
  { id: "cockpit", label: "Underwriter Cockpit" },
  { id: "simulator", label: "Advisory Simulator" },
  { id: "fairness", label: "Fairness Observatory" },
];

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("landing");
  const [casesList, setCasesList] = useState<CaseData[]>(SAMPLE_CASES);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(SAMPLE_CASES[0].caseId);
  const [activeTab, setActiveTab] = useState<CockpitTab>("cockpit");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reviewedCases, setReviewedCases] = useState<
    Record<string, "APPROVED" | "DECLINED" | "REFERRED">
  >({});

  // Active case data
  const caseData: CaseData =
    casesList.find((c) => c.caseId === selectedCaseId) ?? casesList[0];

  // Cases with any human override applied
  const displayCases = casesList.map((c) => {
    const override = reviewedCases[c.caseId];
    if (!override) return c;
    return {
      ...c,
      decision: { ...c.decision, status: override },
    };
  });

  const handleEnterCockpit = (targetCaseId?: string) => {
    if (targetCaseId) {
      setSelectedCaseId(targetCaseId);
    }
    setViewMode("cockpit");
  };

  const handleAddNewCase = (newCase: CaseData) => {
    setCasesList((prev) => [newCase, ...prev]);
    setSelectedCaseId(newCase.caseId);
    setViewMode("cockpit");
  };

  const handleApprove = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "APPROVED" }));
  const handleDecline = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "DECLINED" }));
  const handleRefer = () =>
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "REFERRED" }));

  // Render Landing Page if in landing view mode
  if (viewMode === "landing") {
    return (
      <>
        <LandingPage
          onEnterCockpit={handleEnterCockpit}
          cases={displayCases}
        />
        <NewApplicationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmitNewCase={handleAddNewCase}
        />
      </>
    );
  }

  // Render Operational Underwriter Cockpit
  return (
    <div className="flex h-screen overflow-hidden bg-obsidian text-warm-bone">
      {/* ── Left Sidebar Queue ──────────────────────────────────────────────── */}
      <Sidebar
        cases={displayCases}
        selectedId={selectedCaseId}
        onSelect={(id) => {
          setSelectedCaseId(id);
          setActiveTab("cockpit");
        }}
        onOpenNewCaseModal={() => setIsModalOpen(true)}
        onGoHome={() => setViewMode("landing")}
      />

      {/* ── Main Cockpit Area ───────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="shrink-0 h-14 border-b border-border-subtle flex items-center justify-between px-6 bg-surface/40">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setViewMode("landing")}
              className="flex items-center gap-1.5 text-xs text-warm-bone/50 hover:text-warm-bone px-2 py-1 rounded-md hover:bg-surface-elevated transition-colors border border-border-subtle/60"
            >
              <ArrowLeft size={13} />
              <span>Overview</span>
            </button>

            <div className="h-4 w-px bg-border-subtle" />

            <div>
              <span className="text-sm font-semibold text-warm-bone">
                {caseData.applicant.name}
              </span>
              <span className="ml-2 text-xs font-mono text-warm-bone/35">
                {caseData.caseId}
              </span>
            </div>
          </div>

          {/* Tab Strip */}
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

          {/* Action & Status Badges */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1 text-xs font-medium text-amber-warm bg-amber-warm/10 border border-amber-warm/30 hover:bg-amber-warm/20 px-2.5 py-1 rounded-md transition-colors"
            >
              <Plus size={13} />
              <span className="hidden sm:inline">Ingest Case</span>
            </button>

            <StatusPill
              status={reviewedCases[selectedCaseId] ?? caseData.decision.status}
            />
          </div>
        </header>

        {/* Dynamic Tab Body */}
        <main className="flex-1 overflow-auto p-5">
          {activeTab === "cockpit" && (
            <CockpitTab
              caseData={caseData}
              onApprove={handleApprove}
              onDecline={handleDecline}
              onRefer={handleRefer}
            />
          )}
          {activeTab === "simulator" && <SimulatorTab caseData={caseData} />}
          {activeTab === "fairness" && <FairnessTab caseData={caseData} />}
        </main>
      </div>

      {/* Ingestion Modal */}
      <NewApplicationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmitNewCase={handleAddNewCase}
      />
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
      {/* ── Left column: Document Viewport + Pipeline Telemetry ───────────── */}
      <div className="flex flex-col gap-4 overflow-y-auto pr-1">
        <DocumentViewer
          documentId={caseData.document.documentId}
          documentType={caseData.document.documentType}
          fields={caseData.document.fields}
          tampered={caseData.document.tampered}
        />
        <WorkflowTelemetry nodes={caseData.workflow} />
      </div>

      {/* ── Centre column: Profile + Score Gauge + SHAP Waterfall + Fraud ─── */}
      <div className="flex flex-col gap-4 overflow-y-auto px-1">
        <ApplicantProfile caseData={caseData} />

        <div className="rounded-xl border border-border-subtle bg-surface p-5">
          <p className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium mb-3">
            Credit Score
          </p>
          <CreditGauge score={caseData.creditScore} label="Calibrated Score" />
        </div>

        <SHAPWaterfall entries={caseData.shapEntries} />
        <FraudAssessmentPanel
          flags={caseData.fraud.flags}
          overallRisk={caseData.fraud.overallRisk}
        />
      </div>

      {/* ── Right column: Underwriting Dossier & Actions ─────────────────── */}
      <div className="flex flex-col gap-4 overflow-y-auto pl-1">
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
          <CreditGauge score={caseData.creditScore} label="Current Score" />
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
    APPROVED: "border-emerald-clean/30 bg-emerald-clean/10 text-emerald-clean",
    DECLINED: "border-crimson-warn/30 bg-crimson-warn/10 text-crimson-warn",
    FRAUD_BLOCK: "border-crimson-warn/30 bg-crimson-warn/10 text-crimson-warn",
    REFERRED: "border-amber-warm/30 bg-amber-warm/10 text-amber-warm",
    PENDING: "border-border-subtle bg-surface-elevated text-warm-bone/40",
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
