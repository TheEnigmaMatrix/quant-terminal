import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb } from "@/lib/db";

const ALLOWED_SIGNAL_FIELDS = new Set([
  "current_cf_rating",
  "target_cf_rating",
  "virtual_contests_cleared",
  "zetamac_baseline",
  "zetamac_best_ever",
  "worldquant_points",
  "worldquant_status",
  "imc_prosperity_rank",
  "kaggle_medal_status",
  "cgpa",
  "mocks_completed",
  "backtester_status",
  "timeseries_status",
  "options_pricer_status",
]);

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();
    const nowIso = new Date().toISOString();

    if (body.type === "checklist") {
      const id = String(body.id ?? "");
      const completed = body.completed ? 1 : 0;
      db.prepare(
        `UPDATE checklist_items SET completed = ?, completed_at = ? WHERE id = ?`
      ).run(completed, completed ? nowIso : null, id);
    } else if (body.type === "gate") {
      const id = String(body.id ?? "");
      const status = String(body.status ?? "upcoming");
      const notes = typeof body.notes === "string" ? body.notes : undefined;
      if (notes !== undefined) {
        db.prepare(
          `UPDATE hard_gates SET status = ?, notes = ? WHERE id = ?`
        ).run(status, notes, id);
      } else {
        db.prepare(`UPDATE hard_gates SET status = ? WHERE id = ?`).run(
          status,
          id
        );
      }
    } else if (body.type === "signals" && body.signals && typeof body.signals === "object") {
      const updates: string[] = [];
      const params: Record<string, unknown> = { updated_at: nowIso };
      for (const [key, value] of Object.entries(
        body.signals as Record<string, unknown>
      )) {
        if (!ALLOWED_SIGNAL_FIELDS.has(key)) continue;
        updates.push(`${key} = @${key}`);
        params[key] = value;
      }
      if (updates.length > 0) {
        updates.push("updated_at = @updated_at");
        db.prepare(
          `UPDATE quant_signals SET ${updates.join(", ")} WHERE id = 1`
        ).run(params);
      }
    }

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("PATCH /api/roadmap error:", err);
    return NextResponse.json(
      { error: "Failed to update roadmap entity" },
      { status: 400 }
    );
  }
}
