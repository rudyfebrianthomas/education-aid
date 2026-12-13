import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ASSESSOR_OPTIONS, SURVEYOR_OPTIONS } from "@/constants/application";
import { createTestDb } from "../helpers/test-db";

const testDb = createTestDb();

vi.mock("@/db", () => ({
  db: testDb.db,
  ensureDbReady: async () => {
    await testDb.init();
  },
}));

const { GET: listApplicationsRoute, POST: createApplicationRoute } = await import(
  "@/app/api/applications/route"
);
const { GET: getApplicationDetailRoute } = await import(
  "@/app/api/applications/[id]/route"
);
const { PATCH: reviewApplicationRoute } = await import(
  "@/app/api/applications/[id]/review/route"
);
const { PATCH: surveyApplicationRoute } = await import(
  "@/app/api/applications/[id]/survey/route"
);
const { PATCH: decisionApplicationRoute } = await import(
  "@/app/api/applications/[id]/decision/route"
);

function jsonRequest(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const VALID_APPLICANT = {
  studentId: "0091234567",
  fullName: "Nadia Putri",
  grade: "11-IPA-1",
  address: "Jl. Merdeka No. 12, Kec. Coblong",
  phoneNumber: "081234567890",
  parentIncome: 900_000,
  dependentsCount: 4,
  housingStatus: "rented",
  familyCondition: "orphan_father",
  hasHardshipLetter: true,
  hardshipFileName: null,
  hardshipFileSize: null,
  hasAidCard: true,
};

describe("Applications API routes", () => {
  beforeAll(async () => {
    await testDb.init();
  });

  beforeEach(async () => {
    await testDb.reset();
  });

  it("creates an application, rejects duplicates with 409, and rejects invalid payloads with 400", async () => {
    const invalidRes = await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", {
        ...VALID_APPLICANT,
        studentId: "123",
      })
    );
    expect(invalidRes.status).toBe(400);
    const invalidJson = await invalidRes.json();
    expect(invalidJson.issues.studentId).toBeDefined();

    const createRes = await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", VALID_APPLICANT)
    );
    expect(createRes.status).toBe(201);
    const createdJson = await createRes.json();
    expect(createdJson.application.studentId).toBe("0091234567");
    expect(createdJson.application.documentAnomaly).toBe(true);
    expect(createdJson.application.systemRecommendation).toBe("NEEDS_VERIFICATION");

    const dupRes = await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", VALID_APPLICANT)
    );
    expect(dupRes.status).toBe(409);
  });

  it("lists applications with filters, search, sorting, and aggregate stats", async () => {
    await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", VALID_APPLICANT)
    );
    await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", {
        ...VALID_APPLICANT,
        studentId: "0099999999",
        fullName: "Budi Santoso",
        parentIncome: 8_000_000,
        dependentsCount: 2,
        housingStatus: "owned",
        familyCondition: "complete",
        hasHardshipLetter: false,
        hasAidCard: false,
      })
    );

    const listRes = await listApplicationsRoute(
      new NextRequest(
        "http://localhost/api/applications?anomalyOnly=true&q=Nadia&sortBy=totalScore&sortDir=desc"
      )
    );
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.items).toHaveLength(1);
    expect(listJson.items[0].fullName).toBe("Nadia Putri");
    expect(listJson.stats.totalApplications).toBe(2);
    expect(listJson.stats.documentAnomalies).toBe(1);
    expect(listJson.stats.notEligibleInitial).toBe(1);
  });

  it("validates [id] params and executes review -> survey -> decision transitions", async () => {
    const badIdRes = await getApplicationDetailRoute(
      new NextRequest("http://localhost/api/applications/abc"),
      { params: Promise.resolve({ id: "abc" }) }
    );
    expect(badIdRes.status).toBe(400);

    const missingRes = await getApplicationDetailRoute(
      new NextRequest("http://localhost/api/applications/999"),
      { params: Promise.resolve({ id: "999" }) }
    );
    expect(missingRes.status).toBe(404);

    const createRes = await createApplicationRoute(
      jsonRequest("http://localhost/api/applications", "POST", VALID_APPLICANT)
    );
    const { application } = await createRes.json();
    const idParam = Promise.resolve({ id: String(application.id) });

    // Survey cannot be saved before assessor approves PROCEED_TO_SURVEY
    const blockedSurvey = await surveyApplicationRoute(
      jsonRequest(
        `http://localhost/api/applications/${application.id}/survey`,
        "PATCH",
        {
          surveyor: SURVEYOR_OPTIONS[0],
          surveyScore: 4,
          surveyNotes: "House condition matches applicant claim.",
        }
      ),
      { params: idParam }
    );
    expect(blockedSurvey.status).toBe(409);

    // Assessor verifies documents and overrides NEEDS_VERIFICATION -> PROCEED_TO_SURVEY
    const reviewRes = await reviewApplicationRoute(
      jsonRequest(
        `http://localhost/api/applications/${application.id}/review`,
        "PATCH",
        {
          action: "PROCEED_TO_SURVEY",
          documentsVerified: true,
          assessorNotes: "Confirmed physical SKTM document at school office.",
          reviewedBy: ASSESSOR_OPTIONS[0],
          isOverride: true,
        }
      ),
      { params: idParam }
    );
    expect(reviewRes.status).toBe(200);
    const reviewedJson = await reviewRes.json();
    expect(reviewedJson.application.workflowStatus).toBe("PROCEED_TO_SURVEY");
    expect(reviewedJson.application.documentAnomaly).toBe(false);
    expect(reviewedJson.application.totalScore).toBe(88);

    // Final decision cannot be saved before survey completion
    const blockedDecision = await decisionApplicationRoute(
      jsonRequest(
        `http://localhost/api/applications/${application.id}/decision`,
        "PATCH",
        { finalDecision: "ELIGIBLE" }
      ),
      { params: idParam }
    );
    expect(blockedDecision.status).toBe(409);

    // Record survey
    const surveyRes = await surveyApplicationRoute(
      jsonRequest(
        `http://localhost/api/applications/${application.id}/survey`,
        "PATCH",
        {
          surveyor: SURVEYOR_OPTIONS[0],
          surveyScore: 5,
          surveyNotes: "Observed housing and dependents match submitted record.",
        }
      ),
      { params: idParam }
    );
    expect(surveyRes.status).toBe(200);
    expect((await surveyRes.json()).application.workflowStatus).toBe(
      "SURVEY_COMPLETED"
    );

    // Record final decision
    const decisionRes = await decisionApplicationRoute(
      jsonRequest(
        `http://localhost/api/applications/${application.id}/decision`,
        "PATCH",
        { finalDecision: "ELIGIBLE" }
      ),
      { params: idParam }
    );
    expect(decisionRes.status).toBe(200);
    expect((await decisionRes.json()).application.finalDecision).toBe("ELIGIBLE");
  });
});
