import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import type { CsesProblemItem } from "@/lib/types";

export async function GET() {
  await connection();
  const db = getDb();
  const problems = db
    .prepare("SELECT * FROM cses_problems ORDER BY id ASC")
    .all() as CsesProblemItem[];
  return NextResponse.json({ problems });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    const completed = body.completed ? 1 : 0;
    const db = getDb();
    db.prepare(
      "UPDATE cses_problems SET completed = ?, completed_at = ? WHERE id = ?"
    ).run(completed, completed ? new Date().toISOString() : null, id);

    const problems = db
      .prepare("SELECT * FROM cses_problems ORDER BY id ASC")
      .all() as CsesProblemItem[];
    return NextResponse.json({ problems });
  } catch (err) {
    console.error("PATCH /api/cses error:", err);
    return NextResponse.json(
      { error: "Failed to update CSES problem" },
      { status: 400 }
    );
  }
}
