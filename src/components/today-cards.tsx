"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { calibrated } from "@/lib/body/calibrate";
import { dayOf, mealFor, proteinMeals, totals } from "@/lib/body/food";
import { roundG, roundKcal, targets } from "@/lib/body/plan";
import { toPlanInput } from "@/lib/body/profile";
import { dayKey } from "@/lib/day";
import { m, t } from "@/lib/labels";
import { nextDay, readinessOf } from "@/lib/train/log";
import { checkIfDue, useBody } from "./body-store";
import { useFood } from "./food-store";
import { useTenADay } from "./store";
import { startDraft, useTraining } from "./train-store";

/* The cards on Today that link the checklist to the body plan: a readiness note from sleep,
   today's workout inside "Train early" (No. 3) and today's food inside "Food and walking" (No. 9). */

const R = m.today.ready;
const TR = m.today.train;
const F = m.today.food;
const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const action = "justify-self-start text-left font-medium text-accent underline-offset-2 hover:underline";

/** Shown once Workouts is set up and the checklist has a week to judge. */
export function ReadinessNote() {
  const { state, now } = useTenADay();
  const tr = useTraining();
  if (!now || !tr.ready || !tr.plan) return null;
  const why = readinessOf(state, now);
  if (!why.judged) return null;
  const go = why.r === "green";
  return (
    <p className="flex gap-3 rounded-card border border-line bg-surface px-4 py-3 text-body-sm" data-testid="readiness">
      <span aria-hidden="true" className={"mt-1.5 size-2.5 shrink-0 rounded-full " + (go ? "bg-done" : "bg-accent")} />
      <span>
        <b className="font-semibold">{go ? R.go : R.hold}</b>{" "}
        <span className="text-muted">{go ? t(R.goWhy, { n: why.nights }) : why.reason === "nights" ? R.holdNights : R.holdWeek}</span>
      </span>
    </p>
  );
}

const box = "mt-2 grid gap-2 rounded-card border border-line bg-surface px-3.5 py-3 text-body-sm";

/** Today's workout. Without a training plan the row keeps its usual line (`fallback`). */
export function TrainCard({ fallback }: { fallback: React.ReactNode }) {
  const { state, now } = useTenADay();
  const tr = useTraining();
  const router = useRouter();
  if (!now || !tr.ready || !tr.plan || !tr.days.length) return fallback;
  const { plan, days, sessions, draft } = tr;

  if (draft) {
    const rows = Object.values(draft.rows);
    const total = rows.reduce((a, r) => a + r.length, 0);
    const done = rows.reduce((a, r) => a + r.filter((x) => x.done).length, 0);
    return (
      <div className={box} data-testid="train-card">
        <p>{t(TR.going, { name: (days[draft.day] ?? days[0]).name, done, total })}</p>
        <Link href="/train/" className={action}>
          {TR.continue}
        </Link>
      </div>
    );
  }

  const key = dayKey(now);
  const logged = sessions.filter((s) => s.date === key).at(-1);
  const next = days[nextDay(sessions, days.length)];
  const week = plan.week[(now.getDay() + 6) % 7];

  if (logged)
    return (
      <div className={box} data-testid="train-card">
        <p>{t(TR.done, { name: logged.name, n: logged.sets.length })}</p>
        <Link href="/train/" className={action}>
          {TR.week}
        </Link>
      </div>
    );

  if (week?.lift == null)
    return (
      <div className={box} data-testid="train-card">
        <p>
          {t(TR.rest, { name: next.name })}
          {week?.cardio && <> {t(m.train.plan.cardio[week.cardio.kind], { n: week.cardio.minutes })}.</>}
        </p>
        <Link href="/train/" className={action}>
          {TR.week}
        </Link>
      </div>
    );

  const start = () => {
    startDraft(plan, days, days.indexOf(next), sessions, readinessOf(state, now).r);
    router.push("/train/");
  };
  return (
    <div className={box} data-testid="train-card">
      <p>
        <b className="font-semibold">{next.name}</b>
        <br />
        {t(TR.summary, { list: next.items.map((i) => i.name).join(" · "), n: next.minutes })}
      </p>
      <button type="button" className={action + " cursor-pointer"} onClick={start}>
        {TR.start}
      </button>
    </div>
  );
}

/** Today's food against the plan. Without a body plan the row keeps its usual line. */
export function FoodCard({ fallback }: { fallback: React.ReactNode }) {
  const { now } = useTenADay();
  const tr = useTraining();
  const body = useBody();
  const food = useFood();
  const today = now ? dayKey(now) : null;
  const base = useMemo(() => (body.profile && tr.setup ? targets(toPlanInput(body.profile, tr.setup)) : null), [body.profile, tr.setup]);
  // A 2-week check that falls due runs from Today as well as from Eat.
  useEffect(() => {
    if (base && today && tr.setup && !base.outcome.maintenanceOnly) checkIfDue(base, tr.setup.goal);
  }, [base, today, tr.setup]);
  if (!now || !today || !base || !tr.ready || !body.ready || !food.ready) return fallback;
  const plan = calibrated(base, base.outcome.maintenanceOnly ? null : body.cal, today);
  const day = dayOf(food, today);
  const walk = day.walk ? F.walked : F.noWalk;

  if (plan.outcome.hideNumbers)
    return (
      <div className={box} data-testid="food-card">
        <p>
          {t(F.habits, { n: proteinMeals(day) })} {walk}
        </p>
        <Link href="/eat/" className={action}>
          {F.open}
        </Link>
      </div>
    );

  const sum = totals(day.entries);
  const target = roundG(plan.protein);
  const meal = mealFor(now);
  return (
    <div className={box} data-testid="food-card">
      <p>
        {t(F.numbers, { eaten: n0(sum.kcal), kcal: n0(roundKcal(plan.kcal)), p: n0(sum.p), target })}. {walk}
      </p>
      <div className="h-1.5 rounded-full bg-line/60" aria-hidden="true">
        <div className="h-1.5 rounded-full bg-done" style={{ width: Math.min(100, Math.round((sum.p / target) * 100)) + "%" }} />
      </div>
      <Link href={"/eat/?add=" + meal} className={action}>
        {t(F.log, { meal: m.body.eat.mealNames[meal].toLowerCase() })}
      </Link>
    </div>
  );
}
