import { useState } from "react";
import type { ReportClaim, CaseData } from "../data/sampleCases";
import { ChevronDown, ChevronRight, CheckCircle2, XCircle, AlertCircle, FileText } from "lucide-react";

interface Props {
  caseData: CaseData;
}

type Section = {
  title: string;
  claims: ReportClaim[];
};

const claimConfig = {
  VERIFIED: {
    icon: CheckCircle2,
    color: "text-status-approved",
    border: "border-status-approved/30",
    bg: "bg-status-approved/5",
  },
  UNVERIFIED: {
    icon: XCircle,
    color: "text-status-declined",
    border: "border-status-declined/30",
    bg: "bg-status-declined/5",
  },
  PARTIAL: {
    icon: AlertCircle,
    color: "text-status-referred",
    border: "border-status-referred/30",
    bg: "bg-status-referred/5",
  },
};

const recommendationColors: Record<string, string> = {
  APPROVE: "border-status-approved/30 text-status-approved bg-status-approved/10",
  DECLINE: "border-status-declined/30 text-status-declined bg-status-declined/10",
  REFER_TO_HUMAN: "border-status-referred/30 text-status-referred bg-status-referred/10",
  HARD_DECLINE: "border-status-declined/30 text-status-declined bg-status-declined/10",
};

function AccordionSection({
  title,
  claims,
  defaultOpen = false,
}: Section & { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-cockpit-line rounded-lg overflow-hidden bg-cockpit-bg">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full px-4 py-2.5 bg-cockpit-card hover:bg-[#1D1D22] transition-colors"
      >
        <span className="text-xs font-semibold text-cockpit-text">
          {title}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-cockpit-mut">
            {claims.filter((c) => c.status === "VERIFIED").length}/{claims.length} verified
          </span>
          {open ? (
            <ChevronDown size={13} className="text-cockpit-mut" />
          ) : (
            <ChevronRight size={13} className="text-cockpit-mut" />
          )}
        </div>
      </button>

      {open && (
        <div className="divide-y divide-cockpit-line p-1">
          {claims.map((claim, idx) => {
            const cfg = claimConfig[claim.status] ?? claimConfig.UNVERIFIED;
            const Icon = cfg.icon;

            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 px-3 py-2.5 rounded ${cfg.bg}`}
              >
                <Icon
                  size={14}
                  className={`shrink-0 mt-0.5 ${cfg.color}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-cockpit-text/90 leading-snug">
                    {claim.statement}
                  </p>
                  {claim.evidence && (
                    <p className="mt-1 text-[10px] font-mono text-cockpit-mut leading-relaxed">
                      Evidence: {claim.evidence}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-mono font-semibold ${cfg.border} ${cfg.color}`}
                >
                  {claim.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ReportPanel({ caseData }: Props) {
  const { report, decision } = caseData;
  const [dossierTab, setDossierTab] = useState<"overview" | "ratios" | "claims">("overview");
  const pillClass =
    recommendationColors[decision.recommendation] ?? recommendationColors.REFER_TO_HUMAN;

  const hasProofFactors = Boolean(
    caseData.proofPolicy &&
      ((caseData.proofPolicy.factors_breakdown && caseData.proofPolicy.factors_breakdown.length > 0) ||
        !caseData.proofPolicy.is_sufficient)
  );

  const sections: Section[] = [
    {
      title: "Income & Stability Verification",
      claims: report.claims.filter((c) => c.category === "INCOME"),
    },
    {
      title: "Debt Obligations & Cashflow Outflows",
      claims: report.claims.filter((c) => c.category === "OBLIGATION"),
    },
    {
      title: "Behavioral Transaction Signals",
      claims: report.claims.filter((c) => c.category === "BEHAVIOR"),
    },
    {
      title: "Document Integrity & Arithmetic Reconciliation",
      claims: report.claims.filter((c) => c.category === "INTEGRITY"),
    },
  ].filter((s) => s.claims.length > 0);

  return (
    <div className="border border-cockpit-line bg-cockpit-card p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cockpit-line pb-3">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-vermilion" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-cockpit-mut">
            Underwriting Dossier
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Crisp Sub-Tabs */}
          <div className="flex items-center border border-cockpit-line bg-cockpit-bg p-0.5 font-mono text-[10px] uppercase tracking-wider">
            <button
              onClick={() => setDossierTab("overview")}
              className={`px-2.5 py-1 transition-colors ${
                dossierTab === "overview"
                  ? "bg-cockpit-card text-cockpit-text font-semibold"
                  : "text-cockpit-mut hover:text-cockpit-text"
              }`}
            >
              Overview
            </button>
            {hasProofFactors && (
              <button
                onClick={() => setDossierTab("ratios")}
                className={`px-2.5 py-1 transition-colors ${
                  dossierTab === "ratios"
                    ? "bg-cockpit-card text-cockpit-text font-semibold"
                    : "text-cockpit-mut hover:text-cockpit-text"
                }`}
              >
                Proof &amp; Ratios
              </button>
            )}
            <button
              onClick={() => setDossierTab("claims")}
              className={`px-2.5 py-1 transition-colors ${
                dossierTab === "claims"
                  ? "bg-cockpit-card text-cockpit-text font-semibold"
                  : "text-cockpit-mut hover:text-cockpit-text"
              }`}
            >
              Audit ({report.claims.length})
            </button>
          </div>

          <span
            className={`border px-2.5 py-0.5 text-[10px] font-mono font-bold ${pillClass}`}
          >
            {decision.recommendation.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {dossierTab === "overview" && (
        <div className="space-y-3">
          {report.summary && (
            <div className="bg-cockpit-bg border border-cockpit-line p-3.5 space-y-1">
              <span className="text-[10px] font-mono uppercase text-cockpit-mut">
                Executive Summary Narrative
              </span>
              <p className="text-xs text-cockpit-text/90 leading-relaxed font-sans border-l-2 border-vermilion pl-2.5">
                {report.summary}
              </p>
            </div>
          )}

          {caseData.proofPolicy && !caseData.proofPolicy.is_sufficient && (
            <div className="bg-amber-950/20 border border-amber-500/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1.5">
                  <AlertCircle size={13} className="text-amber-400" />
                  Proof Sufficiency Escalation
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-950/60 border border-amber-600/50 text-amber-200 font-semibold">
                  RC_INSUFFICIENT_PROOF_VOLUME
                </span>
              </div>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                {caseData.proofPolicy.plain_english_summary}
              </p>
              {caseData.proofPolicy.suggested_actions && caseData.proofPolicy.suggested_actions.length > 0 && (
                <ul className="list-disc list-inside text-[11px] text-amber-200/90 space-y-0.5 pt-1 border-t border-amber-500/20">
                  {caseData.proofPolicy.suggested_actions.slice(0, 2).map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROOF & RATIOS */}
      {dossierTab === "ratios" && caseData.proofPolicy && (
        <div className="space-y-3">
          {caseData.proofPolicy.factors_breakdown && caseData.proofPolicy.factors_breakdown.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {caseData.proofPolicy.factors_breakdown.map((f, i) => (
                <div key={i} className="p-2.5 bg-cockpit-bg border border-cockpit-line text-[11px] space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-cockpit-mut">{f.factor_name}</span>
                    <span className={f.status === "PASS" ? "text-emerald-400" : f.status === "WARN" ? "text-amber-400" : "text-red-400"}>
                      {f.status}
                    </span>
                  </div>
                  <p className="font-semibold text-cockpit-text">{f.evaluated_value}</p>
                  <p className="text-[10px] text-cockpit-mut leading-tight">{f.justification}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-mono text-cockpit-mut">
              All proof sufficiency and DTI ratios verified for this case.
            </p>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT CLAIMS & ADVERSE CODES */}
      {dossierTab === "claims" && (
        <div className="space-y-3">
          {decision.adverseReasons && decision.adverseReasons.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase text-status-declined font-semibold">
                Adverse Action Codes (Mandatory Disclosure)
              </p>
              {decision.adverseReasons.map((reason, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 bg-status-declined/10 border border-status-declined/25 px-3 py-2 text-xs"
                >
                  <span className="shrink-0 mt-1 w-1.5 h-1.5 rounded-full bg-status-declined" />
                  <p className="text-[11px] text-cockpit-text leading-snug">
                    {reason}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {sections.map((section) => (
              <AccordionSection
                key={section.title}
                title={section.title}
                claims={section.claims}
                defaultOpen={section.title === "Income & Stability Verification"}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
