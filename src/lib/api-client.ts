import type { ApiErrorBody } from "@/types/api";
import type { ApplicationRow } from "@/types/application";

function extractFirstApiError(
  data: ApiErrorBody,
  fallback: string
): string {
  const firstIssue = Object.values(data.issues ?? {}).flat()[0];
  return firstIssue ?? data.error ?? fallback;
}

export async function requestApplicationDetail(
  id: number
): Promise<
  { ok: true; item: ApplicationRow } | { ok: false; error: string }
> {
  try {
    const res = await fetch(`/api/applications/${id}`);
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: data.error ?? "Failed to load application details.",
      };
    }
    return { ok: true, item: data.item };
  } catch {
    return { ok: false, error: "Failed to connect to the server." };
  }
}

export async function patchApplicationStep(
  id: number,
  endpoint: string,
  payload: Record<string, unknown>,
  fallbackError: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(`/api/applications/${id}/${endpoint}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: extractFirstApiError(data, fallbackError) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: fallbackError };
  }
}
