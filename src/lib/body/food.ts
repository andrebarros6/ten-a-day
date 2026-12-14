/* The Eat log: what was eaten each day, the walk after a meal, and the habits-only checklist.
   Pure functions over a plain object kept in localStorage under its own key. Days use the
   app's 04:00 day key (../day). */

import { proteinMet } from "./plan";

export const FOOD_KEY = "tenaday.food.v1";
/** Days older than this are dropped on save, to keep localStorage small. Progress can use a database later. */
export const KEEP_DAYS = 120;

export const MEALS = ["breakfast", "lunch", "dinner", "snacks"] as const;
export type Meal = (typeof MEALS)[number];
export const HABIT_MEALS = ["breakfast", "lunch", "dinner"] as const;
export type HabitMeal = (typeof HABIT_MEALS)[number];

export type Entry = { id: string; meal: Meal; name: string; kcal: number; p: number; f: number; c: number };
export type Habits = Record<HabitMeal, { protein: boolean; plants: boolean }>;
export type FoodDay = { entries: Entry[]; walk: boolean; habits: Habits };
export type FoodState = { days: Record<string, FoodDay>; st: number };

export const emptyHabits = (): Habits => ({
  breakfast: { protein: false, plants: false },
  lunch: { protein: false, plants: false },
  dinner: { protein: false, plants: false },
});
export const emptyDay = (): FoodDay => ({ entries: [], walk: false, habits: emptyHabits() });
export const EMPTY_FOOD: FoodState = { days: {}, st: 0 };

/** A short unique id for a new entry. */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const dayOf = (s: FoodState, key: string): FoodDay => s.days[key] ?? emptyDay();

/** Upper bounds for one entry; anything above is a typo. */
export const MAX = { kcal: 5000, g: 500 } as const;

export type Totals = { kcal: number; p: number; f: number; c: number };

export function totals(entries: Entry[]): Totals {
  return entries.reduce((t, e) => ({ kcal: t.kcal + e.kcal, p: t.p + e.p, f: t.f + e.f, c: t.c + e.c }), { kcal: 0, p: 0, f: 0, c: 0 });
}

/** Calories the macros add up to (4, 9, 4 kcal a gram). */
export const macroKcal = (p: number, f: number, c: number) => p * 4 + f * 9 + c * 4;

/** Weeks since the plan started, counting the first as week 1. Keys are YYYY-MM-DD. */
export function weekOf(started: string, today: string): number {
  const ms = Date.parse(today + "T12:00:00Z") - Date.parse(started + "T12:00:00Z");
  if (!Number.isFinite(ms) || ms < 0) return 1;
  return Math.floor(ms / (7 * 86400000)) + 1;
}

/* ---------- the food tick ---------- */

/** Protein reached: the target in grams, or, in the habits version, protein at all three meals. */
/** The meal that fits the time of day, for the "Log lunch" link on Today. */
export function mealFor(now: Date): Meal {
  const h = now.getHours();
  if (h >= 4 && h < 11) return "breakfast";
  if (h >= 11 && h < 16) return "lunch";
  if (h >= 16 && h < 21) return "dinner";
  return "snacks";
}

/** Meals with protein ticked, in the habits version. */
export const proteinMeals = (day: FoodDay) => HABIT_MEALS.filter((m) => day.habits[m].protein).length;

export function proteinDone(day: FoodDay, proteinTarget: number | null): boolean {
  if (proteinTarget == null) return HABIT_MEALS.every((m) => day.habits[m].protein);
  return proteinMet(totals(day.entries).p, proteinTarget);
}

/* ---------- updates ---------- */

function withDay(s: FoodState, key: string, day: FoodDay, now: number): FoodState {
  const days: Record<string, FoodDay> = {};
  const cutoff = Date.parse(key + "T12:00:00Z") - KEEP_DAYS * 86400000;
  for (const [k, v] of Object.entries(s.days)) if (Date.parse(k + "T12:00:00Z") >= cutoff) days[k] = v;
  days[key] = day;
  return { days, st: now };
}

export function addEntry(s: FoodState, key: string, e: Entry, now: number): FoodState {
  const d = dayOf(s, key);
  return withDay(s, key, { ...d, entries: [...d.entries, e] }, now);
}

export function removeEntry(s: FoodState, key: string, id: string, now: number): FoodState {
  const d = dayOf(s, key);
  return withDay(s, key, { ...d, entries: d.entries.filter((e) => e.id !== id) }, now);
}

export function setWalk(s: FoodState, key: string, on: boolean, now: number): FoodState {
  return withDay(s, key, { ...dayOf(s, key), walk: on }, now);
}

export function setHabit(s: FoodState, key: string, meal: HabitMeal, which: "protein" | "plants", on: boolean, now: number): FoodState {
  const d = dayOf(s, key);
  return withDay(s, key, { ...d, habits: { ...d.habits, [meal]: { ...d.habits[meal], [which]: on } } }, now);
}

/* ---------- reading stored data ---------- */

const KEY = /^\d{4}-\d\d-\d\d$/;
const n = (x: unknown, max: number) => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= max ? x : null);

function parseEntry(x: unknown): Entry | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const kcal = n(o.kcal, MAX.kcal);
  if (typeof o.id !== "string" || !MEALS.includes(o.meal as Meal) || kcal == null) return null;
  return {
    id: o.id,
    meal: o.meal as Meal,
    name: typeof o.name === "string" ? o.name.slice(0, 80) : "",
    kcal,
    p: n(o.p, MAX.g) ?? 0,
    f: n(o.f, MAX.g) ?? 0,
    c: n(o.c, MAX.g) ?? 0,
  };
}

function parseDay(x: unknown): FoodDay {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const h = (o.habits && typeof o.habits === "object" ? o.habits : {}) as Record<string, Record<string, unknown> | undefined>;
  const habits = emptyHabits();
  for (const m of HABIT_MEALS) habits[m] = { protein: h[m]?.protein === true, plants: h[m]?.plants === true };
  const entries = Array.isArray(o.entries) ? o.entries.map(parseEntry).filter((e): e is Entry => !!e) : [];
  return { entries, walk: o.walk === true, habits };
}

export function parseFood(raw: string | null): FoodState {
  if (!raw) return { days: {}, st: 0 };
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object" || !o.days || typeof o.days !== "object") return { days: {}, st: 0 };
    const days: Record<string, FoodDay> = {};
    for (const [k, v] of Object.entries(o.days)) if (KEY.test(k)) days[k] = parseDay(v);
    return { days, st: typeof o.st === "number" ? o.st : 0 };
  } catch {
    return { days: {}, st: 0 };
  }
}
