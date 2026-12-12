import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { count } from "drizzle-orm";
import * as schema from "./schema";
import { generateDummyApplications } from "./seed-data";

const globalForDb = globalThis as unknown as {
  libsqlClient?: Client;
  dbReadyPromise?: Promise<void>;
};

function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return "file:data/bantuan.db";
}

function getClient(): Client {
  if (!globalForDb.libsqlClient) {
    globalForDb.libsqlClient = createClient({
      url: getDatabaseUrl(),
    });
  }
  return globalForDb.libsqlClient;
}

export const client = getClient();
export const db = drizzle(client, { schema });

async function initTables(): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nisn TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      kelas TEXT NOT NULL,
      alamat TEXT NOT NULL,
      no_hp TEXT NOT NULL,
      penghasilan_ortu INTEGER NOT NULL,
      jumlah_tanggungan INTEGER NOT NULL,
      penghasilan_per_kapita INTEGER NOT NULL,
      status_tempat_tinggal TEXT NOT NULL,
      kondisi_keluarga TEXT NOT NULL,
      punya_sktm INTEGER NOT NULL,
      sktm_file_name TEXT,
      sktm_file_size INTEGER,
      punya_kip INTEGER NOT NULL,
      dokumen_terverifikasi INTEGER NOT NULL DEFAULT 0,
      skor_total INTEGER NOT NULL,
      skor_breakdown_json TEXT NOT NULL,
      anomali_dokumen INTEGER NOT NULL DEFAULT 0,
      peringatan_json TEXT NOT NULL,
      rekomendasi_sistem TEXT NOT NULL,
      status_alur TEXT NOT NULL DEFAULT 'PENILAIAN_AWAL',
      is_override INTEGER NOT NULL DEFAULT 0,
      catatan_asesor TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      surveyor TEXT,
      skor_survei INTEGER,
      kondisi_sesuai INTEGER,
      catatan_survei TEXT,
      surveyed_at TEXT,
      keputusan_akhir TEXT NOT NULL DEFAULT 'MENUNGGU',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_skor ON applications(skor_total DESC)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_status_alur ON applications(status_alur)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_rekomendasi ON applications(rekomendasi_sistem)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_keputusan ON applications(keputusan_akhir)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_audit_logs_app_id ON audit_logs(application_id)"
  );
}

export async function seedInitialData(forceReset = false): Promise<number> {
  await initTables();

  if (forceReset) {
    await db.delete(schema.auditLogs);
    await db.delete(schema.applications);
  } else {
    const [{ value: existingCount }] = await db
      .select({ value: count() })
      .from(schema.applications);
    if (existingCount > 0) {
      return existingCount;
    }
  }

  const rows = generateDummyApplications(1050);
  const chunkSize = 25;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    await db.insert(schema.applications).values(chunk);
  }

  // Record sample audit logs for pre-processed records
  const processed = await db
    .select({
      id: schema.applications.id,
      statusAlur: schema.applications.statusAlur,
      isOverride: schema.applications.isOverride,
      catatanAsesor: schema.applications.catatanAsesor,
      reviewedBy: schema.applications.reviewedBy,
      reviewedAt: schema.applications.reviewedAt,
      surveyor: schema.applications.surveyor,
      keputusanAkhir: schema.applications.keputusanAkhir,
      surveyedAt: schema.applications.surveyedAt,
    })
    .from(schema.applications)
    .limit(160);

  const logs: (typeof schema.auditLogs.$inferInsert)[] = [];
  for (const item of processed) {
    if (item.reviewedBy && item.reviewedAt) {
      logs.push({
        applicationId: item.id,
        actorRole: "ASESOR",
        action: item.isOverride ? "OVERRIDE_ASESOR" : "REVIEW_AWAL",
        detail: `${item.reviewedBy}: ${item.catatanAsesor ?? item.statusAlur}`,
        createdAt: item.reviewedAt,
      });
    }
    if (item.surveyor && item.surveyedAt) {
      logs.push({
        applicationId: item.id,
        actorRole: "SURVEYOR",
        action: "HASIL_SURVEI",
        detail: `${item.surveyor} menetapkan ${item.keputusanAkhir}`,
        createdAt: item.surveyedAt,
      });
    }
  }

  for (let i = 0; i < logs.length; i += 100) {
    await db.insert(schema.auditLogs).values(logs.slice(i, i + 100));
  }

  return rows.length;
}

export async function ensureDbReady(): Promise<void> {
  if (!globalForDb.dbReadyPromise) {
    globalForDb.dbReadyPromise = seedInitialData(false).then(() => undefined);
  }
  await globalForDb.dbReadyPromise;
}
