import type { FraudFlag } from "../data/sampleCases";

interface Props {
  flags: FraudFlag[];
  overallRisk: string;
}

const severityConfig: Record<
  FraudFlag["severity"],
  { border: string; bg: string; label: string; dot: string; text: string }
> = {
  CRITICAL: {
    border: "border-crimson-warn",
    bg: "bg-crimson-warn/8",
    label: "bg-crimson-warn/20 text-crimson-warn border-crimson-warn/30",
    dot: "bg-crimson-warn",
    text: "text-crimson-warn",
  },
  HIGH: {
    border: "border-amber-warm/70",
    bg: "bg-amber-warm/6",
    label: "bg-amber-warm/15 text-amber-warm border-amber-warm/30",
    dot: "bg-amber-warm",
    text: "text-amber-warm",
  },
  MEDIUM: {
    border: "border-border-subtle",
    bg: "bg-surface-elevated",
    label: "bg-surface-elevated text-warm-bone/50 border-border-subtle",
    dot: "bg-warm-bone/40",
    text: "text-warm-bone/60",
  },
  LOW: {
    border: "border-border-subtle",
    bg: "bg-surface",
    label: "bg-surface text-warm-bone/30 border-border-subtle",
    dot: "bg-warm-bone/20",
    text: "text-warm-bone/40",
  },
};

const overallRiskStyle: Record<string, string> = {
  CLEAR: "text-emerald-clean",
  LOW: "text-emerald-clean",
  MEDIUM: "text-amber-warm",
  HIGH: "text-amber-warm",
  CRITICAL: "text-crimson-warn",
  HARD_BLOCK: "text-crimson-warn",
};

export default function FraudAssessmentPanel({ flags, overallRisk }: Props) {
  const sorted = [...flags].sort((a, b) => {
    const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return (order[a.severity] ?? 99) - (order[b.severity] ?? 99);
  });

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium">
          Fraud Assessment
        </h3>
        <span
          className={`text-xs font-mono font-semibold ${
            overallRiskStyle[overallRisk] ?? "text-warm-bone/50"
          }`}
        >
          {overallRisk.replace(/_/g, " ")}
        </span>
      </div>

      {/* Flags */}
      {sorted.length === 0 ? (
        <div className="rounded-lg border border-emerald-clean/20 bg-emerald-clean/5 p-3">
          <p className="text-xs text-emerald-clean">No fraud signals detected.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((flag, idx) => {
            const cfg = severityConfig[flag.severity] ?? severityConfig.LOW;
            return (
              <div
                key={idx}
                className={`rounded-lg border p-3 transition-all duration-200 ${cfg.border} ${cfg.bg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    {/* Severity dot */}
                    <span
                      className={`mt-1 shrink-0 w-2 h-2 rounded-full ${cfg.dot}`}
                    />

                    <div className="min-w-0">
                      <p className={`text-xs font-medium ${cfg.text} leading-snug`}>
                        {flag.ruleId.replace(/_/g, " ")}
                      </p>
                      <p className="text-[11px] text-warm-bone/45 mt-0.5 leading-snug">
                        {flag.description}
                      </p>
                    </div>
                  </div>

                  {/* Severity badge */}
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${cfg.label}`}
                  >
                    {flag.severity}
                  </span>
                </div>

                {/* Evidence */}
                {flag.evidence && (
                  <p className="mt-2 pl-4 text-[10px] font-mono text-warm-bone/30 leading-relaxed">
                    {typeof flag.evidence === "string"
                      ? flag.evidence
                      : JSON.stringify(flag.evidence)}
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

