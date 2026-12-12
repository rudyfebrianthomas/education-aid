import { describe, expect, it } from "vitest";
import { ASSESSOR_OPTIONS, SURVEYOR_OPTIONS } from "../constants";
import { getDefaultFinalDecision, getDefaultReviewAction } from "../format";
import {
  applicationInputSchema,
  assessorReviewSchema,
  finalDecisionSchema,
  surveyResultSchema,
} from "../validation";

describe("Schema validation", () => {
  it("rejects student IDs that are not 10 digits", () => {
    const res = applicationInputSchema.safeParse({
      studentId: "12345",
      fullName: "Alex Mercer",
      grade: "10-1",
      address: "10 Oak Street",
      phoneNumber: "081234567890",
      parentIncome: 1_000_000,
      dependentsCount: 3,
      housingStatus: "rented",
      familyCondition: "complete",
      hasHardshipLetter: false,
      hasAidCard: false,
    });

    expect(res.success).toBe(false);
  });

  it("requires at least 5 characters in assessorNotes when overriding", () => {
    const invalidOverride = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "",
      reviewedBy: ASSESSOR_OPTIONS[0],
      isOverride: true,
    });
    expect(invalidOverride.success).toBe(false);

    const validOverride = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "Homeroom teacher confirmed urgent household hardship.",
      reviewedBy: ASSESSOR_OPTIONS[0],
      isOverride: true,
    });
    expect(validOverride.success).toBe(true);

    const unregisteredAssessor = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "",
      reviewedBy: "testing, S.pd",
      isOverride: false,
    });
    expect(unregisteredAssessor.success).toBe(false);

    const unverifiedSurvey = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: false,
      assessorNotes: "",
      reviewedBy: ASSESSOR_OPTIONS[0],
      isOverride: false,
    });
    expect(unverifiedSurvey.success).toBe(false);
  });

  it("validates home survey results independently from final decision", () => {
    const validSurvey = surveyResultSchema.safeParse({
      surveyor: SURVEYOR_OPTIONS[0],
      surveyScore: 4,
      conditionMatches: true,
      surveyNotes: "Housing condition matches submitted application.",
    });
    expect(validSurvey.success).toBe(true);

    const unregisteredSurveyor = surveyResultSchema.safeParse({
      surveyor: "testing, S.pd",
      surveyScore: 4,
      conditionMatches: true,
      surveyNotes: "Housing condition matches submitted application.",
    });
    expect(unregisteredSurveyor.success).toBe(false);

    const shortNotes = surveyResultSchema.safeParse({
      surveyor: "Survey Team A (Rizky)",
      surveyScore: 4,
      conditionMatches: true,
      surveyNotes: "ok",
    });
    expect(shortNotes.success).toBe(false);

    expect(
      finalDecisionSchema.safeParse({ finalDecision: "ELIGIBLE" }).success
    ).toBe(true);
    expect(
      finalDecisionSchema.safeParse({ finalDecision: "PENDING" }).success
    ).toBe(false);
  });

  it("preserves NEEDS_VERIFICATION after review when workflowStatus is INITIAL_ASSESSMENT", () => {
    expect(
      getDefaultReviewAction({
        workflowStatus: "INITIAL_ASSESSMENT",
        reviewedAt: "2026-12-12T07:00:00.000Z",
        systemRecommendation: "RECOMMENDED_FOR_SURVEY",
      })
    ).toBe("NEEDS_VERIFICATION");

    expect(
      getDefaultReviewAction({
        workflowStatus: "INITIAL_ASSESSMENT",
        reviewedAt: null,
        systemRecommendation: "RECOMMENDED_FOR_SURVEY",
      })
    ).toBe("PROCEED_TO_SURVEY");
  });

  it("defaults pending finalDecision to NOT_ELIGIBLE on field mismatch or low survey score", () => {
    expect(
      getDefaultFinalDecision({
        finalDecision: "PENDING",
        conditionMatches: false,
        surveyScore: 4,
      })
    ).toBe("NOT_ELIGIBLE");

    expect(
      getDefaultFinalDecision({
        finalDecision: "PENDING",
        conditionMatches: true,
        surveyScore: 2,
      })
    ).toBe("NOT_ELIGIBLE");

    expect(
      getDefaultFinalDecision({
        finalDecision: "PENDING",
        conditionMatches: true,
        surveyScore: 4,
      })
    ).toBe("ELIGIBLE");
  });
});
