// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApplicationForm } from "@/components/applications/ApplicationForm";

describe("ApplicationForm", () => {
  it("fills random valid data and warns when SKTM attachment is omitted", () => {
    render(<ApplicationForm onSuccess={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /Fill Random Data/i }));

    const nisnInput = screen.getByPlaceholderText(
      "0081234567"
    ) as HTMLInputElement;
    expect(nisnInput.value).toMatch(/^\d{10}$/);

    const hasSktmCheckbox = screen.getByRole("checkbox", {
      name: /Has Financial Hardship Certificate/i,
    }) as HTMLInputElement;
    if (!hasSktmCheckbox.checked) {
      fireEvent.click(hasSktmCheckbox);
    }

    const sktmAttachedCheckbox = screen.getByRole("checkbox", {
      name: /SKTM Document Attached/i,
    }) as HTMLInputElement;
    if (sktmAttachedCheckbox.checked) {
      fireEvent.click(sktmAttachedCheckbox);
    }

    expect(
      screen.getByText(/No document attached \(will be flagged as anomaly\)/i)
    ).toBeInTheDocument();
  });

  it("submits application payload, handles API errors, and renders success banner", async () => {
    const onSuccess = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Invalid application data.",
            issues: { studentId: ["Student ID (NISN) must be exactly 10 digits"] },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            application: {
              id: 101,
              fullName: "Nadia Putri",
              studentId: "0091234567",
            },
            scoring: { totalScore: 88 },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        )
      );

    render(<ApplicationForm onSuccess={onSuccess} />);

    fireEvent.change(screen.getByPlaceholderText("0081234567"), {
      target: { value: "0091234567" },
    });
    fireEvent.change(screen.getByPlaceholderText("Full name as on report card"), {
      target: { value: "Nadia Putri" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Type or select class (e.g. 10-1, 11-IPA-1)"),
      {
        target: { value: "11-IPA-1" },
      }
    );
    fireEvent.change(screen.getByPlaceholderText("081234567890"), {
      target: { value: "081234567890" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Street, House/Unit No., District"),
      { target: { value: "Jl. Merdeka No. 12" } }
    );

    fireEvent.click(screen.getByRole("button", { name: /Submit Application/i }));

    expect(
      await screen.findByText("Invalid application data.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Student ID (NISN) must be exactly 10 digits")
    ).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Submit Application/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(
        /Application for Nadia Putri \(0091234567\) saved with initial score 88\/100\./i
      )
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
