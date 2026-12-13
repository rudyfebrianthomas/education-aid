"use client";

import { CheckCircle2, Shuffle } from "lucide-react";
import { FAMILY_CONDITION, HOUSING_STATUS } from "@/constants/application";
import { FORM_INPUT_CLASS } from "@/constants/ui";
import { useApplicationForm } from "@/hooks/useApplicationForm";
import type { FamilyCondition, HousingStatus } from "@/types/application";
import type { ApplicationFormProps } from "@/types/components";
import { AlertBanner } from "../ui/AlertBanner";
import { FormField } from "../ui/FormField";
import { DocumentCheckSection } from "./DocumentCheckSection";
import { GradeCombobox } from "./GradeCombobox";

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
        <AlertBanner variant="error" className="text-sm">
          {form.errorMsg}
        </AlertBanner>
      )}

      {form.createdBanner && (
        <AlertBanner variant="success" className="flex items-center gap-2 text-sm">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{form.createdBanner}</span>
        </AlertBanner>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Student ID / NISN (10 Digits) *"
          error={form.fieldErrors.studentId?.[0]}
        >
          <input
            type="text"
            value={form.studentId}
            onChange={(e) => form.setStudentId(e.target.value)}
            placeholder="0081234567"
            maxLength={10}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField
          label="Student Full Name *"
          error={form.fieldErrors.fullName?.[0]}
        >
          <input
            type="text"
            value={form.fullName}
            onChange={(e) => form.setFullName(e.target.value)}
            placeholder="Full name as on report card"
            required
            className={FORM_INPUT_CLASS}
          />
        </FormField>

        <GradeCombobox
          value={form.grade}
          onChange={form.setGrade}
          error={form.fieldErrors.grade?.[0]}
        />

        <FormField
          label="Parent / Student Phone Number *"
          error={form.fieldErrors.phoneNumber?.[0]}
        >
          <input
            type="text"
            value={form.phoneNumber}
            onChange={(e) => form.setPhoneNumber(e.target.value)}
            placeholder="081234567890"
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField
          label="Residential Address *"
          error={form.fieldErrors.address?.[0]}
          className="sm:col-span-2"
        >
          <input
            type="text"
            value={form.address}
            onChange={(e) => form.setAddress(e.target.value)}
            placeholder="Street, House/Unit No., District"
            required
            className={FORM_INPUT_CLASS}
          />
        </FormField>

        <FormField
          label="Monthly Parent Income (IDR) *"
          error={form.fieldErrors.parentIncome?.[0]}
        >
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
        </FormField>

        <FormField
          label="Family Dependents (People) *"
          error={form.fieldErrors.dependentsCount?.[0]}
        >
          <input
            type="number"
            min={1}
            max={20}
            value={form.dependentsCount}
            onChange={(e) => form.setDependentsCount(e.target.value)}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
        </FormField>

        <FormField label="Housing Status *">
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
        </FormField>

        <FormField label="Family Condition *">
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
        </FormField>
      </div>

      <DocumentCheckSection
        hasHardshipLetter={form.hasHardshipLetter}
        onHasHardshipLetterChange={form.setHasHardshipLetter}
        hasSimulatedSktmFile={form.hasSimulatedSktmFile}
        onHasSimulatedSktmFileChange={form.setHasSimulatedSktmFile}
        hasAidCard={form.hasAidCard}
        onHasAidCardChange={form.setHasAidCard}
        simulatedFileName={form.simulatedFileName}
      />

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
