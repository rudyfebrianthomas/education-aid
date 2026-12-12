"use client";

import { AlertTriangle, ClipboardList, Home, Users } from "lucide-react";
import type { DashboardStats } from "@/lib/applications-service";

export function StatsCards({ stats }: { stats: DashboardStats }) {
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Total Applications</span>
          <Users className="size-4 text-slate-400" />
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900">
          {stats.totalApplications.toLocaleString("en-US")}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Avg initial score:{" "}
          <span className="font-mono font-semibold text-slate-700">
            {stats.averageScore}/100
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Recommended for Survey</span>
          <ClipboardList className="size-4 text-emerald-500" />
        </div>
        <p className="mt-2 text-2xl font-bold text-emerald-700">
          {stats.recommendedForSurvey.toLocaleString("en-US")}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Needs review:{" "}
            <span className="font-mono font-semibold text-amber-700">
              {stats.needsVerification.toLocaleString("en-US")}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
            <AlertTriangle className="size-3" />
            {stats.documentAnomalies} anomalies
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Home Survey Queue</span>
          <Home className="size-4 text-blue-500" />
        </div>
        <p className="mt-2 text-2xl font-bold text-blue-700">
          {stats.proceedToSurvey.toLocaleString("en-US")}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Completed:{" "}
          <span className="font-mono font-semibold text-slate-700">
            {stats.surveyCompleted.toLocaleString("en-US")}
          </span>{" "}
          · Eligible:{" "}
          <span className="font-mono font-semibold text-emerald-700">
            {stats.eligibleFinal.toLocaleString("en-US")}
          </span>
        </p>
      </div>
    </section>
  );
}
