import { NextRequest, NextResponse } from "next/server";
import { parseApplicationId } from "@/lib/api-helpers";
import { getApplicationDetail } from "@/lib/applications-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const idResult = parseApplicationId(id);
    if (!idResult.ok) return idResult.response;

    const detail = await getApplicationDetail(idResult.id);
    if (!detail) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(detail);
  } catch (error) {
    console.error("GET /api/applications/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load application details." },
      { status: 500 }
    );
  }
}
