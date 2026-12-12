import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs } from "@/db/schema";
import { assessorReviewSchema } from "@/lib/validation";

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
    const parsed = assessorReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data review asesor tidak valid.",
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

    const input = parsed.data;
    const now = new Date().toISOString();

    const nextStatusAlur =
      input.action === "LANJUT_SURVEI"
        ? "LANJUT_SURVEI"
        : input.action === "DITOLAK_AWAL"
          ? "DITOLAK_AWAL"
          : "PENILAIAN_AWAL";

    const nextKeputusanAkhir =
      input.action === "DITOLAK_AWAL" ? "DITOLAK" : "MENUNGGU";

    const [updated] = await db
      .update(applications)
      .set({
        statusAlur: nextStatusAlur,
        dokumenTerverifikasi: input.dokumenTerverifikasi,
        isOverride: input.isOverride,
        catatanAsesor: input.catatanAsesor || null,
        reviewedBy: input.reviewedBy,
        reviewedAt: now,
        keputusanAkhir: nextKeputusanAkhir,
        updatedAt: now,
      })
      .where(eq(applications.id, numericId))
      .returning();

    await db.insert(auditLogs).values({
      applicationId: numericId,
      actorRole: "ASESOR",
      action: input.isOverride ? "OVERRIDE_ASESOR" : "REVIEW_AWAL",
      detail: `${input.reviewedBy} menetapkan status ${nextStatusAlur}${input.catatanAsesor ? ` — ${input.catatanAsesor}` : ""}`,
      createdAt: now,
    });

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH /api/applications/[id]/review error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan keputusan asesor." },
      { status: 500 }
    );
  }
}
