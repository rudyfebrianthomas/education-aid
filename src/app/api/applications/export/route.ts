import { NextRequest, NextResponse } from "next/server";
import { asc, desc } from "drizzle-orm";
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
      workflowStatus: sp.get("workflowStatus") ?? undefined,
      recommendation: sp.get("recommendation") ?? undefined,
      finalDecision: sp.get("finalDecision") ?? undefined,
      anomalyOnly: sp.get("anomalyOnly") === "true",
    });

    const rows = await db
      .select()
      .from(applications)
      .where(whereClause)
      .orderBy(desc(applications.totalScore), asc(applications.id));

    const header = [
      "Student ID (NISN)",
      "Full Name",
      "Grade",
      "Parent Income (IDR)",
      "Dependents",
      "Income per Capita (IDR)",
      "Housing Status",
      "Family Condition",
      "Has Hardship Letter (SKTM)",
      "Hardship File",
      "Has Aid Card (KIP/PKH)",
      "Initial Score",
      "System Recommendation",
      "Workflow Status",
      "Assessor Override",
      "Assessor Notes",
      "Survey Score",
      "Survey Condition Match",
      "Final Decision",
    ];

    const lines = [
      header.map(escapeCsvCell).join(","),
      ...rows.map((r) =>
        [
          r.studentId,
          r.fullName,
          r.grade,
          r.parentIncome,
          r.dependentsCount,
          r.incomePerCapita,
          r.housingStatus,
          r.familyCondition,
          r.hasHardshipLetter ? "Yes" : "No",
          r.hardshipFileName ?? "-",
          r.hasAidCard ? "Yes" : "No",
          r.totalScore,
          r.systemRecommendation,
          r.workflowStatus,
          r.isOverride ? "Yes" : "No",
          r.assessorNotes ?? "",
          r.surveyScore ?? "",
          r.conditionMatches === null
            ? ""
            : r.conditionMatches
              ? "Match"
              : "Mismatch",
          r.finalDecision,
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
        "Content-Disposition":
          'attachment; filename="student-financial-aid-report.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/applications/export error:", error);
    return NextResponse.json(
      { error: "Failed to export CSV data." },
      { status: 500 }
    );
  }
}
