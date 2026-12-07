import { NextResponse } from "next/server";
import { getDashboardSnapshot, getDb } from "@/lib/db";

function addDaysIso(days: number): string {
  const dt = new Date(Date.now() + days * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const company = String(body.company ?? "").trim();
    const role = String(body.role ?? "").trim();
    if (!company || !role) {
      return NextResponse.json(
        { error: "company and role are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const status = String(body.status ?? "target");
    const todayIso = new Date().toISOString().slice(0, 10);
    const dateApplied =
      body.date_applied && String(body.date_applied).trim()
        ? String(body.date_applied)
        : status === "applied"
          ? todayIso
          : null;
    const followUpDate =
      body.follow_up_date && String(body.follow_up_date).trim()
        ? String(body.follow_up_date)
        : status === "applied"
          ? addDaysIso(8)
          : null;

    db.prepare(`
      INSERT INTO applications (
        company, role, channel, contact_name, contact_info, date_applied, follow_up_date, status, notes, updated_at
      ) VALUES (
        @company, @role, @channel, @contact_name, @contact_info, @date_applied, @follow_up_date, @status, @notes, @updated_at
      )
    `).run({
      company,
      role,
      channel: String(body.channel ?? "cold_email"),
      contact_name: String(body.contact_name ?? ""),
      contact_info: String(body.contact_info ?? ""),
      date_applied: dateApplied,
      follow_up_date: followUpDate,
      status,
      notes: String(body.notes ?? ""),
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json(
      { error: "Failed to add application" },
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
    const existing = db
      .prepare("SELECT * FROM applications WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const nextStatus =
      typeof body.status === "string" ? body.status : String(existing.status);
    const todayIso = new Date().toISOString().slice(0, 10);

    let dateApplied = existing.date_applied as string | null;
    let followUpDate = existing.follow_up_date as string | null;
    if (nextStatus === "applied" && !dateApplied) {
      dateApplied = todayIso;
      followUpDate = followUpDate ?? addDaysIso(8);
    }

    const notes =
      typeof body.notes === "string" ? body.notes : String(existing.notes ?? "");

    db.prepare(`
      UPDATE applications
      SET status = ?, date_applied = ?, follow_up_date = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextStatus,
      dateApplied,
      followUpDate,
      notes,
      new Date().toISOString(),
      id
    );

    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("PATCH /api/applications error:", err);
    return NextResponse.json(
      { error: "Failed to update application" },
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
    db.prepare("DELETE FROM applications WHERE id = ?").run(id);
    return NextResponse.json(getDashboardSnapshot());
  } catch (err) {
    console.error("DELETE /api/applications error:", err);
    return NextResponse.json(
      { error: "Failed to delete application" },
      { status: 400 }
    );
  }
}
