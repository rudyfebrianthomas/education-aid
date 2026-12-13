"use client";

import type { StepCardProps } from "@/types/components";

export function StepCard({
  step,
  title,
  enabled = true,
  statusText,
  lockedText,
  onSubmit,
  children,
}: StepCardProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={`space-y-3.5 rounded-xl border p-4 ${
        enabled
          ? "border-slate-200 bg-white"
          : "border-slate-200/80 bg-slate-50/70 opacity-60"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ${
              enabled
                ? "bg-slate-900 text-white"
                : "bg-slate-200 text-slate-500"
            }`}
          >
            {step}
          </span>
          <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        </div>
        {statusText ? (
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            {statusText}
          </span>
        ) : !enabled && lockedText ? (
          <span className="text-[11px] font-medium text-slate-500">
            {lockedText}
          </span>
        ) : null}
      </div>

      {children}
    </form>
  );
}
