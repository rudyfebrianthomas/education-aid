import {
  ASSESSOR_OPTIONS,
  GRADE_OPTIONS,
  SURVEYOR_OPTIONS,
} from "@/constants/application";
import {
  SEED_APPLICATIONS_COUNT,
  SEED_BASE_DATE_ISO,
  SEED_RNG_SEED,
} from "@/constants/dummy-data";
import { generateDummyApplicantDraft } from "@/lib/dummy-application";
import { calculateInitialScore } from "@/lib/scoring";
import type {
  FinalDecision,
  NewApplicationRow,
  WorkflowStatus,
} from "@/types/application";
import type { ScoringResult } from "@/types/scoring";

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDemoWorkflowFields(
  index: number,
  baseDate: number,
  createdAt: string,
  rand: () => number,
  hardshipFileName: string | null,
  score: ScoringResult
) {
  let updatedAt = createdAt;
  let workflowStatus: WorkflowStatus = "INITIAL_ASSESSMENT";
  let documentsVerified = Boolean(hardshipFileName && rand() < 0.45);
  let assessorNotes: string | null = null;
  let reviewedBy: string | null = null;
  let reviewedAt: string | null = null;
  let isOverride = false;
  let surveyor: string | null = null;
  let surveyScore: number | null = null;
  let surveyNotes: string | null = null;
  let surveyedAt: string | null = null;
  let finalDecision: FinalDecision = "PENDING";

  // Pre-process first ~160 students so all workflow stages have realistic demo entries
  if (index < 160) {
    reviewedBy = ASSESSOR_OPTIONS[index % ASSESSOR_OPTIONS.length];
    reviewedAt = new Date(
      baseDate + (index + 30) * 20 * 60 * 1000
    ).toISOString();
    updatedAt = reviewedAt;
    documentsVerified = !score.documentAnomaly;

    if (score.systemRecommendation === "RECOMMENDED_FOR_SURVEY") {
      workflowStatus = "PROCEED_TO_SURVEY";
      assessorNotes =
        "Meets initial eligibility criteria; scheduled for home survey.";

      // Complete survey for first 70 eligible entries
      if (index < 70) {
        workflowStatus = "SURVEY_COMPLETED";
        surveyor = SURVEYOR_OPTIONS[index % SURVEYOR_OPTIONS.length];
        surveyedAt = new Date(
          baseDate + (index + 90) * 25 * 60 * 1000
        ).toISOString();
        updatedAt = surveyedAt;
        const validCondition = rand() < 0.85;
        surveyScore = validCondition
          ? Math.floor(rand() * 2) + 4
          : Math.floor(rand() * 2) + 1;
        finalDecision = validCondition ? "ELIGIBLE" : "NOT_ELIGIBLE";
        surveyNotes = validCondition
          ? "Observed housing conditions and dependents match the submitted documents."
          : "Observed household economic condition is better than stated in the application.";
      }
    } else if (score.systemRecommendation === "NOT_ELIGIBLE") {
      workflowStatus = "REJECTED_INITIAL";
      finalDecision = "NOT_ELIGIBLE";
      assessorNotes = "Did not meet minimum initial assessment score.";
    } else if (index % 7 === 0) {
      // Demonstrate assessor override with audit reason
      isOverride = true;
      workflowStatus = "PROCEED_TO_SURVEY";
      assessorNotes =
        "Assessor override: homeroom teacher confirmed urgent family hardship.";
    }
  }

  return {
    documentsVerified,
    workflowStatus,
    isOverride,
    assessorNotes,
    reviewedBy,
    reviewedAt,
    surveyor,
    surveyScore,
    surveyNotes,
    surveyedAt,
    finalDecision,
    updatedAt,
  };
}

export function generateDummyApplications(
  count = SEED_APPLICATIONS_COUNT
): NewApplicationRow[] {
  const rand = createRng(SEED_RNG_SEED);
  const rows: NewApplicationRow[] = [];
  const baseDate = new Date(SEED_BASE_DATE_ISO).getTime();

  for (let i = 0; i < count; i++) {
    const studentId = `008${String(1000000 + i).padStart(7, "0")}`;
    const draft = generateDummyApplicantDraft(
      rand,
      studentId,
      GRADE_OPTIONS[i % GRADE_OPTIONS.length]
    );

    const score = calculateInitialScore({
      parentIncome: draft.parentIncome,
      dependentsCount: draft.dependentsCount,
      housingStatus: draft.housingStatus,
      familyCondition: draft.familyCondition,
      hasHardshipLetter: draft.hasHardshipLetter,
      hardshipFileName: draft.hardshipFileName,
      hasAidCard: draft.hasAidCard,
    });

    const createdAt = new Date(baseDate + i * 18 * 60 * 1000).toISOString();
    const workflow = buildDemoWorkflowFields(
      i,
      baseDate,
      createdAt,
      rand,
      draft.hardshipFileName,
      score
    );

    rows.push({
      studentId,
      fullName: draft.fullName,
      grade: draft.grade,
      address: draft.address,
      phoneNumber: draft.phoneNumber,
      parentIncome: draft.parentIncome,
      dependentsCount: draft.dependentsCount,
      incomePerCapita: score.incomePerCapita,
      housingStatus: draft.housingStatus,
      familyCondition: draft.familyCondition,
      hasHardshipLetter: draft.hasHardshipLetter,
      hardshipFileName: draft.hardshipFileName,
      hardshipFileSize: draft.hardshipFileSize,
      hasAidCard: draft.hasAidCard,
      totalScore: score.totalScore,
      scoreBreakdownJson: JSON.stringify(score.breakdown),
      documentAnomaly: score.documentAnomaly,
      warningsJson: JSON.stringify(score.warnings),
      systemRecommendation: score.systemRecommendation,
      createdAt,
      ...workflow,
    });
  }

  return rows;
}
