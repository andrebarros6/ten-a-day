import { describe, expect, it } from "vitest";
import { ALL_KIT, candidates, EX, SLOT_NAMES } from "./exercises";
import { generate, GOALS, LEVELS, MINUTES, withSwaps, options, type Setup } from "./engine";

const base: Partial<Setup> = {
  goal: "hypertrophy",
  level: "intermediate",
  days: 4,
  minutes: 60,
  equipment: "gym",
  age: 35,
  sex: "male",
  units: "kg",
};
const names = (p: ReturnType<typeof generate>) => p.days.map((d) => d.items.map((i) => i.name));

describe("exercise library", () => {
  it("every slot candidate is a known exercise", () => {
    for (const slot of SLOT_NAMES) for (const c of candidates(slot, ALL_KIT)) expect(EX[c.name], c.name).toBeDefined();
  });
  it("progressions point at known exercises", () => {
    for (const e of Object.values(EX)) if (e.next) expect(EX[e.next], e.name).toBeDefined();
  });
  it("has more than the 60 exercises the spec planned", () => {
    expect(Object.keys(EX).length).toBeGreaterThan(60);
  });
});

describe("generate", () => {
  it("gives the same plan for the same answers", () => {
    expect(generate(base)).toEqual(generate(base));
  });

  it("gives each of the five goals a different week", () => {
    const weeks = GOALS.map((goal) => JSON.stringify(generate({ ...base, goal })));
    expect(new Set(weeks).size).toBe(5);
  });

  it("changes exercises but not the sessions when equipment changes", () => {
    const gym = generate(base);
    const bw = generate({ ...base, equipment: "bodyweight" });
    expect(bw.days.map((d) => d.name)).toEqual(gym.days.map((d) => d.name));
    expect(bw.week.map((d) => d.lift)).toEqual(gym.week.map((d) => d.lift));
    expect(names(bw)).not.toEqual(names(gym));
  });

  it("only uses what a home kit has", () => {
    const p = generate({ ...base, equipment: "home", kit: ["dumbbells", "bench"] });
    for (const d of p.days)
      for (const i of d.items) for (const k of EX[i.name].needs) expect(["dumbbells", "bench"], i.name).toContain(k);
    expect(p.days.every((d) => d.items.length >= 3)).toBe(true);
  });

  it("bodyweight uses no equipment at all", () => {
    const p = generate({ ...base, equipment: "bodyweight" });
    for (const d of p.days) for (const i of d.items) expect(EX[i.name].needs, i.name).toEqual([]);
  });

  it("leaves out movements for joints to work around", () => {
    const p = generate({ ...base, avoid: { knees: true, back: true, shoulders: true } });
    for (const d of p.days)
      for (const i of d.items) {
        const e = EX[i.name];
        expect(e.knee || e.back || e.shoulder, i.name).toBe(false);
      }
  });

  it("keeps every session near its time budget, across all answers", () => {
    for (const goal of GOALS)
      for (const level of LEVELS)
        for (const minutes of MINUTES)
          for (const days of [2, 3, 4, 5, 6])
            for (const equipment of ["gym", "home", "bodyweight"] as const) {
              const p = generate({ ...base, goal, level, minutes, days, equipment, kit: ["dumbbells", "pullupbar"] });
              for (const d of p.days) {
                expect(d.items.length, `${goal} ${level} ${minutes} ${days} ${equipment}`).toBeGreaterThanOrEqual(3);
                expect(d.minutes, `${goal} ${level} ${minutes} ${days} ${equipment}`).toBeLessThanOrEqual(
                  Math.ceil(minutes * 1.25),
                );
              }
            }
  });

  it("caps beginners at 4 lifting days", () => {
    const p = generate({ ...base, level: "beginner", days: 6 });
    expect(p.days).toHaveLength(4);
    expect(p.notes[0].key).toBe("beginnerCap");
  });

  it("gives endurance 2 lifting days and at least one interval session", () => {
    const p = generate({ ...base, goal: "endurance", days: 5 });
    expect(p.days).toHaveLength(2);
    expect(p.week.filter((d) => d.cardio?.kind === "intervals").length).toBeGreaterThanOrEqual(1);
  });

  it("gives general health full-body days and at least 150 minutes of cardio", () => {
    for (const days of [2, 3, 4, 5, 6]) {
      const p = generate({ ...base, goal: "health", days });
      expect(p.split).toBe("full");
      const min = p.week.reduce((a, d) => a + (d.cardio?.minutes ?? 0), 0);
      expect(min, String(days)).toBeGreaterThanOrEqual(150);
    }
  });

  it("uses lower reps on main lifts for strength than for hypertrophy", () => {
    const main = (goal: Setup["goal"]) => generate({ ...base, goal }).days[1].items.find((i) => i.kind === "main")!;
    expect(main("strength").max).toBeLessThan(main("hypertrophy").max);
  });

  it("starts from entered best sets", () => {
    const squat = (p: ReturnType<typeof generate>) => p.days[1].items.find((i) => i.name === "Squat")!.weight;
    const guessed = squat(generate(base));
    const known = squat(generate({ ...base, lifts: { squat: { weight: 140, reps: 5 } } }));
    expect(known).toBeGreaterThan(guessed);
  });

  it("starts lighter from age 50", () => {
    const w = (age: number) => generate({ ...base, age }).days[0].items[0].weight;
    expect(w(55)).toBeLessThan(w(35));
  });

  it("converts loads to pounds", () => {
    const p = generate({ ...base, units: "lb" });
    const bench = p.days[0].items.find((i) => i.name === "Bench Press")!;
    expect(bench.weight % 5).toBe(0);
    expect(bench.inc).toBe(5);
  });
});

describe("swaps", () => {
  it("offers only exercises of the same slot that fit the kit", () => {
    const p = generate({ ...base, equipment: "home", kit: ["dumbbells"] });
    const it0 = p.days[0].items[0];
    for (const n of options(p.setup, p.kit, it0.slot)) expect(EX[n].needs.every((k) => k === "dumbbells")).toBe(true);
  });

  it("replaces an exercise and keeps its sets", () => {
    const p = generate(base);
    const it0 = p.days[0].items[0];
    const alt = options(p.setup, p.kit, it0.slot).find((n) => n !== it0.name)!;
    const days = withSwaps(p, { [it0.name]: alt });
    expect(days[0].items[0].name).toBe(alt);
    expect(days[0].items[0].sets).toBe(it0.sets);
  });

  it("ignores a swap that no longer fits", () => {
    const p = generate({ ...base, equipment: "bodyweight" });
    const it0 = p.days[0].items[0];
    expect(withSwaps(p, { [it0.name]: "Leg Press" })[0].items[0].name).toBe(it0.name);
  });
});
