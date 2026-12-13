import type {
  DecidedFinalDecision,
  FinalDecision,
  ReviewAction,
  WorkflowStatus,
} from "@/types/application";

export function getDefaultReviewAction(app: {
  workflowStatus: string;
  reviewedAt: string | null;
  systemRecommendation: string;
}): ReviewAction {
  if (app.workflowStatus === "REJECTED_INITIAL") return "REJECTED_INITIAL";
  if (
    app.workflowStatus === "PROCEED_TO_SURVEY" ||
    app.workflowStatus === "SURVEY_COMPLETED"
  ) {
    return "PROCEED_TO_SURVEY";
  }
  if (app.reviewedAt) return "NEEDS_VERIFICATION";
  if (app.systemRecommendation === "RECOMMENDED_FOR_SURVEY") {
    return "PROCEED_TO_SURVEY";
  }
  if (app.systemRecommendation === "NOT_ELIGIBLE") {
    return "REJECTED_INITIAL";
  }
  return "NEEDS_VERIFICATION";
}

export function getDefaultFinalDecision(app: {
  finalDecision: string;
  surveyScore: number | null;
}): DecidedFinalDecision {
  if (app.finalDecision === "NOT_ELIGIBLE") return "NOT_ELIGIBLE";
  if (app.finalDecision === "ELIGIBLE") return "ELIGIBLE";
  if (app.surveyScore !== null && app.surveyScore <= 2) {
    return "NOT_ELIGIBLE";
  }
  return "ELIGIBLE";
}

export function isSystemRecommendationMismatch(
  systemRecommendation: string,
  reviewAction: ReviewAction
): boolean {
  return (
    (systemRecommendation === "RECOMMENDED_FOR_SURVEY" &&
      reviewAction !== "PROCEED_TO_SURVEY") ||
    (systemRecommendation === "NOT_ELIGIBLE" &&
      reviewAction !== "REJECTED_INITIAL") ||
    (systemRecommendation === "NEEDS_VERIFICATION" &&
      reviewAction !== "NEEDS_VERIFICATION")
  );
}

export function resolveReviewTransition(action: ReviewAction): {
  workflowStatus: WorkflowStatus;
  finalDecision: FinalDecision;
} {
  const workflowStatus: WorkflowStatus =
    action === "PROCEED_TO_SURVEY"
      ? "PROCEED_TO_SURVEY"
      : action === "REJECTED_INITIAL"
        ? "REJECTED_INITIAL"
        : "INITIAL_ASSESSMENT";

  const finalDecision: FinalDecision =
    action === "REJECTED_INITIAL" ? "NOT_ELIGIBLE" : "PENDING";

  return { workflowStatus, finalDecision };
}
