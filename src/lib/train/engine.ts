/* The training engine: same answers in, same week out. Ported from Chalk Up's plan generator
   and adapted to the fitness spec (five goals, reps in reserve, home kit, cardio). */

import { ALL_KIT, candidates, EX, type Kit, type Muscle, type Slot } from "./exercises";

export type Goal = "fatloss" | "hypertrophy" | "strength" | "endurance" | "health";
export type Level = "beginner" | "intermediate" | "advanced";
export type Equipment = "gym" | "home" | "bodyweight";
export type Sex = "male" | "female" | "na";
export type Units = "kg" | "lb";
export type Focus = Muscle | "none";
export type BestSet = { weight: number; reps: number };
export type LiftKey = "squat" | "bench" | "deadlift" | "ohp";

export type Setup = {
  goal: Goal;
  level: Level;
  days: number;
  minutes: number;
  equipment: Equipment;
  /** What a home setup has. Ignored for gym (everything) and bodyweight (nothing). */
  kit: Kit[];
  age: number;
  sex: Sex;
  units: Units;
  avoid: { knees: boolean; back: boolean; shoulders: boolean };
  focus: Focus;
  lifts: Partial<Record<LiftKey, BestSet>>;
};

export const GOALS: Goal[] = ["fatloss", "hypertrophy", "strength", "endurance", "health"];
export const LEVELS: Level[] = ["beginner", "intermediate", "advanced"];
export const MINUTES = [30, 45, 60, 90];
export const HOME_KIT: Kit[] = ["dumbbells", "bench", "pullupbar", "bands", "barbell"];
const FOCI: Focus[] = ["none", "chest", "back", "shoulders", "arms", "legs", "glutes", "core"];
const KG = 2.20462;

export type Item = {
  name: string;
  slot: Slot;
  kind: "main" | "compound" | "iso" | "bw";
  muscle: Muscle;
  sets: number;
  /** Bottom and top of the rep range. */
  reps: number;
  max: number;
  /** Reps to leave in reserve on each set, low to high. */
  rir: [number, number];
  rest: number;
  /** Starting load in the user's units; 0 for bodyweight and bands. */
  weight: number;
  /** Smallest load step in the user's units. */
  inc: number;
  /** True when the load is per dumbbell. */
  perHand: boolean;
  light: boolean;
  warm: boolean;
  superset: string | null;
  focus: boolean;
  atBar: boolean;
  tooLight: boolean;
  pos: number;
  pr: number;
};

export type Day = { name: string; items: Item[]; minutes: number };
export type Cardio = { kind: "easy" | "intervals"; minutes: number };
export type WeekDay = { weekday: number; lift: number | null; cardio: Cardio | null };
export type Note = { key: string; values?: Record<string, string | number> };

export type Plan = {
  setup: Setup;
  kit: Kit[];
  split: "full" | "upperLower" | "hybrid" | "ppl";
  days: Day[];
  /** Monday first. */
  week: WeekDay[];
  steps: [number, number];
  weeks: number;
  notes: Note[];
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const roundTo = (x: number, step: number) => Math.round(x / step) * step;

export function normalize(input: Partial<Setup> & Record<string, unknown>): Setup {
  const a = (input.avoid ?? {}) as Partial<Setup["avoid"]>;
  const equipment: Equipment = (["gym", "home", "bodyweight"] as const).includes(input.equipment as Equipment)
    ? (input.equipment as Equipment)
    : "gym";
  const lifts: Setup["lifts"] = {};
  const rawLifts = (input.lifts ?? {}) as Record<string, Partial<BestSet>>;
  for (const k of ["squat", "bench", "deadlift", "ohp"] as LiftKey[]) {
    const l = rawLifts[k];
    const w = Number(l?.weight),
      r = Math.round(Number(l?.reps));
    if (w > 0 && r >= 1 && r <= 20) lifts[k] = { weight: w, reps: r };
  }
  return {
    goal: GOALS.includes(input.goal as Goal) ? (input.goal as Goal) : "hypertrophy",
    level: LEVELS.includes(input.level as Level) ? (input.level as Level) : "beginner",
    days: clamp(Math.round(Number(input.days)) || 3, 2, 6),
    minutes: MINUTES.includes(Number(input.minutes)) ? Number(input.minutes) : 60,
    equipment,
    kit: Array.isArray(input.kit) ? HOME_KIT.filter((k) => (input.kit as string[]).includes(k)) : [],
    age: clamp(Math.round(Number(input.age)) || 30, 16, 90),
    sex: (["male", "female"] as const).includes(input.sex as "male") ? (input.sex as Sex) : "na",
    units: input.units === "lb" ? "lb" : "kg",
    avoid: { knees: !!a.knees, back: !!a.back, shoulders: !!a.shoulders },
    focus: FOCI.includes(input.focus as Focus) ? (input.focus as Focus) : "none",
    lifts,
  };
}

export function kitOf(s: Setup): Kit[] {
  if (s.equipment === "gym") return ALL_KIT;
  if (s.equipment === "bodyweight") return [];
  return s.kit;
}

// Working weight for about 5 reps with 3 in reserve, in kg. Deliberately light.
const ANCHORS = {
  male: {
    beginner: { S: 40, B: 30, D: 50, O: 20 },
    intermediate: { S: 70, B: 55, D: 90, O: 35 },
    advanced: { S: 100, B: 75, D: 130, O: 47.5 },
  },
  female: {
    beginner: { S: 25, B: 20, D: 35, O: 12.5 },
    intermediate: { S: 45, B: 30, D: 60, O: 22.5 },
    advanced: { S: 65, B: 42.5, D: 85, O: 30 },
  },
};
type Anchors = { S: number; B: number; D: number; O: number; usedKnown: boolean };

export function anchorsFor(o: Setup): Anchors {
  const base = ANCHORS[o.sex === "male" ? "male" : "female"][o.level];
  const ageF = o.age >= 65 ? 0.7 : o.age >= 50 ? 0.85 : 1;
  const keys = { S: "squat", B: "bench", D: "deadlift", O: "ohp" } as const;
  const known: Partial<Record<keyof typeof keys, number>> = {};
  const ratios: number[] = [];
  for (const k of Object.keys(keys) as (keyof typeof keys)[]) {
    const l = o.lifts[keys[k]];
    if (!l) continue;
    const kg = o.units === "lb" ? l.weight / KG : l.weight;
    // Epley estimate of the best set, brought back to the anchor's effort level.
    known[k] = (kg * (1 + l.reps / 30)) / (1 + 9 / 30);
    ratios.push(known[k]! / base[k]);
  }
  const f = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : ageF;
  return {
    S: known.S ?? base.S * f,
    B: known.B ?? base.B * f,
    D: known.D ?? base.D * f,
    O: known.O ?? base.O * f,
    usedKnown: ratios.length > 0,
  };
}

function limits(o: Setup, eq: string) {
  const kg = o.units === "kg";
  if (eq === "bb") return { step: kg ? 2.5 : 5, min: kg ? 20 : 45, big: 0 };
  if (eq === "ez") return { step: kg ? 2.5 : 5, min: kg ? 10 : 20, big: 0 };
  if (eq === "db" || eq === "d1") return { step: kg ? 1 : 5, min: kg ? 2 : 5, big: kg ? 2 : 5 };
  return { step: kg ? 2.5 : 5, min: kg ? 5 : 10, big: 0 };
}

/** Rep ranges and reps in reserve per goal (spec, "Engine rules"). */
const RANGES: Record<Goal, { main: [number, number]; compound: [number, number]; iso: [number, number]; rir: [number, number] }> = {
  fatloss: { main: [6, 10], compound: [8, 12], iso: [10, 15], rir: [1, 3] },
  hypertrophy: { main: [6, 10], compound: [8, 12], iso: [10, 15], rir: [1, 2] },
  strength: { main: [3, 6], compound: [8, 12], iso: [8, 12], rir: [1, 3] },
  endurance: { main: [6, 10], compound: [8, 12], iso: [10, 15], rir: [2, 3] },
  health: { main: [8, 12], compound: [10, 15], iso: [12, 15], rir: [2, 3] },
};

/** Sets, reps, rest and starting load for one exercise. */
export function scheme(o: Setup, name: string, slot: Slot, an: Anchors): Item {
  const e = EX[name];
  const beg = o.level === "beginner",
    adv = o.level === "advanced",
    older = o.age >= 50,
    short = o.minutes === 30;
  const R = RANGES[o.goal];
  const s: Item = {
    name,
    slot,
    kind: e.kind,
    muscle: e.muscle,
    sets: 3,
    reps: 8,
    max: 12,
    rir: R.rir,
    rest: 90,
    weight: 0,
    inc: 0,
    perHand: e.eq === "db",
    light: false,
    warm: true,
    superset: null,
    focus: false,
    atBar: false,
    tooLight: false,
    pos: 0,
    pr: 0,
  };

  if (e.kind === "bw") {
    let lo: number, hi: number;
    if (e.pullup) [lo, hi] = beg ? [3, 8] : adv ? [8, 15] : [5, 10];
    else if (e.crunch) [lo, hi] = [10, 20];
    else if (e.small) [lo, hi] = [12, 25];
    else if (e.unilateral) [lo, hi] = [8, 15];
    else if (e.muscle === "legs" || e.muscle === "glutes") [lo, hi] = [12, 25];
    else if (name === "Incline Push Up") [lo, hi] = [8, 15];
    else [lo, hi] = beg ? [5, 12] : adv ? [12, 20] : [8, 15];
    s.sets = e.crunch && beg ? 2 : 3;
    s.reps = lo;
    s.max = hi;
    s.rest = e.crunch || e.small ? 60 : short ? 75 : 90;
    s.warm = false;
    s.light = e.crunch || e.small;
    return s;
  }

  let raw = an[e.anchor!] * e.ratio;
  const lim = limits(o, e.eq);
  const kg = o.units === "kg";
  const db = e.eq === "db" || e.eq === "d1";

  if (e.kind === "main") {
    const strength = o.goal === "strength";
    s.sets = strength ? (adv ? 5 : beg ? 3 : 4) : adv ? 4 : 3;
    [s.reps, s.max] = strength && (beg || older) ? [5, 8] : R.main;
    if (e.deadlift) s.sets = Math.max(2, s.sets - 1);
    raw = (raw * (1 + 9 / 30)) / (1 + (s.reps + 4) / 30);
    s.rest = (strength || s.reps <= 5 ? 180 : 150) + (older ? 30 : 0);
    if (short) s.rest = Math.min(s.rest, 150);
    s.inc = kg ? 2.5 : 5;
  } else if (e.kind === "compound") {
    s.sets = adv && o.goal === "hypertrophy" ? 4 : 3;
    [s.reps, s.max] = R.compound;
    s.rest = short ? 90 : 120;
    s.inc = db ? (kg ? 2 : 5) : kg ? 2.5 : 5;
  } else {
    s.sets = beg || o.goal === "strength" || o.goal === "health" || o.goal === "endurance" ? 2 : 3;
    if (e.small) {
      [s.reps, s.max] = [12, 20];
      s.rest = 60;
    } else {
      [s.reps, s.max] = R.iso;
      s.rest = short ? 60 : 75;
    }
    s.inc = db ? (kg ? 1 : 2.5) : kg ? 2.5 : 5;
    s.warm = false;
    s.light = true;
  }
  const w = kg ? raw : raw * KG;
  s.tooLight = e.eq === "bb" && w < lim.min * 0.75;
  s.atBar = e.eq === "bb" && w <= lim.min;
  s.weight = Math.max(lim.min, roundTo(w, lim.big && w > 10 ? lim.big : lim.step));
  return s;
}

function seconds(s: Item): number {
  let work = s.kind === "main" ? 50 : 40;
  if (EX[s.name].unilateral) work += 25;
  return s.sets * (work + s.rest) + (s.kind === "main" ? 180 : s.warm ? 60 : 0);
}

export function dayMinutes(items: Item[]): number {
  let total = 180;
  const seen = new Set<string>();
  for (const it of items) {
    if (it.superset && seen.has(it.superset)) total += it.sets * 45;
    else {
      if (it.superset) seen.add(it.superset);
      total += seconds(it);
    }
  }
  return Math.round(total / 60);
}

// Day templates: slots in training order, each with a priority (1 = kept first when time is short).
type Tpl = [Slot, number][];
const T: Record<string, Tpl> = {
  FB_A: [["squat", 1], ["hpush", 2], ["hpull", 3], ["hamcurl", 4], ["sidedelt", 7], ["biceps", 5], ["core", 6], ["calves", 8]],
  FB_B: [["hinge", 1], ["vpush", 2], ["vpull", 3], ["quad2", 4], ["hpush2", 5], ["triceps", 6], ["calves", 7], ["core", 8]],
  FB_C: [["quad2", 1], ["hpush2", 2], ["hpull2", 3], ["hinge2", 4], ["sidedelt", 5], ["biceps", 6], ["triceps", 7], ["core", 8]],
  UP_A: [["hpush", 1], ["hpull", 2], ["vpush2", 3], ["vpull", 4], ["chestiso", 5], ["biceps", 6], ["triceps", 7], ["sidedelt", 8], ["reardelt", 9]],
  LO_A: [["squat", 1], ["hinge2", 2], ["quad2", 3], ["hamcurl", 4], ["quadiso", 7], ["calves", 5], ["core", 6]],
  UP_B: [["vpush", 1], ["vpull", 2], ["hpush2", 3], ["hpull2", 4], ["sidedelt", 5], ["triceps", 6], ["biceps", 7], ["chestiso", 8]],
  LO_B: [["hinge", 1], ["quad2", 2], ["hamcurl", 3], ["quadiso", 4], ["calves", 5], ["core", 6]],
  PUSH_A: [["hpush", 1], ["vpush2", 2], ["hpush2", 3], ["sidedelt", 4], ["triceps", 5], ["chestiso", 6], ["core", 7]],
  PULL_A: [["vpull", 1], ["hpull", 2], ["hpull2", 3], ["biceps", 4], ["reardelt", 5], ["biceps", 6], ["core", 7]],
  PUSH_B: [["vpush", 1], ["hpush2", 2], ["chestiso", 3], ["sidedelt", 4], ["triceps", 5], ["triceps", 6], ["core", 7]],
  PULL_B: [["hinge", 1], ["vpull", 2], ["hpull", 3], ["biceps", 4], ["reardelt", 5], ["core", 6]],
  LEGS_B: [["quad2", 1], ["hinge2", 2], ["quadiso", 3], ["hamcurl", 4], ["calves", 5], ["core", 6]],
};

const SPLITS: Record<number, { split: Plan["split"]; days: [string, string][]; on: number[] }> = {
  1: { split: "full", days: [["Full Body A", "FB_A"]], on: [2] },
  2: { split: "full", days: [["Full Body A", "FB_A"], ["Full Body B", "FB_B"]], on: [0, 3] },
  3: { split: "full", days: [["Full Body A", "FB_A"], ["Full Body B", "FB_B"], ["Full Body C", "FB_C"]], on: [0, 2, 4] },
  4: {
    split: "upperLower",
    days: [["Upper A", "UP_A"], ["Lower A", "LO_A"], ["Upper B", "UP_B"], ["Lower B", "LO_B"]],
    on: [0, 1, 3, 4],
  },
  5: {
    split: "hybrid",
    days: [["Upper", "UP_A"], ["Lower", "LO_A"], ["Push", "PUSH_B"], ["Pull", "PULL_A"], ["Legs", "LO_B"]],
    on: [0, 1, 3, 4, 5],
  },
  6: {
    split: "ppl",
    days: [["Push A", "PUSH_A"], ["Pull A", "PULL_A"], ["Legs A", "LO_A"], ["Push B", "PUSH_B"], ["Pull B", "PULL_B"], ["Legs B", "LEGS_B"]],
    on: [0, 1, 2, 3, 4, 5],
  },
};

/** What a slot can hold for this setup: kit, injuries and level applied. */
export function options(o: Setup, kit: readonly Kit[], slot: Slot): string[] {
  const list = candidates(slot, kit).filter((c) => {
    const e = EX[c.name];
    return !(o.avoid.knees && e.knee) && !(o.avoid.back && e.back) && !(o.avoid.shoulders && e.shoulder);
  });
  if (o.level === "beginner" && list.some((c) => !c.harder)) return list.filter((c) => !c.harder).map((c) => c.name);
  return list.map((c) => c.name);
}

type WeekMemo = { picked: Map<string, Item>; coreDays: number };

function buildDay(o: Setup, kit: readonly Kit[], tplKey: string, an: Anchors, week: WeekMemo): Item[] {
  const tpl = T[tplKey];
  const beg = o.level === "beginner";
  const order = tpl.map(([slot, pr], pos) => {
    const first = options(o, kit, slot)[0];
    if (first && o.focus !== "none" && EX[first].muscle === o.focus) pr -= 1.5;
    return { slot, pos, pr, done: false };
  });
  const want = ({ 30: 4, 45: 5, 60: 6, 90: 8 } as Record<number, number>)[o.minutes];
  const usedToday = new Set<string>();
  const perMuscle: Partial<Record<Muscle, number>> = {};
  const picked: Item[] = [];
  const make = (n: string, slot: Slot) => {
    const prev = week.picked.get(n);
    return prev ? { ...prev, slot } : scheme(o, n, slot, an);
  };

  function ok(name: string, strictBar: boolean) {
    const m = EX[name].muscle;
    if (usedToday.has(name)) return false;
    if ((perMuscle[m] ?? 0) >= 3) return false;
    if (m === "core" && (perMuscle.core || week.coreDays >= 3)) return false;
    if (strictBar && !week.picked.has(name) && scheme(o, name, "core", an).tooLight) return false;
    return true;
  }
  let relaxed = false;
  function resolve(slot: Slot): string | null {
    const list = options(o, kit, slot);
    const passes: [boolean, boolean][] = [
      [true, true],
      [true, false],
      [false, true],
    ];
    for (const [fresh, strict] of passes) {
      for (const n of list) {
        if (fresh && week.picked.has(n)) continue; // prefer something not used yet this week
        if (!ok(n, strict)) continue;
        if (!strict && EX[n].kind !== "main" && !relaxed) continue; // only main lifts may start at the empty bar
        return n;
      }
    }
    return null;
  }
  function take(n: string, slot: Slot, pos: number, pr: number) {
    usedToday.add(n);
    const m = EX[n].muscle;
    perMuscle[m] = (perMuscle[m] ?? 0) + 1;
    const sc = make(n, slot);
    sc.pos = pos;
    sc.pr = pr;
    sc.superset = null;
    return sc;
  }

  const byPr = order.slice().sort((a, b) => a.pr - b.pr || a.pos - b.pos);
  for (const sl of byPr) {
    if (picked.length >= want) break;
    sl.done = true;
    const n = resolve(sl.slot);
    if (n) picked.push(take(n, sl.slot, sl.pos, sl.pr));
  }
  if (picked.length < 3) {
    relaxed = true;
    for (const sl of byPr) {
      if (picked.length >= 3) break;
      const n = resolve(sl.slot);
      if (n) picked.push(take(n, sl.slot, sl.pos + 0.5, sl.pr));
    }
  }
  if (o.focus !== "none") {
    let boosted = 0;
    for (const sc of picked) {
      if (sc.muscle === o.focus && !week.picked.has(sc.name) && sc.sets < 5 && boosted < 2) {
        sc.sets += 1;
        sc.focus = true;
        boosted++;
      }
    }
  }
  picked.sort((a, b) => a.pos - b.pos);

  // Fit the session into the time available.
  const budget = o.minutes * 1.05;
  let guard = 0;
  function pairUp() {
    const free = picked.filter((p) => p.light && !p.superset);
    if (free.length < 2) return false;
    const label = "ABCD".charAt(picked.filter((p) => p.superset).length / 2);
    const a0 = free[free.length - 2],
      b0 = free[free.length - 1];
    a0.superset = label;
    b0.superset = label;
    const a = picked.indexOf(a0),
      b = picked.indexOf(b0);
    if (b !== a + 1) picked.splice(a + 1, 0, picked.splice(b, 1)[0]); // pairs sit next to each other
    return true;
  }
  if (o.goal === "fatloss" || o.minutes <= 45) pairUp();
  while (dayMinutes(picked) > budget && ++guard < 30) {
    if (pairUp()) continue;
    const trim = picked.filter((p) => p.light && p.sets > 2 && !week.picked.has(p.name));
    if (trim.length) {
      trim[trim.length - 1].sets -= 1;
      continue;
    }
    if (picked.length > 3) {
      const worst = picked.slice().sort((a, b) => b.pr - a.pr)[0];
      const gone = picked.splice(picked.indexOf(worst), 1)[0];
      if (gone.superset) picked.forEach((p) => p.superset === gone.superset && (p.superset = null));
      continue;
    }
    const cut = picked.filter((p) => p.sets > 2 && !week.picked.has(p.name));
    if (cut.length) {
      cut[cut.length - 1].sets -= 1;
      continue;
    }
    break;
  }
  // Time left over? Add the next most useful exercise while it still fits.
  if (guard === 0 && !beg) {
    for (const sl of byPr) {
      if (sl.done || picked.length >= 8) continue;
      const n = resolve(sl.slot);
      if (!n) continue;
      const sc = make(n, sl.slot);
      sc.pos = sl.pos;
      sc.pr = sl.pr;
      sc.superset = null;
      let at = 0;
      while (at < picked.length && picked[at].pos <= sc.pos) at++;
      while (at > 0 && at < picked.length && picked[at - 1].superset && picked[at].superset === picked[at - 1].superset) at++;
      picked.splice(at, 0, sc);
      if (dayMinutes(picked) > o.minutes) {
        picked.splice(at, 1);
        continue;
      }
      usedToday.add(n);
      perMuscle[EX[n].muscle] = (perMuscle[EX[n].muscle] ?? 0) + 1;
    }
  }
  for (const p of picked) if (!week.picked.has(p.name)) week.picked.set(p.name, { ...p });
  if (perMuscle.core) week.coreDays++;
  return picked;
}

/** Lifting days and cardio per goal (spec and PRD, "Training engine"). */
function shape(o: Setup): { lift: number; cardio: Cardio[]; steps: [number, number] } {
  const easy = (n: number, minutes: number): Cardio[] => Array.from({ length: n }, () => ({ kind: "easy", minutes }));
  switch (o.goal) {
    case "endurance": {
      const lift = o.days >= 3 ? 2 : 1;
      const n = Math.max(2, o.days - lift);
      const intervals = n >= 4 ? 2 : 1;
      const len = clamp(o.minutes, 30, 60);
      return {
        lift,
        cardio: [...easy(n - intervals, len), ...Array.from({ length: intervals }, () => ({ kind: "intervals" as const, minutes: 40 }))],
        steps: [8000, 10000],
      };
    }
    case "health": {
      const lift = Math.min(o.days, 3);
      const n = Math.max(3, o.days - lift);
      return { lift, cardio: easy(n, Math.ceil(150 / n / 5) * 5), steps: [7000, 7000] };
    }
    case "fatloss":
      return { lift: o.days, cardio: easy(o.days <= 3 ? 3 : 2, 30), steps: [8000, 10000] };
    default:
      return { lift: o.days, cardio: easy(2, 25), steps: [7000, 8000] };
  }
}

export function generate(input: Partial<Setup>): Plan {
  const o = normalize(input as Partial<Setup> & Record<string, unknown>);
  const kit = kitOf(o);
  const notes: Note[] = [];
  const sh = shape(o);
  let lift = sh.lift;
  if (o.level === "beginner" && lift > 4) {
    lift = 4;
    notes.push({ key: "beginnerCap", values: { asked: o.days } });
  }
  // Endurance and health lift on full-body days only.
  const split = SPLITS[lift];
  const an = anchorsFor(o);
  const memo: WeekMemo = { picked: new Map(), coreDays: 0 };
  const days: Day[] = split.days.map(([name, tpl]) => {
    const items = buildDay(o, kit, tpl, an, memo);
    return { name, items, minutes: dayMinutes(items) };
  });

  // Lay the week out: lifting on the split's days, cardio on free days first, then after lifting.
  const week: WeekDay[] = Array.from({ length: 7 }, (_, weekday) => ({ weekday, lift: null, cardio: null }));
  split.on.forEach((d, i) => (week[d].lift = i));
  const free = [6, 2, 5, 4, 1, 3, 0].filter((d) => week[d].lift == null);
  const busy = [2, 4, 0, 3, 1, 5, 6].filter((d) => week[d].lift != null);
  // Hard intervals go on a free day where there is one; easy sessions fill the rest.
  const cardio = sh.cardio.slice().sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "intervals" ? -1 : 1));
  for (const c of cardio) {
    const d = free.shift() ?? busy.shift();
    if (d != null) week[d].cardio = c;
  }

  const weeks = o.level === "beginner" ? 12 : o.level === "intermediate" ? 10 : 8;
  notes.push({ key: "split." + split.split, values: { days: lift } });
  if (o.equipment === "bodyweight" || kit.length === 0) notes.push({ key: "bodyweight" });
  else notes.push({ key: "progression" });
  notes.push({ key: "goal." + o.goal });
  if (o.level === "advanced") notes.push({ key: "advanced" });
  if (o.age >= 50) notes.push({ key: "older", values: { age: o.age } });
  if (o.age < 18) notes.push({ key: "young" });
  if (an.usedKnown) notes.push({ key: "weightsKnown" });
  else if (kit.length) notes.push({ key: o.sex === "na" ? "weightsGuessed" : "weightsGuessedSex" });
  if (o.avoid.knees || o.avoid.back || o.avoid.shoulders) notes.push({ key: "avoid" });
  if (o.focus !== "none") notes.push({ key: "focus" });

  return { setup: o, kit, split: split.split, days, week, steps: sh.steps, weeks, notes };
}

/** The plan's days with the user's swaps applied. A swap keeps the slot, sets and pairing. */
export function withSwaps(plan: Plan, swaps: Record<string, string>): Day[] {
  const an = anchorsFor(plan.setup);
  return plan.days.map((d) => {
    const items = d.items.map((it) => {
      const to = swaps[it.name];
      if (!to || to === it.name || !options(plan.setup, plan.kit, it.slot).includes(to)) return it;
      const sc = scheme(plan.setup, to, it.slot, an);
      return { ...sc, sets: it.sets, superset: it.superset, focus: it.focus, pos: it.pos, pr: it.pr };
    });
    return { ...d, items, minutes: dayMinutes(items) };
  });
}
