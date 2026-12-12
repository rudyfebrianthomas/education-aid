import { describe, expect, it } from "vitest";
import { calculateInitialScore } from "../scoring";

describe("calculateInitialScore", () => {
  it("memberikan skor maksimal (100) dan rekomendasi survei untuk kondisi paling rentan", () => {
    const result = calculateInitialScore({
      penghasilanOrtu: 800_000,
      jumlahTanggungan: 5, // 160.000/kapita -> 40
      statusTempatTinggal: "tidak_layak", // 10
      kondisiKeluarga: "yatim_piatu", // 10
      punyaSktm: true,
      sktmFileName: "SKTM_0081000001.pdf", // 18
      punyaKip: true, // 7
    });

    expect(result.penghasilanPerKapita).toBe(160_000);
    expect(result.skorTotal).toBe(100);
    expect(result.anomaliDokumen).toBe(false);
    expect(result.rekomendasiSistem).toBe("DIREKOMENDASIKAN_SURVEI");
  });

  it("menandai anomali dan menahan status menjadi PERLU_VERIFIKASI jika SKTM diklaim tanpa berkas", () => {
    const result = calculateInitialScore({
      penghasilanOrtu: 900_000,
      jumlahTanggungan: 4, // 225.000/kapita -> 40
      statusTempatTinggal: "kontrak", // 6
      kondisiKeluarga: "yatim", // 7
      punyaSktm: true,
      sktmFileName: null, // hanya dapat 8 dari 18
      punyaKip: true, // 7
    });

    expect(result.skorTotal).toBe(40 + 15 + 10 + 6 + 7); // 78
    expect(result.anomaliDokumen).toBe(true);
    expect(result.rekomendasiSistem).toBe("PERLU_VERIFIKASI");
    expect(result.peringatan.some((p) => p.includes("belum diunggah"))).toBe(true);
  });

  it("memberikan rekomendasi TIDAK_MEMENUHI untuk siswa mampu tanpa SKTM/KIP", () => {
    const result = calculateInitialScore({
      penghasilanOrtu: 6_000_000,
      jumlahTanggungan: 2, // 3.000.000/kapita -> 0
      statusTempatTinggal: "milik_sendiri", // 2
      kondisiKeluarga: "lengkap", // 0
      punyaSktm: false,
      sktmFileName: null,
      punyaKip: false,
    });

    expect(result.skorTotal).toBe(7); // 0 + 0 + 5 + 2 + 0
    expect(result.rekomendasiSistem).toBe("TIDAK_MEMENUHI");
  });

  it("menangani batas ambang skor 50-69 sebagai PERLU_VERIFIKASI", () => {
    const result = calculateInitialScore({
      penghasilanOrtu: 2_800_000,
      jumlahTanggungan: 4, // 700.000/kapita -> 32
      statusTempatTinggal: "kontrak", // 6
      kondisiKeluarga: "lengkap", // 0
      punyaSktm: true,
      sktmFileName: "SKTM_valid.pdf", // 18
      punyaKip: false, // 0
    });
    // 32 + 18 + 10 + 6 + 0 = 66
    expect(result.skorTotal).toBe(66);
    expect(result.rekomendasiSistem).toBe("PERLU_VERIFIKASI");
  });

  it("menjaga keamanan pembagian nol bila jumlahTanggungan <= 0 dan mencatat peringatan Rp 0", () => {
    const result = calculateInitialScore({
      penghasilanOrtu: 0,
      jumlahTanggungan: 0,
      statusTempatTinggal: "menumpang",
      kondisiKeluarga: "lengkap",
      punyaSktm: false,
      punyaKip: false,
    });

    expect(result.penghasilanPerKapita).toBe(0);
    expect(result.peringatan.some((p) => p.includes("Rp 0"))).toBe(true);
    expect(Number.isFinite(result.skorTotal)).toBe(true);
  });
});
