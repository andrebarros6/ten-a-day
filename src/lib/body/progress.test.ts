import { describe, expect, it } from "vitest";
import type { SessionLog } from "../train/log";
import { addDays, type Check, type Weigh } from "./calibrate";
import { checkResult, e1rm, fatPath, fatPick, liftTrends, plannedOn, ratePerWeek, readings, rolling } from "./progress";

const w = (kg: number, waistCm: number | null = null, bf: number | null = null): Weigh => ({ kg, waistCm, bf });

describe("rolling", () => {
  it("averages each reading with the 6 days before it", () => {
    const weights = { "2026-12-01": w(90), "2026-12-03": w(92), "2026-12-07": w(88), "2026-12-08": w(86) };
    expect(rolling(weights, (x) => x.kg)).toEqual([
      { date: "2026-12-01", y: 90 },
      { date: "2026-12-03", y: 91 },
      { date: "2026-12-07", y: 90 },
      // 12-01 has dropped out of the window.
      { date: "2026-12-08", y: (92 + 88 + 86) / 3 },
    ]);
  });

  it("skips days without the measure", () => {
    const weights = { "2026-12-01": w(90, 100), "2026-12-02": w(90), "2026-12-03": w(90, 98) };
    expect(rolling(weights, (x) => x.waistCm).map((p) => p.y)).toEqual([100, 99]);
    expect(readings(weights, (x) => x.waistCm)).toEqual([
      { date: "2026-12-01", y: 100 },
      { date: "2026-12-03", y: 98 },
    ]);
  });
});

describe("fatPick", () => {
  it("reads the scale for scale users and the waist for waist users", () => {
    const x = w(90, 100, 0.25);
    expect(fatPick("scale", 180, "male")(x)).toBe(0.25);
    expect(fatPick("scale", 180, "male")(w(90, 100))).toBeNull();
    expect(fatPick("waist", 180, "male")(x)).toBeCloseTo(0.28, 5);
    expect(fatPick("waist", 180, "male")(w(90))).toBeNull();
  });
});

describe("fatPath", () => {
  const path = fatPath("2026-12-17", 92, 0.26, 0.16, 0.0075)!;

  it("runs from today's numbers to the target, keeping lean mass", () => {
    const goal = (92 * 0.74) / 0.84;
    expect(path.weight[0]).toEqual({ date: "2026-12-17", y: 92 });
    expect(path.fat[0].y).toBeCloseTo(0.26, 10);
    expect(path.weight.at(-1)!.y).toBeCloseTo(goal, 6);
    expect(path.fat.at(-1)!.y).toBeCloseTo(0.16, 6);
    expect(path.weeks).toBeCloseTo(Math.log(goal / 92) / Math.log(1 - 0.0075), 6);
    expect(path.finish).toBe(addDays("2026-12-17", Math.round(path.weeks * 7)));
    expect(path.fat.every((p, i) => i === 0 || p.y < path.fat[i - 1].y)).toBe(true);
  });

  it("has no path without a finish", () => {
    expect(fatPath("2026-12-17", 92, 0.26, 0.16, 0)).toBeNull();
    expect(fatPath("2026-12-17", 92, 0.16, 0.16, 0.0075)).toBeNull();
    expect(fatPath("2026-12-17", 92, 0.15, 0.16, 0.0075)).toBeNull();
  });

  it("reads a planned value between weekly points", () => {
    expect(plannedOn(path.weight, "2026-12-16")).toBeNull();
    expect(plannedOn(path.weight, "2026-12-17")).toBe(92);
    const mid = plannedOn(path.weight, "2026-12-20")!;
    expect(mid).toBeLessThan(92);
    expect(mid).toBeGreaterThan(path.weight[1].y);
    expect(plannedOn(path.weight, "2030-01-01")).toBe(path.weight.at(-1)!.y);
    expect(plannedOn([], "2026-12-17")).toBeNull();
  });
});

describe("ratePerWeek", () => {
  const line = [
    { date: "2026-12-01", y: 95 },
    { date: "2026-12-03", y: 92 },
    { date: "2026-12-17", y: 91 },
  ];
  it("measures the change a week over the last 2 weeks", () => {
    expect(ratePerWeek(line, "2026-12-17")).toBeCloseTo(-0.5, 6);
  });
  it("needs at least a week between two points", () => {
    expect(ratePerWeek(line.slice(0, 2), "2026-12-03")).toBeNull();
    expect(ratePerWeek([line[2]], "2026-12-17")).toBeNull();
  });
});

const log = (date: string, sets: [string, number, number][]): SessionLog => ({
  id: date,
  date,
  day: 0,
  name: "A",
  readiness: "green",
  sets: sets.map(([ex, kg, reps], i) => ({ ex, n: i + 1, kg, reps, rir: null })),
});

describe("strength", () => {
  it("estimates a 1-rep max and caps high reps", () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(100, 6)).toBeCloseTo(120, 6);
    expect(e1rm(100, 20)).toBeCloseTo(140, 6);
  });

  it("follows the main lifts, best set per session", () => {
    const lifts = liftTrends([
      log("2026-12-01", [
        ["Squat", 100, 5],
        ["Squat", 100, 6],
        ["Bench Press", 60, 8],
        ["Leg Extension", 40, 12],
      ]),
      log("2026-12-04", [["Squat", 102.5, 6]]),
    ]);
    expect(lifts.map((l) => l.name)).toEqual(["Squat", "Bench Press"]);
    expect(lifts[0]).toEqual({
      name: "Squat",
      measure: "load",
      points: [
        { date: "2026-12-01", y: 120 },
        { date: "2026-12-04", y: 123 },
      ],
    });
  });

  it("falls back to the most-logged multi-joint moves, and counts reps for bodyweight", () => {
    const lifts = liftTrends([
      log("2026-12-01", [
        ["Squat, Bodyweight", 0, 15],
        ["Leg Extension", 20, 12],
        ["Unknown move", 10, 10],
      ]),
      log("2026-12-01", [["Squat, Bodyweight", 0, 18]]),
      log("2026-12-03", [["Squat, Bodyweight", 0, 20]]),
    ]);
    expect(lifts).toEqual([
      {
        name: "Squat, Bodyweight",
        measure: "reps",
        points: [
          { date: "2026-12-01", y: 18 },
          { date: "2026-12-03", y: 20 },
        ],
      },
    ]);
  });

  it("ignores bodyweight sets of a loaded lift", () => {
    const [squat] = liftTrends([log("2026-12-01", [["Squat", 0, 5]]), log("2026-12-02", [["Squat", 100, 1]])]);
    expect(squat.points).toEqual([{ date: "2026-12-02", y: 100 }]);
  });

  it("shows at most 4 lifts", () => {
    const names = ["Squat", "Bench Press", "Deadlift", "Overhead Press"];
    const lifts = liftTrends([log("2026-12-01", names.map((n) => [n, 50, 5] as [string, number, number])), log("2026-12-02", [["Deadlift", 60, 5]])]);
    expect(lifts.map((l) => l.name)).toEqual(["Deadlift", "Bench Press", "Overhead Press", "Squat"]);
  });
});

describe("checkResult", () => {
  const c = (o: Partial<Check>): Check =>
    ({ outcome: "onTrack", change: 0, floored: false, ...o }) as Check;
  it("names what the check did", () => {
    expect(checkResult(c({ outcome: "few" }))).toBe("few");
    expect(checkResult(c({ outcome: "above", change: -150 }))).toBe("down");
    expect(checkResult(c({ outcome: "below", change: 120 }))).toBe("up");
    expect(checkResult(c({ outcome: "held" }))).toBe("held");
    expect(checkResult(c({ outcome: "above", floored: true }))).toBe("floored");
    expect(checkResult(c({}))).toBe("onTrack");
  });
});
