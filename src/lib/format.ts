import {
  FAMILY_CONDITION,
  FINAL_DECISION_LABELS,
  HOUSING_STATUS,
  RECOMMENDATION_LABELS,
  WORKFLOW_STATUS_LABELS,
} from "@/constants/application";
import type {
  FinalDecision,
  SystemRecommendation,
  WorkflowStatus,
} from "@/types/application";
import type { ScoreBreakdown } from "@/types/scoring";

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

export function parseScoreBreakdown(raw: string): ScoreBreakdown {
  return JSON.parse(raw) as ScoreBreakdown;
}

export function parseWarnings(raw: string): string[] {
  return JSON.parse(raw) as string[];
}
