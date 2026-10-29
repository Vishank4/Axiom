import type { SHAPEntry } from "../data/sampleCases";

interface Props {
  entries: SHAPEntry[];
  maxVisible?: number;
}

const featureLabel: Record<string, string> = {
  avg_monthly_balance: "Avg Monthly Balance",
  income_stability_index: "Income Stability",
  monthly_obligation_ratio: "Obligation Ratio",
  balance_volatility: "Balance Volatility",
  emi_like_regularity: "EMI Regularity",
  round_trip_transfer_ratio: "Round-Trip Transfers",
  unusual_hour_txn_count: "Off-Hours Transactions",
  cash_withdrawal_ratio: "Cash Withdrawal Ratio",
  max_single_credit: "Max Single Credit",
  credit_debit_ratio: "Credit/Debit Ratio",
  balance_trend_slope: "Balance Trend",
  avg_txn_size: "Avg Transaction Size",
  txn_frequency: "Transaction Frequency",
  salary_credit_regularity: "Salary Regularity",
  large_debit_spike_ratio: "Large Debit Spikes",
  declared_income_discrepancy: "Income Discrepancy",
};

export default function SHAPWaterfall({ entries, maxVisible = 8 }: Props) {
  if (!entries || entries.length === 0) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface p-5">
        <p className="text-warm-bone/40 text-sm">No SHAP data available.</p>
      </div>
    );
  }

  // Sort by absolute value descending, take top N
  const sorted = [...entries]
    .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
    .slice(0, maxVisible);

  const maxAbs = Math.max(...sorted.map((e) => Math.abs(e.shap_value)), 0.001);

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium">
          Feature Attribution
        </h3>
        <div className="flex items-center gap-3">
          <Legend color="#2B825B" label="Improves" />
          <Legend color="#B83E3E" label="Worsens" />
        </div>
      </div>

      <div className="space-y-2">
        {sorted.map((entry) => {
          const pct = (Math.abs(entry.shap_value) / maxAbs) * 100;
          const positive = entry.shap_value > 0;
          // Positive SHAP = pushes toward approval = IMPROVES (green)
          // Negative SHAP = pushes toward decline = WORSENS (red)
          const barColor = positive ? "#2B825B" : "#B83E3E";
          const label =
            featureLabel[entry.feature] ?? entry.feature.replace(/_/g, " ");

          return (
            <div key={entry.feature} className="group">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="w-40 shrink-0 text-[11px] text-warm-bone/60 truncate group-hover:text-warm-bone/90 transition-colors">
                  {label}
                </span>

                {/* Bar container */}
                <div className="flex-1 h-5 rounded bg-surface-elevated overflow-hidden relative">
                  <div
                    className="absolute top-0 h-full rounded transition-all duration-500 ease-out"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: barColor,
                      opacity: 0.85,
                    }}
                  />
                  {/* Feature value label inside bar */}
                  <span className="absolute inset-0 flex items-center px-2 text-[10px] font-mono text-white/70">
                    {entry.feature_value != null
                      ? typeof entry.feature_value === "number"
                        ? entry.feature_value.toFixed(3)
                        : entry.feature_value
                      : ""}
                  </span>
                </div>

                {/* SHAP value */}
                <span
                  className="w-14 shrink-0 text-right text-[11px] font-mono"
                  style={{ color: barColor }}
                >
                  {entry.shap_value > 0 ? "+" : ""}
                  {entry.shap_value.toFixed(4)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {entries.length > maxVisible && (
        <p className="text-[10px] text-warm-bone/30 pt-1">
          + {entries.length - maxVisible} more features hidden
        </p>
      )}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className="inline-block w-2.5 h-2.5 rounded-sm"
        style={{ backgroundColor: color, opacity: 0.85 }}
      />
      <span className="text-[10px] text-warm-bone/40">{label}</span>
    </div>
  );
}

