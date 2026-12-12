import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const applications = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nisn: text("nisn").notNull().unique(),
  nama: text("nama").notNull(),
  kelas: text("kelas").notNull(),
  alamat: text("alamat").notNull(),
  noHp: text("no_hp").notNull(),
  penghasilanOrtu: integer("penghasilan_ortu").notNull(),
  jumlahTanggungan: integer("jumlah_tanggungan").notNull(),
  penghasilanPerKapita: integer("penghasilan_per_kapita").notNull(),
  statusTempatTinggal: text("status_tempat_tinggal").notNull(),
  kondisiKeluarga: text("kondisi_keluarga").notNull(),
  punyaSktm: integer("punya_sktm", { mode: "boolean" }).notNull(),
  sktmFileName: text("sktm_file_name"),
  sktmFileSize: integer("sktm_file_size"),
  punyaKip: integer("punya_kip", { mode: "boolean" }).notNull(),
  dokumenTerverifikasi: integer("dokumen_terverifikasi", { mode: "boolean" })
    .notNull()
    .default(false),
  skorTotal: integer("skor_total").notNull(),
  skorBreakdownJson: text("skor_breakdown_json").notNull(),
  anomaliDokumen: integer("anomali_dokumen", { mode: "boolean" })
    .notNull()
    .default(false),
  peringatanJson: text("peringatan_json").notNull(),
  rekomendasiSistem: text("rekomendasi_sistem").notNull(),
  statusAlur: text("status_alur").notNull().default("PENILAIAN_AWAL"),
  isOverride: integer("is_override", { mode: "boolean" })
    .notNull()
    .default(false),
  catatanAsesor: text("catatan_asesor"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: text("reviewed_at"),
  surveyor: text("surveyor"),
  skorSurvei: integer("skor_survei"),
  kondisiSesuai: integer("kondisi_sesuai", { mode: "boolean" }),
  catatanSurvei: text("catatan_survei"),
  surveyedAt: text("surveyed_at"),
  keputusanAkhir: text("keputusan_akhir").notNull().default("MENUNGGU"),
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
