import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs } from "@/db/schema";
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

    const [updated] = await db
      .update(applications)
      .set({
        workflowStatus: nextWorkflowStatus,
        documentsVerified: input.documentsVerified,
        isOverride: input.isOverride,
        assessorNotes: input.assessorNotes || null,
        reviewedBy: input.reviewedBy,
        reviewedAt: now,
        finalDecision: nextFinalDecision,
        updatedAt: now,
      })
      .where(eq(applications.id, numericId))
      .returning();

    await db.insert(auditLogs).values({
      applicationId: numericId,
      actorRole: "ASSESSOR",
      action: input.isOverride ? "ASSESSOR_OVERRIDE" : "INITIAL_REVIEW",
      detail: `${input.reviewedBy} set status to ${nextWorkflowStatus}${input.assessorNotes ? ` - ${input.assessorNotes}` : ""}`,
      createdAt: now,
    });

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/review error:", error);
    return NextResponse.json(
      { error: "Failed to save assessor decision." },
      { status: 500 }
    );
  }
}
