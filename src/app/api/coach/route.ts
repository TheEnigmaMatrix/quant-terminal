import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getDashboardSnapshot } from "@/lib/db";
import { getActivePhase, OPERATING_MODES } from "@/lib/roadmap-data";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      prompt?: string;
    };
    const userPrompt = body.prompt?.trim();
    const snapshot = getDashboardSnapshot();
    const activePhase = getActivePhase(snapshot.today.date);
    const modeCfg = OPERATING_MODES[snapshot.today.operating_mode];

    const telemetrySummary = {
      date: snapshot.today.date,
      phase: activePhase.name,
      operating_mode: modeCfg.label,
      recovery_pct: snapshot.todayMetrics.recovery,
      recovery_zone: snapshot.todayMetrics.recoveryZone,
      strain: snapshot.todayMetrics.strain,
      target_strain_band: `${snapshot.todayMetrics.strainTargetMin}-${snapshot.todayMetrics.strainTargetMax}`,
      consistency_pct: snapshot.todayMetrics.consistency,
      today_blocks: {
        zetamac_rounds: snapshot.today.zetamac_rounds,
        zetamac_best: snapshot.today.zetamac_best,
        green_book_total:
          snapshot.today.green_book_ch124 + snapshot.today.green_book_ch567,
        cp_solved_today:
          snapshot.today.cp_cses_solved +
          snapshot.today.cp_31_solved +
          snapshot.today.cp_atcoder_solved,
        virtual_contests_today: snapshot.today.virtual_contests,
        upsolves_today: snapshot.today.upsolves_done,
        sleep_hours: snapshot.today.sleep_hours,
        exam_week: snapshot.today.exam_week === 1,
      },
      overdue_24h_upsolves: snapshot.overdueUpsolvesCount,
      redo_due_mistakes: snapshot.redoDueCount,
      signals: {
        cgpa: snapshot.signals.cgpa,
        cf_rating: snapshot.signals.current_cf_rating,
        virtual_contests_cleared: snapshot.signals.virtual_contests_cleared,
        zetamac_best_ever: snapshot.signals.zetamac_best_ever,
        worldquant_points: snapshot.signals.worldquant_points,
        applications_total: snapshot.applications.length,
        applications_sent: snapshot.applications.filter(
          (a) => a.status !== "target"
        ).length,
      },
      next_hard_gate:
        snapshot.gates.find((g) => g.status !== "passed") ?? snapshot.gates[0],
      weekly_hours: snapshot.weeklyHours,
    };

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      const fallbackText = buildLocalHeuristicCoachBrief(
        telemetrySummary,
        userPrompt
      );
      return NextResponse.json({
        mode: "local_heuristic",
        keyConfigured: false,
        model: "local-telemetry-engine",
        reply: fallbackText,
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `You are the WHOOP-style Quant & Competitive Programming Performance Coach inside "Quant Terminal" for a 2nd-year B.Tech CSE student at IIT Jodhpur (9.79 CGPA, IOQM/RMO) executing a strict Nov 2026 – Dec 2028 Quant Career Roadmap.

Style rules:
- Speak concisely like the WHOOP Coach: crisp physiological/cognitive readiness framing, data-backed numbers from their telemetry, zero fluff.
- Enforce the Non-Negotiable Operating Rules:
  1. Probability & Zetamac never stop.
  2. Protect 9.79 CGPA (drop to Exam-Week Maintenance Mode if Recovery is Red or exam_week is true; apply Overload Cut Priority: cut extra finance reading -> optional 3rd project -> CF above 1600).
  3. Problems over passive lectures (20-min Green Book Hard Struggle Rule; 35-min CP Rule).
  4. Honest quant engineering (no look-ahead bias, transaction costs, purged walk-forward splits).
  5. 24-hour Mistake Log upsolve rule.
  6. Never play live rated CF until 40-problem pre-calibration drill + 3 virtual contests (~1350+) are cleared.
- Format your response with clean short sections or bullet points (max ~180 words unless asked for a detailed plan).`;

    const promptText = userPrompt
      ? `Current Telemetry:\n${JSON.stringify(telemetrySummary, null, 2)}\n\nAthlete Question: ${userPrompt}`
      : `Current Telemetry:\n${JSON.stringify(telemetrySummary, null, 2)}\n\nGive a sharp WHOOP Daily Coaching Brief: (1) Recovery & Readiness call, (2) Optimal Strain prescription for today's 3 blocks, and (3) Top bottleneck / Hard Gate priority right now.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: promptText,
      config: {
        systemInstruction,
        temperature: 0.4,
      },
    });

    return NextResponse.json({
      mode: "gemini",
      keyConfigured: true,
      model: "gemini-4-hydrogen",
      reply: response.text ?? "No response returned from Gemini.",
    });
  } catch (err) {
    console.error("POST /api/coach error:", err);
    const snapshot = getDashboardSnapshot();
    const activePhase = getActivePhase(snapshot.today.date);
    const fallback = buildLocalHeuristicCoachBrief(
      {
        recovery_pct: snapshot.todayMetrics.recovery,
        recovery_zone: snapshot.todayMetrics.recoveryZone,
        strain: snapshot.todayMetrics.strain,
        target_strain_band: `${snapshot.todayMetrics.strainTargetMin}-${snapshot.todayMetrics.strainTargetMax}`,
        overdue_24h_upsolves: snapshot.overdueUpsolvesCount,
        phase: activePhase.name,
        next_hard_gate:
          snapshot.gates.find((g) => g.status !== "passed") ?? snapshot.gates[0],
        today_blocks: {
          zetamac_rounds: snapshot.today.zetamac_rounds,
          green_book_total:
            snapshot.today.green_book_ch124 + snapshot.today.green_book_ch567,
          cp_solved_today:
            snapshot.today.cp_cses_solved +
            snapshot.today.cp_31_solved +
            snapshot.today.cp_atcoder_solved,
        },
      },
      undefined
    );

    return NextResponse.json({
      mode: "local_heuristic",
      keyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: "local-telemetry-engine",
      errorNote:
        err instanceof Error ? err.message : "Gemini request failed; using local telemetry brief.",
      reply: fallback,
    });
  }
}

function buildLocalHeuristicCoachBrief(
  t: {
    recovery_pct: number;
    recovery_zone: string;
    strain: number;
    target_strain_band: string;
    overdue_24h_upsolves: number;
    phase: string;
    next_hard_gate?: { gate_date: string; title: string; mandatory_criteria: string };
    today_blocks: {
      zetamac_rounds: number;
      green_book_total: number;
      cp_solved_today: number;
    };
  },
  userPrompt?: string
): string {
  const zoneLine =
    t.recovery_zone === "green"
      ? `GREEN RECOVERY (${t.recovery_pct}%): Nervous system & focus are primed for peak quant strain (${t.target_strain_band}). Push hard 20-min blank-paper struggles on Green Book & 35-min CP problems.`
      : t.recovery_zone === "yellow"
        ? `YELLOW RECOVERY (${t.recovery_pct}%): Moderate readiness. Hit your core 3-block baseline (${t.target_strain_band} strain) without overreaching on optional finance reading.`
        : `RED RECOVERY (${t.recovery_pct}%): Protect your 9.79 CGPA! Trigger Overload Cut Priority immediately — keep only 1 Zetamac, 1 Probability problem, and 1 CP problem.`;

  const gapParts: string[] = [];
  if (t.today_blocks.zetamac_rounds < 3) {
    gapParts.push(`${3 - t.today_blocks.zetamac_rounds} more Zetamac 120s round(s)`);
  }
  if (t.today_blocks.green_book_total < 4) {
    gapParts.push(`${4 - t.today_blocks.green_book_total} Green Book problem(s)`);
  }
  if (t.today_blocks.cp_solved_today < 3) {
    gapParts.push(`${3 - t.today_blocks.cp_solved_today} CP-31/CSES drill(s)`);
  }
  if (t.overdue_24h_upsolves > 0) {
    gapParts.push(`clear ${t.overdue_24h_upsolves} overdue >24h Mistake Log upsolve(s)`);
  }

  const gateLine = t.next_hard_gate
    ? `Next Hard Gate (${t.next_hard_gate.gate_date} — ${t.next_hard_gate.title}): ${t.next_hard_gate.mandatory_criteria}`
    : "";

  const promptAck = userPrompt
    ? `Query noted ("${userPrompt.slice(0, 60)}${userPrompt.length > 60 ? "..." : ""}"). `
    : "";

  return [
    `${promptAck}${zoneLine}`,
    gapParts.length > 0
      ? `Today's Strain is ${t.strain}/21.0. To close your optimal band: ${gapParts.join(", ")}.`
      : `Today's Strain (${t.strain}/21.0) hits all core blocks — lock in sleep >= 7.5h for tomorrow's recovery.`,
    gateLine,
    `[Add GEMINI_API_KEY in .env.local to unlock live Gemini 4 Hydrogen AI coaching.]`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
