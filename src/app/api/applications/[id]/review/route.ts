import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { parsePatchApplicationRequest } from "@/lib/api-helpers";
import type { FamilyCondition, HousingStatus } from "@/lib/constants";
import { calculateInitialScore } from "@/lib/scoring";
import { assessorReviewSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const reqResult = await parsePatchApplicationRequest(
      request,
      context,
      assessorReviewSchema,
      "Invalid assessor review data."
    );
    if (!reqResult.ok) return reqResult.response;

    const { id: appId, data: input, application: existing } = reqResult;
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
      housingStatus: existing.housingStatus as HousingStatus,
      familyCondition: existing.familyCondition as FamilyCondition,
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
      .where(eq(applications.id, appId))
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
