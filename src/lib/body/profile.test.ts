import { describe, expect, it } from "vitest";
import { freshCalibration } from "./calibrate";
import { targets } from "./plan";
import {
  bodyFatOf,
  defaultTarget,
  lengthFrom,
  lengthIn,
  parseBody,
  toPlanInput,
  usesTarget,
  weightFrom,
  weightIn,
  type Profile,
} from "./profile";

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

const raw = (p: unknown) => JSON.stringify({ profile: p, st: 5 });

describe("parseBody", () => {
  it("keeps valid weigh-ins and calibration, and drops bad ones", () => {
    const check = {
      date: "2026-12-31", avgA: 92, avgB: 91.6, n: 9, planned: -0.69, actual: -0.4, outcome: "above", kcal: 1940, change: -150, floored: false,
      by: "fat", bfA: 0.26, bfB: 0.255, waistA: null, waistB: null, fatA: 23.9, fatB: 23.4, breakOffer: false, seen: false,
    };
    const cal = { start: "2026-12-17", since: "2026-12-31", delta: -150, checks: [check, { date: "x" }, { ...check, outcome: "?" }], breakUntil: null };
    const weights = { "2026-12-17": { kg: 92, waistCm: 98, bf: 0.25 }, "2026-12-18": { kg: 5, waistCm: null }, nope: { kg: 90 }, "2026-12-19": { kg: 91.5, waistCm: 9, bf: 7 } };
    const b = parseBody(JSON.stringify({ profile, weights, cal, st: 1 }));
    expect(b.weights).toEqual({ "2026-12-17": { kg: 92, waistCm: 98, bf: 0.25 }, "2026-12-19": { kg: 91.5, waistCm: null, bf: null } });
    expect(b.cal).toEqual({ ...cal, checks: [check] });
    // Weigh-ins survive without a profile; a broken calibration starts fresh.
    expect(parseBody(JSON.stringify({ weights })).weights).toHaveProperty("2026-12-17");
    expect(parseBody(JSON.stringify({ profile, cal: { ...cal, delta: 1e9 } })).cal).toEqual(freshCalibration(profile.started));
    expect(parseBody(JSON.stringify({ profile, cal: { ...cal, breakUntil: "soon" } })).cal?.breakUntil).toBeNull();
    // A check saved before body composition counted reads as decided by weight.
    const { by: _by, bfA: _a, ...old } = check;
    void _by;
    void _a;
    expect(parseBody(JSON.stringify({ profile, cal: { ...cal, checks: [old] } })).cal?.checks[0]).toMatchObject({ by: "weight", bfA: null, fatA: 23.9 });
  });
  it("accepts keep my weight as a pace", () => {
    expect(parseBody(raw({ ...profile, pace: 0 })).profile?.pace).toBe(0);
    expect(parseBody(raw({ ...profile, pace: 0.3 })).profile?.pace).toBe(0.0075);
  });

  it("round-trips a valid profile", () => {
    expect(parseBody(raw(profile))).toEqual({ profile, weights: {}, cal: freshCalibration(profile.started), st: 5 });
  });
  it("is empty for nothing or junk", () => {
    expect(parseBody(null).profile).toBeNull();
    expect(parseBody("{nope").profile).toBeNull();
    expect(parseBody("42").profile).toBeNull();
    expect(parseBody(raw(null))).toEqual({ profile: null, weights: {}, cal: null, st: 5 });
  });
  it("drops a profile with a missing health answer, so the check runs again", () => {
    expect(parseBody(raw({ ...profile, health: { pregnant: "no", eatingDisorder: "no" } })).profile).toBeNull();
    expect(parseBody(raw({ ...profile, health: { ...profile.health, eatingDisorder: "maybe" } })).profile).toBeNull();
  });
  it("drops out-of-range numbers", () => {
    expect(parseBody(raw({ ...profile, weightKg: 9 })).profile).toBeNull();
    expect(parseBody(raw({ ...profile, age: "38" })).profile).toBeNull();
    expect(parseBody(raw({ ...profile, bodyFat: 26 })).profile).toBeNull();
    expect(parseBody(raw({ ...profile, sex: "na" })).profile).toBeNull();
  });
  it("needs the reading that matches the source", () => {
    expect(parseBody(raw({ ...profile, source: "waist", bodyFat: 0.26 })).profile).toBeNull();
    const waist = parseBody(raw({ ...profile, source: "waist", bodyFat: 0.26, waistCm: 98 })).profile!;
    expect(waist.bodyFat).toBeNull();
    expect(waist.waistCm).toBe(98);
  });
  it("falls back to the default pace", () => {
    expect(parseBody(raw({ ...profile, pace: 0.03 })).profile!.pace).toBe(0.0075);
  });
});

describe("profile to plan", () => {
  it("uses the scale reading or the waist estimate", () => {
    expect(bodyFatOf(profile)).toBe(0.26);
    expect(bodyFatOf({ ...profile, source: "waist", waistCm: 98 })).toBeCloseTo(0.2665, 3);
    expect(bodyFatOf({ ...profile, source: "waist", waistCm: null })).toBeNull();
  });
  it("takes goal, level and days from Train and matches the worked example", () => {
    const t = targets(toPlanInput(profile, { goal: "fatloss", level: "intermediate", days: 3 }));
    expect(Math.round(t.kcal / 10) * 10).toBe(2090);
  });
  it("only fat loss and general health use the target", () => {
    expect(usesTarget("fatloss")).toBe(true);
    expect(usesTarget("health")).toBe(true);
    expect(usesTarget("strength")).toBe(false);
    expect(toPlanInput(profile, { goal: "strength", level: "beginner", days: 3 }).targetBodyFat).toBeNull();
  });
  it("a waist estimate does not count as measured", () => {
    const i = toPlanInput({ ...profile, source: "waist", waistCm: 98, bodyFat: null }, { goal: "fatloss", level: "beginner", days: 3 });
    expect(i.bodyFatMeasured).toBe(false);
  });
  it("default target is 10 points down, not below the floor", () => {
    expect(defaultTarget(0.26, "male")).toBe(0.16);
    expect(defaultTarget(0.12, "male")).toBe(0.08);
    expect(defaultTarget(0.2, "female")).toBe(0.15);
  });
  it("converts units both ways", () => {
    expect(weightFrom(weightIn(92, "lb"), "lb")).toBeCloseTo(92);
    expect(weightIn(92, "kg")).toBe(92);
    expect(lengthIn(183, "lb")).toBeCloseTo(72.05, 1);
    expect(lengthFrom(lengthIn(183, "lb"), "lb")).toBeCloseTo(183);
    expect(lengthFrom(183, "kg")).toBe(183);
  });
});
