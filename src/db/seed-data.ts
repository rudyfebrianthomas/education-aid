import {
  FamilyCondition,
  GRADE_OPTIONS,
  HousingStatus,
  WorkflowStatus,
} from "@/lib/constants";
import { calculateInitialScore } from "@/lib/scoring";
import type { NewApplicationRow } from "./schema";

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  "Aditya", "Ahmad", "Aisyah", "Andi", "Anisa", "Arief", "Bagus", "Bayu",
  "Budi", "Citra", "Dedi", "Dewi", "Dian", "Dimas", "Eka", "Fajar",
  "Farhan", "Fitri", "Galih", "Gita", "Hadi", "Hana", "Hendra", "Ilham",
  "Indah", "Intan", "Maya", "Muhammad", "Nadia", "Naufal", "Nurul", "Putri",
  "Rafi", "Rahmat", "Rina", "Rizky", "Sari", "Siti", "Wahyu", "Yusuf",
];

const LAST_NAMES = [
  "Pratama", "Saputra", "Wijaya", "Santoso", "Hidayat", "Kusuma", "Nugroho",
  "Permana", "Ramadhan", "Setiawan", "Siregar", "Susanto", "Utomo", "Wibowo",
  "Yulianto", "Hakim", "Fauzi", "Maulana", "Firmansyah", "Kurniawan",
  "Rahmawati", "Lestari", "Puspita", "Anggraini", "Ningsih",
];

const STREETS = [
  "Jl. Merdeka", "Jl. Sudirman", "Jl. Ahmad Yani", "Jl. Diponegoro",
  "Jl. Kartini", "Jl. Pemuda", "Jl. Melati", "Jl. Mawar",
  "Jl. Kenanga", "Jl. Flamboyan", "Jl. Cempaka", "Jl. Veteran",
];

const DISTRICTS = [
  "Kec. Coblong", "Kec. Sukajadi", "Kec. Cicendo", "Kec. Antapani",
  "Kec. Cibeunying", "Kec. Buahbatu", "Kec. Regol", "Kec. Lengkong",
];

const ASSESSORS = [
  "Drs. Hendra Wijaya, M.Pd",
  "Siti Rahmawati, S.Pd",
  "Budi Santoso, M.Pd",
];
const SURVEYORS = [
  "Survey Team A (Rizky)",
  "Survey Team B (Rina)",
  "Survey Team C (Dedi)",
];

export function generateDummyApplications(count = 1050): NewApplicationRow[] {
  const rand = createRng(20261212);
  const rows: NewApplicationRow[] = [];
  const baseDate = new Date("2026-11-01T08:00:00.000Z").getTime();

  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const middle =
      rand() > 0.65
        ? ` ${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]}`
        : "";
    const fullName = `${first}${middle} ${last}`;
    const studentId = `008${String(1000000 + i).padStart(7, "0")}`;
    const grade = GRADE_OPTIONS[i % GRADE_OPTIONS.length];
    const street = STREETS[Math.floor(rand() * STREETS.length)];
    const district = DISTRICTS[Math.floor(rand() * DISTRICTS.length)];
    const address = `${street} No. ${Math.floor(rand() * 140) + 1}, RT 0${Math.floor(rand() * 8) + 1}/RW 0${Math.floor(rand() * 6) + 1}, ${district}`;
    const phoneNumber = `08${String(1200000000 + Math.floor(rand() * 8799999999)).slice(0, 10)}`;

    // Realistic socioeconomic distribution: ~35% low income, ~40% middle-low, ~25% higher
    const tier = rand();
    let parentIncome: number;
    if (tier < 0.03) {
      parentIncome = 0;
    } else if (tier < 0.38) {
      parentIncome = (Math.floor(rand() * 12) + 4) * 100_000; // 400k - 1.5M
    } else if (tier < 0.78) {
      parentIncome = (Math.floor(rand() * 18) + 16) * 100_000; // 1.6M - 3.3M
    } else {
      parentIncome = (Math.floor(rand() * 35) + 35) * 100_000; // 3.5M - 6.9M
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
    // Intentionally leave ~10% of SKTM claims without uploaded file to demonstrate anomaly flagging
    const missingHardshipFile = hasHardshipLetter && rand() < 0.1;
    const hardshipFileName =
      hasHardshipLetter && !missingHardshipFile ? `SKTM_${studentId}.pdf` : null;
    const hardshipFileSize = hardshipFileName
      ? Math.floor(rand() * 450_000) + 120_000
      : null;
    const hasAidCard =
      parentIncome <= 1_800_000 ? rand() < 0.55 : rand() < 0.08;

    const score = calculateInitialScore({
      parentIncome,
      dependentsCount,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hasAidCard,
    });

    const createdAt = new Date(baseDate + i * 18 * 60 * 1000).toISOString();
    let updatedAt = createdAt;
    let workflowStatus: WorkflowStatus = "INITIAL_ASSESSMENT";
    let documentsVerified = Boolean(hardshipFileName && rand() < 0.45);
    let assessorNotes: string | null = null;
    let reviewedBy: string | null = null;
    let reviewedAt: string | null = null;
    let isOverride = false;
    let surveyor: string | null = null;
    let surveyScore: number | null = null;
    let conditionMatches: boolean | null = null;
    let surveyNotes: string | null = null;
    let surveyedAt: string | null = null;
    let finalDecision: "PENDING" | "ELIGIBLE" | "NOT_ELIGIBLE" = "PENDING";

    // Pre-process first ~160 students so all workflow stages have realistic demo entries
    if (i < 160) {
      const assessor = ASSESSORS[i % ASSESSORS.length];
      reviewedBy = assessor;
      reviewedAt = new Date(baseDate + (i + 30) * 20 * 60 * 1000).toISOString();
      updatedAt = reviewedAt;
      documentsVerified = !score.documentAnomaly;

      if (score.systemRecommendation === "RECOMMENDED_FOR_SURVEY") {
        workflowStatus = "PROCEED_TO_SURVEY";
        assessorNotes =
          "Meets initial eligibility criteria; scheduled for home survey.";

        // Complete survey for first 70 eligible entries
        if (i < 70) {
          workflowStatus = "SURVEY_COMPLETED";
          surveyor = SURVEYORS[i % SURVEYORS.length];
          surveyedAt = new Date(
            baseDate + (i + 90) * 25 * 60 * 1000
          ).toISOString();
          updatedAt = surveyedAt;
          const validCondition = rand() < 0.85;
          conditionMatches = validCondition;
          surveyScore = validCondition
            ? Math.floor(rand() * 2) + 4
            : Math.floor(rand() * 2) + 1;
          finalDecision = validCondition ? "ELIGIBLE" : "NOT_ELIGIBLE";
          surveyNotes = validCondition
            ? "Observed housing conditions and dependents match the submitted documents."
            : "Observed household economic condition is better than stated in the application.";
        }
      } else if (score.systemRecommendation === "NOT_ELIGIBLE") {
        workflowStatus = "REJECTED_INITIAL";
        finalDecision = "NOT_ELIGIBLE";
        assessorNotes = "Did not meet minimum initial assessment score.";
      } else if (i % 7 === 0) {
        // Demonstrate assessor override with audit reason
        isOverride = true;
        workflowStatus = "PROCEED_TO_SURVEY";
        assessorNotes =
          "Assessor override: homeroom teacher confirmed urgent family hardship.";
      }
    }

    rows.push({
      studentId,
      fullName,
      grade,
      address,
      phoneNumber,
      parentIncome,
      dependentsCount,
      incomePerCapita: score.incomePerCapita,
      housingStatus,
      familyCondition,
      hasHardshipLetter,
      hardshipFileName,
      hardshipFileSize,
      hasAidCard,
      documentsVerified,
      totalScore: score.totalScore,
      scoreBreakdownJson: JSON.stringify(score.breakdown),
      documentAnomaly: score.documentAnomaly,
      warningsJson: JSON.stringify(score.warnings),
      systemRecommendation: score.systemRecommendation,
      workflowStatus,
      isOverride,
      assessorNotes,
      reviewedBy,
      reviewedAt,
      surveyor,
      surveyScore,
      conditionMatches,
      surveyNotes,
      surveyedAt,
      finalDecision,
      createdAt,
      updatedAt,
    });
  }

  return rows;
}
