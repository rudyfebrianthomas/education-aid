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

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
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
