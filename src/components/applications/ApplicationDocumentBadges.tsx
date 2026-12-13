"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { BADGE_BASE_CLASS } from "@/constants/ui";
import type { ApplicationRow } from "@/types/application";

export function ApplicationDocumentBadges({ row }: { row: ApplicationRow }) {
  return (
    <div className="flex items-center gap-1.5">
      {row.hasHardshipLetter ? (
        row.documentAnomaly ? (
          <span
            className={`${BADGE_BASE_CLASS} gap-1 bg-amber-50 text-amber-800 ring-amber-600/20`}
            title="Declared SKTM but no supporting file attached"
          >
            <AlertTriangle className="size-3 shrink-0" />
            SKTM Missing
          </span>
        ) : (
          <span
            className={`${BADGE_BASE_CLASS} bg-emerald-50 text-emerald-700 ring-emerald-600/20`}
          >
            SKTM Attached
          </span>
        )
      ) : (
        <span
          className={`${BADGE_BASE_CLASS} bg-slate-100 text-slate-500 ring-slate-500/15`}
        >
          No SKTM
        </span>
      )}
      {row.hasAidCard && (
        <span
          className={`${BADGE_BASE_CLASS} bg-blue-50 text-blue-700 ring-blue-600/20`}
        >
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
  );
}
