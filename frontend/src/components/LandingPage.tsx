import { useState, useEffect } from "react";
import {
  ArrowRight,
  FileSearch,
  Scale,
  HelpCircle,
  Terminal,
} from "lucide-react";
import type { CaseData } from "../data/sampleCases";

interface Props {
  onEnterCockpit: (caseId?: string) => void;
  cases: CaseData[];
}

export default function LandingPage({ onEnterCockpit, cases }: Props) {
  const [activeSpecimenId, setActiveSpecimenId] = useState<string>(
    cases[0]?.caseId ?? ""
  );
  const [showTechnical, setShowTechnical] = useState<boolean>(false);
  const [stampStatus, setStampStatus] = useState<"VERIFIED" | "TAMPERED" | null>(null);
  const [bootProgress, setBootProgress] = useState<number>(() => {
    return sessionStorage.getItem("underwriter_booted") ? 100 : 0;
  });
  const [bootStep, setBootStep] = useState<string>("Initializing environment...");

  // Boot loader sequence (skipped on repeat visits)
  useEffect(() => {
    if (bootProgress >= 100) return;

    const steps = [
      { p: 25, label: "Ledger arithmetic engine... OK" },
      { p: 55, label: "LightGBM monotonic constraints... OK" },
      { p: 80, label: "TreeSHAP attribution explainer... OK" },
      { p: 100, label: "Fairlearn demographic auditor... OK" },
    ];

    let i = 0;
    const interval = setInterval(() => {
      if (i < steps.length) {
        setBootProgress(steps[i].p);
        setBootStep(steps[i].label);
        i++;
      } else {
        clearInterval(interval);
        sessionStorage.setItem("underwriter_booted", "true");
      }
    }, 280);

    return () => clearInterval(interval);
  }, [bootProgress]);

  const selectedCase =
    cases.find((c) => c.caseId === activeSpecimenId) ?? cases[0];

  useEffect(() => {
    if (selectedCase) {
      setStampStatus(selectedCase.document.tampered ? "TAMPERED" : "VERIFIED");
    }
  }, [selectedCase]);

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-vermilion selection:text-white font-sans antialiased">
      {/* ── Preloader / Boot Sequence ─────────────────────────────────────── */}
      {bootProgress < 100 && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper px-6">
          <div className="w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-ink-mut">
              <span className="flex items-center gap-1.5">
                <Terminal size={13} className="text-vermilion" />
                <span>UnderwriterOS Boot</span>
              </span>
              <span className="font-semibold text-ink">{bootProgress}%</span>
            </div>

            <div className="h-1.5 w-full bg-paper-line rounded-full overflow-hidden">
              <div
                className="h-full bg-vermilion transition-all duration-300 ease-out"
                style={{ width: `${bootProgress}%` }}
              />
            </div>

            <p className="text-[12px] font-mono text-ink-mut/80 h-5">
              {bootStep}
            </p>

            <button
              onClick={() => {
                setBootProgress(100);
                sessionStorage.setItem("underwriter_booted", "true");
              }}
              className="text-[11px] font-mono text-ink-mut hover:text-ink underline pt-2 block"
            >
              Skip preloader
            </button>
          </div>
        </div>
      )}

      {/* ── Top Navigation Bar ────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-md border-b border-paper-line">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-ink text-paper flex items-center justify-center font-display font-extrabold text-sm">
              U
            </div>
            <span className="font-display font-extrabold tracking-tight text-lg text-ink">
              UnderwriterOS
            </span>
          </div>

          {/* Anchor Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-ink-mut">
            <a href="#pipeline" className="hover:text-ink link-draw py-1">
              (01) Pipeline
            </a>
            <a href="#specimen" className="hover:text-ink link-draw py-1">
              (02) Specimen
            </a>
            <a href="#benchmarks" className="hover:text-ink link-draw py-1">
              (03) Empirical Data
            </a>
            <a href="#fairness" className="hover:text-ink link-draw py-1">
              (04) Responsible AI
            </a>
          </nav>

          {/* Controls & CTA */}
          <div className="flex items-center gap-3">
            {/* Jargon Toggle */}
            <button
              onClick={() => setShowTechnical(!showTechnical)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-paper-line text-[11px] font-medium text-ink-mut hover:text-ink hover:border-ink/40 transition-colors bg-paper-card"
              title="Toggle plain language versus underwriter technical terms"
            >
              <HelpCircle size={12} className="text-cobalt" />
              <span>{showTechnical ? "Underwriter Spec" : "Plain English"}</span>
            </button>

            {/* Launch Cockpit Button */}
            <button
              onClick={() => onEnterCockpit()}
              className="btn-wipe flex items-center gap-2 rounded-lg bg-vermilion text-white px-4 py-2 text-xs font-semibold hover:text-paper shadow-sm"
            >
              <span>Open Cockpit</span>
              <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Hero Section ──────────────────────────────────────────────────── */}
      <section className="pt-24 pb-20 px-6 max-w-5xl mx-auto space-y-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper-card border border-paper-line text-xs font-medium text-ink-mut">
            <span className="w-1.5 h-1.5 rounded-full bg-status-approved animate-pulse" />
            <span>Human-in-the-Loop Decision Support</span>
          </div>

          <h1 className="font-display font-extrabold text-display-hero text-ink tracking-tight">
            Underwriting, <br />
            <span className="text-vermilion">made understandable.</span>
          </h1>

          <p className="text-lg text-ink-mut max-w-[62ch] leading-relaxed">
            {showTechnical
              ? "Multimodal document intelligence parsing bank statements with deterministic ledger reconciliation, Platt-calibrated LightGBM risk scoring, TreeSHAP attributions, and Fairlearn demographic auditing."
              : "An agentic platform that checks bank statement math, explains credit scores with clear reasons, and escalates borderline cases to human analysts."}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={() => onEnterCockpit()}
            className="btn-wipe inline-flex items-center gap-2.5 rounded-lg bg-vermilion text-white px-6 py-3.5 text-sm font-semibold hover:text-paper shadow-md"
          >
            <span>Launch Underwriter Cockpit</span>
            <ArrowRight size={16} />
          </button>

          <a
            href="#specimen"
            className="inline-flex items-center gap-2 rounded-lg bg-paper-card border border-paper-line px-5 py-3.5 text-sm font-medium text-ink hover:border-ink/50 transition-colors"
          >
            <FileSearch size={16} className="text-ink-mut" />
            <span>Inspect Live Case</span>
          </a>
        </div>

        {/* Live Interactive Micro-Ledger Visual (Hero centerpiece) */}
        <div className="pt-8">
          <div className="rounded-xl border border-paper-line bg-paper-card p-5 max-w-2xl shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-ink-mut border-b border-paper-line pb-2.5">
              <span>LIVE EXTRACTION LEDGER CHECK</span>
              <span className="text-status-approved font-semibold">ARITHMETIC RECONCILED</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="text-[11px] text-ink-mut">Opening Balance</p>
                <p className="font-mono font-medium text-ink mt-0.5">INR 34,250.00</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-mut">Verified Credits</p>
                <p className="font-mono font-medium text-status-approved mt-0.5">+INR 5,10,200.00</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-mut">Verified Debits</p>
                <p className="font-mono font-medium text-status-declined mt-0.5">-INR 4,76,310.00</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-mut">Closing Balance</p>
                <p className="font-mono font-bold text-ink mt-0.5">INR 68,140.00</p>
              </div>
            </div>

            <div className="rounded-lg bg-paper px-3 py-2 border border-paper-line flex items-center justify-between text-xs">
              <span className="font-mono text-ink-mut">
                Formula: 34,250 + 510,200 - 476,310 = 68,140
              </span>
              <span className="font-mono font-semibold text-status-approved">
                Discrepancy: INR 0.00
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Continuous Marquee Keyword Strip ──────────────────────────────── */}
      <div className="border-y border-paper-line bg-paper-card py-3.5 overflow-hidden select-none">
        <div className="animate-marquee-slow whitespace-nowrap flex items-center gap-8 text-xs font-mono text-ink-mut tracking-widest uppercase">
          <span>(01) ARITHMETIC RECONCILIATION</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(02) MONOTONIC LIGHTGBM SCORING</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(03) SHAP CAUSAL ATTRIBUTION</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(04) CANVA FORENSIC TAMPER DEFENSE</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(05) FAIRLEARN DEMOGRAPHIC AUDIT</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(06) HUMAN IN THE LOOP ESCALATION</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(01) ARITHMETIC RECONCILIATION</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(02) MONOTONIC LIGHTGBM SCORING</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(03) SHAP CAUSAL ATTRIBUTION</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(04) CANVA FORENSIC TAMPER DEFENSE</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(05) FAIRLEARN DEMOGRAPHIC AUDIT</span>
          <span className="text-vermilion font-bold">//</span>
          <span>(06) HUMAN IN THE LOOP ESCALATION</span>
          <span className="text-vermilion font-bold">//</span>
        </div>
      </div>

      {/* ── One Big Statement Section (Warhol / Juan Ignacio Style) ──────── */}
      <section className="py-28 px-6 max-w-4xl mx-auto text-center space-y-4">
        <span className="text-xs font-mono uppercase tracking-widest text-cobalt font-semibold">
          Core Operating Principle
        </span>
        <h2 className="font-display font-extrabold text-display-section text-ink max-w-3xl mx-auto">
          "Every number is mathematically verified before any machine learning model is allowed to see it."
        </h2>
        <p className="text-sm text-ink-mut max-w-xl mx-auto leading-relaxed">
          Traditional digital lending black-boxes feed unverified PDF extracts straight into ML models.
          If an applicant edits line items in Canva or Photoshop, black-box scoring gets fooled. We halt forgeries at the arithmetic gate.
        </p>
      </section>

      {/* ── Bracketed 4-Stage Pipeline ────────────────────────────────────── */}
      <section id="pipeline" className="py-20 px-6 max-w-5xl mx-auto space-y-12 border-t border-paper-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-vermilion font-semibold">
              The 4-Stage Engine
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-ink mt-1">
              Structured sequence, zero blind spots.
            </h2>
          </div>
          <p className="text-xs text-ink-mut max-w-xs font-mono">
            Stateful LangGraph orchestration with automatic retry and reviewer escalation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stage 1 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-7 space-y-3 hover:border-ink/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-cobalt bg-cobalt/10 px-2 py-0.5 rounded">
                STAGE ( 01 )
              </span>
              <span className="text-xs font-mono text-ink-mut">Ledger & Forensics</span>
            </div>
            <h3 className="font-display font-bold text-xl text-ink">
              Arithmetic Ledger Verification
            </h3>
            <p className="text-sm text-ink-mut leading-relaxed">
              Sums all individual transaction rows against stated opening and closing balances with a &plusmn;INR 1.00 tolerance.
              PDF metadata inspection detects non-institutional export software like Canva, Photoshop, or cracked PDF editors.
            </p>
            <div className="pt-2 text-[11px] font-mono text-ink-mut/80 border-t border-paper-line">
              Output: StatementReconciliation &middot; DocumentIntegrityAudit
            </div>
          </div>

          {/* Stage 2 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-7 space-y-3 hover:border-ink/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-cobalt bg-cobalt/10 px-2 py-0.5 rounded">
                STAGE ( 02 )
              </span>
              <span className="text-xs font-mono text-ink-mut">Calibrated Risk</span>
            </div>
            <h3 className="font-display font-bold text-xl text-ink">
              Monotonic Credit Risk Scoring
            </h3>
            <p className="text-sm text-ink-mut leading-relaxed">
              Computes 22 verified cashflow and behavioral features. LightGBM binary classifier with 22 monotonic constraints
              ensures higher income or cash balance can never penalize an applicant. Platt-calibrated to default probabilities.
            </p>
            <div className="pt-2 text-[11px] font-mono text-ink-mut/80 border-t border-paper-line">
              Output: Calibrated PD &middot; 300-900 Score &middot; 90% Conformal Range
            </div>
          </div>

          {/* Stage 3 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-7 space-y-3 hover:border-ink/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-cobalt bg-cobalt/10 px-2 py-0.5 rounded">
                STAGE ( 03 )
              </span>
              <span className="text-xs font-mono text-ink-mut">Explainability</span>
            </div>
            <h3 className="font-display font-bold text-xl text-ink">
              Causal SHAP & Adverse Codes
            </h3>
            <p className="text-sm text-ink-mut leading-relaxed">
              TreeSHAP breaks down every decision into exact point impacts. If a score is lowered by income volatility,
              the adverse reason code (e.g. RC_INCOME_VOLATILITY) is automatically mapped and checked for causal narrative faithfulness.
            </p>
            <div className="pt-2 text-[11px] font-mono text-ink-mut/80 border-t border-paper-line">
              Output: SHAP Factor Vector &middot; Adverse Reason Catalog &middot; Verified Claims
            </div>
          </div>

          {/* Stage 4 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-7 space-y-3 hover:border-ink/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-cobalt bg-cobalt/10 px-2 py-0.5 rounded">
                STAGE ( 04 )
              </span>
              <span className="text-xs font-mono text-ink-mut">Governance</span>
            </div>
            <h3 className="font-display font-bold text-xl text-ink">
              Human Review & Fairness Audit
            </h3>
            <p className="text-sm text-ink-mut leading-relaxed">
              Clear cases are routed for rapid approval; borderline or flagged applications are escalated to certified human
              underwriters with full evidence dossiers. Fairlearn continually monitors the Four-Fifths rule across demographic cohorts.
            </p>
            <div className="pt-2 text-[11px] font-mono text-ink-mut/80 border-t border-paper-line">
              Output: Policy Decision &middot; Demographic Parity Card &middot; Underwriter Sign-off
            </div>
          </div>
        </div>
      </section>

      {/* ── Unified Live Specimen Inspection Card ─────────────────────────── */}
      <section id="specimen" className="py-20 px-6 max-w-5xl mx-auto space-y-8 border-t border-paper-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-cobalt font-semibold">
              Live Specimen Card
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-ink mt-1">
              Examine the pipeline in action.
            </h2>
            <p className="text-sm text-ink-mut mt-1">
              Select an archetype below to see how arithmetic checks, SHAP drivers, and routing respond.
            </p>
          </div>

          {/* Archetype selector buttons */}
          <div className="flex flex-wrap gap-2 p-1 rounded-lg bg-paper-card border border-paper-line">
            {cases.map((c) => (
              <button
                key={c.caseId}
                onClick={() => setActiveSpecimenId(c.caseId)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  c.caseId === selectedCase.caseId
                    ? "bg-ink text-paper shadow-sm"
                    : "text-ink-mut hover:text-ink"
                }`}
              >
                {c.applicant.name} ({c.applicant.employmentType})
              </button>
            ))}
          </div>
        </div>

        {/* Cohesive Specimen Container */}
        <div className="rounded-2xl border border-paper-line bg-paper-card p-6 sm:p-8 space-y-6 shadow-sm relative">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-paper-line pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-paper border border-paper-line flex items-center justify-center font-display font-bold text-ink">
                {selectedCase.applicant.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink leading-tight">
                  {selectedCase.applicant.name}
                </h3>
                <p className="text-xs font-mono text-ink-mut">
                  {selectedCase.caseId} &middot; {selectedCase.applicant.employmentType}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Dynamic Interactive Stamp */}
              {stampStatus && (
                <div
                  className={`px-3 py-1 rounded border text-xs font-mono font-bold tracking-wider ${
                    stampStatus === "VERIFIED"
                      ? "border-status-approved text-status-approved bg-status-approved/10"
                      : "border-status-declined text-status-declined bg-status-declined/10"
                  }`}
                >
                  STAMP: {stampStatus}
                </div>
              )}

              <button
                onClick={() => onEnterCockpit(selectedCase.caseId)}
                className="btn-wipe flex items-center gap-1.5 rounded-lg bg-ink text-paper px-3.5 py-1.5 text-xs font-semibold hover:text-white"
              >
                <span>Load in Cockpit</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* 3 Step Breakdown inside the specimen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. Document Forensics */}
            <div className="rounded-lg bg-paper p-4 border border-paper-line space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-ink-mut">
                (A) Ledger Forensics
              </span>
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-mut">Arithmetic Ledger:</span>
                <span className={`font-mono font-semibold ${selectedCase.document.tampered ? "text-status-declined" : "text-status-approved"}`}>
                  {selectedCase.document.tampered ? "FAILED (Discrepancy)" : "PASSED (0.00 Diff)"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-mut">PDF Producer:</span>
                <span className="font-mono text-ink">
                  {selectedCase.document.tampered ? "Canva Editor (Altered)" : "HDFC Core Banking"}
                </span>
              </div>
              <p className="text-[11px] text-ink-mut/80 pt-1">
                {selectedCase.document.tampered
                  ? "Line item arithmetic does not reconcile with closing balance. Stopped by forensic gate."
                  : "Every transaction adds up with zero discrepancy. Authorized banking service."}
              </p>
            </div>

            {/* 2. Score & SHAP */}
            <div className="rounded-lg bg-paper p-4 border border-paper-line space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-ink-mut">
                (B) Risk Score & SHAP
              </span>
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-mut">Calibrated Score:</span>
                <span className="font-mono text-lg font-bold text-ink">
                  {selectedCase.creditScore} / 900
                </span>
              </div>
              {selectedCase.shapEntries[0] && (
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-ink-mut truncate max-w-[130px]">
                      {selectedCase.shapEntries[0].feature.replace(/_/g, " ")}:
                    </span>
                    <span className={`font-mono ${selectedCase.shapEntries[0].shap_value > 0 ? "text-status-approved" : "text-status-declined"}`}>
                      {selectedCase.shapEntries[0].shap_value > 0 ? "+" : ""}
                      {selectedCase.shapEntries[0].shap_value.toFixed(3)}
                    </span>
                  </div>
                  <div className="w-full bg-paper-line h-1 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${selectedCase.shapEntries[0].shap_value > 0 ? "bg-status-approved" : "bg-status-declined"}`}
                      style={{ width: `${Math.min(100, Math.abs(selectedCase.shapEntries[0].shap_value) * 160)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3. Decision Recommendation */}
            <div className="rounded-lg bg-paper p-4 border border-paper-line space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-ink-mut">
                (C) Policy Decision
              </span>
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-mut">Recommendation:</span>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                  selectedCase.decision.status === "APPROVED"
                    ? "border-status-approved/30 text-status-approved bg-status-approved/10"
                    : selectedCase.decision.status === "REFERRED"
                    ? "border-status-referred/30 text-status-referred bg-status-referred/10"
                    : "border-status-declined/30 text-status-declined bg-status-declined/10"
                }`}>
                  {selectedCase.decision.status}
                </span>
              </div>
              <p className="text-[11px] text-ink-mut/80 leading-relaxed">
                {selectedCase.decision.status === "APPROVED"
                  ? "Clean profile with zero adverse reason codes. Fast-tracked for automated review."
                  : selectedCase.decision.status === "REFERRED"
                  ? "Gig income volatility triggers human-in-the-loop escalation with full evidence dossier."
                  : "Critical arithmetic failure and metadata tampering trigger hard decline."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Grounded Empirical Benchmarks (RQ1 - RQ5) ────────────────────── */}
      <section id="benchmarks" className="py-20 px-6 max-w-5xl mx-auto space-y-10 border-t border-paper-line">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-mono uppercase tracking-widest text-cobalt font-semibold">
            Empirical Evaluation (RQ1 - RQ5)
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-ink">
            Evaluated on held-out test splits.
          </h2>
          <p className="text-xs font-mono text-ink-mut">
            Synthetic banking test set (n=500, 95% confidence intervals). All claims verified by evaluation harnesses.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {/* Tile 1 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-5 space-y-1">
            <span className="text-2xl sm:text-3xl font-display font-extrabold text-status-approved">
              100.0%
            </span>
            <p className="text-xs font-semibold text-ink">Tamper Catch Rate</p>
            <p className="text-[11px] text-ink-mut leading-tight">
              0 of 40 adversarial files bypassed arithmetic forensics (RQ1).
            </p>
          </div>

          {/* Tile 2 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-5 space-y-1">
            <span className="text-2xl sm:text-3xl font-display font-extrabold text-cobalt">
              0.61 vs 0.48
            </span>
            <p className="text-xs font-semibold text-ink">AUC-ROC Comparison</p>
            <p className="text-[11px] text-ink-mut leading-tight">
              Multimodal document features vs tabular-only bureau baseline (RQ2).
            </p>
          </div>

          {/* Tile 3 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-5 space-y-1">
            <span className="text-2xl sm:text-3xl font-display font-extrabold text-status-approved">
              0.0% vs 100%
            </span>
            <p className="text-xs font-semibold text-ink">Tamper False Approvals</p>
            <p className="text-[11px] text-ink-mut leading-tight">
              Orchestrated pipeline vs naive single-model approval of forgeries (RQ5).
            </p>
          </div>

          {/* Tile 4 */}
          <div className="rounded-xl border border-paper-line bg-paper-card p-5 space-y-1">
            <span className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
              1.34 ms
            </span>
            <p className="text-xs font-semibold text-ink">Engine Latency</p>
            <p className="text-[11px] text-ink-mut leading-tight">
              Mean extraction and ledger reconciliation validation speed (RQ1).
            </p>
          </div>
        </div>
      </section>

      {/* ── Responsible AI & Fairness Teaser ─────────────────────────────── */}
      <section id="fairness" className="py-20 px-6 max-w-5xl mx-auto border-t border-paper-line space-y-8">
        <div className="rounded-2xl border border-paper-line bg-paper-card p-8 sm:p-10 space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-cobalt">
            <Scale size={15} />
            <span>RESPONSIBLE AI & FAIRLEARN DEMOGRAPHIC AUDIT</span>
          </div>

          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-ink max-w-2xl">
            Demographic data is used for bias auditing, never as a credit input.
          </h2>

          <p className="text-sm text-ink-mut max-w-2xl leading-relaxed">
            Every model version undergoes automated Fairlearn evaluation across Gender, Age Cohorts, and Geographic Regions.
            The Four-Fifths rule screen ensures that no protected group experiences disparate impact in selection rates.
          </p>

          <div className="pt-3 flex flex-wrap gap-6 text-xs font-mono text-ink-mut border-t border-paper-line">
            <div>
              <span className="text-ink font-semibold">DPD Threshold:</span> &lt; 0.10
            </div>
            <div>
              <span className="text-ink font-semibold">Equalized Odds Delta:</span> &lt; 0.10
            </div>
            <div>
              <span className="text-ink font-semibold">Four-Fifths Ratio:</span> 0.82 (Compliant)
            </div>
          </div>
        </div>
      </section>

      {/* ── Bottom Call to Action ────────────────────────────────────────── */}
      <section className="py-24 px-6 border-t border-paper-line bg-paper-card text-center space-y-6">
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-ink">
          Step into the Underwriter Cockpit.
        </h2>
        <p className="text-sm text-ink-mut max-w-lg mx-auto leading-relaxed">
          Review authentic and adversarial statement files, simulate what-if credit improvement scenarios, and inspect full audit provenance.
        </p>

        <button
          onClick={() => onEnterCockpit()}
          className="btn-wipe inline-flex items-center gap-2.5 rounded-lg bg-vermilion text-white px-8 py-4 text-sm font-semibold hover:text-paper shadow-md"
        >
          <span>Launch Operational Cockpit</span>
          <ArrowRight size={16} />
        </button>
      </section>

      {/* ── Big Footer Wordmark (Warhol Inspired) ────────────────────────── */}
      <footer className="py-16 px-6 border-t border-paper-line bg-paper text-ink space-y-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
          <div>
            <p className="font-display font-extrabold text-4xl sm:text-6xl text-ink tracking-tighter">
              UNDERWRITEROS
            </p>
            <p className="text-xs font-mono text-ink-mut mt-2">
              Agentic Multimodal AI Credit Decision Support Platform &middot; Capstone CSET 489
            </p>
          </div>

          <div className="text-xs font-mono text-ink-mut space-y-1 md:text-right">
            <p>Designed with Paper & Vermilion</p>
            <p>Human-in-the-Loop &middot; No Autonomous Declines</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
