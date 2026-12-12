"use client";

import { useState } from "react";
import { GRADE_OPTIONS } from "@/lib/constants";
import { FORM_INPUT_CLASS } from "../ui/styles";

interface GradeComboboxProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function GradeCombobox({ value, onChange, error }: GradeComboboxProps) {
  const [open, setOpen] = useState(false);

  const filtered = GRADE_OPTIONS.filter((opt) =>
    opt.toLowerCase().includes(value.trim().toLowerCase())
  );

  return (
    <div className="relative">
      <label className="mb-1 block text-xs font-medium text-slate-700">
        Grade / Class *
      </label>
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Type or select class (e.g. 10-1, 11-IPA-1)"
        maxLength={20}
        required
        autoComplete="off"
        role="combobox"
        aria-controls="grade-options-listbox"
        aria-expanded={open && filtered.length > 0}
        aria-autocomplete="list"
        className={FORM_INPUT_CLASS}
      />
      {open && filtered.length > 0 && (
        <ul
          id="grade-options-listbox"
          role="listbox"
          className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {filtered.map((opt) => (
            <li key={opt} role="option" aria-selected={value === opt}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(opt);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-sm hover:bg-blue-50 hover:text-blue-700 ${
                  value === opt
                    ? "bg-blue-50/70 font-medium text-blue-700"
                    : "text-slate-700"
                }`}
              >
                {opt}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
