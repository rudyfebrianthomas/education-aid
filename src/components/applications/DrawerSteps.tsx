"use client";

import { CheckCircle2 } from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import type { ReviewAction } from "@/hooks/useApplicationDetail";
import {
  ASSESSOR_OPTIONS,
  FINAL_DECISION_OPTIONS,
  REVIEW_ACTION_OPTIONS,
  SURVEY_SCORE_OPTIONS,
  SURVEYOR_OPTIONS,
} from "@/lib/constants";
import { COMPACT_INPUT_CLASS, TEXTAREA_CLASS } from "../ui/styles";

interface DrawerStepsProps {
  item: ApplicationRow;
  reviewAction: ReviewAction;
  onReviewActionChange: (v: ReviewAction) => void;
  documentsVerified: boolean;
  onDocumentsVerifiedChange: (v: boolean) => void;
  reviewedBy: string;
  onReviewedByChange: (v: string) => void;
  assessorNotes: string;
  onAssessorNotesChange: (v: string) => void;
  savingReview: boolean;
  reviewError: string | null;
  isSystemMismatch: boolean;
  onSaveReview: (e: React.FormEvent) => void;
  surveyor: string;
  onSurveyorChange: (v: string) => void;
  surveyScore: string;
  onSurveyScoreChange: (v: string) => void;
  surveyNotes: string;
  onSurveyNotesChange: (v: string) => void;
  savingSurvey: boolean;
  surveyError: string | null;
  onSaveSurvey: (e: React.FormEvent) => void;
  finalDecision: "ELIGIBLE" | "NOT_ELIGIBLE";
  onFinalDecisionChange: (v: "ELIGIBLE" | "NOT_ELIGIBLE") => void;
  savingDecision: boolean;
  decisionError: string | null;
  onSaveDecision: (e: React.FormEvent) => void;
}

export function DrawerSteps(props: DrawerStepsProps) {
  const { item } = props;
  const isSurveyEnabled =
    item.workflowStatus === "PROCEED_TO_SURVEY" ||
    item.workflowStatus === "SURVEY_COMPLETED";
  const isDecisionEnabled = item.workflowStatus === "SURVEY_COMPLETED";

  return (
    <>
      <form
        onSubmit={props.onSaveReview}
        className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
              1
            </span>
            <h4 className="text-sm font-semibold text-slate-900">
              Operator Check &amp; Initial Assessment
            </h4>
          </div>
          {item.reviewedAt && (
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              Reviewed
            </span>
          )}
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={props.documentsVerified}
            onChange={(e) => props.onDocumentsVerifiedChange(e.target.checked)}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Initial Stage Decision
            </label>
            <select
              value={props.reviewAction}
              onChange={(e) =>
                props.onReviewActionChange(e.target.value as ReviewAction)
              }
              className={COMPACT_INPUT_CLASS}
            >
              {REVIEW_ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Assessor / Reviewer Name
            </label>
            <select
              value={props.reviewedBy}
              onChange={(e) => props.onReviewedByChange(e.target.value)}
              className={COMPACT_INPUT_CLASS}
            >
              {ASSESSOR_OPTIONS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {props.isSystemMismatch && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Differs from system recommendation (override). Written note required below.
          </p>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Assessor Notes {props.isSystemMismatch ? "*" : "(Optional)"}
          </label>
          <textarea
            rows={2}
            value={props.assessorNotes}
            onChange={(e) => props.onAssessorNotesChange(e.target.value)}
            placeholder="Example: SKTM verified, eligible for home survey queue."
            className={TEXTAREA_CLASS}
          />
        </div>

        {props.reviewError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {props.reviewError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={props.savingReview}
            className="h-8 cursor-pointer rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {props.savingReview ? "Saving..." : "Save Assessor Decision"}
          </button>
        </div>
      </form>

      <form
        onSubmit={props.onSaveSurvey}
        className={`space-y-3.5 rounded-xl border p-4 ${
          isSurveyEnabled
            ? "border-slate-200 bg-white"
            : "border-slate-200/80 bg-slate-50/70 opacity-60"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                isSurveyEnabled
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200 text-slate-500"
              }`}
            >
              2
            </span>
            <h4 className="text-sm font-semibold text-slate-900">
              Home Survey
            </h4>
          </div>
          {item.workflowStatus === "SURVEY_COMPLETED" ? (
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              Completed
            </span>
          ) : !isSurveyEnabled ? (
            <span className="text-[11px] font-medium text-slate-500">
              Locked until approved in Step 1
            </span>
          ) : null}
        </div>

        <fieldset disabled={!isSurveyEnabled} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Survey Officer
              </label>
              <select
                value={props.surveyor}
                onChange={(e) => props.onSurveyorChange(e.target.value)}
                className={COMPACT_INPUT_CLASS}
              >
                {SURVEYOR_OPTIONS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Field Condition Score (1-5)
              </label>
              <select
                value={props.surveyScore}
                onChange={(e) => props.onSurveyScoreChange(e.target.value)}
                className={COMPACT_INPUT_CLASS}
              >
                {SURVEY_SCORE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Home Survey Field Notes * (min 5 characters)
            </label>
            <textarea
              rows={2}
              value={props.surveyNotes}
              onChange={(e) => props.onSurveyNotesChange(e.target.value)}
              placeholder="Summary of home visit findings and neighborhood confirmation."
              minLength={5}
              maxLength={600}
              required
              className={TEXTAREA_CLASS}
            />
          </div>

          {props.surveyError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {props.surveyError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={props.savingSurvey}
              className="h-8 cursor-pointer rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {props.savingSurvey ? "Saving..." : "Save Home Survey"}
            </button>
          </div>
        </fieldset>
      </form>

      <form
        onSubmit={props.onSaveDecision}
        className={`space-y-3.5 rounded-xl border p-4 ${
          isDecisionEnabled
            ? "border-slate-200 bg-white"
            : "border-slate-200/80 bg-slate-50/70 opacity-60"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                isDecisionEnabled
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200 text-slate-500"
              }`}
            >
              3
            </span>
            <h4 className="text-sm font-semibold text-slate-900">
              Final Eligibility Decision
            </h4>
          </div>
          {!isDecisionEnabled && (
            <span className="text-[11px] font-medium text-slate-500">
              Locked until Step 2 saved
            </span>
          )}
        </div>

        <fieldset disabled={!isDecisionEnabled} className="space-y-3.5">
          {isDecisionEnabled && (
            <div
              className={`rounded-lg px-3 py-2 text-xs ${
                (item.surveyScore ?? 0) <= 2
                  ? "border border-amber-200 bg-amber-50/80 text-amber-900"
                  : "border border-slate-200 bg-slate-50/70 text-slate-700"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                <span>Survey Result: Score {item.surveyScore ?? "-"}/5</span>
                <span
                  className={
                    (item.surveyScore ?? 0) <= 2
                      ? "text-amber-800"
                      : "text-emerald-700"
                  }
                >
                  {(item.surveyScore ?? 0) <= 2
                    ? "Low Need / Mismatch"
                    : "Meets Survey Threshold"}
                </span>
              </div>
              {(item.surveyScore ?? 0) <= 2 && (
                <p className="mt-1 text-[11px] text-amber-800">
                  Survey score is 2 or below. Recommended: Not Eligible.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-50 flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Final School Decision
              </label>
              <select
                value={props.finalDecision}
                onChange={(e) =>
                  props.onFinalDecisionChange(
                    e.target.value as "ELIGIBLE" | "NOT_ELIGIBLE"
                  )
                }
                className={COMPACT_INPUT_CLASS}
              >
                {FINAL_DECISION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={props.savingDecision}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="size-3.5" />
              {props.savingDecision ? "Saving..." : "Save Final Decision"}
            </button>
          </div>

          {props.decisionError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {props.decisionError}
            </p>
          )}
        </fieldset>
      </form>
    </>
  );
}
