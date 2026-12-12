import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications } from "@/db/schema";
import { calculateInitialScore } from "@/lib/scoring";
import { assessorReviewSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDbReady();
    const { id } = await context.params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json(
        { error: "Invalid application ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = assessorReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid assessor review data.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, numericId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Student application not found." },
        { status: 404 }
      );
    }

    const input = parsed.data;
    const now = new Date().toISOString();

    const nextWorkflowStatus =
      input.action === "PROCEED_TO_SURVEY"
        ? "PROCEED_TO_SURVEY"
        : input.action === "REJECTED_INITIAL"
          ? "REJECTED_INITIAL"
          : "INITIAL_ASSESSMENT";

    const nextFinalDecision =
      input.action === "REJECTED_INITIAL" ? "NOT_ELIGIBLE" : "PENDING";

    const updatedScore = calculateInitialScore({
      parentIncome: existing.parentIncome,
      dependentsCount: existing.dependentsCount,
      housingStatus: existing.housingStatus as
        | "uninhabitable"
        | "staying_with_family"
        | "rented"
        | "owned",
      familyCondition: existing.familyCondition as
        | "orphan_both"
        | "orphan_father"
        | "orphan_mother"
        | "complete",
      hasHardshipLetter: existing.hasHardshipLetter,
      hardshipFileName: existing.hardshipFileName,
      documentsVerified: input.documentsVerified,
      hasAidCard: existing.hasAidCard,
    });

    const [updated] = await db
      .update(applications)
      .set({
        workflowStatus: nextWorkflowStatus,
        documentsVerified: input.documentsVerified,
        totalScore: updatedScore.totalScore,
        scoreBreakdownJson: JSON.stringify(updatedScore.breakdown),
        documentAnomaly: updatedScore.documentAnomaly,
        warningsJson: JSON.stringify(updatedScore.warnings),
        systemRecommendation: updatedScore.systemRecommendation,
        isOverride: input.isOverride,
        assessorNotes: input.assessorNotes || null,
        reviewedBy: input.reviewedBy,
        reviewedAt: now,
        finalDecision: nextFinalDecision,
        updatedAt: now,
      })
      .where(eq(applications.id, numericId))
      .returning();

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/review error:", error);
    return NextResponse.json(
      { error: "Failed to save assessor decision." },
      { status: 500 }
    );
  }
}
