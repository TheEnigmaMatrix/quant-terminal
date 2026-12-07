"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, KeyRound, Send, Sparkles } from "lucide-react";

interface CoachResponse {
  mode: "gemini" | "local_heuristic";
  keyConfigured: boolean;
  model: string;
  reply: string;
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
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00A8FF]/25 to-[#8B5CF6]/25 text-[#00A8FF] ring-1 ring-white/10">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                WHOOP Quant Coach
              </h3>
              <span className="rounded-full border border-[#00A8FF]/30 bg-[#00A8FF]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00A8FF]">
                {data?.mode === "gemini" ? "Gemini 4 Hydrogen" : "Ready"}
              </span>
            </div>
            <p className="text-xs text-[#8B98A8]">
              Calibrates daily blocks, CGPA safety & Hard Gates from live SQLite telemetry
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => askCoach("")}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#07090C] transition hover:bg-white/90 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {loading ? "Analyzing..." : "Generate Daily Brief"}
        </button>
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
