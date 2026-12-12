import { NextRequest, NextResponse } from "next/server";
import { getApplicationDetail } from "@/lib/applications-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "ID pengajuan tidak valid." }, { status: 400 });
    }

    const detail = await getApplicationDetail(numericId);
    if (!detail) {
      return NextResponse.json(
        { error: "Data pengajuan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(detail);
  } catch (error) {
    console.error("GET /api/applications/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil detail pengajuan." },
      { status: 500 }
    );
  }
}
