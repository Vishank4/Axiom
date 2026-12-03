import { useState } from "react";
import type { CaseData } from "../data/sampleCases";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Plus,
  Home,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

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
    color: "text-status-approved",
    dot: "bg-status-approved",
    ring: "ring-status-approved/30",
  },
  DECLINED: {
    icon: XCircle,
    color: "text-status-declined",
    dot: "bg-status-declined",
    ring: "ring-status-declined/30",
  },
  REFERRED: {
    icon: AlertTriangle,
    color: "text-status-referred",
    dot: "bg-status-referred",
    ring: "ring-status-referred/30",
  },
  PENDING: {
    icon: Clock,
    color: "text-cockpit-mut",
    dot: "bg-cockpit-mut",
    ring: "ring-cockpit-mut/30",
  },
  FRAUD_BLOCK: {
    icon: XCircle,
    color: "text-status-declined",
    dot: "bg-status-declined",
    ring: "ring-status-declined/30",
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
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  return (
    <aside
      className={`relative shrink-0 flex flex-col h-full border-r border-cockpit-line bg-cockpit-card transition-all duration-300 ease-in-out z-30 ${
        isExpanded ? "w-64" : "w-16"
      }`}
    >
      {/* Top Brand Header — click to return to AXIOM. Home */}
      <div className="h-14 border-b border-cockpit-line flex items-center justify-between px-3">
        <button
          onClick={onGoHome}
          title="Return to AXIOM. Home"
          className={`flex items-center gap-2.5 min-w-0 group ${isExpanded ? "" : "mx-auto"}`}
        >
          <div className="w-8 h-8 border border-vermilion/80 bg-[#050505] text-[#F0F0F0] flex items-center justify-center font-display font-bold text-xs shrink-0 group-hover:bg-vermilion group-hover:text-[#050505] transition-colors">
            A<span className="text-vermilion group-hover:text-[#050505]">.</span>
          </div>
          {isExpanded && (
            <div className="min-w-0 text-left">
              <p className="text-xs font-bold text-cockpit-text truncate font-display tracking-wider uppercase group-hover:text-vermilion transition-colors">
                AXIOM<span className="text-vermilion">.</span>
              </p>
              <p className="text-[10px] font-mono text-cockpit-mut truncate">
                Home &bull; Queue ({cases.length})
              </p>
            </div>
          )}
        </button>

        {isExpanded && onGoHome && (
          <button
            onClick={onGoHome}
            title="Return to AXIOM. Home"
            className="p-1 text-cockpit-mut hover:text-vermilion transition-colors"
          >
            <Home size={14} />
          </button>
        )}
      </div>

      {/* Collapse / Expand Toggle Tab */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute -right-3 top-16 z-40 w-6 h-6 rounded-full bg-cockpit-card border border-cockpit-line flex items-center justify-center text-cockpit-mut hover:text-cockpit-text shadow-sm transition-colors"
        title={isExpanded ? "Collapse queue rail" : "Expand case drawer"}
      >
        {isExpanded ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
      </button>

      {/* Actions row in expanded mode */}
      {isExpanded && onOpenNewCaseModal && (
        <div className="p-3 border-b border-cockpit-line">
          <button
            onClick={onOpenNewCaseModal}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-vermilion text-white text-xs font-semibold hover:bg-vermilion/90 transition-colors shadow-sm"
          >
            <Plus size={13} />
            <span>Ingest New Case</span>
          </button>
        </div>
      )}

      {/* Case Queue Items */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 dark-scroll">
        {cases.map((c) => {
          const status = c.decision.status as keyof typeof statusConfig;
          const cfg = statusConfig[status] ?? statusConfig.PENDING;
          const isSelected = c.caseId === selectedId;

          const scoreColor =
            c.creditScore >= 750
              ? "text-status-approved"
              : c.creditScore >= 620
              ? "text-status-referred"
              : "text-status-declined";

          if (!isExpanded) {
            // Collapsed Icon Rail Item
            return (
              <button
                key={c.caseId}
                onClick={() => onSelect(c.caseId)}
                title={`${c.applicant.name} (${c.creditScore}) - ${status}`}
                className={`relative w-full aspect-square rounded-xl flex flex-col items-center justify-center transition-all group ${
                  isSelected
                    ? "bg-cockpit-bg border-2 border-vermilion"
                    : "hover:bg-cockpit-bg/60 border border-transparent"
                }`}
              >
                {/* Status Dot */}
                <span
                  className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${cfg.dot} ring-2 ${cfg.ring}`}
                />
                <span className="text-xs font-display font-bold text-cockpit-text group-hover:text-vermilion">
                  {c.applicant.name.charAt(0)}
                </span>
                <span className={`text-[9px] font-mono font-semibold ${scoreColor} mt-0.5`}>
                  {c.creditScore}
                </span>
              </button>
            );
          }

          // Expanded Drawer Item
          return (
            <button
              key={c.caseId}
              onClick={() => onSelect(c.caseId)}
              className={`w-full rounded-xl p-3 text-left transition-all duration-150 border ${
                isSelected
                  ? "bg-cockpit-bg border-vermilion/60 shadow-sm"
                  : "bg-cockpit-card hover:bg-cockpit-bg/60 border-transparent hover:border-cockpit-line"
              }`}
            >
              <div className="flex items-start justify-between gap-1.5 mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`w-2 h-2 rounded-full ${cfg.dot} shrink-0`} />
                  <p className="text-xs font-semibold text-cockpit-text truncate">
                    {c.applicant.name}
                  </p>
                </div>
                <span className={`text-xs font-mono font-bold ${scoreColor}`}>
                  {c.creditScore}
                </span>
              </div>

              <div className="flex items-center justify-between text-[10px] text-cockpit-mut pl-3.5">
                <span className="font-mono bg-cockpit-bg px-1 py-0.5 rounded border border-cockpit-line">
                  {employmentShort[c.applicant.employmentType] ?? c.applicant.employmentType}
                </span>
                <span>{(c.loanAmount / 100000).toFixed(1)}L INR</span>
                <span className={`font-semibold ${cfg.color}`}>
                  {status.replace(/_/g, " ")}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Rail bottom icon / shortcuts hint */}
      {!isExpanded && (
        <div className="p-2 border-t border-cockpit-line text-center">
          {onOpenNewCaseModal && (
            <button
              onClick={onOpenNewCaseModal}
              title="Ingest new application"
              className="w-full aspect-square rounded-lg border border-dashed border-cockpit-line flex items-center justify-center text-cockpit-mut hover:text-cockpit-text hover:border-vermilion transition-colors"
            >
              <Plus size={14} />
            </button>
          )}
          <span className="text-[9px] font-mono text-cockpit-mut/60 block pt-1.5" title="Keyboard navigation: J / K">
            J/K
          </span>
        </div>
      )}
    </aside>
  );
}
