import type { FraudFlag } from "../data/sampleCases";
import { ShieldAlert, ShieldCheck } from "lucide-react";

interface Props {
  flags: FraudFlag[];
  overallRisk: string;
}

const severityConfig: Record<
  FraudFlag["severity"],
  { border: string; bg: string; label: string; dot: string; text: string }
> = {
  CRITICAL: {
    border: "border-status-declined",
    bg: "bg-status-declined/10",
    label: "bg-status-declined/20 text-status-declined border-status-declined/40",
    dot: "bg-status-declined",
    text: "text-status-declined",
  },
  HIGH: {
    border: "border-status-referred/60",
    bg: "bg-status-referred/10",
    label: "bg-status-referred/20 text-status-referred border-status-referred/40",
    dot: "bg-status-referred",
    text: "text-status-referred",
  },
  MEDIUM: {
    border: "border-cockpit-line",
    bg: "bg-cockpit-bg",
    label: "bg-cockpit-bg text-cockpit-mut border-cockpit-line",
    dot: "bg-cockpit-mut",
    text: "text-cockpit-text/80",
  },
  LOW: {
    border: "border-cockpit-line",
    bg: "bg-cockpit-bg",
    label: "bg-cockpit-bg text-cockpit-mut border-cockpit-line",
    dot: "bg-cockpit-mut/40",
    text: "text-cockpit-mut",
  },
};

const overallRiskStyle: Record<string, string> = {
  CLEAR: "text-status-approved border-status-approved/30 bg-status-approved/10",
  LOW: "text-status-approved border-status-approved/30 bg-status-approved/10",
  MEDIUM: "text-status-referred border-status-referred/30 bg-status-referred/10",
  HIGH: "text-status-referred border-status-referred/30 bg-status-referred/10",
  CRITICAL: "text-status-declined border-status-declined/30 bg-status-declined/10",
  HARD_BLOCK: "text-status-declined border-status-declined/30 bg-status-declined/10",
};

export default function FraudAssessmentPanel({ flags, overallRisk }: Props) {
  const sorted = [...flags].sort((a, b) => {
    const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return (order[a.severity] ?? 99) - (order[b.severity] ?? 99);
  });

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 space-y-3 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cockpit-line pb-2.5">
        <div className="flex items-center gap-2">
          {overallRisk === "CLEAR" || overallRisk === "LOW" ? (
            <ShieldCheck size={15} className="text-status-approved" />
          ) : (
            <ShieldAlert size={15} className="text-status-declined" />
          )}
          <h3 className="text-xs font-mono uppercase tracking-wider text-cockpit-mut">
            Fraud & Forensic Security Gate
          </h3>
        </div>

        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
            overallRiskStyle[overallRisk] ?? "text-cockpit-mut border-cockpit-line"
          }`}
        >
          {overallRisk.replace(/_/g, " ")}
        </span>
      </div>

      {/* Flag cards */}
      {sorted.length === 0 ? (
        <div className="rounded-lg border border-status-approved/30 bg-status-approved/5 p-3 flex items-center justify-between">
          <p className="text-xs text-status-approved font-medium">
            Zero tampering or transaction fraud heuristics triggered.
          </p>
          <span className="text-[10px] font-mono text-status-approved/80">CLEARED</span>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((flag, idx) => {
            const cfg = severityConfig[flag.severity] ?? severityConfig.LOW;
            return (
              <div
                key={idx}
                className={`rounded-lg border p-3 transition-colors ${cfg.border} ${cfg.bg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <span className={`mt-1 shrink-0 w-2 h-2 rounded-full ${cfg.dot}`} />
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold ${cfg.text} leading-snug`}>
                        {flag.ruleId.replace(/_/g, " ")}
                      </p>
                      <p className="text-[11px] text-cockpit-text/80 mt-0.5 leading-snug">
                        {flag.description}
                      </p>
                    </div>
                  </div>

                  <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-mono font-bold ${cfg.label}`}>
                    {flag.severity}
                  </span>
                </div>

                {flag.evidence && (
                  <p className="mt-1.5 pl-4 text-[10px] font-mono text-cockpit-mut leading-relaxed">
                    Evidence: {flag.evidence}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
