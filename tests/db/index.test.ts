import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("db initialization and seeding", () => {
  let tempDir: string | null = null;

  afterEach(async () => {
    const g = globalThis as {
      libsqlClient?: { close?: () => void | Promise<void> };
      dbReadyPromise?: Promise<void>;
    };
    await g.libsqlClient?.close?.();
    delete g.libsqlClient;
    delete g.dbReadyPromise;
    vi.resetModules();
    vi.restoreAllMocks();
    if (tempDir && fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, {
          recursive: true,
          force: true,
          maxRetries: 5,
          retryDelay: 50,
        });
      } catch {
        // Ignore Windows SQLite file lock held until worker exit
      }
      tempDir = null;
    }
  });

  it("creates tables, seeds once via ensureDbReady, and supports forceReset", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "edu-aid-db-test-"));
    const nestedDir = path.join(tempDir, "nested");
    vi.spyOn(os, "tmpdir").mockReturnValue(nestedDir);

    const seedDataModule = await import("@/db/seed-data");
    const sampleRows = seedDataModule.generateDummyApplications(30);
    vi.doMock("@/db/seed-data", () => ({
      generateDummyApplications: () => sampleRows,
    }));

    const dbModule = await import("@/db");

    await Promise.all([dbModule.ensureDbReady(), dbModule.ensureDbReady()]);
    const firstCount = await dbModule.seedInitialData(false);
    expect(firstCount).toBe(30);

    const secondCount = await dbModule.seedInitialData(false);
    expect(secondCount).toBe(30);

    const resetCount = await dbModule.seedInitialData(true);
    expect(resetCount).toBe(30);
  });
});
