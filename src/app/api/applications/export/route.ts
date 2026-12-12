import { NextRequest, NextResponse } from "next/server";
import { desc, asc } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications } from "@/db/schema";
import { buildApplicationFilters } from "@/lib/applications-service";
import { escapeCsvCell } from "@/lib/csv";

export async function GET(request: NextRequest) {
  try {
    await ensureDbReady();
    const sp = request.nextUrl.searchParams;
    const whereClause = buildApplicationFilters({
      q: sp.get("q") ?? undefined,
      statusAlur: sp.get("statusAlur") ?? undefined,
      rekomendasi: sp.get("rekomendasi") ?? undefined,
      keputusanAkhir: sp.get("keputusanAkhir") ?? undefined,
      anomaliOnly: sp.get("anomaliOnly") === "true",
    });

    const rows = await db
      .select()
      .from(applications)
      .where(whereClause)
      .orderBy(desc(applications.skorTotal), asc(applications.id));

    const header = [
      "NISN",
      "Nama Siswa",
      "Kelas",
      "Penghasilan Ortu",
      "Tanggungan",
      "Penghasilan per Kapita",
      "Status Rumah",
      "Kondisi Keluarga",
      "Punya SKTM",
      "Berkas SKTM",
      "Punya KIP",
      "Skor Awal",
      "Rekomendasi Sistem",
      "Status Alur",
      "Override Asesor",
      "Catatan Asesor",
      "Skor Survei",
      "Kondisi Sesuai Survei",
      "Keputusan Akhir",
    ];

    const lines = [
      header.map(escapeCsvCell).join(","),
      ...rows.map((r) =>
        [
          r.nisn,
          r.nama,
          r.kelas,
          r.penghasilanOrtu,
          r.jumlahTanggungan,
          r.penghasilanPerKapita,
          r.statusTempatTinggal,
          r.kondisiKeluarga,
          r.punyaSktm ? "Ya" : "Tidak",
          r.sktmFileName ?? "-",
          r.punyaKip ? "Ya" : "Tidak",
          r.skorTotal,
          r.rekomendasiSistem,
          r.statusAlur,
          r.isOverride ? "Ya" : "Tidak",
          r.catatanAsesor ?? "",
          r.skorSurvei ?? "",
          r.kondisiSesuai === null ? "" : r.kondisiSesuai ? "Sesuai" : "Tidak Sesuai",
          r.keputusanAkhir,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const csvOutput = "\uFEFF" + lines.join("\r\n");

    return new NextResponse(csvOutput, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rekap-bantuan-pendidikan.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/applications/export error:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor data CSV." },
      { status: 500 }
    );
  }
}
