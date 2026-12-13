import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { parsePatchApplicationRequest } from "@/lib/api-helpers";
import { finalDecisionSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const reqResult = await parsePatchApplicationRequest(
      request,
      context,
      finalDecisionSchema,
      "Invalid final decision data."
    );
    if (!reqResult.ok) return reqResult.response;

    const { id: appId, data, application: existing } = reqResult;

    if (existing.workflowStatus !== "SURVEY_COMPLETED") {
      return NextResponse.json(
        {
          error:
            "Final eligibility can only be decided after the home survey is completed.",
        },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const [updated] = await db
      .update(applications)
      .set({
        finalDecision: data.finalDecision,
        updatedAt: now,
      })
      .where(eq(applications.id, appId))
      .returning();

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/decision error:", error);
    return NextResponse.json(
      { error: "Failed to save final decision." },
      { status: 500 }
    );
  }
}
