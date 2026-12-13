import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import type { ApplicationRow } from "@/db/schema";
import { getApplicationDetail } from "./applications-service";

/** Parse a route `[id]` param into a positive integer or return a 400 response. */
export function parseApplicationId(
  rawId: string
): { ok: true; id: number } | { ok: false; response: NextResponse } {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid application ID." },
        { status: 400 }
      ),
    };
  }
  return { ok: true, id };
}

/** Format a Zod validation failure into a consistent 400 JSON response. */
export function validationErrorResponse(
  message: string,
  error: z.ZodError
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      issues: error.flatten().fieldErrors,
    },
    { status: 400 }
  );
}

/** Load an application row by ID or return a 404 response. */
export async function findApplicationOr404(
  id: number
): Promise<
  { ok: true; application: ApplicationRow } | { ok: false; response: NextResponse }
> {
  const detail = await getApplicationDetail(id);

  if (!detail) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Student application not found." },
        { status: 404 }
      ),
    };
  }
  return { ok: true, application: detail.item };
}

/** Parse `[id]` param, validate JSON body against schema, and load the target application row. */
export async function parsePatchApplicationRequest<TSchema extends z.ZodType>(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
  schema: TSchema,
  invalidMessage: string
): Promise<
  | { ok: true; id: number; data: z.infer<TSchema>; application: ApplicationRow }
  | { ok: false; response: NextResponse }
> {
  const { id } = await context.params;
  const idResult = parseApplicationId(id);
  if (!idResult.ok) return idResult;

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: validationErrorResponse(invalidMessage, parsed.error),
    };
  }

  const existingResult = await findApplicationOr404(idResult.id);
  if (!existingResult.ok) return existingResult;

  return {
    ok: true,
    id: idResult.id,
    data: parsed.data,
    application: existingResult.application,
  };
}
