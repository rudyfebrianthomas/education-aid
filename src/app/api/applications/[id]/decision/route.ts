import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import {
  findApplicationOr404,
  parseApplicationId,
  validationErrorResponse,
} from "@/lib/api-helpers";
import { finalDecisionSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const idResult = parseApplicationId(id);
    if (!idResult.ok) return idResult.response;

    const body = await request.json();
    const parsed = finalDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(
        "Invalid final decision data.",
        parsed.error
      );
    }

    const existingResult = await findApplicationOr404(idResult.id);
    if (!existingResult.ok) return existingResult.response;
    const existing = existingResult.application;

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
        finalDecision: parsed.data.finalDecision,
        updatedAt: now,
      })
      .where(eq(applications.id, idResult.id))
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
