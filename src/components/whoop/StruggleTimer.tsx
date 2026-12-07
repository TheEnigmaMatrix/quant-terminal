"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";

interface StruggleTimerProps {
  label: string;
  minutes: number;
  accentColor?: string;
}

export function StruggleTimer({
  label,
  minutes,
  accentColor = "#00A8FF",
}: StruggleTimerProps) {
  const totalSec = minutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSec);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0A0E13] px-3 py-2">
      <div className="flex items-center gap-2">
        <Timer className="h-3.5 w-3.5" style={{ color: accentColor }} />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B98A8]">
          {label}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span
          className="font-mono text-xs font-bold tabular-nums"
          style={{ color: secondsLeft === 0 ? "#16E668" : "#F4F7FA" }}
        >
          {secondsLeft === 0 ? "UNLOCKED" : formatted}
        </span>
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="rounded-md border border-white/10 bg-white/5 p-1 text-white/80 transition hover:bg-white/10"
          title={running ? "Pause timer" : "Start blank-paper struggle timer"}
        >
          {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(totalSec);
          }}
          className="rounded-md border border-white/10 bg-white/5 p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
          title="Reset timer"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
