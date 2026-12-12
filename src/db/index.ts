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
  const envUrl =
    process.env.TURSO_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (envUrl) {
    return envUrl;
  }

  if (process.env.VERCEL) {
    if (!fs.existsSync("/tmp")) {
      fs.mkdirSync("/tmp", { recursive: true });
    }
    return "file:/tmp/education-aid.db";
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return "file:data/education-aid.db";
}

function getClient(): Client {
  if (!globalForDb.libsqlClient) {
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
    globalForDb.libsqlClient = createClient({
      url: getDatabaseUrl(),
      ...(authToken ? { authToken } : {}),
    });
  }
  return globalForDb.libsqlClient;
}

const client = getClient();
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
      survey_notes TEXT,
      surveyed_at TEXT,
      final_decision TEXT NOT NULL DEFAULT 'PENDING',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Indexes are stored in SQLite so ORDER BY and WHERE queries avoid scanning all rows.
  // Sort indexes (SQLite defaults to ASC when DESC is omitted; works in both directions):
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_score ON applications(total_score DESC)" // Highest/Lowest Score sort
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_income_per_capita ON applications(income_per_capita)" // Lowest Per Capita Income sort
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at DESC)" // Newest Applications sort
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_full_name ON applications(full_name)" // Name A-Z sort
  );

  // Filter indexes (speed up WHERE clauses from dashboard dropdowns/checkbox):
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_document_anomaly ON applications(document_anomaly)" // SKTM Anomaly checkbox filter
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_workflow_status ON applications(workflow_status)" // Workflow Stage filter
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_recommendation ON applications(system_recommendation)" // System Recommendation filter
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_applications_final_decision ON applications(final_decision)" // Final Decision filter
  );
}

export async function seedInitialData(forceReset = false): Promise<number> {
  await initTables();

  if (forceReset) {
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

  return rows.length;
}

export async function ensureDbReady(): Promise<void> {
  if (!globalForDb.dbReadyPromise) {
    globalForDb.dbReadyPromise = seedInitialData(false).then(() => undefined);
  }
  await globalForDb.dbReadyPromise;
}
