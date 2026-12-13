"use client";

import type { AlertBannerProps } from "@/types/components";

const VARIANT_CLASSES: Record<AlertBannerProps["variant"], string> = {
  error: "border-rose-200 bg-rose-50 text-rose-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50/80 text-amber-900",
};

export function AlertBanner({
  variant,
  children,
  className = "",
}: AlertBannerProps) {
  return (
    <div
      className={`rounded-lg border px-4 py-3 ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
