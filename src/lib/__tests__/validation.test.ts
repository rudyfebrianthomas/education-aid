import { describe, expect, it } from "vitest";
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
      reviewedBy: "Assessor 1",
      isOverride: true,
    });
    expect(invalidOverride.success).toBe(false);

    const validOverride = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "Homeroom teacher confirmed urgent household hardship.",
      reviewedBy: "Assessor 1",
      isOverride: true,
    });
    expect(validOverride.success).toBe(true);
  });

  it("validates home survey results independently from final decision", () => {
    const validSurvey = surveyResultSchema.safeParse({
      surveyor: "Survey Team A (Rizky)",
      surveyScore: 4,
      conditionMatches: true,
      surveyNotes: "Housing condition matches submitted application.",
    });
    expect(validSurvey.success).toBe(true);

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
});
