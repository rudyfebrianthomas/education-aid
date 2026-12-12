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
  return "file:data/education-aid.db";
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
      student_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      grade TEXT NOT NULL,
      address TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      parent_income INTEGER NOT NULL,
      dependents_count INTEGER NOT NULL,
      income_per_capita INTEGER NOT NULL,
      housing_status TEXT NOT NULL,
      family_condition TEXT NOT NULL,
      has_hardship_letter INTEGER NOT NULL,
      hardship_file_name TEXT,
      hardship_file_size INTEGER,
      has_aid_card INTEGER NOT NULL,
      documents_verified INTEGER NOT NULL DEFAULT 0,
      total_score INTEGER NOT NULL,
      score_breakdown_json TEXT NOT NULL,
      document_anomaly INTEGER NOT NULL DEFAULT 0,
      warnings_json TEXT NOT NULL,
      system_recommendation TEXT NOT NULL,
      workflow_status TEXT NOT NULL DEFAULT 'INITIAL_ASSESSMENT',
      is_override INTEGER NOT NULL DEFAULT 0,
      assessor_notes TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      surveyor TEXT,
      survey_score INTEGER,
      condition_matches INTEGER,
      survey_notes TEXT,
      surveyed_at TEXT,
      final_decision TEXT NOT NULL DEFAULT 'PENDING',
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
    "CREATE INDEX IF NOT EXISTS idx_applications_score ON applications(total_score DESC)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_workflow_status ON applications(workflow_status)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_recommendation ON applications(system_recommendation)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_final_decision ON applications(final_decision)"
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
      workflowStatus: schema.applications.workflowStatus,
      isOverride: schema.applications.isOverride,
      assessorNotes: schema.applications.assessorNotes,
      reviewedBy: schema.applications.reviewedBy,
      reviewedAt: schema.applications.reviewedAt,
      surveyor: schema.applications.surveyor,
      finalDecision: schema.applications.finalDecision,
      surveyedAt: schema.applications.surveyedAt,
    })
    .from(schema.applications)
    .limit(160);

  const logs: (typeof schema.auditLogs.$inferInsert)[] = [];
  for (const item of processed) {
    if (item.reviewedBy && item.reviewedAt) {
      logs.push({
        applicationId: item.id,
        actorRole: "ASSESSOR",
        action: item.isOverride ? "ASSESSOR_OVERRIDE" : "INITIAL_REVIEW",
        detail: `${item.reviewedBy}: ${item.assessorNotes ?? item.workflowStatus}`,
        createdAt: item.reviewedAt,
      });
    }
    if (item.surveyor && item.surveyedAt) {
      logs.push({
        applicationId: item.id,
        actorRole: "SURVEYOR",
        action: "SURVEY_RESULT",
        detail: `${item.surveyor} recorded decision ${item.finalDecision}`,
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
