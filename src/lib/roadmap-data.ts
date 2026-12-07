import type { OperatingMode } from "./types";

export const PROFILE_META = {
  institution: "IIT Jodhpur",
  degree: "B.Tech CSE (2nd Year)",
  cgpa: 9.79,
  olympiad: "IOQM / RMO",
  effectiveStartDate: "2026-11-30",
  targetGate1Date: "2027-04-15",
  targetGate2Cycle: "Aug – Dec 2027 (Summer 2028 Quant)",
};

export interface OperatingModeConfig {
  id: OperatingMode;
  label: string;
  shortLabel: string;
  weeklyHoursTarget: number;
  dailyHoursTarget: number;
  strainTargetMin: number;
  strainTargetMax: number;
  budget: {
    quantMathWeeklyHrs: number;
    cpWeeklyHrs: number;
    projectsAppsWeeklyHrs: number;
    reviewWeeklyHrs: number;
  };
  dailyTargets: {
    zetamacRounds: number;
    greenBookProblems: number;
    cpProblems: number;
    projectHours: number;
  };
  description: string;
}

export const OPERATING_MODES: Record<OperatingMode, OperatingModeConfig> = {
  normal_term: {
    id: "normal_term",
    label: "Normal Term (~22 hrs/wk)",
    shortLabel: "Normal Term",
    weeklyHoursTarget: 22,
    dailyHoursTarget: 3.15,
    strainTargetMin: 13.5,
    strainTargetMax: 16.5,
    budget: {
      quantMathWeeklyHrs: 7.0,
      cpWeeklyHrs: 8.0,
      projectsAppsWeeklyHrs: 5.5,
      reviewWeeklyHrs: 1.5,
    },
    dailyTargets: {
      zetamacRounds: 3,
      greenBookProblems: 4,
      cpProblems: 3,
      projectHours: 0.8,
    },
    description:
      "3–3.5 hrs/day: 3x Zetamac + 4 Green Book problems + 90–120m CP/CPH + apps/projects.",
  },
  winter_break: {
    id: "winter_break",
    label: "Winter Break (~36 hrs/wk)",
    shortLabel: "Winter Break",
    weeklyHoursTarget: 36,
    dailyHoursTarget: 5.15,
    strainTargetMin: 16.0,
    strainTargetMax: 19.2,
    budget: {
      quantMathWeeklyHrs: 8.0,
      cpWeeklyHrs: 10.0,
      projectsAppsWeeklyHrs: 16.0,
      reviewWeeklyHrs: 2.0,
    },
    dailyTargets: {
      zetamacRounds: 3,
      greenBookProblems: 4,
      cpProblems: 4,
      projectHours: 2.3,
    },
    description:
      "Deep build sprint: ship Backtester & Walk-Forward Time-Series models + WorldQuant BRAIN.",
  },
  summer_intern: {
    id: "summer_intern",
    label: "Summer Intern (~14 hrs/wk)",
    shortLabel: "Summer Intern",
    weeklyHoursTarget: 14,
    dailyHoursTarget: 2.0,
    strainTargetMin: 10.5,
    strainTargetMax: 14.0,
    budget: {
      quantMathWeeklyHrs: 4.5,
      cpWeeklyHrs: 5.0,
      projectsAppsWeeklyHrs: 3.5,
      reviewWeeklyHrs: 1.0,
    },
    dailyTargets: {
      zetamacRounds: 2,
      greenBookProblems: 2,
      cpProblems: 2,
      projectHours: 0.5,
    },
    description:
      "Outside work hours: Heard on the Street, AtCoder DP + CF 1600+, C++ Options Pricer & mocks.",
  },
  exam_maintenance: {
    id: "exam_maintenance",
    label: "Exam Weeks (Maintenance)",
    shortLabel: "Exam Mode",
    weeklyHoursTarget: 5.25,
    dailyHoursTarget: 0.75,
    strainTargetMin: 5.5,
    strainTargetMax: 9.0,
    budget: {
      quantMathWeeklyHrs: 2.0,
      cpWeeklyHrs: 2.5,
      projectsAppsWeeklyHrs: 0,
      reviewWeeklyHrs: 0.75,
    },
    dailyTargets: {
      zetamacRounds: 1,
      greenBookProblems: 1,
      cpProblems: 1,
      projectHours: 0,
    },
    description:
      "Protect 9.79 CGPA! 1 Zetamac + 1 prob problem + 1 CP problem/day. Projects paused completely.",
  },
};

export const OVERLOAD_CUT_PRIORITY = [
  "1. Cut extra finance reading first (Hull / Natenberg / bonus lectures)",
  "2. Cut optional third project (Limit Order Book / extra ML app)",
  "3. Pause pushing CF rating above 1600 temporarily",
  "NEVER CUT: 9.79 CGPA protection, Summer 2027 internship deadline (until signed), daily probability, or Zetamac",
];

export const MASTER_PHASES = [
  {
    id: 1,
    window: "Nov 30 – Dec 15, 2026",
    start: "2026-11-30",
    end: "2026-12-15",
    name: "Phase 1: Launchpad & Admin",
    objectives:
      "Confirm IIT Jodhpur rules; 40-problem CP pre-calibration + 3 virtuals; 4 CS229 proofs; start MIT 18.642.",
    exitDeliverables:
      "Rules in writing, Mistake Log, C++ template, 1350+ virtual performance.",
  },
  {
    id: 2,
    window: "Dec 16, 2026 – Jan 15, 2027",
    start: "2026-12-16",
    end: "2027-01-15",
    name: "Phase 2: Winter Proof Build",
    objectives:
      "Launch daily quant grind; ship anti-leakage quant-ML projects; start WorldQuant BRAIN; finalize Resume v2 & 100+ targets.",
    exitDeliverables:
      "2–3 deployed projects, reviewed resume, 100+ targets, live CF started.",
  },
  {
    id: 3,
    window: "Jan 16 – Apr 30, 2027",
    start: "2027-01-16",
    end: "2027-04-30",
    name: "Phase 3: Daily Grind + Internship + Contests",
    objectives:
      "150–250 targeted internship apps; convert Summer 2027 offer; WorldQuant IQC (Mar); IMC Prosperity & Datathons.",
    exitDeliverables:
      "Signed offer by Apr 15, institute approval Apr 30, CF ~1500, Green Book done.",
  },
  {
    id: 4,
    window: "May 1 – Jul 31, 2027",
    start: "2027-05-01",
    end: "2027-07-31",
    name: "Phase 4: Summer Internship + Peak Prep",
    objectives:
      "Execute 45+ day internship with quantified impact; push CF to 1600+; Heard on the Street; C++ Options Pricer; Kaggle.",
    exitDeliverables:
      "Certificate & LOR, CF 1600+, WorldQuant Gold, Options Pricer live, first mocks.",
  },
  {
    id: 5,
    window: "Aug 1 – Dec 31, 2027",
    start: "2027-08-01",
    end: "2027-12-31",
    name: "Phase 5: Quant Recruiting & Live Drills",
    objectives:
      "Apply early (rolling); cold-message HFT/QR alumni; 2 mocks/week; market-making & Figgie drills; 2-week campus SDE/ML net.",
    exitDeliverables:
      "10+ mocks completed, OAs cleared, 3rd-year Quant Internship offer secured.",
  },
  {
    id: 6,
    window: "Jan 1 – Dec 31, 2028",
    start: "2028-01-01",
    end: "2028-12-31",
    name: "Phase 6: Internship & Placement",
    objectives:
      "Excel during Summer 2028 quant internship to earn PPO; otherwise run final-year placement with full quant credentials.",
    exitDeliverables: "Pre-Placement Offer or Final-Year Quant Placement Offer.",
  },
];

export const OUTREACH_TEMPLATES = [
  {
    id: "cold_email",
    title: "5-Line Cold Email (Startups / Fintech / Algo-Trading)",
    cadence: "40% of Summer 2027 Pipeline (Jan 16 – Mar 31)",
    body: `Hi [Name], I am a 2nd-year CSE student at IIT Jodhpur (9.79 CGPA, IOQM/RMO). I built a walk-forward backtesting framework with transaction costs and strict out-of-sample evaluation: [GitHub / Live Link]. I noticed your team works on [specific product/problem], and I can contribute immediately on data pipelines, time-series modelling, and evaluation. I am looking for a remote internship from May to July 2027 (45+ days). Could I share my resume or chat briefly for 10 minutes? Thank you for your time.`,
  },
  {
    id: "alumni_referral",
    title: "3–4 Line IIT Jodhpur Alumni Referral",
    cadence: "30% of Summer 2027 Pipeline",
    body: `Hi [Name], I'm a 2nd-year CSE junior at IIT Jodhpur (9.79 CGPA). I've been building quant-ML projects including a walk-forward backtester ([Link]) and am applying for the [Role] internship at [Company] for May–July 2027. Would you be open to referring me or pointing me to the right person on the team? Happy to share my 1-page resume.`,
  },
  {
    id: "offcampus_quant",
    title: "4-Line Off-Campus Quant Outreach (Jul – Oct 2027)",
    cadence: "Channel 4 — Trexquant, AlphaGrep, QRT, Tower, Graviton, Quadeye",
    body: `Hi [Name], I'm a 3rd-year CSE student at IIT Jodhpur (9.79 CGPA, IOQM/RMO) targeting Quantitative Researcher / Trader / Developer internships for Summer 2028. I'm currently rated [1600+] on Codeforces, a WorldQuant BRAIN Research Consultant ([Gold / IQC Rank]), and built a C++ options pricer and walk-forward backtester ([Link]) alongside my Summer 2027 ML/quant internship at [Company]. Would you be open to reviewing my resume or connecting me with recruiting for [Firm]'s 2028 internship cycle?`,
  },
];

export function getActivePhase(dateStr: string) {
  const found = MASTER_PHASES.find(
    (p) => dateStr >= p.start && dateStr <= p.end
  );
  return found ?? MASTER_PHASES[0];
}
