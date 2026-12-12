import {
  KEPUTUSAN_AKHIR_LABELS,
  KONDISI_KELUARGA,
  REKOMENDASI_LABELS,
  STATUS_ALUR_LABELS,
  STATUS_TEMPAT_TINGGAL,
  type KeputusanAkhir,
  type RekomendasiSistem,
  type StatusAlur,
} from "./constants";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return idrFormatter.format(amount);
}

export function formatTanggal(isoString: string | null | undefined): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function labelTempatTinggal(value: string): string {
  return (
    STATUS_TEMPAT_TINGGAL.find((item) => item.value === value)?.label ?? value
  );
}

export function labelKondisiKeluarga(value: string): string {
  return KONDISI_KELUARGA.find((item) => item.value === value)?.label ?? value;
}

export function labelRekomendasi(value: string): string {
  return REKOMENDASI_LABELS[value as RekomendasiSistem] ?? value;
}

export function labelStatusAlur(value: string): string {
  return STATUS_ALUR_LABELS[value as StatusAlur] ?? value;
}

export function labelKeputusanAkhir(value: string): string {
  return KEPUTUSAN_AKHIR_LABELS[value as KeputusanAkhir] ?? value;
}
