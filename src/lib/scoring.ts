import {
  FamilyCondition,
  HousingStatus,
  SCORE_THRESHOLDS,
  SystemRecommendation,
} from "./constants";

export interface ScoringInput {
  parentIncome: number;
  dependentsCount: number;
  housingStatus: HousingStatus;
  familyCondition: FamilyCondition;
  hasHardshipLetter: boolean;
  hardshipFileName?: string | null;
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
  summaryReason: string;
}

function scoreIncomePerCapita(perCapita: number): number {
  if (perCapita <= 400_000) return 40;
  if (perCapita <= 750_000) return 32;
  if (perCapita <= 1_250_000) return 22;
  if (perCapita <= 2_000_000) return 12;
  return 0;
}

function scoreHardshipAndAidCard(
  hasHardshipLetter: boolean,
  hasFile: boolean,
  hasAidCard: boolean
): number {
  let score = 0;
  if (hasHardshipLetter) {
    score += hasFile ? 18 : 8;
  }
  if (hasAidCard) {
    score += 7;
  }
  return score;
}

function scoreDependents(dependentsCount: number): number {
  if (dependentsCount >= 5) return 15;
  if (dependentsCount >= 3) return 10;
  if (dependentsCount === 2) return 5;
  return 2;
}

function scoreHousingStatus(status: HousingStatus): number {
  switch (status) {
    case "uninhabitable":
      return 10;
    case "staying_with_family":
      return 8;
    case "rented":
      return 6;
    case "owned":
      return 2;
  }
}

function scoreFamilyCondition(condition: FamilyCondition): number {
  switch (condition) {
    case "orphan_both":
      return 10;
    case "orphan_father":
    case "orphan_mother":
      return 7;
    case "complete":
      return 0;
  }
}

export function calculateInitialScore(input: ScoringInput): ScoringResult {
  const safeDependents = Math.max(1, input.dependentsCount);
  const safeIncome = Math.max(0, input.parentIncome);
  const incomePerCapita = Math.round(safeIncome / safeDependents);
  const hasFile = Boolean(
    input.hardshipFileName && input.hardshipFileName.trim().length > 0
  );

  const breakdown: ScoreBreakdown = {
    incomePerCapita: scoreIncomePerCapita(incomePerCapita),
    hardshipAndAidCard: scoreHardshipAndAidCard(
      input.hasHardshipLetter,
      hasFile,
      input.hasAidCard
    ),
    dependents: scoreDependents(safeDependents),
    housingStatus: scoreHousingStatus(input.housingStatus),
    familyCondition: scoreFamilyCondition(input.familyCondition),
  };

  const totalScore =
    breakdown.incomePerCapita +
    breakdown.hardshipAndAidCard +
    breakdown.dependents +
    breakdown.housingStatus +
    breakdown.familyCondition;

  const warnings: string[] = [];
  const documentAnomaly = input.hasHardshipLetter && !hasFile;

  if (documentAnomaly) {
    warnings.push(
      "Declared Financial Hardship Letter (SKTM), but supporting file has not been uploaded."
    );
  }
  if (safeIncome === 0) {
    warnings.push(
      "Parent monthly income is recorded as IDR 0; requires confirmation during verification."
    );
  }
  if (
    !input.hasHardshipLetter &&
    !input.hasAidCard &&
    totalScore >= SCORE_THRESHOLDS.SURVEY_RECOMMENDATION
  ) {
    warnings.push(
      "High financial need score without a Hardship Letter (SKTM) or Aid Card attachment."
    );
  }

  let systemRecommendation: SystemRecommendation;
  let summaryReason: string;

  if (documentAnomaly && totalScore >= SCORE_THRESHOLDS.MANUAL_VERIFICATION) {
    systemRecommendation = "NEEDS_VERIFICATION";
    summaryReason =
      "Score meets threshold, but the Financial Hardship Letter (SKTM) attachment is incomplete.";
  } else if (totalScore >= SCORE_THRESHOLDS.SURVEY_RECOMMENDATION) {
    systemRecommendation = "RECOMMENDED_FOR_SURVEY";
    summaryReason = `Score ${totalScore}/100 meets the minimum threshold (>=${SCORE_THRESHOLDS.SURVEY_RECOMMENDATION}) to proceed to home survey.`;
  } else if (totalScore >= SCORE_THRESHOLDS.MANUAL_VERIFICATION) {
    systemRecommendation = "NEEDS_VERIFICATION";
    summaryReason = `Score ${totalScore}/100 falls in the borderline range (${SCORE_THRESHOLDS.MANUAL_VERIFICATION}-${SCORE_THRESHOLDS.SURVEY_RECOMMENDATION - 1}) and requires assessor review.`;
  } else {
    systemRecommendation = "NOT_ELIGIBLE";
    summaryReason = `Score ${totalScore}/100 is below the minimum threshold (${SCORE_THRESHOLDS.MANUAL_VERIFICATION}).`;
  }

  return {
    totalScore,
    incomePerCapita,
    breakdown,
    documentAnomaly,
    warnings,
    systemRecommendation,
    summaryReason,
  };
}
