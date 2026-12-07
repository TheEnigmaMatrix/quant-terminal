"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarArrowUp, Check, Moon, ShieldCheck, Sparkles, X } from "lucide-react";
import { OPERATING_MODES } from "@/lib/roadmap-data";
import { computeDayMetrics } from "@/lib/whoop-engine";
import { soundManager } from "@/lib/sounds";
import type {
  DailyLog,
  DashboardSnapshot,
  OperatingMode,
  RescheduleAction,
} from "@/lib/types";

interface LogDayModalProps {
  open: boolean;
  onClose: () => void;
  today: DailyLog;
  overdueUpsolvesCount: number;
  yesterdayStrain: number;
  onSave: (patch: Partial<DailyLog>) => Promise<void>;
  onSnapshotUpdate?: (snapshot: DashboardSnapshot) => void;
}

interface CheckinResult {
  mode: "gemini" | "local_heuristic";
  keyConfigured: boolean;
  feedback: string[];
  reschedule_actions: RescheduleAction[];
  snapshot?: DashboardSnapshot;
}

export function LogDayModal({
  open,
  onClose,
  today,
  overdueUpsolvesCount,
  yesterdayStrain,
  onSave,
  onSnapshotUpdate,
}: LogDayModalProps) {
  const [draft, setDraft] = useState<DailyLog>(today);
  const [saving, setSaving] = useState(false);
  const [checkinResult, setCheckinResult] = useState<CheckinResult | null>(
    null
  );
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  if (!open) return null;

  const preview = computeDayMetrics(draft, {
    yesterdayStrain,
    overdueUpsolvesCount,
  });

  const recColor =
    preview.recoveryZone === "green"
      ? "#00E676"
      : preview.recoveryZone === "yellow"
        ? "#FFD60A"
        : "#FF3B30";

  const quantSolved = draft.green_book_ch124 + draft.green_book_ch567;
  const dsaSolved =
    draft.cp_cses_solved + draft.cp_31_solved + draft.cp_atcoder_solved;
  const theoryHours = Math.round((draft.review_mins / 60) * 10) / 10;

  const handleSaveAndCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setApplied(false);
    try {
      await onSave({
        operating_mode: draft.operating_mode,
        sleep_hours: draft.sleep_hours,
        focus_quality: draft.focus_quality,
        stress_level: draft.stress_level,
        exam_week: draft.exam_week,
        cgpa_protected: draft.cgpa_protected,
        zetamac_rounds: draft.zetamac_rounds,
        zetamac_best: draft.zetamac_best,
        green_book_ch124: draft.green_book_ch124,
        green_book_ch567: draft.green_book_ch567,
        cp_cses_solved: draft.cp_cses_solved,
        cp_31_solved: draft.cp_31_solved,
        cp_atcoder_solved: draft.cp_atcoder_solved,
        upsolves_done: draft.upsolves_done,
        project_hours: draft.project_hours,
        applications_sent: draft.applications_sent,
        review_mins: draft.review_mins,
        journal_notes: draft.journal_notes,
      });

      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zetamac_score: draft.zetamac_best,
          quant_solved: quantSolved,
          dsa_solved: dsaSolved,
          ml_hours: draft.project_hours,
          theory_hours: theoryHours,
          notes: draft.journal_notes,
        }),
      });

      soundManager.play("day-logged");

      if (res.ok) {
        const json = (await res.json()) as CheckinResult;
        setCheckinResult(json);
        if (json.snapshot && onSnapshotUpdate) {
          onSnapshotUpdate(json.snapshot);
        }
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleApplyAdjustments = async () => {
    if (!checkinResult?.reschedule_actions?.length || applying) return;
    setApplying(true);
    try {
      const res = await fetch("/api/checkin/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reschedule_actions: checkinResult.reschedule_actions,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { snapshot?: DashboardSnapshot };
        if (json.snapshot && onSnapshotUpdate) {
          onSnapshotUpdate(json.snapshot);
        }
        setApplied(true);
        soundManager.play("task-complete");
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 280, damping: 26 }}
          className="whoop-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
        >
          <div className="flex items-center justify-between border-b border-[#22262C] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22262C] bg-[#08090A] text-[#00A8FF]">
                <Moon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                  End-of-Day Log & AI Check-In — {draft.date}
                </h3>
                <p className="text-xs text-[#8B949E]">
                  Live WHOOP Preview:{" "}
                  <span
                    className="font-mono font-bold tabular-nums"
                    style={{ color: recColor }}
                  >
                    {preview.recovery}% REC
                  </span>{" "}
                  •{" "}
                  <span className="font-mono font-bold text-[#00A8FF] tabular-nums">
                    {preview.strain.toFixed(1)} STRAIN
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#8B949E] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!checkinResult ? (
            <form onSubmit={handleSaveAndCheckin}>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5 sm:col-span-2">
                  <div className="whoop-label mb-2">Operating Mode</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(Object.keys(OPERATING_MODES) as OperatingMode[]).map((k) => {
                      const active = draft.operating_mode === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              operating_mode: k,
                              exam_week: k === "exam_maintenance" ? 1 : 0,
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                            active
                              ? k === "exam_maintenance"
                                ? "border-[#FFD60A] bg-[#FFD60A] text-[#08090A]"
                                : "border-white bg-white text-[#08090A]"
                              : "border-[#22262C] bg-[#121417] text-[#8B949E] hover:text-white"
                          }`}
                        >
                          {OPERATING_MODES[k].shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>Sleep Hours</span>
                    <span className="font-mono text-[#00A8FF] tabular-nums">
                      {draft.sleep_hours.toFixed(1)}h
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={10}
                    step={0.1}
                    value={draft.sleep_hours}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, sleep_hours: Number(e.target.value) }))
                    }
                    className="mt-2.5 w-full accent-[#00A8FF]"
                  />
                </div>

                <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>Focus (1–5) / Stress (1–5)</span>
                    <span className="font-mono text-[#00E676] tabular-nums">
                      {draft.focus_quality}/5 • {draft.stress_level}/5
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <select
                      value={draft.focus_quality}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          focus_quality: Number(e.target.value),
                        }))
                      }
                      className="flex-1 rounded-lg border border-[#22262C] bg-[#121417] px-2 py-1.5 font-mono text-xs text-white outline-none"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          Focus {n}
                        </option>
                      ))}
                    </select>
                    <select
                      value={draft.stress_level}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          stress_level: Number(e.target.value),
                        }))
                      }
                      className="flex-1 rounded-lg border border-[#22262C] bg-[#121417] px-2 py-1.5 font-mono text-xs text-white outline-none"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          Stress {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(
                  [
                    { key: "zetamac_best", label: "Zetamac High Score" },
                    { key: "zetamac_rounds", label: "Zetamac Rounds" },
                    { key: "green_book_ch124", label: "Quant Solved (Ch 1/2/4)" },
                    { key: "green_book_ch567", label: "Quant Solved (Ch 5/6/7)" },
                    { key: "cp_cses_solved", label: "DSA: CSES Solved" },
                    { key: "cp_31_solved", label: "DSA: CP-31 Solved" },
                    { key: "project_hours", label: "ML / Project (hrs)", step: 0.5 },
                    { key: "review_mins", label: "Theory / Review (mins)", step: 15 },
                  ] as const
                ).map((field) => (
                  <label
                    key={field.key}
                    className="flex items-center justify-between rounded-xl border border-[#22262C] bg-[#08090A] px-3.5 py-2.5"
                  >
                    <span className="text-xs font-semibold text-[#C4CED9]">
                      {field.label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={"step" in field ? field.step : 1}
                      value={draft[field.key]}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          [field.key]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-20 rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1 text-right font-mono text-sm font-bold text-white outline-none focus:border-[#00A8FF]"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-[#22262C] bg-[#08090A] px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <ShieldCheck className="h-4 w-4 text-[#00E676]" />
                  9.79 CGPA Protected Today
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      cgpa_protected: d.cgpa_protected === 1 ? 0 : 1,
                    }))
                  }
                  className={`rounded-lg px-3 py-1 font-mono text-xs font-bold ${
                    draft.cgpa_protected === 1
                      ? "bg-[#00E676]/20 text-[#00E676]"
                      : "bg-[#FF3B30]/20 text-[#FF3B30]"
                  }`}
                >
                  {draft.cgpa_protected === 1 ? "PROTECTED" : "AT RISK"}
                </button>
              </div>

              <textarea
                rows={3}
                value={draft.journal_notes}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, journal_notes: e.target.value }))
                }
                placeholder="End-of-day notes: CS229 proofs derived, CP bottlenecks, or Mistake Log insights..."
                className="mt-4 w-full rounded-xl border border-[#22262C] bg-[#08090A] p-3 text-xs text-white outline-none focus:border-[#00A8FF]"
              />

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#22262C] px-4 py-2 text-xs font-semibold text-[#8B949E] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-5 py-2 text-xs font-bold text-[#08090A] transition hover:bg-[#2BF28A] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {saving ? "Running AI Check-In..." : "Log Day & Run AI Check-In"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#00E676]/30 bg-[#00E676]/8 p-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#00E676]">
                  <span>
                    Day Logged • Coach Engine:{" "}
                    {checkinResult.mode === "gemini"
                      ? "Gemini 4 Hydrogen"
                      : "Local Telemetry"}
                  </span>
                  {!checkinResult.keyConfigured && (
                    <span className="text-[#FFD60A]">
                      Set GEMINI_API_KEY in .env.local
                    </span>
                  )}
                </div>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-white">
                  {checkinResult.feedback.map((bullet, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono font-bold text-[#00E676]">
                        0{idx + 1}.
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {checkinResult.reschedule_actions.length > 0 && (
                <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#FFD60A]">
                    <CalendarArrowUp className="h-4 w-4" />
                    Proposed Buffer Day Adjustments (
                    {checkinResult.reschedule_actions.length})
                  </div>
                  <div className="space-y-2">
                    {checkinResult.reschedule_actions.map((act) => (
                      <div
                        key={act.task_id}
                        className="rounded-lg border border-[#22262C] bg-[#121417] px-3 py-2 text-xs"
                      >
                        <div className="font-bold text-white">{act.task_title}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#8B949E]">
                          {act.from_date} →{" "}
                          <span className="text-[#00E676]">{act.to_date}</span> •{" "}
                          {act.reason}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyAdjustments}
                    disabled={applying || applied}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#00A8FF] px-4 py-2 text-xs font-bold text-[#08090A] transition hover:bg-[#33BAFF] disabled:opacity-60"
                  >
                    <Check className="h-4 w-4" />
                    {applied
                      ? "Adjustments Applied"
                      : applying
                        ? "Applying..."
                        : "Apply Adjustments"}
                  </button>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-white px-5 py-2 text-xs font-bold text-[#08090A]"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
