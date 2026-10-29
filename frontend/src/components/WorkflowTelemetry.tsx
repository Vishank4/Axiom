import React from "react";
import type { WorkflowNode } from "../data/sampleCases";

interface Props {
  nodes: WorkflowNode[];
}

const NODE_LABELS: Record<string, string> = {
  document_intelligence: "Doc Intelligence",
  feature_builder: "Feature Builder",
  risk_scoring: "Risk Scoring",
  fraud_evaluation: "Fraud Eval",
  compliance_check: "Compliance",
  advisory: "Advisory",
  policy_router: "Policy Router",
  human_review: "Human Review",
};

const statusStyles: Record<
  WorkflowNode["status"],
  { dot: string; text: string; border: string; bg: string }
> = {
  COMPLETED: {
    dot: "bg-emerald-clean",
    text: "text-emerald-clean",
    border: "border-emerald-clean/30",
    bg: "bg-emerald-clean/5",
  },
  ACTIVE: {
    dot: "bg-amber-warm animate-pulse",
    text: "text-amber-warm",
    border: "border-amber-warm/50",
    bg: "bg-amber-warm/10",
  },
  PENDING: {
    dot: "bg-warm-bone/20",
    text: "text-warm-bone/30",
    border: "border-border-subtle",
    bg: "bg-surface",
  },
  SKIPPED: {
    dot: "bg-warm-bone/10",
    text: "text-warm-bone/20",
    border: "border-border-subtle",
    bg: "bg-surface",
  },
  ERROR: {
    dot: "bg-crimson-warn animate-pulse",
    text: "text-crimson-warn",
    border: "border-crimson-warn/40",
    bg: "bg-crimson-warn/5",
  },
};

export default function WorkflowTelemetry({ nodes }: Props) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5">
      <h3 className="text-xs uppercase tracking-widest text-warm-bone/40 font-medium mb-4">
        Pipeline Telemetry
      </h3>

      {/* Horizontal node chain */}
      <div className="flex items-center gap-0 overflow-x-auto pb-2">
        {nodes.map((node, idx) => {
          const styles = statusStyles[node.status] ?? statusStyles.PENDING;
          const isLast = idx === nodes.length - 1;

          return (
            <React.Fragment key={node.nodeId}>
              {/* Node pill */}
              <div
                className={`relative group shrink-0 rounded-lg border px-3 py-2 min-w-[100px] cursor-default transition-all duration-200 ${styles.border} ${styles.bg}`}
              >
                {/* Status dot */}
                <div
                  className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${styles.dot} ring-2 ring-obsidian`}
                />

                <p
                  className={`text-[10px] font-medium leading-tight ${styles.text}`}
                >
                  {NODE_LABELS[node.nodeId] ?? node.nodeId}
                </p>

                {node.durationMs != null && (
                  <p className="text-[9px] font-mono text-warm-bone/30 mt-0.5">
                    {node.durationMs}ms
                  </p>
                )}

                {/* Tooltip on hover */}
                {node.detail && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                    <div className="rounded-md bg-surface-elevated border border-border-subtle px-2.5 py-1.5 text-[10px] text-warm-bone/70 whitespace-nowrap shadow-xl">
                      {node.detail}
                    </div>
                    <div className="w-2 h-2 bg-surface-elevated border-b border-r border-border-subtle rotate-45 mx-auto -mt-1" />
                  </div>
                )}
              </div>

              {/* Connector line */}
              {!isLast && (
                <div className="flex items-center shrink-0 w-5">
                  <div
                    className={`h-px w-full ${
                      node.status === "COMPLETED"
                        ? "bg-emerald-clean/40"
                        : node.status === "ACTIVE"
                        ? "bg-amber-warm/40"
                        : node.status === "ERROR"
                        ? "bg-crimson-warn/40"
                        : "bg-border-subtle"
                    }`}
                  />
                  <svg
                    width="6"
                    height="8"
                    viewBox="0 0 6 8"
                    className={`shrink-0 ${
                      node.status === "COMPLETED"
                        ? "text-emerald-clean/40"
                        : node.status === "ACTIVE"
                        ? "text-amber-warm/40"
                        : "text-border-subtle"
                    }`}
                    fill="currentColor"
                  >
                    <path d="M0 0l6 4-6 4V0z" />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-4 border-t border-border-subtle pt-3">
        {(
          [
            ["COMPLETED", "Completed"],
            ["ACTIVE", "Running"],
            ["PENDING", "Pending"],
            ["SKIPPED", "Bypassed"],
            ["ERROR", "Error"],
          ] as [WorkflowNode["status"], string][]
        ).map(([status, label]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full ${statusStyles[status].dot}`}
            />
            <span className="text-[10px] text-warm-bone/35">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
