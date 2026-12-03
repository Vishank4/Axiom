import { useState, useEffect } from "react";
import {
  ArrowRight,
  Cpu,
  Crosshair,
  Database,
  Moon,
  Network,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { CaseData } from "../data/sampleCases";
import WireframeCanvas from "./WireframeCanvas";

interface Props {
  onEnterCockpit: (caseId?: string) => void;
  cases: CaseData[];
}

export default function LandingPage({ onEnterCockpit, cases }: Props) {
  const [activeSpecimenId, setActiveSpecimenId] = useState<string>(
    cases[0]?.caseId ?? ""
  );
  const [decodeMode, setDecodeMode] = useState<boolean>(false);
  const [isLightMode, setIsLightMode] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [spotPos, setSpotPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const handleScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      setScrollProgress(pct);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const selectedCase =
    cases.find((c) => c.caseId === activeSpecimenId) ?? cases[0];

  const isTampered = selectedCase?.document.tampered;
  const statusLabel = isTampered ? "FLAGGED" : "VERIFIED";

  return (
    <div
      className={`relative min-h-screen font-sans antialiased transition-colors duration-300 ${
        isLightMode
          ? "bg-[#F5F5F5] text-[#050505] selection:bg-[#050505] selection:text-[#F5F5F5]"
          : "bg-[#050505] text-[#F0F0F0] selection:bg-[#F0F0F0] selection:text-[#050505]"
      }`}
    >
      {/* ── 3D Wireframe Backdrop ─────────────────────────────────────────── */}
      {!isLightMode && <WireframeCanvas />}

      {/* ── Vertical Scroll-Progress Hairline Rail ────────────────────────── */}
      <div
        className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3 pointer-events-none"
        aria-hidden="true"
      >
        <span className="font-mono text-[9px] uppercase tracking-widest text-[#8E8E93]">
          {scrollProgress < 25 ? "01" : scrollProgress < 55 ? "02" : scrollProgress < 85 ? "03" : "04"}
        </span>
        <div className="relative w-px h-28 bg-[#222226]">
          <div
            className="absolute top-0 left-0 w-full bg-vermilion transition-all duration-100"
            style={{ height: `${scrollProgress}%` }}
          />
        </div>
        <span className="font-mono text-[9px] text-vermilion">
          {Math.round(scrollProgress)}%
        </span>
      </div>

      {/* ── Fixed Top Navigation Bar (Locked AXIOM. + Decode + Theme) ────── */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 w-full px-6 py-4 md:px-10 md:py-5 backdrop-blur-md border-b transition-colors duration-300 ${
          isLightMode
            ? "bg-[#F5F5F5]/85 border-[#050505]/10 text-[#050505]"
            : "bg-[#050505]/80 border-[#222226] text-[#F0F0F0]"
        }`}
      >
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="font-display text-3xl md:text-4xl font-bold uppercase tracking-tighter leading-none flex items-baseline"
            >
              <span>AXIOM</span>
              <span className="text-vermilion">.</span>
            </button>

            {/* Locked Decode Pill */}
            <button
              onClick={() => setDecodeMode(!decodeMode)}
              title="Simplify complex ML & underwriting terms into plain English"
              className={`hidden sm:flex items-center gap-2 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
                decodeMode
                  ? "border-vermilion bg-vermilion/15 text-vermilion font-semibold"
                  : isLightMode
                  ? "border-[#050505]/25 text-[#050505]/70 hover:border-[#050505]"
                  : "border-[#222226] text-[#8E8E93] hover:border-[#F0F0F0]/50 hover:text-[#F0F0F0]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  decodeMode ? "bg-vermilion animate-pulse" : "bg-current opacity-40"
                }`}
              />
              <span>Decode {decodeMode ? "ON" : "OFF"}</span>
            </button>
          </div>

          <nav className="flex items-center gap-3 md:gap-6 font-mono text-xs uppercase tracking-widest">
            <a
              href="#layer-forensics"
              className="hidden md:inline-block hover:text-vermilion transition-colors"
            >
              [ Forensics ]
            </a>
            <a
              href="#layer-models"
              className="hidden md:inline-block hover:text-vermilion transition-colors"
            >
              [ Engine ]
            </a>
            <button
              onClick={() => onEnterCockpit(selectedCase?.caseId)}
              className={`border px-4 py-2 transition-colors ${
                isLightMode
                  ? "border-[#050505] hover:bg-[#050505] hover:text-[#F5F5F5]"
                  : "border-[#F0F0F0] hover:bg-[#F0F0F0] hover:text-[#050505]"
              }`}
            >
              [ Cockpit ]
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              onClick={() => setIsLightMode(!isLightMode)}
              title={isLightMode ? "Switch to Void-Black Dark Mode" : "Switch to Light Mode"}
              className={`p-2 border transition-colors ${
                isLightMode
                  ? "border-[#050505]/30 hover:border-[#050505]"
                  : "border-[#222226] hover:border-vermilion text-[#8E8E93] hover:text-[#F0F0F0]"
              }`}
            >
              {isLightMode ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </nav>
        </div>
      </header>

      {/* ── SECTION 1: HERO ───────────────────────────────────────────────── */}
      <section className="relative z-10 flex min-h-screen items-center px-6 md:px-10 pt-28 pb-16">
        <div className="mx-auto w-full max-w-[90rem] grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-8 space-y-8 reveal-up">
            <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#8E8E93]">
              SYS-00 // EXPLAINABLE CREDIT UNDERWRITING ARCHITECTURE
            </div>

            <h1 className="font-display text-6xl sm:text-7xl md:text-8xl lg:text-[7.5rem] uppercase leading-[0.86] tracking-tighter">
              Autonomous{" "}
              <span className="font-editorial italic font-normal lowercase tracking-normal text-vermilion block sm:inline">
                solvency.
              </span>
            </h1>

            <p className="max-w-xl border-l border-vermilion pl-5 font-mono text-xs sm:text-sm uppercase leading-relaxed tracking-wider text-[#F0F0F0]/80">
              {decodeMode
                ? "Read any bank PDF or UPI screenshot, verify real cash flow arithmetic, and calculate a fair credit decision with zero hidden black-box rules."
                : "Multimodal Document Intelligence & Calibrated Credit Risk in real-time. A 5-layer deterministic underwriting architecture with zero unearned points."}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => onEnterCockpit(selectedCase?.caseId)}
                className="group inline-flex items-center gap-4 border border-[#F0F0F0] bg-[#050505] px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-[#F0F0F0] transition-all hover:bg-[#F0F0F0] hover:text-[#050505] hover:border-vermilion"
              >
                <span>Enter Cockpit</span>
                <ArrowRight
                  size={15}
                  className="text-vermilion transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>

              <a
                href="#layer-forensics"
                className="inline-flex items-center gap-2 border border-[#222226] bg-[#0D0D10]/80 px-5 py-4 font-mono text-xs uppercase tracking-[0.18em] text-[#8E8E93] hover:border-[#F0F0F0]/40 hover:text-[#F0F0F0] transition-colors"
              >
                Inspect Architecture
              </a>
            </div>
          </div>

          {/* Right Hero Micro-Telemetry */}
          <div className="lg:col-span-4 flex flex-col gap-3 border-t lg:border-t-0 lg:border-l border-[#222226] pt-6 lg:pt-0 lg:pl-8 font-mono text-[11px] uppercase tracking-widest text-[#8E8E93]">
            <div className="flex justify-between">
              <span>Risk Engine</span>
              <span className="text-[#F0F0F0]">Calibrated LightGBM</span>
            </div>
            <div className="flex justify-between">
              <span>Explainability</span>
              <span className="text-[#F0F0F0]">TreeSHAP + ECOA</span>
            </div>
            <div className="flex justify-between">
              <span>Anomaly Gate</span>
              <span className="text-[#F0F0F0]">Isolation Forest</span>
            </div>
            <div className="flex justify-between">
              <span>Fairness Audit</span>
              <span className="text-vermilion">Fairlearn Parity</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2: TELEMETRY MARQUEE BAND 1 ───────────────────────────── */}
      <div className="relative z-10 overflow-hidden border-y border-[#222226] bg-[#111111] py-3.5">
        <div className="animate-marquee-slow font-mono text-xs uppercase tracking-[0.22em] text-vermilion/90">
          <span className="mx-6">
            // INGESTING MULTI-PAGE BANK STATEMENTS // RECONCILING OPENING & CLOSING LEDGERS // MONOTONIC LIGHTGBM SCORING // TREESHAP ATTRIBUTION // ACTUARIAL DTI GUARDRAILS //
          </span>
          <span className="mx-6">
            // INGESTING MULTI-PAGE BANK STATEMENTS // RECONCILING OPENING & CLOSING LEDGERS // MONOTONIC LIGHTGBM SCORING // TREESHAP ATTRIBUTION // ACTUARIAL DTI GUARDRAILS //
          </span>
        </div>
      </div>

      {/* ── SECTION 3: LAYER 01 — CORNER-BRACKET SPECIMEN FLASHCARD ───────── */}
      <section
        id="layer-forensics"
        className="relative z-10 mx-auto max-w-[90rem] px-6 md:px-10 py-28 md:py-36"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
          {/* Left: VIDAR-style Brutalist Corner-Bracket Dossier Card with Subtle Spotlight */}
          <div className="lg:col-span-6">
            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setSpotPos({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  active: true,
                });
              }}
              onMouseLeave={() => setSpotPos((prev) => ({ ...prev, active: false }))}
              className="relative border border-[#F0F0F0]/70 bg-[#050505]/95 p-6 sm:p-8 backdrop-blur-sm overflow-hidden transition-colors"
            >
              {/* Subtle mouse-following spotlight radial glow */}
              <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: spotPos.active ? 1 : 0,
                  background: `radial-gradient(420px circle at ${spotPos.x}px ${spotPos.y}px, rgba(255, 90, 31, 0.09), transparent 55%)`,
                }}
              />
              {/* 4 Corner L-Brackets */}
              <span className="pointer-events-none absolute -top-px -left-px h-3.5 w-3.5 border-t-2 border-l-2 border-vermilion" />
              <span className="pointer-events-none absolute -top-px -right-px h-3.5 w-3.5 border-t-2 border-r-2 border-vermilion" />
              <span className="pointer-events-none absolute -bottom-px -left-px h-3.5 w-3.5 border-b-2 border-l-2 border-vermilion" />
              <span className="pointer-events-none absolute -bottom-px -right-px h-3.5 w-3.5 border-b-2 border-r-2 border-vermilion" />

              {/* Top Card Header */}
              <div className="flex items-center justify-between border-b border-[#222226] pb-4 font-mono text-[11px] uppercase tracking-widest">
                <div className="flex items-center gap-3">
                  {/* Concentric Status Emblem */}
                  <span className="relative flex h-4 w-4 items-center justify-center border border-[#F0F0F0]/60 rounded-full">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isTampered ? "bg-status-declined" : "bg-vermilion"
                      }`}
                    />
                  </span>
                  <span className="text-[#F0F0F0]">ID: {selectedCase?.caseId.slice(0, 14) || "AXM-L1"}</span>
                </div>
                <span className="text-[#8E8E93]">LAYER 01 // FORENSICS</span>
              </div>

              {/* Interactive Specimen Switcher */}
              <div className="mt-5 flex flex-wrap gap-2">
                {cases.map((c) => {
                  const active = c.caseId === selectedCase?.caseId;
                  return (
                    <button
                      key={c.caseId}
                      onClick={() => setActiveSpecimenId(c.caseId)}
                      className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
                        active
                          ? "border-vermilion bg-vermilion text-[#050505] font-bold"
                          : "border-[#222226] bg-[#0D0D10] text-[#8E8E93] hover:border-[#F0F0F0]/40 hover:text-[#F0F0F0]"
                      }`}
                    >
                      {c.applicant.name.split(" ")[0]} // {c.creditScore}
                    </button>
                  );
                })}
              </div>

              {/* Extracted Ledger Telemetry */}
              {selectedCase && (
                <div className="mt-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4 border-y border-[#222226] py-4 font-mono">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-[#8E8E93]">
                        Applicant
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#F0F0F0]">
                        {selectedCase.applicant.name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-widest text-[#8E8E93]">
                        Ledger Integrity
                      </div>
                      <div
                        className={`mt-1 text-sm font-bold ${
                          isTampered ? "text-status-declined" : "text-status-approved"
                        }`}
                      >
                        {statusLabel}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 font-mono text-xs">
                    {selectedCase.document.fields.slice(0, 4).map((f) => (
                      <div
                        key={f.fieldId}
                        className="flex items-center justify-between text-[#F0F0F0]/85"
                      >
                        <span className="text-[11px] uppercase tracking-wider text-[#8E8E93]">
                          {f.label}
                        </span>
                        <span className="font-medium">{f.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* CSS Barcode + Action Footer */}
                  <div className="mt-5 flex items-center justify-between border-t border-[#222226] pt-4">
                    <div className="space-y-1">
                      <div className="h-5 w-36 text-[#F0F0F0]/75 barcode-strip" />
                      <div className="font-mono text-[9px] tracking-[0.28em] text-[#8E8E93]">
                        748 922 104 889
                      </div>
                    </div>
                    <button
                      onClick={() => onEnterCockpit(selectedCase.caseId)}
                      className="border border-[#F0F0F0]/40 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-[#F0F0F0] hover:border-vermilion hover:bg-vermilion hover:text-[#050505] transition-colors"
                    >
                      Open Dossier →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Layer 01 Narrative */}
          <div className="lg:col-span-6 space-y-6">
            <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#8E8E93]">
              LAYER 01 // DOCUMENT INTELLIGENCE
            </div>

            <h2 className="font-display text-5xl sm:text-6xl md:text-7xl uppercase leading-[0.88] tracking-tighter">
              Physics of{" "}
              <span className="font-editorial italic font-normal lowercase tracking-normal text-vermilion">
                verification.
              </span>
            </h2>

            <p className="border-l border-[#F2B134] pl-5 font-mono text-xs sm:text-sm leading-relaxed text-[#F0F0F0]/75">
              {decodeMode
                ? "Before any credit score is calculated, AXIOM reads every bank statement page and checks that Opening Balance + Credits - Debits equals the Closing Balance. Fake or edited PDFs are caught immediately."
                : "Multi-page pdfplumber table extraction and OCR bounding-box localization parse Kotak, HDFC, SBI, and UPI ledgers. Every statement undergoes double-entry arithmetic reconciliation and PDF metadata forensics before scoring."}
            </p>

            <div className="flex flex-wrap gap-3 pt-2 font-mono text-[11px] uppercase tracking-widest">
              <span className="inline-flex items-center gap-2 border border-[#222226] bg-[#0D0D10] px-4 py-2 text-[#F0F0F0]">
                <Cpu size={13} className="text-vermilion" />
                PDFPLUMBER + OCR
              </span>
              <span className="inline-flex items-center gap-2 border border-[#222226] bg-[#0D0D10] px-4 py-2 text-[#F0F0F0]">
                <Database size={13} className="text-[#F2B134]" />
                ZERO FREE POINTS
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4: INVERTED HIGH-CONTRAST LIGHT BAND (LAYERS 02 & 03) ─── */}
      <section
        id="layer-models"
        className="relative z-10 bg-[#F0F0F0] text-[#050505] py-28 md:py-36 px-6 md:px-10"
      >
        <div className="mx-auto max-w-[90rem] grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
          {/* Left Sticky Reticle Frame */}
          <div className="lg:col-span-5 lg:sticky lg:top-32">
            <div className="relative border border-[#050505]/25 bg-[#F5F5F5] p-8 aspect-square max-w-md mx-auto flex flex-col justify-between">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#050505]/60">
                <span>TARGET // SOLVENCY</span>
                <span className="text-vermilion font-bold">SYS-02 & 03</span>
              </div>

              <div className="flex items-center justify-center py-6 relative">
                {/* Continuous 60fps Multi-Ring Gyroscope */}
                <div className="relative w-56 h-56 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-dashed border-[#050505]/25 animate-[spin_20s_linear_infinite]" />
                  <div className="absolute inset-5 rounded-full border border-vermilion/40 animate-[spin_12s_linear_infinite_reverse]" />
                  <div className="absolute inset-10 rounded-full border border-[#050505]/15 animate-[spin_16s_linear_infinite]" />
                  <Crosshair
                    size={120}
                    strokeWidth={0.75}
                    className="text-[#050505]/45 animate-[spin_28s_linear_infinite]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#050505]/15 pt-4 font-mono text-[10px] uppercase tracking-widest text-[#050505]/70">
                <span>22 TABULAR FEATURES</span>
                <span>DTI CAP &le; 40%</span>
              </div>
            </div>
          </div>

          {/* Right Stacked Layer Explanations */}
          <div className="lg:col-span-7 space-y-20">
            {/* Layer 02 */}
            <div className="space-y-5">
              <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#050505]/60">
                LAYER 02 // ANOMALY ML
              </div>
              <h3 className="font-display text-4xl sm:text-5xl md:text-6xl uppercase leading-[0.9] tracking-tighter">
                Isolation{" "}
                <span className="font-editorial italic font-normal lowercase tracking-normal text-vermilion">
                  boundaries.
                </span>
              </h3>
              <p className="border-l border-[#050505] pl-5 font-mono text-xs sm:text-sm leading-relaxed text-[#050505]/75">
                {decodeMode
                  ? "An unsupervised AI detector scans transaction history for fake cash spikes at the end of the month or money sent back-and-forth between friends just to inflate turnover."
                  : "Scikit-learn Isolation Forest evaluates transaction stream velocity, ticket variance, and outflow ratios. Paired with domain heuristics to trap circular round-tripping transfers and end-of-cycle window dressing."}
              </p>
            </div>

            {/* Layer 03 */}
            <div className="space-y-5">
              <div className="font-mono text-xs uppercase tracking-[0.25em] text-vermilion font-semibold">
                LAYER 03 // CALIBRATED RISK + XAI
              </div>
              <h3 className="font-display text-4xl sm:text-5xl md:text-6xl uppercase leading-[0.9] tracking-tighter">
                Monotonic{" "}
                <span className="font-editorial italic font-normal lowercase tracking-normal text-vermilion">
                  attribution.
                </span>
              </h3>
              <p className="border-l border-vermilion pl-5 font-mono text-xs sm:text-sm leading-relaxed text-[#050505]/75">
                {decodeMode
                  ? "Our scoring model guarantees common-sense banking rules: higher savings and lower EMIs always help your score. Every point gained or lost is explained clearly using SHAP."
                  : "Calibrated LightGBM enforces strict monotonic domain constraints across 22 cashflow features. TreeSHAP decomposes every Probability of Default into exact log-odds attributions mapped to ECOA adverse action codes."}
              </p>

              <div className="pt-2 flex flex-wrap gap-3 font-mono text-[11px] uppercase tracking-widest">
                <span className="border border-[#050505]/30 px-3.5 py-1.5">
                  ROC-AUC + Brier Calibrated
                </span>
                <span className="border border-vermilion/60 text-vermilion px-3.5 py-1.5">
                  Zero Unearned Points
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 5: TELEMETRY MARQUEE BAND 2 ───────────────────────────── */}
      <div className="relative z-10 overflow-hidden border-y border-[#222226] bg-[#111111] py-3.5">
        <div className="animate-marquee-slow font-mono text-xs uppercase tracking-[0.22em] text-[#F0F0F0]/70">
          <span className="mx-6">
            // LANGGRAPH STATEFUL DAG ORCHESTRATION // FAIRLEARN DEMOGRAPHIC PARITY // FAITHFULNESS HALLUCINATION GUARDRAIL // COUNTERFACTUAL WHAT-IF SIMULATOR //
          </span>
          <span className="mx-6">
            // LANGGRAPH STATEFUL DAG ORCHESTRATION // FAIRLEARN DEMOGRAPHIC PARITY // FAITHFULNESS HALLUCINATION GUARDRAIL // COUNTERFACTUAL WHAT-IF SIMULATOR //
          </span>
        </div>
      </div>

      {/* ── SECTION 6: LAYERS 04 & 05 — FINAL CALL TO ACTION ──────────────── */}
      <section className="relative z-10 mx-auto max-w-[90rem] px-6 md:px-10 py-32 text-center">
        <div className="mx-auto max-w-2xl space-y-7">
          <div className="font-mono text-xs uppercase tracking-[0.3em] text-[#8E8E93]">
            LAYER 04 & 05 // ORCHESTRATION & COMPLIANCE
          </div>

          <h2 className="font-display text-5xl sm:text-7xl md:text-8xl uppercase leading-[0.86] tracking-tighter">
            Future{" "}
            <span className="font-editorial italic font-normal lowercase tracking-normal text-vermilion">
              underwriting.
            </span>
          </h2>

          <p className="font-mono text-xs sm:text-sm leading-relaxed text-[#8E8E93]">
            {decodeMode
              ? "Upload real bank statements or UPI screenshots, test counterfactual loan terms in the Advisory Simulator, and audit demographic fairness in one workspace."
              : "LangGraph orchestrates every decision node with SHA-256 audit trails, Fairlearn disparate-impact verification, and interactive counterfactual loan simulation."}
          </p>

          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => onEnterCockpit(selectedCase?.caseId)}
              className="group inline-flex items-center gap-3 border border-vermilion bg-vermilion px-8 py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#050505] transition-all hover:bg-transparent hover:text-vermilion"
            >
              <Network size={15} />
              <span>Launch AXIOM Cockpit</span>
            </button>
          </div>
        </div>

        {/* Minimal Footer */}
        <footer className="mt-28 flex items-center justify-between gap-4 border-t border-[#222226] pt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8E93]">
          <div className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-vermilion" />
            <span>AXIOM. // EXPLAINABLE CREDIT INTELLIGENCE</span>
          </div>
        </footer>
      </section>
    </div>
  );
}
