import type { FairnessMetrics } from "../data/sampleCases";
import { CheckCircle, XCircle } from "lucide-react";

interface Props {
  metrics: FairnessMetrics;
}

export default function FairnessCard({ metrics }: Props) {
  const { demographicParityDiff, equalizedOdds, groups, overallPassFail } =
    metrics;

  const passBadge =
    overallPassFail === "PASS"
      ? "border-emerald-clean/30 bg-emerald-clean/10 text-emerald-clean"
      : "border-crimson-warn/30 bg-crimson-warn/10 text-crimson-warn";

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium">
          Fairness Observatory
        </h3>
        <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${passBadge}`}>
          {overallPassFail}
        </span>
      </div>

      {/* Top-level metric pills */}
      <div className="grid grid-cols-2 gap-3">
        <MetricPill
          label="Demographic Parity Diff"
          value={demographicParityDiff.toFixed(4)}
          threshold={0.1}
          lowerIsBetter
        />
        <MetricPill
          label="Equalized Odds Delta"
          value={equalizedOdds.toFixed(4)}
          threshold={0.1}
          lowerIsBetter
        />
      </div>

      {/* Four-Fifths Rule Table */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-warm-bone/30 font-medium mb-2">
          Four-Fifths Rule — Group Selection Rates
        </p>

        <div className="rounded-lg border border-border-subtle overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-elevated border-b border-border-subtle">
                <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium">
                  Group
                </th>
                <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium text-right">
                  Rate
                </th>
                <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium text-right">
                  n / N
                </th>
                <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium text-center">
                  4/5 Rule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {groups.map((row) => (
                <tr
                  key={row.group}
                  className="hover:bg-surface-elevated/50 transition-colors"
                >
                  <td className="px-3 py-2.5 text-xs text-warm-bone/65">
                    {row.group}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Mini bar */}
                      <div className="w-16 h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.fourFifthsPass
                              ? "bg-emerald-clean/60"
                              : "bg-crimson-warn/60"
                          }`}
                          style={{ width: `${row.selectionRate * 100}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-warm-bone/60 w-10 text-right">
                        {(row.selectionRate * 100).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right text-[11px] font-mono text-warm-bone/35">
                    {row.approvalCount}/{row.totalCount}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    {row.fourFifthsPass ? (
                      <CheckCircle size={13} className="inline text-emerald-clean" />
                    ) : (
                      <XCircle size={13} className="inline text-crimson-warn" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer note */}
      <p className="text-[9px] text-warm-bone/20 leading-relaxed">
        Computed via Fairlearn. Four-Fifths Rule: a group's selection rate must
        be at least 80% of the highest group's rate. DPD threshold: 0.10.
        Demographic data is used solely for bias auditing — not as a credit input.
      </p>
    </div>
  );
}

function MetricPill({
  label,
  value,
  threshold,
  lowerIsBetter,
}: {
  label: string;
  value: string;
  threshold: number;
  lowerIsBetter?: boolean;
}) {
  const numericVal = parseFloat(value);
  const passing = lowerIsBetter
    ? numericVal <= threshold
    : numericVal >= threshold;

  return (
    <div
      className={`rounded-lg border p-3 ${
        passing
          ? "border-emerald-clean/20 bg-emerald-clean/5"
          : "border-crimson-warn/20 bg-crimson-warn/5"
      }`}
    >
      <p className="text-[9px] uppercase tracking-widest text-warm-bone/35 mb-1">
        {label}
      </p>
      <p
        className={`text-base font-mono font-bold ${
          passing ? "text-emerald-clean" : "text-crimson-warn"
        }`}
      >
        {value}
      </p>
      <p className="text-[9px] text-warm-bone/25 mt-0.5">
        threshold {lowerIsBetter ? "<" : ">"} {threshold}
      </p>
    </div>
  );
}

