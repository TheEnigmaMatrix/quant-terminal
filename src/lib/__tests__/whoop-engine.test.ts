import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeDayMetrics } from "../whoop-engine";
import type { DailyLog } from "../types";

function makeBaseLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: "2026-12-07",
    operating_mode: "normal_term",
    zetamac_rounds: 3,
    zetamac_best: 52,
    mental_math_mins: 5,
    green_book_ch124: 2,
    green_book_ch567: 2,
    other_prob_problems: 0,
    cp_cses_solved: 1,
    cp_31_solved: 2,
    cp_atcoder_solved: 0,
    cp_cf_rating: 1200,
    virtual_contests: 0,
    live_contests: 0,
    upsolves_done: 1,
    project_hours: 1.0,
    applications_sent: 0,
    review_mins: 20,
    sleep_hours: 8.0,
    focus_quality: 5,
    stress_level: 1,
    exam_week: 0,
    cgpa_protected: 1,
    journal_notes: "",
    updated_at: "2026-12-07T08:00:00.000Z",
    ...overrides,
  };
}

describe("WHOOP Quant Telemetry Engine", () => {
  it("computes Green recovery and Optimal strain for a well-rested full 3-block day", () => {
    const metrics = computeDayMetrics(makeBaseLog(), {
      yesterdayStrain: 14.0,
      overdueUpsolvesCount: 0,
    });

    assert.equal(metrics.recoveryZone, "green");
    assert.ok(metrics.recovery >= 90, `Expected recovery >= 90, got ${metrics.recovery}`);
    assert.ok(
      metrics.strain >= 13.5 && metrics.strain <= 19.5,
      `Expected realistic strain, got ${metrics.strain}`
    );
    assert.equal(metrics.consistency, 100);
    assert.equal(metrics.overloadCutAdvice, null);
  });

  it("penalizes recovery when overdue >24h upsolves exist", () => {
    const clean = computeDayMetrics(makeBaseLog(), { overdueUpsolvesCount: 0 });
    const overdue = computeDayMetrics(makeBaseLog(), { overdueUpsolvesCount: 3 });

    assert.ok(
      overdue.recovery < clean.recovery,
      `Expected overdue recovery (${overdue.recovery}) < clean (${clean.recovery})`
    );
  });

  it("activates Overload Cut Priority advice in exam_maintenance or red recovery", () => {
    const exam = computeDayMetrics(
      makeBaseLog({
        operating_mode: "exam_maintenance",
        exam_week: 1,
        sleep_hours: 5.0,
        focus_quality: 2,
        stress_level: 5,
      })
    );

    assert.equal(exam.recoveryZone, "red");
    assert.ok(exam.overloadCutAdvice !== null);
    assert.match(exam.overloadCutAdvice ?? "", /9\.79 CGPA/);
  });

  it("returns zero strain when no training blocks are logged", () => {
    const rest = computeDayMetrics(
      makeBaseLog({
        zetamac_rounds: 0,
        mental_math_mins: 0,
        green_book_ch124: 0,
        green_book_ch567: 0,
        other_prob_problems: 0,
        cp_cses_solved: 0,
        cp_31_solved: 0,
        cp_atcoder_solved: 0,
        virtual_contests: 0,
        live_contests: 0,
        upsolves_done: 0,
        project_hours: 0,
        applications_sent: 0,
        review_mins: 0,
      })
    );

    assert.equal(rest.strain, 0);
    assert.equal(rest.strainZone, "Restorative");
  });
});
