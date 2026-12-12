import { and, asc, count, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs, type NewApplicationRow } from "@/db/schema";
import type { ScoringResult } from "./scoring";
import type { ApplicationInput } from "./validation";

export interface ApplicationListParams {
  page?: number;
  pageSize?: number;
  q?: string;
  workflowStatus?: string;
  recommendation?: string;
  finalDecision?: string;
  anomalyOnly?: boolean;
  sortBy?: "totalScore" | "createdAt" | "incomePerCapita" | "fullName";
  sortDir?: "asc" | "desc";
}

export interface DashboardStats {
  totalApplications: number;
  recommendedForSurvey: number;
  needsVerification: number;
  notEligibleInitial: number;
  proceedToSurvey: number;
  surveyCompleted: number;
  eligibleFinal: number;
  documentAnomalies: number;
  averageScore: number;
}

export function buildNewApplicationRecord(
  input: ApplicationInput,
  score: ScoringResult,
  now: string
): NewApplicationRow {
  return {
    studentId: input.studentId,
    fullName: input.fullName,
    grade: input.grade,
    address: input.address,
    phoneNumber: input.phoneNumber,
    parentIncome: input.parentIncome,
    dependentsCount: input.dependentsCount,
    incomePerCapita: score.incomePerCapita,
    housingStatus: input.housingStatus,
    familyCondition: input.familyCondition,
    hasHardshipLetter: input.hasHardshipLetter,
    hardshipFileName: input.hardshipFileName ?? null,
    hardshipFileSize: input.hardshipFileSize ?? null,
    hasAidCard: input.hasAidCard,
    documentsVerified: false,
    totalScore: score.totalScore,
    scoreBreakdownJson: JSON.stringify(score.breakdown),
    documentAnomaly: score.documentAnomaly,
    warningsJson: JSON.stringify(score.warnings),
    systemRecommendation: score.systemRecommendation,
    workflowStatus: "INITIAL_ASSESSMENT",
    isOverride: false,
    finalDecision: "PENDING",
    createdAt: now,
    updatedAt: now,
  };
}

export function buildApplicationFilters(
  params: ApplicationListParams
): SQL | undefined {
  const conditions: SQL[] = [];

  if (params.q && params.q.trim().length > 0) {
    const keyword = `%${params.q.trim()}%`;
    const searchCond = or(
      like(applications.studentId, keyword),
      like(applications.fullName, keyword),
      like(applications.grade, keyword)
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (params.workflowStatus && params.workflowStatus !== "ALL") {
    conditions.push(eq(applications.workflowStatus, params.workflowStatus));
  }

  if (params.recommendation && params.recommendation !== "ALL") {
    conditions.push(eq(applications.systemRecommendation, params.recommendation));
  }

  if (params.finalDecision && params.finalDecision !== "ALL") {
    conditions.push(eq(applications.finalDecision, params.finalDecision));
  }

  if (params.anomalyOnly) {
    conditions.push(eq(applications.documentAnomaly, true));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await ensureDbReady();

  const [row] = await db
    .select({
      totalApplications: count(),
      recommendedForSurvey: sql<number>`COALESCE(SUM(CASE WHEN ${applications.systemRecommendation} = 'RECOMMENDED_FOR_SURVEY' THEN 1 ELSE 0 END), 0)`,
      needsVerification: sql<number>`COALESCE(SUM(CASE WHEN ${applications.systemRecommendation} = 'NEEDS_VERIFICATION' THEN 1 ELSE 0 END), 0)`,
      notEligibleInitial: sql<number>`COALESCE(SUM(CASE WHEN ${applications.systemRecommendation} = 'NOT_ELIGIBLE' THEN 1 ELSE 0 END), 0)`,
      proceedToSurvey: sql<number>`COALESCE(SUM(CASE WHEN ${applications.workflowStatus} = 'PROCEED_TO_SURVEY' THEN 1 ELSE 0 END), 0)`,
      surveyCompleted: sql<number>`COALESCE(SUM(CASE WHEN ${applications.workflowStatus} = 'SURVEY_COMPLETED' THEN 1 ELSE 0 END), 0)`,
      eligibleFinal: sql<number>`COALESCE(SUM(CASE WHEN ${applications.finalDecision} = 'ELIGIBLE' THEN 1 ELSE 0 END), 0)`,
      documentAnomalies: sql<number>`COALESCE(SUM(CASE WHEN ${applications.documentAnomaly} = 1 THEN 1 ELSE 0 END), 0)`,
      averageScore: sql<number>`COALESCE(ROUND(AVG(${applications.totalScore}), 1), 0)`,
    })
    .from(applications);

  return {
    totalApplications: Number(row?.totalApplications ?? 0),
    recommendedForSurvey: Number(row?.recommendedForSurvey ?? 0),
    needsVerification: Number(row?.needsVerification ?? 0),
    notEligibleInitial: Number(row?.notEligibleInitial ?? 0),
    proceedToSurvey: Number(row?.proceedToSurvey ?? 0),
    surveyCompleted: Number(row?.surveyCompleted ?? 0),
    eligibleFinal: Number(row?.eligibleFinal ?? 0),
    documentAnomalies: Number(row?.documentAnomalies ?? 0),
    averageScore: Number(row?.averageScore ?? 0),
  };
}

export async function listApplications(params: ApplicationListParams) {
  await ensureDbReady();

  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const whereClause = buildApplicationFilters(params);

  const sortColumn = (() => {
    switch (params.sortBy) {
      case "createdAt":
        return applications.createdAt;
      case "incomePerCapita":
        return applications.incomePerCapita;
      case "fullName":
        return applications.fullName;
      default:
        return applications.totalScore;
    }
  })();

  const orderExpr = params.sortDir === "asc" ? asc(sortColumn) : desc(sortColumn);

  const [{ total }] = await db
    .select({ total: count() })
    .from(applications)
    .where(whereClause);

  const items = await db
    .select()
    .from(applications)
    .where(whereClause)
    .orderBy(orderExpr, asc(applications.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total: Number(total),
      totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
    },
  };
}

export async function getApplicationDetail(id: number) {
  await ensureDbReady();

  const [item] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, id))
    .limit(1);

  if (!item) return null;

  const logs = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.applicationId, id))
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id));

  return { item, logs };
}
