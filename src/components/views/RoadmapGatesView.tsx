"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Flag, Minus, Plus, ShieldAlert } from "lucide-react";
import { getActivePhase, MASTER_PHASES, OVERLOAD_CUT_PRIORITY } from "@/lib/roadmap-data";
import type {
  ApplicationChannel,
  ApplicationStatus,
  ChecklistItem,
  DashboardSnapshot,
  GateStatus,
  QuantSignals,
  TaskItem,
} from "@/lib/types";
import { SpringCheckbox } from "../whoop/SpringCheckbox";
import { InternshipsCrmView } from "./InternshipsCrmView";

interface RoadmapGatesViewProps {
  snapshot: DashboardSnapshot;
  onToggleChecklist: (id: string, completed: boolean) => Promise<void>;
  onUpdateGate: (id: string, status: GateStatus, notes?: string) => Promise<void>;
  onUpdateSignals: (patch: Partial<QuantSignals>) => Promise<void>;
  onAddApplication: (payload: {
    company: string;
    role: string;
    channel: ApplicationChannel;
    contact_name: string;
    contact_info: string;
    status: ApplicationStatus;
    notes: string;
  }) => Promise<void>;
  onUpdateApplication: (payload: {
    id: number;
    status: ApplicationStatus;
  }) => Promise<void>;
  onDeleteApplication: (id: number) => Promise<void>;
}

const CHECKLIST_TABS: Array<{
  key: ChecklistItem["phase_group"];
  label: string;
}> = [
  { key: "phase_1_2", label: "Phase 1–2 (Nov–Jan)" },
  { key: "phase_3_4", label: "Phase 3–4 (Jan–Jul)" },
  { key: "phase_5_6", label: "Phase 5–6 (Aug–2028)" },
  { key: "cs229", label: "CS229 4 Proofs" },
  { key: "mit_18642", label: "MIT 18.642" },
  { key: "iitj_rules", label: "IITJ Rules (a–f)" },
];

export function RoadmapGatesView({
  snapshot,
  onToggleChecklist,
  onUpdateGate,
  onUpdateSignals,
  onAddApplication,
  onUpdateApplication,
  onDeleteApplication,
}: RoadmapGatesViewProps) {
  const { gates, checklist, today, signals } = snapshot;
  const activePhase = getActivePhase(today.date);
  const [activeGroup, setActiveGroup] =
    useState<ChecklistItem["phase_group"]>("phase_1_2");
  const [sectionMode, setSectionMode] = useState<"timeline" | "outreach">("timeline");
  const [bufferTasks, setBufferTasks] = useState<TaskItem[]>([]);

  useEffect(() => {
    fetch(`/api/tasks?date=${encodeURIComponent(today.date)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.tasks) {
          setBufferTasks(
            (j.tasks as TaskItem[]).filter((t) => t.is_buffer_day === 1)
          );
        }
      })
      .catch(() => {});
  }, [today.date]);

  const getPhaseCompletionPct = (phaseId: number) => {
    const groupKey: ChecklistItem["phase_group"] =
      phaseId <= 2 ? "phase_1_2" : phaseId <= 4 ? "phase_3_4" : "phase_5_6";
    const items = checklist.filter((c) => c.phase_group === groupKey);
    if (items.length === 0) return 0;
    const done = items.filter((c) => c.completed === 1).length;
    return Math.round((done / items.length) * 100);
  };

  const visibleItems = checklist.filter((c) => c.phase_group === activeGroup);
  const completedCount = visibleItems.filter((c) => c.completed === 1).length;
  const bufferRemaining = Math.max(
    0,
    signals.buffer_days_total - signals.buffer_days_used
  );

  return (
    <div className="space-y-5">
      {/* Section Switcher + Buffer Days Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="whoop-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 lg:col-span-7">
          <div>
            <div className="whoop-label">Roadmap View</div>
            <h2 className="mt-0.5 text-sm font-bold text-white">
              Timeline, Hard Gates, Buffer Days & Outreach Engine
            </h2>
          </div>
          <div className="flex rounded-xl border border-[#22262C] bg-[#08090A] p-1">
            <button
              type="button"
              onClick={() => setSectionMode("timeline")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sectionMode === "timeline"
                  ? "bg-white text-[#08090A]"
                  : "text-[#8B949E] hover:text-white"
              }`}
            >
              Timeline & Gates
            </button>
            <button
              type="button"
              onClick={() => setSectionMode("outreach")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sectionMode === "outreach"
                  ? "bg-white text-[#08090A]"
                  : "text-[#8B949E] hover:text-white"
              }`}
            >
              Internship CRM ({snapshot.applications.length})
            </button>
          </div>
        </div>

        {/* Buffer Days Tracker */}
        <div className="whoop-card flex items-center justify-between gap-3 rounded-2xl p-4 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22262C] bg-[#08090A] text-[#FFD60A]">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <div className="whoop-label">Buffer Days Reserve</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                {bufferRemaining} left{" "}
                <span className="text-xs font-normal text-[#8B949E]">
                  ({signals.buffer_days_used}/{signals.buffer_days_total} used)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateSignals({
                  buffer_days_used: Math.max(0, signals.buffer_days_used - 1),
                })
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262C] bg-[#08090A] text-white/80 hover:border-[#343A43]"
              title="Restore buffer day"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSignals({
                  buffer_days_used: Math.min(
                    signals.buffer_days_total,
                    signals.buffer_days_used + 1
                  ),
                })
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FFD60A]/35 bg-[#FFD60A]/15 text-[#FFD60A] hover:bg-[#FFD60A]/25"
              title="Log buffer day used"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {sectionMode === "outreach" ? (
        <InternshipsCrmView
          snapshot={snapshot}
          onAddApplication={onAddApplication}
          onUpdateApplication={onUpdateApplication}
          onDeleteApplication={onDeleteApplication}
        />
      ) : (
        <>
          {/* Master Calendar Phases 1–6 */}
          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-3">
              <div className="whoop-label text-[#00A8FF]">
                Master Calendar (Nov 2026 – Dec 2028)
              </div>
              <h2 className="mt-0.5 text-base font-bold text-white">
                6-Phase Trajectory — IIT Jodhpur 2nd Year → Quant PPO
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {MASTER_PHASES.map((phase) => {
                const isActive = phase.id === activePhase.id;
                const pct = getPhaseCompletionPct(phase.id);
                return (
                  <div
                    key={phase.id}
                    className={`rounded-xl border p-4 transition ${
                      isActive
                        ? "border-[#00A8FF]/60 bg-[#00A8FF]/10"
                        : "border-[#22262C] bg-[#08090A]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-[#00A8FF]">
                        {phase.window}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-[#00E676] tabular-nums">
                          {pct}%
                        </span>
                        {isActive && (
                          <span className="rounded-full bg-[#00E676]/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#00E676]">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1 text-sm font-bold text-white">
                      {phase.name}
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#121417]">
                      <motion.div
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={{ type: "spring", stiffness: 160, damping: 24 }}
                        className="h-full bg-[#00E676]"
                      />
                    </div>
                    <p className="mt-2 text-xs text-[#C4CED9]">
                      {phase.objectives}
                    </p>
                    <div className="mt-2 border-t border-[#22262C] pt-2 text-[11px] text-[#8B949E]">
                      <strong className="text-white/90">Exit:</strong>{" "}
                      {phase.exitDeliverables}
                    </div>
                  </div>
                );
              })}
            </div>

            {bufferTasks.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#22262C] pt-3 text-xs">
                <span className="whoop-label text-[#FFD60A]">
                  Scheduled Buffer Days:
                </span>
                {bufferTasks.map((bt) => (
                  <span
                    key={bt.id}
                    className="rounded-lg border border-[#FFD60A]/30 bg-[#FFD60A]/10 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FFD60A]"
                  >
                    {bt.scheduled_date}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Section 09 Hard Gates */}
          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-[#FFD60A]" />
                <div>
                  <div className="whoop-label">Section 09 Exit Criteria</div>
                  <h3 className="text-sm font-bold text-white">
                    Hard Gates & Fall-Behind Contingency Triggers
                  </h3>
                </div>
              </div>
              <span className="font-mono text-xs text-[#8B949E] tabular-nums">
                {gates.filter((g) => g.status === "passed").length}/{gates.length} Passed
              </span>
            </div>

            <div className="space-y-3">
              {gates.map((gate) => (
                <div
                  key={gate.id}
                  className="rounded-xl border border-[#22262C] bg-[#08090A] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md border border-[#22262C] bg-[#121417] px-2 py-1 font-mono text-xs font-bold text-[#FFD60A] tabular-nums">
                        {gate.gate_date}
                      </span>
                      <h4 className="text-sm font-bold text-white">{gate.title}</h4>
                    </div>

                    <select
                      value={gate.status}
                      onChange={(e) =>
                        onUpdateGate(gate.id, e.target.value as GateStatus)
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold outline-none ${
                        gate.status === "passed"
                          ? "border-[#00E676]/40 bg-[#00E676]/15 text-[#00E676]"
                          : gate.status === "at_risk"
                            ? "border-[#FF3B30]/40 bg-[#FF3B30]/15 text-[#FF3B30]"
                            : gate.status === "on_track"
                              ? "border-[#00A8FF]/40 bg-[#00A8FF]/15 text-[#00A8FF]"
                              : "border-[#22262C] bg-[#121417] text-[#8B949E]"
                      }`}
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="on_track">On Track</option>
                      <option value="at_risk">At Risk (Trigger Action)</option>
                      <option value="passed">Passed</option>
                    </select>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                    <div>
                      <span className="font-bold text-white/90">
                        Mandatory Exit Criteria:{" "}
                      </span>
                      <span className="text-[#C4CED9]">
                        {gate.mandatory_criteria}
                      </span>
                    </div>
                    <div className="flex items-start gap-1.5 rounded-lg border border-[#FF3B30]/25 bg-[#FF3B30]/5 px-2.5 py-1.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF3B30]" />
                      <span className="text-[#FFD8D6]">
                        <strong>Fall-Behind Rule:</strong> {gate.fall_behind_action}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 10 Master Progress Checklists */}
          <div className="whoop-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="whoop-label">Section 10 Verification</div>
                <h3 className="text-sm font-bold text-white">
                  Master Checklists, Proofs & Institute Compliance
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
                {completedCount}/{visibleItems.length} Complete
              </span>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {CHECKLIST_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveGroup(t.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeGroup === t.key
                      ? "bg-white text-[#08090A]"
                      : "border border-[#22262C] bg-[#08090A] text-[#8B949E] hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {visibleItems.map((item) => {
                const done = item.completed === 1;
                return (
                  <div
                    key={item.id}
                    onClick={() => onToggleChecklist(item.id, !done)}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      done
                        ? "border-[#00E676]/30 bg-[#00E676]/5"
                        : "border-[#22262C] bg-[#08090A] hover:border-[#2F353D]"
                    }`}
                  >
                    <SpringCheckbox
                      checked={done}
                      accentColor="#00E676"
                      onChange={() => onToggleChecklist(item.id, !done)}
                    />
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          done ? "text-[#00E676] line-through" : "text-white"
                        }`}
                      >
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="mt-0.5 text-[11px] text-[#8B949E]">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Overload Cut Priority Reference */}
          <div className="whoop-card rounded-2xl p-5">
            <div className="whoop-label mb-2">Overload Cut Priority (Page 3)</div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {OVERLOAD_CUT_PRIORITY.map((rule, idx) => (
                <div
                  key={rule}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    idx === 3
                      ? "border-[#00E676]/30 bg-[#00E676]/8 font-semibold text-[#D6FFE6]"
                      : "border-[#22262C] bg-[#08090A] text-[#C4CED9]"
                  }`}
                >
                  {rule}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
