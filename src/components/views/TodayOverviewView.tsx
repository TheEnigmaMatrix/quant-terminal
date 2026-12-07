"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Calculator,
  Code2,
  Flame,
  Minus,
  Plus,
  ShieldAlert,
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
import type { DailyLog, DashboardSnapshot, OperatingMode } from "@/lib/types";
import { AiCoachPanel } from "../whoop/AiCoachPanel";
import { AnimatedNumber } from "../whoop/AnimatedNumber";
import { StruggleTimer } from "../whoop/StruggleTimer";
import { WhoopRing } from "../whoop/WhoopRing";

interface TodayOverviewViewProps {
  snapshot: DashboardSnapshot;
  onUpdateDailyLog: (patch: Partial<DailyLog>) => Promise<void>;
  onOpenZetamac: () => void;
  onOpenLogDay: () => void;
  onNavigate: (tab: "today" | "analytics" | "roadmap" | "cses" | "mistakes") => void;
}

function getRecoveryColor(zone: "green" | "yellow" | "red") {
  if (zone === "green")
    return { color: "#00E676", glow: "rgba(0,230,118,0.22)", label: "PRIME" };
  if (zone === "yellow")
    return { color: "#FFD60A", glow: "rgba(255,214,10,0.22)", label: "MODERATE" };
  return { color: "#FF3B30", glow: "rgba(255,59,48,0.25)", label: "PROTECT CGPA" };
}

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
        {sublabel && <div className="truncate text-[11px] text-[#8B949E]">{sublabel}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {target !== undefined && (
          <span className="font-mono text-[11px] text-[#8B949E] tabular-nums">
            /{target}
          </span>
        )}
        <button
          type="button"
          onClick={() => onChange(Math.max(min, Number((value - step).toFixed(2))))}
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

export function TodayOverviewView({
  snapshot,
  onUpdateDailyLog,
  onOpenZetamac,
  onOpenLogDay,
  onNavigate,
}: TodayOverviewViewProps) {
  const { today, todayMetrics, history, gates, signals, overdueUpsolvesCount } =
    snapshot;
  const activePhase = getActivePhase(today.date);
  const modeCfg = OPERATING_MODES[today.operating_mode];
  const recVisual = getRecoveryColor(todayMetrics.recoveryZone);
  const nextGate = gates.find((g) => g.status !== "passed") ?? gates[0];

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
                <div className="font-semibold">{todayMetrics.overloadCutAdvice}</div>
              )}
              {overdueUpsolvesCount > 0 && (
                <div className="mt-0.5">
                  Rule #5 Violation Risk: {overdueUpsolvesCount} Mistake Log item(s)
                  exceeded the 24-hour upsolve window.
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

      {/* Morning Command Center Telemetry Strip */}
      <div className="whoop-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#22262C] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="whoop-label text-[#00A8FF]">{activePhase.name}</span>
              <span className="rounded-full border border-[#22262C] bg-[#08090A] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D0D7DE] tabular-nums">
                IITJ {signals.cgpa.toFixed(2)} CGPA • IOQM/RMO
              </span>
            </div>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-white">
              Morning Command Center —{" "}
              <span className="font-mono text-[#D0D7DE] tabular-nums">{today.date}</span>
            </h1>
          </div>

          {/* Operating Mode Switcher */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#22262C] bg-[#08090A] p-1">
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
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <WhoopRing
            label="Recovery"
            value={todayMetrics.recovery}
            maxValue={100}
            suffix="%"
            color={recVisual.color}
            glowColor={recVisual.glow}
            badgeText={recVisual.label}
            subtitle={`Sleep ${today.sleep_hours.toFixed(1)}h • Focus ${today.focus_quality}/5 • ${
              overdueUpsolvesCount === 0
                ? "0 overdue upsolves"
                : `${overdueUpsolvesCount} overdue`
            }`}
          />

          <WhoopRing
            label="Day Strain"
            value={todayMetrics.strain}
            maxValue={21}
            decimals={1}
            color="#00A8FF"
            glowColor="rgba(0,168,255,0.22)"
            badgeText={todayMetrics.strainZone.toUpperCase()}
            subtitle={`Optimal ${modeCfg.shortLabel} Band: ${todayMetrics.strainTargetMin}–${todayMetrics.strainTargetMax}`}
          />

          <WhoopRing
            label="Discipline"
            value={todayMetrics.consistency}
            maxValue={100}
            suffix="%"
            color="#D0D7DE"
            glowColor="rgba(208,215,222,0.16)"
            badgeText={`${snapshot.streakDays}D STREAK`}
            subtitle={`${todayMetrics.totalHours}h logged today vs ${modeCfg.dailyHoursTarget.toFixed(1)}h/d target`}
          />
        </div>

        {/* Next Hard Gate + Mode Description */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#22262C] pt-4 lg:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-3">
            <div className="flex items-center gap-3">
              <Target className="h-5 w-5 shrink-0 text-[#FFD60A]" />
              <div>
                <div className="text-xs font-bold text-white">
                  Next Hard Gate: {nextGate.title} ({nextGate.gate_date})
                </div>
                <div className="text-[11px] text-[#8B949E]">
                  {nextGate.mandatory_criteria}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="shrink-0 rounded-lg border border-[#FFD60A]/35 bg-[#FFD60A]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FFD60A] tabular-nums"
            >
              T-{daysUntilGate}d
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#22262C] bg-[#08090A] px-4 py-3">
            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 shrink-0 text-[#00A8FF]" />
              <div>
                <div className="text-xs font-bold text-white">{modeCfg.label}</div>
                <div className="text-[11px] text-[#8B949E]">{modeCfg.description}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's 3-Block Quant Grind Logger */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Block 1: Mental Math Warm-Up */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#00A8FF]">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 1 • 10–15 Min</div>
                  <h3 className="text-sm font-bold text-white">Mental Math Warm-Up</h3>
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

        {/* Block 2: The Green Book Block */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#00E676]">
                  <Calculator className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 2 • 60 Min</div>
                  <h3 className="text-sm font-bold text-white">Green Book & Probability</h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
                {today.green_book_ch124 + today.green_book_ch567}/
                {modeCfg.dailyTargets.greenBookProblems}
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

        {/* Block 3: CP + CPH Block */}
        <div className="whoop-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-[#D0D7DE]">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="whoop-label">Block 3 • 90–120 Min</div>
                  <h3 className="text-sm font-bold text-white">CP + CPH & Contests</h3>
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
                target={modeCfg.dailyTargets.cpProblems}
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

      {/* Projects / Apps / Review Strip + 7-Day Trend + AI Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#FFD60A]" />
                <h3 className="text-sm font-bold uppercase tracking-wide text-white">
                  Projects, Apps & Review
                </h3>
              </div>
              <span className="font-mono text-xs text-[#8B949E] tabular-nums">
                7d Total:{" "}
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
                label="Mistake Audit / Lecture Notes (mins)"
                sublabel="CS229 proofs & MIT 18.642"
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
                    <linearGradient id="miniRecoveryLab" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#miniRecoveryLab)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <AiCoachPanel />

          <div className="whoop-card mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs text-[#C4CED9]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFD60A]" />
              <span>
                Calibration Guard:{" "}
                <strong className="font-mono text-white tabular-nums">
                  {signals.virtual_contests_cleared}/3
                </strong>{" "}
                virtuals (~1350+). Keep live rated CF locked until 40-problem drill & 3 virtuals pass.
              </span>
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
