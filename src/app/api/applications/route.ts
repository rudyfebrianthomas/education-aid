import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs } from "@/db/schema";
import { getDashboardStats, listApplications } from "@/lib/applications-service";
import { calculateInitialScore } from "@/lib/scoring";
import { applicationInputSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1");
    const pageSize = Number(sp.get("pageSize") ?? "20");
    const sortBy = (sp.get("sortBy") ?? "skorTotal") as
      | "skorTotal"
      | "createdAt"
      | "penghasilanPerKapita"
      | "nama";
    const sortDir = (sp.get("sortDir") ?? "desc") as "asc" | "desc";

    const [listResult, stats] = await Promise.all([
      listApplications({
        page: Number.isFinite(page) ? page : 1,
        pageSize: Number.isFinite(pageSize) ? pageSize : 20,
        q: sp.get("q") ?? undefined,
        statusAlur: sp.get("statusAlur") ?? undefined,
        rekomendasi: sp.get("rekomendasi") ?? undefined,
        keputusanAkhir: sp.get("keputusanAkhir") ?? undefined,
        anomaliOnly: sp.get("anomaliOnly") === "true",
        sortBy,
        sortDir,
      }),
      getDashboardStats(),
    ]);

    return NextResponse.json({
      ...listResult,
      stats,
    });
  } catch (error) {
    console.error("GET /api/applications error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data pengajuan." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDbReady();
    const body = await request.json();
    const parsed = applicationInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pengajuan tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const existing = await db
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.nisn, input.nisn))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: `NISN ${input.nisn} sudah terdaftar dalam sistem.` },
        { status: 409 }
      );
    }

    const score = calculateInitialScore({
      penghasilanOrtu: input.penghasilanOrtu,
      jumlahTanggungan: input.jumlahTanggungan,
      statusTempatTinggal: input.statusTempatTinggal,
      kondisiKeluarga: input.kondisiKeluarga,
      punyaSktm: input.punyaSktm,
      sktmFileName: input.sktmFileName,
      punyaKip: input.punyaKip,
    });

    const now = new Date().toISOString();

    const [created] = await db
      .insert(applications)
      .values({
        nisn: input.nisn,
        nama: input.nama,
        kelas: input.kelas,
        alamat: input.alamat,
        noHp: input.noHp,
        penghasilanOrtu: input.penghasilanOrtu,
        jumlahTanggungan: input.jumlahTanggungan,
        penghasilanPerKapita: score.penghasilanPerKapita,
        statusTempatTinggal: input.statusTempatTinggal,
        kondisiKeluarga: input.kondisiKeluarga,
        punyaSktm: input.punyaSktm,
        sktmFileName: input.sktmFileName ?? null,
        sktmFileSize: input.sktmFileSize ?? null,
        punyaKip: input.punyaKip,
        dokumenTerverifikasi: false,
        skorTotal: score.skorTotal,
        skorBreakdownJson: JSON.stringify(score.breakdown),
        anomaliDokumen: score.anomaliDokumen,
        peringatanJson: JSON.stringify(score.peringatan),
        rekomendasiSistem: score.rekomendasiSistem,
        statusAlur: "PENILAIAN_AWAL",
        isOverride: false,
        keputusanAkhir: "MENUNGGU",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    await db.insert(auditLogs).values({
      applicationId: created.id,
      actorRole: "SISWA/OPERATOR",
      action: "PENGAJUAN_BARU",
      detail: `Pengajuan baru dibuat. Skor awal otomatis: ${score.skorTotal}/100 (${score.rekomendasiSistem}).`,
      createdAt: now,
    });

    return NextResponse.json(
      {
        application: created,
        scoring: score,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/applications error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pengajuan." },
      { status: 500 }
    );
  }
}
