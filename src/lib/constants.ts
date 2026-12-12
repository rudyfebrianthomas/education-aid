export const STATUS_TEMPAT_TINGGAL = [
  { value: "tidak_layak", label: "Tidak Layak Huni / Darurat" },
  { value: "menumpang", label: "Menumpang Keluarga" },
  { value: "kontrak", label: "Kontrak / Sewa" },
  { value: "milik_sendiri", label: "Milik Sendiri" },
] as const;

export const KONDISI_KELUARGA = [
  { value: "yatim_piatu", label: "Yatim Piatu" },
  { value: "yatim", label: "Yatim" },
  { value: "piatu", label: "Piatu" },
  { value: "lengkap", label: "Orang Tua Lengkap" },
] as const;

export type StatusTempatTinggal = (typeof STATUS_TEMPAT_TINGGAL)[number]["value"];
export type KondisiKeluarga = (typeof KONDISI_KELUARGA)[number]["value"];

export type RekomendasiSistem =
  | "DIREKOMENDASIKAN_SURVEI"
  | "PERLU_VERIFIKASI"
  | "TIDAK_MEMENUHI";

export type StatusAlur =
  | "PENILAIAN_AWAL"
  | "LANJUT_SURVEI"
  | "SELESAI_SURVEI"
  | "DITOLAK_AWAL";

export type KeputusanAkhir = "MENUNGGU" | "LAYAK_BANTUAN" | "DITOLAK";

export type UserRole = "ADMIN" | "SISWA" | "OPERATOR" | "ASESOR";

export const SCORING_WEIGHTS = {
  penghasilanPerKapita: 40,
  sktmDanKip: 25,
  tanggungan: 15,
  tempatTinggal: 10,
  kondisiKeluarga: 10,
} as const;

export const SCORE_THRESHOLDS = {
  REKOMENDASI_SURVEI: 70,
  PERLU_VERIFIKASI: 50,
} as const;

export const KELAS_OPTIONS = [
  "X-1",
  "X-2",
  "X-3",
  "X-4",
  "X-5",
  "X-6",
  "XI-IPA-1",
  "XI-IPA-2",
  "XI-IPS-1",
  "XI-IPS-2",
  "XI-IPS-3",
  "XII-IPA-1",
  "XII-IPA-2",
  "XII-IPS-1",
  "XII-IPS-2",
] as const;

export const REKOMENDASI_LABELS: Record<RekomendasiSistem, string> = {
  DIREKOMENDASIKAN_SURVEI: "Direkomendasikan Survei",
  PERLU_VERIFIKASI: "Perlu Verifikasi Manual",
  TIDAK_MEMENUHI: "Tidak Memenuhi Kriteria",
};

export const STATUS_ALUR_LABELS: Record<StatusAlur, string> = {
  PENILAIAN_AWAL: "Penilaian Awal",
  LANJUT_SURVEI: "Lanjut Survei Rumah",
  SELESAI_SURVEI: "Selesai Survei",
  DITOLAK_AWAL: "Tidak Lolos Tahap Awal",
};

export const KEPUTUSAN_AKHIR_LABELS: Record<KeputusanAkhir, string> = {
  MENUNGGU: "Menunggu Keputusan",
  LAYAK_BANTUAN: "Layak Bantuan",
  DITOLAK: "Tidak Layak",
};
