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
