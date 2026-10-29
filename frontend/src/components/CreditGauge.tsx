

interface Props {
  score: number; // 300-900
  conformalLow?: number;
  conformalHigh?: number;
  label?: string;
}

// Map score 300-900 onto arc angle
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
  if (score >= 750) return "#2B825B"; // emerald-clean
  if (score >= 620) return "#D97736"; // amber-warm
  return "#B83E3E"; // crimson-warn
}

export default function CreditGauge({
  score,
  conformalLow,
  conformalHigh,
  label,
}: Props) {
  const clampedScore = Math.max(SCORE_MIN, Math.min(SCORE_MAX, score));
  const needleAngle = scoreToAngle(clampedScore);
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

  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 200 170" className="w-full max-w-[220px]">
        {/* Track */}
        <path
          d={fullArc}
          fill="none"
          stroke="#1E1D1B"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Conformal uncertainty band */}
        {confBand && (
          <path
            d={confBand}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.20"
          />
        )}

        {/* Filled arc */}
        <path
          d={filledArc}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
        <circle cx={cx} cy={cy} r="5" fill={color} />
        <circle cx={cx} cy={cy} r="2.5" fill="#0B0B0C" />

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
        <text
          x={polarToXY(cx, cy, r + 14, ARC_START).x}
          y={polarToXY(cx, cy, r + 14, ARC_START).y}
          textAnchor="middle"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          fill="#918D86"
        >
          300
        </text>
        <text
          x={polarToXY(cx, cy, r + 14, ARC_START + ARC_SWEEP).x}
          y={polarToXY(cx, cy, r + 14, ARC_START + ARC_SWEEP).y}
          textAnchor="middle"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          fill="#918D86"
        >
          900
        </text>

        {/* Conformal range text */}
        {conformalLow != null && conformalHigh != null && (
          <text
            x={cx}
            y={cy + 44}
            textAnchor="middle"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
            fill="#918D86"
          >
            {conformalLow} – {conformalHigh}
          </text>
        )}
      </svg>

      {label && (
        <p className="text-xs text-warm-bone/40 uppercase tracking-widest -mt-1">
          {label}
        </p>
      )}
    </div>
  );
}
