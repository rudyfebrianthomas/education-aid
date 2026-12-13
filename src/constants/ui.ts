import type { BadgeStyle } from "@/types/components";

export const FORM_INPUT_CLASS =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20";

export const COMPACT_INPUT_CLASS =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20";

export const FILTER_CONTROL_CLASS =
  "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20";

export const TEXTAREA_CLASS =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20";

export const BADGE_BASE_CLASS =
  "inline-flex items-center whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium ring-1 ring-inset";

export const RECOMMENDATION_STYLES: Record<string, BadgeStyle> = {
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

export const WORKFLOW_STYLES: Record<string, BadgeStyle> = {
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

export const FINAL_DECISION_STYLES: Record<string, BadgeStyle> = {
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
