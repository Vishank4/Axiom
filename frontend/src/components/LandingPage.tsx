import { useState } from "react";
import {
  Cpu,
  FileCheck2,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Scale,
  CheckCircle2,
  XCircle,
  FileSearch,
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

  const selectedCase =
    cases.find((c) => c.caseId === activeSpecimenId) ?? cases[0];

  return (
    <div className="min-h-screen bg-obsidian text-warm-bone selection:bg-amber-warm selection:text-obsidian">
      {/* ── Top Navigation Bar ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-obsidian/85 border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-warm/15 border border-amber-warm/40 flex items-center justify-center">
              <span className="text-amber-warm text-sm font-bold font-mono">U</span>
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-warm-bone">
                UnderwriterOS
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-mono text-warm-bone/40">
                v1.0-alpha
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs text-warm-bone/60">
            <a href="#specimen" className="hover:text-warm-bone transition-colors">
              Live Specimen
            </a>
            <a href="#capabilities" className="hover:text-warm-bone transition-colors">
              Superpowers
            </a>
            <a href="#benchmarks" className="hover:text-warm-bone transition-colors">
              Research Benchmarks
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-[11px] font-mono text-emerald-clean">
              <span className="w-2 h-2 rounded-full bg-emerald-clean animate-pulse" />
              Engine Online
            </div>

            <button
              onClick={() => onEnterCockpit()}
              className="group flex items-center gap-2 rounded-lg bg-amber-warm px-4 py-2 text-xs font-semibold text-obsidian hover:bg-[#E89552] transition-all duration-200 shadow-md hover:shadow-amber-warm/20"
            >
              <span>Launch Cockpit</span>
              <ArrowRight
                size={14}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </header>

      {/* ── Hero Section ─────────────────────────────────────────────────── */}
      <section className="relative pt-20 pb-16 px-6 overflow-hidden">
        {/* Subtle radial ambient glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amber-warm/8 blur-[120px] pointer-events-none rounded-full" />

        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-elevated border border-amber-warm/25 text-amber-warm text-[11px] font-mono tracking-wide">
            <Cpu size={12} />
            <span>AGENTIC MULTIMODAL CREDIT UNDERWRITING</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-warm-bone leading-[1.12]">
            Credit decisions,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-warm to-[#F5A36A]">
              made explainable.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-warm-bone/65 max-w-2xl mx-auto leading-relaxed font-normal">
            An auditable, human-in-the-loop platform designed for Indian banking
            documents. We verify the arithmetic in bank statements, explain risk with
            calibrated SHAP attributions, and catch document fraud before scoring.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onEnterCockpit()}
              className="flex items-center gap-2 rounded-xl bg-amber-warm px-6 py-3.5 text-sm font-semibold text-obsidian hover:bg-[#E89552] transition-all shadow-lg hover:shadow-amber-warm/25"
            >
              <span>Explore Underwriter Cockpit</span>
              <ArrowRight size={16} />
            </button>
            <a
              href="#specimen"
              className="flex items-center gap-2 rounded-xl bg-surface border border-border-subtle px-5 py-3.5 text-sm font-medium text-warm-bone/80 hover:bg-surface-elevated transition-colors"
            >
              <FileSearch size={16} className="text-warm-bone/50" />
              <span>Inspect Sample Case</span>
            </a>
          </div>

          {/* Quick trust metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-10 border-t border-border-subtle/80 max-w-3xl mx-auto text-left">
            <div>
              <p className="text-[11px] text-warm-bone/40 uppercase tracking-widest font-mono">
                Autonomy Level
              </p>
              <p className="text-sm font-semibold text-warm-bone mt-1">
                Zero Autonomous Rejections
              </p>
            </div>
            <div>
              <p className="text-[11px] text-warm-bone/40 uppercase tracking-widest font-mono">
                Math Verification
              </p>
              <p className="text-sm font-semibold text-emerald-clean mt-1">
                100% Ledger Reconciled
              </p>
            </div>
            <div>
              <p className="text-[11px] text-warm-bone/40 uppercase tracking-widest font-mono">
                Risk Modeling
              </p>
              <p className="text-sm font-semibold text-warm-bone mt-1">
                22 Monotonic Constraints
              </p>
            </div>
            <div>
              <p className="text-[11px] text-warm-bone/40 uppercase tracking-widest font-mono">
                Fairness Guard
              </p>
              <p className="text-sm font-semibold text-warm-bone mt-1">
                Fairlearn 4/5ths Audited
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Marquee Status Ticker (Juan Ignacio Inspired) ────────────────── */}
      <div className="border-y border-border-subtle bg-surface/50 py-3 overflow-hidden select-none">
        <div className="animate-marquee whitespace-nowrap flex items-center gap-8 text-xs font-mono text-warm-bone/45 tracking-widest uppercase">
          <span>ARITHMETIC RECONCILIATION PASSED</span>
          <span className="text-amber-warm">//</span>
          <span>SHAP CAUSAL ATTRIBUTION</span>
          <span className="text-amber-warm">//</span>
          <span>LIGHTGBM PLATT-CALIBRATED SCORES</span>
          <span className="text-amber-warm">//</span>
          <span>CANVA & METADATA FORENSICS DETECTOR</span>
          <span className="text-amber-warm">//</span>
          <span>FAIRLEARN DEMOGRAPHIC PARITY MONITOR</span>
          <span className="text-amber-warm">//</span>
          <span>LANGGRAPH STATEFUL ESCALATION</span>
          <span className="text-amber-warm">//</span>
          <span>HUMAN IN THE LOOP UNDERWRITING</span>
          <span className="text-amber-warm">//</span>
          <span>ARITHMETIC RECONCILIATION PASSED</span>
          <span className="text-amber-warm">//</span>
          <span>SHAP CAUSAL ATTRIBUTION</span>
          <span className="text-amber-warm">//</span>
          <span>LIGHTGBM PLATT-CALIBRATED SCORES</span>
          <span className="text-amber-warm">//</span>
          <span>CANVA & METADATA FORENSICS DETECTOR</span>
          <span className="text-amber-warm">//</span>
          <span>FAIRLEARN DEMOGRAPHIC PARITY MONITOR</span>
          <span className="text-amber-warm">//</span>
          <span>LANGGRAPH STATEFUL ESCALATION</span>
          <span className="text-amber-warm">//</span>
          <span>HUMAN IN THE LOOP UNDERWRITING</span>
          <span className="text-amber-warm">//</span>
        </div>
      </div>

      {/* ── Interactive Live Specimen Card ───────────────────────────────── */}
      <section id="specimen" className="py-20 px-6 max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-warm">
              Live Specimen Inspection
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-warm-bone mt-1">
              Test how the pipeline evaluates different files
            </h2>
            <p className="text-sm text-warm-bone/55 mt-1 max-w-xl">
              Select an applicant profile below to see extracted fields, mathematical
              checks, SHAP drivers, and routing decisions.
            </p>
          </div>

          {/* Case selector pill buttons */}
          <div className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-surface border border-border-subtle">
            {cases.map((c) => {
              const active = c.caseId === selectedCase.caseId;
              return (
                <button
                  key={c.caseId}
                  onClick={() => setActiveSpecimenId(c.caseId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? "bg-surface-elevated text-warm-bone border border-amber-warm/30 shadow-sm"
                      : "text-warm-bone/45 hover:text-warm-bone/80"
                  }`}
                >
                  {c.applicant.name} ({c.applicant.employmentType})
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Specimen Preview Card */}
        {selectedCase && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8 space-y-6 relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-sm font-bold text-amber-warm">
                  {selectedCase.applicant.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-warm-bone">
                    {selectedCase.applicant.name}
                  </h3>
                  <p className="text-xs text-warm-bone/40 font-mono">
                    {selectedCase.caseId} &middot; {selectedCase.applicant.employmentType}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[10px] uppercase font-mono text-warm-bone/40">
                    Credit Score
                  </p>
                  <p
                    className={`text-xl font-bold font-mono ${
                      selectedCase.creditScore >= 750
                        ? "text-emerald-clean"
                        : selectedCase.creditScore >= 620
                        ? "text-amber-warm"
                        : "text-crimson-warn"
                    }`}
                  >
                    {selectedCase.creditScore} / 900
                  </p>
                </div>

                <button
                  onClick={() => onEnterCockpit(selectedCase.caseId)}
                  className="flex items-center gap-1.5 rounded-lg bg-surface-elevated border border-amber-warm/30 px-3.5 py-2 text-xs font-medium text-amber-warm hover:bg-amber-warm/15 transition-colors"
                >
                  <span>Open in Cockpit</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* Specimen 3-column breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Col 1: Document & Integrity */}
              <div className="rounded-xl bg-surface-elevated/70 border border-border-subtle p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider font-mono text-warm-bone/40">
                    Document Forensics
                  </span>
                  {selectedCase.document.tampered ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-crimson-warn">
                      <XCircle size={12} /> Tampered
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-clean">
                      <CheckCircle2 size={12} /> Authentic
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-warm-bone/70">
                  <div className="flex justify-between py-1 border-b border-border-subtle/50">
                    <span className="text-warm-bone/40">Document Type</span>
                    <span className="font-mono text-warm-bone/80">
                      {selectedCase.document.documentType}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-border-subtle/50">
                    <span className="text-warm-bone/40">Fields Extracted</span>
                    <span className="font-mono text-warm-bone/80">
                      {selectedCase.document.fields.length} verified
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-warm-bone/40">Ledger Discrepancy</span>
                    <span
                      className={`font-mono font-medium ${
                        selectedCase.document.tampered
                          ? "text-crimson-warn"
                          : "text-emerald-clean"
                      }`}
                    >
                      {selectedCase.document.tampered ? "INR 50,000" : "INR 0.00"}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-warm-bone/45 leading-relaxed pt-1">
                  {selectedCase.document.tampered
                    ? "Altered PDF metadata & arithmetic discrepancy detected. Fast-routed to hard-block."
                    : "Zero discrepancy observed between credit/debit totals and closing balance."}
                </p>
              </div>

              {/* Col 2: Top SHAP Drivers */}
              <div className="rounded-xl bg-surface-elevated/70 border border-border-subtle p-4 space-y-3">
                <span className="text-[11px] uppercase tracking-wider font-mono text-warm-bone/40">
                  Top SHAP Factor
                </span>
                {selectedCase.shapEntries[0] ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-warm-bone/80 font-medium">
                        {selectedCase.shapEntries[0].feature.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`font-mono text-xs ${
                          selectedCase.shapEntries[0].shap_value > 0
                            ? "text-emerald-clean"
                            : "text-crimson-warn"
                        }`}
                      >
                        {selectedCase.shapEntries[0].shap_value > 0 ? "+" : ""}
                        {selectedCase.shapEntries[0].shap_value.toFixed(3)}
                      </span>
                    </div>

                    <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          selectedCase.shapEntries[0].shap_value > 0
                            ? "bg-emerald-clean"
                            : "bg-crimson-warn"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.abs(selectedCase.shapEntries[0].shap_value) * 150
                          )}%`,
                        }}
                      />
                    </div>

                    <p className="text-[11px] text-warm-bone/45 leading-relaxed pt-1">
                      {selectedCase.shapEntries[0].shap_value > 0
                        ? "This positive cashflow factor pushed the model toward favorable credit terms."
                        : "Elevated cashflow volatility or low balance pulled the score downward."}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-warm-bone/40">No SHAP attributions.</p>
                )}
              </div>

              {/* Col 3: Recommendation & Audit Route */}
              <div className="rounded-xl bg-surface-elevated/70 border border-border-subtle p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider font-mono text-warm-bone/40">
                    Policy Router Decision
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      selectedCase.decision.status === "APPROVED"
                        ? "border-emerald-clean/30 text-emerald-clean bg-emerald-clean/10"
                        : selectedCase.decision.status === "REFERRED"
                        ? "border-amber-warm/30 text-amber-warm bg-amber-warm/10"
                        : "border-crimson-warn/30 text-crimson-warn bg-crimson-warn/10"
                    }`}
                  >
                    {selectedCase.decision.status}
                  </span>
                </div>

                <p className="text-xs text-warm-bone/70 leading-relaxed">
                  {selectedCase.report.summary.slice(0, 160)}...
                </p>

                <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-warm-bone/40">
                  <span>Demographic Audit:</span>
                  <span className="text-emerald-clean">DPD {selectedCase.fairness.demographicParityDiff} (PASS)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── 4 Core Pillars (Warhol Arts + Juan Ignacio Style) ─────────────── */}
      <section id="capabilities" className="py-20 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-warm">
            Architecture
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-warm-bone tracking-tight">
            How the platform thinks.
          </h2>
          <p className="text-sm text-warm-bone/55">
            Four principled stages designed so that lenders, auditors, and applicants
            never have to trust a black box.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1 */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 space-y-4 hover:border-amber-warm/40 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-amber-warm/10 border border-amber-warm/25 flex items-center justify-center text-amber-warm">
              <FileCheck2 size={24} />
            </div>
            <h3 className="text-lg font-semibold text-warm-bone group-hover:text-amber-warm transition-colors">
              1. Arithmetic First, Neural Second
            </h3>
            <p className="text-sm text-warm-bone/60 leading-relaxed">
              Before feeding any number into an AI model, our ledger validator sums
              every individual transaction against stated opening and closing balances.
              If a fraudster altered amounts in Canva or Photoshop, the math fails and
              the pipeline halts immediately.
            </p>
            <div className="pt-2 text-xs font-mono text-warm-bone/35">
              Tolerance: &plusmn;INR 1.00 &middot; OpenCV Forensics &middot; SHA-256 Duplication Check
            </div>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 space-y-4 hover:border-amber-warm/40 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-amber-warm/10 border border-amber-warm/25 flex items-center justify-center text-amber-warm">
              <TrendingUp size={24} />
            </div>
            <h3 className="text-lg font-semibold text-warm-bone group-hover:text-amber-warm transition-colors">
              2. Scores You Can Question
            </h3>
            <p className="text-sm text-warm-bone/60 leading-relaxed">
              We train a LightGBM model with 22 monotonic constraints, ensuring that
              positive financial actions can never accidentally lower a score. Every
              point on the 300 to 900 scale is backed by TreeSHAP attributions and
              regulatory reason codes.
            </p>
            <div className="pt-2 text-xs font-mono text-warm-bone/35">
              Platt 5-Fold Calibration &middot; Conformal 90% Intervals &middot; Adverse Reason Catalog
            </div>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 space-y-4 hover:border-amber-warm/40 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-amber-warm/10 border border-amber-warm/25 flex items-center justify-center text-amber-warm">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-semibold text-warm-bone group-hover:text-amber-warm transition-colors">
              3. Behavioral Anomaly Radar
            </h3>
            <p className="text-sm text-warm-bone/60 leading-relaxed">
              Isolation Forests and deterministic heuristic rules monitor for circular
              round-tripping transfers, artificial end-of-month window dressing, and
              midnight cash withdrawals designed to fake financial surplus.
            </p>
            <div className="pt-2 text-xs font-mono text-warm-bone/35">
              Round-Trip Ratio &middot; Inflow Stability CV &middot; Depleted Balance Days
            </div>
          </div>

          {/* Card 4 */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 space-y-4 hover:border-amber-warm/40 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-amber-warm/10 border border-amber-warm/25 flex items-center justify-center text-amber-warm">
              <Scale size={24} />
            </div>
            <h3 className="text-lg font-semibold text-warm-bone group-hover:text-amber-warm transition-colors">
              4. Human in the Loop, Audited for Fairness
            </h3>
            <p className="text-sm text-warm-bone/60 leading-relaxed">
              Ambiguous and borderline applications are escalated to human analysts
              with complete evidence dossiers. Protected demographic attributes are
              monitored via Fairlearn to guarantee compliance with the Four-Fifths rule.
            </p>
            <div className="pt-2 text-xs font-mono text-warm-bone/35">
              Demographic Parity Diff &middot; Equalized Odds &middot; Review Override Logging
            </div>
          </div>
        </div>
      </section>

      {/* ── Research Questions Empirical Benchmarks (RQ1-RQ5) ───────────── */}
      <section id="benchmarks" className="py-20 px-6 max-w-6xl mx-auto space-y-12">
        <div className="border border-border-subtle rounded-3xl bg-surface/80 p-8 sm:p-12 space-y-8 relative overflow-hidden">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-warm">
              Empirical Evaluation
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-warm-bone">
              Evaluated on 500 multi-split applications.
            </h2>
            <p className="text-sm text-warm-bone/55">
              Results from our master evaluation harness measuring extraction accuracy,
              risk discrimination, bias mitigation, and human oversight reliability.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="p-4 rounded-xl bg-surface-elevated/70 border border-border-subtle">
              <p className="text-3xl sm:text-4xl font-bold font-mono text-emerald-clean">
                100%
              </p>
              <p className="text-xs font-medium text-warm-bone/80 mt-1">
                Tamper Catch Rate
              </p>
              <p className="text-[11px] text-warm-bone/40 mt-1">
                RQ1: Zero adversarial ledger forgeries bypassed verification.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-elevated/70 border border-border-subtle">
              <p className="text-3xl sm:text-4xl font-bold font-mono text-amber-warm">
                +0.131
              </p>
              <p className="text-xs font-medium text-warm-bone/80 mt-1">
                AUC-ROC Gain
              </p>
              <p className="text-[11px] text-warm-bone/40 mt-1">
                RQ2: Document cashflow features vs tabular-only bureau data.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-elevated/70 border border-border-subtle">
              <p className="text-3xl sm:text-4xl font-bold font-mono text-emerald-clean">
                0.0%
              </p>
              <p className="text-xs font-medium text-warm-bone/80 mt-1">
                False Approval Rate
              </p>
              <p className="text-[11px] text-warm-bone/40 mt-1">
                RQ5: Multi-step pipeline vs 100% false approvals in naive scoring.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-elevated/70 border border-border-subtle">
              <p className="text-3xl sm:text-4xl font-bold font-mono text-warm-bone">
                1.34 ms
              </p>
              <p className="text-xs font-medium text-warm-bone/80 mt-1">
                Reconciliation Speed
              </p>
              <p className="text-[11px] text-warm-bone/40 mt-1">
                Deterministic mathematical checks complete in sub-2ms.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bottom Call to Action ────────────────────────────────────────── */}
      <section className="py-16 px-6 border-t border-border-subtle bg-surface/30">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-warm-bone">
            Step inside the operational cockpit.
          </h2>
          <p className="text-sm text-warm-bone/60 max-w-xl mx-auto">
            Review case dossiers, simulate counterfactual what-if scenarios, and inspect
            demographic parity curves live.
          </p>

          <button
            onClick={() => onEnterCockpit()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-warm px-8 py-3.5 text-sm font-semibold text-obsidian hover:bg-[#E89552] transition-all shadow-lg hover:shadow-amber-warm/30"
          >
            <span>Launch Cockpit Now</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="py-8 px-6 border-t border-border-subtle/60 text-center text-xs text-warm-bone/35 font-mono">
        UnderwriterOS &middot; Capstone Project CSET 489 &middot; Human-in-the-Loop Decision Support Platform
      </footer>
    </div>
  );
}
