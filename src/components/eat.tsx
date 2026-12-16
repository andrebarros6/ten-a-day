"use client";

import { useEffect, useRef, useState } from "react";
import { dayKey } from "@/lib/day";
import {
  addEntry,
  dayOf,
  HABIT_MEALS,
  macroKcal,
  MAX,
  MEALS,
  newId,
  proteinDone,
  removeEntry,
  setHabit,
  setWalk,
  totals,
  weekOf,
  type FoodDay,
  type Meal,
} from "@/lib/body/food";
import { roundG, roundKcal, type Targets } from "@/lib/body/plan";
import { m, t } from "@/lib/labels";
import { updateFood, useFood } from "./food-store";
import { Button } from "./ui/button";

const E = m.body.eat;

const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const share = (x: number, of: number) => (of > 0 ? Math.min(100, Math.round((x / of) * 100)) : 0);

function Bar({ pct, tone, thick }: { pct: number; tone: string; thick?: boolean }) {
  return (
    <div className={"mt-1 rounded-full bg-line/60 " + (thick ? "h-2.5" : "h-1.5")} aria-hidden="true">
      <div className={"rounded-full " + tone + (thick ? " h-2.5" : " h-1.5")} style={{ width: pct + "%" }} />
    </div>
  );
}

/** The Eat tab: today's log against the plan, or habits when numbers are hidden. */
export function EatToday({
  plan,
  started,
  top,
  weigh,
  children,
}: {
  plan: Targets;
  started: string;
  /** Shown under the day's heading: the 2-week check and a diet break. Numbers view only. */
  top?: React.ReactNode;
  /** Shown after the meals: the weigh-in. Numbers view only. */
  weigh?: React.ReactNode;
  children: React.ReactNode;
}) {
  const food = useFood();
  // The day is read on the client only: the page is prerendered without a clock.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, []);
  if (!food.ready || !now) return null;

  const key = dayKey(now);
  const day = dayOf(food, key);
  const date = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const hide = plan.outcome.hideNumbers;
  const protein = hide ? null : roundG(plan.protein);
  // Each change uses the day at the moment of the change, so a log after 04:00 lands on the new day.
  const change = (fn: Parameters<typeof updateFood>[2]) => updateFood(dayKey(new Date()), protein, fn);

  return (
    <div className="grid gap-5">
      {hide ? (
        <Habits day={day} date={date} change={change}>
          {children}
        </Habits>
      ) : (
        <Numbers day={day} date={t(E.dateWeek, { date, week: weekOf(started, key) })} plan={plan} change={change} top={top} weigh={weigh}>
          {children}
        </Numbers>
      )}
    </div>
  );
}

type Change = (fn: Parameters<typeof updateFood>[2]) => void;

function Walk({ day, change }: { day: FoodDay; change: Change }) {
  return (
    <label className="flex min-h-11 items-center gap-3 border-t border-line pt-1.5">
      <input
        type="checkbox"
        className="size-6 accent-[var(--done)]"
        checked={day.walk}
        onChange={(e) => change((s) => setWalk(s, dayKey(new Date()), e.target.checked, Date.now()))}
      />
      <span>{E.walk}</span>
    </label>
  );
}

function Numbers({
  day,
  date,
  plan,
  change,
  top,
  weigh,
  children,
}: {
  day: FoodDay;
  date: string;
  plan: Targets;
  change: Change;
  top?: React.ReactNode;
  weigh?: React.ReactNode;
  children: React.ReactNode;
}) {
  // Today's "Log lunch" link opens the sheet straight away. This view only renders in the browser.
  const [adding, setAdding] = useState<Meal | null>(() => {
    const q = new URLSearchParams(window.location.search).get("add");
    return (MEALS as readonly string[]).includes(q ?? "") ? (q as Meal) : null;
  });
  useEffect(() => {
    if (window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);
  const sum = totals(day.entries);
  const kcal = roundKcal(plan.kcal);
  const p = roundG(plan.protein);
  const left = kcal - Math.round(sum.kcal);
  const proteinOk = proteinDone(day, p);
  const protocol = <b className="font-semibold text-ink">{E.protocol}</b>;
  const note = proteinOk ? (day.walk ? E.allDone : E.reached) : E.toGo;
  const [before, after] = t(note, { g: roundG(p - sum.p), target: p, protocol: "\u0000" }).split("\u0000");

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="label block">{date}</span>
          <h1 className="text-title font-bold">{m.body.title}</h1>
        </div>
        <div className="text-right">
          <b className="stat text-stat" data-testid="kcal-left">
            {n0(Math.abs(left))}
          </b>
          <span className="text-note text-muted">{left >= 0 ? E.left : E.over}</span>
        </div>
      </div>
      {top}

      <div className="rounded-card border border-line bg-surface px-4 py-3.5">
        <div className="flex items-baseline justify-between">
          <span>
            <b className="mono font-medium">{n0(sum.kcal)}</b> {t(E.of, { target: n0(kcal) })}
          </span>
          <span className="mono text-note text-muted">{share(sum.kcal, kcal)}%</span>
        </div>
        <Bar pct={share(sum.kcal, kcal)} tone="bg-ink" thick />
        <div className="mt-3.5 grid grid-cols-3 gap-3">
          {(
            [
              ["protein", sum.p, p, "bg-done"],
              ["fat", sum.f, roundG(plan.fat), "bg-muted"],
              ["carbs", sum.c, roundG(plan.carbs), "bg-muted"],
            ] as const
          ).map(([k, have, target, tone]) => (
            <div key={k}>
              <span className="block text-note font-semibold">{E[k]}</span>
              <span className="mono text-note">{t(E.ofG, { n: roundG(have), target })}</span>
              <Bar pct={share(have, target)} tone={tone} />
            </div>
          ))}
        </div>
        <p className="note mt-3 leading-normal" role="status">
          {before}
          {protocol}
          {after}
        </p>
      </div>

      <div>
        <span className="label mb-1 block">{E.meals}</span>
        <ul>
          {MEALS.map((meal, i) => {
            const items = day.entries.filter((e) => e.meal === meal);
            const s = totals(items);
            return (
              <li key={meal} className={"py-2.5 " + (i < MEALS.length - 1 ? "border-b border-line" : "")}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <b className="block font-display text-h3">{E.mealNames[meal]}</b>
                    {items.length > 0 && <span className="mono text-note text-muted">{t(E.macroLine, { p: roundG(s.p), f: roundG(s.f), c: roundG(s.c) })}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    {items.length > 0 && <span className="mono">{n0(s.kcal)}</span>}
                    <button
                      type="button"
                      className="min-h-11 rounded-control border border-line bg-surface px-3.5 font-semibold"
                      aria-label={t(E.addTo, { meal: E.mealNames[meal].toLowerCase() })}
                      onClick={() => setAdding(meal)}
                    >
                      {E.add}
                    </button>
                  </div>
                </div>
                {items.length > 0 && (
                  <ul className="mt-1">
                    {items.map((e) => {
                      const label = e.name || t(E.unnamed, { kcal: n0(e.kcal) });
                      return (
                        <li key={e.id} className="flex items-center justify-between gap-2 text-sm text-muted">
                          <span className="min-w-0 truncate">{e.name ? e.name + " · " + n0(e.kcal) + " kcal" : label}</span>
                          <button
                            type="button"
                            className="flex size-11 shrink-0 items-center justify-center text-lg"
                            aria-label={t(E.remove, { name: label })}
                            onClick={() => change((st) => removeEntry(st, dayKey(new Date()), e.id, Date.now()))}
                          >
                            ×
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <Walk day={day} change={change} />
        <p className="mt-2 text-caption leading-normal text-muted">{E.disclaimer}</p>
      </div>
      {weigh}
      {children}
      <AddSheet meal={adding} onClose={() => setAdding(null)} change={change} />
    </>
  );
}

function Habits({ day, date, change, children }: { day: FoodDay; date: string; change: Change; children: React.ReactNode }) {
  const H = E.habits;
  const [before, after] = t(H.tick, { protocol: "\u0000" }).split("\u0000");
  return (
    <>
      <div>
        <span className="label block">{date}</span>
        <h1 className="text-title font-bold">{m.body.title}</h1>
      </div>
      <p className="callout">{H.note}</p>
      <div>
        <span className="label block">{H.title}</span>
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-note text-muted">
              <td />
              <th scope="col" className="w-18 py-1.5 font-normal">
                {H.protein}
              </th>
              <th scope="col" className="w-18 py-1.5 font-normal">
                {H.plants}
              </th>
            </tr>
          </thead>
          <tbody className="border-t border-line">
            {HABIT_MEALS.map((meal) => (
              <tr key={meal} className="border-b border-line">
                <th scope="row" className="py-1 text-left font-display text-h3 font-bold">
                  {E.mealNames[meal]}
                </th>
                {(["protein", "plants"] as const).map((w) => (
                  <td key={w} className="text-center">
                    <label className="flex min-h-11 items-center justify-center">
                      <input
                        type="checkbox"
                        className="size-6 accent-[var(--done)]"
                        aria-label={t(H.at, { what: H[w], meal: E.mealNames[meal].toLowerCase() })}
                        checked={day.habits[meal][w]}
                        onChange={(e) => change((s) => setHabit(s, dayKey(new Date()), meal, w, e.target.checked, Date.now()))}
                      />
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <Walk day={day} change={change} />
        <p className="note mt-2 leading-normal">
          {before}
          <b className="font-semibold text-ink">{E.protocol}</b>
          {after}
        </p>
      </div>
      {children}
    </>
  );
}

/* ---------- quick add ---------- */

const num = (s: string) => (s.trim() === "" ? 0 : parseFloat(s.replace(",", ".")));

function AddSheet({ meal, onClose, change }: { meal: Meal | null; onClose: () => void; change: Change }) {
  const S = E.sheet;
  const ref = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState({ meal: "breakfast" as Meal, name: "", kcal: "", p: "", fat: "", c: "" });
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (meal && !d.open) {
      setF({ meal, name: "", kcal: "", p: "", fat: "", c: "" });
      setTried(false);
      d.showModal();
    } else if (!meal && d.open) d.close();
  }, [meal]);

  const kcal = num(f.kcal);
  const g = [num(f.p), num(f.fat), num(f.c)];
  const ok = Number.isFinite(kcal) && kcal >= 1 && kcal <= MAX.kcal && g.every((x) => Number.isFinite(x) && x >= 0 && x <= MAX.g);
  const anyMacro = [f.p, f.fat, f.c].some((x) => x.trim() !== "");
  const fromMacros = macroKcal(g[0], g[1], g[2]);
  const close = ok && kcal > 0 ? Math.abs(fromMacros - kcal) <= Math.max(50, kcal * 0.15) : true;
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return setTried(true);
    const id = newId();
    const entry = { id, meal: f.meal, name: f.name.trim().slice(0, 80), kcal: Math.round(kcal), p: g[0], f: g[1], c: g[2] };
    change((s) => addEntry(s, dayKey(new Date()), entry, Date.now()));
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="add-title"
      onClose={onClose}
      className="mx-auto mt-auto mb-0 w-full max-w-page rounded-t-2xl bg-[var(--bg)] p-0 text-ink backdrop:bg-black/50"
    >
      <form onSubmit={submit} noValidate className="grid gap-3.5 px-6 pt-4 pb-7">
        <div className="flex items-center justify-between">
          <h2 id="add-title" className="text-h1 font-bold">
            {S.title}
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 text-accent underline underline-offset-2">
            {S.cancel}
          </button>
        </div>
        <fieldset className="grid grid-cols-4 gap-1.5">
          <legend className="sr-only">{S.meal}</legend>
          {MEALS.map((k) => (
            <label key={k} className="relative">
              <input
                type="radio"
                name="add-meal"
                className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                checked={f.meal === k}
                onChange={() => set({ meal: k })}
              />
              <span className="flex min-h-11 items-center justify-center rounded-card border border-line bg-surface text-note font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-[var(--bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {E.mealNames[k]}
              </span>
            </label>
          ))}
        </fieldset>
        <label className="grid gap-1.5">
          <span className="label">{S.name}</span>
          <input className="field w-full" maxLength={80} value={f.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="grid gap-1.5">
          <span className={"label" + (tried && !ok ? " text-accent!" : "")}>{S.kcal}</span>
          <input
            className="field mono w-full border-ink text-h2"
            inputMode="numeric"
            aria-invalid={(tried && !ok) || undefined}
            value={f.kcal}
            onChange={(e) => set({ kcal: e.target.value })}
          />
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          {(["p", "fat", "c"] as const).map((k) => (
            <label key={k} className="grid gap-1.5">
              <span className={"label" + (k === "p" ? " text-done!" : "")}>{S[k === "fat" ? "f" : k]}</span>
              <input className="field mono w-full text-lg" inputMode="decimal" value={f[k]} onChange={(e) => set({ [k]: e.target.value })} />
            </label>
          ))}
        </div>
        <p className="note leading-normal" role="status">
          {S.hint}{" "}
          {anyMacro && ok && (
            <>
              {t(close ? S.close : S.far, { kcal: n0(fromMacros) })}
            </>
          )}
        </p>
        {tried && !ok && (
          <p className="callout" role="alert">
            {S.invalid}
          </p>
        )}
        <Button type="submit" className="min-h-12 text-lg">
          {t(E.addTo, { meal: E.mealNames[f.meal].toLowerCase() })}
        </Button>
      </form>
    </dialog>
  );
}

