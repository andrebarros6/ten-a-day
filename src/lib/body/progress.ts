/* The numbers behind the Progress screen (spec M6): the body fat path to target, 7-day
   averages of weight, waist and body fat, and a strength trend per main lift. Pure functions
   over what Eat and Train already store; nothing new is kept. */

import { EX } from "../train/exercises";
import type { SessionLog } from "../train/log";
import { addDays, daysBetween, type Check, type Weigh } from "./calibrate";
import { rfm, weeksTo } from "./plan";
import type { BodySex, FatSource } from "./profile";

export type Point = { date: string; y: number };

/**
 * One point per day with a reading: the average of that day's reading and the readings in the
 * 6 days before it. Weight swings with water, so the line is the average, not the day.
 */
export function rolling(weights: Record<string, Weigh>, pick: (w: Weigh) => number | null, days = 7): Point[] {
  const out: Point[] = [];
  for (const date of Object.keys(weights).sort()) {
    if (pick(weights[date]) == null) continue;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < days; i++) {
      const w = weights[addDays(date, -i)];
      const v = w ? pick(w) : null;
      if (v != null) {
        sum += v;
        n++;
      }
    }
    out.push({ date, y: sum / n });
  }
  return out;
}

/** The day's readings themselves, for the faint dots under the average. */
export function readings(weights: Record<string, Weigh>, pick: (w: Weigh) => number | null): Point[] {
  const out: Point[] = [];
  for (const date of Object.keys(weights).sort()) {
    const v = pick(weights[date]);
    if (v != null) out.push({ date, y: v });
  }
  return out;
}

/**
 * Body fat from one weigh-in, the same way the plan started: scale users from their scale
 * reading, waist users from their waist (RFM). Mixing the two would make a jump, not a trend.
 */
export function fatPick(source: FatSource, heightCm: number, sex: BodySex): (w: Weigh) => number | null {
  return source === "scale" ? (w) => w.bf : (w) => (w.waistCm != null ? rfm(heightCm, w.waistCm, sex) : null);
}

export type Path = {
  /** Weeks to the target at the chosen pace. */
  weeks: number;
  finish: string;
  /** Planned weight and body fat, weekly from the start to the finish. */
  weight: Point[];
  fat: Point[];
};

/**
 * The planned path to the target body fat: a fixed share of body weight lost each week, all of
 * it fat (lean mass kept, as the target weight assumes). Null when there is no finish: no
 * target, already there, or "Keep my weight".
 */
export function fatPath(start: string, weightKg: number, bodyFat: number, targetBodyFat: number, rate: number): Path | null {
  if (rate <= 0 || targetBodyFat >= bodyFat) return null;
  const lean = weightKg * (1 - bodyFat);
  const goal = lean / (1 - targetBodyFat);
  const weeks = weeksTo(weightKg, goal, rate);
  if (!(weeks > 0)) return null;
  const weight: Point[] = [];
  const fat: Point[] = [];
  const at = (w: number) => {
    const kg = Math.max(goal, weightKg * Math.pow(1 - rate, w));
    const date = addDays(start, Math.round(w * 7));
    weight.push({ date, y: kg });
    fat.push({ date, y: (kg - lean) / kg });
  };
  for (let w = 0; w < weeks; w++) at(w);
  at(weeks);
  return { weeks, finish: addDays(start, Math.round(weeks * 7)), weight, fat };
}

/** The planned value on a day, read off a path; null outside it. */
export function plannedOn(path: Point[], date: string): number | null {
  if (!path.length || date < path[0].date) return null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (date <= b.date) {
      const span = daysBetween(a.date, b.date);
      return span ? a.y + ((b.y - a.y) * daysBetween(a.date, date)) / span : b.y;
    }
  }
  return path.at(-1)!.y;
}

/** Change a week over the last `days` days of a line, from its first point in that window. */
export function ratePerWeek(line: Point[], today: string, days = 14): number | null {
  const from = addDays(today, -days);
  const inWindow = line.filter((p) => p.date >= from && p.date <= today);
  if (inWindow.length < 2) return null;
  const a = inWindow[0];
  const b = inWindow.at(-1)!;
  const d = daysBetween(a.date, b.date);
  return d >= 7 ? ((b.y - a.y) * 7) / d : null;
}

/* ---------- strength ---------- */

/** Reps past this make a 1-rep max estimate unreliable, so they count as this many. */
const MAX_REPS = 12;

/** Estimated 1-rep max from one set (Epley). */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + Math.min(reps, MAX_REPS) / 30));

export type Lift = {
  name: string;
  /** "load": estimated 1-rep max in kg; "reps": best reps in a set, for bodyweight moves. */
  measure: "load" | "reps";
  /** One point per session: that session's best. */
  points: Point[];
};

/** How many lifts the screen lists. */
export const LIFTS_SHOWN = 4;

/**
 * The strength trend per main lift: squat, bench, deadlift and overhead press when logged.
 * Without any of them (home and bodyweight plans), the multi-joint moves logged most often.
 */
export function liftTrends(sessions: SessionLog[]): Lift[] {
  const byEx = new Map<string, SessionLog[]>();
  for (const s of sessions) {
    for (const ex of new Set(s.sets.map((x) => x.ex))) {
      if (!EX[ex]) continue;
      byEx.set(ex, [...(byEx.get(ex) ?? []), s]);
    }
  }
  const names = [...byEx.keys()];
  const main = names.filter((n) => EX[n].kind === "main");
  const picked = (main.length ? main : names.filter((n) => EX[n].kind !== "iso"))
    .sort((a, b) => byEx.get(b)!.length - byEx.get(a)!.length || a.localeCompare(b))
    .slice(0, LIFTS_SHOWN);

  return picked.map((name) => {
    const logs = byEx.get(name)!;
    const loaded = logs.some((s) => s.sets.some((x) => x.ex === name && x.kg > 0));
    const points: Point[] = [];
    for (const s of logs) {
      const sets = s.sets.filter((x) => x.ex === name && (!loaded || x.kg > 0));
      if (!sets.length) continue;
      const y = loaded ? Math.max(...sets.map((x) => e1rm(x.kg, x.reps))) : Math.max(...sets.map((x) => x.reps));
      // Two sessions on one day: keep the better.
      const last = points.at(-1);
      if (last && last.date === s.date) last.y = Math.max(last.y, y);
      else points.push({ date: s.date, y });
    }
    return { name, measure: loaded ? "load" : "reps", points };
  });
}

/* ---------- checks ---------- */

export type CheckResult = "onTrack" | "down" | "up" | "held" | "few" | "floored";

/** What a 2-week check did, in one word, for the list. */
export function checkResult(c: Check): CheckResult {
  if (c.outcome === "few") return "few";
  if (c.change < 0) return "down";
  if (c.change > 0) return "up";
  if (c.outcome === "held") return "held";
  if (c.floored) return "floored";
  return "onTrack";
}
