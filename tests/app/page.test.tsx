// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const listApplicationsMock = vi.fn();
const getDashboardStatsMock = vi.fn();

vi.mock("@/lib/applications-service", () => ({
  listApplications: listApplicationsMock,
  getDashboardStats: getDashboardStatsMock,
}));

const { default: HomePage } = await import("@/app/page");

describe("HomePage", () => {
  it("loads initial applications and stats and renders DashboardView", async () => {
    listApplicationsMock.mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    });
    getDashboardStatsMock.mockResolvedValue({
      totalApplications: 0,
      recommendedForSurvey: 0,
      needsVerification: 0,
      notEligibleInitial: 0,
      proceedToSurvey: 0,
      surveyCompleted: 0,
      eligibleFinal: 0,
      documentAnomalies: 0,
      averageScore: 0,
    });

    const view = await HomePage();
    render(view);

    expect(listApplicationsMock).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      sortBy: "totalScore",
      sortDir: "desc",
    });
    expect(getDashboardStatsMock).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText("EduAid — Student Financial Aid Assessment")
    ).toBeInTheDocument();
  });
});
