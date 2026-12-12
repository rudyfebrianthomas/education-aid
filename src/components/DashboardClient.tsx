"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Home,
  Search,
  Users,
} from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import type { DashboardStats } from "@/lib/applications-service";
import type { UserRole } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { ApplicationDrawer } from "./ApplicationDrawer";
import { ApplicationForm } from "./ApplicationForm";
import { CsvImportPanel } from "./CsvImportPanel";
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

type ActiveTab = "applications" | "survey" | "submit" | "import";

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN:
    "Full access to demonstrate the end-to-end flow from intake to final eligibility.",
  STUDENT:
    "Student role view: submit application data and preview automated initial score.",
  OPERATOR:
    "Operator role view: import CSV batches, verify SKTM attachments, and inspect anomalies.",
  ASSESSOR:
    "Assessor role view: review automated scores, record overrides, and approve home surveys.",
};

export function DashboardClient({
  initialItems,
  initialPagination,
  initialStats,
}: DashboardClientProps) {
  const [role, setRole] = useState<UserRole>("ADMIN");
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

  const buildQueryString = useCallback(
    (overridePage?: number) => {
      const effectiveStatus =
        activeTab === "survey"
          ? workflowStatus === "SURVEY_COMPLETED"
            ? "SURVEY_COMPLETED"
            : "PROCEED_TO_SURVEY"
          : workflowStatus;

      const params = new URLSearchParams({
        page: String(overridePage ?? page),
        pageSize: "20",
        sortBy,
        sortDir,
      });
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (effectiveStatus !== "ALL")
        params.set("workflowStatus", effectiveStatus);
      if (recommendation !== "ALL")
        params.set("recommendation", recommendation);
      if (finalDecision !== "ALL") params.set("finalDecision", finalDecision);
      if (anomalyOnly) params.set("anomalyOnly", "true");
      return params.toString();
    },
    [
      activeTab,
      page,
      sortBy,
      sortDir,
      debouncedQuery,
      workflowStatus,
      recommendation,
      finalDecision,
      anomalyOnly,
    ]
  );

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
    let cancelled = false;
    fetch(`/api/applications?${buildQueryString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setItems(data.items ?? []);
        if (data.pagination) setPagination(data.pagination);
        if (data.stats) setStats(data.stats);
      });
    return () => {
      cancelled = true;
    };
  }, [buildQueryString]);

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    if (nextRole === "STUDENT") {
      setActiveTab("submit");
    } else if (nextRole === "OPERATOR") {
      setActiveTab("applications");
      setAnomalyOnly(false);
    } else if (nextRole === "ASSESSOR") {
      setActiveTab("applications");
      setWorkflowStatus("INITIAL_ASSESSMENT");
      setPage(1);
    } else {
      setActiveTab("applications");
      setWorkflowStatus("ALL");
      setPage(1);
    }
  }

  function buildExportUrl() {
    const params = new URLSearchParams();
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (activeTab === "survey") {
      params.set(
        "workflowStatus",
        workflowStatus === "SURVEY_COMPLETED"
          ? "SURVEY_COMPLETED"
          : "PROCEED_TO_SURVEY"
      );
    } else if (workflowStatus !== "ALL") {
      params.set("workflowStatus", workflowStatus);
    }
    if (recommendation !== "ALL") params.set("recommendation", recommendation);
    if (finalDecision !== "ALL") params.set("finalDecision", finalDecision);
    if (anomalyOnly) params.set("anomalyOnly", "true");
    return `/api/applications/export?${params.toString()}`;
  }

  const showTable = activeTab === "applications" || activeTab === "survey";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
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

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <span className="text-xs font-medium text-slate-500">Role:</span>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                aria-label="Simulate user role"
              >
                <option value="ADMIN">School Admin (All)</option>
                <option value="STUDENT">Student</option>
                <option value="OPERATOR">School Operator</option>
                <option value="ASSESSOR">Assessor</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("submit")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New Application
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Role Context Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
          <span>
            <strong>{role} Simulation Mode:</strong> {ROLE_DESCRIPTIONS[role]}
          </span>
          <span className="font-mono text-[11px] text-blue-700">
            Active dataset: {stats.totalApplications.toLocaleString("en-US")} students
          </span>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <p className="mt-1 text-xs text-slate-500">
              Needs manual review:{" "}
              <span className="font-mono font-semibold text-amber-700">
                {stats.needsVerification.toLocaleString("en-US")}
              </span>
            </p>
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
              Survey completed:{" "}
              <span className="font-mono font-semibold text-slate-700">
                {stats.surveyCompleted.toLocaleString("en-US")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Eligible for Aid (Final)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.eligibleFinal.toLocaleString("en-US")}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab("applications");
                setAnomalyOnly((prev) => !prev);
                setPage(1);
              }}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline"
            >
              <AlertTriangle className="h-3 w-3" />
              {stats.documentAnomalies} SKTM document anomalies
            </button>
          </div>
        </section>

        {/* Tabs */}
        <nav className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          {[
            {
              id: "applications" as const,
              label: "Initial Assessment & Selection",
              icon: ClipboardList,
            },
            {
              id: "survey" as const,
              label: `Home Survey Queue (${stats.proceedToSurvey})`,
              icon: Home,
            },
            {
              id: "submit" as const,
              label: "Student Application Form",
              icon: FilePlus2,
            },
            {
              id: "import" as const,
              label: "CSV Import (Batch)",
              icon: FileSpreadsheet,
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

        {activeTab === "import" && (
          <CsvImportPanel
            onSuccess={() => {
              fetchApplications();
            }}
          />
        )}

        {showTable && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search Student ID (NISN), name, or grade..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTab === "applications" ? (
                  <select
                    value={workflowStatus}
                    onChange={(e) => {
                      setWorkflowStatus(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    aria-label="Filter workflow stage"
                  >
                    <option value="ALL">All Stages</option>
                    <option value="INITIAL_ASSESSMENT">Initial Assessment</option>
                    <option value="PROCEED_TO_SURVEY">Proceed to Survey</option>
                    <option value="SURVEY_COMPLETED">Survey Completed</option>
                    <option value="REJECTED_INITIAL">Rejected Initially</option>
                  </select>
                ) : (
                  <select
                    value={
                      workflowStatus === "SURVEY_COMPLETED"
                        ? "SURVEY_COMPLETED"
                        : "PROCEED_TO_SURVEY"
                    }
                    onChange={(e) => {
                      setWorkflowStatus(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    aria-label="Filter survey status"
                  >
                    <option value="PROCEED_TO_SURVEY">Awaiting Home Survey</option>
                    <option value="SURVEY_COMPLETED">Survey Completed</option>
                  </select>
                )}

                <select
                  value={recommendation}
                  onChange={(e) => {
                    setRecommendation(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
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
                  value={finalDecision}
                  onChange={(e) => {
                    setFinalDecision(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  aria-label="Filter final decision"
                >
                  <option value="ALL">All Final Decisions</option>
                  <option value="PENDING">Pending</option>
                  <option value="ELIGIBLE">Eligible for Aid</option>
                  <option value="NOT_ELIGIBLE">Not Eligible</option>
                </select>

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
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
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

                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={anomalyOnly}
                    onChange={(e) => {
                      setAnomalyOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600"
                  />
                  SKTM Anomaly
                </label>

                <a
                  href={buildExportUrl()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </a>
              </div>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Income / Capita</th>
                    <th className="px-4 py-3">Documents</th>
                    <th className="px-4 py-3">Initial Score</th>
                    <th className="px-4 py-3">System Recommendation</th>
                    <th className="px-4 py-3">Workflow Stage</th>
                    <th className="px-4 py-3">Final Decision</th>
                    <th className="px-4 py-3 text-right">Action</th>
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
                        className="transition-colors hover:bg-slate-50/90"
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {row.fullName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-mono">{row.studentId}</span>
                            <span>·</span>
                            <span>{row.grade}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-mono font-medium text-slate-800">
                            {formatCurrency(row.incomePerCapita)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {row.dependentsCount} dependents
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.hasHardshipLetter ? (
                              row.documentAnomaly ? (
                                <span
                                  className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700"
                                  title="Declared SKTM but no supporting file uploaded"
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  SKTM Missing
                                </span>
                              ) : (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                                  SKTM Attached
                                </span>
                              )
                            ) : (
                              <span className="text-slate-400">No SKTM</span>
                            )}
                            {row.hasAidCard && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
                                KIP
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <ScoreBar score={row.totalScore} />
                        </td>

                        <td className="px-4 py-3">
                          <RecommendationBadge value={row.systemRecommendation} />
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <WorkflowStatusBadge value={row.workflowStatus} />
                            {row.isOverride && (
                              <span className="text-[10px] font-medium text-amber-700">
                                Assessor Override
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <FinalDecisionBadge value={row.finalDecision} />
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedId(row.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Review / Process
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
