"use client";

import { AlertTriangle, CheckCircle2, FileText, X } from "lucide-react";
import {
  useApplicationDetail,
  type ReviewAction,
} from "@/hooks/useApplicationDetail";
import {
  ASSESSOR_OPTIONS,
  FINAL_DECISION_OPTIONS,
  REVIEW_ACTION_OPTIONS,
  SCORING_CRITERIA_META,
  SURVEY_SCORE_OPTIONS,
  SURVEYOR_OPTIONS,
} from "@/lib/constants";
import {
  formatCurrency,
  labelFamilyCondition,
  labelHousingStatus,
} from "@/lib/format";
import type { ScoreBreakdown } from "@/lib/scoring";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  WorkflowStatusBadge,
} from "./StatusBadges";

interface ApplicationDrawerProps {
  applicationId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}

const INPUT_CLASS =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20";

export function ApplicationDrawer({
  applicationId,
  onClose,
  onUpdated,
}: ApplicationDrawerProps) {
  const {
    item,
    loading,
    errorMsg,
    reviewAction,
    setReviewAction,
    documentsVerified,
    setDocumentsVerified,
    reviewedBy,
    setReviewedBy,
    assessorNotes,
    setAssessorNotes,
    savingReview,
    reviewError,
    isSystemMismatch,
    handleSaveReview,
    surveyor,
    setSurveyor,
    surveyScore,
    setSurveyScore,
    surveyNotes,
    setSurveyNotes,
    savingSurvey,
    surveyError,
    handleSaveSurvey,
    finalDecision,
    setFinalDecision,
    savingDecision,
    decisionError,
    handleSaveDecision,
  } = useApplicationDetail(applicationId, onUpdated);

  if (applicationId === null) return null;

  const breakdown: ScoreBreakdown | null = item
    ? (JSON.parse(item.scoreBreakdownJson) as ScoreBreakdown)
    : null;
  const warnings: string[] = item
    ? (JSON.parse(item.warningsJson) as string[])
    : [];

  const isSurveyEnabled =
    item?.workflowStatus === "PROCEED_TO_SURVEY" ||
    item?.workflowStatus === "SURVEY_COMPLETED";
  const isDecisionEnabled = item?.workflowStatus === "SURVEY_COMPLETED";

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Application review"
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-slate-900">
                {item ? item.fullName : "Loading Details..."}
              </h3>
              {item && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                  {item.studentId} · {item.grade}
                </span>
              )}
            </div>
            {item && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <WorkflowStatusBadge value={item.workflowStatus} />
                <RecommendationBadge value={item.systemRecommendation} />
                <FinalDecisionBadge value={item.finalDecision} />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {loading && !item && (
            <p className="text-sm text-slate-500">Loading application data...</p>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {item && breakdown && (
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
                    <span className="text-[11px] text-slate-400">
                      Parent Income
                    </span>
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
                    <span className="text-[11px] text-slate-400">
                      Family Condition
                    </span>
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
                    <FileText className="h-3.5 w-3.5 text-slate-400" />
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
                      item.documentsVerified
                        ? "text-emerald-700"
                        : "text-slate-500"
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
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Validation Warnings</span>
                  </div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px]">
                    {warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <section className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Initial Score Breakdown
                  </h4>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {item.totalScore}
                    <span className="text-xs font-normal text-slate-400">
                      /100
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
                  {SCORING_CRITERIA_META.map((crit) => (
                    <div
                      key={crit.key}
                      className="flex items-center justify-between py-1"
                    >
                      <span className="text-slate-600">{crit.label}</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {breakdown[crit.key]}
                        <span className="font-normal text-slate-400">
                          /{crit.max}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <form
                onSubmit={handleSaveReview}
                className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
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
                    checked={documentsVerified}
                    onChange={(e) => setDocumentsVerified(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded-sm border-slate-300 text-blue-600"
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
                      value={reviewAction}
                      onChange={(e) =>
                        setReviewAction(e.target.value as ReviewAction)
                      }
                      className={INPUT_CLASS}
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
                      value={reviewedBy}
                      onChange={(e) => setReviewedBy(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      {ASSESSOR_OPTIONS.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {isSystemMismatch && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                    Differs from system recommendation (override). Written note required below.
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Assessor Notes {isSystemMismatch ? "*" : "(Optional)"}
                  </label>
                  <textarea
                    rows={2}
                    value={assessorNotes}
                    onChange={(e) => setAssessorNotes(e.target.value)}
                    placeholder="Example: SKTM verified, eligible for home survey queue."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                {reviewError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {reviewError}
                  </p>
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
              </form>

              <form
                onSubmit={handleSaveSurvey}
                className={`space-y-3.5 rounded-xl border p-4 ${
                  isSurveyEnabled
                    ? "border-slate-200 bg-white"
                    : "border-slate-200/80 bg-slate-50/70 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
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
                        value={surveyor}
                        onChange={(e) => setSurveyor(e.target.value)}
                        className={INPUT_CLASS}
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
                        value={surveyScore}
                        onChange={(e) => setSurveyScore(e.target.value)}
                        className={INPUT_CLASS}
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
                      value={surveyNotes}
                      onChange={(e) => setSurveyNotes(e.target.value)}
                      placeholder="Summary of home visit findings and neighborhood confirmation."
                      minLength={5}
                      maxLength={600}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {surveyError && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {surveyError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSurvey}
                      className="h-8 cursor-pointer rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                    >
                      {savingSurvey ? "Saving..." : "Save Home Survey"}
                    </button>
                  </div>
                </fieldset>
              </form>

              <form
                onSubmit={handleSaveDecision}
                className={`space-y-3.5 rounded-xl border p-4 ${
                  isDecisionEnabled
                    ? "border-slate-200 bg-white"
                    : "border-slate-200/80 bg-slate-50/70 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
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
                        <span>
                          Survey Result: Score {item.surveyScore ?? "-"}/5
                        </span>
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
                    <div className="min-w-[200px] flex-1">
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Final School Decision
                      </label>
                      <select
                        value={finalDecision}
                        onChange={(e) =>
                          setFinalDecision(
                            e.target.value as "ELIGIBLE" | "NOT_ELIGIBLE"
                          )
                        }
                        className={INPUT_CLASS}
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
                      disabled={savingDecision}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {savingDecision ? "Saving..." : "Save Final Decision"}
                    </button>
                  </div>

                  {decisionError && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {decisionError}
                    </p>
                  )}
                </fieldset>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
