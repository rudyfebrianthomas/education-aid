"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Home,
  Search,
  Users,
} from "lucide-react";
import type { ApplicationRow } from "@/db/schema";
import type { DashboardStats } from "@/lib/applications-service";
import type { UserRole } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { ApplicationDrawer } from "./ApplicationDrawer";
import { ApplicationForm } from "./ApplicationForm";
import { CsvImportPanel } from "./CsvImportPanel";
import {
  KeputusanAkhirBadge,
  RekomendasiBadge,
  ScoreBar,
  StatusAlurBadge,
} from "./StatusBadges";

interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface DashboardClientProps {
  initialItems: ApplicationRow[];
  initialPagination: PaginationMeta;
  initialStats: DashboardStats;
}

type ActiveTab = "daftar" | "survei" | "ajukan" | "impor";

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: "Akses penuh untuk demonstrasi seluruh alur pengajuan hingga keputusan akhir.",
  SISWA: "Simulasi peran siswa: isi formulir pengajuan dan lihat estimasi skor awal.",
  OPERATOR: "Simulasi peran operator: impor CSV, cek kelengkapan berkas SKTM, dan deteksi anomali.",
  ASESOR: "Simulasi peran asesor: review skor otomatis, catat override, dan kirim ke survei rumah.",
};

export function DashboardClient({
  initialItems,
  initialPagination,
  initialStats,
}: DashboardClientProps) {
  const [role, setRole] = useState<UserRole>("ADMIN");
  const [activeTab, setActiveTab] = useState<ActiveTab>("daftar");

  const [items, setItems] = useState<ApplicationRow[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [loading, setLoading] = useState(false);

  // Query state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusAlur, setStatusAlur] = useState("ALL");
  const [rekomendasi, setRekomendasi] = useState("ALL");
  const [keputusanAkhir, setKeputusanAkhir] = useState("ALL");
  const [anomaliOnly, setAnomaliOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "skorTotal" | "createdAt" | "penghasilanPerKapita" | "nama"
  >("skorTotal");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(
    (overridePage?: number) => {
      const effectiveStatusAlur =
        activeTab === "survei"
          ? statusAlur === "SELESAI_SURVEI"
            ? "SELESAI_SURVEI"
            : "LANJUT_SURVEI"
          : statusAlur;

      const params = new URLSearchParams({
        page: String(overridePage ?? page),
        pageSize: "20",
        sortBy,
        sortDir,
      });
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (effectiveStatusAlur !== "ALL")
        params.set("statusAlur", effectiveStatusAlur);
      if (rekomendasi !== "ALL") params.set("rekomendasi", rekomendasi);
      if (keputusanAkhir !== "ALL")
        params.set("keputusanAkhir", keputusanAkhir);
      if (anomaliOnly) params.set("anomaliOnly", "true");
      return params.toString();
    },
    [
      activeTab,
      page,
      sortBy,
      sortDir,
      debouncedQuery,
      statusAlur,
      rekomendasi,
      keputusanAkhir,
      anomaliOnly,
    ]
  );

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/applications?${buildQueryString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    let cancelled = false;
    fetch(`/api/applications?${buildQueryString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setItems(data.items ?? []);
        if (data.pagination) setPagination(data.pagination);
        if (data.stats) setStats(data.stats);
      });
    return () => {
      cancelled = true;
    };
  }, [buildQueryString]);

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    if (nextRole === "SISWA") {
      setActiveTab("ajukan");
    } else if (nextRole === "OPERATOR") {
      setActiveTab("daftar");
      setAnomaliOnly(false);
    } else if (nextRole === "ASESOR") {
      setActiveTab("daftar");
      setStatusAlur("PENILAIAN_AWAL");
      setPage(1);
    } else {
      setActiveTab("daftar");
      setStatusAlur("ALL");
      setPage(1);
    }
  }

  function buildExportUrl() {
    const params = new URLSearchParams();
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (activeTab === "survei") {
      params.set(
        "statusAlur",
        statusAlur === "SELESAI_SURVEI" ? "SELESAI_SURVEI" : "LANJUT_SURVEI"
      );
    } else if (statusAlur !== "ALL") {
      params.set("statusAlur", statusAlur);
    }
    if (rekomendasi !== "ALL") params.set("rekomendasi", rekomendasi);
    if (keputusanAkhir !== "ALL") params.set("keputusanAkhir", keputusanAkhir);
    if (anomaliOnly) params.set("anomaliOnly", "true");
    return `/api/applications/export?${params.toString()}`;
  }

  const showTable = activeTab === "daftar" || activeTab === "survei";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                SB
              </span>
              <div>
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  SIBANTU — Bantuan Biaya Pendidikan
                </h1>
                <p className="text-xs text-slate-500">
                  Otomasi pengajuan, validasi berkas, dan penilaian awal pra-survei
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <span className="text-xs font-medium text-slate-500">Peran:</span>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                aria-label="Simulasi peran pengguna"
              >
                <option value="ADMIN">Admin Sekolah (Semua)</option>
                <option value="SISWA">Siswa</option>
                <option value="OPERATOR">Operator Sekolah</option>
                <option value="ASESOR">Asesor Penilai</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("ajukan")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Ajukan Bantuan
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Role Context Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
          <span>
            <strong>Mode Simulasi {role}:</strong> {ROLE_DESCRIPTIONS[role]}
          </span>
          <span className="font-mono text-[11px] text-blue-700">
            Skala aktif: {stats.totalPengajuan.toLocaleString("id-ID")} siswa
          </span>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Pengajuan</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.totalPengajuan.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Rata-rata skor awal:{" "}
              <span className="font-mono font-semibold text-slate-700">
                {stats.rataRataSkor}/100
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Rekomendasi Survei</span>
              <ClipboardList className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {stats.direkomendasikanSurvei.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Perlu cek manual:{" "}
              <span className="font-mono font-semibold text-amber-700">
                {stats.perluVerifikasi.toLocaleString("id-ID")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Proses Survei Rumah</span>
              <Home className="h-4 w-4 text-blue-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-blue-700">
              {stats.lanjutSurvei.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Selesai disurvei:{" "}
              <span className="font-mono font-semibold text-slate-700">
                {stats.selesaiSurvei.toLocaleString("id-ID")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Layak Bantuan (Final)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.layakBantuan.toLocaleString("id-ID")}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab("daftar");
                setAnomaliOnly((prev) => !prev);
                setPage(1);
              }}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline"
            >
              <AlertTriangle className="h-3 w-3" />
              {stats.anomaliDokumen} anomali dokumen SKTM
            </button>
          </div>
        </section>

        {/* Tabs */}
        <nav className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          {[
            {
              id: "daftar" as const,
              label: "Penilaian Awal & Seleksi",
              icon: ClipboardList,
            },
            {
              id: "survei" as const,
              label: `Antrean Survei Rumah (${stats.lanjutSurvei})`,
              icon: Home,
            },
            {
              id: "ajukan" as const,
              label: "Form Pengajuan Siswa",
              icon: FilePlus2,
            },
            {
              id: "impor" as const,
              label: "Impor CSV (Batch)",
              icon: FileSpreadsheet,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab Contents */}
        {activeTab === "ajukan" && (
          <ApplicationForm
            onSuccess={() => {
              fetchApplications();
            }}
          />
        )}

        {activeTab === "impor" && (
          <CsvImportPanel
            onSuccess={() => {
              fetchApplications();
            }}
          />
        )}

        {showTable && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari NISN, nama siswa, atau kelas..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTab === "daftar" ? (
                  <select
                    value={statusAlur}
                    onChange={(e) => {
                      setStatusAlur(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    aria-label="Filter status alur"
                  >
                    <option value="ALL">Semua Tahap</option>
                    <option value="PENILAIAN_AWAL">Penilaian Awal</option>
                    <option value="LANJUT_SURVEI">Lanjut Survei</option>
                    <option value="SELESAI_SURVEI">Selesai Survei</option>
                    <option value="DITOLAK_AWAL">Ditolak Awal</option>
                  </select>
                ) : (
                  <select
                    value={
                      statusAlur === "SELESAI_SURVEI"
                        ? "SELESAI_SURVEI"
                        : "LANJUT_SURVEI"
                    }
                    onChange={(e) => {
                      setStatusAlur(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    aria-label="Filter status survei"
                  >
                    <option value="LANJUT_SURVEI">Menunggu Survei Rumah</option>
                    <option value="SELESAI_SURVEI">Sudah Selesai Survei</option>
                  </select>
                )}

                <select
                  value={rekomendasi}
                  onChange={(e) => {
                    setRekomendasi(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  aria-label="Filter rekomendasi sistem"
                >
                  <option value="ALL">Semua Rekomendasi</option>
                  <option value="DIREKOMENDASIKAN_SURVEI">
                    Direkomendasikan Survei
                  </option>
                  <option value="PERLU_VERIFIKASI">Perlu Verifikasi</option>
                  <option value="TIDAK_MEMENUHI">Tidak Memenuhi</option>
                </select>

                <select
                  value={keputusanAkhir}
                  onChange={(e) => {
                    setKeputusanAkhir(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  aria-label="Filter keputusan akhir"
                >
                  <option value="ALL">Semua Keputusan Akhir</option>
                  <option value="MENUNGGU">Menunggu</option>
                  <option value="LAYAK_BANTUAN">Layak Bantuan</option>
                  <option value="DITOLAK">Tidak Layak</option>
                </select>

                <select
                  value={`${sortBy}:${sortDir}`}
                  onChange={(e) => {
                    const [col, dir] = e.target.value.split(":");
                    setSortBy(
                      col as
                        | "skorTotal"
                        | "createdAt"
                        | "penghasilanPerKapita"
                        | "nama"
                    );
                    setSortDir(dir as "asc" | "desc");
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  aria-label="Urutkan data"
                >
                  <option value="skorTotal:desc">Skor Tertinggi</option>
                  <option value="skorTotal:asc">Skor Terendah</option>
                  <option value="penghasilanPerKapita:asc">
                    Per Kapita Terendah
                  </option>
                  <option value="createdAt:desc">Pengajuan Terbaru</option>
                  <option value="nama:asc">Nama A-Z</option>
                </select>

                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={anomaliOnly}
                    onChange={(e) => {
                      setAnomaliOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600"
                  />
                  Anomali SKTM
                </label>

                <a
                  href={buildExportUrl()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Ekspor CSV
                </a>
              </div>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Ekonomi / Kapita</th>
                    <th className="px-4 py-3">Berkas</th>
                    <th className="px-4 py-3">Skor Awal</th>
                    <th className="px-4 py-3">Rekomendasi Sistem</th>
                    <th className="px-4 py-3">Status Alur</th>
                    <th className="px-4 py-3">Keputusan Akhir</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-sm text-slate-400"
                      >
                        {loading
                          ? "Memuat data siswa..."
                          : "Tidak ada pengajuan siswa yang cocok dengan filter."}
                      </td>
                    </tr>
                  ) : (
                    items.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-slate-50/90"
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {row.nama}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-mono">{row.nisn}</span>
                            <span>·</span>
                            <span>{row.kelas}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-mono font-medium text-slate-800">
                            {formatRupiah(row.penghasilanPerKapita)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {row.jumlahTanggungan} tanggungan
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.punyaSktm ? (
                              row.anomaliDokumen ? (
                                <span
                                  className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700"
                                  title="Mengaku punya SKTM tapi berkas belum diunggah"
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  SKTM Kosong
                                </span>
                              ) : (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                                  SKTM Ada
                                </span>
                              )
                            ) : (
                              <span className="text-slate-400">Non-SKTM</span>
                            )}
                            {row.punyaKip && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
                                KIP
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <ScoreBar score={row.skorTotal} />
                        </td>

                        <td className="px-4 py-3">
                          <RekomendasiBadge value={row.rekomendasiSistem} />
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusAlurBadge value={row.statusAlur} />
                            {row.isOverride && (
                              <span className="text-[10px] font-medium text-amber-700">
                                Override Asesor
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <KeputusanAkhirBadge value={row.keputusanAkhir} />
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedId(row.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Detail / Proses
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Menampilkan halaman <strong>{pagination.page}</strong> dari{" "}
                <strong>{pagination.totalPages}</strong> (total{" "}
                <strong>{pagination.total.toLocaleString("id-ID")}</strong> siswa)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {selectedId !== null && (
        <ApplicationDrawer
          key={selectedId}
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={fetchApplications}
        />
      )}
    </div>
  );
}
