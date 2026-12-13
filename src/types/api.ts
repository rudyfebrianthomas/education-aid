import type { NextResponse } from "next/server";
import type { ApplicationRow } from "./application";

export interface ApiErrorBody {
  error?: string;
  issues?: Record<string, string[] | undefined>;
}

export type ParseIdResult =
  | { ok: true; id: number }
  | { ok: false; response: NextResponse };

export type FindApplicationResult =
  | { ok: true; application: ApplicationRow }
  | { ok: false; response: NextResponse };

export type ParsePatchResult<TData> =
  | { ok: true; id: number; data: TData; application: ApplicationRow }
  | { ok: false; response: NextResponse };
