import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { computeDayMetrics } from "./whoop-engine";
import type {
  ApplicationEntry,
  ChecklistItem,
  CpDrillItem,
  DailyLog,
  DashboardSnapshot,
  HardGate,
  MistakeEntry,
  QuantSignals,
  ZetamacSession,
} from "./types";

declare global {
  var __quantDb: Database.Database | undefined;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function shiftDateIso(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getDb(): Database.Database {
  if (globalThis.__quantDb) {
    return globalThis.__quantDb;
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "quant-terminal.db");
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  initSchema(db);
  migrateSchema(db);
  seedIfEmpty(db);
  seedCpDrillsIfEmpty(db);
  seedExtensionsIfEmpty(db);

  globalThis.__quantDb = db;
  return db;
}

function migrateSchema(db: Database.Database) {
  const cols = db
    .prepare("PRAGMA table_info(quant_signals)")
    .all() as Array<{ name: string }>;
  const names = new Set(cols.map((c) => c.name));
  if (!names.has("buffer_days_used")) {
    db.exec(
      "ALTER TABLE quant_signals ADD COLUMN buffer_days_used INTEGER NOT NULL DEFAULT 0"
    );
  }
  if (!names.has("buffer_days_total")) {
    db.exec(
      "ALTER TABLE quant_signals ADD COLUMN buffer_days_total INTEGER NOT NULL DEFAULT 14"
    );
  }
}

function seedCpDrillsIfEmpty(db: Database.Database) {
  const cnt = db
    .prepare("SELECT COUNT(*) as cnt FROM cp_drills")
    .get() as { cnt: number };
  if (cnt.cnt > 0) return;

  const insert = db.prepare(`
    INSERT INTO cp_drills (id, track, tier, title, target_count, completed_count, completed, notes)
    VALUES (@id, @track, @tier, @title, @target_count, @completed_count, @completed, @notes)
  `);

  const rows: CpDrillItem[] = [
    {
      id: "cses-intro-sort",
      track: "cses",
      tier: "Pre-Cal (Days 1–12)",
      title: "CSES Introductory + Sorting & Searching",
      target_count: 15,
      completed_count: 15,
      completed: 1,
      notes: "Completed 15 core problems with fast_io & int64 template.",
    },
    {
      id: "cses-dp",
      track: "cses",
      tier: "Months 2–3",
      title: "CSES Dynamic Programming",
      target_count: 19,
      completed_count: 3,
      completed: 0,
      notes: "Dice Combinations -> Grid Paths -> Edit Distance.",
    },
    {
      id: "cses-graphs",
      track: "cses",
      tier: "Months 2–3",
      title: "CSES Graph Algorithms",
      target_count: 20,
      completed_count: 0,
      completed: 0,
      notes: "BFS/DFS, Dijkstra, Bellman-Ford, DSU & Topo Sort.",
    },
    {
      id: "cses-trees-math",
      track: "cses",
      tier: "Months 4–5",
      title: "CSES Tree Algorithms & Mathematics",
      target_count: 20,
      completed_count: 0,
      completed: 0,
      notes: "Combinatorics, Modular Inverse, Binary Lifting.",
    },
    {
      id: "cp31-1100-1300",
      track: "cp31",
      tier: "Pre-Cal (Days 1–12)",
      title: "TLE CP-31 Sheet (1100–1300 Rating)",
      target_count: 25,
      completed_count: 17,
      completed: 0,
      notes: "Optimize for Accepted on first submission; 0 overflow bugs.",
    },
    {
      id: "cp31-1400-1500",
      track: "cp31",
      tier: "Months 2–3",
      title: "TLE CP-31 Sheet (1400–1500 Rating)",
      target_count: 31,
      completed_count: 0,
      completed: 0,
      notes: "Greedy invariants, DP states & binary search on answer.",
    },
    {
      id: "cf-prob-games-dp",
      track: "cp31",
      tier: "Months 4–5",
      title: "CF Probabilities, Games & DP Tags (1500–1700)",
      target_count: 30,
      completed_count: 0,
      completed: 0,
      notes: "Direct Quant OA overlap: expected value DP & Nim/Grundy.",
    },
    {
      id: "cph-1-6",
      track: "cph",
      tier: "Pre-Cal + Month 1",
      title: "CPH Ch. 1–6 (STL, Sorting, Binary Search, Greedy)",
      target_count: 6,
      completed_count: 4,
      completed: 0,
      notes: "20-min targeted chapter skim -> immediate coding.",
    },
    {
      id: "cph-7-11-16",
      track: "cph",
      tier: "Months 2–3",
      title: "CPH Ch. 7 & 11–16 (DP, Graphs, Trees, DSU)",
      target_count: 7,
      completed_count: 0,
      completed: 0,
      notes: "Never read linearly; match topic to CP-31/CSES block.",
    },
    {
      id: "atcoder-edudp",
      track: "atcoder",
      tier: "Months 4–5",
      title: "AtCoder Educational DP Contest (A–Z)",
      target_count: 26,
      completed_count: 0,
      completed: 0,
      notes: "Essential DP state transitions & bitmask/probability DP.",
    },
    {
      id: "atcoder-abc-def",
      track: "atcoder",
      tier: "Weekly Saturday",
      title: "AtCoder ABC Tasks D, E, F (Quant OA Mirror)",
      target_count: 15,
      completed_count: 1,
      completed: 0,
      notes: "Mandatory Saturday contest + 24h Mistake Log upsolve.",
    },
    {
      id: "virtual-1",
      track: "virtual",
      tier: "Litmus Test (Dec 12–15)",
      title: "Virtual Contest #1 (Strict 2h Div.2/3)",
      target_count: 1,
      completed_count: 1,
      completed: 1,
      notes: "Solved A & B cleanly; upsolved C (int64 overflow).",
    },
    {
      id: "virtual-2",
      track: "virtual",
      tier: "Litmus Test (Dec 12–15)",
      title: "Virtual Contest #2 (Target ~1350+ perf)",
      target_count: 1,
      completed_count: 0,
      completed: 0,
      notes: "Scheduled before Dec 15 calibration gate.",
    },
    {
      id: "virtual-3",
      track: "virtual",
      tier: "Litmus Test (Dec 12–15)",
      title: "Virtual Contest #3 (Final Calibration Unlock)",
      target_count: 1,
      completed_count: 0,
      completed: 0,
      notes: "Unlocks 6-contest live rated Codeforces calibration window.",
    },
  ];

  const tx = db.transaction(() => {
    for (const r of rows) insert.run(r);
  });
  tx();
}

function seedExtensionsIfEmpty(db: Database.Database) {
  // 1. Seed settings
  const settingsCnt = db
    .prepare("SELECT COUNT(*) as cnt FROM settings")
    .get() as { cnt: number };
  if (settingsCnt.cnt === 0) {
    const insertSetting = db.prepare(
      "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
    );
    insertSetting.run("cf_handle", "enigmadreamer");
    insertSetting.run("exam_week_mode", "0");
    insertSetting.run("buffer_interval_days", "8");
  }

  // Load roadmap_seed.json if present
  let seedData: {
    cses_sections?: Array<{ section: string; problems: string[] }>;
    buffer_days_cadence?: { upcoming_buffer_dates?: string[] };
  } = {};
  const seedPath = path.join(process.cwd(), "data", "roadmap_seed.json");
  if (fs.existsSync(seedPath)) {
    try {
      seedData = JSON.parse(fs.readFileSync(seedPath, "utf-8"));
    } catch {
      seedData = {};
    }
  }

  // 2. Seed cses_problems
  const csesCnt = db
    .prepare("SELECT COUNT(*) as cnt FROM cses_problems")
    .get() as { cnt: number };
  if (csesCnt.cnt === 0) {
    const sections = seedData.cses_sections ?? [
      {
        section: "Introductory Problems",
        problems: ["Weird Algorithm", "Missing Number", "Repetitions", "Increasing Array"],
      },
      {
        section: "Sorting and Searching",
        problems: ["Distinct Numbers", "Apartments", "Ferris Wheel", "Concert Tickets"],
      },
      {
        section: "Dynamic Programming",
        problems: ["Dice Combinations", "Minimizing Coins", "Grid Paths"],
      },
    ];
    const insertCses = db.prepare(
      "INSERT INTO cses_problems (section, title, completed, completed_at) VALUES (?, ?, ?, ?)"
    );
    const nowIso = new Date().toISOString();
    const tx = db.transaction(() => {
      for (const sec of sections) {
        sec.problems.forEach((title, idx) => {
          const preDone =
            sec.section === "Introductory Problems" ||
            (sec.section === "Sorting and Searching" && idx < 4);
          insertCses.run(
            sec.section,
            title,
            preDone ? 1 : 0,
            preDone ? nowIso : null
          );
        });
      }
    });
    tx();
  }

  // 3. Seed today + upcoming 7 days of tasks (including Buffer Day)
  const taskCnt = db
    .prepare("SELECT COUNT(*) as cnt FROM tasks")
    .get() as { cnt: number };
  if (taskCnt.cnt === 0) {
    const today = getLocalTodayIso();
    const insertTask = db.prepare(`
      INSERT INTO tasks (scheduled_date, title, pillar, quota_label, is_buffer_day, completed, completed_at)
      VALUES (?, ?, ?, ?, ?, 0, NULL)
    `);
    const tx = db.transaction(() => {
      for (let offset = 0; offset <= 7; offset++) {
        const d = shiftDateIso(today, offset);
        const isBuffer = offset === 6; // Day +6 serves as next scheduled Buffer Day
        if (isBuffer) {
          insertTask.run(
            d,
            "Buffer Day: 24h Mistake Log Audit, 2-Week Redos & Carryover Catch-Up",
            "buffer",
            "Buffer Reserve",
            1
          );
        } else {
          insertTask.run(d, "3x Zetamac 120s + 5m Fraction Drills", "zetamac", "3 rounds", 0);
          insertTask.run(d, "Green Book: 2x Ch 1/2/4 + 2x Ch 5/6/7", "prob", "4 problems", 0);
          insertTask.run(d, "CP-31 (1100-1300) + CPH Chapter Drill", "cp", "3 problems", 0);
          insertTask.run(d, "MIT 18.642 / CS229 Proof Derivation", "theory", "30 mins", 0);
          insertTask.run(d, "Backtester / Quant-ML Anti-Leakage Build", "project", "45 mins", 0);
        }
      }
    });
    tx();
  }
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_logs (
      date TEXT PRIMARY KEY,
      operating_mode TEXT NOT NULL DEFAULT 'normal_term',
      zetamac_rounds INTEGER NOT NULL DEFAULT 0,
      zetamac_best INTEGER NOT NULL DEFAULT 0,
      mental_math_mins INTEGER NOT NULL DEFAULT 0,
      green_book_ch124 INTEGER NOT NULL DEFAULT 0,
      green_book_ch567 INTEGER NOT NULL DEFAULT 0,
      other_prob_problems INTEGER NOT NULL DEFAULT 0,
      cp_cses_solved INTEGER NOT NULL DEFAULT 0,
      cp_31_solved INTEGER NOT NULL DEFAULT 0,
      cp_atcoder_solved INTEGER NOT NULL DEFAULT 0,
      cp_cf_rating INTEGER NOT NULL DEFAULT 1200,
      virtual_contests INTEGER NOT NULL DEFAULT 0,
      live_contests INTEGER NOT NULL DEFAULT 0,
      upsolves_done INTEGER NOT NULL DEFAULT 0,
      project_hours REAL NOT NULL DEFAULT 0,
      applications_sent INTEGER NOT NULL DEFAULT 0,
      review_mins INTEGER NOT NULL DEFAULT 0,
      sleep_hours REAL NOT NULL DEFAULT 7.5,
      focus_quality INTEGER NOT NULL DEFAULT 4,
      stress_level INTEGER NOT NULL DEFAULT 2,
      exam_week INTEGER NOT NULL DEFAULT 0,
      cgpa_protected INTEGER NOT NULL DEFAULT 1,
      journal_notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      problem_title TEXT NOT NULL,
      source TEXT NOT NULL,
      category TEXT NOT NULL,
      root_cause TEXT NOT NULL,
      pattern TEXT NOT NULL,
      fix_note TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      upsolved_at TEXT,
      redo_due_date TEXT
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      channel TEXT NOT NULL,
      contact_name TEXT NOT NULL DEFAULT '',
      contact_info TEXT NOT NULL DEFAULT '',
      date_applied TEXT,
      follow_up_date TEXT,
      status TEXT NOT NULL DEFAULT 'target',
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY,
      phase_group TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS hard_gates (
      id TEXT PRIMARY KEY,
      gate_date TEXT NOT NULL,
      title TEXT NOT NULL,
      mandatory_criteria TEXT NOT NULL,
      fall_behind_action TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS quant_signals (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      current_cf_rating INTEGER NOT NULL DEFAULT 1200,
      target_cf_rating INTEGER NOT NULL DEFAULT 1650,
      virtual_contests_cleared INTEGER NOT NULL DEFAULT 0,
      zetamac_baseline INTEGER NOT NULL DEFAULT 38,
      zetamac_best_ever INTEGER NOT NULL DEFAULT 46,
      worldquant_points INTEGER NOT NULL DEFAULT 0,
      worldquant_status TEXT NOT NULL DEFAULT 'Not Started',
      imc_prosperity_rank TEXT NOT NULL DEFAULT 'Upcoming (Mar 2027)',
      kaggle_medal_status TEXT NOT NULL DEFAULT 'Planned (Spring 2027)',
      cgpa REAL NOT NULL DEFAULT 9.79,
      mocks_completed INTEGER NOT NULL DEFAULT 0,
      backtester_status TEXT NOT NULL DEFAULT 'Planned (Phase 2)',
      timeseries_status TEXT NOT NULL DEFAULT 'Planned (Phase 2)',
      options_pricer_status TEXT NOT NULL DEFAULT 'Planned (July 2027)',
      buffer_days_used INTEGER NOT NULL DEFAULT 0,
      buffer_days_total INTEGER NOT NULL DEFAULT 14,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cp_drills (
      id TEXT PRIMARY KEY,
      track TEXT NOT NULL,
      tier TEXT NOT NULL,
      title TEXT NOT NULL,
      target_count INTEGER NOT NULL,
      completed_count INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS zetamac_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      played_at TEXT NOT NULL,
      score INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      accuracy REAL NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 120,
      mode TEXT NOT NULL DEFAULT 'default_120s'
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scheduled_date TEXT NOT NULL,
      title TEXT NOT NULL,
      pillar TEXT NOT NULL,
      quota_label TEXT NOT NULL DEFAULT '',
      is_buffer_day INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS cses_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section TEXT NOT NULL,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cf_cache (
      handle TEXT PRIMARY KEY,
      rating INTEGER NOT NULL DEFAULT 0,
      max_rating INTEGER NOT NULL DEFAULT 0,
      rank_name TEXT NOT NULL DEFAULT 'unrated',
      rating_delta INTEGER NOT NULL DEFAULT 0,
      daily_solved_count INTEGER NOT NULL DEFAULT 0,
      tag_breakdown_json TEXT NOT NULL DEFAULT '[]',
      recent_submissions_json TEXT NOT NULL DEFAULT '[]',
      fetched_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: Database.Database) {
  const rowCount = db
    .prepare("SELECT COUNT(*) as cnt FROM daily_logs")
    .get() as { cnt: number };

  if (rowCount.cnt > 0) return;

  const today = getLocalTodayIso();
  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    // Seed 8 days of Phase 1 Launchpad telemetry ending today
    const seedDays: Array<Partial<DailyLog> & { offset: number }> = [
      {
        offset: -7,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 38,
        mental_math_mins: 5,
        green_book_ch124: 2,
        green_book_ch567: 1,
        cp_cses_solved: 3,
        cp_31_solved: 2,
        cp_cf_rating: 1200,
        upsolves_done: 1,
        project_hours: 0.5,
        review_mins: 20,
        sleep_hours: 7.5,
        focus_quality: 4,
        stress_level: 2,
        journal_notes:
          "Day 1 Launchpad: Built 25-line C++ template with fast_io & modular arithmetic. Baseline Zetamac 38.",
      },
      {
        offset: -6,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 40,
        mental_math_mins: 5,
        green_book_ch124: 2,
        green_book_ch567: 2,
        cp_cses_solved: 4,
        cp_31_solved: 2,
        cp_cf_rating: 1200,
        upsolves_done: 1,
        project_hours: 0.5,
        review_mins: 15,
        sleep_hours: 7.8,
        focus_quality: 4,
        stress_level: 2,
        journal_notes:
          "Emailed IITJ Training Cell regarding Summer 2027 remote internship rules. Knocked out CSES Introductory.",
      },
      {
        offset: -5,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 41,
        mental_math_mins: 5,
        green_book_ch124: 2,
        green_book_ch567: 2,
        cp_cses_solved: 3,
        cp_31_solved: 3,
        cp_cf_rating: 1200,
        upsolves_done: 2,
        project_hours: 0.6,
        review_mins: 20,
        sleep_hours: 7.2,
        focus_quality: 4,
        stress_level: 3,
        journal_notes:
          "Started CS229 Lec 2 & derived Matrix OLS projection geometry P = X(X^T X)^-1 X^T on blank paper.",
      },
      {
        offset: -4,
        operating_mode: "normal_term",
        zetamac_rounds: 2,
        zetamac_best: 42,
        mental_math_mins: 5,
        green_book_ch124: 1,
        green_book_ch567: 1,
        cp_cses_solved: 2,
        cp_31_solved: 3,
        cp_cf_rating: 1200,
        upsolves_done: 1,
        project_hours: 0.5,
        review_mins: 15,
        sleep_hours: 6.4,
        focus_quality: 3,
        stress_level: 3,
        journal_notes:
          "Quiz week pressure — kept daily Zetamac & Green Book alive without sacrificing coursework.",
      },
      {
        offset: -3,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 44,
        mental_math_mins: 6,
        green_book_ch124: 2,
        green_book_ch567: 2,
        cp_cses_solved: 3,
        cp_31_solved: 4,
        cp_cf_rating: 1200,
        upsolves_done: 2,
        project_hours: 0.8,
        review_mins: 25,
        sleep_hours: 8.1,
        focus_quality: 5,
        stress_level: 2,
        journal_notes:
          "High recovery day: proved Ridge vs Lasso collinearity & Bayes Mean/Median estimators from scratch.",
      },
      {
        offset: -2,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 45,
        mental_math_mins: 6,
        green_book_ch124: 2,
        green_book_ch567: 2,
        cp_cses_solved: 0,
        cp_31_solved: 5,
        cp_cf_rating: 1200,
        virtual_contests: 1,
        upsolves_done: 1,
        project_hours: 0.7,
        review_mins: 30,
        sleep_hours: 7.4,
        focus_quality: 4,
        stress_level: 2,
        journal_notes:
          "Virtual Contest #1 (Div. 2): Solved A & B cleanly, missed C on 32-bit overflow edge case. Logged to Mistake Log.",
      },
      {
        offset: -1,
        operating_mode: "normal_term",
        zetamac_rounds: 3,
        zetamac_best: 46,
        mental_math_mins: 5,
        green_book_ch124: 2,
        green_book_ch567: 2,
        cp_cses_solved: 0,
        cp_31_solved: 4,
        cp_cf_rating: 1200,
        upsolves_done: 2,
        project_hours: 1.0,
        review_mins: 35,
        sleep_hours: 7.9,
        focus_quality: 5,
        stress_level: 2,
        journal_notes:
          "Sunday audit + MIT 18.642 Lecture 1 (Pts II & III). Upsolved Virtual #1 C cleanly.",
      },
      {
        offset: 0,
        operating_mode: "normal_term",
        zetamac_rounds: 2,
        zetamac_best: 46,
        mental_math_mins: 5,
        green_book_ch124: 2,
        green_book_ch567: 1,
        cp_cses_solved: 0,
        cp_31_solved: 2,
        cp_cf_rating: 1200,
        upsolves_done: 1,
        project_hours: 0.5,
        review_mins: 15,
        sleep_hours: 7.8,
        focus_quality: 4,
        stress_level: 2,
        journal_notes:
          "Morning Launchpad check-in: 30/40 pre-calibration CP drill complete. Preparing Virtual Contest #2.",
      },
    ];

    const insertLog = db.prepare(`
      INSERT INTO daily_logs (
        date, operating_mode, zetamac_rounds, zetamac_best, mental_math_mins,
        green_book_ch124, green_book_ch567, other_prob_problems,
        cp_cses_solved, cp_31_solved, cp_atcoder_solved, cp_cf_rating,
        virtual_contests, live_contests, upsolves_done,
        project_hours, applications_sent, review_mins,
        sleep_hours, focus_quality, stress_level, exam_week, cgpa_protected,
        journal_notes, updated_at
      ) VALUES (
        @date, @operating_mode, @zetamac_rounds, @zetamac_best, @mental_math_mins,
        @green_book_ch124, @green_book_ch567, @other_prob_problems,
        @cp_cses_solved, @cp_31_solved, @cp_atcoder_solved, @cp_cf_rating,
        @virtual_contests, @live_contests, @upsolves_done,
        @project_hours, @applications_sent, @review_mins,
        @sleep_hours, @focus_quality, @stress_level, @exam_week, @cgpa_protected,
        @journal_notes, @updated_at
      )
    `);

    for (const d of seedDays) {
      insertLog.run({
        date: shiftDateIso(today, d.offset),
        operating_mode: d.operating_mode ?? "normal_term",
        zetamac_rounds: d.zetamac_rounds ?? 0,
        zetamac_best: d.zetamac_best ?? 0,
        mental_math_mins: d.mental_math_mins ?? 0,
        green_book_ch124: d.green_book_ch124 ?? 0,
        green_book_ch567: d.green_book_ch567 ?? 0,
        other_prob_problems: d.other_prob_problems ?? 0,
        cp_cses_solved: d.cp_cses_solved ?? 0,
        cp_31_solved: d.cp_31_solved ?? 0,
        cp_atcoder_solved: d.cp_atcoder_solved ?? 0,
        cp_cf_rating: d.cp_cf_rating ?? 1200,
        virtual_contests: d.virtual_contests ?? 0,
        live_contests: d.live_contests ?? 0,
        upsolves_done: d.upsolves_done ?? 0,
        project_hours: d.project_hours ?? 0,
        applications_sent: d.applications_sent ?? 0,
        review_mins: d.review_mins ?? 0,
        sleep_hours: d.sleep_hours ?? 7.5,
        focus_quality: d.focus_quality ?? 4,
        stress_level: d.stress_level ?? 2,
        exam_week: d.exam_week ?? 0,
        cgpa_protected: d.cgpa_protected ?? 1,
        journal_notes: d.journal_notes ?? "",
        updated_at: nowIso,
      });
    }

    // Seed Quant Signals
    db.prepare(`
      INSERT INTO quant_signals (
        id, current_cf_rating, target_cf_rating, virtual_contests_cleared,
        zetamac_baseline, zetamac_best_ever, worldquant_points, worldquant_status,
        imc_prosperity_rank, kaggle_medal_status, cgpa, mocks_completed,
        backtester_status, timeseries_status, options_pricer_status, updated_at
      ) VALUES (
        1, 1200, 1650, 1,
        38, 46, 0, 'Pre-Registration (Dec 16)',
        'Upcoming (Mar 2027)', 'Planned (Spring 2027)', 9.79, 0,
        'Spec & Anti-Leakage Design', 'Planned (Phase 2)', 'Planned (July 2027)', @updated_at
      )
    `).run({ updated_at: nowIso });

    // Seed Zetamac Sessions
    const insertZet = db.prepare(`
      INSERT INTO zetamac_sessions (played_at, score, correct_count, accuracy, duration_sec, mode)
      VALUES (@played_at, @score, @correct_count, @accuracy, 120, 'default_120s')
    `);
    [38, 40, 41, 42, 44, 45, 46].forEach((score, idx) => {
      insertZet.run({
        played_at: `${shiftDateIso(today, idx - 7)}T08:30:00.000Z`,
        score,
        correct_count: score,
        accuracy: 93 + (idx % 5),
      });
    });

    // Seed Mistake Log
    const insertMistake = db.prepare(`
      INSERT INTO mistakes (
        created_at, problem_title, source, category, root_cause, pattern, fix_note, status, upsolved_at, redo_due_date
      ) VALUES (
        @created_at, @problem_title, @source, @category, @root_cause, @pattern, @fix_note, @status, @upsolved_at, @redo_due_date
      )
    `);

    insertMistake.run({
      created_at: `${shiftDateIso(today, -2)}T18:10:00.000Z`,
      problem_title: "Codeforces Div.2 C — Prefix Product Overflow",
      source: "Virtual Contest #1",
      category: "CP",
      root_cause: "Used 32-bit int accumulator before casting to long long in loop",
      pattern: "Always default #define int long long in C++ template & test n=2e5 max constraints",
      fix_note: "Re-coded in 7 mins using int64 + modular helper; passed all system tests.",
      status: "upsolved",
      upsolved_at: `${shiftDateIso(today, -1)}T10:15:00.000Z`,
      redo_due_date: shiftDateIso(today, 12),
    });

    insertMistake.run({
      created_at: `${shiftDateIso(today, -1)}T09:40:00.000Z`,
      problem_title: "Green Book Ch.4 #18 — Drunk Passenger Conditioning",
      source: "Zhou Green Book Ch.4",
      category: "Probability",
      root_cause: "Failed to condition on symmetry between seat 1 and seat 100",
      pattern: "Symmetry invariant + absorbing states before brute-forcing recurrence",
      fix_note: "Rederive on blank paper in 2-week spaced repetition cycle.",
      status: "redo_due",
      upsolved_at: `${shiftDateIso(today, -1)}T11:00:00.000Z`,
      redo_due_date: shiftDateIso(today, 13),
    });

    insertMistake.run({
      created_at: `${today}T07:50:00.000Z`,
      problem_title: "CP-31 (1300) — Binary Search on Monotonic Subsegment",
      source: "TLE Eliminators CP-31",
      category: "CP",
      root_cause: "Off-by-one invariant on hi = mid vs hi = mid - 1 when predicate flips",
      pattern: "Canonical [lo, hi] half-open check helper with invariant comment",
      fix_note: "Pending 24-hour clean re-implementation without looking at editorial.",
      status: "pending",
      upsolved_at: null,
      redo_due_date: shiftDateIso(today, 14),
    });

    // Seed Hard Gates (Section 09)
    const insertGate = db.prepare(`
      INSERT INTO hard_gates (id, gate_date, title, mandatory_criteria, fall_behind_action, status, notes)
      VALUES (@id, @gate_date, @title, @mandatory_criteria, @fall_behind_action, @status, @notes)
    `);
    const gates: HardGate[] = [
      {
        id: "gate-dec-05",
        gate_date: "2026-12-05",
        title: "Admin Foundation Gate",
        mandatory_criteria:
          "IIT Jodhpur internship rules confirmed in writing; accounts, Mistake Log & tracker live.",
        fall_behind_action:
          "Follow up in person with the training cell; do not begin cold outreach until eligibility rules are verified.",
        status: "on_track",
        notes: "Email sent to Training Cell; Mistake Log & Tracker active in Quant Terminal.",
      },
      {
        id: "gate-dec-15",
        gate_date: "2026-12-15",
        title: "Pre-Calibration & Proofs Gate",
        mandatory_criteria:
          "40-problem CP drill + 3 virtual contests (~1350+); 4 CS229 proofs mastered on blank paper.",
        fall_behind_action:
          "Do not play live rated CF yet—complete 15 more CP-31 (1200–1300) problems and 2 more virtuals before calibrating.",
        status: "on_track",
        notes: "30/40 CP problems done; 1/3 virtuals cleared; 3/4 CS229 proofs derived.",
      },
      {
        id: "gate-jan-15",
        gate_date: "2027-01-15",
        title: "Winter Proof Build Gate",
        mandatory_criteria:
          "2–3 quant-ML projects deployed with honest READMEs; Resume v2 reviewed; 100+ targets listed; WorldQuant active.",
        fall_behind_action:
          "Ship your top 2 projects (Backtester + Time-Series) and launch applications on Jan 16 regardless—do not delay outreach for polish.",
        status: "upcoming",
        notes: "Backtester architecture scoped with strict walk-forward split.",
      },
      {
        id: "gate-mar-15",
        gate_date: "2027-03-15",
        title: "Outreach Volume & Midpoint Gate",
        mandatory_criteria:
          "100+ internship apps sent; Green Book ~75%+ complete; Zetamac 55+; IQC Stage 1 active; CF ~1450.",
        fall_behind_action:
          "Double down on cold emails and alumni referrals; trigger the backup startup/NGO plan early; pause non-essential finance reading.",
        status: "upcoming",
        notes: "",
      },
      {
        id: "gate-apr-15",
        gate_date: "2027-04-15",
        title: "Summer 2027 Written Offer Gate",
        mandatory_criteria:
          "Written Summer 2027 internship offer in hand (45+ days, remote); IMC Prosperity completed.",
        fall_behind_action:
          "Switch fully to the backup plan to lock an institute-approved 45-day role before April 30.",
        status: "upcoming",
        notes: "",
      },
      {
        id: "gate-apr-30",
        gate_date: "2027-04-30",
        title: "Institute Approval & Green Book Gate",
        mandatory_criteria:
          "Formal institute approval granted; Green Book finished; transitioning to Heard on the Street.",
        fall_behind_action:
          "Escalate immediately with the internship cell carrying your signed offer letter.",
        status: "upcoming",
        notes: "",
      },
      {
        id: "gate-jul-31",
        gate_date: "2027-07-31",
        title: "Peak Credentials Gate",
        mandatory_criteria:
          "Internship done (certificate, report, LOR); CF 1600+; WorldQuant Gold; C++ Options Pricer live.",
        fall_behind_action:
          "Submit institute paperwork first; protect probability and projects over chasing extra CF rating points.",
        status: "upcoming",
        notes: "",
      },
      {
        id: "gate-aug-31",
        gate_date: "2027-08-31",
        title: "Quant Recruiting Launch Gate",
        mandatory_criteria:
          "Final quant resume live; rolling prop/hedge fund/bank applications and alumni outreach underway; weekly mocks active.",
        fall_behind_action:
          "Prioritize earliest rolling firms first and immediately raise mock frequency to 2/week.",
        status: "upcoming",
        notes: "",
      },
    ];
    for (const g of gates) insertGate.run(g);

    // Seed Master Checklist Items (Section 10 + CS229 + MIT 18.642 + IITJ Rules)
    const insertCheck = db.prepare(`
      INSERT INTO checklist_items (id, phase_group, title, subtitle, completed, completed_at)
      VALUES (@id, @phase_group, @title, @subtitle, @completed, @completed_at)
    `);
    const checks: ChecklistItem[] = [
      // Phase 1-2
      {
        id: "p12-1",
        phase_group: "phase_1_2",
        title: "IIT Jodhpur Summer 2027 internship rules confirmed in writing",
        subtitle: "Verify stipend, paperwork, pre-start approval & remote eligibility",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-2",
        phase_group: "phase_1_2",
        title: "Accounts live; Mistake Log, Application Tracker, and baseline Zetamac recorded",
        subtitle: "GitHub, LinkedIn, Codeforces (unrated), CSES, AtCoder, Kaggle, WorldQuant",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "p12-3",
        phase_group: "phase_1_2",
        title: "25-line C++ template built; 40-problem pre-calibration drill finished",
        subtitle: "15 CSES (Intro + Sorting/Searching) + 25 CP-31 (1100–1300)",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-4",
        phase_group: "phase_1_2",
        title: "All 4 CS229 proofs derived from memory on blank paper",
        subtitle: "OLS/projection, Ridge vs Lasso, Mean/Median Bayes, PCA Lagrange",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-5",
        phase_group: "phase_1_2",
        title: "Selected MIT 18.642 lectures completed with concise formula notes",
        subtitle: "Lectures 1 (II-III), 6, 8, 9, 11, 12, 13, 14, 19, 21, 24, 25",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-6",
        phase_group: "phase_1_2",
        title: "3 Virtual Contests cleared (~1350+ performance); live CF calibration launched",
        subtitle: "Strict 2-hour exam conditions (Div.2 A & B + push into C)",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-7",
        phase_group: "phase_1_2",
        title: "Backtesting framework & Walk-Forward Time-Series deployed with anti-leakage READMEs",
        subtitle: "Transaction costs, slippage, purged splits, honest failure modes",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-8",
        phase_group: "phase_1_2",
        title: "Resume v2 reviewed by an IIT Jodhpur senior/alum; 100+ target companies logged",
        subtitle: "Leads with 9.79 CGPA, IOQM/RMO, CF rating & quantified metrics",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p12-9",
        phase_group: "phase_1_2",
        title: "WorldQuant BRAIN registered and initial alpha submissions active",
        subtitle: "Path toward 10,000 pts Gold & Research Consultant",
        completed: 0,
        completed_at: null,
      },

      // Phase 3-4
      {
        id: "p34-1",
        phase_group: "phase_3_4",
        title: "Zetamac consistently 50+ (Jan) and 65+ (Spring); daily fraction drills active",
        subtitle: "3 rounds x 120s + 5 min RankYourBrain / TraderMath",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-2",
        phase_group: "phase_3_4",
        title: "150–250 targeted internship applications/cold emails/referrals sent",
        subtitle: "15–20/wk across 11 weeks (40% cold / 30% alumni / 30% portals)",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-3",
        phase_group: "phase_3_4",
        title: "Written Summer 2027 offer signed by Apr 15 and institute approval locked by Apr 30",
        subtitle: "45+ days remote, exact dates, supervisor name & stipend",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-4",
        phase_group: "phase_3_4",
        title: "Green Book finished (~2–3 months); progressed into Heard on the Street & BrainStellar",
        subtitle: "Strict 4 problems/day + 20-min Hard Struggle Rule",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-5",
        phase_group: "phase_3_4",
        title: "WorldQuant BRAIN 10,000 pts (Gold / Research Consultant) & IQC Stage 1 completed",
        subtitle: "Objective college-blind signal for off-campus quant shortlists",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-6",
        phase_group: "phase_3_4",
        title: "IMC Prosperity, Citadel Datathons, and 1 strong Kaggle Financial Competition completed",
        subtitle: "Verify Jan–Feb registration dates early",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-7",
        phase_group: "phase_3_4",
        title: "Codeforces rating pushed to 1600+ with AtCoder Educational DP & weekly ABC upsolves",
        subtitle: "Tasks D, E, F mirror Quant Online Assessments",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-8",
        phase_group: "phase_3_4",
        title: "Summer 2027 internship completed with quantified metrics, certificate, report & LOR",
        subtitle: "Weekly impact log for sharp resume bullets",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p34-9",
        phase_group: "phase_3_4",
        title: "C++ Options Pricer (binomial + Monte Carlo + Greeks vs Black-Scholes) deployed on GitHub",
        subtitle: "Benchmark convergence & optional vol surface fitting",
        completed: 0,
        completed_at: null,
      },

      // Phase 5-6
      {
        id: "p56-1",
        phase_group: "phase_5_6",
        title: "Final 1-page quant resume finalized; rolling applications sent to prop shops, funds & banks",
        subtitle: "Education/CGPA -> Ranks/WorldQuant -> Internships -> Projects -> Skills",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p56-2",
        phase_group: "phase_5_6",
        title: "Targeted 4-line alumni/recruiter outreach sent to Trexquant, AlphaGrep, QRT, Tower, Graviton, Quadeye",
        subtitle: "Plus Dolat, Futures First, NK Securities, Optiver, IMC, Jane Street, Citadel",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p56-3",
        phase_group: "phase_5_6",
        title: "Second pass of all missed Green Book problems + full derivatives & C++ checklist completed",
        subtitle: "Itô's Lemma, Black-Scholes, Kelly, VaR, Effective Modern C++",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p56-4",
        phase_group: "phase_5_6",
        title: "10+ full mock interviews completed (market-making drills, Figgie, Fermi, behavioral)",
        subtitle: "2 mocks/week Oct–Dec 2027",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p56-5",
        phase_group: "phase_5_6",
        title: "2-week Campus SDE/ML safety net (OS/DBMS + Linked Lists/Trees) completed before campus OAs",
        subtitle: "Airtight fallback before campus placements",
        completed: 0,
        completed_at: null,
      },
      {
        id: "p56-6",
        phase_group: "phase_5_6",
        title: "3rd-year Quant Internship (Summer 2028) secured → converted to PPO / Final-Year Quant Offer",
        subtitle: "Ultimate Destination: Gate 2",
        completed: 0,
        completed_at: null,
      },

      // CS229 4 Proofs
      {
        id: "cs229-1",
        phase_group: "cs229",
        title: "Proof 1: Matrix OLS & Projection Geometry",
        subtitle: "Derive β̂ = (XᵀX)⁻¹XᵀY and prove P = X(XᵀX)⁻¹Xᵀ preserves non-decreasing R²",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "cs229-2",
        phase_group: "cs229",
        title: "Proof 2: Ridge vs. Lasso Collinearity",
        subtitle: "Derive β̂_Ridge = (XᵀX + λI)⁻¹XᵀY and prove equal splitting when X₁ = X₂",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "cs229-3",
        phase_group: "cs229",
        title: "Proof 3: Optimal Bayes Point Estimators",
        subtitle: "Prove E[(Y−c)²] yields Mean E[Y] and E[|Y−c|] yields Median",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "cs229-4",
        phase_group: "cs229",
        title: "Proof 4: PCA via Lagrange Multipliers",
        subtitle: "Optimize uᵀΣu − λ(uᵀu − 1) to derive covariance eigenvectors",
        completed: 0,
        completed_at: null,
      },

      // MIT 18.642 Selected Lectures
      {
        id: "mit-1",
        phase_group: "mit_18642",
        title: "Market & Portfolio Mechanics: Lec 1 (Pts II & III), 13, 14, 19",
        subtitle: "Dr. Kempthorne (Fall 2024) — summarize formulas after each lecture",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "mit-2",
        phase_group: "mit_18642",
        title: "Quant ML & Time-Series Stats: Lec 6, 8, 9, 11, 12",
        subtitle: "Regression t-stats, PCA on covariance matrices, ARIMA on noisy returns",
        completed: 0,
        completed_at: null,
      },
      {
        id: "mit-3",
        phase_group: "mit_18642",
        title: "Stochastic Calculus & Option Pricing: Lec 21, 24, 25",
        subtitle: "Black-Scholes, risk-neutral valuation & Itô's Lemma",
        completed: 0,
        completed_at: null,
      },

      // IITJ Rules 6-point verification
      {
        id: "iitj-a",
        phase_group: "iitj_rules",
        title: "(a) Stipend vs unpaid internship policy verified",
        subtitle: "Confirm whether unpaid internships are accepted or stipend is mandatory",
        completed: 0,
        completed_at: null,
      },
      {
        id: "iitj-b",
        phase_group: "iitj_rules",
        title: "(b) Exact required paperwork checklist obtained",
        subtitle: "Offer letter, completion certificate, report, supervisor feedback",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "iitj-c",
        phase_group: "iitj_rules",
        title: "(c) Professor/lab research internship eligibility confirmed",
        subtitle: "Whether academic research counts toward Summer 2027 industry requirement",
        completed: 0,
        completed_at: null,
      },
      {
        id: "iitj-d",
        phase_group: "iitj_rules",
        title: "(d) Pre-start approval process & hard deadline documented",
        subtitle: "Lock prior to May 1, 2027 start",
        completed: 0,
        completed_at: null,
      },
      {
        id: "iitj-e",
        phase_group: "iitj_rules",
        title: "(e) Minimum weekly hours & report format confirmed",
        subtitle: "Ensure 45+ day duration meets institute credit criteria",
        completed: 1,
        completed_at: nowIso,
      },
      {
        id: "iitj-f",
        phase_group: "iitj_rules",
        title: "(f) Trading firms, quant startups & foreign remote employers eligibility",
        subtitle: "Verify before Jan 16 outreach wave begins",
        completed: 0,
        completed_at: null,
      },
    ];
    for (const item of checks) insertCheck.run(item);

    // Seed Sample Application Tracker Targets (ready for Jan 16 wave + Off-campus targets)
    const insertApp = db.prepare(`
      INSERT INTO applications (company, role, channel, contact_name, contact_info, date_applied, follow_up_date, status, notes, updated_at)
      VALUES (@company, @role, @channel, @contact_name, @contact_info, @date_applied, @follow_up_date, @status, @notes, @updated_at)
    `);
    const sampleApps = [
      {
        company: "Zerodha / Rainmatter Fintech Pod",
        role: "Quant & Data Engineering Intern (Summer 2027)",
        channel: "cold_email",
        contact_name: "Engineering Lead",
        contact_info: "cold-outreach-queue",
        date_applied: null,
        follow_up_date: "2027-01-16",
        status: "target",
        notes: "Attach Realistic Backtesting Engine repo + anti-leakage README.",
      },
      {
        company: "Estee Advisors",
        role: "Algo Trading / Quant Research Intern",
        channel: "alumni_referral",
        contact_name: "IITJ Senior Contact",
        contact_info: "linkedin-alumni-queue",
        date_applied: null,
        follow_up_date: "2027-01-16",
        status: "target",
        notes: "Send 3-4 line IITJ referral message once Backtester is deployed.",
      },
      {
        company: "Smallcase / Tickertape",
        role: "Quantitative Analytics & ML Intern",
        channel: "portal",
        contact_name: "Careers / Wellfound",
        contact_info: "wellfound.com",
        date_applied: null,
        follow_up_date: "2027-01-20",
        status: "target",
        notes: "Highlight Walk-Forward Financial Time-Series pipeline.",
      },
      {
        company: "Trexquant (2028 Quant Cycle Prep)",
        role: "Quantitative Researcher Intern (Summer 2028)",
        channel: "alumni_referral",
        contact_name: "Research Team",
        contact_info: "target-jul-2027",
        date_applied: null,
        follow_up_date: "2027-07-15",
        status: "target",
        notes: "Channel 4 target: pair WorldQuant Gold + 1600+ CF + Summer 2027 intern.",
      },
    ];
    for (const app of sampleApps) {
      insertApp.run({ ...app, updated_at: nowIso });
    }
  });

  tx();
}

export function getOrCreateTodayLog(db: Database.Database, todayIso?: string): DailyLog {
  const date = todayIso ?? getLocalTodayIso();
  const existing = db
    .prepare("SELECT * FROM daily_logs WHERE date = ?")
    .get(date) as DailyLog | undefined;

  if (existing) return existing;

  const lastLog = db
    .prepare("SELECT * FROM daily_logs ORDER BY date DESC LIMIT 1")
    .get() as DailyLog | undefined;

  const nowIso = new Date().toISOString();
  const inserted: DailyLog = {
    date,
    operating_mode: lastLog?.operating_mode ?? "normal_term",
    zetamac_rounds: 0,
    zetamac_best: 0,
    mental_math_mins: 0,
    green_book_ch124: 0,
    green_book_ch567: 0,
    other_prob_problems: 0,
    cp_cses_solved: 0,
    cp_31_solved: 0,
    cp_atcoder_solved: 0,
    cp_cf_rating: lastLog?.cp_cf_rating ?? 1200,
    virtual_contests: 0,
    live_contests: 0,
    upsolves_done: 0,
    project_hours: 0,
    applications_sent: 0,
    review_mins: 0,
    sleep_hours: 7.5,
    focus_quality: 4,
    stress_level: 2,
    exam_week: lastLog?.exam_week ?? 0,
    cgpa_protected: 1,
    journal_notes: "",
    updated_at: nowIso,
  };

  db.prepare(`
    INSERT INTO daily_logs (
      date, operating_mode, zetamac_rounds, zetamac_best, mental_math_mins,
      green_book_ch124, green_book_ch567, other_prob_problems,
      cp_cses_solved, cp_31_solved, cp_atcoder_solved, cp_cf_rating,
      virtual_contests, live_contests, upsolves_done,
      project_hours, applications_sent, review_mins,
      sleep_hours, focus_quality, stress_level, exam_week, cgpa_protected,
      journal_notes, updated_at
    ) VALUES (
      @date, @operating_mode, @zetamac_rounds, @zetamac_best, @mental_math_mins,
      @green_book_ch124, @green_book_ch567, @other_prob_problems,
      @cp_cses_solved, @cp_31_solved, @cp_atcoder_solved, @cp_cf_rating,
      @virtual_contests, @live_contests, @upsolves_done,
      @project_hours, @applications_sent, @review_mins,
      @sleep_hours, @focus_quality, @stress_level, @exam_week, @cgpa_protected,
      @journal_notes, @updated_at
    )
  `).run(inserted);

  return inserted;
}

export function getDashboardSnapshot(): DashboardSnapshot {
  const db = getDb();
  const todayIso = getLocalTodayIso();
  getOrCreateTodayLog(db, todayIso);

  const logs = db
    .prepare("SELECT * FROM daily_logs ORDER BY date ASC LIMIT 60")
    .all() as DailyLog[];

  const mistakes = db
    .prepare("SELECT * FROM mistakes ORDER BY created_at DESC")
    .all() as MistakeEntry[];

  const applications = db
    .prepare("SELECT * FROM applications ORDER BY updated_at DESC, id DESC")
    .all() as ApplicationEntry[];

  const checklist = db
    .prepare("SELECT * FROM checklist_items ORDER BY id ASC")
    .all() as ChecklistItem[];

  const gates = db
    .prepare("SELECT * FROM hard_gates ORDER BY gate_date ASC")
    .all() as HardGate[];

  const signals = db
    .prepare("SELECT * FROM quant_signals WHERE id = 1")
    .get() as QuantSignals;

  const cpDrills = db
    .prepare("SELECT * FROM cp_drills ORDER BY track ASC, id ASC")
    .all() as CpDrillItem[];

  const zetamacSessions = db
    .prepare("SELECT * FROM zetamac_sessions ORDER BY played_at DESC LIMIT 30")
    .all() as ZetamacSession[];

  const nowMs = Date.now();
  const overdueUpsolvesCount = mistakes.filter((m) => {
    if (m.status !== "pending") return false;
    const ageHours = (nowMs - new Date(m.created_at).getTime()) / 3_600_000;
    return ageHours >= 24;
  }).length;

  const redoDueCount = mistakes.filter(
    (m) =>
      m.status === "redo_due" ||
      (m.redo_due_date !== null && m.redo_due_date <= todayIso && m.status !== "mastered")
  ).length;

  // Compute sequential metrics across history so yesterday's strain feeds today's recovery
  const history: DashboardSnapshot["history"] = [];
  let prevStrain = 11.5;

  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];
    const isToday = log.date === todayIso;
    const metrics = computeDayMetrics(log, {
      yesterdayStrain: prevStrain,
      overdueUpsolvesCount: isToday ? overdueUpsolvesCount : 0,
    });
    history.push({ log, metrics });
    prevStrain = metrics.strain;
  }

  const todayItem = history.find((h) => h.log.date === todayIso) ?? history[history.length - 1];

  // Streak: consecutive days ending today (or yesterday if today hasn't logged blocks yet) with >= 1 Zetamac & >= 1 Prob/CP
  let streakDays = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const l = history[i].log;
    const active =
      l.zetamac_rounds > 0 ||
      l.green_book_ch124 + l.green_book_ch567 + l.other_prob_problems > 0 ||
      l.cp_cses_solved + l.cp_31_solved + l.cp_atcoder_solved > 0;
    if (active) {
      streakDays++;
    } else if (l.date !== todayIso) {
      break;
    }
  }

  // Last 7 days weekly hours aggregate
  const last7 = history.slice(-7);
  const weeklyHours = last7.reduce(
    (acc, item) => {
      acc.quantMath += item.metrics.quantMathHours;
      acc.cp += item.metrics.cpHours;
      acc.projectsApps += item.metrics.projectAppHours;
      acc.review += item.metrics.reviewHours;
      acc.total += item.metrics.totalHours;
      return acc;
    },
    { quantMath: 0, cp: 0, projectsApps: 0, review: 0, total: 0, targetTotal: 22 }
  );

  weeklyHours.quantMath = Math.round(weeklyHours.quantMath * 10) / 10;
  weeklyHours.cp = Math.round(weeklyHours.cp * 10) / 10;
  weeklyHours.projectsApps = Math.round(weeklyHours.projectsApps * 10) / 10;
  weeklyHours.review = Math.round(weeklyHours.review * 10) / 10;
  weeklyHours.total = Math.round(weeklyHours.total * 10) / 10;

  return {
    today: todayItem.log,
    todayMetrics: todayItem.metrics,
    history,
    mistakes,
    applications,
    checklist,
    gates,
    signals,
    cpDrills,
    zetamacSessions,
    overdueUpsolvesCount,
    redoDueCount,
    streakDays,
    weeklyHours,
  };
}
