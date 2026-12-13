import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { parsePatchApplicationRequest } from "@/lib/api-helpers";
import { surveyResultSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const reqResult = await parsePatchApplicationRequest(
      request,
      context,
      surveyResultSchema,
      "Invalid survey result data."
    );
    if (!reqResult.ok) return reqResult.response;

    const { id: appId, data: input, application: existing } = reqResult;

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
      .where(eq(applications.id, appId))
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
