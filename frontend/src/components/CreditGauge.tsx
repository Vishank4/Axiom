import { useEffect, useState } from "react";

interface Props {
  score: number; // 300-900
  conformalLow?: number;
  conformalHigh?: number;
  label?: string;
  compact?: boolean;
}

const SCORE_MIN = 300;
const SCORE_MAX = 900;
const ARC_START = 215; // degrees, bottom-left
const ARC_SWEEP = 270; // total sweep

function scoreToAngle(score: number): number {
  const t = (score - SCORE_MIN) / (SCORE_MAX - SCORE_MIN);
  return ARC_START + t * ARC_SWEEP;
}

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToXY(cx, cy, r, startAngle);
  const end = polarToXY(cx, cy, r, endAngle);
  const sweep = ((endAngle - startAngle + 360) % 360) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${sweep} 1 ${end.x} ${end.y}`;
}

function scoreColor(score: number): string {
  if (score >= 750) return "#2FBF71"; // Approved green
  if (score >= 620) return "#F2B134"; // Referred amber
  return "#E5484D"; // Declined red
}

export default function CreditGauge({
  score,
  conformalLow,
  conformalHigh,
  label,
  compact = false,
}: Props) {
  const clampedScore = Math.max(SCORE_MIN, Math.min(SCORE_MAX, score));
  const [animatedScore, setAnimatedScore] = useState(SCORE_MIN);

  useEffect(() => {
    let startTime: number | null = null;
    const duration = 500;
    const from = SCORE_MIN;
    const to = clampedScore;
    let rafId = 0;

    const step = (ts: number) => {
      if (startTime === null) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [clampedScore]);

  const needleAngle = scoreToAngle(animatedScore);
  const cx = 100;
  const cy = 100;
  const r = 72;
  const color = scoreColor(clampedScore);

  // Full arc track
  const fullArc = buildArc(cx, cy, r, ARC_START, ARC_START + ARC_SWEEP);
  // Filled arc up to score
  const filledArc = buildArc(cx, cy, r, ARC_START, needleAngle);

  // Conformal band
  const confLowAngle =
    conformalLow != null ? scoreToAngle(conformalLow) : null;
  const confHighAngle =
    conformalHigh != null ? scoreToAngle(conformalHigh) : null;
  const confBand =
    confLowAngle != null && confHighAngle != null
      ? buildArc(cx, cy, r, confLowAngle, confHighAngle)
      : null;

  // Needle tip
  const needleTip = polarToXY(cx, cy, r - 6, needleAngle);

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 200 170" className="w-20 h-auto">
          <path d={fullArc} fill="none" stroke="#2A2A2E" strokeWidth="12" strokeLinecap="round" />
          {confBand && (
            <path d={confBand} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" opacity="0.25" />
          )}
          <path d={filledArc} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="6" fill={color} />
          <circle cx={cx} cy={cy} r="3" fill="#0E0E0C" />
          <line x1={cx} y1={cy} x2={needleTip.x} y2={needleTip.y} stroke={color} strokeWidth="3" strokeLinecap="round" />
        </svg>

        <div>
          <span className="text-[10px] font-mono uppercase text-cockpit-mut block">
            {label ?? "Calibrated Score"}
          </span>
          <p className="font-mono text-xl font-bold leading-none mt-0.5 tabular-nums" style={{ color }}>
            {animatedScore}
          </p>
          {conformalLow != null && conformalHigh != null && (
            <p className="text-[9px] font-mono text-cockpit-mut mt-1">
              90% CI: {conformalLow} - {conformalHigh}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 170" className="w-full max-w-[200px]">
        {/* Track */}
        <path d={fullArc} fill="none" stroke="#2A2A2E" strokeWidth="10" strokeLinecap="round" />

        {/* Conformal uncertainty band */}
        {confBand && (
          <path d={confBand} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" opacity="0.2" />
        )}

        {/* Filled arc */}
        <path d={filledArc} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="5" fill={color} />
        <circle cx={cx} cy={cy} r="2.5" fill="#0E0E0C" />

        {/* Score label */}
        <text
          x={cx}
          y={cy + 26}
          textAnchor="middle"
          fontSize="28"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
          fill={color}
        >
          {clampedScore}
        </text>

        {/* Range labels */}
        <text x={polarToXY(cx, cy, r + 14, ARC_START).x} y={polarToXY(cx, cy, r + 14, ARC_START).y} textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#A7A59D">
          300
        </text>
        <text x={polarToXY(cx, cy, r + 14, ARC_START + ARC_SWEEP).x} y={polarToXY(cx, cy, r + 14, ARC_START + ARC_SWEEP).y} textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#A7A59D">
          900
        </text>

        {conformalLow != null && conformalHigh != null && (
          <text x={cx} y={cy + 42} textAnchor="middle" fontSize="8" fontFamily="JetBrains Mono, monospace" fill="#A7A59D">
            CI: {conformalLow} &ndash; {conformalHigh}
          </text>
        )}
      </svg>

      {label && (
        <p className="text-[10px] font-mono text-cockpit-mut uppercase tracking-wider">
          {label}
        </p>
      )}
    </div>
  );
}
