import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import type { z } from "zod";
import { db, ensureDbReady } from "@/db";
import { applications, type ApplicationRow } from "@/db/schema";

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
  await ensureDbReady();
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, id))
    .limit(1);

  if (!application) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Student application not found." },
        { status: 404 }
      ),
    };
  }
  return { ok: true, application };
}
