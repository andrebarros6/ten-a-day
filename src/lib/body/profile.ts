/* The body plan profile kept in localStorage under its own key, and how it combines with the
   Train setup (goal, level, training days) into the input for ./plan. Always kg and cm inside;
   the screens convert from the units chosen in Train. */

import type { Setup, Units } from "../train/engine";
import { freshCalibration, KEEP_CHECKS, type Calibration, type Check, type Outcome, type Weigh } from "./calibrate";
import { DEFAULT_PACE, PACES, RECOMP, rfm, STEP_BANDS, type Answer, type Health, type PlanInput, type StepBand } from "./plan";

export const BODY_KEY = "tenaday.body.v1";

export type BodySex = "male" | "female";
export type FatSource = "scale" | "waist";

export type Profile = {
  sex: BodySex;
  age: number;
  heightCm: number;
  weightKg: number;
  source: FatSource;
  /** Body fat share from a scale or scan, when source is "scale". */
  bodyFat: number | null;
  /** Waist at the navel, when source is "waist". */
  waistCm: number | null;
  steps: StepBand;
  health: Health;
  targetBodyFat: number | null;
  pace: number;
  /** When the plan was started, as a day key. */
  started: string;
};

export type BodyState = {
  profile: Profile | null;
  /** Weigh-ins by day key. Kept when the answers change: they are measurements. */
  weights: Record<string, Weigh>;
  /** The 2-week recalibration; null until there is a profile. */
  cal: Calibration | null;
  st: number;
};
export const EMPTY_BODY: BodyState = { profile: null, weights: {}, cal: null, st: 0 };

/* Accepted ranges. Outside these the screens ask again rather than guess. */
export const LIMITS = {
  age: [16, 90],
  heightCm: [120, 230],
  weightKg: [35, 250],
  bodyFat: [0.03, 0.6],
  waistCm: [50, 200],
} as const;

export const inRange = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && x >= lo && x <= hi;

/** Lowest body fat target offered: about the bottom of the healthy range. */
export const FLOOR: Record<BodySex, number> = { male: 0.08, female: 0.15 };

const ANSWERS: Answer[] = ["yes", "no", "skip"];

/** The body fat share the plan works from: the scale reading, or the waist estimate. */
export function bodyFatOf(p: Pick<Profile, "source" | "bodyFat" | "waistCm" | "heightCm" | "sex">): number | null {
  if (p.source === "scale") return p.bodyFat;
  return p.waistCm ? rfm(p.heightCm, p.waistCm, p.sex) : null;
}

/** A starting target: 10 points below now, rounded, never under the floor. */
export function defaultTarget(bodyFat: number, sex: BodySex): number {
  return Math.max(FLOOR[sex], Math.round(bodyFat * 100 - 10) / 100);
}

/** Whether the target step applies: fat loss and general health use a body fat target. */
export const usesTarget = (goal: Setup["goal"]) => goal === "fatloss" || goal === "health";

export function toPlanInput(p: Profile, s: Pick<Setup, "goal" | "level" | "days">): PlanInput {
  return {
    goal: s.goal,
    level: s.level,
    sex: p.sex,
    age: p.age,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    bodyFat: bodyFatOf(p),
    bodyFatMeasured: p.source === "scale",
    targetBodyFat: usesTarget(s.goal) ? p.targetBodyFat : null,
    pace: p.pace,
    trainingDays: s.days,
    steps: p.steps,
    health: p.health,
  };
}

/* Unit helpers for the screens. */
const LB = 2.20462;
const IN = 2.54;
export const weightIn = (kg: number, u: Units) => (u === "kg" ? kg : kg * LB);
export const weightFrom = (x: number, u: Units) => (u === "kg" ? x : x / LB);
export const lengthIn = (cm: number, u: Units) => (u === "kg" ? cm : cm / IN);
export const lengthFrom = (x: number, u: Units) => (u === "kg" ? x : x * IN);

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : NaN);

/** Read stored state; anything missing or out of range drops the profile so setup runs again. */
export function parseBody(raw: string | null): BodyState {
  if (!raw) return { ...EMPTY_BODY };
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(raw);
  } catch {
    return { ...EMPTY_BODY };
  }
  if (!o || typeof o !== "object") return { ...EMPTY_BODY };
  const st = typeof o.st === "number" ? o.st : 0;
  const weights = parseWeights(o.weights);
  const p = o.profile as Record<string, unknown> | null;
  if (!p || typeof p !== "object") return { profile: null, weights, cal: null, st };

  const h = (p.health ?? {}) as Record<string, unknown>;
  const answer = (x: unknown): Answer | null => (ANSWERS.includes(x as Answer) ? (x as Answer) : null);
  const health = { pregnant: answer(h.pregnant), eatingDisorder: answer(h.eatingDisorder), condition: answer(h.condition) };

  const sex = p.sex === "male" || p.sex === "female" ? p.sex : null;
  const source = p.source === "scale" || p.source === "waist" ? p.source : null;
  const steps = STEP_BANDS.includes(p.steps as StepBand) ? (p.steps as StepBand) : null;
  const age = num(p.age);
  const heightCm = num(p.heightCm);
  const weightKg = num(p.weightKg);
  const bodyFat = p.bodyFat == null ? null : num(p.bodyFat);
  const waistCm = p.waistCm == null ? null : num(p.waistCm);
  const target = p.targetBodyFat == null ? null : num(p.targetBodyFat);
  const pace = PACES.includes(num(p.pace) as (typeof PACES)[number]) || num(p.pace) === RECOMP ? num(p.pace) : DEFAULT_PACE;

  const ok =
    sex &&
    source &&
    steps &&
    health.pregnant &&
    health.eatingDisorder &&
    health.condition &&
    inRange(age, LIMITS.age) &&
    inRange(heightCm, LIMITS.heightCm) &&
    inRange(weightKg, LIMITS.weightKg) &&
    (source === "scale" ? bodyFat != null && inRange(bodyFat, LIMITS.bodyFat) : waistCm != null && inRange(waistCm, LIMITS.waistCm)) &&
    (target == null || inRange(target, LIMITS.bodyFat)) &&
    typeof p.started === "string";
  if (!ok) return { profile: null, weights, cal: null, st };

  return {
    st,
    weights,
    cal: parseCal(o.cal, p.started as string),
    profile: {
      sex,
      age,
      heightCm,
      weightKg,
      source,
      bodyFat: source === "scale" ? bodyFat : null,
      waistCm: source === "waist" ? waistCm : null,
      steps,
      health: health as Health,
      targetBodyFat: target,
      pace,
      started: p.started as string,
    },
  };
}

/* ---------- weigh-ins and calibration ---------- */

const KEY = /^\d{4}-\d\d-\d\d$/;
const isKey = (x: unknown): x is string => typeof x === "string" && KEY.test(x);
const OUTCOMES: Outcome[] = ["onTrack", "above", "below", "few", "held"];
/** Corrections beyond this are not something two-week steps of 150 kcal could reach in a year. */
const MAX_DELTA = 4000;

function parseWeights(x: unknown): Record<string, Weigh> {
  const out: Record<string, Weigh> = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    if (!isKey(k) || !v || typeof v !== "object") continue;
    const w = v as Record<string, unknown>;
    const kg = num(w.kg);
    const waist = w.waistCm == null ? null : num(w.waistCm);
    const bf = w.bf == null ? null : num(w.bf);
    if (!inRange(kg, LIMITS.weightKg)) continue;
    out[k] = {
      kg,
      waistCm: waist != null && inRange(waist, LIMITS.waistCm) ? waist : null,
      bf: bf != null && inRange(bf, LIMITS.bodyFat) ? bf : null,
    };
  }
  return out;
}

function parseCheck(x: unknown): Check | null {
  if (!x || typeof x !== "object") return null;
  const c = x as Record<string, unknown>;
  const opt = (v: unknown) => (v == null ? null : Number.isFinite(num(v)) ? num(v) : undefined);
  const avgA = opt(c.avgA);
  const avgB = opt(c.avgB);
  const actual = opt(c.actual);
  // Added later: missing or bad values read as "not measured".
  const optional = (v: unknown) => opt(v) ?? null;
  const nums = [c.n, c.planned, c.kcal, c.change].map(num);
  if (!isKey(c.date) || !OUTCOMES.includes(c.outcome as Outcome) || avgA === undefined || avgB === undefined || actual === undefined) return null;
  if (nums.some((v) => !Number.isFinite(v))) return null;
  return {
    date: c.date,
    avgA,
    avgB,
    n: nums[0],
    planned: nums[1],
    actual,
    outcome: c.outcome as Outcome,
    kcal: nums[2],
    change: nums[3],
    floored: c.floored === true,
    by: c.by === "fat" ? "fat" : "weight",
    bfA: optional(c.bfA),
    bfB: optional(c.bfB),
    waistA: optional(c.waistA),
    waistB: optional(c.waistB),
    fatA: optional(c.fatA),
    fatB: optional(c.fatB),
    breakOffer: c.breakOffer === true,
    seen: c.seen === true,
  };
}

function parseCal(x: unknown, started: string): Calibration {
  const fresh = freshCalibration(started);
  if (!x || typeof x !== "object") return fresh;
  const c = x as Record<string, unknown>;
  const delta = num(c.delta);
  if (!isKey(c.start) || !isKey(c.since) || !Number.isFinite(delta) || Math.abs(delta) > MAX_DELTA) return fresh;
  const checks = Array.isArray(c.checks) ? c.checks.map(parseCheck).filter((k): k is Check => k != null).slice(-KEEP_CHECKS) : [];
  return { start: c.start, since: c.since, delta, checks, breakUntil: isKey(c.breakUntil) ? c.breakUntil : null };
}
