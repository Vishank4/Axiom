import { useState } from "react";
import type { DocumentField } from "../data/sampleCases";
import { FileText, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface Props {
  documentType: string;
  documentId: string;
  fields: DocumentField[];
  tampered?: boolean;
}

const PAGE_W = 595;
const PAGE_H = 842;

const fieldStatusColors: Record<
  DocumentField["status"],
  { border: string; bg: string; stroke: string; label: string }
> = {
  VERIFIED: {
    border: "border-status-approved",
    bg: "rgba(47, 191, 113, 0.15)",
    stroke: "#2FBF71",
    label: "text-status-approved",
  },
  ANOMALOUS: {
    border: "border-status-declined",
    bg: "rgba(229, 72, 77, 0.18)",
    stroke: "#E5484D",
    label: "text-status-declined",
  },
  UNRESOLVED: {
    border: "border-status-referred",
    bg: "rgba(242, 177, 52, 0.15)",
    stroke: "#F2B134",
    label: "text-status-referred",
  },
};

export default function DocumentViewer({
  documentType,
  documentId,
  fields,
  tampered = false,
}: Props) {
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.0);

  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 space-y-3 shadow-sm">
      {/* Viewport Toolbar */}
      <div className="flex items-center justify-between border-b border-cockpit-line pb-3">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-cockpit-mut" />
          <span className="text-xs font-semibold text-cockpit-text">{documentType.replace(/_/g, " ")}</span>
          <span className="text-[10px] font-mono text-cockpit-mut">{documentId}</span>
        </div>

        <div className="flex items-center gap-2">
          {tampered ? (
            <span className="rounded border border-status-declined/40 bg-status-declined/15 px-2 py-0.5 text-[10px] font-mono font-semibold text-status-declined">
              TAMPERED FILE
            </span>
          ) : (
            <span className="rounded border border-status-approved/40 bg-status-approved/15 px-2 py-0.5 text-[10px] font-mono font-semibold text-status-approved">
              AUTHENTIC METADATA
            </span>
          )}

          <div className="flex items-center gap-1 bg-cockpit-bg rounded border border-cockpit-line px-1">
            <button
              onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))}
              className="p-1 rounded text-cockpit-mut hover:text-cockpit-text transition-colors"
              title="Zoom out"
            >
              <ZoomOut size={12} />
            </button>
            <span className="text-[10px] font-mono text-cockpit-mut w-7 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}
              className="p-1 rounded text-cockpit-mut hover:text-cockpit-text transition-colors"
              title="Zoom in"
            >
              <ZoomIn size={12} />
            </button>
            <button
              onClick={() => setZoom(1.0)}
              className="p-1 rounded text-cockpit-mut hover:text-cockpit-text transition-colors"
              title="Reset fit"
            >
              <Maximize2 size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* SVG Document Viewport - Fit-to-width */}
      <div className="overflow-auto rounded-lg border border-cockpit-line bg-[#111113] max-h-[380px] p-2 dark-scroll">
        <div
          className="relative mx-auto transition-transform duration-200"
          style={{
            width: `${PAGE_W * zoom}px`,
            maxWidth: "100%",
          }}
        >
          <svg
            viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}
            className="w-full h-auto rounded shadow-md"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Paper sheet */}
            <rect width="100%" height="100%" fill="#FBF9F4" rx="3" />

            {/* Header banner */}
            <rect x="25" y="25" width="545" height="55" fill="#EAE5DB" rx="3" />
            <text
              x="297"
              y="58"
              textAnchor="middle"
              fontSize="14"
              fontFamily="Inter, sans-serif"
              fontWeight="700"
              fill="#22211E"
            >
              {documentType.replace(/_/g, " ")} &mdash; VERIFIED TRANSACTION LEDGER
            </text>

            {/* Simulated statement transaction lines */}
            {Array.from({ length: 20 }, (_, i) => (
              <g key={i}>
                <line
                  x1="30"
                  y1={110 + i * 32}
                  x2="565"
                  y2={110 + i * 32}
                  stroke="#E2DDD4"
                  strokeWidth="1"
                />
                <circle cx="40" cy={110 + i * 32 - 10} r="2" fill="#C4BFB4" />
                <rect x="52" y={110 + i * 32 - 14} width="120" height="7" fill="#EAE5DB" rx="2" />
                <rect x="440" y={110 + i * 32 - 14} width="110" height="7" fill="#EAE5DB" rx="2" />
              </g>
            ))}

            {/* Bounding box overlays */}
            {fields.map((field) => {
              const cfg =
                fieldStatusColors[field.status] ?? fieldStatusColors.UNRESOLVED;
              const isHovered = hoveredField === field.fieldId;

              return (
                <g
                  key={field.fieldId}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredField(field.fieldId)}
                  onMouseLeave={() => setHoveredField(null)}
                >
                  <rect
                    x={field.bbox.x}
                    y={field.bbox.y}
                    width={field.bbox.w}
                    height={field.bbox.h}
                    fill={isHovered ? cfg.bg : "rgba(0,0,0,0.03)"}
                    stroke={cfg.stroke}
                    strokeWidth={isHovered ? 2.5 : 1.2}
                    strokeDasharray={isHovered ? "none" : "3,2"}
                    rx={2}
                    className="transition-all duration-150"
                  />
                  <rect
                    x={field.bbox.x}
                    y={Math.max(10, field.bbox.y - 12)}
                    width={field.label.length * 6 + 8}
                    height="11"
                    fill={cfg.stroke}
                    rx="2"
                  />
                  <text
                    x={field.bbox.x + 4}
                    y={Math.max(10, field.bbox.y - 3)}
                    fontSize="7.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    fill="#FFFFFF"
                  >
                    {field.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Extracted Fields Table with Bidirectional Cross-Highlight */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-cockpit-mut px-1">
          <span>EXTRACTED LEDGER FIELDS</span>
          <span>HOVER ROW TO LOCATE BBOX</span>
        </div>

        <div className="rounded-lg border border-cockpit-line overflow-hidden bg-cockpit-bg">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-cockpit-line bg-[#141416] text-[10px] font-mono text-cockpit-mut uppercase tracking-wider">
                <th className="px-3 py-1.5">Field</th>
                <th className="px-3 py-1.5 text-right">Extracted Value</th>
                <th className="px-3 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cockpit-line">
              {fields.map((field) => {
                const cfg =
                  fieldStatusColors[field.status] ?? fieldStatusColors.UNRESOLVED;
                const isHovered = hoveredField === field.fieldId;

                return (
                  <tr
                    key={field.fieldId}
                    className={`cursor-pointer transition-colors duration-100 ${
                      isHovered
                        ? "bg-cockpit-card text-cockpit-text border-l-2 border-l-vermilion"
                        : "hover:bg-cockpit-card/60 text-cockpit-text/80"
                    }`}
                    onMouseEnter={() => setHoveredField(field.fieldId)}
                    onMouseLeave={() => setHoveredField(null)}
                  >
                    <td className="px-3 py-2 font-medium">
                      {field.label}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-cockpit-text">
                      {field.value}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border border-current/30 ${cfg.label}`}>
                        {field.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
