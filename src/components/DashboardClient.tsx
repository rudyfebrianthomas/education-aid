"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  Home,
  Search,
  Users,
} from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import type { DashboardStats } from "@/lib/applications-service";
import { formatCurrency } from "@/lib/format";
import { ApplicationDrawer } from "./ApplicationDrawer";
import { ApplicationForm } from "./ApplicationForm";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  ScoreBar,
  WorkflowStatusBadge,
} from "./StatusBadges";

interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface DashboardClientProps {
  initialItems: ApplicationRow[];
  initialPagination: PaginationMeta;
  initialStats: DashboardStats;
}

type ActiveTab = "applications" | "submit";

export function DashboardClient({
  initialItems,
  initialPagination,
  initialStats,
}: DashboardClientProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("applications");

  const [items, setItems] = useState<ApplicationRow[]>(initialItems);
  const [pagination, setPagination] =
    useState<PaginationMeta>(initialPagination);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [loading, setLoading] = useState(false);

  // Query state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [workflowStatus, setWorkflowStatus] = useState("ALL");
  const [recommendation, setRecommendation] = useState("ALL");
  const [finalDecision, setFinalDecision] = useState("ALL");
  const [anomalyOnly, setAnomalyOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "totalScore" | "createdAt" | "incomePerCapita" | "fullName"
  >("totalScore");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "20",
      sortBy,
      sortDir,
    });
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (workflowStatus !== "ALL")
      params.set("workflowStatus", workflowStatus);
    if (recommendation !== "ALL")
      params.set("recommendation", recommendation);
    if (finalDecision !== "ALL") params.set("finalDecision", finalDecision);
    if (anomalyOnly) params.set("anomalyOnly", "true");
    return params.toString();
  }, [
    page,
    sortBy,
    sortDir,
    debouncedQuery,
    workflowStatus,
    recommendation,
    finalDecision,
    anomalyOnly,
  ]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/applications?${buildQueryString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchApplications();
  }, [fetchApplications]);

  const showTable = activeTab === "applications";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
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
        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Applications</span>
              <Users className="h-4 w-4 text-slate-400" />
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
              <ClipboardList className="h-4 w-4 text-emerald-500" />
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
                <AlertTriangle className="h-3 w-3" />
                {stats.documentAnomalies} anomalies
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Home Survey Queue</span>
              <Home className="h-4 w-4 text-blue-500" />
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

        {/* Tabs */}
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
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab Contents */}
        {activeTab === "submit" && (
          <ApplicationForm
            onSuccess={() => {
              fetchApplications();
            }}
          />
        )}

        {showTable && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            {/* Filter Toolbar (ordered left-to-right to match table columns) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search Student ID (NISN), name, or grade..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                  onChange={(e) => {
                    setAnomalyOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                SKTM Anomaly
              </label>

              <select
                value={`${sortBy}:${sortDir}`}
                onChange={(e) => {
                  const [col, dir] = e.target.value.split(":");
                  setSortBy(
                    col as
                      | "totalScore"
                      | "createdAt"
                      | "incomePerCapita"
                      | "fullName"
                  );
                  setSortDir(dir as "asc" | "desc");
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Sort applications"
              >
                <option value="totalScore:desc">Highest Score</option>
                <option value="totalScore:asc">Lowest Score</option>
                <option value="incomePerCapita:asc">
                  Lowest Per Capita Income
                </option>
                <option value="createdAt:desc">Newest Applications</option>
                <option value="fullName:asc">Name A-Z</option>
              </select>

              <select
                value={recommendation}
                onChange={(e) => {
                  setRecommendation(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Filter system recommendation"
              >
                <option value="ALL">All Recommendations</option>
                <option value="RECOMMENDED_FOR_SURVEY">
                  Recommended for Survey
                </option>
                <option value="NEEDS_VERIFICATION">Needs Verification</option>
                <option value="NOT_ELIGIBLE">Not Eligible</option>
              </select>

              <select
                value={workflowStatus}
                onChange={(e) => {
                  setWorkflowStatus(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Filter workflow stage"
              >
                <option value="ALL">All Stages</option>
                <option value="INITIAL_ASSESSMENT">Initial Assessment</option>
                <option value="PROCEED_TO_SURVEY">Proceed to Survey</option>
                <option value="SURVEY_COMPLETED">Survey Completed</option>
                <option value="REJECTED_INITIAL">Rejected Initially</option>
              </select>

              <select
                value={finalDecision}
                onChange={(e) => {
                  setFinalDecision(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Filter final decision"
              >
                <option value="ALL">All Final Decisions</option>
                <option value="PENDING">Pending</option>
                <option value="ELIGIBLE">Eligible for Aid</option>
                <option value="NOT_ELIGIBLE">Not Eligible</option>
              </select>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap py-3 pl-4 pr-3">Student</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">
                      Income / Capita
                    </th>
                    <th className="whitespace-nowrap px-3 py-3">Documents</th>
                    <th className="whitespace-nowrap px-3 py-3">Score</th>
                    <th className="whitespace-nowrap px-3 py-3">
                      Recommendation
                    </th>
                    <th className="whitespace-nowrap px-3 py-3">
                      Workflow Stage
                    </th>
                    <th className="whitespace-nowrap px-3 py-3">
                      Final Decision
                    </th>
                    <th className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-sm text-slate-400"
                      >
                        {loading
                          ? "Loading student records..."
                          : "No student applications match the active filters."}
                      </td>
                    </tr>
                  ) : (
                    items.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="min-w-[180px] py-3 pl-4 pr-3">
                          <div className="max-w-[220px] truncate font-semibold text-slate-900">
                            {row.fullName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[11px] text-slate-500">
                            <span className="font-mono">{row.studentId}</span>
                            <span aria-hidden="true">·</span>
                            <span>{row.grade}</span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                          <div className="font-mono font-medium text-slate-800">
                            {formatCurrency(row.incomePerCapita)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {row.dependentsCount} dependents
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            {row.hasHardshipLetter ? (
                              row.documentAnomaly ? (
                                <span
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20"
                                  title="Declared SKTM but no supporting file attached"
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                  SKTM Missing
                                </span>
                              ) : (
                                <span className="inline-flex items-center whitespace-nowrap rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                  SKTM Attached
                                </span>
                              )
                            ) : (
                              <span className="inline-flex items-center whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-500/15">
                                No SKTM
                              </span>
                            )}
                            {row.hasAidCard && (
                              <span className="inline-flex items-center whitespace-nowrap rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                                KIP
                              </span>
                            )}
                            {row.documentsVerified && (
                              <span
                                title="Documents verified by operator"
                                aria-label="Documents verified by operator"
                                className="inline-flex items-center text-emerald-600"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <ScoreBar score={row.totalScore} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <RecommendationBadge value={row.systemRecommendation} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <WorkflowStatusBadge value={row.workflowStatus} />
                            {row.isOverride && (
                              <span className="text-[10px] font-medium text-amber-700">
                                Assessor Override
                              </span>
                            )}
                            {row.workflowStatus === "SURVEY_COMPLETED" &&
                              row.conditionMatches === false && (
                                <span className="text-[10px] font-medium text-amber-700">
                                  Field Mismatch
                                </span>
                              )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <FinalDecisionBadge value={row.finalDecision} />
                        </td>

                        <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedId(row.id)}
                            aria-label={`Review ${row.fullName}`}
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            Review
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Showing page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> (total{" "}
                <strong>{pagination.total.toLocaleString("en-US")}</strong>{" "}
                students)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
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
