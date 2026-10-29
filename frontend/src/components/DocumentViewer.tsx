import { useState } from "react";
import type { DocumentField } from "../data/sampleCases";
import { FileText, ZoomIn, ZoomOut } from "lucide-react";

interface Props {
  documentType: string;
  documentId: string;
  fields: DocumentField[];
  tampered?: boolean;
}

// Mock page aspect ratio — simulates an A4 PDF page
const PAGE_W = 595;
const PAGE_H = 842;

const fieldStatusColors: Record<
  DocumentField["status"],
  { border: string; bg: string; label: string }
> = {
  VERIFIED: {
    border: "border-emerald-clean",
    bg: "rgba(43,130,91,0.12)",
    label: "text-emerald-clean",
  },
  ANOMALOUS: {
    border: "border-crimson-warn",
    bg: "rgba(184,62,62,0.12)",
    label: "text-crimson-warn",
  },
  UNRESOLVED: {
    border: "border-amber-warm",
    bg: "rgba(217,119,54,0.12)",
    label: "text-amber-warm",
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

  const scaledW = PAGE_W * zoom;
  const scaledH = PAGE_H * zoom;

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-warm-bone/40" />
          <span className="text-xs text-warm-bone/50">{documentType}</span>
          <span className="text-[10px] font-mono text-warm-bone/25">{documentId}</span>
        </div>

        <div className="flex items-center gap-2">
          {tampered && (
            <span className="rounded border border-crimson-warn/30 bg-crimson-warn/10 px-2 py-0.5 text-[10px] font-medium text-crimson-warn">
              TAMPERED
            </span>
          )}
          <button
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
            className="p-1 rounded hover:bg-surface-elevated text-warm-bone/40 hover:text-warm-bone/70 transition-colors"
          >
            <ZoomOut size={13} />
          </button>
          <span className="text-[10px] font-mono text-warm-bone/30 w-8 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(2.0, z + 0.1))}
            className="p-1 rounded hover:bg-surface-elevated text-warm-bone/40 hover:text-warm-bone/70 transition-colors"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      {/* Page viewport */}
      <div className="overflow-auto rounded-lg border border-border-subtle bg-[#1A1917] max-h-[480px]">
        <div
          className="relative mx-auto"
          style={{ width: scaledW, height: scaledH, minWidth: scaledW }}
        >
          {/* Simulated page content — ruled lines */}
          <svg
            width={scaledW}
            height={scaledH}
            className="absolute inset-0"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Page background */}
            <rect width="100%" height="100%" fill="#F5F2EB" rx="2" />

            {/* Header block */}
            <rect x={30 * zoom} y={30 * zoom} width={535 * zoom} height={60 * zoom} fill="#E8E4DC" rx={4 * zoom} />
            <text
              x={297 * zoom}
              y={67 * zoom}
              textAnchor="middle"
              fontSize={16 * zoom}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fill="#3A3630"
            >
              {documentType.replace(/_/g, " ")}
            </text>

            {/* Ruled lines simulating content */}
            {Array.from({ length: 22 }, (_, i) => (
              <line
                key={i}
                x1={30 * zoom}
                y1={(120 + i * 30) * zoom}
                x2={565 * zoom}
                y2={(120 + i * 30) * zoom}
                stroke="#D8D4CC"
                strokeWidth={zoom}
              />
            ))}

            {/* Field bounding boxes */}
            {fields.map((field) => {
              const cfg =
                fieldStatusColors[field.status] ?? fieldStatusColors.UNRESOLVED;
              const isHovered = hoveredField === field.fieldId;
              const x = field.bbox.x * zoom;
              const y = field.bbox.y * zoom;
              const w = field.bbox.w * zoom;
              const h = field.bbox.h * zoom;

              return (
                <g key={field.fieldId}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={cfg.bg}
                    stroke={
                      field.status === "VERIFIED"
                        ? "#2B825B"
                        : field.status === "ANOMALOUS"
                        ? "#B83E3E"
                        : "#D97736"
                    }
                    strokeWidth={isHovered ? 2 * zoom : zoom}
                    rx={2 * zoom}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredField(field.fieldId)}
                    onMouseLeave={() => setHoveredField(null)}
                    opacity={isHovered ? 1 : 0.7}
                  />

                  {/* Field label */}
                  <text
                    x={x + 3 * zoom}
                    y={y + 10 * zoom}
                    fontSize={7 * zoom}
                    fontFamily="JetBrains Mono, monospace"
                    fill={
                      field.status === "VERIFIED"
                        ? "#2B825B"
                        : field.status === "ANOMALOUS"
                        ? "#B83E3E"
                        : "#D97736"
                    }
                    opacity={0.9}
                  >
                    {field.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Field table — syncs with hover */}
      <div className="rounded-lg border border-border-subtle overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-surface-elevated border-b border-border-subtle">
              <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium">
                Field
              </th>
              <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium text-right">
                Extracted Value
              </th>
              <th className="px-3 py-2 text-[9px] uppercase tracking-widest text-warm-bone/30 font-medium text-center">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {fields.map((field) => {
              const cfg =
                fieldStatusColors[field.status] ?? fieldStatusColors.UNRESOLVED;
              const isHovered = hoveredField === field.fieldId;

              return (
                <tr
                  key={field.fieldId}
                  className={`cursor-default transition-colors duration-100 ${
                    isHovered ? "bg-surface-elevated" : "hover:bg-surface-elevated/40"
                  }`}
                  onMouseEnter={() => setHoveredField(field.fieldId)}
                  onMouseLeave={() => setHoveredField(null)}
                >
                  <td className="px-3 py-2 text-[11px] text-warm-bone/55">
                    {field.label}
                  </td>
                  <td className="px-3 py-2 text-right text-[11px] font-mono text-warm-bone/70">
                    {field.value}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-[9px] font-medium ${cfg.label}`}>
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
  );
}

