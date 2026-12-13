import { describe, expect, it } from "vitest";
import {
  formatCurrency,
  labelFamilyCondition,
  labelFinalDecision,
  labelHousingStatus,
  labelRecommendation,
  labelWorkflowStatus,
} from "@/lib/format";
import {
  getDefaultFinalDecision,
  getDefaultReviewAction,
} from "@/lib/workflow";

describe("format helpers", () => {
  it("formats IDR currency values", () => {
    expect(formatCurrency(1_250_000)).toContain("1,250,000");
    expect(formatCurrency(0)).toContain("0");
  });

  it("maps known status/category codes to labels and falls back for unknown values", () => {
    expect(labelHousingStatus("rented")).toContain("Rented");
    expect(labelHousingStatus("unknown_housing")).toBe("unknown_housing");

    expect(labelFamilyCondition("orphan_father")).toContain("Father Deceased");
    expect(labelFamilyCondition("other_family")).toBe("other_family");

    expect(labelRecommendation("RECOMMENDED_FOR_SURVEY")).toBe(
      "Recommended for Survey"
    );
    expect(labelRecommendation("CUSTOM")).toBe("CUSTOM");

    expect(labelWorkflowStatus("PROCEED_TO_SURVEY")).toBe(
      "Proceed to Home Survey"
    );
    expect(labelWorkflowStatus("CUSTOM_STAGE")).toBe("CUSTOM_STAGE");

    expect(labelFinalDecision("ELIGIBLE")).toBe("Eligible for Aid");
    expect(labelFinalDecision("UNKNOWN_DECISION")).toBe("UNKNOWN_DECISION");
  });

  it("computes default review actions from workflow state and recommendation", () => {
    expect(
      getDefaultReviewAction({
        workflowStatus: "REJECTED_INITIAL",
        reviewedAt: null,
        systemRecommendation: "RECOMMENDED_FOR_SURVEY",
      })
    ).toBe("REJECTED_INITIAL");

    expect(
      getDefaultReviewAction({
        workflowStatus: "PROCEED_TO_SURVEY",
        reviewedAt: null,
        systemRecommendation: "NOT_ELIGIBLE",
      })
    ).toBe("PROCEED_TO_SURVEY");

    expect(
      getDefaultReviewAction({
        workflowStatus: "SURVEY_COMPLETED",
        reviewedAt: "2026-12-01T00:00:00Z",
        systemRecommendation: "NOT_ELIGIBLE",
      })
    ).toBe("PROCEED_TO_SURVEY");

    expect(
      getDefaultReviewAction({
        workflowStatus: "INITIAL_ASSESSMENT",
        reviewedAt: "2026-12-01T00:00:00Z",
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

    expect(
      getDefaultReviewAction({
        workflowStatus: "INITIAL_ASSESSMENT",
        reviewedAt: null,
        systemRecommendation: "NOT_ELIGIBLE",
      })
    ).toBe("REJECTED_INITIAL");

    expect(
      getDefaultReviewAction({
        workflowStatus: "INITIAL_ASSESSMENT",
        reviewedAt: null,
        systemRecommendation: "NEEDS_VERIFICATION",
      })
    ).toBe("NEEDS_VERIFICATION");
  });

  it("computes default final decisions from existing decision or survey score", () => {
    expect(
      getDefaultFinalDecision({ finalDecision: "NOT_ELIGIBLE", surveyScore: 5 })
    ).toBe("NOT_ELIGIBLE");
    expect(
      getDefaultFinalDecision({ finalDecision: "ELIGIBLE", surveyScore: 1 })
    ).toBe("ELIGIBLE");
    expect(
      getDefaultFinalDecision({ finalDecision: "PENDING", surveyScore: 2 })
    ).toBe("NOT_ELIGIBLE");
    expect(
      getDefaultFinalDecision({ finalDecision: "PENDING", surveyScore: 4 })
    ).toBe("ELIGIBLE");
    expect(
      getDefaultFinalDecision({ finalDecision: "PENDING", surveyScore: null })
    ).toBe("ELIGIBLE");
  });
});
