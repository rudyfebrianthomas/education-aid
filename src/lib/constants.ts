export const HOUSING_STATUS = [
  { value: "uninhabitable", label: "Uninhabitable / Emergency" },
  { value: "staying_with_family", label: "Staying with Relatives" },
  { value: "rented", label: "Rented / Leased" },
  { value: "owned", label: "Self-Owned" },
] as const;

export const FAMILY_CONDITION = [
  { value: "orphan_both", label: "Both Parents Deceased" },
  { value: "orphan_father", label: "Father Deceased" },
  { value: "orphan_mother", label: "Mother Deceased" },
  { value: "complete", label: "Both Parents Living" },
] as const;

export type HousingStatus = (typeof HOUSING_STATUS)[number]["value"];
export type FamilyCondition = (typeof FAMILY_CONDITION)[number]["value"];

export type SystemRecommendation =
  | "RECOMMENDED_FOR_SURVEY"
  | "NEEDS_VERIFICATION"
  | "NOT_ELIGIBLE";

export type WorkflowStatus =
  | "INITIAL_ASSESSMENT"
  | "PROCEED_TO_SURVEY"
  | "SURVEY_COMPLETED"
  | "REJECTED_INITIAL";

export type FinalDecision = "PENDING" | "ELIGIBLE" | "NOT_ELIGIBLE";

const SCORING_WEIGHTS = {
  incomePerCapita: 40,
  hardshipAndAidCard: 25,
  dependents: 15,
  housingStatus: 10,
  familyCondition: 10,
} as const;

export const SCORING_CRITERIA_META = [
  {
    key: "incomePerCapita",
    label: "Income per Capita",
    max: SCORING_WEIGHTS.incomePerCapita,
  },
  {
    key: "hardshipAndAidCard",
    label: "Hardship Letter & Aid Card",
    max: SCORING_WEIGHTS.hardshipAndAidCard,
  },
  {
    key: "dependents",
    label: "Family Dependents",
    max: SCORING_WEIGHTS.dependents,
  },
  {
    key: "housingStatus",
    label: "Housing Status",
    max: SCORING_WEIGHTS.housingStatus,
  },
  {
    key: "familyCondition",
    label: "Family Condition",
    max: SCORING_WEIGHTS.familyCondition,
  },
] as const;

export const SCORE_THRESHOLDS = {
  SURVEY_RECOMMENDATION: 70,
  MANUAL_VERIFICATION: 50,
} as const;

export const GRADE_OPTIONS = [
  "10-1",
  "10-2",
  "10-3",
  "10-4",
  "10-5",
  "10-6",
  "11-IPA-1",
  "11-IPA-2",
  "11-IPS-1",
  "11-IPS-2",
  "11-IPS-3",
  "12-IPA-1",
  "12-IPA-2",
  "12-IPS-1",
  "12-IPS-2",
] as const;

export const ASSESSOR_OPTIONS = [
  "Drs. Hendra Wijaya, M.Pd",
  "Siti Rahmawati, S.Pd",
  "Budi Santoso, M.Pd",
] as const;

export const SURVEYOR_OPTIONS = [
  "Survey Team A (Rizky)",
  "Survey Team B (Rina)",
  "Survey Team C (Dedi)",
] as const;

export const RECOMMENDATION_LABELS: Record<SystemRecommendation, string> = {
  RECOMMENDED_FOR_SURVEY: "Recommended for Survey",
  NEEDS_VERIFICATION: "Needs Manual Verification",
  NOT_ELIGIBLE: "Not Eligible",
};

export const WORKFLOW_STATUS_LABELS: Record<WorkflowStatus, string> = {
  INITIAL_ASSESSMENT: "Initial Assessment",
  PROCEED_TO_SURVEY: "Proceed to Home Survey",
  SURVEY_COMPLETED: "Survey Completed",
  REJECTED_INITIAL: "Rejected at Initial Stage",
};

export const FINAL_DECISION_LABELS: Record<FinalDecision, string> = {
  PENDING: "Pending Decision",
  ELIGIBLE: "Eligible for Aid",
  NOT_ELIGIBLE: "Not Eligible",
};

export const SORT_OPTIONS = [
  { value: "totalScore:desc", label: "Highest Score" },
  { value: "totalScore:asc", label: "Lowest Score" },
  { value: "incomePerCapita:asc", label: "Lowest Per Capita Income" },
  { value: "createdAt:desc", label: "Newest Applications" },
  { value: "fullName:asc", label: "Name A-Z" },
] as const;

export const RECOMMENDATION_FILTER_OPTIONS = [
  { value: "ALL", label: "All Recommendations" },
  { value: "RECOMMENDED_FOR_SURVEY", label: "Recommended for Survey" },
  { value: "NEEDS_VERIFICATION", label: "Needs Verification" },
  { value: "NOT_ELIGIBLE", label: "Not Eligible" },
] as const;

export const WORKFLOW_FILTER_OPTIONS = [
  { value: "ALL", label: "All Stages" },
  { value: "INITIAL_ASSESSMENT", label: "Initial Assessment" },
  { value: "PROCEED_TO_SURVEY", label: "Proceed to Survey" },
  { value: "SURVEY_COMPLETED", label: "Survey Completed" },
  { value: "REJECTED_INITIAL", label: "Rejected Initially" },
] as const;

export const FINAL_DECISION_FILTER_OPTIONS = [
  { value: "ALL", label: "All Final Decisions" },
  { value: "PENDING", label: "Pending" },
  { value: "ELIGIBLE", label: "Eligible for Aid" },
  { value: "NOT_ELIGIBLE", label: "Not Eligible" },
] as const;

export const REVIEW_ACTION_OPTIONS = [
  { value: "PROCEED_TO_SURVEY", label: "Recommend for Home Survey" },
  { value: "NEEDS_VERIFICATION", label: "Hold / Needs Further Verification" },
  { value: "REJECTED_INITIAL", label: "Reject at Initial Stage" },
] as const;

export const SURVEY_SCORE_OPTIONS = [
  { value: "5", label: "5 - High Need" },
  { value: "4", label: "4 - In Need" },
  { value: "3", label: "3 - Moderate Need" },
  { value: "2", label: "2 - Low Priority" },
  { value: "1", label: "1 - Mismatch / Sufficient" },
] as const;

export const FINAL_DECISION_OPTIONS = [
  { value: "ELIGIBLE", label: "Eligible for Aid" },
  { value: "NOT_ELIGIBLE", label: "Not Eligible" },
] as const;

export type ReviewAction = (typeof REVIEW_ACTION_OPTIONS)[number]["value"];
export type DecidedFinalDecision =
  (typeof FINAL_DECISION_OPTIONS)[number]["value"];
export type SortColumn =
  | "totalScore"
  | "createdAt"
  | "incomePerCapita"
  | "fullName";
