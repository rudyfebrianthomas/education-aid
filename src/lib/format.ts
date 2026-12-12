import {
  FAMILY_CONDITION,
  FINAL_DECISION_LABELS,
  HOUSING_STATUS,
  RECOMMENDATION_LABELS,
  WORKFLOW_STATUS_LABELS,
  type FinalDecision,
  type SystemRecommendation,
  type WorkflowStatus,
} from "./constants";

const idrFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return idrFormatter.format(amount);
}

export function labelHousingStatus(value: string): string {
  return HOUSING_STATUS.find((item) => item.value === value)?.label ?? value;
}

export function labelFamilyCondition(value: string): string {
  return FAMILY_CONDITION.find((item) => item.value === value)?.label ?? value;
}

export function labelRecommendation(value: string): string {
  return RECOMMENDATION_LABELS[value as SystemRecommendation] ?? value;
}

export function labelWorkflowStatus(value: string): string {
  return WORKFLOW_STATUS_LABELS[value as WorkflowStatus] ?? value;
}

export function labelFinalDecision(value: string): string {
  return FINAL_DECISION_LABELS[value as FinalDecision] ?? value;
}

export function getDefaultReviewAction(app: {
  workflowStatus: string;
  reviewedAt: string | null;
  systemRecommendation: string;
}): "PROCEED_TO_SURVEY" | "NEEDS_VERIFICATION" | "REJECTED_INITIAL" {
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
  conditionMatches: boolean | null;
  surveyScore: number | null;
}): "ELIGIBLE" | "NOT_ELIGIBLE" {
  if (app.finalDecision === "NOT_ELIGIBLE") return "NOT_ELIGIBLE";
  if (app.finalDecision === "ELIGIBLE") return "ELIGIBLE";
  if (
    app.conditionMatches === false ||
    (app.surveyScore !== null && app.surveyScore <= 2)
  ) {
    return "NOT_ELIGIBLE";
  }
  return "ELIGIBLE";
}
