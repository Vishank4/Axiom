import { useState, useEffect } from "react";
import type { DocumentField, DocumentItem } from "../data/sampleCases";
import { FileText, ZoomIn, ZoomOut, Maximize2, Layers } from "lucide-react";

interface Props {
  documentType: string;
  documentId: string;
  fields: DocumentField[];
  tampered?: boolean;
  imageUrl?: string;
  documents?: DocumentItem[];
  isFocused?: boolean;
  onToggleFocus?: () => void;
}

const PAGE_W = 595;
const PAGE_H = 842;

const fieldStatusColors: Record<
  DocumentField["status"],
  { border: string; bg: string; stroke: string; label: string }
> = {
  VERIFIED: {
    border: "border-status-approved",
    bg: "rgba(47, 191, 113, 0.22)",
    stroke: "#2FBF71",
    label: "text-status-approved",
  },
  ANOMALOUS: {
    border: "border-status-declined",
    bg: "rgba(229, 72, 77, 0.25)",
    stroke: "#E5484D",
    label: "text-status-declined",
  },
  UNRESOLVED: {
    border: "border-status-referred",
    bg: "rgba(242, 177, 52, 0.22)",
    stroke: "#F2B134",
    label: "text-status-referred",
  },
};

export default function DocumentViewer({
  documentType,
  documentId,
  fields,
  tampered = false,
  imageUrl,
  documents,
  isFocused = false,
  onToggleFocus,
}: Props) {
  const [activeDocIndex, setActiveDocIndex] = useState(0);
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.0);
  const [showAllEntities, setShowAllEntities] = useState(false);
  const [imgNaturalDims, setImgNaturalDims] = useState<{ w: number; h: number }>({
    w: PAGE_W,
    h: PAGE_H,
  });

  // Active document resolution (supports single doc or multi-doc evidence gallery)
  const activeDoc =
    documents && documents.length > 0 && documents[activeDocIndex]
      ? documents[activeDocIndex]
      : {
          documentType,
          documentId,
          fields,
          tampered,
          imageUrl,
          filename: undefined,
          totalAmount: undefined,
        };

  const currentImageUrl = activeDoc.imageUrl || imageUrl;
  const currentFields = activeDoc.fields || fields;
  const currentDocType = activeDoc.documentType || documentType;
  const currentDocId = activeDoc.documentId || documentId;
  const currentTampered = activeDoc.tampered ?? tampered;

  const [viewMode, setViewMode] = useState<"scan" | "schema">(currentImageUrl ? "scan" : "schema");

  useEffect(() => {
    if (currentImageUrl) {
      setViewMode("scan");
    }
  }, [currentImageUrl, activeDocIndex]);

  return (
    <div className="relative border border-cockpit-line bg-cockpit-card p-4 space-y-3">
      {/* Sharp Corner L-Brackets */}
      <span className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t border-l border-vermilion" />
      <span className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t border-r border-vermilion" />
      <span className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b border-l border-vermilion" />
      <span className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b border-r border-vermilion" />
      {/* Multi-Document Gallery Selector Tabs (when multiple files are uploaded) */}
      {documents && documents.length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-cockpit-bg/80 p-2.5 rounded-lg border border-cockpit-line gap-2">
          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono text-cockpit-mut uppercase tracking-wider">
            <Layers size={13} className="text-vermilion" />
            <span>Evidence Bundle ({documents.length} Docs):</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto dark-scroll py-0.5">
            {documents.map((doc, idx) => {
              const isActive = activeDocIndex === idx;
              return (
                <button
                  key={doc.documentId || idx}
                  onClick={() => {
                    setActiveDocIndex(idx);
                    setHoveredField(null);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-all shrink-0 ${
                    isActive
                      ? "bg-vermilion text-white font-semibold shadow-xs"
                      : "bg-cockpit-card text-cockpit-mut hover:text-cockpit-text border border-cockpit-line"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">#{idx + 1}</span>
                  <span className="max-w-[120px] truncate">
                    {doc.filename || doc.documentType.replace(/_/g, " ")}
                  </span>
                  {doc.totalAmount !== undefined && (
                    <span className={`font-mono text-[10px] px-1 py-0.2 rounded ${isActive ? "bg-white/20 text-white" : "text-emerald-400"}`}>
                      ₹{doc.totalAmount.toLocaleString("en-IN")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Viewport Toolbar */}
      <div className="flex items-center justify-between border-b border-cockpit-line pb-3">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-cockpit-mut" />
          <span className="text-xs font-semibold text-cockpit-text">{currentDocType.replace(/_/g, " ")}</span>
          <span className="text-[10px] font-mono text-cockpit-mut">{currentDocId}</span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleFocus && (
            <button
              onClick={onToggleFocus}
              title={isFocused ? "Exit focus split" : "Expand document viewport"}
              className={`border px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors ${
                isFocused
                  ? "border-vermilion bg-vermilion text-[#050505] font-bold"
                  : "border-cockpit-line text-cockpit-mut hover:text-cockpit-text hover:border-cockpit-text/40"
              }`}
            >
              {isFocused ? "Split View" : "Focus"}
            </button>
          )}
          {currentTampered ? (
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

      {/* Main Document Viewport */}
      <div className="overflow-auto rounded-lg border border-cockpit-line bg-[#111113] max-h-[420px] p-2 dark-scroll">
        <div
          className="relative mx-auto transition-transform duration-200"
          style={{
            width: `${PAGE_W * zoom}px`,
            maxWidth: "100%",
          }}
        >
          {viewMode === "scan" && currentImageUrl ? (
            /* Real Uploaded Document / Receipt / Statement View */
            <div className="relative rounded overflow-hidden shadow-lg border border-cockpit-line bg-black">
              {currentImageUrl.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={`${currentImageUrl}#toolbar=0`}
                  className="w-full h-[520px] rounded border-0"
                  title="PDF Statement Viewer"
                />
              ) : (
                <>
                  <img
                    src={currentImageUrl}
                    alt={currentDocType}
                    onLoad={(e) => {
                      const nw = e.currentTarget.naturalWidth;
                      const nh = e.currentTarget.naturalHeight;
                      if (nw > 0 && nh > 0) {
                        setImgNaturalDims({ w: nw, h: nh });
                      }
                    }}
                    className="w-full h-auto object-contain block select-none pointer-events-none"
                  />

                  {/* Bounding box overlays aligned to actual image pixel dimensions */}
                  <svg
                    viewBox={`0 0 ${imgNaturalDims.w} ${imgNaturalDims.h}`}
                    className="absolute inset-0 w-full h-full pointer-events-auto"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {currentFields
                      .filter((f) => f.bbox && f.bbox.w > 0 && f.bbox.h > 0)
                      .map((field) => {
                      const cfg = fieldStatusColors[field.status] ?? fieldStatusColors.UNRESOLVED;
                      const isHovered = hoveredField === field.fieldId;
                      const labelScale = Math.max(1, imgNaturalDims.w / 600);
                      const fontSize = Math.round(9 * labelScale);
                      const pillH = Math.round(14 * labelScale);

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
                            fill={isHovered ? cfg.bg : "rgba(47, 191, 113, 0.08)"}
                            stroke={isHovered ? "#FF5A1F" : cfg.stroke}
                            strokeWidth={isHovered ? 2.5 : 1.5}
                            strokeDasharray={isHovered ? "none" : "3,2"}
                            rx={3}
                            className="transition-all duration-150"
                          />
                          <rect
                            x={field.bbox.x}
                            y={Math.max(2, field.bbox.y - pillH)}
                            width={field.label.length * (fontSize * 0.62) + 12 * labelScale}
                            height={pillH}
                            fill={isHovered ? "#FF5A1F" : cfg.stroke}
                            rx={2 * labelScale}
                          />
                          <text
                            x={field.bbox.x + 5 * labelScale}
                            y={Math.max(fontSize, field.bbox.y - 4 * labelScale)}
                            fontSize={fontSize}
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
                </>
              )}
            </div>
          ) : (
            /* SVG Schematic Fallback / Ledger View */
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
                {currentDocType.replace(/_/g, " ")} &mdash; VERIFIED TRANSACTION LEDGER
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
              {currentFields.map((field) => {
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
          )}
        </div>
      </div>

      {/* Extracted Fields Table with Bidirectional Cross-Highlight */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-cockpit-mut px-1">
          <span>EXTRACTED FINANCIAL ENTITIES ({currentFields.length})</span>
          <span className="hidden sm:inline">HOVER ROW TO LOCATE</span>
        </div>

        <div className="border border-cockpit-line overflow-hidden bg-cockpit-bg">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-cockpit-line bg-[#111114] text-[10px] font-mono text-cockpit-mut uppercase tracking-wider">
                <th className="px-3 py-1.5">Field</th>
                <th className="px-3 py-1.5 text-right">Extracted Value</th>
                <th className="px-3 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cockpit-line">
              {(showAllEntities ? currentFields : currentFields.slice(0, 4)).map((field) => {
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
          {currentFields.length > 4 && (
            <button
              onClick={() => setShowAllEntities(!showAllEntities)}
              className="w-full border-t border-cockpit-line bg-[#0D0D10] py-1.5 font-mono text-[10px] uppercase tracking-widest text-cockpit-mut hover:text-vermilion transition-colors"
            >
              {showAllEntities
                ? "[ - Collapse Entities ]"
                : `[ + View All Entities (${currentFields.length - 4} more) ]`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
