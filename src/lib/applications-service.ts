import { and, asc, count, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { applications, auditLogs } from "@/db/schema";

export interface ApplicationListParams {
  page?: number;
  pageSize?: number;
  q?: string;
  statusAlur?: string;
  rekomendasi?: string;
  keputusanAkhir?: string;
  anomaliOnly?: boolean;
  sortBy?: "skorTotal" | "createdAt" | "penghasilanPerKapita" | "nama";
  sortDir?: "asc" | "desc";
}

export interface DashboardStats {
  totalPengajuan: number;
  direkomendasikanSurvei: number;
  perluVerifikasi: number;
  tidakMemenuhi: number;
  lanjutSurvei: number;
  selesaiSurvei: number;
  layakBantuan: number;
  anomaliDokumen: number;
  rataRataSkor: number;
}

export function buildApplicationFilters(params: ApplicationListParams): SQL | undefined {
  const conditions: SQL[] = [];

  if (params.q && params.q.trim().length > 0) {
    const keyword = `%${params.q.trim()}%`;
    const searchCond = or(
      like(applications.nisn, keyword),
      like(applications.nama, keyword),
      like(applications.kelas, keyword)
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (params.statusAlur && params.statusAlur !== "ALL") {
    conditions.push(eq(applications.statusAlur, params.statusAlur));
  }

  if (params.rekomendasi && params.rekomendasi !== "ALL") {
    conditions.push(eq(applications.rekomendasiSistem, params.rekomendasi));
  }

  if (params.keputusanAkhir && params.keputusanAkhir !== "ALL") {
    conditions.push(eq(applications.keputusanAkhir, params.keputusanAkhir));
  }

  if (params.anomaliOnly) {
    conditions.push(eq(applications.anomaliDokumen, true));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await ensureDbReady();

  const [row] = await db
    .select({
      totalPengajuan: count(),
      direkomendasikanSurvei: sql<number>`COALESCE(SUM(CASE WHEN ${applications.rekomendasiSistem} = 'DIREKOMENDASIKAN_SURVEI' THEN 1 ELSE 0 END), 0)`,
      perluVerifikasi: sql<number>`COALESCE(SUM(CASE WHEN ${applications.rekomendasiSistem} = 'PERLU_VERIFIKASI' THEN 1 ELSE 0 END), 0)`,
      tidakMemenuhi: sql<number>`COALESCE(SUM(CASE WHEN ${applications.rekomendasiSistem} = 'TIDAK_MEMENUHI' THEN 1 ELSE 0 END), 0)`,
      lanjutSurvei: sql<number>`COALESCE(SUM(CASE WHEN ${applications.statusAlur} = 'LANJUT_SURVEI' THEN 1 ELSE 0 END), 0)`,
      selesaiSurvei: sql<number>`COALESCE(SUM(CASE WHEN ${applications.statusAlur} = 'SELESAI_SURVEI' THEN 1 ELSE 0 END), 0)`,
      layakBantuan: sql<number>`COALESCE(SUM(CASE WHEN ${applications.keputusanAkhir} = 'LAYAK_BANTUAN' THEN 1 ELSE 0 END), 0)`,
      anomaliDokumen: sql<number>`COALESCE(SUM(CASE WHEN ${applications.anomaliDokumen} = 1 THEN 1 ELSE 0 END), 0)`,
      rataRataSkor: sql<number>`COALESCE(ROUND(AVG(${applications.skorTotal}), 1), 0)`,
    })
    .from(applications);

  return {
    totalPengajuan: Number(row?.totalPengajuan ?? 0),
    direkomendasikanSurvei: Number(row?.direkomendasikanSurvei ?? 0),
    perluVerifikasi: Number(row?.perluVerifikasi ?? 0),
    tidakMemenuhi: Number(row?.tidakMemenuhi ?? 0),
    lanjutSurvei: Number(row?.lanjutSurvei ?? 0),
    selesaiSurvei: Number(row?.selesaiSurvei ?? 0),
    layakBantuan: Number(row?.layakBantuan ?? 0),
    anomaliDokumen: Number(row?.anomaliDokumen ?? 0),
    rataRataSkor: Number(row?.rataRataSkor ?? 0),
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
      case "penghasilanPerKapita":
        return applications.penghasilanPerKapita;
      case "nama":
        return applications.nama;
      default:
        return applications.skorTotal;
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
