import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb, getOrCreateTodayLog } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const cfHandle = String(body.cf_handle ?? "enigmadreamer").trim() || "enigmadreamer";
    const cfRating = Math.max(0, Number(body.cf_rating ?? 0) || 0);
    const cfSolvedCount = Math.max(0, Number(body.cf_solved_count ?? 0) || 0);
    const zetamacBest = Math.max(0, Number(body.zetamac_best ?? 0) || 0);
    const greenBookSolved = Math.max(0, Number(body.green_book_solved ?? 0) || 0);
    const csesSolved = Math.max(0, Number(body.cses_solved ?? 0) || 0);
    const mlHours = Math.max(0, Number(body.ml_hours ?? 0) || 0);
    const theoryHours = Math.max(0, Number(body.theory_hours ?? 0) || 0);
    const currentPhase = String(
      body.current_phase ?? "Phase 1: Launchpad & Admin"
    );

    const db = getDb();
    const todayLog = getOrCreateTodayLog(db);
    const nowIso = new Date().toISOString();

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO user_baseline (
          id, cf_handle, cf_rating, cf_solved_count, zetamac_best,
          green_book_solved, cses_solved, ml_hours, theory_hours, current_phase, updated_at
        ) VALUES (
          1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        ON CONFLICT(id) DO UPDATE SET
          cf_handle = excluded.cf_handle,
          cf_rating = excluded.cf_rating,
          cf_solved_count = excluded.cf_solved_count,
          zetamac_best = excluded.zetamac_best,
          green_book_solved = excluded.green_book_solved,
          cses_solved = excluded.cses_solved,
          ml_hours = excluded.ml_hours,
          theory_hours = excluded.theory_hours,
          current_phase = excluded.current_phase,
          updated_at = excluded.updated_at
      `).run(
        cfHandle,
        cfRating,
        cfSolvedCount,
        zetamacBest,
        greenBookSolved,
        csesSolved,
        mlHours,
        theoryHours,
        currentPhase,
        nowIso
      );

      db.prepare(
        `INSERT INTO settings (key, value) VALUES ('onboarding_completed', '1')
         ON CONFLICT(key) DO UPDATE SET value = '1'`
      ).run();
      db.prepare(
        `INSERT INTO settings (key, value) VALUES ('cf_handle', ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      ).run(cfHandle);

      db.prepare(`
        UPDATE quant_signals
        SET current_cf_rating = ?,
            zetamac_baseline = ?,
            zetamac_best_ever = MAX(zetamac_best_ever, ?),
            updated_at = ?
        WHERE id = 1
      `).run(cfRating, zetamacBest, zetamacBest, nowIso);

      db.prepare(
        "UPDATE daily_logs SET cp_cf_rating = ?, updated_at = ? WHERE date = ?"
      ).run(cfRating, nowIso, todayLog.date);

      // Sync CSES baseline progress cleanly if user already solved CSES problems
      if (csesSolved >= 0) {
        db.prepare("UPDATE cses_problems SET completed = 0, completed_at = NULL").run();
        if (csesSolved > 0) {
          db.prepare(
            `UPDATE cses_problems
             SET completed = 1, completed_at = ?
             WHERE id IN (SELECT id FROM cses_problems ORDER BY id ASC LIMIT ?)`
          ).run(nowIso, csesSolved);
        }
        db.prepare(
          `UPDATE cp_drills
           SET completed_count = MIN(target_count, ?),
               completed = CASE WHEN ? >= target_count THEN 1 ELSE 0 END
           WHERE id = 'cses-intro-sort'`
        ).run(csesSolved, csesSolved);
      }
    });

    tx();
    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("POST /api/onboarding error:", err);
    return NextResponse.json(
      { error: "Failed to save onboarding baseline" },
      { status: 400 }
    );
  }
}
