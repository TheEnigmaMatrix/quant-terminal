"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import { MASTER_PHASES } from "@/lib/roadmap-data";
import { soundManager } from "@/lib/sounds";
import type { CodeforcesCache, DashboardSnapshot, UserBaseline } from "@/lib/types";

interface OnboardingGateProps {
  initialBaseline: UserBaseline | null;
  isRecalibrating?: boolean;
  onCancel?: () => void;
  onComplete: (snapshot: DashboardSnapshot) => void;
}

export function OnboardingGate({
  initialBaseline,
  isRecalibrating = false,
  onCancel,
  onComplete,
}: OnboardingGateProps) {
  const [cfHandle, setCfHandle] = useState(
    initialBaseline?.cf_handle ?? "enigmadreamer"
  );
  const [cfRating, setCfRating] = useState(initialBaseline?.cf_rating ?? 0);
  const [cfSolvedCount, setCfSolvedCount] = useState(
    initialBaseline?.cf_solved_count ?? 0
  );
  const [cfStatusText, setCfStatusText] = useState<string>("");
  const [verifyingCf, setVerifyingCf] = useState(false);

  const [zetamacBest, setZetamacBest] = useState(
    String(initialBaseline?.zetamac_best ?? 0)
  );
  const [greenBookSolved, setGreenBookSolved] = useState(
    String(initialBaseline?.green_book_solved ?? 0)
  );
  const [csesSolved, setCsesSolved] = useState(
    String(initialBaseline?.cses_solved ?? 0)
  );
  const [mlHours, setMlHours] = useState(
    String(initialBaseline?.ml_hours ?? 0)
  );
  const [theoryHours, setTheoryHours] = useState(
    String(initialBaseline?.theory_hours ?? 0)
  );
  const [currentPhase, setCurrentPhase] = useState(
    initialBaseline?.current_phase ?? MASTER_PHASES[0].name
  );
  const [submitting, setSubmitting] = useState(false);

  const verifyAndFetchCf = async () => {
    const clean = cfHandle.trim() || "enigmadreamer";
    setVerifyingCf(true);
    setCfStatusText("");
    try {
      const res = await fetch(
        `/api/codeforces?handle=${encodeURIComponent(clean)}&refresh=1`
      );
      if (!res.ok) {
        setCfStatusText("Could not reach Codeforces API; you can still save.");
        return;
      }
      const json = (await res.json()) as { data?: CodeforcesCache };
      if (json.data) {
        const solvedFromTags = json.data.tag_breakdown.reduce(
          (acc, t) => Math.max(acc, t.count),
          json.data.recent_submissions.filter((s) => s.verdict === "OK").length
        );
        setCfRating(json.data.rating);
        setCfSolvedCount(solvedFromTags);
        setCfStatusText(
          `Verified ${json.data.handle} (${json.data.rank_name}, rating ${json.data.rating})`
        );
        soundManager.play("task-complete");
      }
    } catch {
      setCfStatusText("Codeforces fetch failed; check connection.");
    } finally {
      setVerifyingCf(false);
    }
  };

  // Deterministic preview of true starting Quant Readiness
  const zetVal = Math.max(0, Number(zetamacBest) || 0);
  const gbVal = Math.max(0, Number(greenBookSolved) || 0);
  const csesVal = Math.max(0, Number(csesSolved) || 0);
  const mlVal = Math.max(0, Number(mlHours) || 0);
  const theoryVal = Math.max(0, Number(theoryHours) || 0);

  const previewReadiness = Math.min(
    100,
    Math.round(
      Math.min(100, (zetVal / 65) * 100) * 0.3 +
        Math.min(100, (gbVal / 120) * 100) * 0.25 +
        Math.min(100, (cfRating / 1650) * 100) * 0.25 +
        Math.min(100, ((csesVal + mlVal * 2 + theoryVal * 2) / 60) * 100) * 0.2
    )
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cf_handle: cfHandle.trim() || "enigmadreamer",
          cf_rating: cfRating,
          cf_solved_count: cfSolvedCount,
          zetamac_best: zetVal,
          green_book_solved: gbVal,
          cses_solved: csesVal,
          ml_hours: mlVal,
          theory_hours: theoryVal,
          current_phase: currentPhase,
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as DashboardSnapshot;
        soundManager.play("ring-closed");
        onComplete(updated);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090A] px-4 py-10 text-[#F4F7FA]">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="w-full max-w-2xl rounded-2xl border border-[#22262C] bg-[#121417] p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2229] pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#00A8FF] uppercase">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              WHOOP Performance Lab • Baseline Calibration
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
              {isRecalibrating
                ? "Recalibrate Starting Baseline"
                : "Calibrate Your Real Starting Numbers"}
            </h1>
            <p className="mt-1 text-sm text-[#8B949E]">
              Zero fake history or dummy streaks. Enter where you actually stand today—all
              readiness rings and radar axes compute strictly from these numbers.
            </p>
          </div>
          {isRecalibrating && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg p-2 text-[#8B949E] hover:bg-white/5 hover:text-white"
              aria-label="Cancel recalibration"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-6 space-y-5">
          {/* 1. Codeforces Handle + Verify & Fetch */}
          <div>
            <label className="whoop-label block">
              1. Codeforces Handle (Live Verification)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={cfHandle}
                onChange={(e) => setCfHandle(e.target.value)}
                placeholder="enigmadreamer"
                className="flex-1 rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#00A8FF]"
              />
              <button
                type="button"
                onClick={verifyAndFetchCf}
                disabled={verifyingCf}
                className="inline-flex items-center gap-2 rounded-xl border border-[#00A8FF]/40 bg-[#00A8FF]/15 px-4 py-2.5 text-xs font-bold text-[#00A8FF] transition hover:bg-[#00A8FF]/25 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${verifyingCf ? "animate-spin" : ""}`}
                />
                {verifyingCf ? "Fetching..." : "Verify & Fetch"}
              </button>
            </div>
            {cfStatusText && (
              <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-[#00E676]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {cfStatusText}
              </div>
            )}
          </div>

          {/* 2-5 Numeric Inputs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="whoop-label block">
                2. Current Zetamac Best (120s)
              </label>
              <input
                type="number"
                min={0}
                required
                value={zetamacBest}
                onChange={(e) => setZetamacBest(e.target.value)}
                placeholder="24"
                className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-2.5 font-mono text-base font-bold text-white tabular-nums outline-none focus:border-[#00A8FF]"
              />
            </div>

            <div>
              <label className="whoop-label block">
                3. Green Book Problems Solved
              </label>
              <input
                type="number"
                min={0}
                required
                value={greenBookSolved}
                onChange={(e) => setGreenBookSolved(e.target.value)}
                placeholder="0"
                className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-2.5 font-mono text-base font-bold text-white tabular-nums outline-none focus:border-[#00A8FF]"
              />
            </div>

            <div>
              <label className="whoop-label block">
                4. CSES Problems Solved
              </label>
              <input
                type="number"
                min={0}
                required
                value={csesSolved}
                onChange={(e) => setCsesSolved(e.target.value)}
                placeholder="0"
                className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-2.5 font-mono text-base font-bold text-white tabular-nums outline-none focus:border-[#00A8FF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="whoop-label block">5a. ML Hours</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={mlHours}
                  onChange={(e) => setMlHours(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-3 py-2.5 font-mono text-base font-bold text-white tabular-nums outline-none focus:border-[#00A8FF]"
                />
              </div>
              <div>
                <label className="whoop-label block">5b. Theory Hrs</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={theoryHours}
                  onChange={(e) => setTheoryHours(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-3 py-2.5 font-mono text-base font-bold text-white tabular-nums outline-none focus:border-[#00A8FF]"
                />
              </div>
            </div>
          </div>

          {/* 6. Current Roadmap Phase */}
          <div>
            <label className="whoop-label block">6. Current Roadmap Phase</label>
            <select
              value={currentPhase}
              onChange={(e) => setCurrentPhase(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-2.5 text-sm font-semibold text-white outline-none focus:border-[#00A8FF]"
            >
              {MASTER_PHASES.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.window})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#1E2229] pt-6">
          <div>
            <div className="whoop-label">Computed Starting Readiness</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-white tabular-nums">
              {previewReadiness}
              <span className="text-sm font-normal text-[#8B949E]"> / 100</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-6 py-3 text-sm font-extrabold text-[#08090A] transition hover:bg-[#2BF28A] disabled:opacity-60"
          >
            {submitting ? "Saving Baseline..." : "Lock Baseline & Enter Lab"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.form>
    </div>
  );
}
