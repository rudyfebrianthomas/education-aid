"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ASSESSOR_OPTIONS, SURVEYOR_OPTIONS } from "@/constants/application";
import {
  patchApplicationStep,
  requestApplicationDetail,
} from "@/lib/api-client";
import {
  getDefaultFinalDecision,
  getDefaultReviewAction,
  isSystemRecommendationMismatch,
} from "@/lib/workflow";
import type {
  ApplicationRow,
  DecidedFinalDecision,
  ReviewAction,
} from "@/types/application";

export function useApplicationDetail(
  applicationId: number | null,
  onUpdated: () => void
) {
  const [item, setItem] = useState<ApplicationRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [reviewAction, setReviewAction] =
    useState<ReviewAction>("PROCEED_TO_SURVEY");
  const [documentsVerified, setDocumentsVerified] = useState(false);
  const [reviewedBy, setReviewedBy] = useState<string>(ASSESSOR_OPTIONS[0]);
  const [assessorNotes, setAssessorNotes] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [surveyor, setSurveyor] = useState<string>(SURVEYOR_OPTIONS[0]);
  const [surveyScore, setSurveyScore] = useState("4");
  const [surveyNotes, setSurveyNotes] = useState("");
  const [savingSurvey, setSavingSurvey] = useState(false);
  const [surveyError, setSurveyError] = useState<string | null>(null);

  const [finalDecision, setFinalDecision] =
    useState<DecidedFinalDecision>("ELIGIBLE");
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const applyDetailData = useCallback((app: ApplicationRow) => {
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
    setSurveyNotes(app.surveyNotes ?? "");
    setFinalDecision(getDefaultFinalDecision(app));
  }, []);

  const loadDetail = useCallback(
    async (id: number) => {
      setLoading(true);
      setErrorMsg(null);
      const result = await requestApplicationDetail(id);
      if (result.ok) {
        applyDetailData(result.item);
      } else {
        setErrorMsg(result.error);
      }
      setLoading(false);
    },
    [applyDetailData]
  );

  useEffect(() => {
    if (applicationId === null) return;
    let cancelled = false;
    requestApplicationDetail(applicationId).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        applyDetailData(result.item);
      } else {
        setErrorMsg(result.error);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [applicationId, applyDetailData]);

  const isSystemMismatch =
    item !== null &&
    isSystemRecommendationMismatch(item.systemRecommendation, reviewAction);

  async function submitStep(
    endpoint: string,
    payload: Record<string, unknown>,
    fallbackError: string,
    setSaving: (v: boolean) => void,
    setFieldError: (v: string | null) => void
  ) {
    if (!item) return;
    setSaving(true);
    setFieldError(null);
    setErrorMsg(null);
    try {
      const result = await patchApplicationStep(
        item.id,
        endpoint,
        payload,
        fallbackError
      );
      if (!result.ok) {
        setFieldError(result.error);
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveReview(e: FormEvent) {
    e.preventDefault();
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
    await submitStep(
      "review",
      {
        action: reviewAction,
        documentsVerified,
        assessorNotes,
        reviewedBy,
        isOverride: isSystemMismatch,
      },
      "Failed to save assessor decision.",
      setSavingReview,
      setReviewError
    );
  }

  async function handleSaveSurvey(e: FormEvent) {
    e.preventDefault();
    if (surveyNotes.trim().length < 5) {
      setSurveyError("Home survey field notes must be at least 5 characters.");
      return;
    }
    await submitStep(
      "survey",
      {
        surveyor,
        surveyScore: Number(surveyScore),
        surveyNotes,
      },
      "Failed to save survey results.",
      setSavingSurvey,
      setSurveyError
    );
  }

  async function handleSaveDecision(e: FormEvent) {
    e.preventDefault();
    await submitStep(
      "decision",
      { finalDecision },
      "Failed to save final decision.",
      setSavingDecision,
      setDecisionError
    );
  }

  return {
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
  };
}
