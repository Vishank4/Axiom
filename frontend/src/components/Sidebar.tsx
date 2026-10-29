import type { CaseData } from "../data/sampleCases";
import { Clock, CheckCircle, XCircle, AlertTriangle, Users, Plus, Home } from "lucide-react";

interface Props {
  cases: CaseData[];
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenNewCaseModal?: () => void;
  onGoHome?: () => void;
}

const statusConfig = {
  APPROVED: {
    icon: CheckCircle,
    color: "text-emerald-clean",
    bg: "bg-emerald-clean/10",
    border: "border-emerald-clean/20",
    dot: "bg-emerald-clean",
  },
  DECLINED: {
    icon: XCircle,
    color: "text-crimson-warn",
    bg: "bg-crimson-warn/10",
    border: "border-crimson-warn/20",
    dot: "bg-crimson-warn",
  },
  REFERRED: {
    icon: AlertTriangle,
    color: "text-amber-warm",
    bg: "bg-amber-warm/10",
    border: "border-amber-warm/20",
    dot: "bg-amber-warm",
  },
  PENDING: {
    icon: Clock,
    color: "text-warm-bone/40",
    bg: "bg-surface-elevated",
    border: "border-border-subtle",
    dot: "bg-warm-bone/30",
  },
  FRAUD_BLOCK: {
    icon: XCircle,
    color: "text-crimson-warn",
    bg: "bg-crimson-warn/10",
    border: "border-crimson-warn/20",
    dot: "bg-crimson-warn",
  },
};

const employmentShort: Record<string, string> = {
  SALARIED: "SAL",
  GIG_WORKER: "GIG",
  MICRO_VENDOR: "MV",
  SELF_EMPLOYED: "SE",
  AGRICULTURALIST: "AGR",
};

export default function Sidebar({
  cases,
  selectedId,
  onSelect,
  onOpenNewCaseModal,
  onGoHome,
}: Props) {
  return (
    <aside className="w-64 shrink-0 flex flex-col h-full border-r border-border-subtle bg-surface overflow-hidden">
      {/* Logo / Brand & Home toggle */}
      <div className="px-4 py-4 border-b border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-warm/20 border border-amber-warm/30 flex items-center justify-center">
            <span className="text-amber-warm text-xs font-bold font-mono">U</span>
          </div>
          <div>
            <p className="text-warm-bone text-sm font-semibold leading-tight">
              UnderwriterOS
            </p>
            <p className="text-[9px] text-warm-bone/30 leading-tight">
              Agentic Platform
            </p>
          </div>
        </div>

        {onGoHome && (
          <button
            onClick={onGoHome}
            title="Return to Platform Overview"
            className="p-1.5 rounded-lg border border-border-subtle bg-surface-elevated/70 text-warm-bone/50 hover:text-warm-bone hover:border-border-subtle/80 transition-colors"
          >
            <Home size={13} />
          </button>
        )}
      </div>

      {/* Queue header with New Case trigger */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Users size={11} className="text-warm-bone/30" />
          <span className="text-[10px] uppercase tracking-widest text-warm-bone/30 font-medium">
            Case Queue
          </span>
          <span className="rounded-full bg-amber-warm/15 border border-amber-warm/20 text-amber-warm text-[9px] font-mono px-1.5 py-0.5 ml-1">
            {cases.length}
          </span>
        </div>

        {onOpenNewCaseModal && (
          <button
            onClick={onOpenNewCaseModal}
            className="flex items-center gap-1 text-[10px] font-medium text-amber-warm hover:text-[#E89552] transition-colors py-0.5 px-1.5 rounded bg-amber-warm/10 border border-amber-warm/25"
          >
            <Plus size={11} />
            <span>Ingest</span>
          </button>
        )}
      </div>

      {/* Case list */}
      <div className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2">
        {cases.map((c) => {
          const status = c.decision.status as keyof typeof statusConfig;
          const cfg = statusConfig[status] ?? statusConfig.PENDING;
          const Icon = cfg.icon;
          const isSelected = c.caseId === selectedId;

          const scoreColor =
            c.creditScore >= 750
              ? "text-emerald-clean"
              : c.creditScore >= 620
              ? "text-amber-warm"
              : "text-crimson-warn";

          return (
            <button
              key={c.caseId}
              onClick={() => onSelect(c.caseId)}
              className={`w-full rounded-lg px-3 py-3 text-left transition-all duration-150 group
                ${
                  isSelected
                    ? "bg-surface-elevated border border-amber-warm/20"
                    : "hover:bg-surface-elevated/60 border border-transparent"
                }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {/* Status dot */}
                  <span
                    className={`shrink-0 w-1.5 h-1.5 rounded-full mt-0.5 ${cfg.dot}`}
                  />
                  <p className="text-[12px] font-medium text-warm-bone/80 truncate">
                    {c.applicant.name}
                  </p>
                </div>

                {/* Score badge */}
                <span className={`shrink-0 text-[11px] font-mono font-semibold ${scoreColor}`}>
                  {c.creditScore}
                </span>
              </div>

              <div className="flex items-center justify-between pl-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-mono text-warm-bone/25 rounded bg-surface-elevated px-1 py-0.5">
                    {employmentShort[c.applicant.employmentType] ?? "?"}
                  </span>
                  <span className="text-[9px] text-warm-bone/30">
                    {(c.loanAmount / 100000).toFixed(1)}L
                  </span>
                </div>

                <div className={`flex items-center gap-1 ${cfg.color}`}>
                  <Icon size={10} />
                  <span className="text-[9px] font-medium">
                    {status.replace(/_/g, " ")}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-border-subtle">
        <p className="text-[9px] text-warm-bone/20 leading-relaxed">
          Human-in-the-loop review required for all decisions. Not an
          autonomous credit system.
        </p>
      </div>
    </aside>
  );
}
