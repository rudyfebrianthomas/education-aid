"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApplicationRow } from "@/db/schema";
import {
  ASSESSOR_OPTIONS,
  SURVEYOR_OPTIONS,
  type DecidedFinalDecision,
  type ReviewAction,
} from "@/lib/constants";
import { getDefaultFinalDecision, getDefaultReviewAction } from "@/lib/format";

function extractFirstApiError(
  data: { error?: string; issues?: Record<string, string[] | undefined> },
  fallback: string
): string {
  const firstIssue = Object.values(data.issues ?? {}).flat()[0];
  return firstIssue ?? data.error ?? fallback;
}

async function requestApplicationDetail(
  id: number
): Promise<
  { ok: true; item: ApplicationRow } | { ok: false; error: string }
> {
  try {
    const res = await fetch(`/api/applications/${id}`);
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: data.error ?? "Failed to load application details.",
      };
    }
    return { ok: true, item: data.item };
  } catch {
    return { ok: false, error: "Failed to connect to the server." };
  }
}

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

  const applyDetailData = useCallback((data: { item: ApplicationRow }) => {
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
    setSurveyNotes(app.surveyNotes ?? "");
    setFinalDecision(getDefaultFinalDecision(app));
  }, []);

  const loadDetail = useCallback(
    async (id: number) => {
      setLoading(true);
      setErrorMsg(null);
      const result = await requestApplicationDetail(id);
      if (result.ok) {
        applyDetailData({ item: result.item });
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
        applyDetailData({ item: result.item });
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
    ((item.systemRecommendation === "RECOMMENDED_FOR_SURVEY" &&
      reviewAction !== "PROCEED_TO_SURVEY") ||
      (item.systemRecommendation === "NOT_ELIGIBLE" &&
        reviewAction !== "REJECTED_INITIAL") ||
      (item.systemRecommendation === "NEEDS_VERIFICATION" &&
        reviewAction !== "NEEDS_VERIFICATION"));

  async function submitPatch(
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
      const res = await fetch(`/api/applications/${item.id}/${endpoint}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFieldError(extractFirstApiError(data, fallbackError));
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setFieldError(fallbackError);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveReview(e: React.FormEvent) {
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
    await submitPatch(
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

  async function handleSaveSurvey(e: React.FormEvent) {
    e.preventDefault();
    if (surveyNotes.trim().length < 5) {
      setSurveyError("Home survey field notes must be at least 5 characters.");
      return;
    }
    await submitPatch(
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

  async function handleSaveDecision(e: React.FormEvent) {
    e.preventDefault();
    await submitPatch(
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
