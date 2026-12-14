/* Training state kept in the browser: the setup, swaps, logged sessions and a session in progress.
   Shaped like the spec's tables (training_setup, session_log, set_log) so it can move to a backend. */

import { dayKey } from "../day";
import { bits, isDone, maskOf } from "../score";
import type { State } from "../types";
import { canDo, EX, type Kit } from "./exercises";
import { normalize, type Item, type Setup, type Units } from "./engine";

export const TRAIN_KEY = "tenaday.train.v1";
const KG = 2.20462;
const KEEP_SESSIONS = 300;

export type SetLog = { ex: string; n: number; kg: number; reps: number; rir: number | null };
export type Readiness = "green" | "amber";
export type SessionLog = { id: string; date: string; day: number; name: string; readiness: Readiness; sets: SetLog[] };
export type Draft = { day: number; started: number; rows: Record<string, DraftRow[]> };
export type DraftRow = { load: string; reps: number; rir: number | null; done: boolean };

export type TrainState = {
  setup: Setup | null;
  /** Exercise in the plan to the one the user swapped it for. */
  swaps: Record<string, string>;
  sessions: SessionLog[];
  draft: Draft | null;
  /** Last change, ms since epoch. */
  st: number;
};

export const EMPTY_TRAIN: TrainState = { setup: null, swaps: {}, sessions: [], draft: null, st: 0 };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const num = (x: unknown): number | null => (typeof x === "number" && isFinite(x) ? x : null);

/** Read a stored value into a valid TrainState, dropping anything malformed. */
export function parseTrain(raw: string | null): TrainState {
  const out: TrainState = { ...EMPTY_TRAIN, swaps: {}, sessions: [] };
  if (!raw) return out;
  try {
    const s = JSON.parse(raw);
    if (!isObj(s)) return out;
    if (isObj(s.setup)) out.setup = normalize(s.setup as Partial<Setup>);
    if (isObj(s.swaps))
      for (const [k, v] of Object.entries(s.swaps)) if (EX[k] && typeof v === "string" && EX[v]) out.swaps[k] = v;
    if (Array.isArray(s.sessions)) {
      for (const x of s.sessions) {
        if (!isObj(x) || typeof x.id !== "string" || typeof x.date !== "string" || !Array.isArray(x.sets)) continue;
        const sets: SetLog[] = [];
        for (const y of x.sets) {
          if (!isObj(y) || typeof y.ex !== "string") continue;
          const kg = num(y.kg),
            reps = num(y.reps),
            n = num(y.n);
          if (kg == null || reps == null || n == null) continue;
          sets.push({ ex: y.ex, n, kg, reps, rir: num(y.rir) });
        }
        out.sessions.push({
          id: x.id,
          date: x.date,
          day: num(x.day) ?? 0,
          name: typeof x.name === "string" ? x.name : "",
          readiness: x.readiness === "amber" ? "amber" : "green",
          sets,
        });
      }
    }
    if (isObj(s.draft) && isObj(s.draft.rows) && num(s.draft.day) != null) {
      const rows: Draft["rows"] = {};
      for (const [k, v] of Object.entries(s.draft.rows)) {
        if (!Array.isArray(v)) continue;
        rows[k] = v.filter(isObj).map((r) => ({
          load: typeof r.load === "string" ? r.load : "",
          reps: num(r.reps) ?? 0,
          rir: num(r.rir),
          done: !!r.done,
        }));
      }
      out.draft = { day: num(s.draft.day)!, started: num(s.draft.started) ?? 0, rows };
    }
    out.st = num(s.st) ?? 0;
  } catch {}
  return out;
}

export const toKg = (x: number, u: Units) => (u === "kg" ? x : x / KG);
export const fromKg = (x: number, u: Units) => (u === "kg" ? x : x * KG);
export const roundLoad = (x: number) => Math.round(x * 2) / 2;

/**
 * Readiness from Uberman (spec, "Readiness from Uberman"): amber when the last three nights
 * all have "Sleep dark" unticked, or the past week averages under 5 of 10. Only judged once
 * the checklist is in use, so a new user is not marked down for empty days.
 */
export function readiness(state: State, now: Date): Readiness {
  return readinessOf(state, now).r;
}

export type ReadinessWhy = {
  r: Readiness;
  /** False while the past week is empty: nothing to judge yet. */
  judged: boolean;
  /** Nights out of the last 7 with "Sleep dark" ticked. */
  nights: number;
  /** What made it amber: three bad nights in a row, or a low week. */
  reason: "nights" | "week" | null;
};

export function readinessOf(state: State, now: Date): ReadinessWhy {
  const counts = [1, 2, 3, 4, 5, 6, 7].map((i) => maskOf(state, dayKey(now, i)));
  const nights = counts.filter((m) => isDone(m, 8)).length;
  if (counts.every((m) => m === 0)) return { r: "green", judged: false, nights, reason: null };
  const badNights = counts.slice(0, 3).every((m) => !isDone(m, 8));
  const avg = counts.reduce((a, m) => a + bits(m), 0) / 7;
  const reason = badNights ? "nights" : avg < 5 ? "week" : null;
  return { r: reason ? "amber" : "green", judged: true, nights, reason };
}

/** Sets after readiness: amber cuts one set per exercise. */
export const setsFor = (it: Item, r: Readiness) => (r === "amber" ? Math.max(1, it.sets - 1) : it.sets);

export type Suggestion = {
  /** Load to use, in the user's units; 0 for bodyweight. */
  load: number;
  /** "start": first time; "up": add a step; "hold": same as last time; "harder": move on to `next`. */
  why: "start" | "up" | "hold" | "held" | "harder" | "top";
  next: string | null;
  last: SetLog[] | null;
};

/** The sets logged for an exercise in its most recent session. */
export function lastTime(sessions: SessionLog[], ex: string): SetLog[] | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const sets = sessions[i].sets.filter((s) => s.ex === ex);
    if (sets.length) return sets;
  }
  return null;
}

/**
 * Double progression (spec, "Progression"): when every set reached the top of the rep range
 * without going past the reps in reserve, add the smallest load step. Bodyweight and band
 * moves go to the next harder variation instead. Amber readiness holds loads.
 */
export function suggest(it: Item, sessions: SessionLog[], units: Units, r: Readiness, kit: readonly Kit[]): Suggestion {
  const last = lastTime(sessions, it.name);
  const bw = it.weight === 0;
  if (!last) return { load: it.weight, why: "start", next: null, last };
  const lastLoad = roundLoad(fromKg(Math.max(...last.map((s) => s.kg)), units));
  const top = last.length >= it.sets && last.every((s) => s.reps >= it.max && (s.rir == null || s.rir >= it.rir[0]));
  if (!top) return { load: bw ? 0 : lastLoad, why: "hold", next: null, last };
  if (r === "amber") return { load: bw ? 0 : lastLoad, why: "held", next: null, last };
  if (bw) {
    const next = EX[it.name].next;
    return next && canDo(next, kit) ? { load: 0, why: "harder", next, last } : { load: 0, why: "top", next: null, last };
  }
  return { load: lastLoad + it.inc, why: "up", next: null, last };
}

/** Index of the lifting day to do next: the one after the last logged session. */
export function nextDay(sessions: SessionLog[], dayCount: number): number {
  if (!sessions.length || dayCount <= 0) return 0;
  return (sessions[sessions.length - 1].day + 1) % dayCount;
}

/** Turn a finished draft into a session log. Only rows marked done are kept. */
export function finish(draft: Draft, name: string, date: string, r: Readiness, units: Units, id: string): SessionLog {
  const sets: SetLog[] = [];
  for (const [ex, rows] of Object.entries(draft.rows)) {
    rows.forEach((row, i) => {
      if (!row.done) return;
      const load = parseFloat(row.load.replace(",", "."));
      sets.push({ ex, n: i + 1, kg: isFinite(load) && load > 0 ? Math.round(toKg(load, units) * 100) / 100 : 0, reps: row.reps, rir: row.rir });
    });
  }
  return { id, date, day: draft.day, name, readiness: r, sets };
}

export function addSession(s: TrainState, log: SessionLog, now: number): TrainState {
  const sessions = [...s.sessions, log].slice(-KEEP_SESSIONS);
  return { ...s, sessions, draft: null, st: now };
}
