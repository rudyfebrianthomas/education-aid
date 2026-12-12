import { describe, expect, it } from "vitest";
import { escapeCsvCell, mapCsvRowToApplicationInput, parseCsvText } from "../csv";
import { applicationInputSchema, assessorReviewSchema } from "../validation";

describe("CSV parser dan mapper", () => {
  it("mem-parsing CSV dengan tanda kutip dan koma di dalam alamat", () => {
    const csv = [
      "nisn,nama,kelas,alamat,no_hp,penghasilan_ortu,jumlah_tanggungan,status_tempat_tinggal,kondisi_keluarga,punya_sktm,sktm_file_name,punya_kip",
      '0091000001,Nadia Kusuma,X-2,"Jl. Melati No. 12, Sukamaju",081230001001,750000,5,tidak_layak,yatim,ya,SKTM_0091000001.pdf,ya',
    ].join("\n");

    const parsed = parseCsvText(csv);
    expect(parsed.rows).toHaveLength(1);

    const mapped = mapCsvRowToApplicationInput(parsed.rows[0]);
    const validated = applicationInputSchema.safeParse(mapped);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.data.alamat).toBe("Jl. Melati No. 12, Sukamaju");
      expect(validated.data.punyaSktm).toBe(true);
      expect(validated.data.penghasilanOrtu).toBe(750_000);
    }
  });

  it("mendukung pemisah titik koma (;) dari ekspor Excel Indonesia", () => {
    const csv = [
      "nisn;nama;kelas;alamat;no_hp;penghasilan_ortu;jumlah_tanggungan;status_tempat_tinggal;kondisi_keluarga;punya_sktm;sktm_file_name;punya_kip",
      "0091000002;Rafi Hidayat;XI-IPA-1;Jl. Diponegoro No. 5;081230001002;1500000;3;kontrak;lengkap;tidak;;ya",
    ].join("\n");

    const parsed = parseCsvText(csv);
    expect(parsed.rows).toHaveLength(1);
    const validated = applicationInputSchema.safeParse(
      mapCsvRowToApplicationInput(parsed.rows[0])
    );
    expect(validated.success).toBe(true);
  });

  it("meng-escape sel CSV yang mengandung koma atau tanda kutip", () => {
    expect(escapeCsvCell('Jl. Mawar, "Blok A"')).toBe('"Jl. Mawar, ""Blok A"""');
  });
});

describe("Validasi schema", () => {
  it("menolak NISN selain 10 digit angka", () => {
    const res = applicationInputSchema.safeParse({
      nisn: "12345",
      nama: "Budi",
      kelas: "X-1",
      alamat: "Jl. Merdeka No. 1",
      noHp: "081234567890",
      penghasilanOrtu: 1_000_000,
      jumlahTanggungan: 3,
      statusTempatTinggal: "kontrak",
      kondisiKeluarga: "lengkap",
      punyaSktm: false,
      punyaKip: false,
    });

    expect(res.success).toBe(false);
  });

  it("mewajibkan alasan minimal 5 karakter saat asesor melakukan override", () => {
    const invalidOverride = assessorReviewSchema.safeParse({
      action: "LANJUT_SURVEI",
      dokumenTerverifikasi: true,
      catatanAsesor: "",
      reviewedBy: "Asesor 1",
      isOverride: true,
    });
    expect(invalidOverride.success).toBe(false);

    const validOverride = assessorReviewSchema.safeParse({
      action: "LANJUT_SURVEI",
      dokumenTerverifikasi: true,
      catatanAsesor: "Kondisi keluarga mendesak sesuai laporan wali kelas.",
      reviewedBy: "Asesor 1",
      isOverride: true,
    });
    expect(validOverride.success).toBe(true);
  });
});
