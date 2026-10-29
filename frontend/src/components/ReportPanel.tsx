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
  const pillClass =
    recommendationColors[decision.recommendation] ?? recommendationColors.REFER_TO_HUMAN;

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
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-5 space-y-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cockpit-line pb-3">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-vermilion" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-cockpit-mut">
            Underwriting Dossier
          </h3>
        </div>

        <span
          className={`rounded border px-2.5 py-0.5 text-[10px] font-mono font-bold ${pillClass}`}
        >
          {decision.recommendation.replace(/_/g, " ")}
        </span>
      </div>

      {/* Streaming Narrative Summary */}
      {report.summary && (
        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-3.5 space-y-1">
          <span className="text-[10px] font-mono uppercase text-cockpit-mut">
            Executive Summary Narrative
          </span>
          <p className="text-xs text-cockpit-text/90 leading-relaxed font-sans border-l-2 border-vermilion pl-2.5">
            {report.summary}
          </p>
        </div>
      )}

      {/* Adverse Reason Codes */}
      {decision.adverseReasons && decision.adverseReasons.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase text-status-declined font-semibold">
            Adverse Action Codes (Mandatory Disclosure)
          </p>
          {decision.adverseReasons.map((reason, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg bg-status-declined/10 border border-status-declined/25 px-3 py-2 text-xs"
            >
              <span className="shrink-0 mt-1 w-1.5 h-1.5 rounded-full bg-status-declined" />
              <p className="text-[11px] text-cockpit-text leading-snug">
                {reason}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Accordion Claim Categories */}
      <div className="space-y-2 pt-1">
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
  );
}
