"use client";

import { useState } from "react";
import { ClipboardList, FilePlus2 } from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import { useApplications, type PaginationMeta } from "@/hooks/useApplications";
import type { DashboardStats } from "@/lib/applications-service";
import { ApplicationDrawer } from "../applications/ApplicationDrawer";
import { ApplicationForm } from "../applications/ApplicationForm";
import { ApplicationsFilterBar } from "../applications/ApplicationsFilterBar";
import { ApplicationsTable } from "../applications/ApplicationsTable";
import { StatsCards } from "./StatsCards";

interface DashboardViewProps {
  initialItems: ApplicationRow[];
  initialPagination: PaginationMeta;
  initialStats: DashboardStats;
}

type ActiveTab = "applications" | "submit";

export function DashboardView({
  initialItems,
  initialPagination,
  initialStats,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("applications");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const {
    items,
    pagination,
    stats,
    loading,
    searchInput,
    setSearchInput,
    workflowStatus,
    setWorkflowStatus,
    recommendation,
    setRecommendation,
    finalDecision,
    setFinalDecision,
    anomalyOnly,
    setAnomalyOnly,
    sortBy,
    setSortBy,
    sortDir,
    setSortDir,
    setPage,
    fetchApplications,
  } = useApplications(initialItems, initialPagination, initialStats);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              EA
            </span>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                EduAid — Student Financial Aid Assessment
              </h1>
              <p className="text-xs text-slate-500">
                Automated application intake, document validation, and pre-survey scoring
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <StatsCards stats={stats} />

        <nav className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          {[
            {
              id: "applications" as const,
              label: "Applications & Assessment",
              icon: ClipboardList,
            },
            {
              id: "submit" as const,
              label: "New Application",
              icon: FilePlus2,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                <Icon className="size-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {activeTab === "submit" && (
          <ApplicationForm onSuccess={fetchApplications} />
        )}

        {activeTab === "applications" && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <ApplicationsFilterBar
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              anomalyOnly={anomalyOnly}
              onAnomalyChange={(checked) => {
                setAnomalyOnly(checked);
                setPage(1);
              }}
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={(col, dir) => {
                setSortBy(col);
                setSortDir(dir);
                setPage(1);
              }}
              recommendation={recommendation}
              onRecommendationChange={(value) => {
                setRecommendation(value);
                setPage(1);
              }}
              workflowStatus={workflowStatus}
              onWorkflowStatusChange={(value) => {
                setWorkflowStatus(value);
                setPage(1);
              }}
              finalDecision={finalDecision}
              onFinalDecisionChange={(value) => {
                setFinalDecision(value);
                setPage(1);
              }}
            />

            <ApplicationsTable
              items={items}
              pagination={pagination}
              loading={loading}
              onPageChange={setPage}
              onSelect={setSelectedId}
            />
          </section>
        )}
      </main>

      {selectedId !== null && (
        <ApplicationDrawer
          key={selectedId}
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={fetchApplications}
        />
      )}
    </div>
  );
}
