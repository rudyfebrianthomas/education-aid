"use client";

import type { FormFieldProps } from "@/types/components";
import { FieldError } from "./FieldError";

export function FormField({
  label,
  error,
  className,
  labelTone = "default",
  children,
}: FormFieldProps) {
  const labelColor =
    labelTone === "muted" ? "text-slate-600" : "text-slate-700";

  return (
    <div className={className}>
      <label className={`mb-1 block text-xs font-medium ${labelColor}`}>
        {label}
      </label>
      {children}
      <FieldError message={error} />
    </div>
  );
}
