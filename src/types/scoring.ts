import type {
  FamilyCondition,
  HousingStatus,
  SystemRecommendation,
} from "./application";

export interface ScoringInput {
  parentIncome: number;
  dependentsCount: number;
  housingStatus: HousingStatus;
  familyCondition: FamilyCondition;
  hasHardshipLetter: boolean;
  hardshipFileName?: string | null;
  documentsVerified?: boolean;
  hasAidCard: boolean;
}

export interface ScoreBreakdown {
  incomePerCapita: number;
  hardshipAndAidCard: number;
  dependents: number;
  housingStatus: number;
  familyCondition: number;
}

export interface ScoringResult {
  totalScore: number;
  incomePerCapita: number;
  breakdown: ScoreBreakdown;
  documentAnomaly: boolean;
  warnings: string[];
  systemRecommendation: SystemRecommendation;
}
