"use client";

import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import type { PaginationMeta } from "@/hooks/useApplications";
import { formatCurrency } from "@/lib/format";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  ScoreBar,
  WorkflowStatusBadge,
} from "../ui/StatusBadges";

interface ApplicationsTableProps {
  items: ApplicationRow[];
  pagination: PaginationMeta;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
  onSelect: (id: number) => void;
}

export function ApplicationsTable({
  items,
  pagination,
  loading,
  onPageChange,
  onSelect,
}: ApplicationsTableProps) {
  return (
    <>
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
              <th className="whitespace-nowrap px-3 py-3">Recommendation</th>
              <th className="whitespace-nowrap px-3 py-3">Workflow Stage</th>
              <th className="whitespace-nowrap px-3 py-3">Final Decision</th>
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
                  <td className="min-w-45 py-3 pl-4 pr-3">
                    <div className="max-w-55 truncate font-semibold text-slate-900">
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
                            <AlertTriangle className="size-3 shrink-0" />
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
                          <CheckCircle2 className="size-3.5 shrink-0" />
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
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3">
                    <FinalDecisionBadge value={row.finalDecision} />
                  </td>

                  <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelect(row.id)}
                      aria-label={`Review ${row.fullName}`}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Review
                      <ChevronRight className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          Showing page <strong>{pagination.page}</strong> of{" "}
          <strong>{pagination.totalPages}</strong> (total{" "}
          <strong>{pagination.total.toLocaleString("en-US")}</strong> students)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1 || loading}
            onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-default disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages || loading}
            onClick={() =>
              onPageChange(Math.min(pagination.totalPages, pagination.page + 1))
            }
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-default disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}
