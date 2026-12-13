import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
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
  parseApplicationId,
  validationErrorResponse,
  findApplicationOr404,
  parsePatchApplicationRequest,
} = await import("@/lib/api-helpers");
const { buildNewApplicationRecord } = await import("@/lib/applications-service");

describe("api-helpers", () => {
  beforeAll(async () => {
    await testDb.init();
  });

  beforeEach(async () => {
    await testDb.reset();
  });

  it("parses valid positive integer IDs and rejects invalid values", async () => {
    expect(parseApplicationId("42")).toEqual({ ok: true, id: 42 });

    for (const bad of ["0", "-5", "1.5", "abc"]) {
      const result = parseApplicationId(bad);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(400);
        expect(await result.response.json()).toEqual({
          error: "Invalid application ID.",
        });
      }
    }
  });

  it("formats Zod validation errors into a 400 JSON response", async () => {
    const schema = z.object({ name: z.string().min(3) });
    const parsed = schema.safeParse({ name: "a" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const res = validationErrorResponse("Bad payload", parsed.error);
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBe("Bad payload");
      expect(body.issues.name).toBeDefined();
    }
  });

  it("returns application row when present or 404 response when missing", async () => {
    const missing = await findApplicationOr404(999);
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.response.status).toBe(404);
      expect(await missing.response.json()).toEqual({
        error: "Student application not found.",
      });
    }

    const input = {
      studentId: "0091234567",
      fullName: "Nadia Putri",
      grade: "11-IPA-1",
      address: "Jl. Merdeka No. 12",
      phoneNumber: "081234567890",
      parentIncome: 900_000,
      dependentsCount: 4,
      housingStatus: "rented" as const,
      familyCondition: "orphan_father" as const,
      hasHardshipLetter: true,
      hardshipFileName: "SKTM.pdf",
      hardshipFileSize: 1024,
      hasAidCard: true,
    };
    const score = calculateInitialScore(input);
    const { applications } = await import("@/db/schema");
    const [inserted] = await testDb.db
      .insert(applications)
      .values(buildNewApplicationRecord(input, score, "2026-12-01T00:00:00.000Z"))
      .returning();

    const found = await findApplicationOr404(inserted.id);
    expect(found.ok).toBe(true);
    if (found.ok) {
      expect(found.application.studentId).toBe("0091234567");
    }

    const patchSchema = z.object({ note: z.string().min(2) });
    const badPatch = await parsePatchApplicationRequest(
      new NextRequest("http://localhost/api/applications/1/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: "x" }),
      }),
      { params: Promise.resolve({ id: String(inserted.id) }) },
      patchSchema,
      "Invalid note"
    );
    expect(badPatch.ok).toBe(false);

    const okPatch = await parsePatchApplicationRequest(
      new NextRequest("http://localhost/api/applications/1/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: "valid" }),
      }),
      { params: Promise.resolve({ id: String(inserted.id) }) },
      patchSchema,
      "Invalid note"
    );
    expect(okPatch.ok).toBe(true);
    if (okPatch.ok) {
      expect(okPatch.data).toEqual({ note: "valid" });
    }
  });
});
