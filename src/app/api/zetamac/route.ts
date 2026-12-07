import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb, getOrCreateTodayLog } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const score = Number(body.score ?? 0);
    const correctCount = Number(body.correct_count ?? score);
    const accuracy = Number(body.accuracy ?? 100);
    const durationSec = Number(body.duration_sec ?? 120);
    const mode = String(body.mode ?? "default_120s");

    const db = getDb();
    const todayLog = getOrCreateTodayLog(db);
    const nowIso = new Date().toISOString();

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO zetamac_sessions (played_at, score, correct_count, accuracy, duration_sec, mode)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(nowIso, score, correctCount, accuracy, durationSec, mode);

      db.prepare(`
        UPDATE daily_logs
        SET zetamac_rounds = zetamac_rounds + 1,
            zetamac_best = MAX(zetamac_best, ?),
            mental_math_mins = mental_math_mins + 2,
            updated_at = ?
        WHERE date = ?
      `).run(score, nowIso, todayLog.date);

      db.prepare(`
        UPDATE quant_signals
        SET zetamac_best_ever = MAX(zetamac_best_ever, ?),
            updated_at = ?
        WHERE id = 1
      `).run(score, nowIso);
    });

    tx();

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("POST /api/zetamac error:", err);
    return NextResponse.json(
      { error: "Failed to save Zetamac session" },
      { status: 400 }
    );
  }
}
