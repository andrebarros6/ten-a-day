"use client";

import { useState } from "react";
import { average, calibrated, addDays, deficitDays, nextCheck, onBreak, WAIST_NOISE_CM, type Calibration, type Check, type Weigh } from "@/lib/body/calibrate";
import { roundKcal, type Targets } from "@/lib/body/plan";
import { lengthFrom, lengthIn, LIMITS, weightFrom, weightIn } from "@/lib/body/profile";
import { m, t } from "@/lib/labels";
import type { Units } from "@/lib/train/engine";
import { dismissCheck, logWeigh, takeBreak } from "./body-store";
import { Button } from "./ui/button";

/* The weekly weigh-in, the 2-week check's message and the diet break note, on Eat. */

const W = m.body.eat.weigh;
const C = m.body.eat.check;

const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const kgText = (kg: number, u: Units) => weightIn(kg, u).toFixed(1) + " " + u;
const waistUnit = (u: Units) => (u === "kg" ? "cm" : "in");
const rateText = (kg: number, u: Units) => (kg > 0 ? "+" : kg < 0 ? "−" : "") + Math.abs(weightIn(kg, u)).toFixed(2) + " " + u;
const parse = (s: string) => parseFloat(s.replace(",", "."));
export const dateText = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** The latest check, until it is dismissed. */
export function CheckCard({ base, cal, units, today }: { base: Targets; cal: Calibration; units: Units; today: string }) {
  const check = cal.checks.at(-1);
  if (!check || check.seen) return null;
  const kcal = n0(roundKcal(check.kcal));
  const dir = check.planned < -0.01 ? "loss" : check.planned > 0.01 ? "gain" : "hold";
  const breakKcal = n0(roundKcal(calibrated(base, { ...cal, breakUntil: addDays(today, 1) }, today).kcal));
  const offer = check.breakOffer && !onBreak(cal, today);

  return (
    <section className="grid gap-3 rounded-card border border-line bg-surface px-4 py-3.5" aria-labelledby="check-title" data-testid="check">
      <h2 id="check-title" className="font-display text-h3 font-bold">
        {C.title}
      </h2>
      <p>{verdict(check, dir, kcal, units)}</p>
      <p className="note leading-normal">{C.why}</p>
      {offer && <p className="callout">{t(C.breakOffer, { weeks: Math.floor(deficitDays(cal, today) / 7), kcal: breakKcal })}</p>}
      <div className="flex flex-wrap gap-2">
        {offer && (
          <>
            <Button type="button" onClick={() => takeBreak(1)}>
              {C.break1}
            </Button>
            <Button type="button" onClick={() => takeBreak(2)}>
              {C.break2}
            </Button>
          </>
        )}
        <Button type="button" variant="ghost" onClick={dismissCheck}>
          {C.ok}
        </Button>
      </div>
    </section>
  );
}

function verdict(c: Check, dir: "loss" | "gain" | "hold", kcal: string, u: Units): string {
  if (c.outcome === "few" || c.avgA == null || c.avgB == null || c.actual == null) return t(C.few, { kcal });
  const n = n0(Math.abs(c.change));
  if (c.by === "fat" && c.fatA != null && c.fatB != null) {
    const fat = c.fatB - c.fatA;
    const trend = t(C.trendFat, {
      a: kgText(c.fatA, u),
      b: kgText(c.fatB, u),
      actual: rateText(fat, u),
      planned: rateText(c.planned, u),
      lean: rateText(c.actual - fat, u),
    });
    if (c.outcome === "onTrack") return trend + " " + t(C.onTrack, { kcal });
    if (c.floored && c.change === 0) return trend + " " + t(C.floored, { kcal });
    return trend + " " + t(c.outcome === "above" ? C.fatAbove : C.fatBelow, { n, kcal });
  }
  const trend = t(C.trend, {
    a: kgText(c.avgA, u),
    b: kgText(c.avgB, u),
    actual: rateText(c.actual, u),
    planned: dir === "hold" ? C.plannedHold : rateText(c.planned, u),
  });
  if (c.outcome === "onTrack") return trend + " " + t(C.onTrack, { kcal });
  if (c.outcome === "held") {
    const waist = c.waistA != null && c.waistB != null && c.waistA - c.waistB >= WAIST_NOISE_CM;
    return (
      trend +
      " " +
      (waist
        ? t(C.heldWaist, { d: lengthIn(c.waistA! - c.waistB!, u).toFixed(1) + " " + waistUnit(u), kcal })
        : t(C.heldBf, { d: (((c.bfA ?? 0) - (c.bfB ?? 0)) * 100).toFixed(1), kcal }))
    );
  }
  if (c.floored && c.change === 0) return trend + " " + t(C.floored, { kcal });
  return trend + " " + t(C[c.outcome][dir], { n, kcal });
}

export function BreakNote({ plan, cal }: { plan: Targets & { onBreak: boolean }; cal: Calibration }) {
  if (!plan.onBreak || !cal.breakUntil) return null;
  return (
    <p className="callout" data-testid="break">
      {t(C.onBreak, { kcal: n0(roundKcal(plan.kcal)), date: dateText(addDays(cal.breakUntil, -1)) })}
    </p>
  );
}

/** Today's weigh-in, the 7-day average and when the next check runs. */
export function WeighIn({
  weights,
  cal,
  units,
  today,
  scale,
}: {
  weights: Record<string, Weigh>;
  cal: Calibration;
  units: Units;
  today: string;
  /** Body fat comes from a scale or scan: ask for a reading at each weigh-in. */
  scale: boolean;
}) {
  const logged = weights[today];
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ kg: "", waist: "", bf: "" });
  const [tried, setTried] = useState(false);
  const from = addDays(today, -6);
  const week = average(weights, from, 7);
  const weekWaist = average(weights, from, 7, (w) => w.waistCm);
  const weekBf = average(weights, from, 7, (w) => w.bf);
  const wu = waistUnit(units);

  const kg = weightFrom(parse(f.kg), units);
  const waist = f.waist.trim() === "" ? null : lengthFrom(parse(f.waist), units);
  const bf = !scale || f.bf.trim() === "" ? null : parse(f.bf) / 100;
  const kgOk = Number.isFinite(kg) && kg >= LIMITS.weightKg[0] && kg <= LIMITS.weightKg[1];
  const waistOk = waist == null || (Number.isFinite(waist) && waist >= LIMITS.waistCm[0] && waist <= LIMITS.waistCm[1]);
  const bfOk = bf == null || (Number.isFinite(bf) && bf >= LIMITS.bodyFat[0] && bf <= LIMITS.bodyFat[1]);
  const ok = kgOk && waistOk && bfOk;

  const parts = (k: number, w: number | null, b: number | null) =>
    [
      kgText(k, units),
      w != null ? t(W.waistPart, { v: lengthIn(w, units).toFixed(1) + " " + wu }) : null,
      b != null ? t(W.bfPart, { v: (b * 100).toFixed(1) + "%" }) : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const open = () => {
    setF({
      kg: logged ? weightIn(logged.kg, units).toFixed(1) : "",
      waist: logged?.waistCm != null ? lengthIn(logged.waistCm, units).toFixed(1) : "",
      bf: logged?.bf != null ? (logged.bf * 100).toFixed(1) : "",
    });
    setTried(false);
    setEditing(true);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return setTried(true);
    logWeigh({
      kg: Math.round(kg * 100) / 100,
      waistCm: waist == null ? null : Math.round(waist * 10) / 10,
      bf: bf == null ? null : Math.round(bf * 1000) / 1000,
    });
    setEditing(false);
  };
  const lim = (x: readonly [number, number], fn: (v: number, u: Units) => number) => x.map((v) => Math.round(fn(v, units)));
  const [lo, hi] = lim(LIMITS.weightKg, weightIn);
  const [wlo, whi] = lim(LIMITS.waistCm, lengthIn);

  return (
    <section className="grid gap-2.5 border-t border-line pt-4" aria-labelledby="weigh-title" data-testid="weigh-in">
      <h2 id="weigh-title" className="label">
        {W.label}
      </h2>
      {logged && !editing ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{t(W.today, { parts: parts(logged.kg, logged.waistCm, logged.bf) })}</p>
          <Button type="button" variant="ghost" onClick={open}>
            {W.change}
          </Button>
        </div>
      ) : (
        <form className="grid gap-3" onSubmit={save} noValidate>
          <div className={"grid items-end gap-3 " + (scale ? "grid-cols-3" : "grid-cols-2")}>
            <Field label={t(W.weight, { u: units })} value={f.kg} invalid={tried && !kgOk} onChange={(v) => setF((x) => ({ ...x, kg: v }))} />
            <Field label={t(W.waist, { u: wu })} value={f.waist} invalid={tried && !waistOk} onChange={(v) => setF((x) => ({ ...x, waist: v }))} />
            {scale && <Field label={W.bf} value={f.bf} invalid={tried && !bfOk} onChange={(v) => setF((x) => ({ ...x, bf: v }))} />}
          </div>
          <p className="note -mt-1">{scale ? W.optional : W.optionalWaist}</p>
          {tried && !ok && (
            <p className="text-sm text-accent" role="alert">
              {t(W.invalid, { lo, hi, u: units, wlo, whi, wu })}
            </p>
          )}
          <div>
            <Button type="submit">{W.save}</Button>
          </div>
        </form>
      )}
      {week.avg != null && (
        <p className="text-body-sm">
          {t(week.n === 1 ? W.averageOne : W.average, { parts: parts(week.avg, weekWaist.avg, weekBf.avg), n: week.n })}
        </p>
      )}
      <p className="note leading-normal">
        {t(W.next, { date: dateText(nextCheck(cal)) })} {scale ? W.tip : W.tipWaist}
      </p>
    </section>
  );
}

function Field({ label, value, invalid, onChange }: { label: string; value: string; invalid: boolean; onChange: (v: string) => void }) {
  return (
    <label className="grid gap-1.5">
      <span className={"label" + (invalid ? " text-accent!" : "")}>{label}</span>
      <input
        className={"field mono w-full text-lg" + (invalid ? " border-accent!" : "")}
        type="text"
        inputMode="decimal"
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
