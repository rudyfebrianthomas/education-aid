"use client";

import {
  labelFinalDecision,
  labelRecommendation,
  labelWorkflowStatus,
} from "@/lib/format";

export function RecommendationBadge({ value }: { value: string }) {
  const styles =
    value === "RECOMMENDED_FOR_SURVEY"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : value === "NEEDS_VERIFICATION"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      {labelRecommendation(value)}
    </span>
  );
}

export function WorkflowStatusBadge({ value }: { value: string }) {
  const styles =
    value === "PROCEED_TO_SURVEY"
      ? "bg-blue-50 text-blue-700 border-blue-200"
      : value === "SURVEY_COMPLETED"
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : value === "REJECTED_INITIAL"
          ? "bg-rose-50 text-rose-700 border-rose-200"
          : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      {labelWorkflowStatus(value)}
    </span>
  );
}

export function FinalDecisionBadge({ value }: { value: string }) {
  const styles =
    value === "ELIGIBLE"
      ? "bg-emerald-600 text-white border-emerald-600"
      : value === "NOT_ELIGIBLE"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-slate-50 text-slate-500 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      {labelFinalDecision(value)}
    </span>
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
      <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200">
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
