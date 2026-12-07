"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Check, Code2, Cpu, Flame, TrendingUp, Zap } from "lucide-react";
import { OPERATING_MODES } from "@/lib/roadmap-data";
import type { DashboardSnapshot, QuantSignals } from "@/lib/types";

interface AnalyticsViewProps {
  snapshot: DashboardSnapshot;
  onUpdateSignals: (patch: Partial<QuantSignals>) => Promise<void>;
}

type HeatmapFilter = "All" | "DSA" | "Quant" | "ML" | "Zetamac";

function build365Heatmap(snapshot: DashboardSnapshot, filter: HeatmapFilter) {
  const byDate = new Map<
    string,
    { score: number; label: string; strain: number; recovery: number }
  >();

  for (const h of snapshot.history) {
    const l = h.log;
    let score = 0;
    let label = "";

    if (filter === "All") {
      score = h.metrics.strain;
      label = `Strain ${h.metrics.strain.toFixed(1)} • ${h.metrics.totalHours}h`;
    } else if (filter === "DSA") {
      const solved =
        l.cp_cses_solved +
        l.cp_31_solved +
        l.cp_atcoder_solved +
        l.virtual_contests * 3 +
        l.live_contests * 3;
      score = solved * 3.5;
      label = `${solved} DSA/CP solved`;
    } else if (filter === "Quant") {
      const gb =
        l.green_book_ch124 + l.green_book_ch567 + l.other_prob_problems;
      score = gb * 4;
      label = `${gb} Quant Prob solved`;
    } else if (filter === "ML") {
      score = l.project_hours * 7 + (l.review_mins / 60) * 5;
      label = `${l.project_hours}h ML • ${l.review_mins}m Theory`;
    } else {
      score = l.zetamac_rounds * 5;
      label = `${l.zetamac_rounds} Zetamac rounds (best ${l.zetamac_best})`;
    }

    byDate.set(l.date, {
      score,
      label,
      strain: h.metrics.strain,
      recovery: h.metrics.recovery,
    });
  }

  const today = snapshot.today.date;
  const [y, m, d] = today.split("-").map(Number);
  const days: Array<{
    date: string;
    score: number;
    label: string;
    recovery: number;
  }> = [];

  for (let offset = -364; offset <= 0; offset++) {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    const iso = dt.toISOString().slice(0, 10);
    const hit = byDate.get(iso);
    days.push({
      date: iso,
      score: hit?.score ?? 0,
      label: hit?.label ?? "Rest / No logs",
      recovery: hit?.recovery ?? 0,
    });
  }
  return days;
}

function heatCellColor(score: number): string {
  if (score <= 0) return "#121417";
  if (score < 7) return "#0D3B55";
  if (score < 12.5) return "#006CA6";
  if (score < 16.5) return "#00A8FF";
  return "#00E676";
}

export function AnalyticsView({
  snapshot,
  onUpdateSignals,
}: AnalyticsViewProps) {
  const { history, signals, today, weeklyHours, zetamacSessions, cpDrills, checklist, baseline } =
    snapshot;
  const modeCfg = OPERATING_MODES[today.operating_mode];

  const [heatFilter, setHeatFilter] = useState<HeatmapFilter>("All");
  const [cfInput, setCfInput] = useState(String(signals.current_cf_rating));
  const [wqInput, setWqInput] = useState(String(signals.worldquant_points));
  const [virtualInput, setVirtualInput] = useState(
    String(signals.virtual_contests_cleared)
  );
  const [mocksInput, setMocksInput] = useState(String(signals.mocks_completed));
  const [savedToast, setSavedToast] = useState(false);

  const heatmapDays = useMemo(
    () => build365Heatmap(snapshot, heatFilter),
    [snapshot, heatFilter]
  );

  const chartData = history.slice(-14).map((h) => ({
    date: h.log.date.slice(5),
    strain: h.metrics.strain,
    recovery: h.metrics.recovery,
  }));

  const cfVelocityData = history.slice(-14).map((h) => ({
    date: h.log.date.slice(5),
    cfRating: h.log.cp_cf_rating,
    solvedDaily:
      h.log.cp_cses_solved + h.log.cp_31_solved + h.log.cp_atcoder_solved,
  }));

  const budgetData = [
    {
      pillar: "Quant Math",
      actual: weeklyHours.quantMath,
      target: modeCfg.budget.quantMathWeeklyHrs,
    },
    {
      pillar: "CP & Contests",
      actual: weeklyHours.cp,
      target: modeCfg.budget.cpWeeklyHrs,
    },
    {
      pillar: "Projects/Apps",
      actual: weeklyHours.projectsApps,
      target: modeCfg.budget.projectsAppsWeeklyHrs,
    },
    {
      pillar: "Mistake Audit",
      actual: weeklyHours.review,
      target: modeCfg.budget.reviewWeeklyHrs,
    },
  ];

  const zetamacChartData = [...zetamacSessions].reverse().map((s, idx) => ({
    session: `#${idx + 1}`,
    score: s.score,
    date: s.played_at.slice(5, 10),
  }));

  // 5-Axis Cross-Field Rating Radar (0 - 100) computed strictly from real baseline + logged activity
  const cpSolvedSum =
    (baseline?.cses_solved ?? 0) +
    cpDrills.reduce((acc, c) => acc + c.completed_count, 0);
  const cpTargetSum = Math.max(1, cpDrills.reduce((acc, c) => acc + c.target_count, 0));
  const effCfRating = Math.max(baseline?.cf_rating ?? 0, signals.current_cf_rating);
  const dsaAxis = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (effCfRating / 1650) * 60 + Math.min(1, cpSolvedSum / cpTargetSum) * 40
      )
    )
  );
  const probDone =
    (baseline?.green_book_solved ?? 0) +
    history.reduce(
      (acc, h) =>
        acc + h.log.green_book_ch124 + h.log.green_book_ch567 + h.log.other_prob_problems,
      0
    );
  const quantMathAxis = Math.min(100, Math.round((probDone / 120) * 100));
  const zetBest = Math.max(baseline?.zetamac_best ?? 0, signals.zetamac_best_ever);
  const mentalMathAxis = Math.min(100, Math.round((zetBest / 65) * 100));
  const totalMlHours =
    (baseline?.ml_hours ?? 0) +
    history.reduce((acc, h) => acc + h.log.project_hours, 0);
  const mlProjectsAxis = Math.min(
    100,
    Math.round(
      Math.min(1, totalMlHours / 40) * 40 +
        (signals.worldquant_points / 10000) * 30 +
        (signals.backtester_status.includes("Deployed") ? 15 : 0) +
        (signals.timeseries_status.includes("Deployed") ? 15 : 0)
    )
  );
  const theoryItems = checklist.filter(
    (c) => c.phase_group === "cs229" || c.phase_group === "mit_18642"
  );
  const theoryDone = theoryItems.filter((c) => c.completed === 1).length;
  const totalTheoryHours =
    (baseline?.theory_hours ?? 0) +
    history.reduce((acc, h) => acc + h.log.review_mins / 60, 0);
  const theoryAxis = Math.min(
    100,
    Math.round(
      (theoryDone / Math.max(1, theoryItems.length)) * 50 +
        Math.min(1, totalTheoryHours / 20) * 50
    )
  );

  const radarData = [
    { pillar: "DSA (CF/CSES)", value: dsaAxis },
    { pillar: "Quant Math", value: quantMathAxis },
    { pillar: "Mental Math", value: mentalMathAxis },
    { pillar: "ML / Projects", value: mlProjectsAxis },
    { pillar: "Theory", value: theoryAxis },
  ];

  const handleSaveSignals = async () => {
    await onUpdateSignals({
      current_cf_rating: Number(cfInput) || signals.current_cf_rating,
      worldquant_points: Number(wqInput) || 0,
      virtual_contests_cleared: Number(virtualInput) || 0,
      mocks_completed: Number(mocksInput) || 0,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Row 1: 365-Day Multi-Track Activity Heatmap */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#00A8FF]" />
            <div>
              <div className="whoop-label">365-Day Multi-Track Activity Heatmap</div>
              <h2 className="text-sm font-bold text-white">
                53-Week Consistency Matrix ({heatFilter})
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "DSA", "Quant", "ML", "Zetamac"] as HeatmapFilter[]).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHeatFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    heatFilter === f
                      ? "bg-white text-[#08090A]"
                      : "border border-[#22262C] bg-[#08090A] text-[#8B949E] hover:text-white"
                  }`}
                >
                  {f}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
            {heatmapDays.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date} • ${cell.label}`}
                className="h-3 w-3 rounded-[3px] border border-[#22262C] transition-transform hover:scale-125"
                style={{ backgroundColor: heatCellColor(cell.score) }}
              />
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#22262C] pt-3 text-[11px] text-[#8B949E]">
          <span>
            Active Streak:{" "}
            <strong className="font-mono text-white tabular-nums">
              {snapshot.streakDays}d
            </strong>{" "}
            • 7d Logged:{" "}
            <strong className="font-mono text-[#00A8FF] tabular-nums">
              {weeklyHours.total}h
            </strong>
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <span>Rest</span>
            {["#121417", "#0D3B55", "#006CA6", "#00A8FF", "#00E676"].map((c) => (
              <span
                key={c}
                className="h-2.5 w-2.5 rounded-[2px] border border-[#22262C]"
                style={{ backgroundColor: c }}
              />
            ))}
            <span>Peak</span>
          </div>
        </div>
      </div>

      {/* Row 2: Cross-Field Rating Radar + Codeforces Rating & Daily Solved Velocity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="whoop-card rounded-2xl p-5 lg:col-span-5">
          <div className="mb-2">
            <div className="whoop-label">Cross-Field Rating Radar</div>
            <h3 className="text-sm font-bold text-white">
              Normalized 0–100 Across 5 Quant Axes
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#22262C" />
                <PolarAngleAxis
                  dataKey="pillar"
                  tick={{ fill: "#8B949E", fontSize: 10, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Radar
                  name="Rating"
                  dataKey="value"
                  stroke="#00E676"
                  fill="#00E676"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121417",
                    border: "1px solid #22262C",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="whoop-card rounded-2xl p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="whoop-label text-[#00A8FF]">CP Velocity</div>
              <h3 className="text-sm font-bold text-white">
                Codeforces Rating & Daily Solved Velocity
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#00A8FF]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#00A8FF]" />
                Daily Solved
              </span>
              <span className="flex items-center gap-1.5 text-[#FFD60A]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFD60A]" />
                CF Rating
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cfVelocityData}>
                <CartesianGrid stroke="#22262C" vertical={false} />
                <XAxis dataKey="date" stroke="#8B949E" fontSize={11} />
                <YAxis
                  yAxisId="left"
                  domain={[1000, 1800]}
                  stroke="#FFD60A"
                  fontSize={11}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 10]}
                  stroke="#00A8FF"
                  fontSize={11}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121417",
                    border: "1px solid #22262C",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  yAxisId="right"
                  dataKey="solvedDaily"
                  name="Solved Daily"
                  fill="#00A8FF"
                  radius={[5, 5, 0, 0]}
                  barSize={20}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="cfRating"
                  name="CF Rating"
                  stroke="#FFD60A"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#FFD60A" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Zetamac Progression + Strain vs Recovery + Weekly Budget */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="whoop-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#FFD60A]" />
              <div>
                <div className="whoop-label">Mental Math Velocity</div>
                <h3 className="text-sm font-bold text-white">
                  Zetamac 120s Progression (PR: {signals.zetamac_best_ever})
                </h3>
              </div>
            </div>
            <span className="font-mono text-xs text-[#8B949E] tabular-nums">
              Baseline {signals.zetamac_baseline} → 65+
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={zetamacChartData}>
                <CartesianGrid stroke="#22262C" vertical={false} />
                <XAxis dataKey="date" stroke="#8B949E" fontSize={11} />
                <YAxis domain={[25, 80]} stroke="#8B949E" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121417",
                    border: "1px solid #22262C",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={50}
                  stroke="#FFD60A"
                  strokeDasharray="4 4"
                  label={{ value: "Jan 50+", fill: "#FFD60A", fontSize: 10 }}
                />
                <ReferenceLine
                  y={65}
                  stroke="#00E676"
                  strokeDasharray="4 4"
                  label={{ value: "Spring 65+", fill: "#00E676", fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Zetamac Score"
                  stroke="#FFD60A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#FFD60A" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="whoop-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="whoop-label">7-Day Time Budget</div>
              <h3 className="text-sm font-bold text-white">
                Actual Hours vs {modeCfg.shortLabel} Target ({modeCfg.weeklyHoursTarget}h/wk)
              </h3>
            </div>
            <span className="font-mono text-sm font-bold text-[#00A8FF] tabular-nums">
              {weeklyHours.total}h
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#22262C" horizontal={false} />
                <XAxis type="number" stroke="#8B949E" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="pillar"
                  stroke="#D0D7DE"
                  fontSize={11}
                  width={95}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121417",
                    border: "1px solid #22262C",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="actual"
                  name="Actual (7d hrs)"
                  fill="#00A8FF"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                />
                <Bar
                  dataKey="target"
                  name="Mode Target (hrs)"
                  fill="#2C323B"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Strain vs Recovery Dual-Axis Chart */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="whoop-label text-[#00A8FF]">WHOOP Telemetry</div>
            <h2 className="mt-0.5 text-base font-bold text-white">
              Strain (0–21) vs. Recovery (0–100%)
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-[#00A8FF]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#00A8FF]" />
              Day Strain
            </span>
            <span className="flex items-center gap-1.5 text-[#00E676]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00E676]" />
              Recovery %
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="#22262C" vertical={false} />
              <XAxis dataKey="date" stroke="#8B949E" fontSize={11} tickLine={false} />
              <YAxis
                yAxisId="left"
                domain={[0, 100]}
                stroke="#00E676"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 21]}
                stroke="#00A8FF"
                fontSize={11}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#121417",
                  border: "1px solid #22262C",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <Bar
                yAxisId="right"
                dataKey="strain"
                name="Strain (0–21)"
                fill="#00A8FF"
                radius={[6, 6, 0, 0]}
                barSize={24}
                fillOpacity={0.85}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="recovery"
                name="Recovery %"
                stroke="#00E676"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#00E676", strokeWidth: 0 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Off-Campus Quant Credentials Console */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#00E676]" />
            <div>
              <div className="whoop-label">College-Blind Quant Credentials</div>
              <h3 className="text-sm font-bold text-white">
                Codeforces, WorldQuant BRAIN & Signature Builds
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveSignals}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-4 py-2 text-xs font-bold text-[#08090A] transition hover:bg-[#31F18D]"
          >
            <Check className="h-3.5 w-3.5" />
            {savedToast ? "Saved!" : "Update Signals"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B949E]">
              <span>Codeforces Rating</span>
              <Code2 className="h-3.5 w-3.5 text-[#00A8FF]" />
            </div>
            <input
              type="number"
              value={cfInput}
              onChange={(e) => setCfInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B949E]">
              1350–1450 cal → 1650+ (Jul)
            </div>
          </div>

          <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B949E]">
              <span>Virtuals Cleared</span>
              <Cpu className="h-3.5 w-3.5 text-[#00A8FF]" />
            </div>
            <input
              type="number"
              min={0}
              max={20}
              value={virtualInput}
              onChange={(e) => setVirtualInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B949E]">
              Dec 15 Gate: 3 virtuals @ ~1350+
            </div>
          </div>

          <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B949E]">
              <span>WorldQuant BRAIN Pts</span>
              <Award className="h-3.5 w-3.5 text-[#FFD60A]" />
            </div>
            <input
              type="number"
              min={0}
              value={wqInput}
              onChange={(e) => setWqInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B949E]">
              Gold / Consultant Gate: 10,000 pts
            </div>
          </div>

          <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B949E]">
              <span>Full Mock Interviews</span>
              <TrendingUp className="h-3.5 w-3.5 text-[#00E676]" />
            </div>
            <input
              type="number"
              min={0}
              value={mocksInput}
              onChange={(e) => setMocksInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B949E]">
              Target: 10+ mocks (Jul–Dec 2027)
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {(
            [
              {
                key: "backtester_status",
                title: "Project 1: Realistic Backtester",
                detail: "Transaction costs, slippage, strict walk-forward splits",
                value: signals.backtester_status,
              },
              {
                key: "timeseries_status",
                title: "Project 2: Walk-Forward Time-Series",
                detail: "Ridge/Lasso vs GBDTs, purged splits, IC & MAE",
                value: signals.timeseries_status,
              },
              {
                key: "options_pricer_status",
                title: "Signature Build: C++ Options Pricer",
                detail: "Binomial + Monte Carlo + Greeks vs Black-Scholes",
                value: signals.options_pricer_status,
              },
            ] as const
          ).map((proj) => (
            <div
              key={proj.key}
              className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5"
            >
              <div className="text-xs font-bold text-white">{proj.title}</div>
              <div className="mt-0.5 text-[11px] text-[#8B949E]">{proj.detail}</div>
              <select
                value={proj.value}
                onChange={(e) => onUpdateSignals({ [proj.key]: e.target.value })}
                className="mt-2.5 w-full rounded-lg border border-[#22262C] bg-[#121417] px-2.5 py-1.5 text-xs font-semibold text-[#00A8FF] outline-none"
              >
                <option value="Planned (Phase 2)">Planned (Phase 2)</option>
                <option value="Spec & Anti-Leakage Design">
                  Spec & Anti-Leakage Design
                </option>
                <option value="In Progress">In Progress</option>
                <option value="Deployed + Verified README">
                  Deployed + Verified README
                </option>
                <option value="Planned (July 2027)">Planned (July 2027)</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
