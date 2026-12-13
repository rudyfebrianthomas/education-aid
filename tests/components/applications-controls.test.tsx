// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicationsFilterBar } from "@/components/applications/ApplicationsFilterBar";
import { ApplicationsTable } from "@/components/applications/ApplicationsTable";
import { GradeCombobox } from "@/components/applications/GradeCombobox";
import {
  FinalDecisionBadge,
  RecommendationBadge,
  ScoreBar,
  WorkflowStatusBadge,
} from "@/components/ui/StatusBadges";
import type { ApplicationRow } from "@/types/application";

const SAMPLE_ROW: ApplicationRow = {
  id: 1,
  studentId: "0081000001",
  fullName: "Aisyah Pratama",
  grade: "10-1",
  address: "Jl. Melati No. 5",
  phoneNumber: "081234567890",
  parentIncome: 900_000,
  dependentsCount: 4,
  incomePerCapita: 225_000,
  housingStatus: "rented",
  familyCondition: "orphan_father",
  hasHardshipLetter: true,
  hardshipFileName: null,
  hardshipFileSize: null,
  hasAidCard: true,
  documentsVerified: true,
  totalScore: 75,
  scoreBreakdownJson: "{}",
  documentAnomaly: true,
  warningsJson: "[]",
  systemRecommendation: "NEEDS_VERIFICATION",
  workflowStatus: "INITIAL_ASSESSMENT",
  isOverride: true,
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

describe("Applications UI controls and status badges", () => {
  it("invokes all filter, search, and sort callbacks in ApplicationsFilterBar", () => {
    const onSearchChange = vi.fn();
    const onAnomalyChange = vi.fn();
    const onSortChange = vi.fn();
    const onRecommendationChange = vi.fn();
    const onWorkflowStatusChange = vi.fn();
    const onFinalDecisionChange = vi.fn();

    render(
      <ApplicationsFilterBar
        searchInput=""
        onSearchChange={onSearchChange}
        anomalyOnly={false}
        onAnomalyChange={onAnomalyChange}
        sortBy="totalScore"
        sortDir="desc"
        onSortChange={onSortChange}
        recommendation="ALL"
        onRecommendationChange={onRecommendationChange}
        workflowStatus="ALL"
        onWorkflowStatusChange={onWorkflowStatusChange}
        finalDecision="ALL"
        onFinalDecisionChange={onFinalDecisionChange}
      />
    );

    fireEvent.change(
      screen.getByPlaceholderText("Search Student ID (NISN), name, or grade..."),
      { target: { value: "Aisyah" } }
    );
    expect(onSearchChange).toHaveBeenCalledWith("Aisyah");

    fireEvent.click(screen.getByRole("checkbox", { name: /SKTM Anomaly/i }));
    expect(onAnomalyChange).toHaveBeenCalledWith(true);

    fireEvent.change(screen.getByLabelText("Sort applications"), {
      target: { value: "fullName:asc" },
    });
    expect(onSortChange).toHaveBeenCalledWith("fullName", "asc");

    fireEvent.change(screen.getByLabelText("Filter system recommendation"), {
      target: { value: "RECOMMENDED_FOR_SURVEY" },
    });
    expect(onRecommendationChange).toHaveBeenCalledWith("RECOMMENDED_FOR_SURVEY");

    fireEvent.change(screen.getByLabelText("Filter workflow stage"), {
      target: { value: "SURVEY_COMPLETED" },
    });
    expect(onWorkflowStatusChange).toHaveBeenCalledWith("SURVEY_COMPLETED");

    fireEvent.change(screen.getByLabelText("Filter final decision"), {
      target: { value: "ELIGIBLE" },
    });
    expect(onFinalDecisionChange).toHaveBeenCalledWith("ELIGIBLE");
  });

  it("filters and selects grades in GradeCombobox and handles Escape and blur", () => {
    const onChange = vi.fn();
    render(<GradeCombobox value="10" onChange={onChange} error="Grade required" />);

    expect(screen.getByText("Grade required")).toBeInTheDocument();
    const input = screen.getByRole("combobox");

    fireEvent.focus(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: "10-1" }));
    expect(onChange).toHaveBeenCalledWith("10-1");

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("renders ApplicationsTable empty states, badges, and pagination actions", () => {
    const onPageChange = vi.fn();
    const onSelect = vi.fn();

    const { rerender } = render(
      <ApplicationsTable
        items={[]}
        pagination={{ page: 1, pageSize: 20, total: 0, totalPages: 1 }}
        loading={true}
        onPageChange={onPageChange}
        onSelect={onSelect}
      />
    );
    expect(screen.getByText("Loading student records...")).toBeInTheDocument();

    rerender(
      <ApplicationsTable
        items={[]}
        pagination={{ page: 1, pageSize: 20, total: 0, totalPages: 1 }}
        loading={false}
        onPageChange={onPageChange}
        onSelect={onSelect}
      />
    );
    expect(
      screen.getByText("No student applications match the active filters.")
    ).toBeInTheDocument();

    rerender(
      <ApplicationsTable
        items={[SAMPLE_ROW]}
        pagination={{ page: 2, pageSize: 20, total: 60, totalPages: 3 }}
        loading={false}
        onPageChange={onPageChange}
        onSelect={onSelect}
      />
    );
    expect(screen.getByText("SKTM Missing")).toBeInTheDocument();
    expect(screen.getByText("Assessor Override")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Documents verified by operator")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });

  it("renders StatusBadges and ScoreBar across all threshold styles", () => {
    render(
      <div>
        <RecommendationBadge value="UNKNOWN_REC" />
        <WorkflowStatusBadge value="UNKNOWN_STAGE" />
        <FinalDecisionBadge value="UNKNOWN_DECISION" />
        <ScoreBar score={80} />
        <ScoreBar score={55} />
        <ScoreBar score={30} />
      </div>
    );

    expect(screen.getByText("UNKNOWN_REC")).toBeInTheDocument();
    expect(screen.getByText("UNKNOWN_STAGE")).toBeInTheDocument();
    expect(screen.getByText("UNKNOWN_DECISION")).toBeInTheDocument();
    expect(screen.getByText("80")).toBeInTheDocument();
    expect(screen.getByText("55")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
  });
});
