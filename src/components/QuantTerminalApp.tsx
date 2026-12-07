"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  Code2,
  Flag,
  LayoutDashboard,
  PlusCircle,
  ShieldAlert,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";
import type {
  ApplicationChannel,
  ApplicationStatus,
  DailyLog,
  DashboardSnapshot,
  GateStatus,
  MistakeCategory,
  MistakeStatus,
  QuantSignals,
} from "@/lib/types";
import { AnalyticsView } from "./views/AnalyticsView";
import { CsesCfView } from "./views/CsesCfView";
import { MistakeLogView } from "./views/MistakeLogView";
import { RoadmapGatesView } from "./views/RoadmapGatesView";
import { TodayOverviewView } from "./views/TodayOverviewView";
import { LogDayModal } from "./whoop/LogDayModal";
import { ZetamacTrainerModal } from "./whoop/ZetamacTrainerModal";

type DockTab = "today" | "analytics" | "roadmap" | "cses" | "mistakes";

const DOCK_ITEMS: Array<{
  id: DockTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "today", label: "Today", icon: LayoutDashboard },
  { id: "analytics", label: "Analytics", icon: Activity },
  { id: "roadmap", label: "Roadmap", icon: Flag },
  { id: "cses", label: "CSES & CF", icon: Code2 },
  { id: "mistakes", label: "Mistakes", icon: AlertOctagon },
];

export function QuantTerminalApp({
  initialSnapshot,
}: {
  initialSnapshot: DashboardSnapshot;
}) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [activeTab, setActiveTab] = useState<DockTab>("today");
  const [zetamacOpen, setZetamacOpen] = useState(false);
  const [logDayOpen, setLogDayOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => soundManager.isMuted());

  const toggleMute = () => {
    const nextMuted = soundManager.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) soundManager.play("tick");
  };

  const mutate = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) {
      const updated = (await res.json()) as DashboardSnapshot;
      setSnapshot(updated);
      return updated;
    }
    return null;
  };

  const handleUpdateDailyLog = async (patch: Partial<DailyLog>) => {
    const prevStrain = snapshot.todayMetrics.strain;
    const targetMin = snapshot.todayMetrics.strainTargetMin;
    const updated = await mutate("/api/daily-log", "PATCH", {
      date: snapshot.today.date,
      ...patch,
    });
    if (
      updated &&
      prevStrain < targetMin &&
      updated.todayMetrics.strain >= updated.todayMetrics.strainTargetMin
    ) {
      soundManager.play("ring-closed");
    } else {
      soundManager.play("tick");
    }
  };

  const handleToggleExamMode = async () => {
    const nextExam = snapshot.today.exam_week === 1 ? 0 : 1;
    soundManager.play("tick");
    await Promise.all([
      mutate("/api/daily-log", "PATCH", {
        date: snapshot.today.date,
        exam_week: nextExam,
        operating_mode: nextExam === 1 ? "exam_maintenance" : "normal_term",
      }),
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam_week_mode: nextExam ? "1" : "0" }),
      }),
    ]);
  };

  const handleSaveZetamac = async (payload: {
    score: number;
    correct_count: number;
    accuracy: number;
    duration_sec: number;
  }) => {
    await mutate("/api/zetamac", "POST", payload);
  };

  const handleUpdateSignals = async (patch: Partial<QuantSignals>) => {
    soundManager.play("tick");
    await mutate("/api/roadmap", "PATCH", { type: "signals", signals: patch });
  };

  const handleUpdateDrill = async (payload: {
    id: string;
    completed_count?: number;
    completed?: boolean;
  }) => {
    const updated = await mutate("/api/roadmap", "PATCH", {
      type: "cp_drill",
      ...payload,
    });
    if (payload.completed || updated?.cpDrills.find((d) => d.id === payload.id)?.completed === 1) {
      soundManager.play("task-complete");
    } else {
      soundManager.play("tick");
    }
  };

  const handleAddMistake = async (payload: {
    problem_title: string;
    source: string;
    category: MistakeCategory;
    root_cause: string;
    pattern: string;
    fix_note: string;
  }) => {
    await mutate("/api/mistakes", "POST", payload);
  };

  const handleUpdateMistake = async (payload: {
    id: number;
    status?: MistakeStatus;
    fix_note?: string;
  }) => {
    if (payload.status === "upsolved" || payload.status === "mastered") {
      soundManager.play("task-complete");
    } else {
      soundManager.play("tick");
    }
    await mutate("/api/mistakes", "PATCH", payload);
  };

  const handleDeleteMistake = async (id: number) => {
    await mutate(`/api/mistakes?id=${id}`, "DELETE");
  };

  const handleToggleChecklist = async (id: string, completed: boolean) => {
    if (completed) {
      soundManager.play("task-complete");
    } else {
      soundManager.play("tick");
    }
    await mutate("/api/roadmap", "PATCH", { type: "checklist", id, completed });
  };

  const handleUpdateGate = async (
    id: string,
    status: GateStatus,
    notes?: string
  ) => {
    if (status === "passed") {
      soundManager.play("ring-closed");
    }
    await mutate("/api/roadmap", "PATCH", { type: "gate", id, status, notes });
  };

  const handleAddApplication = async (payload: {
    company: string;
    role: string;
    channel: ApplicationChannel;
    contact_name: string;
    contact_info: string;
    status: ApplicationStatus;
    notes: string;
  }) => {
    await mutate("/api/applications", "POST", payload);
  };

  const handleUpdateApplication = async (payload: {
    id: number;
    status: ApplicationStatus;
  }) => {
    await mutate("/api/applications", "PATCH", payload);
  };

  const handleDeleteApplication = async (id: number) => {
    await mutate(`/api/applications?id=${id}`, "DELETE");
  };

  const { today, todayMetrics, history, signals, overdueUpsolvesCount } = snapshot;
  const examActive = today.exam_week === 1;
  const recoveryColor =
    todayMetrics.recoveryZone === "green"
      ? "#00E676"
      : todayMetrics.recoveryZone === "yellow"
        ? "#FFD60A"
        : "#FF3B30";

  const yesterdayStrain =
    history.length >= 2 ? history[history.length - 2].metrics.strain : 12.0;

  return (
    <div className="min-h-screen bg-[#08090A] text-[#F4F7FA]">
      {/* Minimal Floating Top Dock */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#22262C] bg-[#121417]/95 px-3 py-2 shadow-2xl backdrop-blur-md">
          {/* Brand + Live Telemetry */}
          <div className="flex items-center gap-2.5 pl-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white font-mono text-xs font-black tracking-tighter text-[#08090A]">
              QT
            </div>
            <div className="hidden sm:block">
              <div className="text-xs font-extrabold tracking-wider text-white uppercase">
                Quant Lab
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tabular-nums">
                <span style={{ color: recoveryColor }}>
                  {todayMetrics.recovery}% REC
                </span>
                <span className="text-[#8B949E]">•</span>
                <span className="text-[#00A8FF]">
                  {todayMetrics.strain.toFixed(1)} STRAIN
                </span>
              </div>
            </div>
          </div>

          {/* Centered Pill Navbar with Framer Motion layoutId */}
          <nav className="order-3 flex w-full items-center justify-center gap-1 overflow-x-auto rounded-xl border border-[#22262C] bg-[#08090A] p-1 lg:order-2 lg:w-auto">
            {DOCK_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundManager.play("tick");
                    setActiveTab(item.id);
                  }}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    active ? "text-[#08090A]" : "text-[#8B949E] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-dock-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-white"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                    {item.id === "mistakes" && overdueUpsolvesCount > 0 && (
                      <span className="rounded-full bg-[#FF3B30] px-1.5 py-0.2 font-mono text-[10px] text-white">
                        {overdueUpsolvesCount}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Side Dock Controls: Exam-Week Mode + Sound + Log Day */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            <button
              type="button"
              onClick={handleToggleExamMode}
              title="Toggle Exam-Week Maintenance Mode (Protects 9.79 CGPA)"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                examActive
                  ? "border-[#FFD60A] bg-[#FFD60A]/15 text-[#FFD60A]"
                  : "border-[#22262C] bg-[#08090A] text-[#8B949E] hover:text-white"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {examActive ? "Exam Mode ON" : "Exam Mode"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              title={muted ? "Unmute UI feedback sounds" : "Mute UI feedback sounds"}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#22262C] bg-[#08090A] text-[#8B949E] transition hover:border-[#343A43] hover:text-white"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#FF3B30]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#00A8FF]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setZetamacOpen(true)}
              title="Launch 120s Zetamac Drill"
              className="hidden h-8 items-center gap-1 rounded-xl border border-[#22262C] bg-[#08090A] px-2.5 text-[11px] font-bold text-[#00A8FF] transition hover:border-[#00A8FF]/50 sm:inline-flex"
            >
              <Zap className="h-3.5 w-3.5" />
              120s
            </button>

            <button
              type="button"
              onClick={() => setLogDayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-3.5 py-1.5 text-xs font-extrabold text-[#08090A] transition hover:bg-[#2BF28A]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Log Day
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === "today" && (
              <TodayOverviewView
                snapshot={snapshot}
                onUpdateDailyLog={handleUpdateDailyLog}
                onOpenZetamac={() => setZetamacOpen(true)}
                onOpenLogDay={() => setLogDayOpen(true)}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === "analytics" && (
              <AnalyticsView
                snapshot={snapshot}
                onUpdateSignals={handleUpdateSignals}
              />
            )}
            {activeTab === "roadmap" && (
              <RoadmapGatesView
                snapshot={snapshot}
                onToggleChecklist={handleToggleChecklist}
                onUpdateGate={handleUpdateGate}
                onUpdateSignals={handleUpdateSignals}
                onAddApplication={handleAddApplication}
                onUpdateApplication={handleUpdateApplication}
                onDeleteApplication={handleDeleteApplication}
              />
            )}
            {activeTab === "cses" && (
              <CsesCfView snapshot={snapshot} onUpdateDrill={handleUpdateDrill} />
            )}
            {activeTab === "mistakes" && (
              <MistakeLogView
                snapshot={snapshot}
                onAddMistake={handleAddMistake}
                onUpdateMistake={handleUpdateMistake}
                onDeleteMistake={handleDeleteMistake}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Built-in 120s Zetamac Mental Math Modal */}
      <ZetamacTrainerModal
        open={zetamacOpen}
        onClose={() => setZetamacOpen(false)}
        bestEver={signals.zetamac_best_ever}
        onSaveSession={handleSaveZetamac}
      />

      {/* WHOOP Log Day Modal */}
      <LogDayModal
        key={today.date + today.updated_at}
        open={logDayOpen}
        onClose={() => setLogDayOpen(false)}
        today={today}
        overdueUpsolvesCount={overdueUpsolvesCount}
        yesterdayStrain={yesterdayStrain}
        onSave={handleUpdateDailyLog}
      />
    </div>
  );
}
