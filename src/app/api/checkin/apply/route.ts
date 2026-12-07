import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb } from "@/lib/db";
import type { RescheduleAction } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      reschedule_actions?: RescheduleAction[];
    };
    const actions = Array.isArray(body.reschedule_actions)
      ? body.reschedule_actions
      : [];

    const db = getDb();
    const updateStmt = db.prepare(
      "UPDATE tasks SET scheduled_date = ? WHERE id = ?"
    );

    const tx = db.transaction(() => {
      for (const act of actions) {
        if (!act.task_id || !act.to_date) continue;
        updateStmt.run(act.to_date, act.task_id);
      }
    });
    tx();

    const tasks = db
      .prepare("SELECT * FROM tasks ORDER BY scheduled_date ASC, id ASC LIMIT 60")
      .all();

    return NextResponse.json({
      applied_count: actions.length,
      tasks,
      snapshot: getDashboardSnapshot(),
    });
  } catch (err) {
    console.error("POST /api/checkin/apply error:", err);
    return NextResponse.json(
      { error: "Failed to apply reschedule actions" },
      { status: 400 }
    );
  }
}
