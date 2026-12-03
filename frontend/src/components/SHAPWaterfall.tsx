import { useEffect, useState } from "react";
import type { SHAPEntry } from "../data/sampleCases";

interface Props {
  entries: SHAPEntry[];
  maxVisible?: number;
  decodeMode?: boolean;
}

const featureLabel: Record<string, string> = {
  avg_monthly_balance: "Avg Monthly Balance",
  income_stability_index: "Income Stability Index",
  monthly_obligation_ratio: "Debt-to-Income Obligation",
  balance_volatility: "Daily Balance Volatility",
  emi_like_regularity: "EMI Regularity Score",
  round_trip_transfer_ratio: "Round-Trip Circular Ratio",
  unusual_hour_txn_count: "Off-Hours Transactions",
  cash_withdrawal_ratio: "Cash Withdrawal Share",
  credit_debit_ratio: "Credit / Debit Ratio",
  salary_credit_regularity: "Salary Arrival Regularity",
  declared_income_discrepancy: "Income Discrepancy",
  turnover_coverage_ratio: "Turnover Coverage Ratio",
};

const plainFeatureLabel: Record<string, string> = {
  avg_monthly_balance: "Average Cash Kept in Bank",
  income_stability_index: "How Steady Monthly Pay Is",
  monthly_obligation_ratio: "Monthly Loan EMI vs Income",
  balance_volatility: "Day-to-Day Balance Swings",
  emi_like_regularity: "On-Time Recurring Payments",
  round_trip_transfer_ratio: "Back-and-Forth Fake Transfers",
  unusual_hour_txn_count: "Late-Night Transfers",
  cash_withdrawal_ratio: "Cash Withdrawal Share",
  credit_debit_ratio: "Money In vs Money Out",
  salary_credit_regularity: "Consistent Payday Timing",
  declared_income_discrepancy: "Stated vs Actual Income Gap",
  turnover_coverage_ratio: "Verified Inflow vs Loan Size",
};

export default function SHAPWaterfall({ entries, maxVisible = 6, decodeMode = false }: Props) {
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    setBarsReady(false);
    const id = requestAnimationFrame(() => setBarsReady(true));
    return () => cancelAnimationFrame(id);
  }, [entries]);

  if (!entries || entries.length === 0) {
    return (
      <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4">
        <p className="text-cockpit-mut text-xs">No SHAP attribution data available.</p>
      </div>
    );
  }

  // Sort by absolute value descending, take top N
  const sorted = [...entries]
    .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
    .slice(0, maxVisible);

  const maxAbs = Math.max(...sorted.map((e) => Math.abs(e.shap_value)), 0.001);

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between border-b border-cockpit-line pb-2.5">
        <div>
          <h3 className="text-xs font-mono uppercase tracking-wider text-cockpit-mut">
            {decodeMode ? "What Helped vs. Hurt the Score" : "Causal SHAP Feature Attribution"}
          </h3>
          <p className="text-[10px] text-cockpit-mut mt-0.5">
            {decodeMode
              ? "Plain English: green bars raise the score, red bars lower it"
              : "Marginal log-odds contribution to credit score"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Legend color="#2FBF71" label="Improves Credit" />
          <Legend color="#E5484D" label="Worsens Credit" />
        </div>
      </div>

      <div className="space-y-2 pt-1">
        {sorted.map((entry) => {
          const pct = (Math.abs(entry.shap_value) / maxAbs) * 100;
          const positive = entry.shap_value > 0;
          const barColor = positive ? "#2FBF71" : "#E5484D";
          const label = decodeMode
            ? (plainFeatureLabel[entry.feature] ?? featureLabel[entry.feature] ?? entry.feature.replace(/_/g, " "))
            : (featureLabel[entry.feature] ?? entry.feature.replace(/_/g, " "));

          return (
            <div key={entry.feature} className="group text-xs">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="w-36 shrink-0 text-[11px] text-cockpit-text/80 truncate group-hover:text-cockpit-text transition-colors">
                  {label}
                </span>

                {/* Bar container */}
                <div className="flex-1 h-4 rounded bg-cockpit-bg overflow-hidden relative border border-cockpit-line">
                  <div
                    className="absolute top-0 h-full rounded transition-all duration-500 ease-out"
                    style={{
                      width: barsReady ? `${pct}%` : "0%",
                      backgroundColor: barColor,
                      opacity: 0.85,
                    }}
                  />
                  <span className="absolute inset-0 flex items-center px-1.5 text-[9px] font-mono text-white/90">
                    {entry.feature_value != null
                      ? typeof entry.feature_value === "number"
                        ? entry.feature_value.toFixed(2)
                        : entry.feature_value
                      : ""}
                  </span>
                </div>

                {/* SHAP value delta */}
                <span
                  className="w-14 shrink-0 text-right text-[11px] font-mono font-semibold"
                  style={{ color: barColor }}
                >
                  {entry.shap_value > 0 ? "+" : ""}
                  {entry.shap_value.toFixed(3)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className="inline-block w-2 h-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-[10px] font-mono text-cockpit-mut">{label}</span>
    </div>
  );
}
