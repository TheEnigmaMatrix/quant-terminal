"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Briefcase,
  Calculator,
  Code2,
  ExternalLink,
  Flame,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Target,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getActivePhase, OPERATING_MODES } from "@/lib/roadmap-data";
import { soundManager } from "@/lib/sounds";
import type {
  DailyLog,
  DashboardSnapshot,
  OperatingMode,
  TaskItem,
} from "@/lib/types";
import type { DockTab } from "../TopDock";
import { AiCoachPanel } from "../whoop/AiCoachPanel";
import { AnimatedNumber } from "../whoop/AnimatedNumber";
import { SpringCheckbox } from "../whoop/SpringCheckbox";
import { StruggleTimer } from "../whoop/StruggleTimer";
import { WhoopRing } from "../whoop/WhoopRing";

interface TodayViewProps {
  snapshot: DashboardSnapshot;
  onUpdateDailyLog: (patch: Partial<DailyLog>) => Promise<void>;
  onOpenZetamac: () => void;
  onOpenLogDay: () => void;
  onNavigate: (tab: DockTab) => void;
}

const PILLAR_RESOURCES: Record<
  TaskItem["pillar"],
  Array<{ label: string; url: string }>
> = {
  zetamac: [
    { label: "Zetamac", url: "https://arithmetic.zetamac.com/" },
    { label: "RankYourBrain", url: "https://rankyourbrain.com/" },
  ],
  prob: [
    { label: "BrainStellar", url: "https://brainstellar.com/" },
    { label: "Jane Street Puzzles", url: "https://www.janestreet.com/puzzles/" },
  ],
  cp: [
    { label: "CSES", url: "https://cses.fi/problemset/" },
    { label: "CP-31", url: "https://www.tle-eliminators.com/cp-sheet" },
    { label: "Codeforces", url: "https://codeforces.com/" },
  ],
  theory: [
    { label: "CS229", url: "https://cs229.stanford.edu/" },
    { label: "MIT 18.642", url: "https://ocw.mit.edu/" },
  ],
  project: [
    { label: "WorldQuant BRAIN", url: "https://platform.worldquantbrain.com/" },
    { label: "GitHub", url: "https://github.com/TheEnigmaMatrix" },
  ],
  buffer: [{ label: "Mistake Audit", url: "#mistakes" }],
};

interface StepperRowProps {
  label: string;
  sublabel?: string;
  value: number;
  target?: number;
  step?: number;
  min?: number;
  onChange: (next: number) => void;
}

function StepperRow({
  label,
  sublabel,
  value,
  target,
  step = 1,
  min = 0,
  onChange,
}: StepperRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#22262C] bg-[#08090A] px-3 py-2.5">
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold text-white">{label}</div>
        {sublabel && (
          <div className="truncate text-[11px] text-[#8B949E]">{sublabel}</div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {target !== undefined && (
          <span className="font-mono text-[11px] text-[#8B949E] tabular-nums">
            /{target}
          </span>
        )}
        <button
          type="button"
          onClick={() =>
            onChange(Math.max(min, Number((value - step).toFixed(2))))
          }
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#22262C] bg-[#121417] text-white/80 transition hover:border-[#343A43]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-8 text-center font-mono text-sm font-bold text-white tabular-nums">
          {Number.isInteger(value) ? value : value.toFixed(1)}
        </span>
        <button
          type="button"
          onClick={() => onChange(Number((value + step).toFixed(2)))}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#00A8FF]/30 bg-[#00A8FF]/15 text-[#00A8FF] transition hover:bg-[#00A8FF]/25"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function TodayView({
  snapshot,
  onUpdateDailyLog,
  onOpenZetamac,
  onOpenLogDay,
  onNavigate,
}: TodayViewProps) {
  const { today, todayMetrics, history, gates, signals, overdueUpsolvesCount } =
    snapshot;
  const activePhase = getActivePhase(today.date);
  const modeCfg = OPERATING_MODES[today.operating_mode];
  const nextGate = gates.find((g) => g.status !== "passed") ?? gates[0];

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/tasks?date=${encodeURIComponent(today.date)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.tasks) setTasks(json.tasks as TaskItem[]);
      })
      .finally(() => setTasksLoading(false));
  }, [today.date, today.exam_week]);

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.scheduled_date === today.date),
    [tasks, today.date]
  );

  // Quant Readiness Score (0-100):
  // 40% 7-day consistency + 30% Zetamac velocity (vs 65 target) + 30% Green Book/CF progress
  const last7 = history.slice(-7);
  const consistency7d =
    last7.length > 0
      ? Math.round(
          last7.reduce((acc, h) => acc + h.metrics.consistency, 0) / last7.length
        )
      : todayMetrics.consistency;
  const zetamacVelocity = Math.min(
    100,
    Math.round((signals.zetamac_best_ever / 65) * 100)
  );
  const gbTotal7d = last7.reduce(
    (acc, h) =>
      acc + h.log.green_book_ch124 + h.log.green_book_ch567 + h.log.other_prob_problems,
    0
  );
  const cfProgress = Math.min(
    100,
    Math.max(0, Math.round(((signals.current_cf_rating - 1000) / 650) * 100))
  );
  const gbCfProgress = Math.round(
    Math.min(100, (gbTotal7d / 28) * 100) * 0.5 + cfProgress * 0.5
  );
  const quantReadiness = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        consistency7d * 0.4 + zetamacVelocity * 0.3 + gbCfProgress * 0.3
      )
    )
  );
  const readinessColor =
    quantReadiness >= 67
      ? "#00E676"
      : quantReadiness >= 34
        ? "#FFD60A"
        : "#FF3B30";

  // 3 Daily Completion Rings: Quant Math, DSA, ML / Theory
  const zTarget = Math.max(1, modeCfg.dailyTargets.zetamacRounds);
  const gbTarget = Math.max(1, modeCfg.dailyTargets.greenBookProblems);
  const cpTarget = Math.max(1, modeCfg.dailyTargets.cpProblems);
  const projTarget = Math.max(0.5, modeCfg.dailyTargets.projectHours);

  const quantMathRingPct = Math.min(
    100,
    Math.round(
      ((Math.min(1, today.zetamac_rounds / zTarget) +
        Math.min(
          1,
          (today.green_book_ch124 + today.green_book_ch567) / gbTarget
        )) /
        2) *
        100
    )
  );
  const dsaRingPct = Math.min(
    100,
    Math.round(
      Math.min(
        1,
        (today.cp_cses_solved +
          today.cp_31_solved +
          today.cp_atcoder_solved +
          today.virtual_contests * 3) /
          cpTarget
      ) * 100
    )
  );
  const mlTheoryRingPct = Math.min(
    100,
    Math.round(
      ((Math.min(1, today.project_hours / projTarget) +
        Math.min(1, today.review_mins / 30)) /
        2) *
        100
    )
  );

  // Trigger ring-closed.mp3 when any of the 3 rings transitions into 100%
  const prevRingsRef = useRef({
    quant: quantMathRingPct,
    dsa: dsaRingPct,
    ml: mlTheoryRingPct,
  });
  useEffect(() => {
    const prev = prevRingsRef.current;
    if (
      (prev.quant < 100 && quantMathRingPct === 100) ||
      (prev.dsa < 100 && dsaRingPct === 100) ||
      (prev.ml < 100 && mlTheoryRingPct === 100)
    ) {
      soundManager.play("ring-closed");
    }
    prevRingsRef.current = {
      quant: quantMathRingPct,
      dsa: dsaRingPct,
      ml: mlTheoryRingPct,
    };
  }, [quantMathRingPct, dsaRingPct, mlTheoryRingPct]);

  const toggleTask = async (task: TaskItem) => {
    const nextDone = task.completed === 0;
    soundManager.play(nextDone ? "task-complete" : "tick");
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, completed: nextDone }),
    });
    if (res.ok) {
      const json = (await res.json()) as { tasks: TaskItem[] };
      setTasks(json.tasks);
    }
  };

  const trendData = history.slice(-7).map((h) => ({
    day: h.log.date.slice(5),
    strain: h.metrics.strain,
    recovery: h.metrics.recovery,
  }));

  const daysUntilGate = Math.max(
    0,
    Math.ceil(
      (new Date(nextGate.gate_date).getTime() - new Date(today.date).getTime()) /
        86_400_000
    )
  );
  const bufferRemaining = Math.max(
    0,
    signals.buffer_days_total - signals.buffer_days_used
  );

  return (
    <div className="space-y-5">
      {/* Overload / Overdue Upsolve Guardrail Banner */}
      {(todayMetrics.overloadCutAdvice || overdueUpsolvesCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-4 py-3"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B30]" />
            <div className="text-xs text-[#FFD8D6]">
              {todayMetrics.overloadCutAdvice && (
                <div className="font-semibold">
                  {todayMetrics.overloadCutAdvice}
                </div>
              )}
              {overdueUpsolvesCount > 0 && (
                <div className="mt-0.5">
                  Rule #5 Violation Risk: {overdueUpsolvesCount} Mistake Log
                  item(s) exceeded the 24-hour upsolve window.
                </div>
              )}
            </div>
          </div>
          {overdueUpsolvesCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("mistakes")}
              className="rounded-lg bg-[#FF3B30] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#FF5147]"
            >
              Clear Upsolves →
            </button>
          )}
        </motion.div>
      )}

      {/* Hero Performance Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Card 1: Quant Readiness Score (0-100) */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#22262C] pb-3">
            <div>
              <div className="whoop-label text-[#00A8FF]">{activePhase.name}</div>
              <h1 className="mt-0.5 text-sm font-bold text-white">
                Quant Readiness Score
              </h1>
            </div>
            <span className="rounded-full border border-[#22262C] bg-[#08090A] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D0D7DE] tabular-nums">
              {today.date}
            </span>
          </div>

          <div className="py-4">
            <WhoopRing
              label="Readiness"
              value={quantReadiness}
              maxValue={100}
              size={164}
              color={readinessColor}
              glowColor={`${readinessColor}38`}
              badgeText={`REC ${todayMetrics.recovery}%`}
              subtitle={`7d Consistency ${consistency7d}% • Zetamac ${zetamacVelocity}% • GB/CF ${gbCfProgress}%`}
            />
          </div>

          {/* Compact Operating Mode Switcher */}
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#22262C] bg-[#08090A] p-1">
            {(Object.keys(OPERATING_MODES) as OperatingMode[]).map((modeKey) => {
              const cfg = OPERATING_MODES[modeKey];
              const active = today.operating_mode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() =>
                    onUpdateDailyLog({
                      operating_mode: modeKey,
                      exam_week: modeKey === "exam_maintenance" ? 1 : 0,
                    })
                  }
                  className={`rounded-lg py-1.5 text-[10px] font-bold transition ${
                    active
                      ? modeKey === "exam_maintenance"
                        ? "bg-[#FFD60A] text-[#08090A]"
                        : "bg-white text-[#08090A]"
                      : "text-[#8B949E] hover:text-white"
                  }`}
                >
                  {cfg.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 2: 3 Daily Completion Rings (Quant Math, DSA, ML/Theory) */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#22262C] pb-3">
            <div>
              <div className="whoop-label">Daily Ring Closures</div>
              <h2 className="mt-0.5 text-sm font-bold text-white">
                Quant Math • DSA • ML / Theory
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-[#00A8FF] tabular-nums">
              STRAIN {todayMetrics.strain.toFixed(1)}/21
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 py-5">
            <WhoopRing
              label="Quant Math"
              value={quantMathRingPct}
              maxValue={100}
              suffix="%"
              size={112}
              color="#00E676"
              subtitle={`${today.zetamac_rounds}/${zTarget} Z • ${
                today.green_book_ch124 + today.green_book_ch567
              }/${gbTarget} GB`}
            />
            <WhoopRing
              label="DSA"
              value={dsaRingPct}
              maxValue={100}
              suffix="%"
              size={112}
              color="#00A8FF"
              subtitle={`${
                today.cp_cses_solved +
                today.cp_31_solved +
                today.cp_atcoder_solved
              }/${cpTarget} CP`}
            />
            <WhoopRing
              label="ML / Theory"
              value={mlTheoryRingPct}
              maxValue={100}
              suffix="%"
              size={112}
              color="#D0D7DE"
              subtitle={`${today.project_hours}h ML • ${today.review_mins}m`}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#22262C] bg-[#08090A] px-3.5 py-2.5 text-xs">
            <span className="text-[#8B949E]">
              Band ({modeCfg.shortLabel}):{" "}
              <strong className="font-mono text-white tabular-nums">
                {todayMetrics.strainTargetMin}–{todayMetrics.strainTargetMax}
              </strong>
            </span>
            <span className="font-mono font-bold text-[#00E676]">
              {todayMetrics.strainZone.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Card 3: Streak & Momentum with Buffer Day Shields */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-[#22262C] pb-3">
            <div>
              <div className="whoop-label">Streak & Momentum</div>
              <h2 className="mt-0.5 text-sm font-bold text-white">
                Buffer Day Shields
              </h2>
            </div>
            <Flame className="h-4 w-4 text-[#FFD60A]" />
          </div>

          <div className="py-4">
            <div className="flex items-baseline gap-2">
              <AnimatedNumber
                value={snapshot.streakDays}
                className="font-mono text-5xl font-black text-white tabular-nums"
              />
              <span className="font-mono text-xs font-bold uppercase text-[#8B949E]">
                Days Active
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-[#22262C] bg-[#08090A] p-3">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-[#00E676]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Buffer Shields Active
                </span>
                <span className="font-mono text-white tabular-nums">
                  {bufferRemaining}/{signals.buffer_days_total}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {Array.from({ length: Math.min(7, signals.buffer_days_total) }).map(
                  (_, idx) => {
                    const active = idx < Math.min(7, bufferRemaining);
                    return (
                      <div
                        key={idx}
                        className={`flex h-6 w-6 items-center justify-center rounded-md border ${
                          active
                            ? "border-[#00E676]/40 bg-[#00E676]/15 text-[#00E676]"
                            : "border-[#22262C] bg-[#121417] text-[#3E4550]"
                        }`}
                        title="Scheduled 8-day Buffer Day preserves streak"
                      >
                        <ShieldCheck className="h-3 w-3" />
                      </div>
                    );
                  }
                )}
              </div>
              <p className="mt-2 text-[11px] text-[#8B949E]">
                Scheduled Buffer Days (every 8d) preserve your streak during audit & catch-up.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("roadmap")}
            className="flex w-full items-center justify-between rounded-xl border border-[#22262C] bg-[#08090A] px-3 py-2 text-left text-xs transition hover:border-[#343A43]"
          >
            <span className="flex items-center gap-2 font-semibold text-white">
              <Target className="h-3.5 w-3.5 text-[#FFD60A]" />
              {nextGate.title}
            </span>
            <span className="font-mono font-bold text-[#FFD60A] tabular-nums">
              T-{daysUntilGate}d
            </span>
          </button>
        </div>
      </div>

      {/* Today's Exact Queue (/api/tasks) */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#22262C] pb-3">
          <div>
            <div className="whoop-label text-[#00A8FF]">
              Today&apos;s Exact Queue (/api/tasks)
            </div>
            <h2 className="mt-0.5 text-sm font-bold text-white">
              Daily Quotas, Chapters, Lectures & Direct Resource Links
            </h2>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="text-[#00E676] font-bold">
              {todayTasks.filter((t) => t.completed === 1).length}/{todayTasks.length} Done
            </span>
            {today.exam_week === 1 && (
              <span className="rounded-full bg-[#FFD60A]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FFD60A]">
                EXAM-WEEK SCALED
              </span>
            )}
          </div>
        </div>

        {tasksLoading ? (
          <div className="py-6 text-center font-mono text-xs text-[#8B949E]">
            Loading today&apos;s SQLite task queue...
          </div>
        ) : todayTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#22262C] py-6 text-center text-xs text-[#8B949E]">
            No tasks scheduled for {today.date}. Use EOD Re-Scheduler or Log Day to populate.
          </div>
        ) : (
          <div className="space-y-2">
            {todayTasks.map((task) => {
              const done = task.completed === 1;
              const links = PILLAR_RESOURCES[task.pillar] ?? [];
              const paused = task.quota_label.includes("PAUSED");
              return (
                <div
                  key={task.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition ${
                    done
                      ? "border-[#00E676]/30 bg-[#00E676]/5"
                      : paused
                        ? "border-[#22262C] bg-[#08090A]/50 opacity-60"
                        : "border-[#22262C] bg-[#08090A] hover:border-[#2F353D]"
                  }`}
                >
                  <div
                    onClick={() => toggleTask(task)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                  >
                    <SpringCheckbox
                      checked={done}
                      accentColor="#00E676"
                      onChange={() => toggleTask(task)}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[#22262C] bg-[#121417] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#00A8FF]">
                          {task.pillar}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            done ? "text-[#00E676] line-through" : "text-white"
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {task.quota_label && (
                      <span className="rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1 font-mono text-[11px] font-bold text-[#D0D7DE] tabular-nums">
                        {task.quota_label}
                      </span>
                    )}
                    {links.map((lnk) =>
                      lnk.url.startsWith("#") ? (
                        <button
                          key={lnk.label}
                          type="button"
                          onClick={() => onNavigate("mistakes")}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1 text-[11px] font-semibold text-[#00A8FF] hover:border-[#00A8FF]/50"
                        >
                          {lnk.label}
                        </button>
                      ) : (
                        <a
                          key={lnk.label}
                          href={lnk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1 text-[11px] font-semibold text-[#8B949E] transition hover:border-[#343A43] hover:text-white"
                        >
                          {lnk.label}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3-Block Quick Telemetry Steppers + Struggle Timers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#00A8FF]">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 1 • 10–15 Min</div>
                  <h3 className="text-sm font-bold text-white">
                    Mental Math Warm-Up
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenZetamac}
                className="rounded-lg bg-[#00A8FF] px-2.5 py-1.5 text-[11px] font-bold text-[#08090A] transition hover:bg-[#33BAFF]"
              >
                Run 120s
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <StepperRow
                label="Zetamac Rounds (120s)"
                sublabel="Push 50+ Jan / 65+ Spring"
                value={today.zetamac_rounds}
                target={modeCfg.dailyTargets.zetamacRounds}
                onChange={(v) => onUpdateDailyLog({ zetamac_rounds: v })}
              />
              <StepperRow
                label="Today's Best Zetamac"
                sublabel={`All-time PR: ${signals.zetamac_best_ever}`}
                value={today.zetamac_best}
                onChange={(v) => onUpdateDailyLog({ zetamac_best: v })}
              />
              <StepperRow
                label="RankYourBrain / TraderMath"
                sublabel="Decimals & fractions (mins)"
                value={today.mental_math_mins}
                target={5}
                step={5}
                onChange={(v) => onUpdateDailyLog({ mental_math_mins: v })}
              />
            </div>
          </div>
        </div>

        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#00E676]">
                  <Calculator className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 2 • 60 Min</div>
                  <h3 className="text-sm font-bold text-white">
                    Green Book & Probability
                  </h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
                {today.green_book_ch124 + today.green_book_ch567}/{gbTarget}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              <StepperRow
                label="Ch. 1, 2, 4 (Prob/Brainteasers)"
                sublabel="Target: 2/day"
                value={today.green_book_ch124}
                target={2}
                onChange={(v) => onUpdateDailyLog({ green_book_ch124: v })}
              />
              <StepperRow
                label="Ch. 5, 6, 7 (Markov/Options/Algo)"
                sublabel="Target: 2/day"
                value={today.green_book_ch567}
                target={2}
                onChange={(v) => onUpdateDailyLog({ green_book_ch567: v })}
              />
              <StepperRow
                label="Heard on Street / BrainStellar"
                sublabel="Post-Zhou / extra puzzles"
                value={today.other_prob_problems}
                onChange={(v) => onUpdateDailyLog({ other_prob_problems: v })}
              />
            </div>
          </div>

          <div className="mt-3">
            <StruggleTimer
              label="20m Blank-Paper Rule"
              minutes={20}
              accentColor="#00E676"
            />
          </div>
        </div>

        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#D0D7DE]">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 3 • 90–120 Min</div>
                  <h3 className="text-sm font-bold text-white">
                    CP + CPH & Contests
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("cses")}
                className="font-mono text-xs font-bold text-[#00A8FF] hover:underline tabular-nums"
              >
                CF {signals.current_cf_rating} →
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <StepperRow
                label="CSES + CP-31 Sheet Solved"
                sublabel="Pre-cal: 15 CSES + 25 CP-31"
                value={today.cp_cses_solved + today.cp_31_solved}
                target={cpTarget}
                onChange={(v) => {
                  const delta = v - (today.cp_cses_solved + today.cp_31_solved);
                  onUpdateDailyLog({
                    cp_31_solved: Math.max(0, today.cp_31_solved + delta),
                  });
                }}
              />
              <StepperRow
                label="AtCoder ABC (D–F) / Edu DP"
                sublabel="Mirrors Quant OAs"
                value={today.cp_atcoder_solved}
                onChange={(v) => onUpdateDailyLog({ cp_atcoder_solved: v })}
              />
              <StepperRow
                label="Upsolves Completed (24h SLA)"
                sublabel="From Mistake Log"
                value={today.upsolves_done}
                onChange={(v) => onUpdateDailyLog({ upsolves_done: v })}
              />
            </div>
          </div>

          <div className="mt-3">
            <StruggleTimer
              label="35m CP Struggle Rule"
              minutes={35}
              accentColor="#00A8FF"
            />
          </div>
        </div>
      </div>

      {/* Bottom Strip: Projects/Review + 7d Curve + WHOOP Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#FFD60A]" />
                <h3 className="text-sm font-bold uppercase tracking-wide text-white">
                  ML, Outreach & Theory
                </h3>
              </div>
              <span className="font-mono text-xs text-[#8B949E] tabular-nums">
                7d:{" "}
                <AnimatedNumber
                  value={snapshot.weeklyHours.total}
                  decimals={1}
                  suffix="h"
                  className="font-bold text-white"
                />
              </span>
            </div>
            <div className="space-y-2.5">
              <StepperRow
                label="Quant-ML Project / WorldQuant (hrs)"
                sublabel="Backtester, Time-Series, Options Pricer"
                value={today.project_hours}
                step={0.5}
                onChange={(v) => onUpdateDailyLog({ project_hours: v })}
              />
              <StepperRow
                label="Internship Outreach Sent"
                sublabel="Target: 15–20/wk (Jan 16 – Mar 31)"
                value={today.applications_sent}
                onChange={(v) => onUpdateDailyLog({ applications_sent: v })}
              />
              <StepperRow
                label="CS229 Proofs / MIT 18.642 (mins)"
                sublabel="Theory + Mistake Log audit"
                value={today.review_mins}
                step={15}
                onChange={(v) => onUpdateDailyLog({ review_mins: v })}
              />
            </div>
          </div>

          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#00A8FF]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  7-Day Recovery Curve
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("analytics")}
                className="text-[11px] font-semibold text-[#00A8FF] hover:underline"
              >
                Heatmaps & Radar →
              </button>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="miniRecoveryToday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00E676" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#00E676" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="day"
                    stroke="#8B949E"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#121417",
                      border: "1px solid #22262C",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="recovery"
                    name="Recovery %"
                    stroke="#00E676"
                    strokeWidth={2}
                    fill="url(#miniRecoveryToday)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <AiCoachPanel />

          <div className="whoop-card mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="text-xs text-[#C4CED9]">
              Calibration Guard:{" "}
              <strong className="font-mono text-white tabular-nums">
                {signals.virtual_contests_cleared}/3
              </strong>{" "}
              virtuals (~1350+). Keep live rated CF locked until 40-problem drill & 3 virtuals pass.
            </div>
            <button
              type="button"
              onClick={onOpenLogDay}
              className="shrink-0 rounded-lg border border-[#22262C] bg-[#08090A] px-3 py-1.5 text-[11px] font-bold text-white transition hover:border-[#343A43]"
            >
              Open Log Day
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
