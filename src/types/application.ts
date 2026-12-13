import type { z } from "zod";
import type {
  FAMILY_CONDITION,
  FINAL_DECISION_OPTIONS,
  HOUSING_STATUS,
  REVIEW_ACTION_OPTIONS,
} from "@/constants/application";
import type { applications } from "@/db/schema";
import type { applicationInputSchema } from "@/lib/validation";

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

export type ReviewAction = (typeof REVIEW_ACTION_OPTIONS)[number]["value"];
export type DecidedFinalDecision =
  (typeof FINAL_DECISION_OPTIONS)[number]["value"];

export type SortColumn =
  | "totalScore"
  | "createdAt"
  | "incomePerCapita"
  | "fullName";

export type SortDirection = "asc" | "desc";

export type ApplicationRow = typeof applications.$inferSelect;
export type NewApplicationRow = typeof applications.$inferInsert;

export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export interface DummyApplicantDraft {
  studentId: string;
  fullName: string;
  grade: string;
  address: string;
  phoneNumber: string;
  parentIncome: number;
  dependentsCount: number;
  housingStatus: HousingStatus;
  familyCondition: FamilyCondition;
  hasHardshipLetter: boolean;
  hardshipFileName: string | null;
  hardshipFileSize: number | null;
  hasAidCard: boolean;
}

export interface ApplicationListParams {
  page?: number;
  pageSize?: number;
  q?: string;
  workflowStatus?: string;
  recommendation?: string;
  finalDecision?: string;
  anomalyOnly?: boolean;
  sortBy?: SortColumn;
  sortDir?: SortDirection;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface DashboardStats {
  totalApplications: number;
  recommendedForSurvey: number;
  needsVerification: number;
  notEligibleInitial: number;
  proceedToSurvey: number;
  surveyCompleted: number;
  eligibleFinal: number;
  documentAnomalies: number;
  averageScore: number;
}

export type DashboardTab = "applications" | "submit";
