"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Upload } from "lucide-react";
import {
  KELAS_OPTIONS,
  KONDISI_KELUARGA,
  SCORING_WEIGHTS,
  STATUS_TEMPAT_TINGGAL,
  type KondisiKeluarga,
  type StatusTempatTinggal,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { calculateInitialScore } from "@/lib/scoring";
import { RekomendasiBadge } from "./StatusBadges";

interface ApplicationFormProps {
  onSuccess: () => void;
}

export function ApplicationForm({ onSuccess }: ApplicationFormProps) {
  const [nisn, setNisn] = useState("");
  const [nama, setNama] = useState("");
  const [kelas, setKelas] = useState<string>(KELAS_OPTIONS[0]);
  const [alamat, setAlamat] = useState("");
  const [noHp, setNoHp] = useState("");
  const [penghasilanOrtu, setPenghasilanOrtu] = useState("1200000");
  const [jumlahTanggungan, setJumlahTanggungan] = useState("4");
  const [statusTempatTinggal, setStatusTempatTinggal] =
    useState<StatusTempatTinggal>("kontrak");
  const [kondisiKeluarga, setKondisiKeluarga] =
    useState<KondisiKeluarga>("lengkap");
  const [punyaSktm, setPunyaSktm] = useState(true);
  const [sktmFileName, setSktmFileName] = useState<string | null>(null);
  const [sktmFileSize, setSktmFileSize] = useState<number | null>(null);
  const [punyaKip, setPunyaKip] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  const preview = useMemo(() => {
    const income = Number(penghasilanOrtu) || 0;
    const dependents = Math.max(1, Number(jumlahTanggungan) || 1);
    return calculateInitialScore({
      penghasilanOrtu: income,
      jumlahTanggungan: dependents,
      statusTempatTinggal,
      kondisiKeluarga,
      punyaSktm,
      sktmFileName,
      punyaKip,
    });
  }, [
    penghasilanOrtu,
    jumlahTanggungan,
    statusTempatTinggal,
    kondisiKeluarga,
    punyaSktm,
    sktmFileName,
    punyaKip,
  ]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSktmFileName(file.name);
    setSktmFileSize(file.size);
  }

  function fillDemoData() {
    const randomSuffix = String(Math.floor(10000 + Math.random() * 89999));
    setNisn(`00999${randomSuffix}`);
    setNama("Bagas Pratama Putra");
    setKelas("XI-IPS-2");
    setAlamat("Jl. Kenanga No. 18, RT 03/RW 02, Kel. Sukamaju");
    setNoHp("081234567890");
    setPenghasilanOrtu("950000");
    setJumlahTanggungan("5");
    setStatusTempatTinggal("kontrak");
    setKondisiKeluarga("yatim");
    setPunyaSktm(true);
    setSktmFileName(`SKTM_00999${randomSuffix}.pdf`);
    setSktmFileSize(245760);
    setPunyaKip(true);
    setErrorMsg(null);
    setFieldErrors({});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});
    setCreatedBanner(null);

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nisn,
          nama,
          kelas,
          alamat,
          noHp,
          penghasilanOrtu: Number(penghasilanOrtu),
          jumlahTanggungan: Number(jumlahTanggungan),
          statusTempatTinggal,
          kondisiKeluarga,
          punyaSktm,
          sktmFileName,
          sktmFileSize,
          punyaKip,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menyimpan pengajuan.");
        if (data.issues) setFieldErrors(data.issues);
        return;
      }

      setCreatedBanner(
        `Pengajuan ${data.application.nama} (${data.application.nisn}) tersimpan dengan skor awal ${data.scoring.skorTotal}/100.`
      );
      setNisn("");
      setNama("");
      setAlamat("");
      setNoHp("");
      setSktmFileName(null);
      setSktmFileSize(null);
      onSuccess();
    } catch {
      setErrorMsg("Koneksi gagal saat mengirim pengajuan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Formulir Pengajuan Bantuan Pendidikan
            </h2>
            <p className="text-sm text-slate-500">
              Data tervalidasi otomatis dan langsung dinilai sebelum tahap survei rumah.
            </p>
          </div>
          <button
            type="button"
            onClick={fillDemoData}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Isi Contoh Demo
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMsg}
          </div>
        )}

        {createdBanner && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{createdBanner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              NISN (10 Digit) *
            </label>
            <input
              type="text"
              value={nisn}
              onChange={(e) => setNisn(e.target.value)}
              placeholder="0081234567"
              maxLength={10}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.nisn && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.nisn[0]}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Lengkap Siswa *
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama lengkap sesuai rapor"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.nama && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.nama[0]}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Kelas *
            </label>
            <select
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {KELAS_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nomor HP Orang Tua / Siswa *
            </label>
            <input
              type="text"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="081234567890"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.noHp && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.noHp[0]}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Alamat Lengkap Tempat Tinggal *
            </label>
            <input
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Jalan, No. Rumah, RT/RW, Kelurahan"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.alamat && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.alamat[0]}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Penghasilan Orang Tua / Bulan (Rp) *
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={penghasilanOrtu}
              onChange={(e) => setPenghasilanOrtu(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.penghasilanOrtu && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.penghasilanOrtu[0]}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Jumlah Tanggungan Keluarga (Orang) *
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={jumlahTanggungan}
              onChange={(e) => setJumlahTanggungan(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.jumlahTanggungan && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.jumlahTanggungan[0]}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Status Tempat Tinggal *
            </label>
            <select
              value={statusTempatTinggal}
              onChange={(e) =>
                setStatusTempatTinggal(e.target.value as StatusTempatTinggal)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {STATUS_TEMPAT_TINGGAL.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Kondisi Keluarga *
            </label>
            <select
              value={kondisiKeluarga}
              onChange={(e) =>
                setKondisiKeluarga(e.target.value as KondisiKeluarga)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {KONDISI_KELUARGA.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={punyaSktm}
                onChange={(e) => {
                  setPunyaSktm(e.target.checked);
                  if (!e.target.checked) {
                    setSktmFileName(null);
                    setSktmFileSize(null);
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Memiliki Surat Keterangan Tidak Mampu (SKTM)
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={punyaKip}
                onChange={(e) => setPunyaKip(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Memiliki KIP / PKH
            </label>
          </div>

          {punyaSktm && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Unggah SKTM (Simulasi PDF/JPG)</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSktmFileName(`SKTM_${nisn || "SISWA"}.pdf`);
                    setSktmFileSize(198400);
                  }}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Simulasikan Berkas
                </button>
              </div>

              {sktmFileName ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                  <FileText className="h-3.5 w-3.5" />
                  <span className="font-mono">{sktmFileName}</span>
                </div>
              ) : (
                <span className="text-xs text-amber-700">
                  Belum ada berkas terlampir (akan ditandai anomali)
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Menyimpan & Menghitung Skor..." : "Simpan Pengajuan"}
          </button>
        </div>
      </form>

      {/* Live Preview Panel */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs h-fit">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Simulasi Penilaian Awal
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">
              {preview.skorTotal}
              <span className="text-base font-normal text-slate-400">/100</span>
            </span>
            <RekomendasiBadge value={preview.rekomendasiSistem} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Penghasilan per kapita:{" "}
            <span className="font-mono font-medium text-slate-700">
              {formatRupiah(preview.penghasilanPerKapita)}
            </span>
          </p>
        </div>

        <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">Penghasilan per Kapita</span>
            <span className="font-mono font-semibold text-slate-900">
              {preview.breakdown.penghasilanPerKapita} /{" "}
              {SCORING_WEIGHTS.penghasilanPerKapita}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">SKTM &amp; KIP/PKH</span>
            <span className="font-mono font-semibold text-slate-900">
              {preview.breakdown.sktmDanKip} / {SCORING_WEIGHTS.sktmDanKip}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Jumlah Tanggungan</span>
            <span className="font-mono font-semibold text-slate-900">
              {preview.breakdown.tanggungan} / {SCORING_WEIGHTS.tanggungan}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Status Tempat Tinggal</span>
            <span className="font-mono font-semibold text-slate-900">
              {preview.breakdown.tempatTinggal} / {SCORING_WEIGHTS.tempatTinggal}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Kondisi Keluarga</span>
            <span className="font-mono font-semibold text-slate-900">
              {preview.breakdown.kondisiKeluarga} /{" "}
              {SCORING_WEIGHTS.kondisiKeluarga}
            </span>
          </div>
        </div>

        <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          {preview.alasanRingkas}
        </p>

        {preview.peringatan.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Catatan Validasi</span>
            </div>
            <ul className="list-disc pl-4 space-y-1">
              {preview.peringatan.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
