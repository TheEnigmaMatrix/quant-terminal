import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb, getOrCreateTodayLog } from "@/lib/db";

const ALLOWED_FIELDS = new Set([
  "operating_mode",
  "zetamac_rounds",
  "zetamac_best",
  "mental_math_mins",
  "green_book_ch124",
  "green_book_ch567",
  "other_prob_problems",
  "cp_cses_solved",
  "cp_31_solved",
  "cp_atcoder_solved",
  "cp_cf_rating",
  "virtual_contests",
  "live_contests",
  "upsolves_done",
  "project_hours",
  "applications_sent",
  "review_mins",
  "sleep_hours",
  "focus_quality",
  "stress_level",
  "exam_week",
  "cgpa_protected",
  "journal_notes",
]);

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();
    const todayLog = getOrCreateTodayLog(
      db,
      typeof body.date === "string" ? body.date : undefined
    );

    const updates: string[] = [];
    const params: Record<string, unknown> = {
      date: todayLog.date,
      updated_at: new Date().toISOString(),
    };

    for (const [key, value] of Object.entries(body)) {
      if (!ALLOWED_FIELDS.has(key)) continue;
      updates.push(`${key} = @${key}`);
      params[key] = value;
    }

    if (updates.length > 0) {
      updates.push("updated_at = @updated_at");
      db.prepare(
        `UPDATE daily_logs SET ${updates.join(", ")} WHERE date = @date`
      ).run(params);

      // Sync Zetamac best ever & CF rating into quant_signals if improved
      if (typeof body.zetamac_best === "number") {
        db.prepare(
          `UPDATE quant_signals SET zetamac_best_ever = MAX(zetamac_best_ever, ?), updated_at = ? WHERE id = 1`
        ).run(body.zetamac_best, new Date().toISOString());
      }
      if (typeof body.cp_cf_rating === "number" && body.cp_cf_rating > 0) {
        db.prepare(
          `UPDATE quant_signals SET current_cf_rating = ?, updated_at = ? WHERE id = 1`
        ).run(body.cp_cf_rating, new Date().toISOString());
      }
    }

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("PATCH /api/daily-log error:", err);
    return NextResponse.json(
      { error: "Failed to update daily log" },
      { status: 400 }
    );
  }
}
