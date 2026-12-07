import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { getDashboardSnapshot, getDb, getOrCreateTodayLog } from "@/lib/db";
import type { RescheduleAction, TaskItem } from "@/lib/types";

interface CheckinAiPayload {
  feedback: string[];
  reschedule_actions: RescheduleAction[];
}

function buildFallbackCheckin(
  todayTasks: TaskItem[],
  nextBufferDate: string,
  metrics: {
    zetamac_score: number;
    quant_solved: number;
    dsa_solved: number;
    ml_hours: number;
  }
): CheckinAiPayload {
  const unfinished = todayTasks.filter(
    (t) => t.completed === 0 && t.is_buffer_day === 0
  );
  const feedback: string[] = [
    metrics.zetamac_score >= 50
      ? `Zetamac ${metrics.zetamac_score} clears the Jan 50+ threshold—push custom hard ranges next.`
      : `Zetamac ${metrics.zetamac_score} is below 50+: do 3 crisp 120s sprints first thing tomorrow.`,
    metrics.quant_solved >= 4
      ? `Green Book quota (${metrics.quant_solved}) hit—log any tricky conditioning traps to Mistake Log.`
      : `Only ${metrics.quant_solved}/4 probability problems logged—enforce the 20-min blank-paper rule before reading solutions.`,
    unfinished.length > 0
      ? `${unfinished.length} task(s) unfinished today; shift non-core carryover onto Buffer Day (${nextBufferDate}) instead of piling debt.`
      : `All daily blocks cleared (${metrics.dsa_solved} CP, ${metrics.ml_hours}h ML)—protect 7.5h+ sleep for Green Recovery.`,
  ];

  const reschedule_actions: RescheduleAction[] = unfinished
    .slice(0, 3)
    .map((t) => ({
      task_id: t.id,
      task_title: t.title,
      from_date: t.scheduled_date,
      to_date: nextBufferDate,
      reason: "Shift unfinished daily task to next Buffer Day to avoid overload.",
    }));

  return { feedback, reschedule_actions };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const db = getDb();
    const todayLog = getOrCreateTodayLog(db);

    const zetamacScore = Number(
      body.zetamac_score ?? todayLog.zetamac_best ?? 0
    );
    const quantSolved = Number(
      body.quant_solved ??
        todayLog.green_book_ch124 + todayLog.green_book_ch567
    );
    const dsaSolved = Number(
      body.dsa_solved ??
        todayLog.cp_cses_solved +
          todayLog.cp_31_solved +
          todayLog.cp_atcoder_solved
    );
    const mlHours = Number(body.ml_hours ?? todayLog.project_hours ?? 0);
    const theoryHours = Number(
      body.theory_hours ?? Math.round((todayLog.review_mins / 60) * 10) / 10
    );
    const notes =
      typeof body.notes === "string" ? body.notes : todayLog.journal_notes;

    const nowIso = new Date().toISOString();
    const ch124 = Math.ceil(quantSolved / 2);
    const ch567 = Math.floor(quantSolved / 2);

    db.prepare(`
      UPDATE daily_logs
      SET zetamac_best = MAX(zetamac_best, ?),
          green_book_ch124 = ?,
          green_book_ch567 = ?,
          cp_31_solved = ?,
          project_hours = ?,
          review_mins = ?,
          journal_notes = ?,
          updated_at = ?
      WHERE date = ?
    `).run(
      zetamacScore,
      ch124,
      ch567,
      dsaSolved,
      mlHours,
      Math.round(theoryHours * 60),
      notes,
      nowIso,
      todayLog.date
    );

    const upcomingTasks = db
      .prepare(
        "SELECT * FROM tasks WHERE scheduled_date >= ? ORDER BY scheduled_date ASC, id ASC LIMIT 50"
      )
      .all(todayLog.date) as TaskItem[];

    const todayTasks = upcomingTasks.filter(
      (t) => t.scheduled_date === todayLog.date
    );
    const nextBuffer =
      upcomingTasks.find(
        (t) => t.is_buffer_day === 1 && t.scheduled_date > todayLog.date
      )?.scheduled_date ?? todayLog.date;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const fallback = buildFallbackCheckin(todayTasks, nextBuffer, {
        zetamac_score: zetamacScore,
        quant_solved: quantSolved,
        dsa_solved: dsaSolved,
        ml_hours: mlHours,
      });
      return NextResponse.json({
        mode: "local_heuristic",
        keyConfigured: false,
        ...fallback,
        snapshot: getDashboardSnapshot(),
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: JSON.stringify({
        date: todayLog.date,
        metrics: {
          zetamac_score: zetamacScore,
          quant_solved: quantSolved,
          dsa_solved: dsaSolved,
          ml_hours: mlHours,
          theory_hours: theoryHours,
          notes,
        },
        today_tasks: todayTasks,
        upcoming_7_days_tasks: upcomingTasks,
        next_buffer_date: nextBuffer,
      }),
      config: {
        systemInstruction:
          "You are a blunt, data-driven WHOOP Quant Performance Coach. Analyze today's planned vs completed tasks and metrics, return strictly 3 blunt actionable coaching bullets in `feedback`, and suggest `reschedule_actions` moving unfinished today_tasks onto `next_buffer_date` (never reschedule already completed tasks).",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedback: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            reschedule_actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task_id: { type: Type.INTEGER },
                  task_title: { type: Type.STRING },
                  from_date: { type: Type.STRING },
                  to_date: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: [
                  "task_id",
                  "task_title",
                  "from_date",
                  "to_date",
                  "reason",
                ],
              },
            },
          },
          required: ["feedback", "reschedule_actions"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as CheckinAiPayload;
    return NextResponse.json({
      mode: "gemini",
      keyConfigured: true,
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback.slice(0, 3) : [],
      reschedule_actions: Array.isArray(parsed.reschedule_actions)
        ? parsed.reschedule_actions
        : [],
      snapshot: getDashboardSnapshot(),
    });
  } catch (err) {
    console.error("POST /api/checkin error:", err);
    const snapshot = getDashboardSnapshot();
    const db = getDb();
    const todayTasks = db
      .prepare("SELECT * FROM tasks WHERE scheduled_date = ?")
      .all(snapshot.today.date) as TaskItem[];
    const fallback = buildFallbackCheckin(todayTasks, snapshot.today.date, {
      zetamac_score: snapshot.today.zetamac_best,
      quant_solved:
        snapshot.today.green_book_ch124 + snapshot.today.green_book_ch567,
      dsa_solved: snapshot.today.cp_cses_solved + snapshot.today.cp_31_solved,
      ml_hours: snapshot.today.project_hours,
    });
    return NextResponse.json({
      mode: "local_heuristic",
      keyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      errorNote: err instanceof Error ? err.message : "AI check-in fallback used",
      ...fallback,
      snapshot,
    });
  }
}
