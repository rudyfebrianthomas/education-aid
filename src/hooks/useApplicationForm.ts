"use client";

import { useState, type FormEvent } from "react";
import { generateDummyApplicantDraft } from "@/lib/dummy-application";
import type { FamilyCondition, HousingStatus } from "@/types/application";

export function useApplicationForm(onSuccess: () => void) {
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

  async function handleSubmit(e: FormEvent) {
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

  return {
    studentId,
    setStudentId,
    fullName,
    setFullName,
    grade,
    setGrade,
    address,
    setAddress,
    phoneNumber,
    setPhoneNumber,
    parentIncome,
    setParentIncome,
    dependentsCount,
    setDependentsCount,
    housingStatus,
    setHousingStatus,
    familyCondition,
    setFamilyCondition,
    hasHardshipLetter,
    setHasHardshipLetter,
    hasSimulatedSktmFile,
    setHasSimulatedSktmFile,
    hasAidCard,
    setHasAidCard,
    simulatedFileName,
    submitting,
    errorMsg,
    fieldErrors,
    createdBanner,
    fillRandomData,
    handleSubmit,
  };
}
