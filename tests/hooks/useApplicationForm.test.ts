// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useApplicationForm } from "@/hooks/useApplicationForm";

describe("useApplicationForm", () => {
  it("handles network connection errors during submission", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Network error"));
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useApplicationForm(onSuccess));

    await act(async () => {
      await result.current.handleSubmit({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent);
    });

    expect(result.current.errorMsg).toBe(
      "Connection failed while submitting application."
    );
    expect(result.current.submitting).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
