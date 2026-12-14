"use client";

import { useSyncExternalStore } from "react";
import { BODY_KEY, EMPTY_BODY, parseBody, type BodyState, type Profile } from "@/lib/body/profile";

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

export function saveProfile(profile: Profile) {
  const next: BodyState = { ...snap.body, profile, st: Date.now() };
  try {
    localStorage.setItem(BODY_KEY, JSON.stringify(next));
  } catch {}
  emit(next);
}

export function useBody(): BodyState & { ready: boolean } {
  const s = useSyncExternalStore(subscribe, () => (load(), snap), () => SERVER);
  return { ...s.body, ready: s.ready };
}
