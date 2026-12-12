import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";

const CREATE_APPLICATIONS_SQL = `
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
`;

export function createTestDb() {
  const client = createClient({ url: ":memory:" });
  const db = drizzle(client, { schema });

  async function init() {
    await client.execute(CREATE_APPLICATIONS_SQL);
  }

  async function reset() {
    await init();
    await db.delete(schema.applications);
  }

  return { client, db, init, reset };
}
