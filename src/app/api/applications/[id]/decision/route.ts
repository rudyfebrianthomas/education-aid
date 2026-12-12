import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications } from "@/db/schema";
import { finalDecisionSchema } from "@/lib/validation";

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
    const parsed = finalDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid final decision data.",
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
      .where(eq(applications.id, numericId))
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
