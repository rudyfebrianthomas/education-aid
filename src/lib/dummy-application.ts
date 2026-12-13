import { GRADE_OPTIONS } from "@/constants/application";
import {
  DISTRICTS,
  FIRST_NAMES,
  LAST_NAMES,
  STREETS,
} from "@/constants/dummy-data";
import type {
  DummyApplicantDraft,
  FamilyCondition,
  HousingStatus,
} from "@/types/application";

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

export function generateDummyApplicantDraft(
  rand: () => number = Math.random,
  fixedStudentId?: string,
  fixedGrade?: string
): DummyApplicantDraft {
  const first = pick(FIRST_NAMES, rand);
  const last = pick(LAST_NAMES, rand);
  const middle = rand() > 0.65 ? ` ${pick(FIRST_NAMES, rand)}` : "";
  const fullName = `${first}${middle} ${last}`;
  const studentId =
    fixedStudentId ??
    `009${String(Math.floor(1_000_000 + rand() * 8_999_999))}`;
  const grade = fixedGrade ?? pick(GRADE_OPTIONS, rand);
  const street = pick(STREETS, rand);
  const district = pick(DISTRICTS, rand);
  const address = `${street} No. ${Math.floor(rand() * 140) + 1}, RT 0${Math.floor(rand() * 8) + 1}/RW 0${Math.floor(rand() * 6) + 1}, ${district}`;
  const phoneNumber = `08${String(1_200_000_000 + Math.floor(rand() * 8_799_999_999)).slice(0, 10)}`;

  // Realistic socioeconomic distribution: ~35% low income, ~40% middle-low, ~25% higher
  const tier = rand();
  let parentIncome: number;
  if (tier < 0.03) {
    parentIncome = 0;
  } else if (tier < 0.38) {
    parentIncome = (Math.floor(rand() * 12) + 4) * 100_000;
  } else if (tier < 0.78) {
    parentIncome = (Math.floor(rand() * 18) + 16) * 100_000;
  } else {
    parentIncome = (Math.floor(rand() * 35) + 35) * 100_000;
  }

  const dependentsCount = Math.floor(rand() * 6) + 1;

  const houseRoll = rand();
  let housingStatus: HousingStatus;
  if (parentIncome <= 1_500_000) {
    housingStatus =
      houseRoll < 0.25
        ? "uninhabitable"
        : houseRoll < 0.55
          ? "staying_with_family"
          : houseRoll < 0.85
            ? "rented"
            : "owned";
  } else {
    housingStatus =
      houseRoll < 0.05
        ? "uninhabitable"
        : houseRoll < 0.15
          ? "staying_with_family"
          : houseRoll < 0.45
            ? "rented"
            : "owned";
  }

  const famRoll = rand();
  let familyCondition: FamilyCondition = "complete";
  if (famRoll < 0.04) familyCondition = "orphan_both";
  else if (famRoll < 0.14) familyCondition = "orphan_father";
  else if (famRoll < 0.2) familyCondition = "orphan_mother";

  const hasHardshipLetter =
    parentIncome <= 2_200_000 ? rand() < 0.78 : rand() < 0.18;
  // Intentionally leave ~10% of SKTM claims without attachment to surface anomalies
  const missingHardshipFile = hasHardshipLetter && rand() < 0.1;
  const hardshipFileName =
    hasHardshipLetter && !missingHardshipFile ? `SKTM_${studentId}.pdf` : null;
  const hardshipFileSize = hardshipFileName
    ? Math.floor(rand() * 450_000) + 120_000
    : null;
  const hasAidCard =
    parentIncome <= 1_800_000 ? rand() < 0.55 : rand() < 0.08;

  return {
    studentId,
    fullName,
    grade,
    address,
    phoneNumber,
    parentIncome,
    dependentsCount,
    housingStatus,
    familyCondition,
    hasHardshipLetter,
    hardshipFileName,
    hardshipFileSize,
    hasAidCard,
  };
}
