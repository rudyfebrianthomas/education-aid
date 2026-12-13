// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useApplications } from "@/hooks/useApplications";
import type { DashboardStats } from "@/lib/applications-service";

const BASE_STATS: DashboardStats = {
  totalApplications: 1,
  recommendedForSurvey: 1,
  needsVerification: 0,
  notEligibleInitial: 0,
  proceedToSurvey: 0,
  surveyCompleted: 0,
  eligibleFinal: 0,
  documentAnomalies: 0,
  averageScore: 80,
};

describe("useApplications", () => {
  it("debounces search input and builds query parameters for filters and sorting", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            items: [],
            pagination: { page: 2, pageSize: 20, total: 25, totalPages: 2 },
            stats: { ...BASE_STATS, totalApplications: 25 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );

    const { result } = renderHook(() =>
      useApplications([], { page: 1, pageSize: 20, total: 0, totalPages: 1 }, BASE_STATS)
    );

    expect(fetchMock).not.toHaveBeenCalled();

    act(() => {
      result.current.setSearchInput("Nadia");
      result.current.setWorkflowStatus("PROCEED_TO_SURVEY");
      result.current.setRecommendation("RECOMMENDED_FOR_SURVEY");
      result.current.setFinalDecision("ELIGIBLE");
      result.current.setAnomalyOnly(true);
      result.current.setSortBy("fullName");
      result.current.setSortDir("asc");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(260);
    });

    const lastCallUrl = String(fetchMock.mock.calls.at(-1)?.[0]);
    expect(lastCallUrl).toContain("q=Nadia");
    expect(lastCallUrl).toContain("workflowStatus=PROCEED_TO_SURVEY");
    expect(lastCallUrl).toContain("recommendation=RECOMMENDED_FOR_SURVEY");
    expect(lastCallUrl).toContain("finalDecision=ELIGIBLE");
    expect(lastCallUrl).toContain("anomalyOnly=true");
    expect(lastCallUrl).toContain("sortBy=fullName");
    expect(lastCallUrl).toContain("sortDir=asc");
    expect(result.current.stats.totalApplications).toBe(25);

    vi.useRealTimers();
  });

  it("keeps previous state when fetch returns a non-OK response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Server error" }), { status: 500 })
    );

    const { result } = renderHook(() =>
      useApplications([], { page: 1, pageSize: 20, total: 1, totalPages: 1 }, BASE_STATS)
    );

    await act(async () => {
      await result.current.fetchApplications();
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.stats.totalApplications).toBe(1);
  });
});
