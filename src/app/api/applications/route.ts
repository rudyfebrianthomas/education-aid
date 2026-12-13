import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { DEFAULT_PAGE_SIZE } from "@/constants/application";
import { db, ensureDbReady } from "@/db";
import { applications } from "@/db/schema";
import { validationErrorResponse } from "@/lib/api-helpers";
import {
  buildNewApplicationRecord,
  getDashboardStats,
  listApplications,
} from "@/lib/applications-service";
import { calculateInitialScore } from "@/lib/scoring";
import { applicationInputSchema } from "@/lib/validation";
import type { SortColumn, SortDirection } from "@/types/application";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1");
    const pageSize = Number(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE));
    const sortBy = (sp.get("sortBy") ?? "totalScore") as SortColumn;
    const sortDir = (sp.get("sortDir") ?? "desc") as SortDirection;

    const [listResult, stats] = await Promise.all([
      listApplications({
        page: Number.isFinite(page) ? page : 1,
        pageSize: Number.isFinite(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
        q: sp.get("q") ?? undefined,
        workflowStatus: sp.get("workflowStatus") ?? undefined,
        recommendation: sp.get("recommendation") ?? undefined,
        finalDecision: sp.get("finalDecision") ?? undefined,
        anomalyOnly: sp.get("anomalyOnly") === "true",
        sortBy,
        sortDir,
      }),
      getDashboardStats(),
    ]);

    return NextResponse.json({
      ...listResult,
      stats,
    });
  } catch (error) {
    console.error("GET /api/applications error:", error);
    return NextResponse.json(
      { error: "Failed to fetch student applications." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDbReady();
    const body = await request.json();
    const parsed = applicationInputSchema.safeParse(body);

    if (!parsed.success) {
      return validationErrorResponse("Invalid application data.", parsed.error);
    }

    const input = parsed.data;

    const existing = await db
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.studentId, input.studentId))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: `Student ID (NISN) ${input.studentId} is already registered.` },
        { status: 409 }
      );
    }

    const score = calculateInitialScore({
      parentIncome: input.parentIncome,
      dependentsCount: input.dependentsCount,
      housingStatus: input.housingStatus,
      familyCondition: input.familyCondition,
      hasHardshipLetter: input.hasHardshipLetter,
      hardshipFileName: input.hardshipFileName,
      hasAidCard: input.hasAidCard,
    });

    const now = new Date().toISOString();

    const [created] = await db
      .insert(applications)
      .values(buildNewApplicationRecord(input, score, now))
      .returning();

    return NextResponse.json(
      {
        application: created,
        scoring: score,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/applications error:", error);
    return NextResponse.json(
      { error: "An error occurred while saving the application." },
      { status: 500 }
    );
  }
}
