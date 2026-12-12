import {
  KELAS_OPTIONS,
  KondisiKeluarga,
  StatusAlur,
  StatusTempatTinggal,
} from "@/lib/constants";
import { calculateInitialScore } from "@/lib/scoring";
import type { NewApplicationRow } from "./schema";

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  "Ahmad", "Aisyah", "Bagus", "Bintang", "Citra", "Dani", "Dewi", "Dimas",
  "Eka", "Fajar", "Fitri", "Galih", "Hana", "Hendra", "Indah", "Iqbal",
  "Kartika", "Lestari", "Maulana", "Melati", "Nadia", "Naufal", "Putri", "Rafi",
  "Rahma", "Rangga", "Ratna", "Reza", "Rizky", "Salsabila", "Siti", "Tari",
  "Wahyu", "Wulan", "Yusuf", "Zahra", "Arif", "Nisa", "Ilham", "Anisa",
];

const LAST_NAMES = [
  "Pratama", "Saputra", "Wijaya", "Kusuma", "Hidayat", "Ramadhan", "Nugroho",
  "Santoso", "Lestari", "Puspita", "Permana", "Fauzi", "Rahman", "Setiawan",
  "Utami", "Wulandari", "Maulida", "Suryanto", "Kurniawan", "Mulyani",
  "Hartono", "Firmansyah", "Sari", "Hakim", "Anggraini", "Oktaviani",
];

const STREETS = [
  "Jl. Merdeka", "Jl. Diponegoro", "Jl. Ahmad Yani", "Jl. Sudirman",
  "Jl. Melati", "Jl. Kenanga", "Jl. Flamboyan", "Jl. Kartini",
  "Jl. Cempaka", "Jl. Pahlawan", "Gg. Mawar", "Gg. Anggrek",
];

const DISTRICTS = [
  "Sukamaju", "Cempaka Putih", "Harapan Jaya", "Mekar Sari",
  "Bojong Indah", "Tanjung Barat", "Kalibata", "Pondok Labu",
];

const ASSESSORS = ["Drs. Hendro Wibowo", "Siti Rahmawati, S.Pd", "Budi Santoso, M.Pd"];
const SURVEYORS = ["Tim Survei A (Agus)", "Tim Survei B (Rina)", "Tim Survei C (Dedi)"];

export function generateDummyApplications(count = 1050): NewApplicationRow[] {
  const rand = createRng(20261212);
  const rows: NewApplicationRow[] = [];
  const baseDate = new Date("2026-11-01T08:00:00.000Z").getTime();

  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const middle = rand() > 0.65 ? ` ${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]}` : "";
    const nama = `${first}${middle} ${last}`;
    const nisn = `008${String(1000000 + i).padStart(7, "0")}`;
    const kelas = KELAS_OPTIONS[i % KELAS_OPTIONS.length];
    const street = STREETS[Math.floor(rand() * STREETS.length)];
    const district = DISTRICTS[Math.floor(rand() * DISTRICTS.length)];
    const alamat = `${street} No. ${Math.floor(rand() * 140) + 1}, RT 0${Math.floor(rand() * 8) + 1}/RW 0${Math.floor(rand() * 6) + 1}, Kel. ${district}`;
    const noHp = `08${String(1200000000 + Math.floor(rand() * 8799999999)).slice(0, 10)}`;

    // Realistic socioeconomic distribution: ~35% low income, ~40% middle-low, ~25% higher
    const tier = rand();
    let penghasilanOrtu: number;
    if (tier < 0.03) {
      penghasilanOrtu = 0;
    } else if (tier < 0.38) {
      penghasilanOrtu = (Math.floor(rand() * 12) + 4) * 100_000; // 400k - 1.5M
    } else if (tier < 0.78) {
      penghasilanOrtu = (Math.floor(rand() * 18) + 16) * 100_000; // 1.6M - 3.3M
    } else {
      penghasilanOrtu = (Math.floor(rand() * 35) + 35) * 100_000; // 3.5M - 6.9M
    }

    const jumlahTanggungan = Math.floor(rand() * 6) + 1;

    const houseRoll = rand();
    let statusTempatTinggal: StatusTempatTinggal;
    if (penghasilanOrtu <= 1_500_000) {
      statusTempatTinggal =
        houseRoll < 0.25 ? "tidak_layak" : houseRoll < 0.55 ? "menumpang" : houseRoll < 0.85 ? "kontrak" : "milik_sendiri";
    } else {
      statusTempatTinggal =
        houseRoll < 0.05 ? "tidak_layak" : houseRoll < 0.15 ? "menumpang" : houseRoll < 0.45 ? "kontrak" : "milik_sendiri";
    }

    const famRoll = rand();
    let kondisiKeluarga: KondisiKeluarga = "lengkap";
    if (famRoll < 0.04) kondisiKeluarga = "yatim_piatu";
    else if (famRoll < 0.14) kondisiKeluarga = "yatim";
    else if (famRoll < 0.20) kondisiKeluarga = "piatu";

    const punyaSktm = penghasilanOrtu <= 2_200_000 ? rand() < 0.78 : rand() < 0.18;
    // Intentionally leave ~10% of SKTM claims without uploaded file to demonstrate anomaly flagging
    const missingSktmFile = punyaSktm && rand() < 0.10;
    const sktmFileName = punyaSktm && !missingSktmFile ? `SKTM_${nisn}.pdf` : null;
    const sktmFileSize = sktmFileName ? Math.floor(rand() * 450_000) + 120_000 : null;
    const punyaKip = penghasilanOrtu <= 1_800_000 ? rand() < 0.55 : rand() < 0.08;

    const score = calculateInitialScore({
      penghasilanOrtu,
      jumlahTanggungan,
      statusTempatTinggal,
      kondisiKeluarga,
      punyaSktm,
      sktmFileName,
      punyaKip,
    });

    const createdAt = new Date(baseDate + i * 18 * 60 * 1000).toISOString();
    let updatedAt = createdAt;
    let statusAlur: StatusAlur = "PENILAIAN_AWAL";
    let dokumenTerverifikasi = Boolean(sktmFileName && rand() < 0.45);
    let catatanAsesor: string | null = null;
    let reviewedBy: string | null = null;
    let reviewedAt: string | null = null;
    let isOverride = false;
    let surveyor: string | null = null;
    let skorSurvei: number | null = null;
    let kondisiSesuai: boolean | null = null;
    let catatanSurvei: string | null = null;
    let surveyedAt: string | null = null;
    let keputusanAkhir: "MENUNGGU" | "LAYAK_BANTUAN" | "DITOLAK" = "MENUNGGU";

    // Pre-process first ~160 students so all workflow stages have realistic demo entries
    if (i < 160) {
      const assessor = ASSESSORS[i % ASSESSORS.length];
      reviewedBy = assessor;
      reviewedAt = new Date(baseDate + (i + 30) * 20 * 60 * 1000).toISOString();
      updatedAt = reviewedAt;
      dokumenTerverifikasi = !score.anomaliDokumen;

      if (score.rekomendasiSistem === "DIREKOMENDASIKAN_SURVEI") {
        statusAlur = "LANJUT_SURVEI";
        catatanAsesor = "Memenuhi kriteria awal, dijadwalkan untuk survei rumah.";

        // Complete survey for first 70 eligible entries
        if (i < 70) {
          statusAlur = "SELESAI_SURVEI";
          surveyor = SURVEYORS[i % SURVEYORS.length];
          surveyedAt = new Date(baseDate + (i + 90) * 25 * 60 * 1000).toISOString();
          updatedAt = surveyedAt;
          const validCondition = rand() < 0.85;
          kondisiSesuai = validCondition;
          skorSurvei = validCondition ? Math.floor(rand() * 2) + 4 : Math.floor(rand() * 2) + 1;
          keputusanAkhir = validCondition ? "LAYAK_BANTUAN" : "DITOLAK";
          catatanSurvei = validCondition
            ? "Kondisi tempat tinggal dan tanggungan sesuai dengan berkas pengajuan."
            : "Kondisi ekonomi aktual di lapangan lebih mampu dari data pengajuan.";
        }
      } else if (score.rekomendasiSistem === "TIDAK_MEMENUHI") {
        statusAlur = "DITOLAK_AWAL";
        keputusanAkhir = "DITOLAK";
        catatanAsesor = "Tidak memenuhi skor minimum tahap awal.";
      } else if (i % 7 === 0) {
        // Demonstrate assessor override with audit reason
        isOverride = true;
        statusAlur = "LANJUT_SURVEI";
        catatanAsesor = "Override asesor: wali kelas mengonfirmasi kondisi keluarga mendesak.";
      }
    }

    rows.push({
      nisn,
      nama,
      kelas,
      alamat,
      noHp,
      penghasilanOrtu,
      jumlahTanggungan,
      penghasilanPerKapita: score.penghasilanPerKapita,
      statusTempatTinggal,
      kondisiKeluarga,
      punyaSktm,
      sktmFileName,
      sktmFileSize,
      punyaKip,
      dokumenTerverifikasi,
      skorTotal: score.skorTotal,
      skorBreakdownJson: JSON.stringify(score.breakdown),
      anomaliDokumen: score.anomaliDokumen,
      peringatanJson: JSON.stringify(score.peringatan),
      rekomendasiSistem: score.rekomendasiSistem,
      statusAlur,
      isOverride,
      catatanAsesor,
      reviewedBy,
      reviewedAt,
      surveyor,
      skorSurvei,
      kondisiSesuai,
      catatanSurvei,
      surveyedAt,
      keputusanAkhir,
      createdAt,
      updatedAt,
    });
  }

  return rows;
}
