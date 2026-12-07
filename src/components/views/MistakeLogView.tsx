"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import type {
  DashboardSnapshot,
  MistakeCategory,
  MistakeStatus,
} from "@/lib/types";

interface MistakeLogViewProps {
  snapshot: DashboardSnapshot;
  onAddMistake: (payload: {
    problem_title: string;
    source: string;
    category: MistakeCategory;
    root_cause: string;
    pattern: string;
    fix_note: string;
  }) => Promise<void>;
  onUpdateMistake: (payload: {
    id: number;
    status?: MistakeStatus;
    fix_note?: string;
  }) => Promise<void>;
  onDeleteMistake: (id: number) => Promise<void>;
}

const CATEGORIES: Array<"ALL" | MistakeCategory> = [
  "ALL",
  "CP",
  "Probability",
  "Quant-ML",
  "Mock Interview",
];

function getHoursAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000));
}

export function MistakeLogView({
  snapshot,
  onAddMistake,
  onUpdateMistake,
  onDeleteMistake,
}: MistakeLogViewProps) {
  const { mistakes, overdueUpsolvesCount, redoDueCount } = snapshot;
  const [filterCat, setFilterCat] = useState<"ALL" | MistakeCategory>("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | MistakeStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [source, setSource] = useState("CP-31 Sheet / Green Book");
  const [category, setCategory] = useState<MistakeCategory>("CP");
  const [rootCause, setRootCause] = useState("");
  const [pattern, setPattern] = useState("");
  const [fixNote, setFixNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const filtered = mistakes.filter((m) => {
    if (filterCat !== "ALL" && m.category !== filterCat) return false;
    if (filterStatus !== "ALL" && m.status !== filterStatus) return false;
    if (q) {
      const hay = `${m.problem_title} ${m.source} ${m.root_cause} ${m.pattern} ${m.fix_note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAddMistake({
        problem_title: title.trim(),
        source: source.trim() || "Custom",
        category,
        root_cause: rootCause.trim(),
        pattern: pattern.trim(),
        fix_note: fixNote.trim(),
      });
      setTitle("");
      setRootCause("");
      setPattern("");
      setFixNote("");
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">Total Logged</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">
            {mistakes.length}
          </div>
          <div className="text-[11px] text-[#8B98A8]">Rule #5: Day 1 Discipline</div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#FF3B30]">Overdue (&gt;24h SLA)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#FF3B30]">
            {overdueUpsolvesCount}
          </div>
          <div className="text-[11px] text-[#8B98A8]">Upsolve within 24h</div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#FFD60A]">2-Week Redo Queue</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#FFD60A]">
            {redoDueCount}
          </div>
          <div className="text-[11px] text-[#8B98A8]">Spaced repetition pass</div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#16E668]">Upsolved / Mastered</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#16E668]">
            {
              mistakes.filter(
                (m) => m.status === "upsolved" || m.status === "mastered"
              ).length
            }
          </div>
          <div className="text-[11px] text-[#8B98A8]">Root causes locked in</div>
        </div>
      </div>

      {/* Controls & Add Form */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B949E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, root cause, pattern..."
                className="w-52 rounded-lg border border-[#22262C] bg-[#08090A] py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#00A8FF]"
              />
            </div>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilterCat(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filterCat === c
                    ? "bg-white text-[#07090C]"
                    : "border border-white/10 bg-white/[0.03] text-[#8B98A8] hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as "ALL" | MistakeStatus)
              }
              className="rounded-lg border border-[#22262C] bg-[#08090A] px-2.5 py-1.5 text-xs font-semibold text-[#C4CED9] outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending Upsolve</option>
              <option value="upsolved">Upsolved</option>
              <option value="redo_due">2-Week Redo Due</option>
              <option value="mastered">Mastered</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A8FF] px-4 py-2 text-xs font-bold text-[#07090C] transition hover:bg-[#33BAFF]"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Missed Problem
          </button>
        </div>

        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            onSubmit={handleCreate}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#07090C] p-4 md:grid-cols-2"
          >
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Problem title (e.g., Green Book Ch.4 #22 / CF 1945D)"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Source (CP-31, CSES, Zhou, Mock)"
                className="flex-1 rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MistakeCategory)}
                className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="CP">CP</option>
                <option value="Probability">Probability</option>
                <option value="Quant-ML">Quant-ML</option>
                <option value="Mock Interview">Mock Interview</option>
              </select>
            </div>
            <input
              type="text"
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              placeholder="Root cause / failure mode (why you missed it)"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Underlying pattern / invariant"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <input
              type="text"
              value={fixNote}
              onChange={(e) => setFixNote(e.target.value)}
              placeholder="Exact fix / prevention rule"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF] md:col-span-2"
            />
            <div className="flex justify-end gap-2 md:col-span-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#8B98A8] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#16E668] px-4 py-1.5 text-xs font-bold text-[#07090C]"
              >
                {submitting ? "Saving..." : "Save to Mistake Log"}
              </button>
            </div>
          </motion.form>
        )}

        {/* Entries List */}
        <div className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-[#8B98A8]">
              No Mistake Log entries match this filter.
            </div>
          ) : (
            filtered.map((m) => {
              const hrs = getHoursAgo(m.created_at);
              const isOverdue = m.status === "pending" && hrs >= 24;
              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 transition ${
                    isOverdue
                      ? "border-[#FF3B30]/40 bg-[#FF3B30]/5"
                      : "border-[#22262C] bg-[#08090A]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-white/8 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00A8FF]">
                          {m.category}
                        </span>
                        <span className="text-[11px] font-medium text-[#8B98A8]">
                          {m.source}
                        </span>
                        {m.status === "pending" && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isOverdue
                                ? "bg-[#FF3B30]/20 text-[#FF3B30]"
                                : "bg-[#FFD60A]/15 text-[#FFD60A]"
                            }`}
                          >
                            {isOverdue ? (
                              <AlertCircle className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {isOverdue ? `OVERDUE (${hrs}h)` : `24h SLA (${24 - hrs}h left)`}
                          </span>
                        )}
                        {m.status === "redo_due" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD60A]/15 px-2 py-0.5 text-[10px] font-bold text-[#FFD60A]">
                            <RotateCcw className="h-3 w-3" />
                            Redo Due (14 Days)
                          </span>
                        )}
                        {(m.status === "upsolved" || m.status === "mastered") && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#16E668]/15 px-2 py-0.5 text-[10px] font-bold text-[#16E668]">
                            <CheckCircle2 className="h-3 w-3" />
                            {m.status.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1.5 text-sm font-bold text-white">
                        {m.problem_title}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.status !== "upsolved" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMistake({ id: m.id, status: "upsolved" })
                          }
                          className="rounded-lg border border-[#16E668]/35 bg-[#16E668]/15 px-2.5 py-1 text-[11px] font-bold text-[#16E668] hover:bg-[#16E668]/25"
                        >
                          Mark Upsolved
                        </button>
                      )}
                      {m.status !== "redo_due" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMistake({ id: m.id, status: "redo_due" })
                          }
                          className="rounded-lg border border-[#FFD60A]/30 bg-[#FFD60A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FFD60A]"
                        >
                          Queue 2w Redo
                        </button>
                      )}
                      {m.status !== "mastered" && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMistake({ id: m.id, status: "mastered" })
                          }
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                        >
                          Mastered
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteMistake(m.id)}
                        className="rounded-lg p-1.5 text-[#8B98A8] hover:bg-white/10 hover:text-[#FF3B30]"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/6 pt-3 text-xs md:grid-cols-3">
                    <div>
                      <span className="font-semibold text-[#8B98A8]">Root Cause: </span>
                      <span className="text-[#E2E8F0]">{m.root_cause || "—"}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#8B98A8]">Pattern: </span>
                      <span className="text-[#E2E8F0]">{m.pattern || "—"}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#8B98A8]">Fix: </span>
                      <span className="text-[#E2E8F0]">{m.fix_note || "—"}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
