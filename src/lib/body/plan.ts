/* The body plan's numbers: resting energy, maintenance, the body fat target and the daily
   calorie and macro targets. Pure functions, all in kg, cm and kcal. The rules and their
   sources are in docs/fitness/research.md ("Nutrition targets" and "Nutrition gaps") and
   the defaults in docs/fitness/spec.md ("Engine rules"). */

import type { Goal, Level, Sex } from "../train/engine";

/** About 7,700 kcal per kg of mixed tissue lost (Hall et al. 2011). */
export const KCAL_PER_KG = 7700;
/** The fastest planned loss and gain, as a share of body weight a week. */
export const MAX_LOSS = 0.01;
export const MAX_GAIN = 0.005;
export const PACES = [0.005, 0.0075, 0.01] as const;
export const DEFAULT_PACE = 0.0075;
/** "Keep my weight": fat loss at maintenance, losing fat while building muscle (recomposition). */
export const RECOMP = 0;

export type StepBand = "under5k" | "5to7k" | "7to10k" | "over10k";
export const STEP_BANDS: StepBand[] = ["under5k", "5to7k", "7to10k", "over10k"];

/** Resting energy from weight, height and age (Mifflin-St Jeor). "na" uses the midpoint of the two constants (a guess). */
export function mifflin(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  const k = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + k;
}

/** Resting energy from lean mass (Katch-McArdle), for when body fat is known. */
export function katch(weightKg: number, bodyFat: number): number {
  return 370 + 21.6 * weightKg * (1 - bodyFat);
}

/**
 * Body fat share from height and waist (relative fat mass, Woolcott and Bergman 2018).
 * A rough estimate, about 5 points either way. "na" uses the midpoint (a guess).
 */
export function rfm(heightCm: number, waistCm: number, sex: Sex): number {
  const s = sex === "female" ? 1 : sex === "male" ? 0 : 0.5;
  return (64 - 20 * (heightCm / waistCm) + 12 * s) / 100;
}

/* Activity levels on the FAO/WHO/UNU scale. The cut-offs are a guess (research.md, "Nutrition
   gaps"). Days and steps each give a level and the lower one wins. The table's day ranges share
   their ends (0 to 2, 2 to 3, 3 to 5, 5 or more); a shared end belongs to the higher row, the way
   "5 or more" reads, so 2 days is Light, 3 or 4 Active and 5 Very active. */
const PAL = [1.4, 1.55, 1.7, 1.85];

function dayLevel(days: number): number {
  return days < 2 ? 0 : days < 3 ? 1 : days < 5 ? 2 : 3;
}

export function activityFactor(trainingDays: number, steps: StepBand): number {
  return PAL[Math.min(dayLevel(trainingDays), STEP_BANDS.indexOf(steps))];
}

/** Weight at the target body fat, assuming lean mass is kept. */
export function targetWeight(weightKg: number, bodyFat: number, targetBodyFat: number): number {
  return (weightKg * (1 - bodyFat)) / (1 - targetBodyFat);
}

/** Weeks to go from one weight to another losing a fixed share of body weight each week. */
export function weeksTo(fromKg: number, toKg: number, rate: number): number {
  if (toKg >= fromKg || rate <= 0) return 0;
  return Math.log(toKg / fromKg) / Math.log(1 - rate);
}

/** Daily deficit (or surplus) for a weekly change of `rate` of body weight. */
export function dailyKcalFor(weightKg: number, rate: number): number {
  return (weightKg * rate * KCAL_PER_KG) / 7;
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d.getTime());
  out.setDate(out.getDate() + Math.round(days));
  return out;
}

export type PaceOption = { rate: number; weeks: number; deficit: number; finish: Date };

/** The three paces offered on the target screen, from `start`. */
export function paceOptions(weightKg: number, bodyFat: number, targetBodyFat: number, start: Date): PaceOption[] {
  const goal = targetWeight(weightKg, bodyFat, targetBodyFat);
  return PACES.map((rate) => {
    const weeks = weeksTo(weightKg, goal, rate);
    return { rate, weeks, deficit: dailyKcalFor(weightKg, rate), finish: addDays(start, weeks * 7) };
  });
}

/* Defaults per goal (spec, "Engine rules"): the middle of each research range. */
const PROTEIN: Record<Goal, number> = { fatloss: 2.2, hypertrophy: 1.8, strength: 1.8, endurance: 1.6, health: 1.4 };
const SURPLUS: Record<Level, number> = { beginner: 0.1, intermediate: 0.075, advanced: 0.05 };
export const FAT_SHARE = 0.25;

/** The three answers that can turn the deficit off. "skip" is "prefer not to say" and counts as yes. */
export type Answer = "yes" | "no" | "skip";
export type Health = { pregnant: Answer; eatingDisorder: Answer; condition: Answer };

export type HealthOutcome = {
  /** Any yes or "prefer not to say", or under 18: no deficit, maintenance only. */
  maintenanceOnly: boolean;
  /** An eating disorder answer other than no: show habits, never calorie or macro numbers. */
  hideNumbers: boolean;
};

export function healthOutcome(h: Health, age: number): HealthOutcome {
  const flagged = age < 18 || h.pregnant !== "no" || h.eatingDisorder !== "no" || h.condition !== "no";
  return { maintenanceOnly: flagged, hideNumbers: h.eatingDisorder !== "no" };
}

export type PlanInput = {
  goal: Goal;
  level: Level;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** Body fat share (0.26 for 26%), or null when not known. */
  bodyFat: number | null;
  /** True when bodyFat came from a scale or scan, false for the waist estimate. */
  bodyFatMeasured: boolean;
  /** Target body fat share; used for fat loss, and for general health above target. */
  targetBodyFat: number | null;
  /** Weekly loss as a share of body weight, for fat loss. */
  pace: number;
  trainingDays: number;
  steps: StepBand;
  health: Health;
};

export type Targets = {
  resting: number;
  factor: number;
  maintenance: number;
  /** Negative for a deficit, positive for a surplus. */
  adjust: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  /** Weekly change the calories aim for, as a share of body weight (negative = loss). */
  weeklyRate: number;
  outcome: HealthOutcome;
  /** Which guardrails changed the numbers. */
  capped: ("loss" | "gain" | "resting")[];
};

/** Daily targets for one goal. Protein first, then fat at a quarter of calories, carbs fill the rest. */
export function targets(i: PlanInput): Targets {
  const resting =
    i.bodyFat != null && i.bodyFatMeasured ? katch(i.weightKg, i.bodyFat) : mifflin(i.weightKg, i.heightCm, i.age, i.sex);
  const factor = activityFactor(i.trainingDays, i.steps);
  const maintenance = resting * factor;
  const outcome = healthOutcome(i.health, i.age);
  const capped: Targets["capped"] = [];

  let adjust = 0;
  if (!outcome.maintenanceOnly) {
    if (i.goal === "fatloss") {
      let rate = i.pace;
      if (rate > MAX_LOSS) {
        rate = MAX_LOSS;
        capped.push("loss");
      }
      adjust = rate > 0 ? -dailyKcalFor(i.weightKg, rate) : 0; // RECOMP: maintenance
    } else if (i.goal === "hypertrophy" || i.goal === "strength") {
      adjust = maintenance * (i.goal === "strength" ? 0.05 : SURPLUS[i.level]);
      const most = dailyKcalFor(i.weightKg, MAX_GAIN);
      if (adjust > most) {
        adjust = most;
        capped.push("gain");
      }
    } else if (i.goal === "health" && i.bodyFat != null && i.targetBodyFat != null && i.bodyFat > i.targetBodyFat) {
      adjust = -0.1 * maintenance;
    }
  }

  let kcal = maintenance + adjust;
  if (kcal < resting) {
    kcal = resting;
    adjust = kcal - maintenance;
    capped.push("resting");
  }

  const protein = PROTEIN[i.goal] * i.weightKg;
  const fat = (kcal * FAT_SHARE) / 9;
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
  const weeklyRate = (adjust * 7) / KCAL_PER_KG / i.weightKg;

  return { resting, factor, maintenance, adjust, kcal, protein, fat, carbs, weeklyRate, outcome, capped };
}

/** Protein reached: grams eaten against the target. */
export function proteinMet(eaten: number, target: number): boolean {
  return target > 0 && eaten >= target;
}

/**
 * Protocol 9 ("Food and walking") is done for the day when protein is reached and one walk
 * after a meal is logged. In the habits version (no numbers) protein is a checkbox.
 */
export function foodDone(protein: boolean, walked: boolean): boolean {
  return protein && walked;
}

/** Round for display: calories to the nearest 10, grams to the nearest gram. */
export const roundKcal = (x: number) => Math.round(x / 10) * 10;
export const roundG = (x: number) => Math.round(x);
