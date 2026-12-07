# Quant Terminal — WHOOP-Inspired Performance OS

A local-first personal **Quant & Competitive Programming Performance Tracker** inspired by the **WHOOP** app, engineered around a Nov 2026 – Dec 2028 Quant Career Roadmap.

## Stack (Local-First, \$0)
- **Framework:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **UI & Motion:** `framer-motion` (spring physics, animated counters, smooth view transitions), `lucide-react`, `recharts`
- **Database:** Local SQLite via `better-sqlite3` (`data/quant-terminal.db`, auto-initialized and seeded on first run)
- **AI Coach:** Google GenAI SDK (`@google/genai`) powered by `gemini-4-hydrogen` via `GEMINI_API_KEY`

## Core Capabilities
1. **WHOOP Telemetry Engine (`src/lib/whoop-engine.ts`)**
   - **Day Strain (0.0 – 21.0):** Logarithmic training load curve across Zetamac, Green Book probability, CP/CPH/AtCoder, Upsolves, Projects, Applications, and Reviews.
   - **Recovery (0 – 100%):** Computed from sleep duration, blank-paper focus quality, coursework stress, prior-day overreaching fatigue, and overdue (>24h) Mistake Log upsolve debt.
   - **Operating Modes & Overload Cut Priority:** Switch dynamically between `Normal Term (~22 hrs/wk)`, `Winter Break (~36 hrs/wk)`, `Summer Intern (~14 hrs/wk)`, and `Exam Weeks (Maintenance)` to protect CGPA.
2. **Built-in 120s Zetamac Mental Math Sprint (`ZetamacTrainerModal`)**
   - Authentic auto-submit mental arithmetic trainer (`+`, `−`, `×`, `÷`) that persists round scores directly to SQLite.
3. **Mistake Log & 24h Upsolve SLA**
   - Enforces the 24-hour upsolve rule and 14-day spaced repetition redo queue across `CP`, `Probability`, `Quant-ML`, and `Mock Interview` entries.
4. **Roadmap, Hard Gates & Checklists**
   - Interactive Section 09 Hard Gates (`Dec 5, 2026` → `Aug 31, 2027`) with Fall-Behind Triggers, plus Section 10 checklists, CS229 4 Proofs, MIT 18.642 targeted lectures, and Institute Rules verification.
5. **Internship Outreach CRM**
   - Tracks 150–250 Summer 2027 & 2028 targets across Cold Emails (40%), Alumni Referrals (30%), and Portals (30%) with 7–10 day follow-up tracking and auto-filled outreach templates.
6. **WHOOP Quant Coach (`/api/coach`)**
   - Sends live SQLite telemetry to `gemini-4-hydrogen` for actionable daily prescriptions (with a deterministic local telemetry fallback when `GEMINI_API_KEY` is unset).

## Quick Start

```bash
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY
npm run dev
```

Open `http://localhost:3000`. The local SQLite database is created automatically at `data/quant-terminal.db` on first load.

## Verification

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```
