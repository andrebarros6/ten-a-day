import { describe, expect, it } from "vitest";
import {
  addEntry,
  dayOf,
  EMPTY_FOOD,
  KEEP_DAYS,
  macroKcal,
  mealFor,
  newId,
  parseFood,
  proteinDone,
  proteinMeals,
  removeEntry,
  setHabit,
  setWalk,
  totals,
  weekOf,
  type Entry,
} from "./food";

const e = (id: string, p: number, kcal = 500): Entry => ({ id, meal: "lunch", name: "", kcal, p, f: 10, c: 50 });
const K = "2026-12-17";

describe("the log", () => {
  it("adds, totals and removes entries", () => {
    let s = addEntry(EMPTY_FOOD, K, e("a", 40), 1);
    s = addEntry(s, K, e("b", 60, 700), 2);
    expect(totals(dayOf(s, K).entries)).toEqual({ kcal: 1200, p: 100, f: 20, c: 100 });
    s = removeEntry(s, K, "a", 3);
    expect(dayOf(s, K).entries.map((x) => x.id)).toEqual(["b"]);
    expect(s.st).toBe(3);
  });
  it("keeps days apart and leaves the input untouched", () => {
    const s = addEntry(EMPTY_FOOD, K, e("a", 40), 1);
    const t = setWalk(s, "2026-12-18", true, 2);
    expect(dayOf(t, K).walk).toBe(false);
    expect(dayOf(t, "2026-12-18").walk).toBe(true);
    expect(dayOf(s, "2026-12-18").walk).toBe(false);
  });
  it("drops days older than the keep window", () => {
    const old = addEntry(EMPTY_FOOD, "2026-01-01", e("a", 40), 1);
    const s = addEntry(old, K, e("b", 40), 2);
    expect(Object.keys(s.days)).toEqual([K]);
    expect(KEEP_DAYS).toBeGreaterThan(90);
  });
  it("sets habit boxes one at a time", () => {
    const s = setHabit(EMPTY_FOOD, K, "lunch", "plants", true, 1);
    expect(dayOf(s, K).habits.lunch).toEqual({ protein: false, plants: true });
    expect(dayOf(s, K).habits.dinner).toEqual({ protein: false, plants: false });
  });
});

describe("the food tick", () => {
  it("counts grams against the target", () => {
    const s = addEntry(EMPTY_FOOD, K, e("a", 202), 1);
    expect(proteinDone(dayOf(s, K), 202)).toBe(true);
    expect(proteinDone(dayOf(s, K), 203)).toBe(false);
  });
  it("in the habits version needs protein at all three meals; plants are not required", () => {
    let s = EMPTY_FOOD;
    for (const m of ["breakfast", "lunch"] as const) s = setHabit(s, K, m, "protein", true, 1);
    expect(proteinDone(dayOf(s, K), null)).toBe(false);
    s = setHabit(s, K, "dinner", "protein", true, 1);
    expect(proteinDone(dayOf(s, K), null)).toBe(true);
  });
});

describe("helpers", () => {
  it("the meal for the time of day", () => {
    const at = (h: number) => mealFor(new Date(2026, 11, 17, h, 30));
    expect([at(7), at(10), at(11), at(15), at(16), at(20), at(21), at(2)]).toEqual([
      "breakfast", "breakfast", "lunch", "lunch", "dinner", "dinner", "snacks", "snacks",
    ]);
  });
  it("counts meals with protein in the habits version", () => {
    let s = EMPTY_FOOD;
    expect(proteinMeals(dayOf(s, K))).toBe(0);
    s = setHabit(s, K, "lunch", "protein", true, 1);
    s = setHabit(s, K, "dinner", "plants", true, 2);
    expect(proteinMeals(dayOf(s, K))).toBe(1);
  });
  it("macro calories", () => {
    expect(macroKcal(58, 18, 60)).toBe(634);
  });
  it("week number from the start day", () => {
    expect(weekOf(K, K)).toBe(1);
    expect(weekOf(K, "2026-12-23")).toBe(1);
    expect(weekOf(K, "2026-12-24")).toBe(2);
    expect(weekOf(K, "2026-12-01")).toBe(1);
    expect(weekOf("nope", K)).toBe(1);
  });
});

describe("parseFood", () => {
  it("round-trips", () => {
    const s = setWalk(addEntry(EMPTY_FOOD, K, { ...e("a", 40), name: "Eggs" }, 1), K, true, 2);
    expect(parseFood(JSON.stringify(s))).toEqual(s);
  });
  it("survives junk", () => {
    expect(parseFood(null)).toEqual({ days: {}, st: 0 });
    expect(parseFood("{x")).toEqual({ days: {}, st: 0 });
    expect(parseFood('{"days":3}')).toEqual({ days: {}, st: 0 });
  });
  it("drops bad days and entries and fills missing fields", () => {
    const raw = JSON.stringify({
      days: {
        nope: { walk: true },
        [K]: {
          entries: [
            { id: "a", meal: "lunch", kcal: 500, p: 40 },
            { id: "b", meal: "brunch", kcal: 500 },
            { id: "c", meal: "lunch", kcal: 99999 },
            { id: "d", meal: "lunch", kcal: 300, p: -5, name: "x".repeat(200) },
          ],
          habits: { lunch: { protein: true } },
        },
      },
      st: 9,
    });
    const s = parseFood(raw);
    expect(Object.keys(s.days)).toEqual([K]);
    const d = s.days[K];
    expect(d.entries.map((x) => x.id)).toEqual(["a", "d"]);
    expect(d.entries[0]).toEqual({ id: "a", meal: "lunch", name: "", kcal: 500, p: 40, f: 0, c: 0 });
    expect(d.entries[1].p).toBe(0);
    expect(d.entries[1].name).toHaveLength(80);
    expect(d.walk).toBe(false);
    expect(d.habits.lunch).toEqual({ protein: true, plants: false });
  });
});

describe("newId", () => {
  it("does not repeat", () => {
    const ids = new Set(Array.from({ length: 50 }, () => newId()));
    expect(ids.size).toBe(50);
  });
});
