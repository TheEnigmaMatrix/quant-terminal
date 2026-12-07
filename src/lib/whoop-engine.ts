import { OPERATING_MODES, OVERLOAD_CUT_PRIORITY } from "./roadmap-data";
import type { ComputedDayMetrics, DailyLog, RecoveryZone } from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Computes WHOOP-style telemetry (Strain 0.0-21.0, Recovery 0-100%, Consistency 0-100%)
 * from a daily performance log, prior day strain, and overdue upsolve debt.
 */
export function computeDayMetrics(
  log: DailyLog,
  options?: {
    yesterdayStrain?: number;
    overdueUpsolvesCount?: number;
  }
): ComputedDayMetrics {
  const modeCfg = OPERATING_MODES[log.operating_mode] ?? OPERATING_MODES.normal_term;
  const yesterdayStrain = options?.yesterdayStrain ?? 12.0;
  const overdueUpsolves = options?.overdueUpsolvesCount ?? 0;

  // Estimate time spent per roadmap pillar (hours)
  const quantMathHours = round1(
    (log.zetamac_rounds * 3 +
      log.mental_math_mins +
      (log.green_book_ch124 + log.green_book_ch567) * 15 +
      log.other_prob_problems * 15) /
      60
  );

  const totalCpProblems =
    log.cp_cses_solved + log.cp_31_solved + log.cp_atcoder_solved;
  const cpHours = round1(
    (totalCpProblems * 28 +
      log.virtual_contests * 120 +
      log.live_contests * 120 +
      log.upsolves_done * 30) /
      60
  );

  const projectAppHours = round1(
    log.project_hours + log.applications_sent * 0.2
  );
  const reviewHours = round1(log.review_mins / 60);
  const totalHours = round1(
    quantMathHours + cpHours + projectAppHours + reviewHours
  );

  // Raw training load units (cognitive + execution intensity)
  const rawLoad =
    log.zetamac_rounds * 4.5 +
    log.mental_math_mins * 0.5 +
    (log.green_book_ch124 + log.green_book_ch567) * 11.0 +
    log.other_prob_problems * 9.0 +
    totalCpProblems * 12.0 +
    log.virtual_contests * 34.0 +
    log.live_contests * 38.0 +
    log.upsolves_done * 10.0 +
    log.project_hours * 18.0 +
    log.applications_sent * 4.0 +
    log.review_mins * 0.25;

  // WHOOP-inspired logarithmic strain curve mapped onto [0.0, 21.0]
  // 0 load -> 0.0 | ~45 load (~2h light) -> ~10.8 | ~110 load (~3.5h solid) -> ~15.4 | ~200 load -> ~18.9
  const strain =
    rawLoad <= 0
      ? 0
      : round1(clamp(21 * (1 - Math.exp(-rawLoad / 84)), 0, 21));

  let strainZone: ComputedDayMetrics["strainZone"] = "Optimal";
  if (strain < modeCfg.strainTargetMin) {
    strainZone = "Restorative";
  } else if (strain > modeCfg.strainTargetMax) {
    strainZone = "Overreaching";
  }

  // Recovery Score (0 - 100%)
  // Anchored on sleep (vs 8h), focus quality (1-5), stress inverse (1-5),
  // previous day overreaching penalty, exam week flag, and overdue upsolve debt.
  const sleepScore = clamp((log.sleep_hours / 8.0) * 100, 25, 100);
  const focusScore = clamp(((log.focus_quality - 1) / 4) * 100, 0, 100);
  const calmScore = clamp(((5 - log.stress_level) / 4) * 100, 0, 100);

  let recoveryRaw =
    sleepScore * 0.44 + focusScore * 0.34 + calmScore * 0.22;

  // Yesterday overreaching fatigue penalty
  if (yesterdayStrain > 17.5) {
    recoveryRaw -= (yesterdayStrain - 17.5) * 4.5;
  }
  // Overdue >24h Mistake Log penalty
  if (overdueUpsolves > 0) {
    recoveryRaw -= Math.min(18, overdueUpsolves * 4.5);
  }
  // Exam week mode caps recovery ceiling if stress is elevated so user protects CGPA
  if (log.exam_week === 1) {
    recoveryRaw -= 16;
  }
  if (log.cgpa_protected === 0) {
    recoveryRaw -= 15;
  }

  const recovery = Math.round(clamp(recoveryRaw, 8, 99));

  let recoveryZone: RecoveryZone = "green";
  if (recovery < 34) {
    recoveryZone = "red";
  } else if (recovery < 67) {
    recoveryZone = "yellow";
  }

  // Consistency Score (0 - 100%)
  const zetamacTarget = modeCfg.dailyTargets.zetamacRounds;
  const gbTarget = modeCfg.dailyTargets.greenBookProblems;
  const cpTarget = modeCfg.dailyTargets.cpProblems;

  const zetamacPct =
    zetamacTarget > 0 ? clamp(log.zetamac_rounds / zetamacTarget, 0, 1) : 1;
  const gbPct =
    gbTarget > 0
      ? clamp(
          (log.green_book_ch124 +
            log.green_book_ch567 +
            log.other_prob_problems) /
            gbTarget,
          0,
          1
        )
      : 1;
  const cpPct =
    cpTarget > 0
      ? clamp(
          (totalCpProblems + log.virtual_contests * 3 + log.live_contests * 3) /
            cpTarget,
          0,
          1
        )
      : 1;
  const sleepConsistencyPct = clamp(log.sleep_hours / 7.5, 0, 1);

  const consistency = Math.round(
    (zetamacPct * 0.25 +
      gbPct * 0.3 +
      cpPct * 0.25 +
      sleepConsistencyPct * 0.2) *
      100
  );

  let overloadCutAdvice: string | null = null;
  if (log.exam_week === 1 || recoveryZone === "red") {
    overloadCutAdvice = `CGPA & Recovery Guardrail Active: ${OVERLOAD_CUT_PRIORITY[0]} → ${OVERLOAD_CUT_PRIORITY[1]}. ${OVERLOAD_CUT_PRIORITY[3]}.`;
  } else if (recoveryZone === "yellow" && strain > modeCfg.strainTargetMax) {
    overloadCutAdvice =
      "Strain exceeding Yellow Recovery band. Prioritize 24h Mistake Log upsolving & sleep tonight instead of extra optional reading.";
  }

  return {
    date: log.date,
    strain,
    strainTargetMin: modeCfg.strainTargetMin,
    strainTargetMax: modeCfg.strainTargetMax,
    strainZone,
    recovery,
    recoveryZone,
    consistency,
    totalHours,
    quantMathHours,
    cpHours,
    projectAppHours,
    reviewHours,
    overloadCutAdvice,
  };
}
