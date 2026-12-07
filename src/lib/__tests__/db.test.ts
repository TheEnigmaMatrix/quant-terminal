import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("SQLite Local-First Persistence", () => {
  const originalCwd = process.cwd();
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "quant-terminal-test-"));

  after(() => {
    process.chdir(originalCwd);
    if (globalThis.__quantDb) {
      globalThis.__quantDb.close();
      globalThis.__quantDb = undefined;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("auto-initializes SQLite schema and seeds roadmap telemetry on first run", async () => {
    process.chdir(tempDir);
    globalThis.__quantDb = undefined;

    const { getDashboardSnapshot } = await import("../db");
    const snap = getDashboardSnapshot();

    assert.ok(
      fs.existsSync(path.join(tempDir, "data", "quant-terminal.db")),
      "Expected data/quant-terminal.db to be created automatically"
    );
    assert.ok(snap.history.length >= 8, "Expected >= 8 seeded daily logs");
    assert.equal(snap.gates.length, 8, "Expected all 8 Section 09 Hard Gates");
    assert.ok(snap.checklist.length >= 25, "Expected full Section 10 + CS229 + MIT + IITJ checklists");
    assert.ok(snap.cpDrills.length >= 14, "Expected CSES, CP-31, CPH, AtCoder & Virtual drills");
    assert.equal(snap.signals.cgpa, 9.79);
    assert.equal(snap.signals.buffer_days_total, 14);
    assert.ok(snap.todayMetrics.strain >= 0 && snap.todayMetrics.strain <= 21);
    assert.ok(snap.todayMetrics.recovery >= 0 && snap.todayMetrics.recovery <= 100);
  });
});
