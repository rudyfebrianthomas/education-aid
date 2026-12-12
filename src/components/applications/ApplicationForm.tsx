"use client";

import { CheckCircle2, FileText, Shuffle } from "lucide-react";
import { useApplicationForm } from "@/hooks/useApplicationForm";
import {
  FAMILY_CONDITION,
  HOUSING_STATUS,
  type FamilyCondition,
  type HousingStatus,
} from "@/lib/constants";
import { FORM_INPUT_CLASS } from "../ui/styles";
import { GradeCombobox } from "./GradeCombobox";

interface ApplicationFormProps {
  onSuccess: () => void;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-rose-600">{message}</p>;
}

export function ApplicationForm({ onSuccess }: ApplicationFormProps) {
  const form = useApplicationForm(onSuccess);

  return (
    <form
      onSubmit={form.handleSubmit}
      className="mx-auto max-w-3xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Financial Aid Application Form
          </h2>
          <p className="text-sm text-slate-500">
            Automatically validated and scored before the home survey.
          </p>
        </div>
        <button
          type="button"
          onClick={form.fillRandomData}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
        >
          <Shuffle className="size-3.5" />
          Fill Random Data
        </button>
      </div>

      {form.errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {form.errorMsg}
        </div>
      )}

      {form.createdBanner && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{form.createdBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Student ID / NISN (10 Digits) *
          </label>
          <input
            type="text"
            value={form.studentId}
            onChange={(e) => form.setStudentId(e.target.value)}
            placeholder="0081234567"
            maxLength={10}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          <FieldError message={form.fieldErrors.studentId?.[0]} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Student Full Name *
          </label>
          <input
            type="text"
            value={form.fullName}
            onChange={(e) => form.setFullName(e.target.value)}
            placeholder="Full name as on report card"
            required
            className={FORM_INPUT_CLASS}
          />
          <FieldError message={form.fieldErrors.fullName?.[0]} />
        </div>

        <GradeCombobox
          value={form.grade}
          onChange={form.setGrade}
          error={form.fieldErrors.grade?.[0]}
        />

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Parent / Student Phone Number *
          </label>
          <input
            type="text"
            value={form.phoneNumber}
            onChange={(e) => form.setPhoneNumber(e.target.value)}
            placeholder="081234567890"
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          <FieldError message={form.fieldErrors.phoneNumber?.[0]} />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Residential Address *
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => form.setAddress(e.target.value)}
            placeholder="Street, House/Unit No., District"
            required
            className={FORM_INPUT_CLASS}
          />
          <FieldError message={form.fieldErrors.address?.[0]} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Monthly Parent Income (IDR) *
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-medium text-slate-400">
              IDR
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={
                form.parentIncome === ""
                  ? ""
                  : Number(form.parentIncome).toLocaleString("en-US")
              }
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                form.setParentIncome(
                  digits === "" ? "" : String(Number(digits))
                );
              }}
              placeholder="0"
              required
              className={`${FORM_INPUT_CLASS} pl-11 font-mono`}
            />
          </div>
          <FieldError message={form.fieldErrors.parentIncome?.[0]} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Family Dependents (People) *
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={form.dependentsCount}
            onChange={(e) => form.setDependentsCount(e.target.value)}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          <FieldError message={form.fieldErrors.dependentsCount?.[0]} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Housing Status *
          </label>
          <select
            value={form.housingStatus}
            onChange={(e) =>
              form.setHousingStatus(e.target.value as HousingStatus)
            }
            className={FORM_INPUT_CLASS}
          >
            {HOUSING_STATUS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Family Condition *
          </label>
          <select
            value={form.familyCondition}
            onChange={(e) =>
              form.setFamilyCondition(e.target.value as FamilyCondition)
            }
            className={FORM_INPUT_CLASS}
          >
            {FAMILY_CONDITION.map((item) => (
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
              checked={form.hasHardshipLetter}
              onChange={(e) => {
                form.setHasHardshipLetter(e.target.checked);
                form.setHasSimulatedSktmFile(e.target.checked);
              }}
              className="size-4 rounded-sm border-slate-300 text-blue-600"
            />
            Has Financial Hardship Certificate (SKTM)
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={form.hasAidCard}
              onChange={(e) => form.setHasAidCard(e.target.checked)}
              className="size-4 rounded-sm border-slate-300 text-blue-600"
            />
            Has Government Aid Card (KIP / PKH)
          </label>
        </div>

        {form.hasHardshipLetter && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.hasSimulatedSktmFile}
                onChange={(e) => form.setHasSimulatedSktmFile(e.target.checked)}
                className="size-4 rounded-sm border-slate-300 text-blue-600"
              />
              SKTM Document Attached (Simulated)
            </label>

            {form.simulatedFileName ? (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                <FileText className="size-3.5" />
                <span className="font-mono">{form.simulatedFileName}</span>
              </div>
            ) : (
              <span className="text-xs text-amber-700">
                No document attached (will be flagged as anomaly)
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={form.submitting}
          className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {form.submitting
            ? "Saving & Calculating Score..."
            : "Submit Application"}
        </button>
      </div>
    </form>
  );
}
