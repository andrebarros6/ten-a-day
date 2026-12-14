"use client";

import { useSyncExternalStore } from "react";
import { dayOf, EMPTY_FOOD, FOOD_KEY, parseFood, proteinDone, type FoodDay, type FoodState } from "@/lib/body/food";
import { foodDone } from "@/lib/body/plan";
import { tick } from "./store";

/* The Eat log under its own localStorage key. Same pattern as ./train-store. */

type Snapshot = { food: FoodState; ready: boolean };
const SERVER: Snapshot = { food: EMPTY_FOOD, ready: false };

let snap: Snapshot = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function emit(food: FoodState) {
  snap = { food, ready: true };
  listeners.forEach((l) => l());
}

function read(): FoodState {
  try {
    return parseFood(localStorage.getItem(FOOD_KEY));
  } catch {
    return parseFood(null);
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  snap = { food: read(), ready: true };
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key === FOOD_KEY) emit(read());
  });
  window.addEventListener("tenaday:cleared", () => emit(EMPTY_FOOD));
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

const done = (d: FoodDay, protein: number | null) => foodDone(proteinDone(d, protein), d.walk);

/**
 * Save a change to one day. When the change completes protein plus a walk, protocol 9
 * ("Food and walking") is ticked; when it undoes that, the tick is taken back. A tick made
 * by hand on Today is otherwise left alone. `protein` is the gram target, or null in the
 * habits version.
 */
export function updateFood(key: string, protein: number | null, change: (s: FoodState) => FoodState) {
  const before = done(dayOf(snap.food, key), protein);
  const next = change(snap.food);
  try {
    localStorage.setItem(FOOD_KEY, JSON.stringify(next));
  } catch {}
  emit(next);
  const after = done(dayOf(next, key), protein);
  if (after !== before) tick(9, after);
}

export function useFood(): FoodState & { ready: boolean } {
  const s = useSyncExternalStore(subscribe, () => (load(), snap), () => SERVER);
  return { ...s.food, ready: s.ready };
}
