import { describe, expect, it } from "vitest";
import {
  addDays,
  addWeigh,
  applyCheck,
  average,
  calibrated,
  daysBetween,
  deficitDays,
  freshCalibration,
  isDue,
  markSeen,
  nextCheck,
  onBreak,
  plannedKgWeek,
  runCheck as run,
  startBreak,
  type Calibration,
  type Person,
  type Weigh,
} from "./calibrate";
import { targets } from "./plan";
import { toPlanInput, type Profile } from "./profile";

const profile: Profile = {
  sex: "male",
  age: 38,
  heightCm: 183,
  weightKg: 92,
  source: "scale",
  bodyFat: 0.26,
  waistCm: null,
  steps: "5to7k",
  health: { pregnant: "no", eatingDisorder: "no", condition: "no" },
  targetBodyFat: 0.16,
  pace: 0.0075,
  started: "2026-12-17",
};
const START = "2026-12-17";
const DUE = "2026-12-31";
const loss = targets(toPlanInput(profile, { goal: "fatloss", level: "intermediate", days: 3 }));
const gain = targets(toPlanInput(profile, { goal: "hypertrophy", level: "beginner", days: 3 }));
const hold = targets(toPlanInput(profile, { goal: "endurance", level: "beginner", days: 3 }));

const WHO: Person = { heightCm: 183, sex: "male", fatGoal: true };
const runCheck = (b: typeof loss, c: Calibration, w: Record<string, Weigh>, d: string, who: Person = WHO) => run(b, c, w, d, who);

/** Two weeks of daily weigh-ins starting at `from`, moving `perWeek` kg a week in a straight line. */
function weighs(from: string, startKg: number, perWeek: number, days = 14): Record<string, Weigh> {
  const out: Record<string, Weigh> = {};
  for (let i = 0; i < days; i++) out[addDays(from, i)] = { kg: startKg + (perWeek * i) / 7, waistCm: null, bf: null };
  return out;
}

describe("day keys", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween(START, DUE)).toBe(14);
  });
});

describe("when the check runs", () => {
  const c = freshCalibration(START);
  it("is due 14 days after the start, not before", () => {
    expect(nextCheck(c)).toBe(DUE);
    expect(isDue(c, "2026-12-30")).toBe(false);
    expect(isDue(c, DUE)).toBe(true);
    expect(isDue(c, "2027-01-20")).toBe(true);
  });
  it("waits during a diet break and comes 2 weeks after it", () => {
    const b = startBreak(c, DUE, 2);
    expect(onBreak(b, "2027-01-13")).toBe(true);
    expect(onBreak(b, "2027-01-14")).toBe(false);
    expect(isDue(b, "2027-01-20")).toBe(false);
    expect(nextCheck(b)).toBe("2027-01-28");
  });
});

describe("the check (worked example: 92 kg, 0.75% a week)", () => {
  const c = freshCalibration(START);
  const planned = plannedKgWeek(loss);

  it("plans about 0.69 kg a week of loss", () => {
    expect(planned).toBeCloseTo(-0.691, 2);
  });

  it("a trend 30% slower than planned moves calories down by no more than 150 kcal", () => {
    const { check, delta } = runCheck(loss, c, weighs(START, 92, planned * 0.7), DUE);
    expect(check.outcome).toBe("above");
    expect(check.actual).toBeCloseTo(planned * 0.7, 5);
    expect(check.change).toBe(-150);
    expect(delta).toBe(-150);
    expect(check.kcal).toBeCloseTo(loss.kcal - 150, 5);
  });

  it("a miss inside 25% of the pace changes nothing; a bigger one is capped at 150", () => {
    // 15% slower is inside the tolerance; 35% faster is 0.24 kg a week, about 270 kcal: capped.
    expect(runCheck(loss, c, weighs(START, 92, planned * 0.85), DUE).check.outcome).toBe("onTrack");
    const fast = runCheck(loss, c, weighs(START, 92, planned * 1.35), DUE).check;
    expect(fast.outcome).toBe("below");
    expect(fast.change).toBe(150);
    // 0.12 kg a week off is inside 25% of 0.69 (0.17).
    const near = runCheck(loss, c, weighs(START, 92, planned + 0.12), DUE).check;
    expect(near.outcome).toBe("onTrack");
  });

  it("moves by the gap when it is under the cap", () => {
    // Gaining 0.12 kg a week more than planned: 0.12 x 7,700 / 7 = 132, rounded to 130.
    const g = plannedKgWeek(gain);
    const r = runCheck(gain, c, weighs(START, 92, g + 0.12), DUE).check;
    expect(r.outcome).toBe("above");
    expect(r.change).toBe(-Math.round((0.12 * 7700) / 7 / 10) * 10);
  });

  it("keeps calories without a weigh-in in each week", () => {
    const only = weighs(START, 92, -0.5, 7);
    const { check, delta } = runCheck(loss, c, only, DUE);
    expect(check).toMatchObject({ outcome: "few", change: 0, actual: null, n: 7, avgB: null });
    expect(delta).toBe(0);
  });

  it("works from one weigh-in a week, the weekly check-in minimum", () => {
    const w = { [START]: { kg: 92, waistCm: null, bf: null }, [addDays(START, 7)]: { kg: 91.9, waistCm: 98, bf: null } };
    const { check } = runCheck(loss, c, w, DUE);
    expect(check.n).toBe(2);
    expect(check.outcome).toBe("above");
  });

  it("never goes below resting energy", () => {
    const low = { ...c, delta: loss.resting - loss.kcal + 40 };
    const { check, delta } = runCheck(loss, low, weighs(START, 92, 0), DUE);
    expect(check.floored).toBe(true);
    expect(check.change).toBeCloseTo(-40, 5);
    expect(loss.kcal + delta).toBeCloseTo(loss.resting, 5);
  });

  it("holds weight on a maintenance goal, ignoring scale noise", () => {
    expect(plannedKgWeek(hold)).toBe(0);
    expect(runCheck(hold, c, weighs(START, 92, 0.08), DUE).check.outcome).toBe("onTrack");
    const up = runCheck(hold, c, weighs(START, 92, 0.3), DUE).check;
    expect(up.outcome).toBe("above");
    expect(up.change).toBe(-150);
  });

  it("applies the check and opens the next window", () => {
    const { check, delta } = runCheck(loss, c, weighs(START, 92, planned * 0.7), DUE);
    const next = applyCheck(c, check, delta);
    expect(next).toMatchObject({ since: DUE, delta: -150 });
    expect(next.checks).toHaveLength(1);
    expect(markSeen(next).checks[0].seen).toBe(true);
    expect(calibrated(loss, next, DUE).kcal).toBeCloseTo(loss.kcal - 150, 5);
  });
});

describe("diet breaks", () => {
  it("are offered after 8 weeks in a deficit, not before, and not when gaining", () => {
    const c = freshCalibration(START);
    const w = weighs(addDays(START, 42), 90, -0.69);
    expect(runCheck(loss, c, w, addDays(START, 56)).check.breakOffer).toBe(true);
    expect(runCheck(loss, c, w, addDays(START, 42)).check.breakOffer).toBe(false);
    expect(runCheck(gain, c, w, addDays(START, 56)).check.breakOffer).toBe(false);
  });
  it("run at the learned maintenance and restart the 8 weeks", () => {
    const c = { ...freshCalibration(START), delta: -100 };
    const b = startBreak(c, addDays(START, 56), 1);
    expect(calibrated(loss, b, addDays(START, 57))).toMatchObject({ onBreak: true });
    expect(calibrated(loss, b, addDays(START, 57)).kcal).toBeCloseTo(loss.maintenance - 100, 5);
    expect(calibrated(loss, b, addDays(START, 63)).kcal).toBeCloseTo(loss.kcal - 100, 5);
    expect(deficitDays(b, addDays(START, 63))).toBe(0);
    expect(deficitDays(b, addDays(START, 60))).toBe(60);
  });
});

describe("targets after calibration", () => {
  it("keep protein and recompute fat and carbs", () => {
    const t = calibrated(loss, { ...freshCalibration(START), delta: -150 }, DUE);
    expect(t.protein).toBe(loss.protein);
    expect(t.fat).toBeCloseTo((t.kcal * 0.25) / 9, 5);
    expect(t.protein * 4 + t.fat * 9 + t.carbs * 4).toBeCloseTo(t.kcal, 5);
  });
  it("are the formula without a calibration", () => {
    expect(calibrated(loss, null, DUE).kcal).toBe(loss.kcal);
  });
});

describe("weigh-ins", () => {
  it("average only the days logged", () => {
    expect(average({ [START]: { kg: 90, waistCm: null, bf: null }, [addDays(START, 2)]: { kg: 91, waistCm: null, bf: null } }, START, 7)).toEqual({ avg: 90.5, n: 2 });
    expect(average({}, START, 7)).toEqual({ avg: null, n: 0 });
  });
  it("replace the same day and drop ones over 400 days old", () => {
    let w = addWeigh({ "2025-01-01": { kg: 95, waistCm: null, bf: null } }, START, { kg: 92, waistCm: null, bf: null });
    w = addWeigh(w, START, { kg: 91.8, waistCm: 97, bf: 0.25 });
    expect(w).toEqual({ [START]: { kg: 91.8, waistCm: 97, bf: 0.25 } });
  });
});

describe("body composition counts on a fat goal", () => {
  const c = freshCalibration(START);
  const planned = plannedKgWeek(loss);
  const recomp = targets(toPlanInput({ ...profile, pace: 0 }, { goal: "fatloss", level: "beginner", days: 3 }));

  /** Daily weigh-ins with body fat readings: weight and fat mass each on a straight line. */
  function withFat(kgPerWeek: number, fatPerWeek: number, days = 14, every = 1): Record<string, Weigh> {
    const out: Record<string, Weigh> = {};
    for (let i = 0; i < days; i += every) {
      const kg = 92 + (kgPerWeek * i) / 7;
      const fat = 92 * 0.26 + (fatPerWeek * i) / 7;
      out[addDays(START, i)] = { kg, waistCm: null, bf: fat / kg };
    }
    return out;
  }

  it("keep my weight is maintenance calories with fat-loss protein", () => {
    expect(recomp.kcal).toBeCloseTo(recomp.maintenance, 5);
    expect(recomp.protein).toBe(loss.protein);
    expect(plannedKgWeek(recomp)).toBe(0);
  });

  it("with 3+ readings a week, fat mass on plan means no cut even when weight lags", () => {
    const { check, delta } = runCheck(loss, c, withFat(-0.3, planned), DUE);
    expect(check).toMatchObject({ by: "fat", outcome: "onTrack", change: 0 });
    expect(check.fatB! - check.fatA!).toBeCloseTo(planned, 5);
    expect(delta).toBe(0);
    // The same weights without body fat would have cut calories.
    expect(runCheck(loss, c, weighs(START, 92, -0.3), DUE).check.outcome).toBe("above");
  });

  it("with 3+ readings a week, fat falling too slowly cuts by the fat gap", () => {
    const { check } = runCheck(loss, c, withFat(planned, -0.3), DUE);
    expect(check).toMatchObject({ by: "fat", outcome: "above", change: -150 });
  });

  it("a rich waist record works the same way, through the waist estimate", () => {
    const w = weighs(START, 92, -0.3);
    for (const [i, k] of Object.keys(w).entries()) w[k] = { ...w[k], waistCm: 100 - (2 * i) / 7 };
    expect(runCheck(loss, c, w, DUE).check.by).toBe("fat");
  });

  it("weekly readings can't steer by fat, but a waist drop stops a cut", () => {
    const w = {
      [START]: { kg: 92, waistCm: 100, bf: null },
      [addDays(START, 7)]: { kg: 91.9, waistCm: 98.5, bf: null },
    };
    const { check, delta } = runCheck(loss, c, w, DUE);
    expect(check).toMatchObject({ by: "weight", outcome: "held", change: 0, waistA: 100, waistB: 98.5 });
    expect(delta).toBe(0);
  });

  it("a body fat drop inside the scale's noise doesn't stop a cut; a bigger one does", () => {
    const w = (bfB: number) => ({
      [START]: { kg: 92, waistCm: null, bf: 0.26 },
      [addDays(START, 7)]: { kg: 91.9, waistCm: null, bf: bfB },
    });
    expect(runCheck(loss, c, w(0.25), DUE).check.outcome).toBe("above");
    expect(runCheck(loss, c, w(0.24), DUE).check.outcome).toBe("held");
  });

  it("composition never causes a change on its own, and only counts on a fat goal", () => {
    const up = { [START]: { kg: 92, waistCm: 100, bf: null }, [addDays(START, 7)]: { kg: 92.4, waistCm: 98, bf: null } };
    // Keep my weight: weight creeping up with the waist down is muscle, so no cut.
    expect(runCheck(recomp, c, up, DUE).check.outcome).toBe("held");
    expect(runCheck(recomp, c, { ...up, [addDays(START, 7)]: { kg: 92.4, waistCm: 100, bf: null } }, DUE).check.outcome).toBe("above");
    // Not a fat goal: weight decides alone.
    expect(runCheck(hold, c, up, DUE, { ...WHO, fatGoal: false }).check.outcome).toBe("above");
    // Waist up while weight is on plan: nothing changes.
    const steady = weighs(START, 92, planned);
    expect(runCheck(loss, c, steady, DUE).check.outcome).toBe("onTrack");
  });
});
