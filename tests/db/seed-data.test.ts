import { describe, expect, it } from "vitest";
import { generateDummyApplications } from "@/db/seed-data";

describe("generateDummyApplications", () => {
  it("generates deterministic rows covering all workflow stages and final decisions", () => {
    const firstRun = generateDummyApplications(200);
    const secondRun = generateDummyApplications(200);

    expect(firstRun).toHaveLength(200);
    expect(firstRun).toEqual(secondRun);

    const workflowStatuses = new Set(firstRun.map((row) => row.workflowStatus));
    const finalDecisions = new Set(firstRun.map((row) => row.finalDecision));

    expect(workflowStatuses).toEqual(
      new Set([
        "INITIAL_ASSESSMENT",
        "PROCEED_TO_SURVEY",
        "SURVEY_COMPLETED",
        "REJECTED_INITIAL",
      ])
    );
    expect(finalDecisions).toEqual(
      new Set(["PENDING", "ELIGIBLE", "NOT_ELIGIBLE"])
    );
  });

  it("produces unique 10-digit student IDs and valid JSON breakdown payloads", () => {
    const rows = generateDummyApplications(50);
    const ids = new Set(rows.map((row) => row.studentId));
    expect(ids.size).toBe(50);

    for (const row of rows) {
      expect(row.studentId).toMatch(/^\d{10}$/);
      expect(() => JSON.parse(row.scoreBreakdownJson)).not.toThrow();
      expect(() => JSON.parse(row.warningsJson)).not.toThrow();
    }
  });
});
