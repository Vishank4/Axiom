import { useState, useEffect, useCallback } from "react";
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
import { ArrowLeft, Plus, Check, X, AlertTriangle, Keyboard } from "lucide-react";

type ViewMode = "landing" | "cockpit";
type CockpitTab = "cockpit" | "simulator" | "fairness";

const TABS: { id: CockpitTab; label: string }[] = [
  { id: "cockpit", label: "Underwriter Dossier" },
  { id: "simulator", label: "Advisory Simulator" },
  { id: "fairness", label: "Fairness Observatory" },
];

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("landing");
  const [casesList, setCasesList] = useState<CaseData[]>(SAMPLE_CASES);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(SAMPLE_CASES[0].caseId);
  const [activeTab, setActiveTab] = useState<CockpitTab>("cockpit");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [reviewedCases, setReviewedCases] = useState<
    Record<string, "APPROVED" | "DECLINED" | "REFERRED">
  >({});

  // Active case data
  const caseData: CaseData =
    casesList.find((c) => c.caseId === selectedCaseId) ?? casesList[0];

  // Cases list with any active human override applied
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

  const handleApprove = useCallback(() => {
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "APPROVED" }));
  }, [selectedCaseId]);

  const handleDecline = useCallback(() => {
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "DECLINED" }));
  }, [selectedCaseId]);

  const handleRefer = useCallback(() => {
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "REFERRED" }));
  }, [selectedCaseId]);

  // Keyboard navigation shortcuts (J/K to cycle, A/R/D to decide)
  useEffect(() => {
    if (viewMode !== "cockpit" || isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture when typing in an input
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const currentIndex = displayCases.findIndex((c) => c.caseId === selectedCaseId);

      if (key === "j") {
        // Next case
        const nextIndex = (currentIndex + 1) % displayCases.length;
        setSelectedCaseId(displayCases[nextIndex].caseId);
      } else if (key === "k") {
        // Previous case
        const prevIndex = (currentIndex - 1 + displayCases.length) % displayCases.length;
        setSelectedCaseId(displayCases[prevIndex].caseId);
      } else if (key === "a") {
        handleApprove();
      } else if (key === "r") {
        handleRefer();
      } else if (key === "d") {
        handleDecline();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewMode, isModalOpen, displayCases, selectedCaseId, handleApprove, handleDecline, handleRefer]);

  // Render Landing Page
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

  // Render Operational Cockpit in Dark Theme
  const currentStatus = reviewedCases[selectedCaseId] ?? caseData.decision.status;

  return (
    <div className="flex h-screen overflow-hidden bg-cockpit-bg text-cockpit-text selection:bg-vermilion selection:text-white font-sans">
      {/* ── Collapsed Icon Rail / Drawer ─────────────────────────────────── */}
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

      {/* ── Main Cockpit Workspace ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-cockpit-bg">
        {/* Top Header Bar */}
        <header className="shrink-0 h-14 border-b border-cockpit-line flex items-center justify-between px-6 bg-cockpit-card/70 backdrop-blur-md z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setViewMode("landing")}
              className="flex items-center gap-1.5 text-xs text-cockpit-mut hover:text-cockpit-text px-2 py-1 rounded-md hover:bg-cockpit-bg transition-colors border border-cockpit-line"
              title="Return to Landing Page"
            >
              <ArrowLeft size={13} />
              <span>Landing Page</span>
            </button>

            <div className="h-4 w-px bg-cockpit-line" />

            <div>
              <span className="text-xs font-bold text-cockpit-text font-display">
                {caseData.applicant.name}
              </span>
              <span className="ml-2 text-[10px] font-mono text-cockpit-mut">
                {caseData.caseId}
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 rounded-lg bg-cockpit-bg border border-cockpit-line p-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-cockpit-card text-cockpit-text font-semibold shadow-sm"
                    : "text-cockpit-mut hover:text-cockpit-text"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Action & Status Tag */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1 text-xs font-semibold text-white bg-vermilion hover:bg-vermilion/90 px-3 py-1 rounded-md transition-colors shadow-sm"
            >
              <Plus size={13} />
              <span>Ingest Case</span>
            </button>

            {/* Distinct Status Tag (Not styled as a button) */}
            <span
              className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider border ${
                currentStatus === "APPROVED"
                  ? "border-status-approved/30 text-status-approved bg-status-approved/10"
                  : currentStatus === "REFERRED"
                  ? "border-status-referred/30 text-status-referred bg-status-referred/10"
                  : "border-status-declined/30 text-status-declined bg-status-declined/10"
              }`}
            >
              {currentStatus.replace(/_/g, " ")}
            </span>
          </div>
        </header>

        {/* Dynamic Main Cockpit Body */}
        <main className="flex-1 overflow-auto p-4 pb-16 dark-scroll">
          {activeTab === "cockpit" && (
            /* 2-Pane Clean Architecture */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full min-h-0">
              {/* ── Left Pane: Document Viewport + Execution Telemetry ─────── */}
              <div className="flex flex-col gap-4 overflow-y-auto pr-1 dark-scroll">
                <DocumentViewer
                  documentId={caseData.document.documentId}
                  documentType={caseData.document.documentType}
                  fields={caseData.document.fields}
                  tampered={caseData.document.tampered}
                />
                <WorkflowTelemetry nodes={caseData.workflow} />
              </div>

              {/* ── Right Pane: Compact Header + SHAP + Fraud + Dossier ─────── */}
              <div className="flex flex-col gap-4 overflow-y-auto pl-1 dark-scroll">
                {/* Compact Header Strip: Applicant Profile + Compact Credit Gauge */}
                <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div className="flex-1 min-w-0">
                    <ApplicantProfile caseData={caseData} />
                  </div>
                  <div className="sm:border-l sm:border-cockpit-line sm:pl-4 shrink-0">
                    <CreditGauge
                      score={caseData.creditScore}
                      conformalLow={caseData.creditScore >= 750 ? caseData.creditScore - 25 : caseData.creditScore - 40}
                      conformalHigh={caseData.creditScore >= 750 ? caseData.creditScore + 20 : caseData.creditScore + 35}
                      compact
                    />
                  </div>
                </div>

                <SHAPWaterfall entries={caseData.shapEntries} />
                <FraudAssessmentPanel
                  flags={caseData.fraud.flags}
                  overallRisk={caseData.fraud.overallRisk}
                />
                <ReportPanel caseData={caseData} />
              </div>
            </div>
          )}

          {activeTab === "simulator" && (
            <div className="max-w-2xl mx-auto py-2">
              <WhatIfSimulator caseData={caseData} />
            </div>
          )}

          {activeTab === "fairness" && (
            <div className="max-w-3xl mx-auto py-2">
              <FairnessCard metrics={caseData.fairness} />
            </div>
          )}
        </main>

        {/* ── Sticky Bottom Decision Bar (Redesign Guide Mandate) ───────────── */}
        {activeTab === "cockpit" && (
          <footer className="fixed bottom-0 left-0 right-0 h-14 border-t border-cockpit-line bg-cockpit-card/95 backdrop-blur-md z-40 px-6 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2 text-xs font-mono text-cockpit-mut">
              <Keyboard size={13} className="text-vermilion" />
              <span className="hidden sm:inline">Shortcuts:</span>
              <span className="bg-cockpit-bg border border-cockpit-line px-1.5 py-0.5 rounded text-[10px]">J / K</span>
              <span className="hidden sm:inline">Cycle Cases &middot;</span>
              <span className="bg-cockpit-bg border border-cockpit-line px-1.5 py-0.5 rounded text-[10px]">A</span>
              <span className="hidden sm:inline">Approve &middot;</span>
              <span className="bg-cockpit-bg border border-cockpit-line px-1.5 py-0.5 rounded text-[10px]">R</span>
              <span className="hidden sm:inline">Refer &middot;</span>
              <span className="bg-cockpit-bg border border-cockpit-line px-1.5 py-0.5 rounded text-[10px]">D</span>
              <span className="hidden sm:inline">Decline</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={handleRefer}
                className="flex items-center gap-1.5 rounded-lg border border-status-referred/40 bg-status-referred/10 px-3.5 py-1.5 text-xs font-semibold text-status-referred hover:bg-status-referred/20 transition-colors"
                title="Shortcut: Press R"
              >
                <AlertTriangle size={13} />
                <span>Refer to Human [R]</span>
              </button>

              <button
                onClick={handleDecline}
                className="flex items-center gap-1.5 rounded-lg border border-status-declined/40 bg-status-declined/10 px-3.5 py-1.5 text-xs font-semibold text-status-declined hover:bg-status-declined/20 transition-colors"
                title="Shortcut: Press D"
              >
                <X size={13} />
                <span>Decline [D]</span>
              </button>

              <button
                onClick={handleApprove}
                className="flex items-center gap-1.5 rounded-lg bg-status-approved px-4 py-1.5 text-xs font-semibold text-white hover:bg-status-approved/90 transition-colors shadow-sm"
                title="Shortcut: Press A"
              >
                <Check size={13} />
                <span>Approve Application [A]</span>
              </button>
            </div>
          </footer>
        )}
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
