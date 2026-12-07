"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  BookMarked,
  Briefcase,
  Flag,
  LayoutDashboard,
  Zap,
} from "lucide-react";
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
import { InternshipsCrmView } from "./views/InternshipsCrmView";
import { JournalView } from "./views/JournalView";
import { MistakeLogView } from "./views/MistakeLogView";
import { RoadmapGatesView } from "./views/RoadmapGatesView";
import { StrainAnalyticsView } from "./views/StrainAnalyticsView";
import { TodayOverviewView } from "./views/TodayOverviewView";
import { ZetamacTrainerModal } from "./whoop/ZetamacTrainerModal";

type NavTab =
  | "overview"
  | "analytics"
  | "mistakes"
  | "roadmap"
  | "internships"
  | "journal";

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", shortLabel: "Today", icon: LayoutDashboard },
  { id: "analytics", label: "Strain & Grind", shortLabel: "Strain", icon: Activity },
  { id: "mistakes", label: "Mistake Log", shortLabel: "Mistakes", icon: AlertOctagon },
  { id: "roadmap", label: "Roadmap & Gates", shortLabel: "Gates", icon: Flag },
  { id: "internships", label: "Internships CRM", shortLabel: "Apps", icon: Briefcase },
  { id: "journal", label: "WHOOP Journal", shortLabel: "Journal", icon: BookMarked },
];

export function QuantTerminalApp({
  initialSnapshot,
}: {
  initialSnapshot: DashboardSnapshot;
}) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [zetamacOpen, setZetamacOpen] = useState(false);

  const mutate = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) {
      const updated = (await res.json()) as DashboardSnapshot;
      setSnapshot(updated);
    }
  };

  const handleUpdateDailyLog = (patch: Partial<DailyLog>) =>
    mutate("/api/daily-log", "PATCH", {
      date: snapshot.today.date,
      ...patch,
    });

  const handleSaveZetamac = (payload: {
    score: number;
    correct_count: number;
    accuracy: number;
    duration_sec: number;
  }) => mutate("/api/zetamac", "POST", payload);

  const handleUpdateSignals = (patch: Partial<QuantSignals>) =>
    mutate("/api/roadmap", "PATCH", { type: "signals", signals: patch });

  const handleAddMistake = (payload: {
    problem_title: string;
    source: string;
    category: MistakeCategory;
    root_cause: string;
    pattern: string;
    fix_note: string;
  }) => mutate("/api/mistakes", "POST", payload);

  const handleUpdateMistake = (payload: {
    id: number;
    status?: MistakeStatus;
    fix_note?: string;
  }) => mutate("/api/mistakes", "PATCH", payload);

  const handleDeleteMistake = (id: number) =>
    mutate(`/api/mistakes?id=${id}`, "DELETE");

  const handleToggleChecklist = (id: string, completed: boolean) =>
    mutate("/api/roadmap", "PATCH", { type: "checklist", id, completed });

  const handleUpdateGate = (id: string, status: GateStatus, notes?: string) =>
    mutate("/api/roadmap", "PATCH", { type: "gate", id, status, notes });

  const handleAddApplication = (payload: {
    company: string;
    role: string;
    channel: ApplicationChannel;
    contact_name: string;
    contact_info: string;
    status: ApplicationStatus;
    notes: string;
  }) => mutate("/api/applications", "POST", payload);

  const handleUpdateApplication = (payload: {
    id: number;
    status: ApplicationStatus;
  }) => mutate("/api/applications", "PATCH", payload);

  const handleDeleteApplication = (id: number) =>
    mutate(`/api/applications?id=${id}`, "DELETE");

  const { todayMetrics, signals, overdueUpsolvesCount } = snapshot;
  const recoveryColor =
    todayMetrics.recoveryZone === "green"
      ? "#16E668"
      : todayMetrics.recoveryZone === "yellow"
        ? "#FFD60A"
        : "#FF3B30";

  return (
    <div className="min-h-screen bg-[#07090C] pb-24 lg:flex lg:pb-0">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/8 lg:bg-[#0B0F15] lg:p-5">
        <div>
          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#07090C] font-black text-sm tracking-tighter">
              QT
            </div>
            <div>
              <div className="text-sm font-black tracking-wider text-white uppercase">
                Quant Terminal
              </div>
              <div className="text-[10px] font-bold tracking-[0.14em] text-[#8B98A8] uppercase">
                WHOOP Performance OS
              </div>
            </div>
          </div>

          {/* Live Compact Telemetry Pill */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-[#07090C] p-3">
            <div>
              <div className="whoop-label text-[9px]">Recovery</div>
              <div
                className="font-mono text-lg font-extrabold"
                style={{ color: recoveryColor }}
              >
                {todayMetrics.recovery}%
              </div>
            </div>
            <div>
              <div className="whoop-label text-[9px]">Strain</div>
              <div className="font-mono text-lg font-extrabold text-[#00A8FF]">
                {todayMetrics.strain.toFixed(1)}
              </div>
            </div>
          </div>

          <nav className="mt-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-[#8B98A8] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[#00A8FF]" : "text-[#8B98A8]"
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.id === "mistakes" && overdueUpsolvesCount > 0 && (
                    <span className="rounded-full bg-[#FF3B30] px-1.5 py-0.5 font-mono text-[10px] text-white">
                      {overdueUpsolvesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/8 pt-4">
          <button
            type="button"
            onClick={() => setZetamacOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A8FF] px-3 py-2.5 text-xs font-bold text-[#07090C] transition hover:bg-[#33BAFF]"
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            Quick Zetamac 120s
          </button>
          <div className="rounded-xl border border-white/8 bg-[#07090C] p-3 text-[11px] text-[#8B98A8]">
            <div className="font-bold text-white">IIT Jodhpur • 2nd Yr CSE</div>
            <div className="mt-0.5">
              {signals.cgpa.toFixed(2)} CGPA • IOQM/RMO • CF {signals.current_cf_rating}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-6xl">
          {/* Mobile Header */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-black text-[#07090C]">
                QT
              </div>
              <div>
                <div className="text-xs font-black tracking-wider text-white uppercase">
                  Quant Terminal
                </div>
                <div className="text-[10px] text-[#8B98A8]">
                  REC {todayMetrics.recovery}% • STRAIN {todayMetrics.strain.toFixed(1)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setZetamacOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#00A8FF] px-3 py-1.5 text-xs font-bold text-[#07090C]"
            >
              <Zap className="h-3.5 w-3.5" />
              Zetamac
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === "overview" && (
                <TodayOverviewView
                  snapshot={snapshot}
                  onUpdateDailyLog={handleUpdateDailyLog}
                  onOpenZetamac={() => setZetamacOpen(true)}
                  onNavigate={(tab) => setActiveTab(tab as NavTab)}
                />
              )}
              {activeTab === "analytics" && (
                <StrainAnalyticsView
                  snapshot={snapshot}
                  onUpdateSignals={handleUpdateSignals}
                />
              )}
              {activeTab === "mistakes" && (
                <MistakeLogView
                  snapshot={snapshot}
                  onAddMistake={handleAddMistake}
                  onUpdateMistake={handleUpdateMistake}
                  onDeleteMistake={handleDeleteMistake}
                />
              )}
              {activeTab === "roadmap" && (
                <RoadmapGatesView
                  snapshot={snapshot}
                  onToggleChecklist={handleToggleChecklist}
                  onUpdateGate={handleUpdateGate}
                />
              )}
              {activeTab === "internships" && (
                <InternshipsCrmView
                  snapshot={snapshot}
                  onAddApplication={handleAddApplication}
                  onUpdateApplication={handleUpdateApplication}
                  onDeleteApplication={handleDeleteApplication}
                />
              )}
              {activeTab === "journal" && (
                <JournalView
                  snapshot={snapshot}
                  onUpdateDailyLog={handleUpdateDailyLog}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile WHOOP-Style Bottom Tab Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-white/10 bg-[#0B0F15]/95 px-1 py-2 backdrop-blur-lg lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1 text-[10px] font-bold ${
                active ? "text-[#00A8FF]" : "text-[#8B98A8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Built-in 120s Zetamac Mental Math Modal */}
      <ZetamacTrainerModal
        open={zetamacOpen}
        onClose={() => setZetamacOpen(false)}
        bestEver={signals.zetamac_best_ever}
        onSaveSession={handleSaveZetamac}
      />
    </div>
  );
}
