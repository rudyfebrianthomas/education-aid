import { describe, expect, it } from "vitest";
import {
  escapeCsvCell,
  mapCsvRowToApplicationInput,
  parseCsvText,
} from "../csv";
import { applicationInputSchema, assessorReviewSchema } from "../validation";

describe("CSV parser and mapper", () => {
  it("parses CSV with quoted fields containing commas", () => {
    const csv = [
      "student_id,full_name,grade,address,phone_number,parent_income,dependents_count,housing_status,family_condition,has_hardship_letter,hardship_file_name,has_aid_card",
      '0091000001,Nadia Brooks,10-B,"12 Oak Street, Northside",081230001001,750000,5,uninhabitable,orphan_father,yes,SKTM_0091000001.pdf,yes',
    ].join("\n");

    const parsed = parseCsvText(csv);
    expect(parsed.rows).toHaveLength(1);

    const mapped = mapCsvRowToApplicationInput(parsed.rows[0]);
    const validated = applicationInputSchema.safeParse(mapped);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.data.address).toBe("12 Oak Street, Northside");
      expect(validated.data.hasHardshipLetter).toBe(true);
      expect(validated.data.parentIncome).toBe(750_000);
    }
  });

  it("supports semicolon (;) delimiters from regional Excel exports", () => {
    const csv = [
      "student_id;full_name;grade;address;phone_number;parent_income;dependents_count;housing_status;family_condition;has_hardship_letter;hardship_file_name;has_aid_card",
      "0091000002;Ryan Carter;11-SCI-1;45 Maple Avenue;081230001002;1500000;3;rented;complete;no;;yes",
    ].join("\n");

    const parsed = parseCsvText(csv);
    expect(parsed.rows).toHaveLength(1);
    const validated = applicationInputSchema.safeParse(
      mapCsvRowToApplicationInput(parsed.rows[0])
    );
    expect(validated.success).toBe(true);
  });

  it("escapes CSV cells containing commas or double quotes", () => {
    expect(escapeCsvCell('12 Oak Street, "Unit A"')).toBe(
      '"12 Oak Street, ""Unit A"""'
    );
  });
});

describe("Schema validation", () => {
  it("rejects student IDs that are not 10 digits", () => {
    const res = applicationInputSchema.safeParse({
      studentId: "12345",
      fullName: "Alex Mercer",
      grade: "10-A",
      address: "10 Oak Street",
      phoneNumber: "081234567890",
      parentIncome: 1_000_000,
      dependentsCount: 3,
      housingStatus: "rented",
      familyCondition: "complete",
      hasHardshipLetter: false,
      hasAidCard: false,
    });

    expect(res.success).toBe(false);
  });

  it("requires at least 5 characters in assessorNotes when overriding", () => {
    const invalidOverride = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "",
      reviewedBy: "Assessor 1",
      isOverride: true,
    });
    expect(invalidOverride.success).toBe(false);

    const validOverride = assessorReviewSchema.safeParse({
      action: "PROCEED_TO_SURVEY",
      documentsVerified: true,
      assessorNotes: "Homeroom teacher confirmed urgent household hardship.",
      reviewedBy: "Assessor 1",
      isOverride: true,
    });
    expect(validOverride.success).toBe(true);
  });
});
