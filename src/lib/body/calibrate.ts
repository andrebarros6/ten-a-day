/* The 2-week recalibration (spec, "Recalibration every 2 weeks"): compare the 7-day average
   weight change with the planned pace; off by more than 25% moves calories by the gap, at most
   150 kcal a step. After 8 weeks in a deficit, offer a 1 or 2 week diet break at maintenance.

   Calories are kept as a correction (`delta`) on top of the formula, so a change of goal or
   training days in Train keeps what the weigh-ins taught about this person's maintenance.

   Weight alone misreads muscle gain as stalled fat loss, so on a fat goal body composition
   counts too (decided 16 December 2026). With 3 or more weigh-ins a week that include body fat
   or waist, fat mass decides a deficit's change. With fewer, home body fat readings are too
   noisy to steer calories, so body fat or waist can only stop a cut, never cause one. */

import type { Sex } from "../train/engine";
import { FAT_SHARE, KCAL_PER_KG, rfm, roundKcal, type Targets } from "./plan";

export const CHECK_DAYS = 14;
export const MAX_STEP = 150;
/** Off by more than this share of the planned pace counts. */
export const TOLERANCE = 0.25;
/** ...but never less than this, in kg a week, so scale noise on a small or zero pace is ignored. */
export const MIN_GAP_KG = 0.1;
export const BREAK_AFTER_DAYS = 56;
export const KEEP_WEIGHTS_DAYS = 400;
export const KEEP_CHECKS = 26;
/** Readings a week for the averages to steer calories by fat mass. */
export const RICH = 3;
/** Drops that count as real between weekly averages: a home scale's body fat swings 2 to 4 points with water. */
export const BF_NOISE = 0.015;
export const WAIST_NOISE_CM = 1;

export type Weigh = { kg: number; waistCm: number | null; bf: number | null };

/** "held": weight said cut, but body fat or waist fell, so calories stay. */
export type Outcome = "onTrack" | "above" | "below" | "few" | "held";

export type Check = {
  date: string;
  /** 7-day averages of the first and second week of the window, in kg. */
  avgA: number | null;
  avgB: number | null;
  /** Weigh-ins found in the window. */
  n: number;
  /** Planned and actual change, kg a week (negative is loss). */
  planned: number;
  actual: number | null;
  /** "above": weight is running above plan, so calories go down; "below": the reverse. */
  outcome: Outcome;
  /** Calories after the check and the change made, kcal a day. */
  kcal: number;
  change: number;
  /** The change was held back by the resting-energy floor. */
  floored: boolean;
  /** What decided: the weight trend, or fat mass (weight x body fat). */
  by: "weight" | "fat";
  /** Weekly averages of body fat (share) and waist (cm), when logged in both weeks. */
  bfA: number | null;
  bfB: number | null;
  waistA: number | null;
  waistB: number | null;
  /** Fat mass of each week in kg, when fat mass decided. */
  fatA: number | null;
  fatB: number | null;
  breakOffer: boolean;
  seen: boolean;
};

export type Calibration = {
  /** When this calibration began: the plan start or the last change of answers. */
  start: string;
  /** The day the current 2-week window opened. */
  since: string;
  /** Correction to the formula's calories, kcal a day. */
  delta: number;
  checks: Check[];
  /** A diet break runs until (not including) this day. */
  breakUntil: string | null;
};

export const freshCalibration = (today: string): Calibration => ({ start: today, since: today, delta: 0, checks: [], breakUntil: null });

/* ---------- day keys ---------- */

const ms = (key: string) => Date.parse(key + "T12:00:00Z");

export function addDays(key: string, n: number): string {
  const d = new Date(ms(key) + n * 86400000);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((ms(to) - ms(from)) / 86400000);
}

/* ---------- state ---------- */

export const onBreak = (c: Calibration, today: string) => c.breakUntil != null && today < c.breakUntil;

export const nextCheck = (c: Calibration) => addDays(c.since, CHECK_DAYS);

export const isDue = (c: Calibration, today: string) => !onBreak(c, today) && daysBetween(c.since, today) >= CHECK_DAYS;

/** Days in a deficit since the plan started or the last diet break ended. */
export function deficitDays(c: Calibration, today: string): number {
  const from = c.breakUntil != null && c.breakUntil <= today ? c.breakUntil : c.start;
  return daysBetween(from, today);
}

/** Average of the weigh-ins from `from` for `days` days, or null when there are none. */
export function average(weights: Record<string, Weigh>, from: string, days: number, pick: (w: Weigh) => number | null = (w) => w.kg): { avg: number | null; n: number } {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < days; i++) {
    const w = weights[addDays(from, i)];
    const v = w ? pick(w) : null;
    if (v != null) {
      sum += v;
      n++;
    }
  }
  return { avg: n ? sum / n : null, n };
}

type Week = { kg: { avg: number | null; n: number }; bf: { avg: number | null; n: number }; waist: { avg: number | null; n: number } };

function week(weights: Record<string, Weigh>, from: string): Week {
  return { kg: average(weights, from, 7), bf: average(weights, from, 7, (w) => w.bf), waist: average(weights, from, 7, (w) => w.waistCm) };
}

/** Who is being checked: height and sex turn a waist into body fat; a fat goal lets composition count. */
export type Person = { heightCm: number; sex: Sex; fatGoal: boolean };

/* ---------- targets ---------- */

/** Planned change in kg a week from the formula's adjustment (negative is loss). */
export const plannedKgWeek = (base: Targets) => (base.adjust * 7) / KCAL_PER_KG;

/**
 * The day's targets after calibration: the formula plus the learned correction, or the
 * learned maintenance during a diet break. Never below resting energy. Protein stays as set.
 */
export function calibrated(base: Targets, c: Calibration | null, today: string): Targets & { onBreak: boolean } {
  const brk = c != null && onBreak(c, today);
  const delta = c?.delta ?? 0;
  const kcal = Math.max(base.resting, (brk ? base.maintenance : base.kcal) + delta);
  const fat = (kcal * FAT_SHARE) / 9;
  const carbs = Math.max(0, (kcal - base.protein * 4 - fat * 9) / 4);
  return { ...base, kcal, fat, carbs, onBreak: brk };
}

/* ---------- the check ---------- */

/**
 * Run the 2-week check on `today`: week A is the 14th to 8th day before, week B the 7 days
 * before today. Returns the check and the new correction.
 */
export function runCheck(base: Targets, c: Calibration, weights: Record<string, Weigh>, today: string, who: Person): { check: Check; delta: number } {
  const from = addDays(today, -CHECK_DAYS);
  const A = week(weights, from);
  const B = week(weights, addDays(from, 7));
  const planned = plannedKgWeek(base);
  const kcalNow = calibrated(base, c, today).kcal;
  const breakOffer = planned < 0 && deficitDays(c, today) >= BREAK_AFTER_DAYS;
  const both = (x: keyof Omit<Week, "kg">) => A[x].avg != null && B[x].avg != null;
  const comp = {
    bfA: both("bf") ? A.bf.avg : null,
    bfB: both("bf") ? B.bf.avg : null,
    waistA: both("waist") ? A.waist.avg : null,
    waistB: both("waist") ? B.waist.avg : null,
  };
  const done = (o: Partial<Check> & { outcome: Outcome }, delta = c.delta): { check: Check; delta: number } => ({
    check: {
      date: today,
      avgA: A.kg.avg,
      avgB: B.kg.avg,
      n: A.kg.n + B.kg.n,
      planned,
      actual: null,
      kcal: kcalNow,
      change: 0,
      floored: false,
      by: "weight",
      ...comp,
      fatA: null,
      fatB: null,
      breakOffer,
      seen: false,
      ...o,
    },
    delta,
  });
  const step = (gap: number, extra: Partial<Check> & { actual: number }) => {
    if (Math.abs(gap) <= Math.max(TOLERANCE * Math.abs(planned), MIN_GAP_KG)) return done({ outcome: "onTrack", ...extra });
    // Running above plan (gap > 0) means eating less: the gap in kg a week, as kcal a day.
    const wanted = Math.max(-MAX_STEP, Math.min(MAX_STEP, roundKcal((-gap * KCAL_PER_KG) / 7)));
    const kcal = Math.max(base.resting, kcalNow + wanted);
    const change = kcal - kcalNow;
    return done({ outcome: gap > 0 ? "above" : "below", kcal, change, floored: change !== wanted, ...extra }, c.delta + change);
  };

  const kgA = A.kg.avg;
  const kgB = B.kg.avg;
  if (kgA == null || kgB == null) return done({ outcome: "few" });
  const actual = kgB - kgA;

  // In a deficit with plenty of readings, fat mass decides: the plan is fat lost, with muscle kept.
  if (who.fatGoal && planned < 0) {
    const bfOf = (w: Week) =>
      w.bf.n >= RICH ? w.bf.avg : w.waist.n >= RICH && w.waist.avg != null ? rfm(who.heightCm, w.waist.avg, who.sex) : null;
    const bA = bfOf(A);
    const bB = bfOf(B);
    if (A.kg.n >= RICH && B.kg.n >= RICH && bA != null && bB != null) {
      const fatA = kgA * bA;
      const fatB = kgB * bB;
      return step(fatB - fatA - planned, { actual, by: "fat", fatA, fatB });
    }
  }

  const r = step(actual - planned, { actual });
  // Too few readings to steer by fat, but enough to stop a cut: body fat or waist fell beyond noise.
  const leaner =
    (comp.bfA != null && comp.bfB != null && comp.bfA - comp.bfB >= BF_NOISE) ||
    (comp.waistA != null && comp.waistB != null && comp.waistA - comp.waistB >= WAIST_NOISE_CM);
  if (who.fatGoal && r.check.outcome === "above" && leaner) return done({ outcome: "held", actual });
  return r;
}

/** Apply a due check: the new correction, the check kept, the next window opened. */
export function applyCheck(c: Calibration, check: Check, delta: number): Calibration {
  return { ...c, delta, since: check.date, checks: [...c.checks, check].slice(-KEEP_CHECKS) };
}

/** Start a diet break of 1 or 2 weeks; the next check comes 2 weeks after it ends. */
export function startBreak(c: Calibration, today: string, weeks: 1 | 2): Calibration {
  const until = addDays(today, weeks * 7);
  return { ...c, breakUntil: until, since: until, checks: c.checks.map((k) => ({ ...k, seen: true })) };
}

export function markSeen(c: Calibration): Calibration {
  return { ...c, checks: c.checks.map((k) => ({ ...k, seen: true })) };
}

/** Log (or replace) a weigh-in, dropping ones older than KEEP_WEIGHTS_DAYS. */
export function addWeigh(weights: Record<string, Weigh>, today: string, w: Weigh): Record<string, Weigh> {
  const out: Record<string, Weigh> = {};
  const oldest = addDays(today, -KEEP_WEIGHTS_DAYS);
  for (const [k, v] of Object.entries(weights)) if (k >= oldest) out[k] = v;
  out[today] = w;
  return out;
}
