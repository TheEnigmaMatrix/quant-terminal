import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import type { TaskItem } from "@/lib/types";

function getExamMode(db: ReturnType<typeof getDb>): boolean {
  const row = db
    .prepare("SELECT value FROM settings WHERE key = 'exam_week_mode'")
    .get() as { value: string } | undefined;
  return row?.value === "1";
}

function applyExamQuotaScaling(tasks: TaskItem[], examMode: boolean): TaskItem[] {
  if (!examMode) return tasks;
  return tasks.map((t) => {
    if (t.pillar === "zetamac") {
      return { ...t, quota_label: "1 round (Exam Mode)" };
    }
    if (t.pillar === "prob") {
      return { ...t, quota_label: "1 prob (Exam Mode)" };
    }
    if (t.pillar === "cp") {
      return { ...t, quota_label: "1 problem (Exam Mode)" };
    }
    if (t.pillar === "project") {
      return { ...t, quota_label: "PAUSED (Exam Mode)" };
    }
    return t;
  });
}

export async function GET(request: Request) {
  await connection();
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const fromDate =
    searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const examMode = getExamMode(db);

  const tasks = db
    .prepare(
      "SELECT * FROM tasks WHERE scheduled_date >= ? ORDER BY scheduled_date ASC, id ASC LIMIT 60"
    )
    .all(fromDate) as TaskItem[];

  return NextResponse.json({
    exam_week_mode: examMode,
    tasks: applyExamQuotaScaling(tasks, examMode),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();
    const scheduled_date = String(
      body.scheduled_date ?? new Date().toISOString().slice(0, 10)
    );
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "title is required" }, { status: 400 });
    }
    const pillar = String(body.pillar ?? "cp");
    const quota_label = String(body.quota_label ?? "");
    const is_buffer_day = body.is_buffer_day ? 1 : 0;

    db.prepare(`
      INSERT INTO tasks (scheduled_date, title, pillar, quota_label, is_buffer_day, completed, completed_at)
      VALUES (?, ?, ?, ?, ?, 0, NULL)
    `).run(scheduled_date, title, pillar, quota_label, is_buffer_day);

    const examMode = getExamMode(db);
    const tasks = db
      .prepare("SELECT * FROM tasks ORDER BY scheduled_date ASC, id ASC LIMIT 60")
      .all() as TaskItem[];
    return NextResponse.json({
      exam_week_mode: examMode,
      tasks: applyExamQuotaScaling(tasks, examMode),
    });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json({ error: "Failed to create task" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const db = getDb();
    if (typeof body.completed === "boolean") {
      db.prepare(
        "UPDATE tasks SET completed = ?, completed_at = ? WHERE id = ?"
      ).run(body.completed ? 1 : 0, body.completed ? new Date().toISOString() : null, id);
    }
    if (typeof body.scheduled_date === "string") {
      db.prepare("UPDATE tasks SET scheduled_date = ? WHERE id = ?").run(
        body.scheduled_date,
        id
      );
    }

    const examMode = getExamMode(db);
    const tasks = db
      .prepare("SELECT * FROM tasks ORDER BY scheduled_date ASC, id ASC LIMIT 60")
      .all() as TaskItem[];

    return NextResponse.json({
      exam_week_mode: examMode,
      tasks: applyExamQuotaScaling(tasks, examMode),
    });
  } catch (err) {
    console.error("PATCH /api/tasks error:", err);
    return NextResponse.json({ error: "Failed to update task" }, { status: 400 });
  }
}
