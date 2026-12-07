export type OperatingMode =
  | "normal_term"
  | "winter_break"
  | "summer_intern"
  | "exam_maintenance";

export type RecoveryZone = "green" | "yellow" | "red";

export type MistakeCategory =
  | "CP"
  | "Probability"
  | "Quant-ML"
  | "Mock Interview";

export type MistakeStatus = "pending" | "upsolved" | "redo_due" | "mastered";

export type ApplicationChannel = "cold_email" | "alumni_referral" | "portal";

export type ApplicationStatus =
  | "target"
  | "applied"
  | "follow_up"
  | "interviewing"
  | "offer"
  | "rejected";

export type GateStatus = "upcoming" | "on_track" | "at_risk" | "passed";

export interface DailyLog {
  date: string; // YYYY-MM-DD
  operating_mode: OperatingMode;
  zetamac_rounds: number;
  zetamac_best: number;
  mental_math_mins: number;
  green_book_ch124: number;
  green_book_ch567: number;
  other_prob_problems: number;
  cp_cses_solved: number;
  cp_31_solved: number;
  cp_atcoder_solved: number;
  cp_cf_rating: number;
  virtual_contests: number;
  live_contests: number;
  upsolves_done: number;
  project_hours: number;
  applications_sent: number;
  review_mins: number;
  sleep_hours: number;
  focus_quality: number; // 1-5
  stress_level: number; // 1-5
  exam_week: number; // 0 or 1
  cgpa_protected: number; // 0 or 1
  journal_notes: string;
  updated_at: string;
}

export interface ComputedDayMetrics {
  date: string;
  strain: number; // 0.0 - 21.0
  strainTargetMin: number;
  strainTargetMax: number;
  strainZone: "Restorative" | "Optimal" | "Overreaching";
  recovery: number; // 0 - 100
  recoveryZone: RecoveryZone;
  consistency: number; // 0 - 100
  totalHours: number;
  quantMathHours: number;
  cpHours: number;
  projectAppHours: number;
  reviewHours: number;
  overloadCutAdvice: string | null;
}

export interface MistakeEntry {
  id: number;
  created_at: string;
  problem_title: string;
  source: string;
  category: MistakeCategory;
  root_cause: string;
  pattern: string;
  fix_note: string;
  status: MistakeStatus;
  upsolved_at: string | null;
  redo_due_date: string | null;
}

export interface ApplicationEntry {
  id: number;
  company: string;
  role: string;
  channel: ApplicationChannel;
  contact_name: string;
  contact_info: string;
  date_applied: string | null;
  follow_up_date: string | null;
  status: ApplicationStatus;
  notes: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  phase_group: "phase_1_2" | "phase_3_4" | "phase_5_6" | "cs229" | "mit_18642" | "iitj_rules";
  title: string;
  subtitle: string;
  completed: number; // 0 or 1
  completed_at: string | null;
}

export interface HardGate {
  id: string;
  gate_date: string;
  title: string;
  mandatory_criteria: string;
  fall_behind_action: string;
  status: GateStatus;
  notes: string;
}

export interface QuantSignals {
  id: number;
  current_cf_rating: number;
  target_cf_rating: number;
  virtual_contests_cleared: number;
  zetamac_baseline: number;
  zetamac_best_ever: number;
  worldquant_points: number;
  worldquant_status: string;
  imc_prosperity_rank: string;
  kaggle_medal_status: string;
  cgpa: number;
  mocks_completed: number;
  backtester_status: string;
  timeseries_status: string;
  options_pricer_status: string;
  buffer_days_used: number;
  buffer_days_total: number;
  updated_at: string;
}

export interface CpDrillItem {
  id: string;
  track: "cses" | "cp31" | "cph" | "atcoder" | "virtual";
  tier: string;
  title: string;
  target_count: number;
  completed_count: number;
  completed: number; // 0 or 1
  notes: string;
}

export interface TaskItem {
  id: number;
  scheduled_date: string;
  title: string;
  pillar: "zetamac" | "prob" | "cp" | "theory" | "project" | "buffer";
  quota_label: string;
  is_buffer_day: number;
  completed: number;
  completed_at: string | null;
}

export interface CsesProblemItem {
  id: number;
  section: string;
  title: string;
  completed: number;
  completed_at: string | null;
}

export interface CodeforcesCache {
  handle: string;
  rating: number;
  max_rating: number;
  rank_name: string;
  rating_delta: number;
  daily_solved_count: number;
  tag_breakdown: Array<{ tag: string; count: number }>;
  recent_submissions: Array<{
    id: number;
    name: string;
    rating?: number;
    verdict: string;
    tags: string[];
    creationTimeSeconds: number;
  }>;
  fetched_at: string;
}

export interface RescheduleAction {
  task_id: number;
  task_title: string;
  from_date: string;
  to_date: string;
  reason: string;
}

export interface ZetamacSession {
  id: number;
  played_at: string;
  score: number;
  correct_count: number;
  accuracy: number;
  duration_sec: number;
  mode: string;
}

export interface UserBaseline {
  id: number;
  cf_handle: string;
  cf_rating: number;
  cf_solved_count: number;
  zetamac_best: number;
  green_book_solved: number;
  cses_solved: number;
  ml_hours: number;
  theory_hours: number;
  current_phase: string;
  updated_at: string;
}

export interface DashboardSnapshot {
  onboardingCompleted: boolean;
  baseline: UserBaseline | null;
  today: DailyLog;
  todayMetrics: ComputedDayMetrics;
  history: Array<{
    log: DailyLog;
    metrics: ComputedDayMetrics;
  }>;
  mistakes: MistakeEntry[];
  applications: ApplicationEntry[];
  checklist: ChecklistItem[];
  gates: HardGate[];
  signals: QuantSignals;
  cpDrills: CpDrillItem[];
  zetamacSessions: ZetamacSession[];
  overdueUpsolvesCount: number;
  redoDueCount: number;
  streakDays: number;
  weeklyHours: {
    quantMath: number;
    cp: number;
    projectsApps: number;
    review: number;
    total: number;
    targetTotal: number;
  };
}
