// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ASSESSOR_OPTIONS, SURVEYOR_OPTIONS } from "@/constants/application";
import { useApplicationDetail } from "@/hooks/useApplicationDetail";
import type { ApplicationRow } from "@/types/application";

const BASE_ITEM: ApplicationRow = {
  id: 7,
  studentId: "0091234567",
  fullName: "Nadia Putri",
  grade: "11-IPA-1",
  address: "Jl. Merdeka No. 12",
  phoneNumber: "081234567890",
  parentIncome: 900_000,
  dependentsCount: 4,
  incomePerCapita: 225_000,
  housingStatus: "rented",
  familyCondition: "orphan_father",
  hasHardshipLetter: true,
  hardshipFileName: "SKTM.pdf",
  hardshipFileSize: 1024,
  hasAidCard: true,
  documentsVerified: true,
  totalScore: 88,
  scoreBreakdownJson: JSON.stringify({
    incomePerCapita: 40,
    hardshipAndAidCard: 25,
    dependents: 10,
    housingStatus: 6,
    familyCondition: 7,
  }),
  documentAnomaly: false,
  warningsJson: "[]",
  systemRecommendation: "RECOMMENDED_FOR_SURVEY",
  workflowStatus: "PROCEED_TO_SURVEY",
  isOverride: false,
  assessorNotes: null,
  reviewedBy: ASSESSOR_OPTIONS[0],
  reviewedAt: "2026-12-01T00:00:00.000Z",
  surveyor: SURVEYOR_OPTIONS[0],
  surveyScore: 4,
  surveyNotes: "Verified house",
  surveyedAt: null,
  finalDecision: "PENDING",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("useApplicationDetail", () => {
  it("surfaces API and network errors when loading application details", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Not found" }), { status: 404 })
      )
      .mockRejectedValueOnce(new Error("Network down"));

    const first = renderHook(() => useApplicationDetail(99, vi.fn()));
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    expect(first.result.current.errorMsg).toBe("Not found");

    const second = renderHook(() => useApplicationDetail(99, vi.fn()));
    await waitFor(() => expect(second.result.current.loading).toBe(false));
    expect(second.result.current.errorMsg).toBe(
      "Failed to connect to the server."
    );
  });

  it("validates override notes, survey notes, and submits survey and decision updates", async () => {
    const onUpdated = vi.fn();
    const surveyedItem: ApplicationRow = {
      ...BASE_ITEM,
      workflowStatus: "SURVEY_COMPLETED",
      surveyScore: 5,
      surveyNotes: "Confirmed household status in person.",
      surveyedAt: "2026-12-02T00:00:00.000Z",
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ item: BASE_ITEM }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Survey invalid",
            issues: { surveyNotes: ["Too short on server"] },
          }),
          { status: 400 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ application: surveyedItem }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ item: surveyedItem }), { status: 200 })
      )
      .mockRejectedValueOnce(new Error("Offline"));

    const { result } = renderHook(() => useApplicationDetail(7, onUpdated));
    await waitFor(() => expect(result.current.loading).toBe(false));

    // Override without 5-char assessor note fails locally
    act(() => {
      result.current.setReviewAction("REJECTED_INITIAL");
      result.current.setAssessorNotes("no");
    });
    await act(async () => {
      await result.current.handleSaveReview({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });
    expect(result.current.reviewError).toContain("at least 5 characters");

    // Survey note < 5 chars fails locally
    act(() => {
      result.current.setSurveyNotes("abc");
    });
    await act(async () => {
      await result.current.handleSaveSurvey({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });
    expect(result.current.surveyError).toContain("at least 5 characters");

    // Server validation issue surfaces first issue message
    act(() => {
      result.current.setSurveyNotes("Valid field notes.");
    });
    await act(async () => {
      await result.current.handleSaveSurvey({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });
    expect(result.current.surveyError).toBe("Too short on server");

    // Successful survey reloads item and calls onUpdated
    await act(async () => {
      await result.current.handleSaveSurvey({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });
    expect(onUpdated).toHaveBeenCalledTimes(1);
    expect(result.current.item?.workflowStatus).toBe("SURVEY_COMPLETED");

    // Decision network failure sets fallback error message
    await act(async () => {
      await result.current.handleSaveDecision({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });
    expect(result.current.decisionError).toBe(
      "Failed to save final decision."
    );
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
