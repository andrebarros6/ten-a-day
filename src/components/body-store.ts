"use client";

import { useSyncExternalStore } from "react";
import { addWeigh, applyCheck, freshCalibration, isDue, markSeen, runCheck, startBreak, type Weigh } from "@/lib/body/calibrate";
import type { Targets } from "@/lib/body/plan";
import { BODY_KEY, EMPTY_BODY, parseBody, usesTarget, type BodyState, type Profile } from "@/lib/body/profile";
import type { Goal } from "@/lib/train/engine";
import { dayKey } from "@/lib/day";

/* Body plan state under its own localStorage key. Same pattern as ./train-store. */

type Snapshot = { body: BodyState; ready: boolean };
const SERVER: Snapshot = { body: EMPTY_BODY, ready: false };

let snap: Snapshot = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function emit(body: BodyState) {
  snap = { body, ready: true };
  listeners.forEach((l) => l());
}

function read(): BodyState {
  try {
    return parseBody(localStorage.getItem(BODY_KEY));
  } catch {
    return parseBody(null);
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  snap = { body: read(), ready: true };
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key === BODY_KEY) emit(read());
  });
  window.addEventListener("tenaday:cleared", () => emit(EMPTY_BODY));
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

function commit(change: Partial<BodyState>) {
  const next: BodyState = { ...snap.body, ...change, st: Date.now() };
  try {
    localStorage.setItem(BODY_KEY, JSON.stringify(next));
  } catch {}
  emit(next);
}

/** Save the answers. New answers start a new calibration; weigh-ins are kept. */
export function saveProfile(profile: Profile) {
  commit({ profile, cal: freshCalibration(dayKey(new Date())) });
}

export function logWeigh(w: Weigh) {
  commit({ weights: addWeigh(snap.body.weights, dayKey(new Date()), w) });
}

/** Run the 2-week check when it is due. Called whenever the plan is shown. */
export function checkIfDue(base: Targets, goal: Goal) {
  const { cal, weights, profile } = snap.body;
  const today = dayKey(new Date());
  if (!profile || !cal || !isDue(cal, today)) return;
  const who = { heightCm: profile.heightCm, sex: profile.sex, fatGoal: usesTarget(goal) };
  const { check, delta } = runCheck(base, cal, weights, today, who);
  commit({ cal: applyCheck(cal, check, delta) });
}

export function takeBreak(weeks: 1 | 2) {
  if (snap.body.cal) commit({ cal: startBreak(snap.body.cal, dayKey(new Date()), weeks) });
}

export function dismissCheck() {
  if (snap.body.cal) commit({ cal: markSeen(snap.body.cal) });
}

export function useBody(): BodyState & { ready: boolean } {
  const s = useSyncExternalStore(subscribe, () => (load(), snap), () => SERVER);
  return { ...s.body, ready: s.ready };
}
