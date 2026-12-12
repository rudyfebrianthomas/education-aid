import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs } from "@/db/schema";
import { surveyResultSchema } from "@/lib/validation";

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
    const parsed = surveyResultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid survey result data.",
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

    if (
      existing.workflowStatus !== "PROCEED_TO_SURVEY" &&
      existing.workflowStatus !== "SURVEY_COMPLETED"
    ) {
      return NextResponse.json(
        {
          error:
            "Home survey results can only be recorded for students approved to Proceed to Home Survey.",
        },
        { status: 409 }
      );
    }

    const input = parsed.data;
    const now = new Date().toISOString();

    const [updated] = await db
      .update(applications)
      .set({
        workflowStatus: "SURVEY_COMPLETED",
        surveyor: input.surveyor,
        surveyScore: input.surveyScore,
        conditionMatches: input.conditionMatches,
        surveyNotes: input.surveyNotes,
        surveyedAt: now,
        finalDecision: input.finalDecision,
        updatedAt: now,
      })
      .where(eq(applications.id, numericId))
      .returning();

    await db.insert(auditLogs).values({
      applicationId: numericId,
      actorRole: "SURVEYOR",
      action: "SURVEY_RESULT",
      detail: `${input.surveyor} recorded survey score ${input.surveyScore}/5 (${input.conditionMatches ? "Verified match" : "Mismatch"}) and decision ${input.finalDecision}.`,
      createdAt: now,
    });

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/survey error:", error);
    return NextResponse.json(
      { error: "Failed to save home survey results." },
      { status: 500 }
    );
  }
}
