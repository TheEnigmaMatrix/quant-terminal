"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Code2,
  Copy,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import type {
  CodeforcesCache,
  CpDrillItem,
  CsesProblemItem,
  DashboardSnapshot,
} from "@/lib/types";
import { SpringCheckbox } from "../whoop/SpringCheckbox";

interface CsesCfViewProps {
  snapshot: DashboardSnapshot;
  onUpdateDrill: (payload: {
    id: string;
    completed_count?: number;
    completed?: boolean;
  }) => Promise<void>;
}

const CPP_TEMPLATE = `#include <bits/stdc++.h>
using namespace std;
#define int long long
const int MOD = 1e9 + 7;

int modpow(int a, int b, int m = MOD) {
    int res = 1;
    for (a %= m; b > 0; b >>= 1, a = a * a % m)
        if (b & 1) res = res * a % m;
    return res;
}

int32_t main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t = 1;
    // cin >> t;
    while (t--) {
        // Infer target complexity from constraints before coding
    }
    return 0;
}`;

const TRACK_TABS: Array<{ key: "ALL" | CpDrillItem["track"]; label: string }> = [
  { key: "ALL", label: "All Tracks" },
  { key: "cses", label: "CSES Problem Set" },
  { key: "cp31", label: "TLE CP-31 & CF" },
  { key: "cph", label: "CPH Chapters" },
  { key: "atcoder", label: "AtCoder ABC / Edu DP" },
  { key: "virtual", label: "3 Virtuals Litmus" },
];

export function CsesCfView({ snapshot, onUpdateDrill }: CsesCfViewProps) {
  const { cpDrills, signals } = snapshot;
  const [activeTrack, setActiveTrack] = useState<"ALL" | CpDrillItem["track"]>("ALL");
  const [copiedCpp, setCopiedCpp] = useState(false);
  const [cfData, setCfData] = useState<CodeforcesCache | null>(null);
  const [cfHandle, setCfHandle] = useState("enigmadreamer");
  const [cfLoading, setCfLoading] = useState(false);
  const [cfSource, setCfSource] = useState<string>("");
  const [csesProblems, setCsesProblems] = useState<CsesProblemItem[]>([]);

  const loadCf = async (refresh = false, customHandle?: string) => {
    setCfLoading(true);
    try {
      const h = customHandle ?? cfHandle;
      const res = await fetch(
        `/api/codeforces?handle=${encodeURIComponent(h)}${refresh ? "&refresh=1" : ""}`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          source: string;
          data?: CodeforcesCache;
        };
        if (json.data) {
          setCfData(json.data);
          setCfHandle(json.data.handle);
        }
        setCfSource(json.source);
      }
    } finally {
      setCfLoading(false);
    }
  };

  useEffect(() => {
    fetch(`/api/codeforces?handle=${encodeURIComponent(cfHandle)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) {
          setCfData(json.data as CodeforcesCache);
          setCfHandle((json.data as CodeforcesCache).handle);
        }
        if (json?.source) setCfSource(String(json.source));
      })
      .catch(() => {});

    fetch("/api/cses")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.problems) setCsesProblems(j.problems as CsesProblemItem[]);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCsesProblem = async (id: number, nextCompleted: boolean) => {
    soundManager.play(nextCompleted ? "task-complete" : "tick");
    const res = await fetch("/api/cses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, completed: nextCompleted }),
    });
    if (res.ok) {
      const json = (await res.json()) as { problems: CsesProblemItem[] };
      setCsesProblems(json.problems);
    }
  };

  const saveHandleAndSync = async () => {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cf_handle: cfHandle.trim() || "enigmadreamer" }),
    });
    await loadCf(true, cfHandle.trim() || "enigmadreamer");
  };

  const csesPre = cpDrills.find((d) => d.id === "cses-intro-sort")?.completed_count ?? 0;
  const cp31Pre = cpDrills.find((d) => d.id === "cp31-1100-1300")?.completed_count ?? 0;
  const preCalDone = Math.min(15, csesPre) + Math.min(25, cp31Pre);
  const virtualsCleared = cpDrills.filter(
    (d) => d.track === "virtual" && d.completed === 1
  ).length;
  const calibrationUnlocked = preCalDone >= 40 && virtualsCleared >= 3;

  const filtered = cpDrills.filter((d) =>
    activeTrack === "ALL" ? true : d.track === activeTrack
  );

  const copyTemplate = async () => {
    await navigator.clipboard.writeText(CPP_TEMPLATE);
    setCopiedCpp(true);
    setTimeout(() => setCopiedCpp(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Calibration Gate Banner & KPIs */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">40-Problem Pre-Cal Drill</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#00A8FF] tabular-nums">
            {preCalDone} <span className="text-xs font-normal text-[#8B949E]">/ 40</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#08090A]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (preCalDone / 40) * 100)}%` }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
              className="h-full bg-[#00A8FF]"
            />
          </div>
        </div>

        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">3 Virtuals Litmus Test</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#FFD60A] tabular-nums">
            {virtualsCleared} <span className="text-xs font-normal text-[#8B949E]">/ 3</span>
          </div>
          <div className="text-[11px] text-[#8B949E]">~1350+ Div.2 A & B + C</div>
        </div>

        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">Codeforces Rating</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {signals.current_cf_rating}{" "}
            <span className="text-xs font-normal text-[#8B949E]">
              → {signals.target_cf_rating}+
            </span>
          </div>
          <div className="text-[11px] text-[#8B949E]">1350–1450 Specialist → 1650+</div>
        </div>

        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">Live Rated CF Status</div>
          <div className="mt-1.5 flex items-center gap-2">
            {calibrationUnlocked ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#00E676]">
                <ShieldCheck className="h-4 w-4" />
                CLEARED TO PLAY
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#FFD60A]">
                <Lock className="h-4 w-4" />
                LOCKED (PRE-CAL)
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-[#8B949E]">
            Protect 6-contest calibration window
          </div>
        </div>
      </div>

      {/* Live Codeforces Auto-Sync Card */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="whoop-label text-[#00A8FF]">
              Codeforces Auto-Sync ({cfSource || "standby"})
            </div>
            <h2 className="mt-0.5 text-sm font-bold text-white">
              Live Profile, Rating Delta & Topic Breakdown
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={cfHandle}
              onChange={(e) => setCfHandle(e.target.value)}
              placeholder="CF Handle"
              className="w-36 rounded-lg border border-[#22262C] bg-[#08090A] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <button
              type="button"
              onClick={saveHandleAndSync}
              disabled={cfLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00A8FF] px-3 py-1.5 text-xs font-bold text-[#08090A] transition hover:bg-[#33BAFF] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${cfLoading ? "animate-spin" : ""}`} />
              {cfLoading ? "Syncing..." : "Sync Now"}
            </button>
          </div>
        </div>

        {cfData ? (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3">
                <div className="whoop-label text-[9px]">Handle / Rank</div>
                <div className="mt-1 font-mono text-sm font-bold text-white">
                  {cfData.handle}
                </div>
                <div className="text-[11px] capitalize text-[#00A8FF]">
                  {cfData.rank_name}
                </div>
              </div>
              <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3">
                <div className="whoop-label text-[9px]">Rating / Max</div>
                <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {cfData.rating}{" "}
                  <span className="text-xs font-normal text-[#8B949E]">
                    (max {cfData.max_rating})
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3">
                <div className="whoop-label text-[9px]">Last Contest Delta</div>
                <div
                  className="mt-1 font-mono text-lg font-bold tabular-nums"
                  style={{
                    color: cfData.rating_delta >= 0 ? "#00E676" : "#FF3B30",
                  }}
                >
                  {cfData.rating_delta >= 0
                    ? `+${cfData.rating_delta}`
                    : cfData.rating_delta}
                </div>
              </div>
              <div className="rounded-xl border border-[#22262C] bg-[#08090A] p-3">
                <div className="whoop-label text-[9px]">Solved Today</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#00E676] tabular-nums">
                  {cfData.daily_solved_count}
                </div>
              </div>
            </div>

            {cfData.tag_breakdown.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {cfData.tag_breakdown.map((t) => (
                  <span
                    key={t.tag}
                    className="rounded-md border border-[#22262C] bg-[#08090A] px-2 py-1 font-mono text-[11px] text-[#D0D7DE]"
                  >
                    {t.tag}: <strong className="text-[#00A8FF]">{t.count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs text-[#8B949E]">
            Click &quot;Sync CF&quot; to fetch live ratings, daily solved count, and tag breakdown from Codeforces API.
          </p>
        )}
      </div>

      {/* Problem Trackers */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#00A8FF]" />
            <div>
              <div className="whoop-label">Block 3 Execution</div>
              <h2 className="text-sm font-bold text-white">
                CSES, TLE CP-31, CPH & AtCoder Problem Trackers
              </h2>
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {TRACK_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTrack(t.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTrack === t.key
                  ? "bg-white text-[#08090A]"
                  : "border border-[#22262C] bg-[#08090A] text-[#8B949E] hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {filtered.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.completed_count / Math.max(1, item.target_count)) * 100)
            );
            const done = item.completed === 1;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#22262C] bg-[#08090A] p-4 transition hover:border-[#2F353D]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <SpringCheckbox
                      checked={done}
                      accentColor="#00E676"
                      onChange={() =>
                        onUpdateDrill({ id: item.id, completed: !done })
                      }
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#121417] px-2 py-0.5 font-mono text-[10px] font-bold text-[#00A8FF]">
                          {item.tier}
                        </span>
                        <h3
                          className={`text-xs font-bold ${
                            done ? "text-[#00E676]" : "text-white"
                          }`}
                        >
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-[11px] text-[#8B949E]">{item.notes}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDrill({
                          id: item.id,
                          completed_count: Math.max(0, item.completed_count - 1),
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#22262C] bg-[#121417] text-white/80 hover:border-[#343A43]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-16 text-center font-mono text-xs font-bold text-white tabular-nums">
                      {item.completed_count}/{item.target_count}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDrill({
                          id: item.id,
                          completed_count: item.completed_count + 1,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#00A8FF]/30 bg-[#00A8FF]/15 text-[#00A8FF] hover:bg-[#00A8FF]/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#121417]">
                  <motion.div
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ type: "spring", stiffness: 180, damping: 24 }}
                    className="h-full"
                    style={{
                      backgroundColor: done ? "#00E676" : "#00A8FF",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Categorized CSES Problem Checklist */}
      {csesProblems.length > 0 && (
        <div className="whoop-card rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="whoop-label">Categorized SQLite Problem Checklist</div>
              <h3 className="text-sm font-bold text-white">
                CSES Core Problem Set ({csesProblems.filter((p) => p.completed === 1).length}/{csesProblems.length})
              </h3>
            </div>
          </div>

          <div className="space-y-4">
            {Array.from(new Set(csesProblems.map((p) => p.section))).map(
              (sectionName) => {
                const secItems = csesProblems.filter(
                  (p) => p.section === sectionName
                );
                const secDone = secItems.filter((p) => p.completed === 1).length;
                return (
                  <div
                    key={sectionName}
                    className="rounded-xl border border-[#22262C] bg-[#08090A] p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {sectionName}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#00A8FF] tabular-nums">
                        {secDone}/{secItems.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {secItems.map((p) => {
                        const done = p.completed === 1;
                        return (
                          <div
                            key={p.id}
                            onClick={() => toggleCsesProblem(p.id, !done)}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                              done
                                ? "border-[#00E676]/30 bg-[#00E676]/5 text-[#00E676]"
                                : "border-[#22262C] bg-[#121417] text-[#D0D7DE] hover:border-[#2F353D]"
                            }`}
                          >
                            <SpringCheckbox
                              checked={done}
                              accentColor="#00E676"
                              onChange={() => toggleCsesProblem(p.id, !done)}
                            />
                            <span className="truncate font-semibold">{p.title}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* 25-Line C++ Template */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#00E676]" />
            <div>
              <div className="whoop-label">Pre-Calibration Setup</div>
              <h3 className="text-sm font-bold text-white">
                25-Line C++ Speed Template (fast_io + int64 + modpow)
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={copyTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#22262C] bg-[#08090A] px-3 py-1.5 text-xs font-bold text-white hover:border-[#343A43]"
          >
            {copiedCpp ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#00E676]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy C++
              </>
            )}
          </button>
        </div>

        <pre className="overflow-x-auto rounded-xl border border-[#22262C] bg-[#08090A] p-4 font-mono text-xs leading-relaxed text-[#D0D7DE]">
          {CPP_TEMPLATE}
        </pre>
      </div>
    </div>
  );
}
