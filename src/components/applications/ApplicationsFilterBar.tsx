"use client";

import { Search } from "lucide-react";
import type { SortColumn } from "@/hooks/useApplications";
import {
  FINAL_DECISION_FILTER_OPTIONS,
  RECOMMENDATION_FILTER_OPTIONS,
  SORT_OPTIONS,
  WORKFLOW_FILTER_OPTIONS,
} from "@/lib/constants";
import { FILTER_CONTROL_CLASS } from "../ui/styles";

interface ApplicationsFilterBarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  anomalyOnly: boolean;
  onAnomalyChange: (checked: boolean) => void;
  sortBy: SortColumn;
  sortDir: "asc" | "desc";
  onSortChange: (col: SortColumn, dir: "asc" | "desc") => void;
  recommendation: string;
  onRecommendationChange: (value: string) => void;
  workflowStatus: string;
  onWorkflowStatusChange: (value: string) => void;
  finalDecision: string;
  onFinalDecisionChange: (value: string) => void;
}

export function ApplicationsFilterBar({
  searchInput,
  onSearchChange,
  anomalyOnly,
  onAnomalyChange,
  sortBy,
  sortDir,
  onSortChange,
  recommendation,
  onRecommendationChange,
  workflowStatus,
  onWorkflowStatusChange,
  finalDecision,
  onFinalDecisionChange,
}: ApplicationsFilterBarProps) {
  return (
    /* Ordered left-to-right to match table columns */
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-55 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search Student ID (NISN), name, or grade..."
          className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <label
        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
          anomalyOnly
            ? "border-amber-300 bg-amber-50 text-amber-800"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        <input
          type="checkbox"
          checked={anomalyOnly}
          onChange={(e) => onAnomalyChange(e.target.checked)}
          className="size-3.5 rounded-sm border-slate-300 text-amber-600 focus:ring-amber-500"
        />
        SKTM Anomaly
      </label>

      <select
        value={`${sortBy}:${sortDir}`}
        onChange={(e) => {
          const [col, dir] = e.target.value.split(":");
          onSortChange(col as SortColumn, dir as "asc" | "desc");
        }}
        className={FILTER_CONTROL_CLASS}
        aria-label="Sort applications"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <select
        value={recommendation}
        onChange={(e) => onRecommendationChange(e.target.value)}
        className={FILTER_CONTROL_CLASS}
        aria-label="Filter system recommendation"
      >
        {RECOMMENDATION_FILTER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <select
        value={workflowStatus}
        onChange={(e) => onWorkflowStatusChange(e.target.value)}
        className={FILTER_CONTROL_CLASS}
        aria-label="Filter workflow stage"
      >
        {WORKFLOW_FILTER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <select
        value={finalDecision}
        onChange={(e) => onFinalDecisionChange(e.target.value)}
        className={FILTER_CONTROL_CLASS}
        aria-label="Filter final decision"
      >
        {FINAL_DECISION_FILTER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
