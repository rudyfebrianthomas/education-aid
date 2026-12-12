import {
  KondisiKeluarga,
  RekomendasiSistem,
  SCORE_THRESHOLDS,
  StatusTempatTinggal,
} from "./constants";

export interface ScoringInput {
  penghasilanOrtu: number;
  jumlahTanggungan: number;
  statusTempatTinggal: StatusTempatTinggal;
  kondisiKeluarga: KondisiKeluarga;
  punyaSktm: boolean;
  sktmFileName?: string | null;
  punyaKip: boolean;
}

export interface ScoreBreakdown {
  penghasilanPerKapita: number;
  sktmDanKip: number;
  tanggungan: number;
  tempatTinggal: number;
  kondisiKeluarga: number;
}

export interface ScoringResult {
  skorTotal: number;
  penghasilanPerKapita: number;
  breakdown: ScoreBreakdown;
  anomaliDokumen: boolean;
  peringatan: string[];
  rekomendasiSistem: RekomendasiSistem;
  alasanRingkas: string;
}

function scorePenghasilanPerKapita(perKapita: number): number {
  if (perKapita <= 400_000) return 40;
  if (perKapita <= 750_000) return 32;
  if (perKapita <= 1_250_000) return 22;
  if (perKapita <= 2_000_000) return 12;
  return 0;
}

function scoreSktmDanKip(
  punyaSktm: boolean,
  hasFile: boolean,
  punyaKip: boolean
): number {
  let score = 0;
  if (punyaSktm) {
    score += hasFile ? 18 : 8;
  }
  if (punyaKip) {
    score += 7;
  }
  return score;
}

function scoreTanggungan(jumlahTanggungan: number): number {
  if (jumlahTanggungan >= 5) return 15;
  if (jumlahTanggungan >= 3) return 10;
  if (jumlahTanggungan === 2) return 5;
  return 2;
}

function scoreTempatTinggal(status: StatusTempatTinggal): number {
  switch (status) {
    case "tidak_layak":
      return 10;
    case "menumpang":
      return 8;
    case "kontrak":
      return 6;
    case "milik_sendiri":
      return 2;
  }
}

function scoreKondisiKeluarga(kondisi: KondisiKeluarga): number {
  switch (kondisi) {
    case "yatim_piatu":
      return 10;
    case "yatim":
    case "piatu":
      return 7;
    case "lengkap":
      return 0;
  }
}

export function calculateInitialScore(input: ScoringInput): ScoringResult {
  const safeTanggungan = Math.max(1, input.jumlahTanggungan);
  const safePenghasilan = Math.max(0, input.penghasilanOrtu);
  const penghasilanPerKapita = Math.round(safePenghasilan / safeTanggungan);
  const hasFile = Boolean(input.sktmFileName && input.sktmFileName.trim().length > 0);

  const breakdown: ScoreBreakdown = {
    penghasilanPerKapita: scorePenghasilanPerKapita(penghasilanPerKapita),
    sktmDanKip: scoreSktmDanKip(input.punyaSktm, hasFile, input.punyaKip),
    tanggungan: scoreTanggungan(safeTanggungan),
    tempatTinggal: scoreTempatTinggal(input.statusTempatTinggal),
    kondisiKeluarga: scoreKondisiKeluarga(input.kondisiKeluarga),
  };

  const skorTotal =
    breakdown.penghasilanPerKapita +
    breakdown.sktmDanKip +
    breakdown.tanggungan +
    breakdown.tempatTinggal +
    breakdown.kondisiKeluarga;

  const peringatan: string[] = [];
  const anomaliDokumen = input.punyaSktm && !hasFile;

  if (anomaliDokumen) {
    peringatan.push("Mengaku memiliki SKTM namun berkas pendukung belum diunggah.");
  }
  if (safePenghasilan === 0) {
    peringatan.push("Penghasilan orang tua tercatat Rp 0; perlu konfirmasi saat verifikasi.");
  }
  if (!input.punyaSktm && !input.punyaKip && skorTotal >= SCORE_THRESHOLDS.REKOMENDASI_SURVEI) {
    peringatan.push("Skor ekonomi tinggi tanpa lampiran SKTM/KIP.");
  }

  let rekomendasiSistem: RekomendasiSistem;
  let alasanRingkas: string;

  if (anomaliDokumen && skorTotal >= SCORE_THRESHOLDS.PERLU_VERIFIKASI) {
    rekomendasiSistem = "PERLU_VERIFIKASI";
    alasanRingkas = "Skor memenuhi ambang batas, tetapi berkas SKTM belum lengkap.";
  } else if (skorTotal >= SCORE_THRESHOLDS.REKOMENDASI_SURVEI) {
    rekomendasiSistem = "DIREKOMENDASIKAN_SURVEI";
    alasanRingkas = `Skor ${skorTotal}/100 memenuhi ambang minimal (>=${SCORE_THRESHOLDS.REKOMENDASI_SURVEI}) untuk lanjut survei rumah.`;
  } else if (skorTotal >= SCORE_THRESHOLDS.PERLU_VERIFIKASI) {
    rekomendasiSistem = "PERLU_VERIFIKASI";
    alasanRingkas = `Skor ${skorTotal}/100 berada di rentang batas (${SCORE_THRESHOLDS.PERLU_VERIFIKASI}-${SCORE_THRESHOLDS.REKOMENDASI_SURVEI - 1}) dan perlu peninjauan asesor.`;
  } else {
    rekomendasiSistem = "TIDAK_MEMENUHI";
    alasanRingkas = `Skor ${skorTotal}/100 di bawah ambang minimal (${SCORE_THRESHOLDS.PERLU_VERIFIKASI}).`;
  }

  return {
    skorTotal,
    penghasilanPerKapita,
    breakdown,
    anomaliDokumen,
    peringatan,
    rekomendasiSistem,
    alasanRingkas,
  };
}
