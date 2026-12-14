import { describe, expect, it } from "vitest";
import { dayKey } from "../day";
import { setDone } from "../score";
import { DEFAULT_STATE, type State } from "../types";
import { generate } from "./engine";
import { addSession, EMPTY_TRAIN, finish, nextDay, parseTrain, readiness, readinessOf, setsFor, suggest, type SessionLog } from "./log";

const plan = generate({ goal: "hypertrophy", level: "intermediate", days: 3, minutes: 60, equipment: "gym", sex: "male", units: "kg" });
const bench = plan.days.flatMap((d) => d.items).find((i) => i.name === "Bench Press")!;
const session = (sets: { kg: number; reps: number; rir?: number | null }[], ex = "Bench Press"): SessionLog => ({
  id: "x",
  date: "2026-12-01",
  day: 0,
  name: "Full Body A",
  readiness: "green",
  sets: sets.map((s, i) => ({ ex, n: i + 1, kg: s.kg, reps: s.reps, rir: s.rir ?? null })),
});

describe("suggest", () => {
  it("starts from the plan's estimate", () => {
    expect(suggest(bench, [], "kg", "green", plan.kit)).toMatchObject({ load: bench.weight, why: "start" });
  });

  it("adds one step when every set reached the top of the range", () => {
    const top = Array.from({ length: bench.sets }, () => ({ kg: 60, reps: bench.max, rir: 2 }));
    expect(suggest(bench, [session(top)], "kg", "green", plan.kit)).toMatchObject({ load: 62.5, why: "up" });
  });

  it("holds when a set fell short", () => {
    const sets = Array.from({ length: bench.sets }, (_, i) => ({ kg: 60, reps: i ? bench.max : bench.max - 1 }));
    expect(suggest(bench, [session(sets)], "kg", "green", plan.kit)).toMatchObject({ load: 60, why: "hold" });
  });

  it("holds when the sets went past the reps in reserve", () => {
    const sets = Array.from({ length: bench.sets }, () => ({ kg: 60, reps: bench.max, rir: 0 }));
    expect(suggest(bench, [session(sets)], "kg", "green", plan.kit).why).toBe("hold");
  });

  it("holds loads when readiness is amber", () => {
    const top = Array.from({ length: bench.sets }, () => ({ kg: 60, reps: bench.max }));
    expect(suggest(bench, [session(top)], "kg", "amber", plan.kit)).toMatchObject({ load: 60, why: "held" });
  });

  it("moves bodyweight work to the next harder variation", () => {
    const bw = generate({ goal: "hypertrophy", level: "intermediate", days: 3, equipment: "bodyweight" });
    const push = bw.days.flatMap((d) => d.items).find((i) => i.name === "Push Up")!;
    const top = Array.from({ length: push.sets }, () => ({ kg: 0, reps: push.max }));
    expect(suggest(push, [session(top, "Push Up")], "kg", "green", bw.kit)).toMatchObject({ why: "harder", next: "Diamond Push Up" });
  });

  it("shows pounds when the stored kilos were entered in pounds", () => {
    const lb = generate({ goal: "hypertrophy", level: "intermediate", days: 3, units: "lb" });
    const b = lb.days.flatMap((d) => d.items).find((i) => i.name === "Bench Press")!;
    const sets = Array.from({ length: b.sets }, () => ({ kg: 135 / 2.20462, reps: b.reps }));
    expect(suggest(b, [session(sets)], "lb", "green", lb.kit).load).toBe(135);
  });
});

describe("readiness", () => {
  const now = new Date(2026, 11, 10, 9);
  const withTicks = (perDay: number[][]): State => {
    let s: State = { ...DEFAULT_STATE, days: {} };
    perDay.forEach((ns, i) => {
      const at = new Date(now.getTime() - (i + 1) * 86400000);
      for (const n of ns) s = setDone(s, n, true, at);
    });
    return s;
  };

  it("is green when the checklist is not in use", () => {
    expect(readiness(DEFAULT_STATE, now)).toBe("green");
  });

  it("is green on a good week", () => {
    const good = [1, 2, 3, 4, 5, 6, 8];
    expect(readiness(withTicks(Array(7).fill(good)), now)).toBe("green");
  });

  it("is amber after three nights without dark sleep", () => {
    const noSleep = [1, 2, 3, 4, 5, 6, 7];
    expect(readiness(withTicks([noSleep, noSleep, noSleep, ...Array(4).fill([...noSleep, 8])]), now)).toBe("amber");
  });

  it("is amber when the week averages under 5", () => {
    expect(readiness(withTicks(Array(7).fill([1, 8])), now)).toBe("amber");
    expect(dayKey(now)).toBe("2026-12-10");
  });

  it("explains itself for the Today note", () => {
    expect(readinessOf(DEFAULT_STATE, now)).toEqual({ r: "green", judged: false, nights: 0, reason: null });
    const good = [1, 2, 3, 4, 5, 6, 8];
    expect(readinessOf(withTicks([...Array(6).fill(good), [1, 2, 3, 4, 5, 6]]), now)).toEqual({ r: "green", judged: true, nights: 6, reason: null });
    const noSleep = [1, 2, 3, 4, 5, 6, 7];
    expect(readinessOf(withTicks([noSleep, noSleep, noSleep, good]), now)).toMatchObject({ r: "amber", nights: 1, reason: "nights" });
    expect(readinessOf(withTicks(Array(7).fill([1, 8])), now)).toMatchObject({ r: "amber", nights: 7, reason: "week" });
  });

  it("cuts one set when amber", () => {
    expect(setsFor(bench, "amber")).toBe(bench.sets - 1);
    expect(setsFor(bench, "green")).toBe(bench.sets);
  });
});

describe("sessions", () => {
  it("rotates through the days", () => {
    expect(nextDay([], 3)).toBe(0);
    expect(nextDay([{ ...session([]), day: 2 }], 3)).toBe(0);
    expect(nextDay([{ ...session([]), day: 0 }], 3)).toBe(1);
  });

  it("keeps only finished sets and stores kilos", () => {
    const log = finish(
      {
        day: 1,
        started: 0,
        rows: {
          "Bench Press": [
            { load: "135", reps: 8, rir: 2, done: true },
            { load: "135", reps: 7, rir: 1, done: false },
          ],
        },
      },
      "Full Body B",
      "2026-12-10",
      "green",
      "lb",
      "id1",
    );
    expect(log.sets).toEqual([{ ex: "Bench Press", n: 1, kg: 61.24, reps: 8, rir: 2 }]);
  });

  it("round-trips through storage and drops junk", () => {
    const s = addSession({ ...EMPTY_TRAIN, setup: plan.setup, swaps: { Squat: "Leg Press", Bogus: "Squat" } }, session([{ kg: 60, reps: 8 }]), 5);
    const back = parseTrain(JSON.stringify(s));
    expect(back.setup).toEqual(plan.setup);
    expect(back.swaps).toEqual({ Squat: "Leg Press" });
    expect(back.sessions).toHaveLength(1);
    expect(back.st).toBe(5);
    expect(parseTrain("not json")).toEqual(EMPTY_TRAIN);
    expect(parseTrain(JSON.stringify({ sessions: [{ id: 1 }], setup: 3 })).sessions).toEqual([]);
  });
});
