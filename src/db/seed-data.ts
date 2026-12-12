import {
  ASSESSOR_OPTIONS,
  GRADE_OPTIONS,
  SURVEYOR_OPTIONS,
  WorkflowStatus,
} from "@/lib/constants";
import { generateDummyApplicantDraft } from "@/lib/dummy-application";
import { calculateInitialScore } from "@/lib/scoring";
import type { NewApplicationRow } from "./schema";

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

const ASSESSORS = ASSESSOR_OPTIONS;
const SURVEYORS = SURVEYOR_OPTIONS;

export function generateDummyApplications(count = 1050): NewApplicationRow[] {
  const rand = createRng(20261212);
  const rows: NewApplicationRow[] = [];
  const baseDate = new Date("2026-11-01T08:00:00.000Z").getTime();

  for (let i = 0; i < count; i++) {
    const studentId = `008${String(1000000 + i).padStart(7, "0")}`;
    const draft = generateDummyApplicantDraft(
      rand,
      studentId,
      GRADE_OPTIONS[i % GRADE_OPTIONS.length]
    );
    const {
      fullName,
      grade,
      address,
      phoneNumber,
      parentIncome,
      dependentsCount,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hardshipFileSize,
      hasAidCard,
    } = draft;

    const score = calculateInitialScore({
      parentIncome,
      dependentsCount,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hasAidCard,
    });

    const createdAt = new Date(baseDate + i * 18 * 60 * 1000).toISOString();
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
    let finalDecision: "PENDING" | "ELIGIBLE" | "NOT_ELIGIBLE" = "PENDING";

    // Pre-process first ~160 students so all workflow stages have realistic demo entries
    if (i < 160) {
      const assessor = ASSESSORS[i % ASSESSORS.length];
      reviewedBy = assessor;
      reviewedAt = new Date(baseDate + (i + 30) * 20 * 60 * 1000).toISOString();
      updatedAt = reviewedAt;
      documentsVerified = !score.documentAnomaly;

      if (score.systemRecommendation === "RECOMMENDED_FOR_SURVEY") {
        workflowStatus = "PROCEED_TO_SURVEY";
        assessorNotes =
          "Meets initial eligibility criteria; scheduled for home survey.";

        // Complete survey for first 70 eligible entries
        if (i < 70) {
          workflowStatus = "SURVEY_COMPLETED";
          surveyor = SURVEYORS[i % SURVEYORS.length];
          surveyedAt = new Date(
            baseDate + (i + 90) * 25 * 60 * 1000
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
      } else if (i % 7 === 0) {
        // Demonstrate assessor override with audit reason
        isOverride = true;
        workflowStatus = "PROCEED_TO_SURVEY";
        assessorNotes =
          "Assessor override: homeroom teacher confirmed urgent family hardship.";
      }
    }

    rows.push({
      studentId,
      fullName,
      grade,
      address,
      phoneNumber,
      parentIncome,
      dependentsCount,
      incomePerCapita: score.incomePerCapita,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hardshipFileSize,
      hasAidCard,
      documentsVerified,
      totalScore: score.totalScore,
      scoreBreakdownJson: JSON.stringify(score.breakdown),
      documentAnomaly: score.documentAnomaly,
      warningsJson: JSON.stringify(score.warnings),
      systemRecommendation: score.systemRecommendation,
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
      createdAt,
      updatedAt,
    });
  }

  return rows;
}
