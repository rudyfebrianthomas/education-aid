import { NextRequest, NextResponse } from "next/server";
import { findApplicationOr404, parseApplicationId } from "@/lib/api-helpers";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const idResult = parseApplicationId(id);
    if (!idResult.ok) return idResult.response;

    const existingResult = await findApplicationOr404(idResult.id);
    if (!existingResult.ok) return existingResult.response;

    return NextResponse.json({ item: existingResult.application });
  } catch (error) {
    console.error("GET /api/applications/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load application details." },
      { status: 500 }
    );
  }
}
