"use client";

import { useState } from "react";
import { CheckSquare, Flag, ShieldAlert, Square } from "lucide-react";
import { getActivePhase, MASTER_PHASES } from "@/lib/roadmap-data";
import type { ChecklistItem, DashboardSnapshot, GateStatus } from "@/lib/types";

interface RoadmapGatesViewProps {
  snapshot: DashboardSnapshot;
  onToggleChecklist: (id: string, completed: boolean) => Promise<void>;
  onUpdateGate: (id: string, status: GateStatus, notes?: string) => Promise<void>;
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
}: RoadmapGatesViewProps) {
  const { gates, checklist, today } = snapshot;
  const activePhase = getActivePhase(today.date);
  const [activeGroup, setActiveGroup] =
    useState<ChecklistItem["phase_group"]>("phase_1_2");

  const visibleItems = checklist.filter((c) => c.phase_group === activeGroup);
  const completedCount = visibleItems.filter((c) => c.completed === 1).length;

  return (
    <div className="space-y-5">
      {/* Master Calendar Phases 1–6 */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-3">
          <div className="whoop-label text-[#00A8FF]">Master Calendar (Nov 2026 – Dec 2028)</div>
          <h2 className="mt-0.5 text-base font-bold text-white">
            6-Phase Trajectory — IIT Jodhpur 2nd Year → Quant PPO
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {MASTER_PHASES.map((phase) => {
            const isActive = phase.id === activePhase.id;
            return (
              <div
                key={phase.id}
                className={`rounded-xl border p-4 transition ${
                  isActive
                    ? "border-[#00A8FF]/50 bg-[#00A8FF]/10"
                    : "border-white/8 bg-[#0A0E13]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[#00A8FF]">
                    {phase.window}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-[#16E668]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#16E668]">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-bold text-white">{phase.name}</div>
                <p className="mt-1.5 text-xs text-[#C4CED9]">{phase.objectives}</p>
                <div className="mt-2 border-t border-white/8 pt-2 text-[11px] text-[#8B98A8]">
                  <strong className="text-white/90">Exit:</strong> {phase.exitDeliverables}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 09 Hard Gates & Fall-Behind Rules */}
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
          <span className="text-xs text-[#8B98A8]">
            {gates.filter((g) => g.status === "passed").length}/{gates.length} Passed
          </span>
        </div>

        <div className="space-y-3">
          {gates.map((gate) => (
            <div
              key={gate.id}
              className="rounded-xl border border-white/8 bg-[#0A0E13] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-white/8 px-2 py-1 font-mono text-xs font-bold text-[#FFD60A]">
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
                      ? "border-[#16E668]/40 bg-[#16E668]/15 text-[#16E668]"
                      : gate.status === "at_risk"
                        ? "border-[#FF3B30]/40 bg-[#FF3B30]/15 text-[#FF3B30]"
                        : gate.status === "on_track"
                          ? "border-[#00A8FF]/40 bg-[#00A8FF]/15 text-[#00A8FF]"
                          : "border-white/10 bg-[#10151C] text-[#8B98A8]"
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
                  <span className="font-bold text-white/90">Mandatory Exit Criteria: </span>
                  <span className="text-[#C4CED9]">{gate.mandatory_criteria}</span>
                </div>
                <div className="flex items-start gap-1.5 rounded-lg border border-[#FF3B30]/20 bg-[#FF3B30]/5 px-2.5 py-1.5">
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
          <span className="font-mono text-xs font-bold text-[#16E668]">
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
                  ? "bg-white text-[#07090C]"
                  : "border border-white/10 bg-white/[0.03] text-[#8B98A8] hover:text-white"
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
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleChecklist(item.id, !done)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  done
                    ? "border-[#16E668]/30 bg-[#16E668]/8"
                    : "border-white/8 bg-[#0A0E13] hover:border-white/20"
                }`}
              >
                {done ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#16E668]" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#8B98A8]" />
                )}
                <div>
                  <div
                    className={`text-xs font-bold ${
                      done ? "text-[#16E668] line-through" : "text-white"
                    }`}
                  >
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div className="mt-0.5 text-[11px] text-[#8B98A8]">
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
