import { describe, expect, it } from "vitest";
import {
  activityFactor,
  dailyKcalFor,
  foodDone,
  healthOutcome,
  katch,
  mifflin,
  paceOptions,
  proteinMet,
  rfm,
  roundG,
  roundKcal,
  targetWeight,
  targets,
  weeksTo,
  type Health,
  type PlanInput,
} from "./plan";

const clear: Health = { pregnant: "no", eatingDisorder: "no", condition: "no" };

/* The made-up worked example in docs/fitness: 92 kg man, 183 cm, 38, 26% to 16% (smart scale). */
const example: PlanInput = {
  goal: "fatloss",
  level: "intermediate",
  sex: "male",
  age: 38,
  heightCm: 183,
  weightKg: 92,
  bodyFat: 0.26,
  bodyFatMeasured: true,
  targetBodyFat: 0.16,
  pace: 0.0075,
  trainingDays: 3,
  steps: "5to7k",
  health: clear,
};

describe("resting energy", () => {
  it("Mifflin-St Jeor for men and women", () => {
    expect(mifflin(92, 183, 38, "male")).toBeCloseTo(920 + 1143.75 - 190 + 5);
    expect(mifflin(60, 165, 30, "female")).toBeCloseTo(600 + 1031.25 - 150 - 161);
  });
  it("uses the midpoint constant when sex is not given", () => {
    const m = mifflin(70, 170, 40, "male");
    const f = mifflin(70, 170, 40, "female");
    expect(mifflin(70, 170, 40, "na")).toBeCloseTo((m + f) / 2);
  });
  it("Katch-McArdle from lean mass", () => {
    expect(katch(92, 0.26)).toBeCloseTo(370 + 21.6 * 68.08);
    expect(Math.round(katch(92, 0.26))).toBe(1841);
  });
});

describe("activity factor", () => {
  it("takes the lower of days and steps", () => {
    expect(activityFactor(3, "5to7k")).toBe(1.55);
    expect(activityFactor(6, "under5k")).toBe(1.4);
    expect(activityFactor(1, "over10k")).toBe(1.4);
  });
  it("maps days onto the four levels", () => {
    expect(activityFactor(0, "over10k")).toBe(1.4);
    expect(activityFactor(2, "over10k")).toBe(1.55);
    expect(activityFactor(4, "over10k")).toBe(1.7);
    expect(activityFactor(5, "over10k")).toBe(1.85);
    expect(activityFactor(7, "over10k")).toBe(1.85);
  });
  it("never goes above 2.0", () => {
    expect(activityFactor(7, "over10k")).toBeLessThanOrEqual(2);
  });
});

describe("waist estimate (RFM)", () => {
  it("matches the worked example", () => {
    expect(rfm(183, 98, "male")).toBeCloseTo(0.2665, 3);
  });
  it("adds 12 points for women", () => {
    expect(rfm(165, 80, "female") - rfm(165, 80, "male")).toBeCloseTo(0.12);
  });
});

describe("body fat target and timeline", () => {
  it("target weight keeps lean mass", () => {
    expect(targetWeight(92, 0.26, 0.16)).toBeCloseTo(81.05, 1);
  });
  it("weeks at each pace", () => {
    const goal = targetWeight(92, 0.26, 0.16);
    expect(Math.round(weeksTo(92, goal, 0.005))).toBe(25);
    expect(Math.round(weeksTo(92, goal, 0.0075))).toBe(17);
    expect(Math.round(weeksTo(92, goal, 0.01))).toBe(13);
  });
  it("is zero when already at or below target", () => {
    expect(weeksTo(80, 81, 0.0075)).toBe(0);
    expect(weeksTo(92, 81, 0)).toBe(0);
  });
  it("pace options carry deficits and finish dates from launch day", () => {
    const opts = paceOptions(92, 0.26, 0.16, new Date(2026, 11, 17));
    expect(opts.map((o) => Math.round(o.deficit / 10) * 10)).toEqual([510, 760, 1010]);
    expect(opts.map((o) => [o.finish.getFullYear(), o.finish.getMonth() + 1, o.finish.getDate()])).toEqual([
      [2027, 6, 12],
      [2027, 4, 14],
      [2027, 3, 15],
    ]);
  });
  it("daily deficit from weekly rate", () => {
    expect(dailyKcalFor(92, 0.0075)).toBeCloseTo(759, 0);
  });
});

describe("daily targets", () => {
  it("matches the worked example", () => {
    const t = targets(example);
    expect(roundKcal(t.resting)).toBe(1840);
    expect(t.factor).toBe(1.55);
    expect(roundKcal(t.maintenance)).toBe(2850);
    expect(roundKcal(t.kcal)).toBe(2090);
    expect(roundG(t.protein)).toBe(202);
    expect(roundG(t.fat)).toBe(58);
    expect(roundG(t.carbs)).toBe(190);
    expect(t.weeklyRate).toBeCloseTo(-0.0075);
    expect(t.capped).toEqual([]);
  });
  it("uses Mifflin for a waist estimate or no body fat", () => {
    const est = targets({ ...example, bodyFatMeasured: false });
    expect(est.resting).toBeCloseTo(mifflin(92, 183, 38, "male"));
    const none = targets({ ...example, bodyFat: null });
    expect(none.resting).toBeCloseTo(mifflin(92, 183, 38, "male"));
  });
  it("caps loss at 1% a week", () => {
    const t = targets({ ...example, pace: 0.02 });
    expect(t.weeklyRate).toBeCloseTo(-0.01);
    expect(t.capped).toContain("loss");
  });
  it("never goes below resting energy", () => {
    const t = targets({ ...example, trainingDays: 0, steps: "under5k", pace: 0.01 });
    expect(t.kcal).toBeCloseTo(t.resting);
    expect(t.capped).toContain("resting");
  });
  it("hypertrophy adds a surplus by level, capped at 0.5% a week", () => {
    const beginner = targets({ ...example, goal: "hypertrophy", level: "beginner" });
    expect(beginner.adjust).toBeCloseTo(beginner.maintenance * 0.1);
    expect(beginner.capped).toEqual([]);
    const light = targets({
      ...example,
      goal: "hypertrophy",
      level: "beginner",
      weightKg: 40,
      heightCm: 200,
      age: 18,
      bodyFat: null,
      trainingDays: 6,
      steps: "over10k",
    });
    expect(light.weeklyRate).toBeCloseTo(0.005);
    expect(light.capped).toContain("gain");
    const advanced = targets({ ...example, goal: "hypertrophy", level: "advanced" });
    expect(advanced.adjust).toBeCloseTo(advanced.maintenance * 0.05);
    expect(roundG(advanced.protein)).toBe(166);
  });
  it("strength adds 5%", () => {
    const t = targets({ ...example, goal: "strength" });
    expect(t.adjust).toBeCloseTo(t.maintenance * 0.05);
  });
  it("endurance eats at maintenance", () => {
    const t = targets({ ...example, goal: "endurance" });
    expect(t.adjust).toBe(0);
    expect(roundG(t.protein)).toBe(147);
  });
  it("general health takes 10% off only when above target", () => {
    const over = targets({ ...example, goal: "health" });
    expect(over.adjust).toBeCloseTo(-0.1 * over.maintenance);
    const at = targets({ ...example, goal: "health", bodyFat: 0.15 });
    expect(at.adjust).toBe(0);
    const unknown = targets({ ...example, goal: "health", targetBodyFat: null });
    expect(unknown.adjust).toBe(0);
  });
  it("carbs never go negative", () => {
    const t = targets({ ...example, weightKg: 140, bodyFat: 0.1, heightCm: 150, pace: 0.01 });
    expect(t.carbs).toBeGreaterThanOrEqual(0);
  });
});

describe("health check", () => {
  it("all no keeps the plan", () => {
    expect(healthOutcome(clear, 38)).toEqual({ maintenanceOnly: false, hideNumbers: false });
  });
  it("any yes or prefer not to say turns the deficit off", () => {
    for (const key of ["pregnant", "condition"] as const) {
      for (const a of ["yes", "skip"] as const) {
        expect(healthOutcome({ ...clear, [key]: a }, 38)).toEqual({ maintenanceOnly: true, hideNumbers: false });
      }
    }
  });
  it("an eating disorder yes or skip also hides the numbers", () => {
    for (const a of ["yes", "skip"] as const) {
      expect(healthOutcome({ ...clear, eatingDisorder: a }, 38)).toEqual({ maintenanceOnly: true, hideNumbers: true });
    }
  });
  it("under 18 gets maintenance only", () => {
    expect(healthOutcome(clear, 17).maintenanceOnly).toBe(true);
  });
  it("a flagged plan eats at maintenance", () => {
    const t = targets({ ...example, health: { ...clear, condition: "yes" } });
    expect(t.adjust).toBe(0);
    expect(t.kcal).toBeCloseTo(t.maintenance);
    expect(t.outcome.maintenanceOnly).toBe(true);
  });
});

describe("food tick", () => {
  it("needs protein and a walk", () => {
    expect(foodDone(true, true)).toBe(true);
    expect(foodDone(true, false)).toBe(false);
    expect(foodDone(false, true)).toBe(false);
  });
  it("protein met at or above target", () => {
    expect(proteinMet(202, 202)).toBe(true);
    expect(proteinMet(150, 202)).toBe(false);
    expect(proteinMet(10, 0)).toBe(false);
  });
});
