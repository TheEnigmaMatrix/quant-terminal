"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Flame, ShieldCheck, Target } from "lucide-react";
import { OPERATING_MODES } from "@/lib/roadmap-data";
import { soundManager } from "@/lib/sounds";
import type { DashboardSnapshot, TaskItem } from "@/lib/types";
import type { DockTab } from "../TopDock";
import { AnimatedNumber } from "../whoop/AnimatedNumber";
import { SpringCheckbox } from "../whoop/SpringCheckbox";
import { WhoopRing } from "../whoop/WhoopRing";

interface TodayViewProps {
  snapshot: DashboardSnapshot;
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
    { label: "Jane Street", url: "https://www.janestreet.com/puzzles/" },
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
  ],
  buffer: [{ label: "Mistake Log", url: "#mistakes" }],
};

export function TodayView({ snapshot, onNavigate }: TodayViewProps) {
  const { today, history, gates, signals, baseline, streakDays } = snapshot;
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
  }, [today.date, today.exam_week, today.updated_at]);

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.scheduled_date === today.date),
    [tasks, today.date]
  );

  // True deterministic Quant Readiness Score (0-100) from real baseline + real logs
  const activeHistoryDays = history.filter(
    (h) =>
      h.log.zetamac_rounds > 0 ||
      h.log.green_book_ch124 + h.log.green_book_ch567 > 0 ||
      h.log.cp_cses_solved + h.log.cp_31_solved + h.log.cp_atcoder_solved > 0 ||
      h.log.project_hours > 0
  );
  const last7Active = activeHistoryDays.slice(-7);
  const consistency7d =
    last7Active.length > 0
      ? Math.round(
          last7Active.reduce((acc, h) => acc + h.metrics.consistency, 0) / 7
        )
      : 0;

  const zetBest = Math.max(
    baseline?.zetamac_best ?? 0,
    signals.zetamac_best_ever,
    today.zetamac_best
  );
  const zetVelocity = Math.min(100, Math.round((zetBest / 65) * 100));

  const totalGbSolved =
    (baseline?.green_book_solved ?? 0) +
    history.reduce(
      (acc, h) =>
        acc + h.log.green_book_ch124 + h.log.green_book_ch567 + h.log.other_prob_problems,
      0
    );
  const effectiveCf = Math.max(
    baseline?.cf_rating ?? 0,
    signals.current_cf_rating
  );
  const gbCfProgress = Math.round(
    Math.min(100, (totalGbSolved / 120) * 100) * 0.5 +
      Math.min(100, (effectiveCf / 1650) * 100) * 0.5
  );

  const quantReadiness = Math.min(
    100,
    Math.round(
      consistency7d * 0.4 + zetVelocity * 0.3 + gbCfProgress * 0.3
    )
  );
  const readinessColor =
    quantReadiness >= 67
      ? "#00E676"
      : quantReadiness >= 34
        ? "#FFD60A"
        : "#FF3B30";

  // 3 Daily Completion Rings driven strictly by today's completed tasks + today's logs
  const pillarPct = (
    taskPillars: TaskItem["pillar"][],
    logRatio: number
  ): number => {
    const matched = todayTasks.filter((t) => taskPillars.includes(t.pillar));
    const taskRatio =
      matched.length > 0
        ? matched.filter((t) => t.completed === 1).length / matched.length
        : 0;
    return Math.min(100, Math.round(Math.max(taskRatio, logRatio) * 100));
  };

  const zTarget = Math.max(1, modeCfg.dailyTargets.zetamacRounds);
  const gbTarget = Math.max(1, modeCfg.dailyTargets.greenBookProblems);
  const cpTarget = Math.max(1, modeCfg.dailyTargets.cpProblems);
  const projTarget = Math.max(0.5, modeCfg.dailyTargets.projectHours);

  const quantMathLogRatio =
    (Math.min(1, today.zetamac_rounds / zTarget) +
      Math.min(
        1,
        (today.green_book_ch124 + today.green_book_ch567) / gbTarget
      )) /
    2;
  const dsaLogRatio = Math.min(
    1,
    (today.cp_cses_solved +
      today.cp_31_solved +
      today.cp_atcoder_solved +
      today.virtual_contests * 3) /
      cpTarget
  );
  const mlLogRatio =
    (Math.min(1, today.project_hours / projTarget) +
      Math.min(1, today.review_mins / 30)) /
    2;

  const quantMathRingPct = pillarPct(["zetamac", "prob"], quantMathLogRatio);
  const dsaRingPct = pillarPct(["cp"], dsaLogRatio);
  const mlTheoryRingPct = pillarPct(["project", "theory"], mlLogRatio);

  // Play ring-closed.mp3 when any ring closes to 100%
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
    <div className="space-y-6">
      {/* Section 1: Top Row (3 Equal, Airy Cards — Zero Nested Boxes) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Quant Readiness Gauge */}
        <section className="whoop-card flex flex-col justify-between rounded-2xl p-6">
          <div className="border-b border-[#1E2229] pb-4">
            <div className="whoop-label">Quant Readiness</div>
            <h1 className="mt-1 text-base font-bold text-white">
              {baseline?.current_phase ?? "Phase 1: Launchpad & Admin"}
            </h1>
          </div>

          <div className="flex flex-col items-center py-6">
            <WhoopRing
              label="Readiness"
              value={quantReadiness}
              maxValue={100}
              size={156}
              color={readinessColor}
              glowColor={`${readinessColor}30`}
              subtitle={`Zetamac ${zetBest} · CF ${effectiveCf || "Unrated"} · GB ${totalGbSolved}`}
            />
          </div>
        </section>

        {/* Card 2: Daily Rings (Quant Math, DSA, ML / Theory) */}
        <section className="whoop-card flex flex-col justify-between rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-[#1E2229] pb-4">
            <div>
              <div className="whoop-label">Daily Rings</div>
              <h2 className="mt-1 text-base font-bold text-white">
                {modeCfg.shortLabel}
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-[#8B949E] tabular-nums">
              {today.date}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-6">
            <WhoopRing
              label="Quant"
              value={quantMathRingPct}
              maxValue={100}
              suffix="%"
              size={92}
              color="#00E676"
              subtitle="Math"
            />
            <WhoopRing
              label="DSA"
              value={dsaRingPct}
              maxValue={100}
              suffix="%"
              size={92}
              color="#00A8FF"
              subtitle="CP / CSES"
            />
            <WhoopRing
              label="ML / Th"
              value={mlTheoryRingPct}
              maxValue={100}
              suffix="%"
              size={92}
              color="#D0D7DE"
              subtitle="Build"
            />
          </div>
        </section>

        {/* Card 3: Streak & Buffer Shields */}
        <section className="whoop-card flex flex-col justify-between rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-[#1E2229] pb-4">
            <div>
              <div className="whoop-label">Streak & Shields</div>
              <h2 className="mt-1 text-base font-bold text-white">Momentum</h2>
            </div>
            <Flame className="h-4 w-4 text-[#FFD60A]" />
          </div>

          <div className="space-y-5 py-4">
            <div className="flex items-baseline gap-2.5">
              <AnimatedNumber
                value={streakDays}
                className="font-mono text-5xl font-black text-white tabular-nums"
              />
              <span className="font-mono text-xs font-bold uppercase text-[#8B949E]">
                Day Streak
              </span>
            </div>

            <div className="border-t border-[#1E2229] pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[#D0D7DE]">
                  <ShieldCheck className="h-4 w-4 text-[#00E676]" />
                  Buffer Day Shields
                </span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {bufferRemaining}/{signals.buffer_days_total}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#8B949E]">
                Scheduled buffer days preserve your streak.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("roadmap")}
            className="flex items-center justify-between border-t border-[#1E2229] pt-4 text-left text-xs transition hover:text-white"
          >
            <span className="flex items-center gap-2 font-semibold text-[#D0D7DE]">
              <Target className="h-3.5 w-3.5 text-[#FFD60A]" />
              {nextGate.title}
            </span>
            <span className="font-mono font-bold text-[#FFD60A] tabular-nums">
              T-{daysUntilGate}d
            </span>
          </button>
        </section>
      </div>

      {/* Section 2: Today's Execution List (Clean, Spacious, High-Contrast) */}
      <section className="whoop-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2229] pb-4">
          <div>
            <div className="whoop-label">Today&apos;s Execution List</div>
            <h2 className="mt-1 text-base font-bold text-white">
              Daily Quotas & Direct Study Links
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="font-bold text-[#00E676]">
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
          <div className="py-8 text-center font-mono text-xs text-[#8B949E]">
            Loading today&apos;s execution queue...
          </div>
        ) : todayTasks.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#8B949E]">
            No tasks scheduled for {today.date}. Use Log Day to review and schedule.
          </div>
        ) : (
          <ul className="divide-y divide-[#1E2229]">
            {todayTasks.map((task) => {
              const done = task.completed === 1;
              const links = PILLAR_RESOURCES[task.pillar] ?? [];
              const paused = task.quota_label.includes("PAUSED");
              return (
                <li
                  key={task.id}
                  className={`flex flex-wrap items-center justify-between gap-4 py-4 first:pt-5 last:pb-1 ${
                    paused ? "opacity-55" : ""
                  }`}
                >
                  <div
                    onClick={() => toggleTask(task)}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5"
                  >
                    <div className="pt-0.5">
                      <SpringCheckbox
                        checked={done}
                        accentColor="#00E676"
                        onChange={() => toggleTask(task)}
                      />
                    </div>
                    <div className="space-y-1">
                      <div
                        className={`text-sm font-semibold leading-snug ${
                          done ? "text-[#D0D7DE] line-through" : "text-white"
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B949E]">
                        <span className="font-mono text-[11px] font-bold uppercase text-[#00A8FF]">
                          {task.pillar}
                        </span>
                        {task.quota_label && (
                          <>
                            <span>·</span>
                            <span className="font-mono text-[11px] text-[#D0D7DE] tabular-nums">
                              {task.quota_label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pl-8 sm:pl-0">
                    {links.map((lnk) =>
                      lnk.url.startsWith("#") ? (
                        <button
                          key={lnk.label}
                          type="button"
                          onClick={() => onNavigate("mistakes")}
                          className="text-xs font-semibold text-[#00A8FF] transition hover:text-white"
                        >
                          {lnk.label}
                        </button>
                      ) : (
                        <a
                          key={lnk.label}
                          href={lnk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B949E] transition hover:text-white"
                        >
                          {lnk.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
