"use client";

import { SCORING_CRITERIA_META } from "@/lib/constants";
import type { ScoreBreakdown } from "@/lib/scoring";

interface ScoreBreakdownCardProps {
  totalScore: number;
  breakdown: ScoreBreakdown;
}

export function ScoreBreakdownCard({
  totalScore,
  breakdown,
}: ScoreBreakdownCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Initial Score Breakdown
        </h4>
        <span className="font-mono text-sm font-bold text-slate-900">
          {totalScore}
          <span className="text-xs font-normal text-slate-400">/100</span>
        </span>
      </div>
      <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
        {SCORING_CRITERIA_META.map((crit) => (
          <div
            key={crit.key}
            className="flex items-center justify-between py-1"
          >
            <span className="text-slate-600">{crit.label}</span>
            <span className="font-mono font-semibold text-slate-900">
              {breakdown[crit.key]}
              <span className="font-normal text-slate-400">/{crit.max}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
