"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Moon, ShieldCheck, X } from "lucide-react";
import { OPERATING_MODES } from "@/lib/roadmap-data";
import { computeDayMetrics } from "@/lib/whoop-engine";
import { playUiSound } from "@/lib/sound";
import type { DailyLog, OperatingMode } from "@/lib/types";

interface LogDayModalProps {
  open: boolean;
  onClose: () => void;
  today: DailyLog;
  overdueUpsolvesCount: number;
  yesterdayStrain: number;
  muted: boolean;
  onSave: (patch: Partial<DailyLog>) => Promise<void>;
}

export function LogDayModal({
  open,
  onClose,
  today,
  overdueUpsolvesCount,
  yesterdayStrain,
  muted,
  onSave,
}: LogDayModalProps) {
  const [draft, setDraft] = useState<DailyLog>(today);
  const [saving, setSaving] = useState(false);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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
      playUiSound("success", muted);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
        <motion.form
          onSubmit={handleSave}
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
                  Log Day — {draft.date}
                </h3>
                <p className="text-xs text-[#8B949E]">
                  Live WHOOP Preview:{" "}
                  <span className="font-mono font-bold" style={{ color: recColor }}>
                    {preview.recovery}% REC
                  </span>{" "}
                  •{" "}
                  <span className="font-mono font-bold text-[#00A8FF]">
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

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Operating Mode */}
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

            {/* Sleep */}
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

            {/* Focus & Stress */}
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
                    setDraft((d) => ({ ...d, focus_quality: Number(e.target.value) }))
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
                    setDraft((d) => ({ ...d, stress_level: Number(e.target.value) }))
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

            {/* Numeric Blocks */}
            {(
              [
                { key: "zetamac_rounds", label: "Zetamac 120s Rounds" },
                { key: "zetamac_best", label: "Best Zetamac Today" },
                { key: "green_book_ch124", label: "Green Book Ch 1/2/4" },
                { key: "green_book_ch567", label: "Green Book Ch 5/6/7" },
                { key: "cp_cses_solved", label: "CSES Solved" },
                { key: "cp_31_solved", label: "CP-31 Solved" },
                { key: "cp_atcoder_solved", label: "AtCoder ABC / Edu DP" },
                { key: "upsolves_done", label: "Upsolves Done" },
                { key: "project_hours", label: "Quant-ML Project (hrs)", step: 0.5 },
                { key: "applications_sent", label: "Outreach / Apps Sent" },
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

          {/* CGPA Protection Toggle + Notes */}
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
            placeholder="Daily reflection, CS229 proofs derived, or Mistake Log insights..."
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
              <Check className="h-4 w-4" />
              {saving ? "Saving..." : "Save Day Telemetry"}
            </button>
          </div>
        </motion.form>
      </div>
    </AnimatePresence>
  );
}
