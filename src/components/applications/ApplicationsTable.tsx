"use client";

import { ChevronRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { ApplicationsTableProps } from "@/types/components";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  ScoreBar,
  WorkflowStatusBadge,
} from "../ui/StatusBadges";
import { ApplicationDocumentBadges } from "./ApplicationDocumentBadges";
import { PaginationControls } from "./PaginationControls";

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
                    <ApplicationDocumentBadges row={row} />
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

      <PaginationControls
        pagination={pagination}
        loading={loading}
        onPageChange={onPageChange}
      />
    </>
  );
}
