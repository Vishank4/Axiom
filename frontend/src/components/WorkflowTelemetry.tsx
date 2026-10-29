import React from "react";
import type { WorkflowNode } from "../data/sampleCases";
import { Activity } from "lucide-react";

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
    dot: "bg-status-approved",
    text: "text-status-approved",
    border: "border-status-approved/30",
    bg: "bg-status-approved/5",
  },
  ACTIVE: {
    dot: "bg-status-referred animate-pulse",
    text: "text-status-referred",
    border: "border-status-referred/50",
    bg: "bg-status-referred/10",
  },
  PENDING: {
    dot: "bg-cockpit-mut/40",
    text: "text-cockpit-mut",
    border: "border-cockpit-line",
    bg: "bg-cockpit-bg",
  },
  SKIPPED: {
    dot: "bg-cockpit-mut/20",
    text: "text-cockpit-mut/60",
    border: "border-cockpit-line/60",
    bg: "bg-cockpit-bg/50",
  },
  ERROR: {
    dot: "bg-status-declined animate-pulse",
    text: "text-status-declined",
    border: "border-status-declined/40",
    bg: "bg-status-declined/10",
  },
};

export default function WorkflowTelemetry({ nodes }: Props) {
  return (
    <div className="rounded-xl border border-cockpit-line bg-cockpit-card p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between border-b border-cockpit-line pb-2.5">
        <div className="flex items-center gap-2">
          <Activity size={14} className="text-cobalt" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-cockpit-mut">
            LangGraph Execution Pipeline
          </h3>
        </div>
        <span className="text-[10px] font-mono text-cockpit-mut">
          {nodes.filter((n) => n.status === "COMPLETED").length}/{nodes.length} Nodes Finished
        </span>
      </div>

      {/* Horizontal node chain */}
      <div className="flex items-center gap-0 overflow-x-auto pb-1 dark-scroll">
        {nodes.map((node, idx) => {
          const styles = statusStyles[node.status] ?? statusStyles.PENDING;
          const isLast = idx === nodes.length - 1;

          return (
            <React.Fragment key={node.nodeId}>
              <div
                className={`relative group shrink-0 rounded-lg border px-2.5 py-1.5 min-w-[92px] transition-all ${styles.border} ${styles.bg}`}
              >
                <div
                  className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${styles.dot} ring-2 ring-cockpit-card`}
                />

                <p className={`text-[10px] font-semibold leading-tight ${styles.text}`}>
                  {NODE_LABELS[node.nodeId] ?? node.nodeId}
                </p>

                {node.durationMs != null && (
                  <p className="text-[9px] font-mono text-cockpit-mut mt-0.5">
                    {node.durationMs}ms
                  </p>
                )}

                {node.detail && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block z-20">
                    <div className="rounded-md bg-cockpit-bg border border-cockpit-line px-2 py-1 text-[10px] text-cockpit-text whitespace-nowrap shadow-xl">
                      {node.detail}
                    </div>
                  </div>
                )}
              </div>

              {!isLast && (
                <div className="flex items-center shrink-0 w-3">
                  <div
                    className={`h-px w-full ${
                      node.status === "COMPLETED"
                        ? "bg-status-approved/50"
                        : node.status === "ACTIVE"
                        ? "bg-status-referred/50"
                        : "bg-cockpit-line"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
