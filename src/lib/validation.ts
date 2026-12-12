import { z } from "zod";
import { ASSESSOR_OPTIONS, SURVEYOR_OPTIONS } from "./constants";

export const housingStatusEnum = z.enum([
  "uninhabitable",
  "staying_with_family",
  "rented",
  "owned",
]);

export const familyConditionEnum = z.enum([
  "orphan_both",
  "orphan_father",
  "orphan_mother",
  "complete",
]);

export const applicationInputSchema = z.object({
  studentId: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Student ID (NISN) must be exactly 10 digits"),
  fullName: z
    .string()
    .trim()
    .min(3, "Student full name must be at least 3 characters")
    .max(120, "Student full name must be at most 120 characters"),
  grade: z.string().trim().min(2, "Grade / class is required").max(20),
  address: z
    .string()
    .trim()
    .min(5, "Full address must be at least 5 characters")
    .max(250, "Address must be at most 250 characters"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\d{10,14}$/, "Phone number must contain 10-14 digits"),
  parentIncome: z.coerce
    .number()
    .int("Income must be a whole number")
    .min(0, "Income cannot be negative")
    .max(100_000_000, "Income exceeds reasonable limit"),
  dependentsCount: z.coerce
    .number()
    .int("Dependents count must be a whole number")
    .min(1, "Dependents count must be at least 1")
    .max(20, "Dependents count must be at most 20"),
  housingStatus: housingStatusEnum,
  familyCondition: familyConditionEnum,
  hasHardshipLetter: z.boolean(),
  hardshipFileName: z.string().trim().max(180).nullable().optional(),
  hardshipFileSize: z.coerce
    .number()
    .int()
    .min(0)
    .max(10_000_000)
    .nullable()
    .optional(),
  hasAidCard: z.boolean(),
});

export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export const assessorReviewSchema = z
  .object({
    action: z.enum([
      "PROCEED_TO_SURVEY",
      "NEEDS_VERIFICATION",
      "REJECTED_INITIAL",
    ]),
    documentsVerified: z.boolean(),
    assessorNotes: z.string().trim().max(500).optional().default(""),
    reviewedBy: z.enum(ASSESSOR_OPTIONS, {
      message: "Please select a registered assessor",
    }),
    isOverride: z.boolean().default(false),
  })
  .refine(
    (data) => data.action !== "PROCEED_TO_SURVEY" || data.documentsVerified,
    {
      message:
        "Supporting documents must be verified by operator before proceeding to home survey",
      path: ["documentsVerified"],
    }
  )
  .refine(
    (data) => !data.isOverride || data.assessorNotes.trim().length >= 5,
    {
      message:
        "A reason of at least 5 characters is required when overriding the system recommendation",
      path: ["assessorNotes"],
    }
  );

export type AssessorReviewInput = z.infer<typeof assessorReviewSchema>;

export const surveyResultSchema = z.object({
  surveyor: z.enum(SURVEYOR_OPTIONS, {
    message: "Please select a registered survey officer",
  }),
  surveyScore: z.coerce
    .number()
    .int()
    .min(1, "Survey score must be at least 1")
    .max(5, "Survey score must be at most 5"),
  conditionMatches: z.boolean(),
  surveyNotes: z
    .string()
    .trim()
    .min(5, "Survey notes must be at least 5 characters")
    .max(600),
});

export type SurveyResultInput = z.infer<typeof surveyResultSchema>;

export const finalDecisionSchema = z.object({
  finalDecision: z.enum(["ELIGIBLE", "NOT_ELIGIBLE"]),
});

export type FinalDecisionInput = z.infer<typeof finalDecisionSchema>;
