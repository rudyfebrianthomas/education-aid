"use client";

import {
  BADGE_BASE_CLASS,
  FINAL_DECISION_STYLES,
  RECOMMENDATION_STYLES,
  WORKFLOW_STYLES,
} from "@/constants/ui";
import {
  labelFinalDecision,
  labelRecommendation,
  labelWorkflowStatus,
} from "@/lib/format";
import type { BadgeStyle } from "@/types/components";

function StatusBadge({ label, style }: { label: string; style: BadgeStyle }) {
  return (
    <span className={`${BADGE_BASE_CLASS} gap-1.5 ${style.badge}`}>
      <span className={`size-1.5 shrink-0 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}

export function RecommendationBadge({ value }: { value: string }) {
  return (
    <StatusBadge
      label={labelRecommendation(value)}
      style={
        RECOMMENDATION_STYLES[value] ?? RECOMMENDATION_STYLES.NOT_ELIGIBLE
      }
    />
  );
}

export function WorkflowStatusBadge({ value }: { value: string }) {
  return (
    <StatusBadge
      label={labelWorkflowStatus(value)}
      style={WORKFLOW_STYLES[value] ?? WORKFLOW_STYLES.INITIAL_ASSESSMENT}
    />
  );
}

export function FinalDecisionBadge({ value }: { value: string }) {
  return (
    <StatusBadge
      label={labelFinalDecision(value)}
      style={FINAL_DECISION_STYLES[value] ?? FINAL_DECISION_STYLES.PENDING}
    />
  );
}

export function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 70
      ? "bg-emerald-500"
      : score >= 50
        ? "bg-amber-500"
        : "bg-slate-400";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
      <span className="font-mono text-xs font-semibold text-slate-800">
        {score}
      </span>
    </div>
  );
}
