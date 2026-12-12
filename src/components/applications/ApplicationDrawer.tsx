"use client";

import { X } from "lucide-react";
import { useApplicationDetail } from "@/hooks/useApplicationDetail";
import type { ScoreBreakdown } from "@/lib/scoring";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  WorkflowStatusBadge,
} from "../ui/StatusBadges";
import { ApplicantSummaryCard } from "./ApplicantSummaryCard";
import { DrawerSteps } from "./DrawerSteps";
import { ScoreBreakdownCard } from "./ScoreBreakdownCard";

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
  const detail = useApplicationDetail(applicationId, onUpdated);

  if (applicationId === null) return null;

  const { item, loading, errorMsg } = detail;
  const breakdown: ScoreBreakdown | null = item
    ? (JSON.parse(item.scoreBreakdownJson) as ScoreBreakdown)
    : null;
  const warnings: string[] = item
    ? (JSON.parse(item.warningsJson) as string[])
    : [];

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
            <X className="size-5" />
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
              <ApplicantSummaryCard item={item} warnings={warnings} />
              <ScoreBreakdownCard
                totalScore={item.totalScore}
                breakdown={breakdown}
              />
              <DrawerSteps
                item={item}
                reviewAction={detail.reviewAction}
                onReviewActionChange={detail.setReviewAction}
                documentsVerified={detail.documentsVerified}
                onDocumentsVerifiedChange={detail.setDocumentsVerified}
                reviewedBy={detail.reviewedBy}
                onReviewedByChange={detail.setReviewedBy}
                assessorNotes={detail.assessorNotes}
                onAssessorNotesChange={detail.setAssessorNotes}
                savingReview={detail.savingReview}
                reviewError={detail.reviewError}
                isSystemMismatch={detail.isSystemMismatch}
                onSaveReview={detail.handleSaveReview}
                surveyor={detail.surveyor}
                onSurveyorChange={detail.setSurveyor}
                surveyScore={detail.surveyScore}
                onSurveyScoreChange={detail.setSurveyScore}
                surveyNotes={detail.surveyNotes}
                onSurveyNotesChange={detail.setSurveyNotes}
                savingSurvey={detail.savingSurvey}
                surveyError={detail.surveyError}
                onSaveSurvey={detail.handleSaveSurvey}
                finalDecision={detail.finalDecision}
                onFinalDecisionChange={detail.setFinalDecision}
                savingDecision={detail.savingDecision}
                decisionError={detail.decisionError}
                onSaveDecision={detail.handleSaveDecision}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
