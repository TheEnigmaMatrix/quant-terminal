"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
import { TopDock, type DockTab } from "./TopDock";
import { AnalyticsView } from "./views/AnalyticsView";
import { CsesCfView } from "./views/CsesCfView";
import { MistakeLogView } from "./views/MistakeLogView";
import { RoadmapGatesView } from "./views/RoadmapGatesView";
import { TodayView } from "./views/TodayView";
import { LogDayModal } from "./whoop/LogDayModal";
import { ZetamacTrainerModal } from "./whoop/ZetamacTrainerModal";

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
    if (
      payload.completed ||
      updated?.cpDrills.find((d) => d.id === payload.id)?.completed === 1
    ) {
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
      <TopDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        recovery={todayMetrics.recovery}
        recoveryColor={recoveryColor}
        strain={todayMetrics.strain}
        overdueUpsolvesCount={overdueUpsolvesCount}
        examActive={examActive}
        onToggleExamMode={handleToggleExamMode}
        muted={muted}
        onToggleMute={toggleMute}
        onOpenZetamac={() => setZetamacOpen(true)}
        onOpenLogDay={() => setLogDayOpen(true)}
      />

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
              <TodayView
                snapshot={snapshot}
                onUpdateDailyLog={handleUpdateDailyLog}
                onOpenZetamac={() => setZetamacOpen(true)}
                onOpenLogDay={() => setLogDayOpen(true)}
                onNavigate={setActiveTab}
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

      <ZetamacTrainerModal
        open={zetamacOpen}
        onClose={() => setZetamacOpen(false)}
        bestEver={signals.zetamac_best_ever}
        onSaveSession={handleSaveZetamac}
      />

      <LogDayModal
        key={today.date + today.updated_at}
        open={logDayOpen}
        onClose={() => setLogDayOpen(false)}
        today={today}
        overdueUpsolvesCount={overdueUpsolvesCount}
        yesterdayStrain={yesterdayStrain}
        onSave={handleUpdateDailyLog}
        onSnapshotUpdate={setSnapshot}
      />
    </div>
  );
}
