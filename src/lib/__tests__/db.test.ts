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

    const { getDashboardSnapshot, getDb } = await import("../db");
    const snap = getDashboardSnapshot();
    const db = getDb();

    const cfHandleRow = db
      .prepare("SELECT value FROM settings WHERE key = 'cf_handle'")
      .get() as { value: string } | undefined;
    const tasksCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM tasks").get() as { cnt: number }
    ).cnt;
    const csesCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM cses_problems").get() as {
        cnt: number;
      }
    ).cnt;

    assert.equal(cfHandleRow?.value, "enigmadreamer");
    assert.ok(tasksCount >= 30, "Expected seeded daily + buffer tasks");
    assert.ok(csesCount >= 10, "Expected seeded CSES problems");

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
