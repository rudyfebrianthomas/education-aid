"use client";

import {
  labelFinalDecision,
  labelRecommendation,
  labelWorkflowStatus,
} from "@/lib/format";

interface BadgeStyle {
  badge: string;
  dot: string;
}

const RECOMMENDATION_STYLES: Record<string, BadgeStyle> = {
  RECOMMENDED_FOR_SURVEY: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  NEEDS_VERIFICATION: {
    badge: "bg-amber-50 text-amber-800 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  NOT_ELIGIBLE: {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

const WORKFLOW_STYLES: Record<string, BadgeStyle> = {
  PROCEED_TO_SURVEY: {
    badge: "bg-blue-50 text-blue-700 ring-blue-600/20",
    dot: "bg-blue-500",
  },
  SURVEY_COMPLETED: {
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    dot: "bg-indigo-500",
  },
  REJECTED_INITIAL: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
  },
  INITIAL_ASSESSMENT: {
    badge: "bg-slate-100 text-slate-700 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

const FINAL_DECISION_STYLES: Record<string, BadgeStyle> = {
  ELIGIBLE: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/25",
    dot: "bg-emerald-600",
  },
  NOT_ELIGIBLE: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
  },
  PENDING: {
    badge: "bg-slate-50 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

function StatusBadge({ label, style }: { label: string; style: BadgeStyle }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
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
