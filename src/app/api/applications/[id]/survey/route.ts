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
      return NextResponse.json({ error: "ID pengajuan tidak valid." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = surveyResultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data hasil survei tidak valid.",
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
        { error: "Pengajuan siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      existing.statusAlur !== "LANJUT_SURVEI" &&
      existing.statusAlur !== "SELESAI_SURVEI"
    ) {
      return NextResponse.json(
        {
          error:
            "Survei rumah hanya dapat diisi untuk siswa yang sudah berstatus Lanjut Survei.",
        },
        { status: 409 }
      );
    }

    const input = parsed.data;
    const now = new Date().toISOString();

    const [updated] = await db
      .update(applications)
      .set({
        statusAlur: "SELESAI_SURVEI",
        surveyor: input.surveyor,
        skorSurvei: input.skorSurvei,
        kondisiSesuai: input.kondisiSesuai,
        catatanSurvei: input.catatanSurvei,
        surveyedAt: now,
        keputusanAkhir: input.keputusanAkhir,
        updatedAt: now,
      })
      .where(eq(applications.id, numericId))
      .returning();

    await db.insert(auditLogs).values({
      applicationId: numericId,
      actorRole: "SURVEYOR",
      action: "HASIL_SURVEI",
      detail: `${input.surveyor} mencatat skor survei ${input.skorSurvei}/5 (${input.kondisiSesuai ? "Sesuai" : "Tidak sesuai"}) dan keputusan ${input.keputusanAkhir}.`,
      createdAt: now,
    });

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/survey error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan hasil survei rumah." },
      { status: 500 }
    );
  }
}
