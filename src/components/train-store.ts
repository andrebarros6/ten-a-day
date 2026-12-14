"use client";

import { useMemo, useSyncExternalStore } from "react";
import { dayKey } from "@/lib/day";
import { generate, withSwaps, type Day, type Item, type Plan, type Setup } from "@/lib/train/engine";
import {
  addSession,
  EMPTY_TRAIN,
  finish,
  parseTrain,
  setsFor,
  suggest,
  TRAIN_KEY,
  type Draft,
  type DraftRow,
  type Readiness,
  type SessionLog,
  type Suggestion,
  type TrainState,
} from "@/lib/train/log";
import { tick } from "./store";

/* Training state, kept apart from the checklist under its own localStorage key so that
   either can change shape without touching the other. Same pattern as ./store. */

type Snapshot = { train: TrainState; ready: boolean };
const SERVER: Snapshot = { train: EMPTY_TRAIN, ready: false };

let snap: Snapshot = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function emit(train: TrainState) {
  snap = { train, ready: true };
  listeners.forEach((l) => l());
}

function read(): TrainState {
  try {
    return parseTrain(localStorage.getItem(TRAIN_KEY));
  } catch {
    return parseTrain(null);
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  snap = { train: read(), ready: true };
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key === TRAIN_KEY) emit(read());
  });
  // "Delete my data" clears every key; pick that up in this tab too.
  window.addEventListener("tenaday:cleared", () => emit(EMPTY_TRAIN));
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

function commit(train: TrainState) {
  const next = { ...train, st: Date.now() };
  try {
    localStorage.setItem(TRAIN_KEY, JSON.stringify(next));
  } catch {}
  emit(next);
}

export function saveSetup(setup: Setup) {
  commit({ ...snap.train, setup, draft: null });
}

export function swap(from: string, to: string) {
  const swaps = { ...snap.train.swaps };
  // Swapping back to the planned exercise clears the swap.
  for (const [k, v] of Object.entries(swaps)) if (v === from) delete swaps[k];
  const original = Object.keys(snap.train.swaps).find((k) => snap.train.swaps[k] === from) ?? from;
  if (to !== original) swaps[original] = to;
  commit({ ...snap.train, swaps });
}

export function setDraft(draft: Draft | null) {
  commit({ ...snap.train, draft });
}

/** Start a session: every row pre-filled with the suggested load and reps. */
export function startDraft(plan: Plan, days: Day[], day: number, sessions: SessionLog[], r: Readiness) {
  const rows: Draft["rows"] = {};
  for (const it of days[day].items) rows[it.name] = rowsFor(it, suggest(it, sessions, plan.setup.units, r, plan.kit), r);
  setDraft({ day, started: Date.now(), rows });
}

export function rowsFor(it: Item, s: Suggestion, r: Readiness): DraftRow[] {
  return Array.from({ length: setsFor(it, r) }, (_, i) => ({
    load: s.load ? String(Math.round(s.load * 100) / 100) : "",
    reps: s.why === "up" || !s.last?.[i] ? it.reps : s.last[i].reps,
    rir: null,
    done: false,
  }));
}

/** Save the session in progress. Returns false when no set was marked done. */
export function finishDraft(name: string, r: Readiness): boolean {
  const { draft, setup } = snap.train;
  if (!draft || !setup) return false;
  const now = new Date();
  const log = finish(draft, name, dayKey(now), r, setup.units, now.getTime().toString(36));
  if (!log.sets.length) {
    setDraft(null);
    return false;
  }
  commit(addSession(snap.train, log, now.getTime()));
  tick(3, true); // logging a workout ticks "Train early" (spec, Uberman link)
  return true;
}

export type Training = TrainState & { ready: boolean; plan: Plan | null; days: Day[] };

export function useTraining(): Training {
  const s = useSyncExternalStore(subscribe, () => (load(), snap), () => SERVER);
  const { setup, swaps } = s.train;
  const plan = useMemo(() => (setup ? generate(setup) : null), [setup]);
  const days = useMemo(() => (plan ? withSwaps(plan, swaps) : []), [plan, swaps]);
  return { ...s.train, ready: s.ready, plan, days };
}
