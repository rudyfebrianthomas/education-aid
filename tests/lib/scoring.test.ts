import { describe, expect, it } from "vitest";
import { calculateInitialScore } from "@/lib/scoring";

describe("calculateInitialScore", () => {
  it("returns maximum score (100) and survey recommendation for highest need profile", () => {
    const result = calculateInitialScore({
      parentIncome: 800_000,
      dependentsCount: 5, // 160,000/capita -> 40
      housingStatus: "uninhabitable", // 10
      familyCondition: "orphan_both", // 10
      hasHardshipLetter: true,
      hardshipFileName: "SKTM_0081000001.pdf", // 18
      hasAidCard: true, // 7
    });

    expect(result.incomePerCapita).toBe(160_000);
    expect(result.totalScore).toBe(100);
    expect(result.documentAnomaly).toBe(false);
    expect(result.systemRecommendation).toBe("RECOMMENDED_FOR_SURVEY");
  });

  it("flags anomaly and holds at NEEDS_VERIFICATION when SKTM is declared without file", () => {
    const result = calculateInitialScore({
      parentIncome: 900_000,
      dependentsCount: 4, // 225,000/capita -> 40
      housingStatus: "rented", // 6
      familyCondition: "orphan_father", // 7
      hasHardshipLetter: true,
      hardshipFileName: null, // 8 instead of 18
      hasAidCard: true, // 7
    });

    expect(result.totalScore).toBe(40 + 15 + 10 + 6 + 7); // 78
    expect(result.documentAnomaly).toBe(true);
    expect(result.systemRecommendation).toBe("NEEDS_VERIFICATION");
    expect(result.warnings.some((p) => p.includes("has not been uploaded"))).toBe(
      true
    );
  });

  it("recommends NOT_ELIGIBLE for higher-income applicants without SKTM/KIP", () => {
    const result = calculateInitialScore({
      parentIncome: 6_000_000,
      dependentsCount: 2, // 3,000,000/capita -> 0
      housingStatus: "owned", // 2
      familyCondition: "complete", // 0
      hasHardshipLetter: false,
      hardshipFileName: null,
      hasAidCard: false,
    });

    expect(result.totalScore).toBe(7); // 0 + 0 + 5 + 2 + 0
    expect(result.systemRecommendation).toBe("NOT_ELIGIBLE");
  });

  it("routes borderline scores (50-69) to NEEDS_VERIFICATION", () => {
    const result = calculateInitialScore({
      parentIncome: 2_800_000,
      dependentsCount: 4, // 700,000/capita -> 32
      housingStatus: "rented", // 6
      familyCondition: "complete", // 0
      hasHardshipLetter: true,
      hardshipFileName: "SKTM_valid.pdf", // 18
      hasAidCard: false, // 0
    });
    // 32 + 18 + 10 + 6 + 0 = 66
    expect(result.totalScore).toBe(66);
    expect(result.systemRecommendation).toBe("NEEDS_VERIFICATION");
  });

  it("guards against zero division when dependentsCount <= 0 and warns on IDR 0 income", () => {
    const result = calculateInitialScore({
      parentIncome: 0,
      dependentsCount: 0,
      housingStatus: "staying_with_family",
      familyCondition: "complete",
      hasHardshipLetter: false,
      hasAidCard: false,
    });

    expect(result.incomePerCapita).toBe(0);
    expect(result.warnings.some((p) => p.includes("IDR 0"))).toBe(true);
    expect(Number.isFinite(result.totalScore)).toBe(true);
  });

  it("clears missing-SKTM anomaly and awards full SKTM points when verified by operator", () => {
    const result = calculateInitialScore({
      parentIncome: 900_000,
      dependentsCount: 4,
      housingStatus: "rented",
      familyCondition: "orphan_father",
      hasHardshipLetter: true,
      hardshipFileName: null,
      documentsVerified: true,
      hasAidCard: true,
    });

    expect(result.totalScore).toBe(88);
    expect(result.documentAnomaly).toBe(false);
    expect(result.systemRecommendation).toBe("RECOMMENDED_FOR_SURVEY");
  });
});
