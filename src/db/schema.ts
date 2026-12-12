import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const applications = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: text("student_id").notNull().unique(),
  fullName: text("full_name").notNull(),
  grade: text("grade").notNull(),
  address: text("address").notNull(),
  phoneNumber: text("phone_number").notNull(),
  parentIncome: integer("parent_income").notNull(),
  dependentsCount: integer("dependents_count").notNull(),
  incomePerCapita: integer("income_per_capita").notNull(),
  housingStatus: text("housing_status").notNull(),
  familyCondition: text("family_condition").notNull(),
  hasHardshipLetter: integer("has_hardship_letter", { mode: "boolean" }).notNull(),
  hardshipFileName: text("hardship_file_name"),
  hardshipFileSize: integer("hardship_file_size"),
  hasAidCard: integer("has_aid_card", { mode: "boolean" }).notNull(),
  documentsVerified: integer("documents_verified", { mode: "boolean" })
    .notNull()
    .default(false),
  totalScore: integer("total_score").notNull(),
  scoreBreakdownJson: text("score_breakdown_json").notNull(),
  documentAnomaly: integer("document_anomaly", { mode: "boolean" })
    .notNull()
    .default(false),
  warningsJson: text("warnings_json").notNull(),
  systemRecommendation: text("system_recommendation").notNull(),
  workflowStatus: text("workflow_status").notNull().default("INITIAL_ASSESSMENT"),
  isOverride: integer("is_override", { mode: "boolean" })
    .notNull()
    .default(false),
  assessorNotes: text("assessor_notes"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: text("reviewed_at"),
  surveyor: text("surveyor"),
  surveyScore: integer("survey_score"),
  conditionMatches: integer("condition_matches", { mode: "boolean" }),
  surveyNotes: text("survey_notes"),
  surveyedAt: text("surveyed_at"),
  finalDecision: text("final_decision").notNull().default("PENDING"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  applicationId: integer("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  detail: text("detail").notNull(),
  createdAt: text("created_at").notNull(),
});

export type ApplicationRow = typeof applications.$inferSelect;
export type NewApplicationRow = typeof applications.$inferInsert;
export type AuditLogRow = typeof auditLogs.$inferSelect;
