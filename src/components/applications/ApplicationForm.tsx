"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Shuffle } from "lucide-react";
import {
  FAMILY_CONDITION,
  HOUSING_STATUS,
  type FamilyCondition,
  type HousingStatus,
} from "@/lib/constants";
import { generateDummyApplicantDraft } from "@/lib/dummy-application";
import { FORM_INPUT_CLASS } from "../ui/styles";
import { GradeCombobox } from "./GradeCombobox";

interface ApplicationFormProps {
  onSuccess: () => void;
}

export function ApplicationForm({ onSuccess }: ApplicationFormProps) {
  const [studentId, setStudentId] = useState("");
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [parentIncome, setParentIncome] = useState("1200000");
  const [dependentsCount, setDependentsCount] = useState("4");
  const [housingStatus, setHousingStatus] = useState<HousingStatus>("rented");
  const [familyCondition, setFamilyCondition] =
    useState<FamilyCondition>("complete");
  const [hasHardshipLetter, setHasHardshipLetter] = useState(true);
  const [hasSimulatedSktmFile, setHasSimulatedSktmFile] = useState(true);
  const [hasAidCard, setHasAidCard] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  const simulatedFileName =
    hasHardshipLetter && hasSimulatedSktmFile
      ? `SKTM_${studentId.trim() || "SIMULATED"}.pdf`
      : null;

  function fillRandomData() {
    const draft = generateDummyApplicantDraft();
    setStudentId(draft.studentId);
    setFullName(draft.fullName);
    setGrade(draft.grade);
    setAddress(draft.address);
    setPhoneNumber(draft.phoneNumber);
    setParentIncome(String(draft.parentIncome));
    setDependentsCount(String(draft.dependentsCount));
    setHousingStatus(draft.housingStatus);
    setFamilyCondition(draft.familyCondition);
    setHasHardshipLetter(draft.hasHardshipLetter);
    setHasSimulatedSktmFile(Boolean(draft.hardshipFileName));
    setHasAidCard(draft.hasAidCard);
    setErrorMsg(null);
    setFieldErrors({});
    setCreatedBanner(null);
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
          studentId,
          fullName,
          grade,
          address,
          phoneNumber,
          parentIncome: Number(parentIncome),
          dependentsCount: Number(dependentsCount),
          housingStatus,
          familyCondition,
          hasHardshipLetter,
          hardshipFileName: simulatedFileName,
          hardshipFileSize: simulatedFileName ? 198400 : null,
          hasAidCard,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save application.");
        if (data.issues) setFieldErrors(data.issues);
        return;
      }

      setCreatedBanner(
        `Application for ${data.application.fullName} (${data.application.studentId}) saved with initial score ${data.scoring.totalScore}/100.`
      );
      setStudentId("");
      setFullName("");
      setGrade("");
      setAddress("");
      setPhoneNumber("");
      setHasSimulatedSktmFile(true);
      onSuccess();
    } catch {
      setErrorMsg("Connection failed while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Financial Aid Application Form
          </h2>
          <p className="text-sm text-slate-500">
            Automatically validated and scored before the home survey stage.
          </p>
        </div>
        <button
          type="button"
          onClick={fillRandomData}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
        >
          <Shuffle className="size-3.5" />
          Fill Random Data
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {createdBanner && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{createdBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Student ID / NISN (10 Digits) *
          </label>
          <input
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="0081234567"
            maxLength={10}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          {fieldErrors.studentId && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.studentId[0]}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Student Full Name *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name as on report card"
            required
            className={FORM_INPUT_CLASS}
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.fullName[0]}
            </p>
          )}
        </div>

        <GradeCombobox
          value={grade}
          onChange={setGrade}
          error={fieldErrors.grade?.[0]}
        />

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Parent / Student Phone Number *
          </label>
          <input
            type="text"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="081234567890"
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          {fieldErrors.phoneNumber && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.phoneNumber[0]}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Residential Address *
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, House/Unit No., District"
            required
            className={FORM_INPUT_CLASS}
          />
          {fieldErrors.address && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.address[0]}
            </p>
          )}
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
                parentIncome === ""
                  ? ""
                  : Number(parentIncome).toLocaleString("en-US")
              }
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                setParentIncome(digits === "" ? "" : String(Number(digits)));
              }}
              placeholder="0"
              required
              className={`${FORM_INPUT_CLASS} pl-11 font-mono`}
            />
          </div>
          {fieldErrors.parentIncome && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.parentIncome[0]}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Family Dependents (People) *
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={dependentsCount}
            onChange={(e) => setDependentsCount(e.target.value)}
            required
            className={`${FORM_INPUT_CLASS} font-mono`}
          />
          {fieldErrors.dependentsCount && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldErrors.dependentsCount[0]}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Housing Status *
          </label>
          <select
            value={housingStatus}
            onChange={(e) => setHousingStatus(e.target.value as HousingStatus)}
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
            value={familyCondition}
            onChange={(e) =>
              setFamilyCondition(e.target.value as FamilyCondition)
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
              checked={hasHardshipLetter}
              onChange={(e) => {
                setHasHardshipLetter(e.target.checked);
                setHasSimulatedSktmFile(e.target.checked);
              }}
              className="size-4 rounded-sm border-slate-300 text-blue-600"
            />
            Has Financial Hardship Certificate (SKTM)
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={hasAidCard}
              onChange={(e) => setHasAidCard(e.target.checked)}
              className="size-4 rounded-sm border-slate-300 text-blue-600"
            />
            Has Government Aid Card (KIP / PKH)
          </label>
        </div>

        {hasHardshipLetter && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={hasSimulatedSktmFile}
                onChange={(e) => setHasSimulatedSktmFile(e.target.checked)}
                className="size-4 rounded-sm border-slate-300 text-blue-600"
              />
              SKTM Document Attached (Simulated)
            </label>

            {simulatedFileName ? (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                <FileText className="size-3.5" />
                <span className="font-mono">{simulatedFileName}</span>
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
          disabled={submitting}
          className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Saving & Calculating Score..." : "Submit Application"}
        </button>
      </div>
    </form>
  );
}
