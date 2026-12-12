"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  X,
} from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import {
  ASSESSOR_OPTIONS,
  SCORING_CRITERIA_META,
  SURVEYOR_OPTIONS,
} from "@/lib/constants";
import {
  formatCurrency,
  getDefaultFinalDecision,
  getDefaultReviewAction,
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

export function ApplicationDrawer({
  applicationId,
  onClose,
  onUpdated,
}: ApplicationDrawerProps) {
  const [item, setItem] = useState<ApplicationRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Assessor review form state
  const [reviewAction, setReviewAction] = useState<
    "PROCEED_TO_SURVEY" | "NEEDS_VERIFICATION" | "REJECTED_INITIAL"
  >("PROCEED_TO_SURVEY");
  const [documentsVerified, setDocumentsVerified] = useState(false);
  const [reviewedBy, setReviewedBy] = useState<string>(ASSESSOR_OPTIONS[0]);
  const [assessorNotes, setAssessorNotes] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Survey form state
  const [surveyor, setSurveyor] = useState<string>(SURVEYOR_OPTIONS[0]);
  const [surveyScore, setSurveyScore] = useState("4");
  const [conditionMatches, setConditionMatches] = useState(true);
  const [surveyNotes, setSurveyNotes] = useState("");
  const [finalDecision, setFinalDecision] = useState<"ELIGIBLE" | "NOT_ELIGIBLE">(
    "ELIGIBLE"
  );
  const [savingSurvey, setSavingSurvey] = useState(false);
  const [surveyError, setSurveyError] = useState<string | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  function applyDetailData(data: { item: ApplicationRow }) {
    const app = data.item;
    setItem(app);
    setReviewError(null);
    setSurveyError(null);
    setDecisionError(null);

    setDocumentsVerified(app.documentsVerified);
    setAssessorNotes(app.assessorNotes ?? "");
    if (
      app.reviewedBy &&
      (ASSESSOR_OPTIONS as readonly string[]).includes(app.reviewedBy)
    ) {
      setReviewedBy(app.reviewedBy);
    }
    setReviewAction(getDefaultReviewAction(app));

    if (
      app.surveyor &&
      (SURVEYOR_OPTIONS as readonly string[]).includes(app.surveyor)
    ) {
      setSurveyor(app.surveyor);
    }
    if (app.surveyScore) setSurveyScore(String(app.surveyScore));
    if (app.conditionMatches !== null) setConditionMatches(app.conditionMatches);
    setSurveyNotes(app.surveyNotes ?? "");
    setFinalDecision(getDefaultFinalDecision(app));
  }

  async function loadDetail(id: number) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to load application details.");
        return;
      }
      applyDetailData(data);
    } catch {
      setErrorMsg("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (applicationId === null) return;
    let cancelled = false;
    fetch(`/api/applications/${applicationId}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setErrorMsg(data.error ?? "Failed to load application details.");
          return;
        }
        applyDetailData(data);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Failed to connect to the server.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  if (applicationId === null) return null;

  const breakdown: ScoreBreakdown | null = item
    ? (JSON.parse(item.scoreBreakdownJson) as ScoreBreakdown)
    : null;
  const warnings: string[] = item
    ? (JSON.parse(item.warningsJson) as string[])
    : [];

  const isSystemMismatch =
    item !== null &&
    ((item.systemRecommendation === "RECOMMENDED_FOR_SURVEY" &&
      reviewAction !== "PROCEED_TO_SURVEY") ||
      (item.systemRecommendation === "NOT_ELIGIBLE" &&
        reviewAction !== "REJECTED_INITIAL") ||
      (item.systemRecommendation === "NEEDS_VERIFICATION" &&
        reviewAction !== "NEEDS_VERIFICATION"));

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    if (reviewAction === "PROCEED_TO_SURVEY" && !documentsVerified) {
      setReviewError(
        "Supporting documents must be verified by operator before recommending for home survey."
      );
      return;
    }
    if (isSystemMismatch && assessorNotes.trim().length < 5) {
      setReviewError(
        "A reason of at least 5 characters is required when overriding the system recommendation."
      );
      return;
    }
    setSavingReview(true);
    setReviewError(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${item.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: reviewAction,
          documentsVerified,
          assessorNotes,
          reviewedBy,
          isOverride: isSystemMismatch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstIssue = Object.values(
          (data.issues ?? {}) as Record<string, string[] | undefined>
        ).flat()[0];
        setReviewError(
          firstIssue ?? data.error ?? "Failed to save assessor decision."
        );
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setReviewError("Failed to submit assessor review.");
    } finally {
      setSavingReview(false);
    }
  }

  async function handleSaveSurvey(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    if (surveyNotes.trim().length < 5) {
      setSurveyError("Home survey field notes must be at least 5 characters.");
      return;
    }
    setSavingSurvey(true);
    setSurveyError(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${item.id}/survey`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyor,
          surveyScore: Number(surveyScore),
          conditionMatches,
          surveyNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstIssue = Object.values(
          (data.issues ?? {}) as Record<string, string[] | undefined>
        ).flat()[0];
        setSurveyError(
          firstIssue ?? data.error ?? "Failed to save survey results."
        );
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setSurveyError("Failed to submit survey results.");
    } finally {
      setSavingSurvey(false);
    }
  }

  async function handleSaveDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setSavingDecision(true);
    setDecisionError(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${item.id}/decision`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ finalDecision }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstIssue = Object.values(
          (data.issues ?? {}) as Record<string, string[] | undefined>
        ).flat()[0];
        setDecisionError(
          firstIssue ?? data.error ?? "Failed to save final decision."
        );
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setDecisionError("Failed to submit final decision.");
    } finally {
      setSavingDecision(false);
    }
  }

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
        {/* Header */}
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

        {/* Body */}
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
              {/* Applicant Summary */}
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
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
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

              {/* Warnings */}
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

              {/* Scoring Breakdown */}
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

              {/* Step 1: Assessor Review Form */}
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
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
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
                        setReviewAction(
                          e.target.value as
                            | "PROCEED_TO_SURVEY"
                            | "NEEDS_VERIFICATION"
                            | "REJECTED_INITIAL"
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="PROCEED_TO_SURVEY">
                        Recommend for Home Survey
                      </option>
                      <option value="NEEDS_VERIFICATION">
                        Hold / Needs Further Verification
                      </option>
                      <option value="REJECTED_INITIAL">
                        Reject at Initial Stage
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Assessor / Reviewer Name
                    </label>
                    <select
                      value={reviewedBy}
                      onChange={(e) => setReviewedBy(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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

              {/* Step 2: Home Survey Form */}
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
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="5">5 - High Need</option>
                        <option value="4">4 - In Need</option>
                        <option value="3">3 - Moderate Need</option>
                        <option value="2">2 - Low Priority</option>
                        <option value="1">1 - Mismatch / Sufficient</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={conditionMatches}
                      onChange={(e) => setConditionMatches(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Field observations match submitted application and SKTM
                  </label>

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
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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

              {/* Step 3: Final Eligibility Decision Form */}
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
                          ? "bg-emerald-600 text-white"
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
                        item.conditionMatches === false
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
                            item.conditionMatches === false
                              ? "text-amber-800"
                              : "text-emerald-700"
                          }
                        >
                          {item.conditionMatches === false
                            ? "Field Mismatch Flagged"
                            : "Verified Match with SKTM"}
                        </span>
                      </div>
                      {item.conditionMatches === false && (
                        <p className="mt-1 text-[11px] text-amber-800">
                          Field observations did not match the submitted application or SKTM. Recommended: Not Eligible.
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
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="ELIGIBLE">Eligible for Aid</option>
                        <option value="NOT_ELIGIBLE">Not Eligible</option>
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
