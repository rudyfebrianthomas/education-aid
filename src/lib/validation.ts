import { z } from "zod";

export const statusTempatTinggalEnum = z.enum([
  "tidak_layak",
  "menumpang",
  "kontrak",
  "milik_sendiri",
]);

export const kondisiKeluargaEnum = z.enum([
  "yatim_piatu",
  "yatim",
  "piatu",
  "lengkap",
]);

export const applicationInputSchema = z.object({
  nisn: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "NISN harus terdiri dari tepat 10 digit angka"),
  nama: z
    .string()
    .trim()
    .min(3, "Nama siswa minimal 3 karakter")
    .max(120, "Nama siswa maksimal 120 karakter"),
  kelas: z.string().trim().min(2, "Kelas wajib diisi").max(20),
  alamat: z
    .string()
    .trim()
    .min(5, "Alamat lengkap minimal 5 karakter")
    .max(250, "Alamat maksimal 250 karakter"),
  noHp: z
    .string()
    .trim()
    .regex(/^08\d{8,12}$/, "Nomor HP harus diawali 08 dan berjumlah 10-14 digit"),
  penghasilanOrtu: z.coerce
    .number()
    .int("Penghasilan harus bilangan bulat")
    .min(0, "Penghasilan tidak boleh negatif")
    .max(100_000_000, "Penghasilan melebihi batas wajar"),
  jumlahTanggungan: z.coerce
    .number()
    .int("Jumlah tanggungan harus bilangan bulat")
    .min(1, "Jumlah tanggungan minimal 1 orang")
    .max(20, "Jumlah tanggungan maksimal 20 orang"),
  statusTempatTinggal: statusTempatTinggalEnum,
  kondisiKeluarga: kondisiKeluargaEnum,
  punyaSktm: z.boolean(),
  sktmFileName: z.string().trim().max(180).nullable().optional(),
  sktmFileSize: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
  punyaKip: z.boolean(),
});

export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export const assessorReviewSchema = z
  .object({
    action: z.enum(["LANJUT_SURVEI", "PERLU_VERIFIKASI", "DITOLAK_AWAL"]),
    dokumenTerverifikasi: z.boolean(),
    catatanAsesor: z.string().trim().max(500).optional().default(""),
    reviewedBy: z.string().trim().min(2, "Nama asesor wajib diisi").max(80),
    isOverride: z.boolean().default(false),
  })
  .refine(
    (data) => !data.isOverride || data.catatanAsesor.trim().length >= 5,
    {
      message: "Alasan wajib diisi minimal 5 karakter saat melakukan override rekomendasi sistem",
      path: ["catatanAsesor"],
    }
  );

export type AssessorReviewInput = z.infer<typeof assessorReviewSchema>;

export const surveyResultSchema = z.object({
  surveyor: z.string().trim().min(2, "Nama petugas survei wajib diisi").max(80),
  skorSurvei: z.coerce
    .number()
    .int()
    .min(1, "Skor survei minimal 1")
    .max(5, "Skor survei maksimal 5"),
  kondisiSesuai: z.boolean(),
  catatanSurvei: z
    .string()
    .trim()
    .min(5, "Catatan hasil survei minimal 5 karakter")
    .max(600),
  keputusanAkhir: z.enum(["LAYAK_BANTUAN", "DITOLAK"]),
});

export type SurveyResultInput = z.infer<typeof surveyResultSchema>;
