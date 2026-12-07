import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDashboardSnapshot, getDb } from "@/lib/db";

function flag14DayRedoDue(db: ReturnType<typeof getDb>) {
  const cutoffIso = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const todayIso = new Date().toISOString().slice(0, 10);
  db.prepare(`
    UPDATE mistakes
    SET status = 'redo_due'
    WHERE status IN ('pending', 'upsolved')
      AND (created_at <= ? OR (redo_due_date IS NOT NULL AND redo_due_date <= ?))
  `).run(cutoffIso, todayIso);
}

export async function GET() {
  await connection();
  const db = getDb();
  flag14DayRedoDue(db);
  const mistakes = db
    .prepare("SELECT * FROM mistakes ORDER BY created_at DESC")
    .all();
  return NextResponse.json({ mistakes });
}

function addDaysIso(days: number): string {
  const dt = new Date(Date.now() + days * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();
    flag14DayRedoDue(db);

    const problem_title = String(body.problem_title ?? "").trim();
    if (!problem_title) {
      return NextResponse.json(
        { error: "problem_title is required" },
        { status: 400 }
      );
    }

    db.prepare(`
      INSERT INTO mistakes (
        created_at, problem_title, source, category, root_cause, pattern, fix_note, status, upsolved_at, redo_due_date
      ) VALUES (
        @created_at, @problem_title, @source, @category, @root_cause, @pattern, @fix_note, 'pending', NULL, @redo_due_date
      )
    `).run({
      created_at: new Date().toISOString(),
      problem_title,
      source: String(body.source ?? "Custom"),
      category: String(body.category ?? "CP"),
      root_cause: String(body.root_cause ?? ""),
      pattern: String(body.pattern ?? ""),
      fix_note: String(body.fix_note ?? ""),
      redo_due_date: addDaysIso(14),
    });

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("POST /api/mistakes error:", err);
    return NextResponse.json(
      { error: "Failed to create mistake entry" },
      { status: 400 }
    );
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
    flag14DayRedoDue(db);
    const status = typeof body.status === "string" ? body.status : undefined;
    const fix_note = typeof body.fix_note === "string" ? body.fix_note : undefined;
    const upsolvedAt =
      status === "upsolved" || status === "mastered"
        ? new Date().toISOString()
        : null;

    if (status && fix_note !== undefined) {
      db.prepare(
        `UPDATE mistakes SET status = ?, fix_note = ?, upsolved_at = COALESCE(?, upsolved_at) WHERE id = ?`
      ).run(status, fix_note, upsolvedAt, id);
    } else if (status) {
      db.prepare(
        `UPDATE mistakes SET status = ?, upsolved_at = COALESCE(?, upsolved_at) WHERE id = ?`
      ).run(status, upsolvedAt, id);
    } else if (fix_note !== undefined) {
      db.prepare(`UPDATE mistakes SET fix_note = ? WHERE id = ?`).run(
        fix_note,
        id
      );
    }

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("PATCH /api/mistakes error:", err);
    return NextResponse.json(
      { error: "Failed to update mistake" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    const db = getDb();
    flag14DayRedoDue(db);
    db.prepare("DELETE FROM mistakes WHERE id = ?").run(id);
    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("DELETE /api/mistakes error:", err);
    return NextResponse.json(
      { error: "Failed to delete mistake" },
      { status: 400 }
    );
  }
}
