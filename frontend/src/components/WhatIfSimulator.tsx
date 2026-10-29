import { useState, useCallback } from "react";
import type { CaseData } from "../data/sampleCases";

interface Props {
  caseData: CaseData;
}

interface SliderConfig {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  description: string;
}

const SLIDERS: SliderConfig[] = [
  {
    key: "abbDelta",
    label: "Avg Monthly Balance",
    unit: "INR",
    min: -50000,
    max: 200000,
    step: 1000,
    default: 0,
    description: "Change in average monthly balance",
  },
  {
    key: "obligationReduction",
    label: "Obligation Reduction",
    unit: "%",
    min: 0,
    max: 80,
    step: 5,
    default: 0,
    description: "Reduce existing EMI obligations",
  },
  {
    key: "loanAmountDelta",
    label: "Loan Amount Adjustment",
    unit: "INR",
    min: -500000,
    max: 500000,
    step: 10000,
    default: 0,
    description: "Increase or decrease requested loan",
  },
];

function estimateScoreDelta(params: Record<string, number>): number {
  const abbEffect = Math.min(50, (params.abbDelta ?? 0) / 5000);
  const oblEffect = (params.obligationReduction ?? 0) * 0.8;
  const amtEffect = -Math.min(30, (params.loanAmountDelta ?? 0) / 20000);
  return Math.round(abbEffect + oblEffect + amtEffect);
}

export default function WhatIfSimulator({ caseData }: Props) {
  const baseScore = caseData.creditScore;
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(SLIDERS.map((s) => [s.key, s.default]))
  );

  const delta = estimateScoreDelta(values);
  const projectedScore = Math.max(300, Math.min(900, baseScore + delta));
  const deltaColor =
    delta > 0
      ? "text-emerald-clean"
      : delta < 0
      ? "text-crimson-warn"
      : "text-warm-bone/40";

  const handleChange = useCallback(
    (key: string, val: number) => {
      setValues((prev) => ({ ...prev, [key]: val }));
    },
    []
  );

  const handleReset = () => {
    setValues(Object.fromEntries(SLIDERS.map((s) => [s.key, s.default])));
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium">
            What-If Simulator
          </h3>
          <p className="text-[10px] text-warm-bone/25 mt-0.5">
            Counterfactual credit improvement advisory
          </p>
        </div>
        <button
          onClick={handleReset}
          className="text-[10px] text-warm-bone/30 hover:text-warm-bone/60 transition-colors border border-border-subtle rounded px-2 py-1"
        >
          Reset
        </button>
      </div>

      {/* Score counter */}
      <div className="flex items-center gap-4 rounded-xl bg-surface-elevated border border-border-subtle p-4">
        <div className="flex-1">
          <p className="text-[10px] text-warm-bone/35 uppercase tracking-widest mb-1">
            Base Score
          </p>
          <p className="text-2xl font-mono font-bold text-warm-bone/60">
            {baseScore}
          </p>
        </div>

        <div className="text-2xl text-warm-bone/20 font-light select-none">
          {delta >= 0 ? "+" : ""}
        </div>

        <div className="flex-1 text-center">
          <p className="text-[10px] text-warm-bone/35 uppercase tracking-widest mb-1">
            Delta
          </p>
          <p className={`text-2xl font-mono font-bold ${deltaColor} transition-all duration-300`}>
            {delta >= 0 ? "+" : ""}
            {delta}
          </p>
        </div>

        <div className="text-2xl text-warm-bone/20 font-light select-none">=</div>

        <div className="flex-1 text-right">
          <p className="text-[10px] text-warm-bone/35 uppercase tracking-widest mb-1">
            Projected
          </p>
          <p
            className={`text-2xl font-mono font-bold transition-all duration-300 ${
              projectedScore >= 750
                ? "text-emerald-clean"
                : projectedScore >= 620
                ? "text-amber-warm"
                : "text-crimson-warn"
            }`}
          >
            {projectedScore}
          </p>
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-5">
        {SLIDERS.map((slider) => {
          const val = values[slider.key] ?? slider.default;
          const pct =
            ((val - slider.min) / (slider.max - slider.min)) * 100;

          return (
            <div key={slider.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-warm-bone/70">
                    {slider.label}
                  </p>
                  <p className="text-[10px] text-warm-bone/30">
                    {slider.description}
                  </p>
                </div>
                <span className="text-[12px] font-mono text-amber-warm">
                  {val >= 0 && slider.min < 0 ? "+" : ""}
                  {slider.unit === "INR"
                    ? val.toLocaleString("en-IN")
                    : val}
                  {slider.unit === "%" ? "%" : slider.unit === "INR" ? "" : ` ${slider.unit}`}
                </span>
              </div>

              {/* Custom slider track */}
              <div className="relative h-5 flex items-center">
                <div className="absolute w-full h-1.5 rounded-full bg-surface-elevated" />
                <div
                  className="absolute h-1.5 rounded-full bg-amber-warm/60 transition-all duration-100"
                  style={{ width: `${pct}%` }}
                />
                <input
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={val}
                  onChange={(e) =>
                    handleChange(slider.key, Number(e.target.value))
                  }
                  className="absolute w-full h-full opacity-0 cursor-pointer"
                />
                {/* Thumb */}
                <div
                  className="absolute w-4 h-4 rounded-full bg-amber-warm shadow-lg border-2 border-obsidian pointer-events-none transition-all duration-100"
                  style={{ left: `calc(${pct}% - 8px)` }}
                />
              </div>

              <div className="flex justify-between text-[9px] font-mono text-warm-bone/20">
                <span>
                  {slider.unit === "INR"
                    ? slider.min.toLocaleString("en-IN")
                    : slider.min}
                  {slider.unit === "%" ? "%" : ""}
                </span>
                <span>
                  {slider.unit === "INR"
                    ? slider.max.toLocaleString("en-IN")
                    : slider.max}
                  {slider.unit === "%" ? "%" : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Disclaimer */}
      <p className="text-[9px] text-warm-bone/20 leading-relaxed border-t border-border-subtle pt-3">
        Projections are advisory only. Actual credit decisions are made by
        certified underwriters. This simulator does not constitute a credit
        offer or guarantee.
      </p>
    </div>
  );
}

