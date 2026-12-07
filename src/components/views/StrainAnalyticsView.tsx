"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Check, Code2, Cpu, TrendingUp, Zap } from "lucide-react";
import { OPERATING_MODES } from "@/lib/roadmap-data";
import type { DashboardSnapshot, QuantSignals } from "@/lib/types";

interface StrainAnalyticsViewProps {
  snapshot: DashboardSnapshot;
  onUpdateSignals: (patch: Partial<QuantSignals>) => Promise<void>;
}

export function StrainAnalyticsView({
  snapshot,
  onUpdateSignals,
}: StrainAnalyticsViewProps) {
  const { history, signals, today, weeklyHours, zetamacSessions } = snapshot;
  const modeCfg = OPERATING_MODES[today.operating_mode];

  const [cfInput, setCfInput] = useState(String(signals.current_cf_rating));
  const [wqInput, setWqInput] = useState(String(signals.worldquant_points));
  const [virtualInput, setVirtualInput] = useState(
    String(signals.virtual_contests_cleared)
  );
  const [mocksInput, setMocksInput] = useState(String(signals.mocks_completed));
  const [savedToast, setSavedToast] = useState(false);

  const chartData = history.slice(-14).map((h) => ({
    date: h.log.date.slice(5),
    strain: h.metrics.strain,
    recovery: h.metrics.recovery,
    hours: h.metrics.totalHours,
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

  const zetamacChartData = [...zetamacSessions]
    .reverse()
    .map((s, idx) => ({
      session: `#${idx + 1}`,
      score: s.score,
      date: s.played_at.slice(5, 10),
    }));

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
      {/* Dual-Axis Strain vs Recovery Chart */}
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
            <span className="flex items-center gap-1.5 text-[#16E668]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16E668]" />
              Recovery %
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                domain={[0, 100]}
                stroke="#16E668"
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
                  backgroundColor: "#0E1319",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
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
                stroke="#16E668"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#16E668", strokeWidth: 0 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weekly Budget Adherence + Zetamac Progression */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="whoop-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="whoop-label">7-Day Time Budget</div>
              <h3 className="text-sm font-bold text-white">
                Actual Hours vs {modeCfg.shortLabel} Target ({modeCfg.weeklyHoursTarget}h/wk)
              </h3>
            </div>
            <span className="font-mono text-sm font-bold text-[#00A8FF]">
              {weeklyHours.total}h
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="pillar"
                  stroke="#C4CED9"
                  fontSize={11}
                  width={95}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0E1319",
                    border: "1px solid rgba(255,255,255,0.12)",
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
                  fill="rgba(255,255,255,0.2)"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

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
            <span className="font-mono text-xs text-[#8B98A8]">
              Baseline {signals.zetamac_baseline} → 65+
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={zetamacChartData}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis domain={[25, 80]} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0E1319",
                    border: "1px solid rgba(255,255,255,0.12)",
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
                  stroke="#16E668"
                  strokeDasharray="4 4"
                  label={{ value: "Spring 65+", fill: "#16E668", fontSize: 10 }}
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
      </div>

      {/* Off-Campus Quant Credentials & Signals Console */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#16E668]" />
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16E668] px-4 py-2 text-xs font-bold text-[#07090C] transition hover:bg-[#31F17E]"
          >
            <Check className="h-3.5 w-3.5" />
            {savedToast ? "Saved!" : "Update Signals"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B98A8]">
              <span>Codeforces Rating</span>
              <Code2 className="h-3.5 w-3.5 text-[#8B5CF6]" />
            </div>
            <input
              type="number"
              value={cfInput}
              onChange={(e) => setCfInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#10151C] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B98A8]">
              Target: 1350–1450 cal → 1650+ (Jul)
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B98A8]">
              <span>Virtuals Cleared</span>
              <Cpu className="h-3.5 w-3.5 text-[#00A8FF]" />
            </div>
            <input
              type="number"
              min={0}
              max={20}
              value={virtualInput}
              onChange={(e) => setVirtualInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#10151C] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B98A8]">
              Gate (Dec 15): 3 virtuals @ ~1350+
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B98A8]">
              <span>WorldQuant BRAIN Pts</span>
              <Award className="h-3.5 w-3.5 text-[#FFD60A]" />
            </div>
            <input
              type="number"
              min={0}
              value={wqInput}
              onChange={(e) => setWqInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#10151C] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B98A8]">
              Gold / Consultant Gate: 10,000 pts
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#0A0E13] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#8B98A8]">
              <span>Full Mock Interviews</span>
              <TrendingUp className="h-3.5 w-3.5 text-[#16E668]" />
            </div>
            <input
              type="number"
              min={0}
              value={mocksInput}
              onChange={(e) => setMocksInput(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#10151C] px-2.5 py-1.5 font-mono text-lg font-bold text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="mt-1.5 text-[11px] text-[#8B98A8]">
              Target: 10+ mocks (Jul–Dec 2027)
            </div>
          </div>
        </div>

        {/* Project Portfolio Anti-Leakage Statuses */}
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
              className="rounded-xl border border-white/8 bg-[#0A0E13] p-3.5"
            >
              <div className="text-xs font-bold text-white">{proj.title}</div>
              <div className="mt-0.5 text-[11px] text-[#8B98A8]">{proj.detail}</div>
              <select
                value={proj.value}
                onChange={(e) =>
                  onUpdateSignals({ [proj.key]: e.target.value })
                }
                className="mt-2.5 w-full rounded-lg border border-white/10 bg-[#10151C] px-2.5 py-1.5 text-xs font-semibold text-[#00A8FF] outline-none"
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
