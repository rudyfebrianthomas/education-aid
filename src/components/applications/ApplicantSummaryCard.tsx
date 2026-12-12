"use client";

import { AlertTriangle, FileText } from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import {
  formatCurrency,
  labelFamilyCondition,
  labelHousingStatus,
} from "@/lib/format";

interface ApplicantSummaryCardProps {
  item: ApplicationRow;
  warnings: string[];
}

export function ApplicantSummaryCard({
  item,
  warnings,
}: ApplicantSummaryCardProps) {
  return (
    <>
      <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
          <div>
            <span className="text-[11px] text-slate-400">Phone</span>
            <p className="font-mono font-medium text-slate-800">
              {item.phoneNumber}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-400">Parent Income</span>
            <p className="font-mono font-semibold text-slate-800">
              {formatCurrency(item.parentIncome)}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-400">
              Per Capita ({item.dependentsCount} people)
            </span>
            <p className="font-mono font-semibold text-slate-800">
              {formatCurrency(item.incomePerCapita)}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-400">Family Condition</span>
            <p className="font-medium text-slate-800">
              {labelFamilyCondition(item.familyCondition)}
            </p>
          </div>
          <div className="col-span-2">
            <span className="text-[11px] text-slate-400">
              Address &amp; Housing
            </span>
            <p className="font-medium text-slate-800">
              {item.address} ({labelHousingStatus(item.housingStatus)})
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <FileText className="size-3.5 text-slate-400" />
            <span>
              SKTM:{" "}
              <strong className="font-medium text-slate-900">
                {item.hasHardshipLetter
                  ? item.hardshipFileName ??
                    (item.documentsVerified
                      ? "Verified manually by operator"
                      : "Not attached")
                  : "None"}
              </strong>
            </span>
            {item.hasAidCard && (
              <span className="rounded-sm bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                KIP/PKH
              </span>
            )}
          </div>
          <span
            className={`text-[11px] font-medium ${
              item.documentsVerified ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            {item.documentsVerified
              ? "Verified by Operator"
              : "Pending Verification"}
          </span>
        </div>
      </section>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5 shrink-0" />
            <span>Validation Warnings</span>
          </div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px]">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
