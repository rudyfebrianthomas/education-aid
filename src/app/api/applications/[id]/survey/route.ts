import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import {
  findApplicationOr404,
  parseApplicationId,
  validationErrorResponse,
} from "@/lib/api-helpers";
import { surveyResultSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const idResult = parseApplicationId(id);
    if (!idResult.ok) return idResult.response;

    const body = await request.json();
    const parsed = surveyResultSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(
        "Invalid survey result data.",
        parsed.error
      );
    }

    const existingResult = await findApplicationOr404(idResult.id);
    if (!existingResult.ok) return existingResult.response;
    const existing = existingResult.application;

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
        surveyNotes: input.surveyNotes,
        surveyedAt: now,
        updatedAt: now,
      })
      .where(eq(applications.id, idResult.id))
      .returning();

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/survey error:", error);
    return NextResponse.json(
      { error: "Failed to save home survey results." },
      { status: 500 }
    );
  }
}
