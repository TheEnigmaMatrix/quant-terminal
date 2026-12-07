"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, CalendarArrowUp, Check, KeyRound, Send, Sparkles } from "lucide-react";
import { soundManager } from "@/lib/sounds";
import type { RescheduleAction } from "@/lib/types";

interface CoachResponse {
  mode: "gemini" | "local_heuristic";
  keyConfigured: boolean;
  model: string;
  reply: string;
  errorNote?: string;
}

interface CheckinResponse {
  mode: "gemini" | "local_heuristic";
  keyConfigured: boolean;
  feedback: string[];
  reschedule_actions: RescheduleAction[];
  errorNote?: string;
}

const QUICK_PROMPTS = [
  "Prescribe my exact focus for today's remaining strain budget",
  "Am I cleared to play live rated Codeforces yet?",
  "Audit my upcoming Hard Gate & 24h Mistake Log debt",
];

export function AiCoachPanel() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CoachResponse | null>(null);
  const [checkinData, setCheckinData] = useState<CheckinResponse | null>(null);
  const [appliedReschedule, setAppliedReschedule] = useState(false);

  const runCheckin = async () => {
    setLoading(true);
    setAppliedReschedule(false);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const json = (await res.json()) as CheckinResponse;
        setCheckinData(json);
        soundManager.play("day-logged");
      }
    } finally {
      setLoading(false);
    }
  };

  const applyReschedule = async () => {
    if (!checkinData?.reschedule_actions?.length) return;
    const res = await fetch("/api/checkin/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reschedule_actions: checkinData.reschedule_actions,
      }),
    });
    if (res.ok) {
      setAppliedReschedule(true);
      soundManager.play("task-complete");
    }
  };

  const askCoach = async (customPrompt?: string) => {
    const q = (customPrompt ?? prompt).trim();
    setLoading(true);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: q || undefined }),
      });
      const json = (await res.json()) as CoachResponse;
      setData(json);
      if (!customPrompt && q) setPrompt("");
    } catch {
      setData({
        mode: "local_heuristic",
        keyConfigured: false,
        model: "local-telemetry-engine",
        reply: "Unable to reach /api/coach right now. Check server logs.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="whoop-card rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22262C] bg-[#08090A] text-[#00A8FF]">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                WHOOP Quant Coach
              </h3>
              <span className="rounded-full border border-[#00A8FF]/30 bg-[#00A8FF]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#00A8FF]">
                {data?.mode === "gemini" ? "Gemini 4 Hydrogen" : "Telemetry Ready"}
              </span>
            </div>
            <p className="text-xs text-[#8B949E]">
              Calibrates daily blocks, CGPA safety & Hard Gates from live SQLite telemetry
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runCheckin}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A8FF]/40 bg-[#00A8FF]/15 px-3 py-2 text-xs font-bold text-[#00A8FF] transition hover:bg-[#00A8FF]/25 disabled:opacity-50"
          >
            <CalendarArrowUp className="h-3.5 w-3.5" />
            EOD Re-Scheduler
          </button>
          <button
            type="button"
            onClick={() => askCoach("")}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#07090C] transition hover:bg-white/90 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? "Analyzing..." : "Daily Brief"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => askCoach(qp)}
            disabled={loading}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-[#C4CED9] transition hover:border-[#00A8FF]/40 hover:bg-[#00A8FF]/10 hover:text-white"
          >
            {qp}
          </button>
        ))}
      </div>

      {checkinData && (
        <div className="mt-4 rounded-xl border border-[#00A8FF]/30 bg-[#08090A] p-4">
          <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#00A8FF]">
            <span>EOD Check-In & Re-Scheduler ({checkinData.mode})</span>
            {!checkinData.keyConfigured && (
              <span className="text-[#FFD60A]">Add GEMINI_API_KEY in .env.local</span>
            )}
          </div>
          <ul className="space-y-1.5 text-xs text-[#E2E8F0]">
            {checkinData.feedback.map((bullet, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono text-[#00A8FF]">•</span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
          {checkinData.reschedule_actions.length > 0 && (
            <div className="mt-3 border-t border-[#22262C] pt-3">
              <div className="mb-2 text-[11px] font-bold text-[#FFD60A]">
                Proposed Buffer Day Moves ({checkinData.reschedule_actions.length}):
              </div>
              <div className="space-y-1.5 text-[11px] text-[#C4CED9]">
                {checkinData.reschedule_actions.map((act) => (
                  <div
                    key={act.task_id}
                    className="rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5"
                  >
                    <strong className="text-white">{act.task_title}</strong>:{" "}
                    <span className="font-mono text-[#8B949E]">{act.from_date}</span> →{" "}
                    <span className="font-mono text-[#00E676]">{act.to_date}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={applyReschedule}
                disabled={appliedReschedule}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#00E676] px-3 py-1.5 text-xs font-bold text-[#08090A] disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {appliedReschedule
                  ? "Reschedule Applied to SQLite"
                  : "Apply Reschedule to Buffer Day"}
              </button>
            </div>
          )}
        </div>
      )}

      {data && (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#07090C]/90 p-4">
          <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#8B98A8]">
            <span>
              Engine:{" "}
              <span className="text-white">
                {data.mode === "gemini"
                  ? "Google GenAI (gemini-4-hydrogen)"
                  : "Local Telemetry Heuristic"}
              </span>
            </span>
            {!data.keyConfigured && (
              <span className="inline-flex items-center gap-1 text-[#FFD60A]">
                <KeyRound className="h-3 w-3" />
                Set GEMINI_API_KEY in .env.local
              </span>
            )}
          </div>
          {data.errorNote && (
            <div className="mb-2 rounded-lg border border-[#FFD60A]/30 bg-[#FFD60A]/10 px-3 py-1.5 text-[11px] text-[#FFD60A]">
              Gemini note: {data.errorNote}
            </div>
          )}
          <div className="whitespace-pre-line text-sm leading-relaxed text-[#E2E8F0]">
            {data.reply}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          askCoach();
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask WHOOP Coach (e.g., 'How should I balance quizzes and CP-31 tonight?')"
          className="flex-1 rounded-xl border border-white/10 bg-[#0A0E13] px-3.5 py-2.5 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#00A8FF]"
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#00A8FF] text-[#07090C] transition hover:bg-[#29B6FF] disabled:opacity-40"
          title="Send to Coach"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </motion.div>
  );
}
