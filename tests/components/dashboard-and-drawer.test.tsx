// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DashboardView } from "@/components/views/DashboardView";
import type { ApplicationRow } from "@/db/schema";
import type { DashboardStats } from "@/lib/applications-service";

const SAMPLE_ROW: ApplicationRow = {
  id: 1,
  studentId: "0081000001",
  fullName: "Aisyah Pratama",
  grade: "10-1",
  address: "Jl. Melati No. 5, Kec. Coblong",
  phoneNumber: "081234567890",
  parentIncome: 900_000,
  dependentsCount: 4,
  incomePerCapita: 225_000,
  housingStatus: "rented",
  familyCondition: "orphan_father",
  hasHardshipLetter: true,
  hardshipFileName: "SKTM_0081000001.pdf",
  hardshipFileSize: 204800,
  hasAidCard: true,
  documentsVerified: false,
  totalScore: 88,
  scoreBreakdownJson: JSON.stringify({
    incomePerCapita: 40,
    hardshipAndAidCard: 25,
    dependents: 10,
    housingStatus: 6,
    familyCondition: 7,
  }),
  documentAnomaly: false,
  warningsJson: JSON.stringify([]),
  systemRecommendation: "RECOMMENDED_FOR_SURVEY",
  workflowStatus: "INITIAL_ASSESSMENT",
  isOverride: false,
  assessorNotes: null,
  reviewedBy: null,
  reviewedAt: null,
  surveyor: null,
  surveyScore: null,
  surveyNotes: null,
  surveyedAt: null,
  finalDecision: "PENDING",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
};

const SAMPLE_STATS: DashboardStats = {
  totalApplications: 1,
  recommendedForSurvey: 1,
  needsVerification: 0,
  notEligibleInitial: 0,
  proceedToSurvey: 0,
  surveyCompleted: 0,
  eligibleFinal: 0,
  documentAnomalies: 0,
  averageScore: 88,
};

describe("DashboardView and ApplicationDrawer", () => {
  it("switches between applications list and submission form", () => {
    render(
      <DashboardView
        initialItems={[SAMPLE_ROW]}
        initialPagination={{ page: 1, pageSize: 20, total: 1, totalPages: 1 }}
        initialStats={SAMPLE_STATS}
      />
    );

    expect(screen.getByText("Aisyah Pratama")).toBeInTheDocument();
    expect(screen.getByText("88/100")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /New Application/i }));
    expect(
      screen.getByText("Financial Aid Application Form")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Applications & Assessment/i })
    );
    expect(screen.getByText("Aisyah Pratama")).toBeInTheDocument();
  });

  it("opens review drawer, enforces document verification, and saves review", async () => {
    const updatedRow: ApplicationRow = {
      ...SAMPLE_ROW,
      documentsVerified: true,
      workflowStatus: "PROCEED_TO_SURVEY",
      reviewedBy: "Drs. Hendra Wijaya, M.Pd",
      reviewedAt: "2026-12-12T09:00:00.000Z",
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === "/api/applications/1" && (!init || init.method === "GET")) {
          return new Response(JSON.stringify({ item: SAMPLE_ROW }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url === "/api/applications/1/review" && init?.method === "PATCH") {
          return new Response(JSON.stringify({ application: updatedRow }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(
          JSON.stringify({
            items: [updatedRow],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
            stats: { ...SAMPLE_STATS, proceedToSurvey: 1 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      });

    render(
      <DashboardView
        initialItems={[SAMPLE_ROW]}
        initialPagination={{ page: 1, pageSize: 20, total: 1, totalPages: 1 }}
        initialStats={SAMPLE_STATS}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Review Aisyah Pratama" }));

    expect(
      await screen.findByRole("dialog", { name: "Application review" })
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Locked until approved in Step 1")
    ).toBeInTheDocument();

    // Attempting to save PROCEED_TO_SURVEY without verifying documents fails client-side
    fireEvent.click(
      screen.getByRole("button", { name: "Save Assessor Decision" })
    );
    expect(
      await screen.findByText(
        "Supporting documents must be verified by operator before recommending for home survey."
      )
    ).toBeInTheDocument();

    // Verify documents and submit review
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /Mark supporting documents as verified by operator/i,
      })
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Save Assessor Decision" })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/applications/1/review",
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("completes survey and final decision steps in drawer and closes drawer", async () => {
    const surveyedRow: ApplicationRow = {
      ...SAMPLE_ROW,
      documentsVerified: true,
      workflowStatus: "SURVEY_COMPLETED",
      reviewedBy: "Drs. Hendra Wijaya, M.Pd",
      reviewedAt: "2026-12-12T09:00:00.000Z",
      surveyor: "Ahmad Fauzi, S.Pd",
      surveyScore: 2,
      surveyNotes: "Family income appears higher than declared.",
      surveyedAt: "2026-12-12T10:00:00.000Z",
      warningsJson: JSON.stringify([
        "SKTM flagged as unverified during initial intake.",
      ]),
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === "/api/applications/1" && (!init || init.method === "GET")) {
          return new Response(JSON.stringify({ item: surveyedRow }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url === "/api/applications/1/survey" && init?.method === "PATCH") {
          return new Response(JSON.stringify({ application: surveyedRow }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (
          url === "/api/applications/1/decision" &&
          init?.method === "PATCH"
        ) {
          return new Response(
            JSON.stringify({
              application: { ...surveyedRow, finalDecision: "NOT_ELIGIBLE" },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            items: [surveyedRow],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
            stats: SAMPLE_STATS,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      });

    render(
      <DashboardView
        initialItems={[surveyedRow]}
        initialPagination={{ page: 1, pageSize: 20, total: 1, totalPages: 1 }}
        initialStats={SAMPLE_STATS}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Review Aisyah Pratama" }));

    expect(
      await screen.findByText("Validation Warnings")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Survey score is 2 or below\. Recommended: Not Eligible\./i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Home Survey" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/applications/1/survey",
        expect.objectContaining({ method: "PATCH" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Final Decision" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/applications/1/decision",
        expect.objectContaining({ method: "PATCH" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
    expect(
      screen.queryByRole("dialog", { name: "Application review" })
    ).not.toBeInTheDocument();
  });
});
