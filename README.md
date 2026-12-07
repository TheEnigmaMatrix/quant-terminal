# Quant Terminal — WHOOP Performance Lab

A local-first personal **Quant & Competitive Programming Performance Tracker** inspired by the **WHOOP** app, engineered for executing a multi-year Quantitative Finance & Competitive Programming roadmap (`Nov 2026 – Dec 2028`) with zero subscription cost (`$0`).

---

## Architecture Overview

Quant Terminal pairs an obsidian **WHOOP Performance Lab** UI with a local-first SQLite telemetry engine (`better-sqlite3`), live Codeforces API synchronization, custom tactile audio feedback, and an AI coaching & Buffer-Day re-scheduler powered by Google's `gemini-4-hydrogen`.

```text
┌──────────────────────────────────────────────────────────────────────┐
│  Floating Top Dock (Today · Analytics · Roadmap · CSES & CF · Mistakes)│
│  Controls: Exam-Week Mode Switch · Sound Mute/Unmute · 120s · Log Day │
└─────────────────────────────────┬────────────────────────────────────┘
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Next.js 16 App Router (Client Interactive Views + Framer Motion)     │
│  • TodayView: Quant Readiness Score, 3 Daily Rings, Buffer Shields   │
│  • AnalyticsView: 365-Day Heatmap, 5-Axis Radar, Zetamac & CF Charts │
│  • RoadmapGatesView: Phases 1–6, Hard Gates, Buffer Days, CRM        │
│  • CsesCfView: Live Codeforces Sync + Categorized CSES Checklist     │
│  • MistakeLogView: Searchable Log, 24h SLA & 14-Day Redo Due Badges  │
└─────────────────────────────────┬────────────────────────────────────┘
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Next.js Route Handlers (/api/*)                                     │
│  /api/dashboard · /api/daily-log · /api/tasks · /api/cses            │
│  /api/mistakes · /api/roadmap · /api/settings · /api/zetamac         │
│  /api/codeforces (live CF sync) · /api/checkin & /api/checkin/apply  │
└───────────────┬───────────────────────────────────┬──────────────────┘
                ▼                                   ▼
┌───────────────────────────────┐   ┌──────────────────────────────────┐
│  Local SQLite (better-sqlite3)│   │  External / AI Integrations      │
│  data/quant-terminal.db (WAL) │   │  • Codeforces Public API         │
│  Seeded from roadmap_seed.json│   │  • @google/genai (gemini-4-hydro)│
└───────────────────────────────┘   └──────────────────────────────────┘
```

### Design Tokens (WHOOP Performance Lab)
- **Surfaces:** Deep matte black canvas (`#08090A`), elevated obsidian cards (`#121417`), crisp `1px solid #22262C` hairline borders.
- **Typography:** `Plus Jakarta Sans` for headings/labels paired with `JetBrains Mono` (`tabular-nums`) for all scores, ratings, streaks, and chart axes.
- **Telemetry Colors:** Recovery Green (`#00E676`), Moderate Yellow (`#FFD60A`), Overload Red (`#FF3B30`), and Strain Cyan (`#00A8FF`).

---

## Tech Stack (Local-First, $0)

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, `framer-motion` (spring physics, `layoutId` dock pill, ticking counters), `lucide-react` |
| **Charts** | `recharts` (Radar, Composed Dual-Axis, Area, Bar) + custom 365-day multi-track heatmap |
| **Database** | Local SQLite via `better-sqlite3` (`data/quant-terminal.db` in WAL mode, auto-initialized & seeded on first run from `data/roadmap_seed.json`) |
| **AI Coach & Re-Scheduler** | `@google/genai` (`gemini-4-hydrogen`) via `GEMINI_API_KEY` in `.env.local` |
| **Audio** | `SoundManager` (`src/lib/sounds.ts`) using HTML5 `Audio` (`/public/sounds/*.mp3`) with Web Audio API synth fallback and `localStorage` mute persistence |

---

## Core Features

1. **WHOOP Telemetry Engine (`src/lib/whoop-engine.ts`)**
   - **Day Strain (`0.0 – 21.0`)**: Saturating curve across Zetamac sprints, Green Book probability sets, CSES/CP-31/AtCoder problems, upsolves, ML project hours, applications, and theory reviews.
   - **Recovery (`0 – 100%`)**: Calibrated from sleep duration, blank-paper focus quality, coursework stress, prior-day fatigue, Exam-Week mode, and >24h overdue Mistake Log debt.
   - **Exam-Week Maintenance Mode**: Dynamically scales daily quotas down to `1 Zetamac + 1 Prob + 1 CP problem` and pauses project tasks to protect GPA.
2. **Codeforces Auto-Sync (`/api/codeforces`)**
   - Fetches live `user.info`, `user.rating`, and `user.status` from the public Codeforces API for the configured handle (`enigmadreamer` by default in `settings`), caches results in SQLite (`cf_cache`, 15-min TTL), and computes current rating, max rating, contest rating delta, daily solved count, and top problem tag breakdown.
3. **End-of-Day Check-In & AI Buffer-Day Re-Scheduler (`/api/checkin`, `/api/checkin/apply`)**
   - Triggered via the **Log Day** button in the floating Top Dock (`LogDayModal`).
   - Saves daily metrics (`zetamac_score`, `quant_solved`, `dsa_solved`, `ml_hours`, `theory_hours`, `notes`) into `daily_logs` and queries `gemini-4-hydrogen` with strict JSON schema output containing:
     - `feedback`: 3 blunt, data-backed coaching bullets.
     - `reschedule_actions`: concrete database moves shifting unfinished tasks onto the next scheduled **Buffer Day** (every 8 days).
   - Clicking **Apply Adjustments** executes approved moves in SQLite via `/api/checkin/apply` (falls back deterministically when `GEMINI_API_KEY` is unset).
4. **Built-In 120s Zetamac Drill & Mistake Log**
   - Auto-submitting 120s arithmetic trainer (`ZetamacTrainerModal`) saving sessions directly to SQLite.
   - Searchable Mistake Log enforcing 24-hour upsolve SLAs and automatic **Redo Due (14 Days)** badges.

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure your Gemini API key (optional for local heuristic mode, required for live Gemini 4 Hydrogen)
cp .env.example .env.local
# Edit .env.local and set: GEMINI_API_KEY=your_key_here

# 3. Run development server
npm run dev
```

Open `http://localhost:3000`. On first request, SQLite automatically initializes `data/quant-terminal.db` and seeds phases, hard gates, daily & buffer tasks, CSES problems, and baseline telemetry from `data/roadmap_seed.json`.

---

## Verification Commands

```bash
npm test            # Unit & SQLite persistence tests (node:test via tsx)
npx tsc --noEmit    # Strict TypeScript check
npm run lint        # ESLint check
npm run build       # Production Next.js build
```
