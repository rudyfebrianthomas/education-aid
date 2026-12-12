"use client";

import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";

const SAMPLE_CSV = `nisn,nama,kelas,alamat,no_hp,penghasilan_ortu,jumlah_tanggungan,status_tempat_tinggal,kondisi_keluarga,punya_sktm,sktm_file_name,punya_kip
0091000001,Nadia Kusuma,X-2,"Jl. Melati No. 12, Sukamaju",081230001001,750000,5,tidak_layak,yatim,ya,SKTM_0091000001.pdf,ya
0091000002,Rafi Hidayat,XI-IPA-1,"Jl. Diponegoro No. 45, Kalibata",081230001002,1600000,3,kontrak,lengkap,ya,SKTM_0091000002.pdf,tidak
0091000003,Tari Wulandari,XII-IPS-1,"Gg. Anggrek No. 8, Bojong Indah",081230001003,1100000,4,menumpang,piatu,ya,,tidak
0091000004,Dimas Nugroho,X-5,"Jl. Sudirman No. 99, Cempaka Putih",081230001004,4800000,2,milik_sendiri,lengkap,tidak,,tidak
0091000005,Siti Nurhaliza,XI-IPS-3,"Jl. Kartini No. 3, Harapan Jaya",081230001005,600000,6,tidak_layak,yatim_piatu,ya,SKTM_0091000005.pdf,ya`;

interface ImportReport {
  totalRows: number;
  insertedCount: number;
  skippedDuplicates: { rowNumber: number; nisn: string }[];
  invalidRows: { rowNumber: number; nisn?: string; reason: string }[];
}

export function CsvImportPanel({ onSuccess }: { onSuccess: () => void }) {
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setReport(null);
    setErrorMsg(null);
  }

  async function handleImport() {
    setImporting(true);
    setErrorMsg(null);
    setReport(null);
    try {
      const res = await fetch("/api/applications/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memproses CSV.");
        return;
      }
      setReport(data);
      if (data.insertedCount > 0) {
        onSuccess();
      }
    } catch {
      setErrorMsg("Terjadi kesalahan koneksi saat mengimpor CSV.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Impor Batch Data Siswa (CSV)
          </h2>
          <p className="text-sm text-slate-500">
            Menggantikan input manual ke Excel. Sistem otomatis mendeteksi duplikat NISN, validasi format, dan menghitung skor awal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCsvText(SAMPLE_CSV);
              setReport(null);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Muat Contoh CSV (5 Siswa)
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100">
            <Upload className="h-3.5 w-3.5" />
            Pilih File .CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="text-xs text-slate-500">
        Kolom didukung:{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
          nisn, nama, kelas, alamat, no_hp, penghasilan_ortu, jumlah_tanggungan, status_tempat_tinggal, kondisi_keluarga, punya_sktm, sktm_file_name, punya_kip
        </code>
      </div>

      <textarea
        rows={9}
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        placeholder="Tempel isi CSV di sini atau pilih file .csv..."
        className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
      />

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {report && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Berhasil disimpan: {report.insertedCount} dari {report.totalRows} baris
            </span>
            <span className="text-amber-700">
              Duplikat dilewati: {report.skippedDuplicates.length}
            </span>
            <span className="text-rose-700">
              Baris tidak valid: {report.invalidRows.length}
            </span>
          </div>

          {report.skippedDuplicates.length > 0 && (
            <div className="text-xs text-amber-800">
              Duplikat NISN:{" "}
              {report.skippedDuplicates
                .map((d) => `Baris ${d.rowNumber} (${d.nisn})`)
                .join(", ")}
            </div>
          )}

          {report.invalidRows.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-rose-700 space-y-1">
              {report.invalidRows.map((inv, idx) => (
                <li key={idx}>
                  Baris {inv.rowNumber} ({inv.nisn || "-"}): {inv.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleImport}
          disabled={importing || !csvText.trim()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {importing ? "Memproses Impor..." : "Proses & Nilai Otomatis"}
        </button>
      </div>
    </div>
  );
}
