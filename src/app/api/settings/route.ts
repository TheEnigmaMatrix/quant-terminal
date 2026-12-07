import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb, getOrCreateTodayLog } from "@/lib/db";

const ALLOWED_SETTINGS = new Set([
  "cf_handle",
  "exam_week_mode",
  "buffer_interval_days",
]);

export async function GET() {
  await connection();
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as Array<{
    key: string;
    value: string;
  }>;
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value;
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();

    const upsert = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    for (const [k, v] of Object.entries(body)) {
      if (!ALLOWED_SETTINGS.has(k)) continue;
      const valStr = String(v);
      upsert.run(k, valStr);

      if (k === "exam_week_mode") {
        const isExam = valStr === "1" || valStr === "true";
        const today = getOrCreateTodayLog(db);
        db.prepare(
          "UPDATE daily_logs SET exam_week = ?, operating_mode = ?, updated_at = ? WHERE date = ?"
        ).run(
          isExam ? 1 : 0,
          isExam ? "exam_maintenance" : "normal_term",
          new Date().toISOString(),
          today.date
        );
      }
    }

    const rows = db.prepare("SELECT key, value FROM settings").all() as Array<{
      key: string;
      value: string;
    }>;
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("PATCH /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 400 }
    );
  }
}
