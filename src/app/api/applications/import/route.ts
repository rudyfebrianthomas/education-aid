import { NextRequest, NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs, type NewApplicationRow } from "@/db/schema";
import { mapCsvRowToApplicationInput, parseCsvText } from "@/lib/csv";
import { calculateInitialScore } from "@/lib/scoring";
import { applicationInputSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    await ensureDbReady();
    const body = await request.json();
    const csvText = typeof body?.csvText === "string" ? body.csvText : "";

    if (!csvText.trim()) {
      return NextResponse.json(
        { error: "Konten CSV tidak boleh kosong." },
        { status: 400 }
      );
    }

    const { rows } = parseCsvText(csvText);
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada baris data yang ditemukan pada CSV." },
        { status: 400 }
      );
    }

    if (rows.length > 500) {
      return NextResponse.json(
        { error: "Maksimal 500 baris per sekali impor CSV." },
        { status: 400 }
      );
    }

    const validParsed: { rowNumber: number; data: ReturnType<typeof applicationInputSchema.parse> }[] = [];
    const invalidRows: { rowNumber: number; nisn?: string; reason: string }[] = [];
    const seenNisn = new Set<string>();

    rows.forEach((rawRow, index) => {
      const rowNumber = index + 2; // 1-indexed + header row
      const mapped = mapCsvRowToApplicationInput(rawRow);
      const parsed = applicationInputSchema.safeParse(mapped);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? "Format data tidak valid";
        invalidRows.push({
          rowNumber,
          nisn: String(mapped.nisn ?? ""),
          reason: firstIssue,
        });
        return;
      }

      if (seenNisn.has(parsed.data.nisn)) {
        invalidRows.push({
          rowNumber,
          nisn: parsed.data.nisn,
          reason: "NISN duplikat di dalam file CSV.",
        });
        return;
      }

      seenNisn.add(parsed.data.nisn);
      validParsed.push({ rowNumber, data: parsed.data });
    });

    const candidateNisns = validParsed.map((v) => v.data.nisn);
    const existingRows =
      candidateNisns.length > 0
        ? await db
            .select({ nisn: applications.nisn })
            .from(applications)
            .where(inArray(applications.nisn, candidateNisns))
        : [];
    const existingNisnSet = new Set(existingRows.map((r) => r.nisn));

    const toInsert: NewApplicationRow[] = [];
    const skippedDuplicates: { rowNumber: number; nisn: string }[] = [];
    const now = new Date().toISOString();

    for (const entry of validParsed) {
      if (existingNisnSet.has(entry.data.nisn)) {
        skippedDuplicates.push({
          rowNumber: entry.rowNumber,
          nisn: entry.data.nisn,
        });
        continue;
      }

      const input = entry.data;
      const score = calculateInitialScore({
        penghasilanOrtu: input.penghasilanOrtu,
        jumlahTanggungan: input.jumlahTanggungan,
        statusTempatTinggal: input.statusTempatTinggal,
        kondisiKeluarga: input.kondisiKeluarga,
        punyaSktm: input.punyaSktm,
        sktmFileName: input.sktmFileName,
        punyaKip: input.punyaKip,
      });

      toInsert.push({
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
      });
    }

    const insertedIds: number[] = [];
    const chunkSize = 25;
    for (let i = 0; i < toInsert.length; i += chunkSize) {
      const inserted = await db
        .insert(applications)
        .values(toInsert.slice(i, i + chunkSize))
        .returning({ id: applications.id, skorTotal: applications.skorTotal });
      for (const row of inserted) {
        insertedIds.push(row.id);
      }
    }

    if (insertedIds.length > 0) {
      await db.insert(auditLogs).values(
        insertedIds.map((applicationId) => ({
          applicationId,
          actorRole: "OPERATOR",
          action: "IMPOR_CSV",
          detail: "Data diimpor melalui batch CSV dan dinilai otomatis oleh sistem.",
          createdAt: now,
        }))
      );
    }

    return NextResponse.json({
      totalRows: rows.length,
      insertedCount: insertedIds.length,
      skippedDuplicates,
      invalidRows,
    });
  } catch (error) {
    console.error("POST /api/applications/import error:", error);
    return NextResponse.json(
      { error: "Gagal memproses impor CSV." },
      { status: 500 }
    );
  }
}
