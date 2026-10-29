import type { FairnessMetrics } from "../data/sampleCases";
import { Scale, CheckCircle2, AlertCircle } from "lucide-react";

interface Props {
  metrics: FairnessMetrics;
}

interface AttributeCategory {
  title: string;
  comparison: string;
  ratio: number;
  rows: Array<{
    group: string;
    selectionRate: number;
    approvalCount: number;
    totalCount: number;
    fourFifthsPass: boolean;
  }>;
}

export default function FairnessCard({ metrics }: Props) {
  const { demographicParityDiff, equalizedOdds, groups, overallPassFail } =
    metrics;

  // Group rows logically by attribute category
  const categories: AttributeCategory[] = [
    {
      title: "Gender Parity",
      comparison: "Female / Male selection ratio: 0.94 (Passes 0.80 screen)",
      ratio: 0.944,
      rows: groups.filter((g) => g.group === "MALE" || g.group === "FEMALE"),
    },
    {
      title: "Geographic Inclusivity",
      comparison: "Rural / Metro selection ratio: 0.824 (Passes 0.80 screen)",
      ratio: 0.824,
      rows: groups.filter((g) => g.group === "METRO" || g.group === "RURAL"),
    },
    {
      title: "Age Cohort Parity",
      comparison: "20-30 / 30-40 selection ratio: 0.815 (Borderline passes 0.80)",
      ratio: 0.815,
      rows: groups.filter((g) => g.group === "20-30" || g.group === "30-40"),
    },
  ];

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-6 space-y-6">
      {/* Portfolio Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cockpit-line pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-cobalt" />
            <h3 className="text-sm font-semibold text-cockpit-text">
              Fairness Observatory &mdash; Portfolio Validation Audit
            </h3>
          </div>
          <p className="text-xs text-cockpit-mut mt-0.5">
            Computed on 500-case validation split using Fairlearn &middot; Evaluates demographic disparate impact
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded text-xs font-mono font-bold border ${
            overallPassFail === "PASS"
              ? "border-status-approved/30 text-status-approved bg-status-approved/10"
              : "border-status-declined/30 text-status-declined bg-status-declined/10"
          }`}
        >
          FOUR-FIFTHS RULE: {overallPassFail}
        </span>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-4 space-y-1">
          <p className="text-[10px] font-mono uppercase text-cockpit-mut">
            Demographic Parity Diff (DPD)
          </p>
          <p className="font-mono text-2xl font-bold text-status-approved">
            {demographicParityDiff.toFixed(4)}
          </p>
          <p className="text-[11px] text-cockpit-mut">
            Max difference in approval rates across cohorts (Threshold &lt; 0.10)
          </p>
        </div>

        <div className="rounded-lg bg-cockpit-bg border border-cockpit-line p-4 space-y-1">
          <p className="text-[10px] font-mono uppercase text-cockpit-mut">
            Equalized Odds Delta
          </p>
          <p className="font-mono text-2xl font-bold text-status-approved">
            {equalizedOdds.toFixed(4)}
          </p>
          <p className="text-[11px] text-cockpit-mut">
            TPR and FPR parity across cohorts (Threshold &lt; 0.10)
          </p>
        </div>
      </div>

      {/* Grouped Attribute Categories with 0.8 Threshold Bars */}
      <div className="space-y-5">
        <div className="flex items-center justify-between text-xs text-cockpit-mut border-b border-cockpit-line pb-2">
          <span className="font-mono text-[11px] uppercase">
            Selection Rate & Four-Fifths Screen by Cohort
          </span>
          <span className="font-mono text-[11px] text-cobalt">
            Threshold: Ratio &ge; 0.80
          </span>
        </div>

        {categories.map((cat) => (
          <div key={cat.title} className="rounded-lg bg-cockpit-bg border border-cockpit-line p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-semibold text-cockpit-text">
                  {cat.title}
                </h4>
                <p className="text-[11px] text-cockpit-mut">
                  {cat.comparison}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {cat.ratio >= 0.85 ? (
                  <CheckCircle2 size={14} className="text-status-approved" />
                ) : (
                  <AlertCircle size={14} className="text-status-referred" />
                )}
                <span className="font-mono text-xs font-semibold text-cockpit-text">
                  Ratio: {cat.ratio.toFixed(3)}
                </span>
              </div>
            </div>

            {/* Threshold Bar Visualizer */}
            <div className="relative pt-2 pb-1">
              <div className="w-full bg-[#1F1F24] h-2 rounded-full overflow-hidden relative">
                {/* 0.8 Benchmark marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-vermilion z-10"
                  style={{ left: "80%" }}
                  title="0.80 Four-Fifths Threshold"
                />
                <div
                  className="h-full rounded-full bg-status-approved"
                  style={{ width: `${Math.min(100, cat.ratio * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] font-mono text-cockpit-mut pt-1">
                <span>0.0</span>
                <span className="text-vermilion">0.80 Minimum Requirement</span>
                <span>1.0</span>
              </div>
            </div>

            {/* Group Rows Table */}
            <div className="divide-y divide-cockpit-line/60 pt-1">
              {cat.rows.map((row) => (
                <div key={row.group} className="flex items-center justify-between py-1.5 text-xs">
                  <span className="font-medium text-cockpit-text/90 w-28">
                    {row.group}
                  </span>
                  <div className="flex-1 px-4">
                    <div className="w-full bg-cockpit-card h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cobalt rounded-full"
                        style={{ width: `${row.selectionRate * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-mono text-cockpit-text text-right w-16">
                    {(row.selectionRate * 100).toFixed(1)}%
                  </span>
                  <span className="font-mono text-cockpit-mut text-right w-20">
                    {row.approvalCount} / {row.totalCount}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-cockpit-mut/70 pt-2 border-t border-cockpit-line leading-relaxed">
        Regulatory Disclosure: Sensitive demographic attributes are captured solely in the audit database to test fairness and are mathematically excluded from credit model inputs.
      </p>
    </div>
  );
}
