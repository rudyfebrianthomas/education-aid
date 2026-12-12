import { NextRequest, NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs, type NewApplicationRow } from "@/db/schema";
import { buildNewApplicationRecord } from "@/lib/applications-service";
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
        { error: "CSV content cannot be empty." },
        { status: 400 }
      );
    }

    const { rows } = parseCsvText(csvText);
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No data rows found in the CSV file." },
        { status: 400 }
      );
    }

    if (rows.length > 500) {
      return NextResponse.json(
        { error: "Maximum 500 rows per CSV import batch." },
        { status: 400 }
      );
    }

    const validParsed: {
      rowNumber: number;
      data: ReturnType<typeof applicationInputSchema.parse>;
    }[] = [];
    const invalidRows: { rowNumber: number; studentId?: string; reason: string }[] =
      [];
    const seenIds = new Set<string>();

    rows.forEach((rawRow, index) => {
      const rowNumber = index + 2; // 1-indexed + header row
      const mapped = mapCsvRowToApplicationInput(rawRow);
      const parsed = applicationInputSchema.safeParse(mapped);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? "Invalid data format";
        invalidRows.push({
          rowNumber,
          studentId: String(mapped.studentId ?? ""),
          reason: firstIssue,
        });
        return;
      }

      if (seenIds.has(parsed.data.studentId)) {
        invalidRows.push({
          rowNumber,
          studentId: parsed.data.studentId,
          reason: "Duplicate Student ID (NISN) within the CSV file.",
        });
        return;
      }

      seenIds.add(parsed.data.studentId);
      validParsed.push({ rowNumber, data: parsed.data });
    });

    const candidateIds = validParsed.map((v) => v.data.studentId);
    const existingRows =
      candidateIds.length > 0
        ? await db
            .select({ studentId: applications.studentId })
            .from(applications)
            .where(inArray(applications.studentId, candidateIds))
        : [];
    const existingIdSet = new Set(existingRows.map((r) => r.studentId));

    const toInsert: NewApplicationRow[] = [];
    const skippedDuplicates: { rowNumber: number; studentId: string }[] = [];
    const now = new Date().toISOString();

    for (const entry of validParsed) {
      if (existingIdSet.has(entry.data.studentId)) {
        skippedDuplicates.push({
          rowNumber: entry.rowNumber,
          studentId: entry.data.studentId,
        });
        continue;
      }

      const input = entry.data;
      const score = calculateInitialScore({
        parentIncome: input.parentIncome,
        dependentsCount: input.dependentsCount,
        housingStatus: input.housingStatus,
        familyCondition: input.familyCondition,
        hasHardshipLetter: input.hasHardshipLetter,
        hardshipFileName: input.hardshipFileName,
        hasAidCard: input.hasAidCard,
      });

      toInsert.push(buildNewApplicationRecord(input, score, now));
    }

    const insertedIds: number[] = [];
    const chunkSize = 25;
    for (let i = 0; i < toInsert.length; i += chunkSize) {
      const inserted = await db
        .insert(applications)
        .values(toInsert.slice(i, i + chunkSize))
        .returning({ id: applications.id });
      for (const row of inserted) {
        insertedIds.push(row.id);
      }
    }

    if (insertedIds.length > 0) {
      await db.insert(auditLogs).values(
        insertedIds.map((applicationId) => ({
          applicationId,
          actorRole: "OPERATOR",
          action: "CSV_IMPORT",
          detail: "Imported via CSV batch and scored automatically by the system.",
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
      { error: "Failed to process CSV import." },
      { status: 500 }
    );
  }
}
