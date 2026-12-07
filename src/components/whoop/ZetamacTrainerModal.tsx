"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Flame, Play, RotateCcw, X, Zap } from "lucide-react";
import { playUiSound } from "@/lib/sound";

interface Problem {
  prompt: string;
  answer: number;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateZetamacProblem(): Problem {
  const op = randInt(0, 3);
  if (op === 0) {
    // Addition: (2..100) + (2..100)
    const a = randInt(2, 100);
    const b = randInt(2, 100);
    return { prompt: `${a} + ${b}`, answer: a + b };
  }
  if (op === 1) {
    // Subtraction: inverse of addition
    const a = randInt(2, 100);
    const b = randInt(2, 100);
    return { prompt: `${a + b} − ${a}`, answer: b };
  }
  if (op === 2) {
    // Multiplication: (2..12) * (2..100)
    const a = randInt(2, 12);
    const b = randInt(2, 100);
    return { prompt: `${a} × ${b}`, answer: a * b };
  }
  // Division: inverse of multiplication
  const a = randInt(2, 12);
  const b = randInt(2, 100);
  return { prompt: `${a * b} ÷ ${a}`, answer: b };
}

interface ZetamacTrainerModalProps {
  open: boolean;
  onClose: () => void;
  bestEver: number;
  muted?: boolean;
  onSaveSession: (payload: {
    score: number;
    correct_count: number;
    accuracy: number;
    duration_sec: number;
  }) => Promise<void>;
}

export function ZetamacTrainerModal({
  open,
  onClose,
  bestEver,
  muted = false,
  onSaveSession,
}: ZetamacTrainerModalProps) {
  const [phase, setPhase] = useState<"ready" | "running" | "finished">("ready");
  const [durationSec, setDurationSec] = useState<number>(120);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const [problem, setProblem] = useState<Problem>(() => generateZetamacProblem());
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const finishedScoreRef = useRef({ score: 0, attempts: 0 });

  useEffect(() => {
    finishedScoreRef.current = { score, attempts };
  }, [score, attempts]);

  const startRound = useCallback((dur: number) => {
    setDurationSec(dur);
    setSecondsLeft(dur);
    setScore(0);
    setAttempts(0);
    setInput("");
    setSaved(false);
    setProblem(generateZetamacProblem());
    setPhase("running");
    setTimeout(() => inputRef.current?.focus(), 40);
  }, []);

  const handleClose = () => {
    setPhase("ready");
    onClose();
  };

  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhase("finished");
          playUiSound("success", muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, muted]);

  const handleSave = async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      const { score: s, attempts: a } = finishedScoreRef.current;
      const accuracy = a > 0 ? Math.min(100, Math.round((s / a) * 100)) : 100;
      await onSaveSession({
        score: s,
        correct_count: s,
        accuracy,
        duration_sec: durationSec,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (val: string) => {
    const cleaned = val.replace(/[^0-9-]/g, "");
    setInput(cleaned);
    if (cleaned !== "" && Number(cleaned) === problem.answer) {
      playUiSound("tick", muted);
      setScore((s) => s + 1);
      setAttempts((a) => a + 1);
      setInput("");
      setProblem(generateZetamacProblem());
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className="whoop-card relative w-full max-w-lg rounded-2xl p-6"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A8FF]/15 text-[#00A8FF]">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                  Zetamac Arithmetic Sprint
                </h3>
                <p className="text-xs text-[#8B98A8]">
                  Block 1 Warm-Up • Best Ever: {bestEver} • Target: 50+ (Jan) / 65+ (Spring)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg p-1.5 text-[#8B98A8] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {phase === "ready" && (
            <div className="py-8 text-center">
              <p className="mx-auto max-w-sm text-sm text-[#C4CED9]">
                Standard Zetamac rules: Addition (2–100), Multiplication (2–12 × 2–100),
                and their inverses. Answers submit automatically as soon as digits match.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startRound(120)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00A8FF] px-5 py-3 text-sm font-bold text-[#07090C] transition hover:bg-[#29B6FF]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start 120s Default
                </button>
                <button
                  type="button"
                  onClick={() => startRound(60)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Quick 60s
                </button>
              </div>
            </div>
          )}

          {phase === "running" && (
            <div className="py-6">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-[#8B98A8]">
                  Time Left:{" "}
                  <span className="font-mono text-base text-[#00A8FF] tabular-nums">
                    {secondsLeft}s
                  </span>
                </span>
                <span className="text-[#8B98A8]">
                  Score:{" "}
                  <span className="font-mono text-base text-[#16E668] tabular-nums">
                    {score}
                  </span>
                </span>
              </div>

              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#07090C] py-10">
                <div className="font-mono text-4xl font-extrabold tracking-tight text-white tabular-nums">
                  {problem.prompt} = ?
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Type answer..."
                  className="mt-6 w-48 rounded-xl border border-[#00A8FF]/40 bg-[#10151C] px-4 py-3 text-center font-mono text-2xl font-bold text-white outline-none focus:border-[#00A8FF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setAttempts((a) => a + 1);
                    setInput("");
                    setProblem(generateZetamacProblem());
                    inputRef.current?.focus();
                  }}
                  className="mt-3 text-xs text-[#8B98A8] underline-offset-2 hover:text-white hover:underline"
                >
                  Skip problem
                </button>
              </div>
            </div>
          )}

          {phase === "finished" && (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16E668]/15 text-[#16E668]">
                <Flame className="h-7 w-7" />
              </div>
              <div className="mt-4 whoop-label">Sprint Complete ({durationSec}s)</div>
              <div className="mt-1 font-mono text-5xl font-black text-white tabular-nums">
                {score}
              </div>
              <p className="mt-2 text-xs text-[#8B98A8]">
                {score > bestEver
                  ? `NEW PERSONAL RECORD! Beat previous best of ${bestEver}.`
                  : `Personal best remains ${bestEver}. Keep pushing toward 50+ / 65+.`}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || saved}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16E668] px-5 py-2.5 text-sm font-bold text-[#07090C] transition hover:bg-[#2BF27A] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saved ? "Logged to SQLite" : saving ? "Saving..." : "Log Round to Today"}
                </button>
                <button
                  type="button"
                  onClick={() => startRound(durationSec)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
