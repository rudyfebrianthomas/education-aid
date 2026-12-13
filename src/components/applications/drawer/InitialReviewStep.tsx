"use client";

import { ASSESSOR_OPTIONS, REVIEW_ACTION_OPTIONS } from "@/constants/application";
import { COMPACT_INPUT_CLASS, TEXTAREA_CLASS } from "@/constants/ui";
import type { ReviewAction } from "@/types/application";
import type { InitialReviewStepProps } from "@/types/components";
import { AlertBanner } from "../../ui/AlertBanner";
import { FormField } from "../../ui/FormField";
import { StepCard } from "../../ui/StepCard";

export function InitialReviewStep({
  reviewedAt,
  reviewAction,
  onReviewActionChange,
  documentsVerified,
  onDocumentsVerifiedChange,
  reviewedBy,
  onReviewedByChange,
  assessorNotes,
  onAssessorNotesChange,
  savingReview,
  reviewError,
  isSystemMismatch,
  onSaveReview,
}: InitialReviewStepProps) {
  return (
    <StepCard
      step={1}
      title="Operator Check & Initial Assessment"
      statusText={reviewedAt ? "Reviewed" : undefined}
      onSubmit={onSaveReview}
    >
      <label className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs font-medium text-slate-700">
        <input
          type="checkbox"
          checked={documentsVerified}
          onChange={(e) => onDocumentsVerifiedChange(e.target.checked)}
          className="mt-0.5 size-4 rounded-sm border-slate-300 text-blue-600"
        />
        <span>
          Mark supporting documents as verified by operator
          <span className="block text-[11px] font-normal text-slate-500">
            Required before Home Survey; clears missing-SKTM anomaly.
          </span>
        </span>
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Initial Assessment Decision" labelTone="muted">
          <select
            value={reviewAction}
            onChange={(e) =>
              onReviewActionChange(e.target.value as ReviewAction)
            }
            className={COMPACT_INPUT_CLASS}
          >
            {REVIEW_ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Assessor / Reviewer Name" labelTone="muted">
          <select
            value={reviewedBy}
            onChange={(e) => onReviewedByChange(e.target.value)}
            className={COMPACT_INPUT_CLASS}
          >
            {ASSESSOR_OPTIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      {isSystemMismatch && (
        <AlertBanner
          variant="warning"
          className="bg-amber-50 px-3 py-2 text-[11px] text-amber-800"
        >
          Differs from system recommendation (override). Written note required below.
        </AlertBanner>
      )}

      <FormField
        label={`Assessor Notes ${isSystemMismatch ? "*" : "(Optional)"}`}
        labelTone="muted"
      >
        <textarea
          rows={2}
          value={assessorNotes}
          onChange={(e) => onAssessorNotesChange(e.target.value)}
          placeholder="Example: SKTM verified, eligible for home survey queue."
          className={TEXTAREA_CLASS}
        />
      </FormField>

      {reviewError && (
        <AlertBanner variant="error" className="px-3 py-2 text-xs">
          {reviewError}
        </AlertBanner>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={savingReview}
          className="h-8 cursor-pointer rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          {savingReview ? "Saving..." : "Save Assessor Decision"}
        </button>
      </div>
    </StepCard>
  );
}
