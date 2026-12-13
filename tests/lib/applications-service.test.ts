import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { applications } from "@/db/schema";
import { calculateInitialScore } from "@/lib/scoring";
import { createTestDb } from "../helpers/test-db";

const testDb = createTestDb();

vi.mock("@/db", () => ({
  db: testDb.db,
  ensureDbReady: async () => {
    await testDb.init();
  },
}));

const {
  buildNewApplicationRecord,
  getApplicationDetail,
  getDashboardStats,
  listApplications,
} = await import("@/lib/applications-service");

function makeInput(overrides: Partial<Parameters<typeof calculateInitialScore>[0]> & {
  studentId: string;
  fullName: string;
  grade?: string;
}) {
  return {
    studentId: overrides.studentId,
    fullName: overrides.fullName,
    grade: overrides.grade ?? "10-1",
    address: "Jl. Merdeka No. 10",
    phoneNumber: "081234567890",
    parentIncome: overrides.parentIncome ?? 1_000_000,
    dependentsCount: overrides.dependentsCount ?? 4,
    housingStatus: overrides.housingStatus ?? ("rented" as const),
    familyCondition: overrides.familyCondition ?? ("complete" as const),
    hasHardshipLetter: overrides.hasHardshipLetter ?? true,
    hardshipFileName:
      overrides.hardshipFileName === undefined
        ? "SKTM.pdf"
        : overrides.hardshipFileName,
    hardshipFileSize: overrides.hardshipFileName === null ? null : 1024,
    hasAidCard: overrides.hasAidCard ?? true,
  };
}

describe("applications-service", () => {
  beforeAll(async () => {
    await testDb.init();
  });

  beforeEach(async () => {
    await testDb.reset();
  });

  it("handles empty database stats and missing detail cleanly", async () => {
    const stats = await getDashboardStats();
    expect(stats.totalApplications).toBe(0);
    expect(stats.averageScore).toBe(0);

    const detail = await getApplicationDetail(123);
    expect(detail).toBeNull();
  });

  it("lists, filters, sorts, and paginates applications across all options", async () => {
    const aliceInput = makeInput({
      studentId: "0010000001",
      fullName: "Alice",
      grade: "10-1",
      parentIncome: 800_000,
      dependentsCount: 4,
    });
    const bobInput = makeInput({
      studentId: "0010000002",
      fullName: "Bob",
      grade: "11-IPA-2",
      parentIncome: 6_000_000,
      dependentsCount: 2,
      housingStatus: "owned",
      hasHardshipLetter: false,
      hardshipFileName: null,
      hasAidCard: false,
    });

    await testDb.db.insert(applications).values([
      {
        ...buildNewApplicationRecord(
          aliceInput,
          calculateInitialScore(aliceInput),
          "2026-12-01T08:00:00.000Z"
        ),
        workflowStatus: "SURVEY_COMPLETED",
        finalDecision: "ELIGIBLE",
      },
      {
        ...buildNewApplicationRecord(
          bobInput,
          calculateInitialScore(bobInput),
          "2026-12-02T08:00:00.000Z"
        ),
        workflowStatus: "REJECTED_INITIAL",
        finalDecision: "NOT_ELIGIBLE",
      },
    ]);

    const byWorkflow = await listApplications({ workflowStatus: "SURVEY_COMPLETED" });
    expect(byWorkflow.items).toHaveLength(1);
    expect(byWorkflow.items[0].fullName).toBe("Alice");

    const byRec = await listApplications({ recommendation: "NOT_ELIGIBLE" });
    expect(byRec.items).toHaveLength(1);
    expect(byRec.items[0].fullName).toBe("Bob");

    const byDecision = await listApplications({ finalDecision: "ELIGIBLE" });
    expect(byDecision.items).toHaveLength(1);
    expect(byDecision.items[0].fullName).toBe("Alice");

    const byCreatedAsc = await listApplications({
      sortBy: "createdAt",
      sortDir: "asc",
    });
    expect(byCreatedAsc.items.map((i) => i.fullName)).toEqual(["Alice", "Bob"]);

    const byIncomeDesc = await listApplications({
      sortBy: "incomePerCapita",
      sortDir: "desc",
    });
    expect(byIncomeDesc.items.map((i) => i.fullName)).toEqual(["Bob", "Alice"]);

    const byNameDesc = await listApplications({
      sortBy: "fullName",
      sortDir: "desc",
      page: 0,
      pageSize: 1,
    });
    expect(byNameDesc.items.map((i) => i.fullName)).toEqual(["Bob"]);
    expect(byNameDesc.pagination).toEqual({
      page: 1,
      pageSize: 1,
      total: 2,
      totalPages: 2,
    });
  });
});
