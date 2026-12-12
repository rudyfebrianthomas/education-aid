"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Upload } from "lucide-react";
import {
  FAMILY_CONDITION,
  GRADE_OPTIONS,
  HOUSING_STATUS,
  SCORING_CRITERIA_META,
  type FamilyCondition,
  type HousingStatus,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { calculateInitialScore } from "@/lib/scoring";
import { RecommendationBadge } from "./StatusBadges";

interface ApplicationFormProps {
  onSuccess: () => void;
}

export function ApplicationForm({ onSuccess }: ApplicationFormProps) {
  const [studentId, setStudentId] = useState("");
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState<string>(GRADE_OPTIONS[0]);
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [parentIncome, setParentIncome] = useState("1200000");
  const [dependentsCount, setDependentsCount] = useState("4");
  const [housingStatus, setHousingStatus] = useState<HousingStatus>("rented");
  const [familyCondition, setFamilyCondition] =
    useState<FamilyCondition>("complete");
  const [hasHardshipLetter, setHasHardshipLetter] = useState(true);
  const [hardshipFileName, setHardshipFileName] = useState<string | null>(null);
  const [hardshipFileSize, setHardshipFileSize] = useState<number | null>(null);
  const [hasAidCard, setHasAidCard] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  const preview = useMemo(() => {
    const income = Number(parentIncome) || 0;
    const dependents = Math.max(1, Number(dependentsCount) || 1);
    return calculateInitialScore({
      parentIncome: income,
      dependentsCount: dependents,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hasAidCard,
    });
  }, [
    parentIncome,
    dependentsCount,
    housingStatus,
    familyCondition,
    hasHardshipLetter,
    hardshipFileName,
    hasAidCard,
  ]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setHardshipFileName(file.name);
    setHardshipFileSize(file.size);
  }

  function fillDemoData() {
    const randomSuffix = String(Math.floor(10000 + Math.random() * 89999));
    setStudentId(`00999${randomSuffix}`);
    setFullName("Lucas Bennett");
    setGrade("11-SOC-2");
    setAddress("18 Maple Avenue, Unit 3, Northside");
    setPhoneNumber("081234567890");
    setParentIncome("950000");
    setDependentsCount("5");
    setHousingStatus("rented");
    setFamilyCondition("orphan_father");
    setHasHardshipLetter(true);
    setHardshipFileName(`SKTM_00999${randomSuffix}.pdf`);
    setHardshipFileSize(245760);
    setHasAidCard(true);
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
          hardshipFileName,
          hardshipFileSize,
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
      setAddress("");
      setPhoneNumber("");
      setHardshipFileName(null);
      setHardshipFileSize(null);
      onSuccess();
    } catch {
      setErrorMsg("Connection failed while submitting application.");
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
              Financial Aid Application Form
            </h2>
            <p className="text-sm text-slate-500">
              Automatically validated and scored before the home survey stage.
            </p>
          </div>
          <button
            type="button"
            onClick={fillDemoData}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Fill Demo Data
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
              Student ID / NISN (10 Digits) *
            </label>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="0081234567"
              maxLength={10}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.fullName[0]}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Grade / Class *
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {GRADE_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
            <input
              type="number"
              min={0}
              step={50000}
              value={parentIncome}
              onChange={(e) => setParentIncome(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
            />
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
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
              onChange={(e) =>
                setHousingStatus(e.target.value as HousingStatus)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
                  if (!e.target.checked) {
                    setHardshipFileName(null);
                    setHardshipFileSize(null);
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Has Financial Hardship Certificate (SKTM)
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={hasAidCard}
                onChange={(e) => setHasAidCard(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Has Government Aid Card (KIP / PKH)
            </label>
          </div>

          {hasHardshipLetter && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload SKTM (Simulated PDF/JPG)</span>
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
                    setHardshipFileName(`SKTM_${studentId || "STUDENT"}.pdf`);
                    setHardshipFileSize(198400);
                  }}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Simulate File
                </button>
              </div>

              {hardshipFileName ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                  <FileText className="h-3.5 w-3.5" />
                  <span className="font-mono">{hardshipFileName}</span>
                </div>
              ) : (
                <span className="text-xs text-amber-700">
                  No file attached yet (will be flagged as anomaly)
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
            {submitting
              ? "Saving & Calculating Score..."
              : "Submit Application"}
          </button>
        </div>
      </form>

      {/* Live Preview Panel */}
      <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Live Initial Score Preview
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">
              {preview.totalScore}
              <span className="text-base font-normal text-slate-400">/100</span>
            </span>
            <RecommendationBadge value={preview.systemRecommendation} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Income per capita:{" "}
            <span className="font-mono font-medium text-slate-700">
              {formatCurrency(preview.incomePerCapita)}
            </span>
          </p>
        </div>

        <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
          {SCORING_CRITERIA_META.map((crit) => (
            <div key={crit.key} className="flex justify-between">
              <span className="text-slate-600">{crit.label}</span>
              <span className="font-mono font-semibold text-slate-900">
                {preview.breakdown[crit.key]} / {crit.max}
              </span>
            </div>
          ))}
        </div>

        <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          {preview.summaryReason}
        </p>

        {preview.warnings.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Validation Warnings</span>
            </div>
            <ul className="list-disc space-y-1 pl-4">
              {preview.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
