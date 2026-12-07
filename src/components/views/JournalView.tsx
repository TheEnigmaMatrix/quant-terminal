"use client";

import { useState } from "react";
import { Check, Moon, ShieldCheck, Sparkles } from "lucide-react";
import { OVERLOAD_CUT_PRIORITY } from "@/lib/roadmap-data";
import type { DailyLog, DashboardSnapshot } from "@/lib/types";

interface JournalViewProps {
  snapshot: DashboardSnapshot;
  onUpdateDailyLog: (patch: Partial<DailyLog>) => Promise<void>;
}

export function JournalView({ snapshot, onUpdateDailyLog }: JournalViewProps) {
  const { today, todayMetrics } = snapshot;
  const [notes, setNotes] = useState(today.journal_notes);
  const [savedNotes, setSavedNotes] = useState(false);

  const saveNotes = async () => {
    await onUpdateDailyLog({ journal_notes: notes });
    setSavedNotes(true);
    setTimeout(() => setSavedNotes(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="whoop-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#8B5CF6]">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <div className="whoop-label">WHOOP Daily Check-In</div>
              <h2 className="text-base font-bold text-white">
                Recovery Calibration & 9.79 CGPA Guardrail
              </h2>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0A0E13] px-4 py-2 text-right">
            <div className="whoop-label">Live Computed Recovery</div>
            <div
              className="font-mono text-2xl font-extrabold"
              style={{
                color:
                  todayMetrics.recoveryZone === "green"
                    ? "#16E668"
                    : todayMetrics.recoveryZone === "yellow"
                      ? "#FFD60A"
                      : "#FF3B30",
              }}
            >
              {todayMetrics.recovery}%
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Sleep Slider */}
          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Sleep Duration (Target: 7.5–8.0h)</span>
              <span className="font-mono text-base text-[#00A8FF]">
                {today.sleep_hours.toFixed(1)}h
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={10}
              step={0.1}
              value={today.sleep_hours}
              onChange={(e) =>
                onUpdateDailyLog({ sleep_hours: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#00A8FF]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-[#8B98A8]">
              <span>4.0h (Red)</span>
              <span>7.5h (Baseline)</span>
              <span>10.0h</span>
            </div>
          </div>

          {/* Focus Quality */}
          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Blank-Paper Focus Quality (1–5)</span>
              <span className="font-mono text-base text-[#16E668]">
                {today.focus_quality}/5
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onUpdateDailyLog({ focus_quality: n })}
                  className={`flex-1 rounded-lg py-2 font-mono text-xs font-bold transition ${
                    today.focus_quality === n
                      ? "bg-[#16E668] text-[#07090C]"
                      : "border border-white/10 bg-[#10151C] text-[#8B98A8] hover:text-white"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Academic / Contest Stress */}
          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Coursework & Exam Stress (1 = Calm, 5 = Peak)</span>
              <span className="font-mono text-base text-[#FFD60A]">
                {today.stress_level}/5
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onUpdateDailyLog({ stress_level: n })}
                  className={`flex-1 rounded-lg py-2 font-mono text-xs font-bold transition ${
                    today.stress_level === n
                      ? n >= 4
                        ? "bg-[#FF3B30] text-white"
                        : "bg-[#FFD60A] text-[#07090C]"
                      : "border border-white/10 bg-[#10151C] text-[#8B98A8] hover:text-white"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* CGPA & Exam-Week Maintenance Switches */}
          <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/8 bg-[#0A0E13] p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">
                  Exam-Week Maintenance Mode
                </div>
                <div className="text-[11px] text-[#8B98A8]">
                  Drops load to 1 Zetamac + 1 Prob + 1 CP/day
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateDailyLog({
                    exam_week: today.exam_week === 1 ? 0 : 1,
                    operating_mode:
                      today.exam_week === 1 ? "normal_term" : "exam_maintenance",
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  today.exam_week === 1
                    ? "bg-[#FFD60A] text-[#07090C]"
                    : "border border-white/15 bg-white/5 text-[#8B98A8]"
                }`}
              >
                {today.exam_week === 1 ? "ACTIVE" : "OFF"}
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-white/8 pt-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#16E668]" />
                <span className="text-xs font-bold text-white">
                  9.79 CGPA Coursework Protected Today
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateDailyLog({
                    cgpa_protected: today.cgpa_protected === 1 ? 0 : 1,
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  today.cgpa_protected === 1
                    ? "bg-[#16E668]/20 text-[#16E668]"
                    : "bg-[#FF3B30]/20 text-[#FF3B30]"
                }`}
              >
                {today.cgpa_protected === 1 ? "YES" : "AT RISK"}
              </button>
            </div>
          </div>
        </div>

        {/* Journal Notes */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="whoop-label">Daily Reflection & Audit Notes</span>
            <button
              type="button"
              onClick={saveNotes}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#07090C] transition hover:bg-white/90"
            >
              <Check className="h-3.5 w-3.5" />
              {savedNotes ? "Saved to SQLite" : "Save Journal"}
            </button>
          </div>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record derivations mastered on blank paper, contest lessons, or coursework priorities..."
            className="w-full rounded-xl border border-white/10 bg-[#0A0E13] p-3.5 text-xs leading-relaxed text-white outline-none focus:border-[#00A8FF]"
          />
        </div>
      </div>

      {/* Overload Cut Priority Reference */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#FFD60A]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Non-Negotiable Overload Cut Priority (Page 3)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {OVERLOAD_CUT_PRIORITY.map((rule, idx) => (
            <div
              key={rule}
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                idx === 3
                  ? "border-[#16E668]/30 bg-[#16E668]/10 font-semibold text-[#D6FFE6]"
                  : "border-white/8 bg-[#0A0E13] text-[#C4CED9]"
              }`}
            >
              {rule}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
