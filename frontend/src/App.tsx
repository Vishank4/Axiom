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
import ExplainabilityGuide from "./components/ExplainabilityGuide";
import CinematicOverlay from "./components/CinematicOverlay";
import { Plus, Check, X, AlertTriangle, Keyboard, ChevronDown, Download, UploadCloud } from "lucide-react";
import { checkHealth, submitReview } from "./api/client";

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
  const [decodeMode, setDecodeMode] = useState<boolean>(false);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [showDemoMenu, setShowDemoMenu] = useState<boolean>(false);
  const [focusDoc, setFocusDoc] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [reviewedCases, setReviewedCases] = useState<
    Record<string, "APPROVED" | "DECLINED" | "REFERRED">
  >({});

  // Backend API connection state
  const [apiConnected, setApiConnected] = useState<boolean>(false);

  // Check backend health on mount
  const verifyBackend = useCallback(() => {
    checkHealth()
      .then(() => {
        setApiConnected(true);
      })
      .catch(() => {
        setApiConnected(false);
      });
  }, []);

  useEffect(() => {
    verifyBackend();
    const interval = setInterval(verifyBackend, 10000);
    return () => clearInterval(interval);
  }, [verifyBackend]);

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
    if (apiConnected) {
      submitReview(selectedCaseId, "APPROVE_BAND", "UNDERWRITER-01", "Manual Cockpit Approval").catch(
        () => {}
      );
    }
  }, [selectedCaseId, apiConnected]);

  const handleDecline = useCallback(() => {
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "DECLINED" }));
    if (apiConnected) {
      submitReview(
        selectedCaseId,
        "DECLINE_RECOMMENDATION",
        "UNDERWRITER-01",
        "Manual Cockpit Decline"
      ).catch(() => {});
    }
  }, [selectedCaseId, apiConnected]);

  const handleRefer = useCallback(() => {
    setReviewedCases((p) => ({ ...p, [selectedCaseId]: "REFERRED" }));
    if (apiConnected) {
      submitReview(
        selectedCaseId,
        "REFER_TO_HUMAN",
        "UNDERWRITER-01",
        "Manual Cockpit Referral"
      ).catch(() => {});
    }
  }, [selectedCaseId, apiConnected]);

  // Keyboard navigation shortcuts (J/K to cycle, A/R/D to decide)
  useEffect(() => {
    if (viewMode !== "cockpit" || isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const currentIndex = displayCases.findIndex((c) => c.caseId === selectedCaseId);

      if (key === "j") {
        const nextIndex = (currentIndex + 1) % displayCases.length;
        setSelectedCaseId(displayCases[nextIndex].caseId);
      } else if (key === "k") {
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
        <CinematicOverlay />
        <LandingPage
          onEnterCockpit={handleEnterCockpit}
          cases={displayCases}
        />
        <NewApplicationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmitNewCase={handleAddNewCase}
          onCaseSeeded={verifyBackend}
        />
      </>
    );
  }

  // Render Operational Cockpit in Dark Theme
  const currentStatus = reviewedCases[selectedCaseId] ?? caseData.decision.status;

  // Separate user-ingested cases from the 3 reference demo cases
  const demoIds = new Set(SAMPLE_CASES.map((c) => c.caseId));
  const liveCases = displayCases.filter((c) => !demoIds.has(c.caseId));
  const sidebarCases = liveCases.length > 0 ? liveCases : [caseData];
  const demoCases = displayCases.filter((c) => demoIds.has(c.caseId));

  const handleExportDossier = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      platform: "AXIOM. Credit Intelligence",
      case_id: caseData.caseId,
      applicant: caseData.applicant,
      loan_request: {
        amount: caseData.loanAmount,
        tenure_months: caseData.loanTenorMonths,
        currency: caseData.currency,
      },
      calibrated_score: caseData.creditScore,
      decision: {
        status: reviewedCases[selectedCaseId] ?? caseData.decision.status,
        recommendation: caseData.decision.recommendation,
        adverse_reasons: caseData.decision.adverseReasons,
      },
      proof_policy: caseData.proofPolicy ?? null,
      shap_attributions: caseData.shapEntries,
      fraud_assessment: caseData.fraud,
      extracted_entities: caseData.document.fields.map((f) => ({
        label: f.label,
        value: f.value,
        status: f.status,
      })),
      executive_summary: caseData.report.summary,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AXIOM_${caseData.caseId}_dossier.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="relative flex h-screen overflow-hidden bg-cockpit-bg text-cockpit-text selection:bg-vermilion selection:text-white font-sans"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          setIsDraggingOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDraggingOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const files = Array.from(e.dataTransfer?.files ?? []);
        if (files.length > 0) {
          setDroppedFiles(files);
          setIsModalOpen(true);
        }
      }}
    >
      {/* Global Drag-and-Drop Ingestion Overlay */}
      {isDraggingOver && (
        <div className="pointer-events-none fixed inset-0 z-[120] flex items-center justify-center bg-[#050505]/85 backdrop-blur-sm">
          <div className="relative border border-vermilion bg-[#0D0D10] px-12 py-10 text-center space-y-3">
            <span className="pointer-events-none absolute -top-px -left-px h-4 w-4 border-t-2 border-l-2 border-vermilion" />
            <span className="pointer-events-none absolute -top-px -right-px h-4 w-4 border-t-2 border-r-2 border-vermilion" />
            <span className="pointer-events-none absolute -bottom-px -left-px h-4 w-4 border-b-2 border-l-2 border-vermilion" />
            <span className="pointer-events-none absolute -bottom-px -right-px h-4 w-4 border-b-2 border-r-2 border-vermilion" />
            <UploadCloud size={36} className="mx-auto text-vermilion animate-bounce" />
            <p className="font-display text-2xl uppercase tracking-wider text-[#F0F0F0]">
              Drop Bank Statement or UPI Receipt
            </p>
            <p className="font-mono text-xs uppercase tracking-widest text-cockpit-mut">
              Release to launch AXIOM. Document Intelligence
            </p>
          </div>
        </div>
      )}
      {/* ── Collapsed Icon Rail / Drawer ─────────────────────────────────── */}
      <Sidebar
        cases={sidebarCases}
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
          <div className="flex items-center gap-4">
            <div>
              <span className="text-xs font-bold text-cockpit-text font-display uppercase tracking-wider">
                {caseData.applicant.name}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(caseData.caseId);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 1400);
                }}
                title="Click to copy Case ID"
                className="ml-2 text-[10px] font-mono text-cockpit-mut hover:text-vermilion transition-colors"
              >
                {copiedId ? "COPIED" : caseData.caseId}
              </button>
            </div>

            {/* Reference Demo Cases Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDemoMenu(!showDemoMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1 border border-cockpit-line bg-cockpit-bg text-[10px] font-mono uppercase tracking-wider text-cockpit-mut hover:text-cockpit-text hover:border-vermilion/50 transition-colors"
                title="Switch to a reference demo specimen"
              >
                <span>Demo Cases</span>
                <ChevronDown size={11} />
              </button>
              {showDemoMenu && (
                <div className="absolute left-0 mt-2 w-60 border border-cockpit-line bg-[#0D0D10] p-1.5 shadow-2xl z-50 font-mono text-[11px] space-y-1">
                  <div className="px-2 py-1 text-[9px] uppercase tracking-widest text-cockpit-mut border-b border-cockpit-line">
                    Reference Specimens
                  </div>
                  {demoCases.map((dc) => (
                    <button
                      key={dc.caseId}
                      onClick={() => {
                        setSelectedCaseId(dc.caseId);
                        setActiveTab("cockpit");
                        setShowDemoMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1.5 text-left transition-colors ${
                        dc.caseId === selectedCaseId
                          ? "bg-vermilion/15 text-cockpit-text border-l-2 border-vermilion"
                          : "text-cockpit-mut hover:bg-cockpit-card hover:text-cockpit-text"
                      }`}
                    >
                      <span className="truncate">{dc.applicant.name}</span>
                      <span className="text-[10px] text-vermilion font-bold">{dc.creditScore}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Navigation Tabs — Subtle Vermilion Highlight */}
          <nav className="flex items-center gap-1.5 bg-cockpit-bg border border-cockpit-line p-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 text-[11px] font-mono uppercase tracking-wider transition-all border ${
                  activeTab === tab.id
                    ? "bg-vermilion/15 border-vermilion/50 text-[#F0F0F0] font-semibold"
                    : "border-transparent text-cockpit-mut hover:text-cockpit-text hover:border-cockpit-line"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Action & Status Tag */}
          <div className="flex items-center gap-3">
            {/* Decode Plain-English Toggle */}
            <button
              onClick={() => setDecodeMode(!decodeMode)}
              title="Toggle plain-English ML & underwriting explanations"
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-mono uppercase tracking-wider transition-colors ${
                decodeMode
                  ? "border-vermilion bg-vermilion/15 text-cockpit-text"
                  : "border-cockpit-line bg-cockpit-bg text-cockpit-mut hover:text-cockpit-text"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${decodeMode ? "bg-vermilion animate-pulse" : "bg-cockpit-mut"}`} />
              <span>Decode {decodeMode ? "ON" : "OFF"}</span>
            </button>

            {/* Keyboard Shortcuts Popover */}
            <div className="relative">
              <button
                onClick={() => setShowShortcuts(!showShortcuts)}
                title="Keyboard shortcuts"
                className="flex items-center justify-center w-7 h-7 border border-cockpit-line bg-cockpit-bg text-cockpit-mut hover:text-cockpit-text transition-colors"
              >
                <Keyboard size={12} />
              </button>
              {showShortcuts && (
                <div className="absolute right-0 mt-2 w-52 border border-cockpit-line bg-[#0D0D10] p-3 shadow-2xl z-50 font-mono text-[10px] space-y-1.5">
                  <div className="text-cockpit-mut uppercase tracking-widest border-b border-cockpit-line pb-1">
                    Keyboard Shortcuts
                  </div>
                  <div className="flex justify-between"><span>Cycle Cases</span><span className="text-vermilion">J / K</span></div>
                  <div className="flex justify-between"><span>Approve</span><span className="text-status-approved">A</span></div>
                  <div className="flex justify-between"><span>Refer</span><span className="text-status-referred">R</span></div>
                  <div className="flex justify-between"><span>Decline</span><span className="text-status-declined">D</span></div>
                </div>
              )}
            </div>

            {/* Proof Volume Deficit Badge if applicable */}
            {caseData.proofPolicy && !caseData.proofPolicy.is_sufficient && (
              <div
                className="hidden xl:flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border border-amber-800/60 bg-amber-950/40 text-amber-300"
                title={`Proof volume deficit: Verified ₹${caseData.proofPolicy.verified_inflow_total.toLocaleString()} vs Required ₹${caseData.proofPolicy.min_total_inflow_required.toLocaleString()}`}
              >
                <AlertTriangle size={11} className="text-amber-400 shrink-0" />
                <span>Proof Volume Deficit ({Math.round(caseData.proofPolicy.coverage_ratio * 100)}%)</span>
              </div>
            )}

            <button
              onClick={handleExportDossier}
              title="Export Audit Dossier JSON"
              className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cockpit-mut hover:text-cockpit-text border border-cockpit-line bg-cockpit-bg px-2.5 py-1 hover:border-vermilion/50 transition-colors"
            >
              <Download size={11} />
              <span>Export</span>
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1 text-xs font-semibold text-white bg-vermilion hover:bg-vermilion/90 px-3 py-1 rounded-md transition-colors shadow-sm"
            >
              <Plus size={13} />
              <span>Ingest Case</span>
            </button>

            {/* Distinct Status Tag */}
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
              {/* ── Left Pane: Document Viewport + Execution Telemetry ─────── */}
              <div className={`${focusDoc ? "lg:col-span-7" : "lg:col-span-6"} flex flex-col gap-4 overflow-y-auto pr-1 dark-scroll transition-all`}>
                <DocumentViewer
                  documentId={caseData.document.documentId}
                  documentType={caseData.document.documentType}
                  fields={caseData.document.fields}
                  tampered={caseData.document.tampered}
                  imageUrl={caseData.document.imageUrl}
                  documents={caseData.documents}
                  isFocused={focusDoc}
                  onToggleFocus={() => setFocusDoc(!focusDoc)}
                />
                <WorkflowTelemetry nodes={caseData.workflow} />
              </div>

              {/* ── Right Pane: Compact Header + SHAP + Fraud + Dossier ─────── */}
              <div className={`${focusDoc ? "lg:col-span-5" : "lg:col-span-6"} flex flex-col gap-4 overflow-y-auto pl-1 dark-scroll transition-all`}>
                {/* Compact Header Strip: Applicant Profile + Compact Credit Gauge */}
                <div className="relative border border-cockpit-line bg-cockpit-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t border-l border-vermilion" />
                  <span className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t border-r border-vermilion" />
                  <span className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b border-l border-vermilion" />
                  <span className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b border-r border-vermilion" />
                  <div className="flex-1 min-w-0">
                    <ApplicantProfile caseData={caseData} />
                  </div>
                  <div className="sm:border-l sm:border-cockpit-line sm:pl-4 shrink-0">
                    <CreditGauge
                      score={caseData.creditScore}
                      compact
                    />
                  </div>
                </div>

                {/* Plain-English "Why We Calculate This" Justification Guide (collapsed unless Decode ON) */}
                <ExplainabilityGuide caseData={caseData} decodeMode={decodeMode} />

                {/* SHAP Feature Attribution Waterfall */}
                <SHAPWaterfall entries={caseData.shapEntries} decodeMode={decodeMode} />

                {/* Forensic Security Gate & Anomaly Indicators */}
                <FraudAssessmentPanel flags={caseData.fraud.flags} overallRisk={caseData.fraud.overallRisk} />

                {/* Verified Claims & Evidence Accordion */}
                <ReportPanel caseData={caseData} />
              </div>
            </div>
          )}

          {activeTab === "simulator" && (
            <div className="h-full overflow-y-auto max-w-5xl mx-auto py-2">
              <WhatIfSimulator caseData={caseData} />
            </div>
          )}

          {activeTab === "fairness" && (
            <div className="h-full overflow-y-auto max-w-5xl mx-auto py-2">
              <FairnessCard metrics={caseData.fairness} />
            </div>
          )}
        </main>

        {/* ── Sticky Bottom Decision Dock ─────────────────────────────────── */}
        <footer className="fixed bottom-0 right-0 left-0 lg:left-[64px] h-12 border-t border-cockpit-line bg-[#050505]/95 backdrop-blur-md px-6 flex items-center justify-between z-30">
          <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-cockpit-mut">
            <span className="text-vermilion font-bold">AXIOM.</span>
            <span className="hidden sm:inline">// UNDERWRITING DECISION DOCK</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefer}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentStatus === "REFERRED"
                  ? "bg-status-referred text-cockpit-bg shadow-sm"
                  : "bg-cockpit-bg hover:bg-cockpit-line text-status-referred border border-status-referred/40"
              }`}
            >
              <AlertTriangle size={13} />
              <span>Refer Case [R]</span>
            </button>

            <button
              onClick={handleDecline}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentStatus === "DECLINED"
                  ? "bg-status-declined text-white shadow-sm"
                  : "bg-cockpit-bg hover:bg-cockpit-line text-status-declined border border-status-declined/40"
              }`}
            >
              <X size={13} />
              <span>Decline [D]</span>
            </button>

            <button
              onClick={handleApprove}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentStatus === "APPROVED"
                  ? "bg-status-approved text-cockpit-bg shadow-sm"
                  : "bg-status-approved/20 hover:bg-status-approved/30 text-status-approved border border-status-approved/50"
              }`}
            >
              <Check size={13} />
              <span>Approve [A]</span>
            </button>
          </div>
        </footer>
      </div>

      {/* New Application / Ingestion Modal */}
      <NewApplicationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmitNewCase={handleAddNewCase}
        onCaseSeeded={verifyBackend}
        initialFiles={droppedFiles}
        onClearInitialFiles={() => setDroppedFiles([])}
      />
    </div>
  );
}
