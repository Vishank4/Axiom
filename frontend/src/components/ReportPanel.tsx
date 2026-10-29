import { useState } from "react";
import type { ReportClaim, CaseData } from "../data/sampleCases";
import { ChevronDown, ChevronRight, CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface Props {
  caseData: CaseData;
  onApprove?: () => void;
  onDecline?: () => void;
  onRefer?: () => void;
}

type Section = {
  title: string;
  claims: ReportClaim[];
};

const claimConfig = {
  VERIFIED: {
    icon: CheckCircle,
    color: "text-emerald-clean",
    border: "border-emerald-clean/25",
    bg: "bg-emerald-clean/5",
  },
  UNVERIFIED: {
    icon: XCircle,
    color: "text-crimson-warn",
    border: "border-crimson-warn/25",
    bg: "bg-crimson-warn/5",
  },
  PARTIAL: {
    icon: AlertCircle,
    color: "text-amber-warm",
    border: "border-amber-warm/25",
    bg: "bg-amber-warm/5",
  },
};

const recommendationColors: Record<string, { pill: string; action: string }> = {
  APPROVE: { pill: "bg-emerald-clean/15 text-emerald-clean border-emerald-clean/30", action: "approve" },
  DECLINE: { pill: "bg-crimson-warn/15 text-crimson-warn border-crimson-warn/30", action: "decline" },
  REFER_TO_HUMAN: { pill: "bg-amber-warm/15 text-amber-warm border-amber-warm/30", action: "refer" },
  CONDITIONAL_APPROVE: { pill: "bg-amber-warm/15 text-amber-warm border-amber-warm/30", action: "refer" },
  HARD_DECLINE: { pill: "bg-crimson-warn/15 text-crimson-warn border-crimson-warn/30", action: "decline" },
};

function AccordionSection({
  title,
  claims,
  defaultOpen = false,
}: Section & { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-border-subtle rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full px-4 py-3 bg-surface-elevated hover:bg-surface transition-colors duration-150"
      >
        <span className="text-xs font-medium text-warm-bone/70 uppercase tracking-widest">
          {title}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-warm-bone/30">
            {claims.filter((c) => c.status === "VERIFIED").length}/
            {claims.length} verified
          </span>
          {open ? (
            <ChevronDown size={14} className="text-warm-bone/30" />
          ) : (
            <ChevronRight size={14} className="text-warm-bone/30" />
          )}
        </div>
      </button>

      {open && (
        <div className="divide-y divide-border-subtle">
          {claims.map((claim, idx) => {
            const cfg = claimConfig[claim.status] ?? claimConfig.UNVERIFIED;
            const Icon = cfg.icon;

            return (
              <div
                key={idx}
                className={`flex items-start gap-3 px-4 py-3 ${cfg.bg}`}
              >
                <Icon
                  size={14}
                  className={`shrink-0 mt-0.5 ${cfg.color}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] text-warm-bone/75 leading-snug">
                    {claim.statement}
                  </p>
                  {claim.evidence && (
                    <p className="mt-1 text-[10px] font-mono text-warm-bone/35 leading-relaxed">
                      {claim.evidence}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-medium ${cfg.border} ${cfg.color} bg-transparent`}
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

export default function ReportPanel({
  caseData,
  onApprove,
  onDecline,
  onRefer,
}: Props) {
  const { report, decision } = caseData;
  const recCfg =
    recommendationColors[decision.recommendation] ?? recommendationColors.REFER_TO_HUMAN;

  const sections: Section[] = [
    {
      title: "Income & Stability",
      claims: report.claims.filter((c) => c.category === "INCOME"),
    },
    {
      title: "Obligation & Repayment",
      claims: report.claims.filter((c) => c.category === "OBLIGATION"),
    },
    {
      title: "Behavioral Signals",
      claims: report.claims.filter((c) => c.category === "BEHAVIOR"),
    },
    {
      title: "Document Integrity",
      claims: report.claims.filter((c) => c.category === "INTEGRITY"),
    },
  ].filter((s) => s.claims.length > 0);

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium">
          Underwriting Dossier
        </h3>
        <span
          className={`rounded border px-2 py-0.5 text-[10px] font-medium ${recCfg.pill}`}
        >
          {decision.recommendation.replace(/_/g, " ")}
        </span>
      </div>

      {/* Summary */}
      {report.summary && (
        <p className="text-xs text-warm-bone/55 leading-relaxed border-l-2 border-amber-warm/40 pl-3">
          {report.summary}
        </p>
      )}

      {/* Adverse reasons */}
      {decision.adverseReasons && decision.adverseReasons.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase tracking-widest text-warm-bone/30 font-medium">
            Adverse Action Reasons
          </p>
          {decision.adverseReasons.map((reason, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-md bg-crimson-warn/5 border border-crimson-warn/15 px-3 py-2"
            >
              <span className="shrink-0 mt-0.5 w-1.5 h-1.5 rounded-full bg-crimson-warn/60" />
              <p className="text-[11px] text-crimson-warn/80 leading-snug">
                {reason}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Claim sections */}
      <div className="space-y-2">
        {sections.map((section) => (
          <AccordionSection
            key={section.title}
            title={section.title}
            claims={section.claims}
            defaultOpen={section.title === "Income & Stability"}
          />
        ))}
      </div>

      {/* Reviewer action buttons */}
      <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
        <p className="text-[10px] text-warm-bone/30 flex-1">
          Human review required — override ML recommendation
        </p>
        <button
          onClick={onRefer}
          className="rounded-lg border border-amber-warm/30 bg-amber-warm/8 px-3 py-1.5 text-[11px] font-medium text-amber-warm hover:bg-amber-warm/15 transition-colors"
        >
          Refer
        </button>
        <button
          onClick={onDecline}
          className="rounded-lg border border-crimson-warn/30 bg-crimson-warn/8 px-3 py-1.5 text-[11px] font-medium text-crimson-warn hover:bg-crimson-warn/15 transition-colors"
        >
          Decline
        </button>
        <button
          onClick={onApprove}
          className="rounded-lg border border-emerald-clean/40 bg-emerald-clean/10 px-3 py-1.5 text-[11px] font-medium text-emerald-clean hover:bg-emerald-clean/18 transition-colors"
        >
          Approve
        </button>
      </div>
    </div>
  );
}

