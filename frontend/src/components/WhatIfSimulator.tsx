import { useState, useCallback } from "react";
import type { CaseData } from "../data/sampleCases";
import { Sparkles, RotateCcw, TrendingUp } from "lucide-react";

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
    label: "Average Monthly Balance Change",
    unit: "INR",
    min: -50000,
    max: 150000,
    step: 5000,
    default: 0,
    description: "Sustained increase in 180-day closing balances",
  },
  {
    key: "obligationReduction",
    label: "EMI Obligation Reduction",
    unit: "%",
    min: 0,
    max: 80,
    step: 5,
    default: 0,
    description: "Pay down existing debt to lower debt-to-income ratio",
  },
  {
    key: "loanAmountDelta",
    label: "Requested Loan Sizing",
    unit: "INR",
    min: -200000,
    max: 200000,
    step: 10000,
    default: 0,
    description: "Requesting lower principal reduces debt-service risk",
  },
];

function estimateScoreDelta(params: Record<string, number>): number {
  const abbEffect = Math.min(55, (params.abbDelta ?? 0) / 3500);
  const oblEffect = (params.obligationReduction ?? 0) * 0.95;
  const amtEffect = -Math.min(35, (params.loanAmountDelta ?? 0) / 15000);
  return Math.round(abbEffect + oblEffect + amtEffect);
}

export default function WhatIfSimulator({ caseData }: Props) {
  const baseScore = caseData.creditScore;
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(SLIDERS.map((s) => [s.key, s.default]))
  );

  const delta = estimateScoreDelta(values);
  const projectedScore = Math.max(300, Math.min(900, baseScore + delta));

  const handleChange = useCallback((key: string, val: number) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  }, []);

  const handleApplyPreset = (preset: "cut_emi" | "boost_balance" | "trim_loan") => {
    if (preset === "cut_emi") {
      setValues({ abbDelta: 0, obligationReduction: 30, loanAmountDelta: 0 });
    } else if (preset === "boost_balance") {
      setValues({ abbDelta: 50000, obligationReduction: 10, loanAmountDelta: 0 });
    } else {
      setValues({ abbDelta: 0, obligationReduction: 0, loanAmountDelta: -50000 });
    }
  };

  const handleReset = () => {
    setValues(Object.fromEntries(SLIDERS.map((s) => [s.key, s.default])));
  };

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cockpit-line pb-4">
        <div>
          <h3 className="text-sm font-semibold text-cockpit-text flex items-center gap-2">
            <Sparkles size={15} className="text-vermilion" />
            <span>Counterfactual Advisory Simulator</span>
          </h3>
          <p className="text-xs text-cockpit-mut mt-0.5">
            Evaluate hypothetical cashflow improvements to boost score
          </p>
        </div>

        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-xs font-mono text-cockpit-mut hover:text-cockpit-text px-2 py-1 rounded bg-cockpit-bg border border-cockpit-line transition-colors"
        >
          <RotateCcw size={11} />
          <span>Reset</span>
        </button>
      </div>

      {/* Preset Scenarios (Redesign Guide Mandate) */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase text-cockpit-mut">
          One-Tap Presets
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleApplyPreset("cut_emi")}
            className="text-xs px-3 py-1.5 rounded-lg bg-cockpit-bg border border-cockpit-line hover:border-vermilion/50 text-cockpit-text transition-colors"
          >
            Cut EMIs by 30%
          </button>
          <button
            onClick={() => handleApplyPreset("boost_balance")}
            className="text-xs px-3 py-1.5 rounded-lg bg-cockpit-bg border border-cockpit-line hover:border-vermilion/50 text-cockpit-text transition-colors"
          >
            Raise Avg Balance +50k
          </button>
          <button
            onClick={() => handleApplyPreset("trim_loan")}
            className="text-xs px-3 py-1.5 rounded-lg bg-cockpit-bg border border-cockpit-line hover:border-vermilion/50 text-cockpit-text transition-colors"
          >
            Trim Loan by 50k
          </button>
        </div>
      </div>

      {/* Hero Projected Score Display */}
      <div className="rounded-xl bg-cockpit-bg border border-cockpit-line p-5 flex items-center justify-between shadow-inner">
        <div>
          <span className="text-[11px] font-mono uppercase text-cockpit-mut">
            Current Score
          </span>
          <p className="font-mono text-2xl font-bold text-cockpit-mut">
            {baseScore}
          </p>
        </div>

        <div className="text-center px-4">
          <span className="text-[11px] font-mono uppercase text-cockpit-mut">
            Estimated Impact
          </span>
          <p
            className={`font-mono text-2xl font-bold flex items-center justify-center gap-1 ${
              delta > 0
                ? "text-status-approved"
                : delta < 0
                ? "text-status-declined"
                : "text-cockpit-mut"
            }`}
          >
            {delta > 0 && <TrendingUp size={20} />}
            {delta > 0 ? `+${delta}` : delta} pts
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] font-mono uppercase text-cockpit-mut">
            Projected Score
          </span>
          <p
            className={`font-mono text-3xl font-extrabold ${
              projectedScore >= 750
                ? "text-status-approved"
                : projectedScore >= 620
                ? "text-status-referred"
                : "text-status-declined"
            }`}
          >
            {projectedScore}
          </p>
        </div>
      </div>

      {/* Interactive Sliders */}
      <div className="space-y-4 pt-2">
        {SLIDERS.map((slider) => {
          const val = values[slider.key] ?? slider.default;
          return (
            <div key={slider.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <span className="font-medium text-cockpit-text">
                    {slider.label}
                  </span>
                  <span className="text-cockpit-mut block text-[10px]">
                    {slider.description}
                  </span>
                </div>
                <span className="font-mono font-semibold text-vermilion text-xs">
                  {val > 0 ? "+" : ""}
                  {slider.unit === "INR"
                    ? `INR ${val.toLocaleString("en-IN")}`
                    : `${val}%`}
                </span>
              </div>

              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={val}
                onChange={(e) => handleChange(slider.key, Number(e.target.value))}
                className="w-full accent-vermilion bg-cockpit-bg h-1.5 rounded-lg cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      {/* Slim Persistent Disclaimer */}
      <p className="text-[10px] text-cockpit-mut/70 pt-2 border-t border-cockpit-line">
        Note: Counterfactual projections are advisory and model-inferred. Final lending approval remains subject to human underwriter review.
      </p>
    </div>
  );
}
