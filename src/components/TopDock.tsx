"use client";

import { motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  Code2,
  Flag,
  LayoutDashboard,
  PlusCircle,
  ShieldAlert,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { soundManager } from "@/lib/sounds";

export type DockTab = "today" | "analytics" | "roadmap" | "cses" | "mistakes";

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

interface TopDockProps {
  activeTab: DockTab;
  onSelectTab: (tab: DockTab) => void;
  overdueUpsolvesCount: number;
  examActive: boolean;
  onToggleExamMode: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRecalibrate: () => void;
  onOpenLogDay: () => void;
}

export function TopDock({
  activeTab,
  onSelectTab,
  overdueUpsolvesCount,
  examActive,
  onToggleExamMode,
  muted,
  onToggleMute,
  onOpenRecalibrate,
  onOpenLogDay,
}: TopDockProps) {
  return (
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#22262C] bg-[#121417]/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
        {/* Brand Mark */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white font-mono text-xs font-black tracking-tighter text-[#08090A]">
            QT
          </div>
          <span className="hidden text-xs font-extrabold tracking-wider text-white uppercase sm:inline">
            Quant Lab
          </span>
        </div>

        {/* Centered Pill Navbar with Framer Motion layoutId */}
        <nav
          aria-label="Primary Navigation"
          className="order-3 flex w-full items-center justify-center gap-1 overflow-x-auto rounded-xl bg-[#08090A] p-1 lg:order-2 lg:w-auto"
        >
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundManager.play("tick");
                  onSelectTab(item.id);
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
                    <span className="rounded-full bg-[#FF3B30] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
                      {overdueUpsolvesCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Side Controls: Exam Mode, Mute, Recalibrate, Log Day */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
          <button
            type="button"
            role="switch"
            aria-checked={examActive}
            onClick={onToggleExamMode}
            title="Toggle Exam-Week Maintenance Mode"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
              examActive
                ? "border-[#FFD60A] bg-[#FFD60A]/15 text-[#FFD60A]"
                : "border-[#22262C] bg-[#08090A] text-[#8B949E] hover:text-white"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Exam Mode</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            title={muted ? "Unmute sound effects" : "Mute sound effects"}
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
            onClick={onOpenRecalibrate}
            aria-label="Recalibrate baseline"
            title="Recalibrate baseline"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#22262C] bg-[#08090A] text-[#8B949E] transition hover:border-[#343A43] hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenLogDay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-3.5 py-1.5 text-xs font-extrabold text-[#08090A] transition hover:bg-[#2BF28A]"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Log Day
          </button>
        </div>
      </div>
    </header>
  );
}
