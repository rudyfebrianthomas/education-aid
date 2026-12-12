"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  Home,
  X,
} from "lucide-react";
import type { ApplicationRow, AuditLogRow } from "@/db/schema";
import { SCORING_WEIGHTS } from "@/lib/constants";
import {
  formatRupiah,
  formatTanggal,
  labelKondisiKeluarga,
  labelTempatTinggal,
} from "@/lib/format";
import type { ScoreBreakdown } from "@/lib/scoring";
import {
  KeputusanAkhirBadge,
  RekomendasiBadge,
  StatusAlurBadge,
} from "./StatusBadges";

interface ApplicationDrawerProps {
  applicationId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function ApplicationDrawer({
  applicationId,
  onClose,
  onUpdated,
}: ApplicationDrawerProps) {
  const [item, setItem] = useState<ApplicationRow | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Assessor review form state
  const [reviewAction, setReviewAction] = useState<
    "LANJUT_SURVEI" | "PERLU_VERIFIKASI" | "DITOLAK_AWAL"
  >("LANJUT_SURVEI");
  const [dokumenTerverifikasi, setDokumenTerverifikasi] = useState(false);
  const [reviewedBy, setReviewedBy] = useState("Siti Rahmawati, S.Pd");
  const [catatanAsesor, setCatatanAsesor] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  // Survey form state
  const [surveyor, setSurveyor] = useState("Tim Survei A (Agus)");
  const [skorSurvei, setSkorSurvei] = useState("4");
  const [kondisiSesuai, setKondisiSesuai] = useState(true);
  const [catatanSurvei, setCatatanSurvei] = useState("");
  const [keputusanAkhir, setKeputusanAkhir] = useState<
    "LAYAK_BANTUAN" | "DITOLAK"
  >("LAYAK_BANTUAN");
  const [savingSurvey, setSavingSurvey] = useState(false);

  function applyDetailData(data: { item: ApplicationRow; logs?: AuditLogRow[] }) {
    const app = data.item;
    setItem(app);
    setLogs(data.logs ?? []);

    setDokumenTerverifikasi(app.dokumenTerverifikasi);
    setCatatanAsesor(app.catatanAsesor ?? "");
    if (app.reviewedBy) setReviewedBy(app.reviewedBy);
    setReviewAction(
      app.statusAlur === "DITOLAK_AWAL"
        ? "DITOLAK_AWAL"
        : app.statusAlur === "LANJUT_SURVEI" || app.statusAlur === "SELESAI_SURVEI"
          ? "LANJUT_SURVEI"
          : app.rekomendasiSistem === "DIREKOMENDASIKAN_SURVEI"
            ? "LANJUT_SURVEI"
            : app.rekomendasiSistem === "TIDAK_MEMENUHI"
              ? "DITOLAK_AWAL"
              : "PERLU_VERIFIKASI"
    );

    if (app.surveyor) setSurveyor(app.surveyor);
    if (app.skorSurvei) setSkorSurvei(String(app.skorSurvei));
    if (app.kondisiSesuai !== null) setKondisiSesuai(app.kondisiSesuai);
    setCatatanSurvei(app.catatanSurvei ?? "");
    setKeputusanAkhir(
      app.keputusanAkhir === "DITOLAK" ? "DITOLAK" : "LAYAK_BANTUAN"
    );
  }

  async function loadDetail(id: number) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memuat detail.");
        return;
      }
      applyDetailData(data);
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (applicationId === null) return;
    let cancelled = false;
    fetch(`/api/applications/${applicationId}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setErrorMsg(data.error ?? "Gagal memuat detail.");
          return;
        }
        applyDetailData(data);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Gagal terhubung ke server.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  if (applicationId === null) return null;

  const breakdown: ScoreBreakdown | null = item
    ? (JSON.parse(item.skorBreakdownJson) as ScoreBreakdown)
    : null;
  const peringatan: string[] = item
    ? (JSON.parse(item.peringatanJson) as string[])
    : [];

  const isSystemMismatch =
    item !== null &&
    ((item.rekomendasiSistem === "DIREKOMENDASIKAN_SURVEI" &&
      reviewAction !== "LANJUT_SURVEI") ||
      (item.rekomendasiSistem === "TIDAK_MEMENUHI" &&
        reviewAction !== "DITOLAK_AWAL") ||
      (item.rekomendasiSistem === "PERLU_VERIFIKASI" &&
        reviewAction !== "PERLU_VERIFIKASI"));

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setSavingReview(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${item.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: reviewAction,
          dokumenTerverifikasi,
          catatanAsesor,
          reviewedBy,
          isOverride: isSystemMismatch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.issues?.catatanAsesor?.[0] ??
            data.error ??
            "Gagal menyimpan keputusan asesor."
        );
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setErrorMsg("Gagal mengirim review asesor.");
    } finally {
      setSavingReview(false);
    }
  }

  async function handleSaveSurvey(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setSavingSurvey(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/applications/${item.id}/survey`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyor,
          skorSurvei: Number(skorSurvei),
          kondisiSesuai,
          catatanSurvei,
          keputusanAkhir,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.issues?.catatanSurvei?.[0] ??
            data.error ??
            "Gagal menyimpan hasil survei."
        );
        return;
      }
      await loadDetail(item.id);
      onUpdated();
    } catch {
      setErrorMsg("Gagal mengirim hasil survei.");
    } finally {
      setSavingSurvey(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-slate-900">
                {item ? item.nama : "Memuat Detail..."}
              </h3>
              {item && (
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                  {item.nisn}
                </span>
              )}
            </div>
            {item && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <StatusAlurBadge value={item.statusAlur} />
                <RekomendasiBadge value={item.rekomendasiSistem} />
                <KeputusanAkhirBadge value={item.keputusanAkhir} />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup detail"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {loading && !item && (
            <p className="text-sm text-slate-500">Memuat data pengajuan...</p>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          {item && breakdown && (
            <>
              {/* Student Profile & Document Simulation */}
              <section className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-400">Kelas</span>
                  <p className="font-semibold text-slate-800">{item.kelas}</p>
                </div>
                <div>
                  <span className="text-slate-400">No. HP</span>
                  <p className="font-mono font-medium text-slate-800">
                    {item.noHp}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Tanggungan</span>
                  <p className="font-semibold text-slate-800">
                    {item.jumlahTanggungan} orang
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Penghasilan Ortu</span>
                  <p className="font-mono font-semibold text-slate-800">
                    {formatRupiah(item.penghasilanOrtu)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Per Kapita</span>
                  <p className="font-mono font-semibold text-slate-800">
                    {formatRupiah(item.penghasilanPerKapita)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Kondisi Keluarga</span>
                  <p className="font-semibold text-slate-800">
                    {labelKondisiKeluarga(item.kondisiKeluarga)}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-slate-400">Alamat &amp; Tempat Tinggal</span>
                  <p className="font-medium text-slate-800">
                    {item.alamat} ({labelTempatTinggal(item.statusTempatTinggal)})
                  </p>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 sm:col-span-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-500" />
                    <span>
                      SKTM:{" "}
                      <strong>
                        {item.punyaSktm
                          ? item.sktmFileName ?? "Belum diunggah"
                          : "Tidak memiliki"}
                      </strong>
                    </span>
                    {item.punyaKip && (
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-700">
                        KIP/PKH
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-medium ${
                      item.dokumenTerverifikasi
                        ? "text-emerald-700"
                        : "text-slate-500"
                    }`}
                  >
                    {item.dokumenTerverifikasi
                      ? "Berkas Terverifikasi Operator"
                      : "Belum Diverifikasi"}
                  </span>
                </div>
              </section>

              {/* Warnings */}
              {peringatan.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Peringatan Validasi Sistem</span>
                  </div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {peringatan.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Scoring Breakdown */}
              <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Rincian Penilaian Awal Otomatis
                  </h4>
                  <span className="font-mono text-lg font-bold text-slate-900">
                    {item.skorTotal}/100
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {[
                    {
                      label: "Penghasilan per Kapita",
                      val: breakdown.penghasilanPerKapita,
                      max: SCORING_WEIGHTS.penghasilanPerKapita,
                    },
                    {
                      label: "SKTM & KIP/PKH",
                      val: breakdown.sktmDanKip,
                      max: SCORING_WEIGHTS.sktmDanKip,
                    },
                    {
                      label: "Jumlah Tanggungan",
                      val: breakdown.tanggungan,
                      max: SCORING_WEIGHTS.tanggungan,
                    },
                    {
                      label: "Tempat Tinggal",
                      val: breakdown.tempatTinggal,
                      max: SCORING_WEIGHTS.tempatTinggal,
                    },
                    {
                      label: "Kondisi Keluarga",
                      val: breakdown.kondisiKeluarga,
                      max: SCORING_WEIGHTS.kondisiKeluarga,
                    },
                  ].map((crit) => (
                    <div
                      key={crit.label}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="text-slate-600">{crit.label}</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {crit.val}/{crit.max}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Assessor Review Form */}
              <form
                onSubmit={handleSaveReview}
                className="space-y-3 rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-blue-600" />
                  <h4 className="text-sm font-semibold text-slate-900">
                    Verifikasi Operator &amp; Keputusan Asesor (Tahap 3–4)
                  </h4>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={dokumenTerverifikasi}
                    onChange={(e) => setDokumenTerverifikasi(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Tandai berkas dokumen sudah diperiksa operator
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Keputusan Tahap Awal
                    </label>
                    <select
                      value={reviewAction}
                      onChange={(e) =>
                        setReviewAction(
                          e.target.value as
                            | "LANJUT_SURVEI"
                            | "PERLU_VERIFIKASI"
                            | "DITOLAK_AWAL"
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    >
                      <option value="LANJUT_SURVEI">
                        Rekomendasikan Lanjut Survei Rumah
                      </option>
                      <option value="PERLU_VERIFIKASI">
                        Tahan / Perlu Verifikasi Lanjutan
                      </option>
                      <option value="DITOLAK_AWAL">
                        Tolak di Tahap Awal
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Nama Asesor / Pemeriksa
                    </label>
                    <input
                      type="text"
                      value={reviewedBy}
                      onChange={(e) => setReviewedBy(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {isSystemMismatch && (
                  <p className="rounded bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                    Pilihan berbeda dari rekomendasi sistem (override). Wajib mengisi alasan pada catatan asesor.
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Catatan Asesor {isSystemMismatch ? "*" : "(Opsional)"}
                  </label>
                  <textarea
                    rows={2}
                    value={catatanAsesor}
                    onChange={(e) => setCatatanAsesor(e.target.value)}
                    placeholder="Contoh: Berkas SKTM lengkap, layak masuk daftar survei rumah."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingReview}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingReview ? "Menyimpan..." : "Simpan Keputusan Asesor"}
                  </button>
                </div>
              </form>

              {/* Home Survey & Final Decision Form */}
              <form
                onSubmit={handleSaveSurvey}
                className={`space-y-3 rounded-xl border p-4 ${
                  item.statusAlur === "LANJUT_SURVEI" ||
                  item.statusAlur === "SELESAI_SURVEI"
                    ? "border-blue-200 bg-blue-50/40"
                    : "border-slate-200 bg-slate-50 opacity-65"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="h-4 w-4 text-blue-600" />
                    <h4 className="text-sm font-semibold text-slate-900">
                      Hasil Survei Rumah &amp; Kelayakan Akhir (Tahap 5–6)
                    </h4>
                  </div>
                  {item.statusAlur !== "LANJUT_SURVEI" &&
                    item.statusAlur !== "SELESAI_SURVEI" && (
                      <span className="text-[11px] font-medium text-slate-500">
                        Setujui Lanjut Survei dulu untuk mengaktifkan
                      </span>
                    )}
                </div>

                <fieldset
                  disabled={
                    item.statusAlur !== "LANJUT_SURVEI" &&
                    item.statusAlur !== "SELESAI_SURVEI"
                  }
                  className="space-y-3"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Petugas Survei
                      </label>
                      <input
                        type="text"
                        value={surveyor}
                        onChange={(e) => setSurveyor(e.target.value)}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Skor Kondisi (1–5)
                      </label>
                      <select
                        value={skorSurvei}
                        onChange={(e) => setSkorSurvei(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="5">5 - Sangat Membutuhkan</option>
                        <option value="4">4 - Membutuhkan</option>
                        <option value="3">3 - Cukup Membutuhkan</option>
                        <option value="2">2 - Kurang Prioritas</option>
                        <option value="1">1 - Tidak Sesuai / Mampu</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Keputusan Akhir Sekolah
                      </label>
                      <select
                        value={keputusanAkhir}
                        onChange={(e) =>
                          setKeputusanAkhir(
                            e.target.value as "LAYAK_BANTUAN" | "DITOLAK"
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="LAYAK_BANTUAN">Layak Menerima Bantuan</option>
                        <option value="DITOLAK">Tidak Layak Bantuan</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={kondisiSesuai}
                      onChange={(e) => setKondisiSesuai(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Kondisi lapangan sesuai dengan data dan SKTM yang diajukan
                  </label>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Catatan Lapangan Survei *
                    </label>
                    <textarea
                      rows={2}
                      value={catatanSurvei}
                      onChange={(e) => setCatatanSurvei(e.target.value)}
                      placeholder="Ringkasan hasil kunjungan rumah dan verifikasi tetangga/RT."
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSurvey}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {savingSurvey
                        ? "Menyimpan..."
                        : "Tetapkan Kelayakan Akhir"}
                    </button>
                  </div>
                </fieldset>
              </form>

              {/* Audit Trail */}
              <section className="space-y-2.5 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <History className="h-3.5 w-3.5" />
                  <span>Riwayat Audit Keputusan</span>
                </div>
                {logs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Belum ada log aktivitas tambahan untuk pengajuan ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {log.actorRole} · {log.action}
                          </span>
                          <span>{formatTanggal(log.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-slate-700">{log.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
