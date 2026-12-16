"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { dayKey } from "@/lib/day";
import { m, t } from "@/lib/labels";
import { nextCheck, plannedKgWeek } from "@/lib/body/calibrate";
import { RECOMP, roundKcal, targets } from "@/lib/body/plan";
import { bodyFatOf, lengthIn, toPlanInput, usesTarget, weightIn, type Profile } from "@/lib/body/profile";
import { checkResult, fatPath, fatPick, liftTrends, plannedOn, ratePerWeek, readings, rolling, type Lift } from "@/lib/body/progress";
import type { Units } from "@/lib/train/engine";
import { fromKg } from "@/lib/train/log";
import { useBody } from "./body-store";
import { LineChart, rangeOf, shortDate, Spark } from "./line-chart";
import { useTenADay } from "./store";
import { useTraining } from "./train-store";

/* Progress (spec M6): body fat path to target, 7-day weight average, waist, strength trend,
   and the 2-week checks. Reads what Eat and Train store; keeps nothing of its own. */

const P = m.progress;

const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const pct = (share: number, dp = 1) => (share * 100).toFixed(dp) + "%";
const signed = (x: number, text: string) => (x > 0 ? "+" : x < 0 ? "−" : "±") + text;
const lenUnit = (u: Units) => (u === "kg" ? "cm" : "in");

export function ProgressView() {
  const tr = useTraining();
  const body = useBody();
  const { now } = useTenADay();
  if (!tr.ready || !body.ready || !now) return null;
  const today = dayKey(now);

  if (!tr.setup) return <Empty text={P.needTrain} href="/train/" link={P.needTrainLink} />;
  const units = tr.setup.units;
  const lifts = liftTrends(tr.sessions);

  let bodyPart: ReactNode;
  if (!body.profile) bodyPart = <Empty text={P.noBody} href="/eat/" link={P.noBodyLink} />;
  else {
    const base = targets(toPlanInput(body.profile, tr.setup));
    if (base.outcome.maintenanceOnly) bodyPart = <p className="callout">{P.health}</p>;
    else bodyPart = <BodyParts profile={body.profile} goal={tr.setup.goal} base={base} body={body} units={units} today={today} />;
  }

  return (
    <div className="grid gap-8">
      {bodyPart}
      <Strength lifts={lifts} units={units} />
    </div>
  );
}

function Empty({ text, href, link }: { text: string; href: string; link: string }) {
  return (
    <div className="grid justify-items-start gap-3">
      <p className="callout">{text}</p>
      <Link href={href} className="font-semibold text-accent underline underline-offset-2">
        {link}
      </Link>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line pt-5" aria-labelledby={id} data-testid={id}>
      <h2 id={id} className="font-display text-h2 font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The headline number of a section, with what it is under it. */
function Stat({ value, sub }: { value: string; sub: string }) {
  return (
    <p className="grid">
      <b className="font-display text-stat leading-none font-bold">{value}</b>
      <span className="text-note text-muted">{sub}</span>
    </p>
  );
}

type BodyProps = {
  profile: Profile;
  goal: Parameters<typeof usesTarget>[0];
  base: ReturnType<typeof targets>;
  body: ReturnType<typeof useBody>;
  units: Units;
  today: string;
};

function BodyParts({ profile, goal, base, body, units, today }: BodyProps) {
  const { weights, cal } = body;
  // The path starts where the current answers were given: the last change resets it.
  const start = cal?.start ?? profile.started;
  const kg = (x: number) => weightIn(x, units).toFixed(1) + " " + units;
  const weightLine = rolling(weights, (w) => w.kg);
  const hasWeighs = weightLine.length > 0;

  /* ----- body fat ----- */
  const bf0 = bodyFatOf(profile);
  const target = usesTarget(goal) ? profile.targetBodyFat : null;
  const path = bf0 != null && target != null ? fatPath(start, profile.weightKg, bf0, target, profile.pace) : null;
  const pick = fatPick(profile.source, profile.heightCm, profile.sex);
  const fatLine = rolling(weights, pick);
  const fatDots = readings(weights, pick);
  const fatRange = rangeOf(start, today, fatLine, path?.finish);
  const fatNow = fatLine.at(-1);
  const fatPlannedNow = path ? plannedOn(path.fat, today) : null;
  const fatTarget = target != null ? { y: target, label: t(P.fat.target, { v: pct(target, 0) }) } : null;
  const showFat = target != null || fatLine.length > 0;

  /* ----- weight ----- */
  const weightRange = rangeOf(start, today, weightLine);
  const wNow = weightLine.at(-1);
  const rate = ratePerWeek(weightLine, today);
  const planned = plannedKgWeek(base);
  const plannedPath = path?.weight;

  /* ----- waist ----- */
  const waistLine = rolling(weights, (w) => w.waistCm);
  const waistNow = waistLine.at(-1);
  const cm = (x: number) => lengthIn(x, units).toFixed(1) + " " + lenUnit(units);
  const showWaist = waistLine.length > 0;

  return (
    <>
      {showFat && (
        <Section id="progress-fat" title={P.fat.title}>
          {fatNow ? (
            <Stat value={t(P.fat.now, { bf: pct(fatNow.y) })} sub={t(P.fat.nowSub, { date: shortDate(fatNow.date) })} />
          ) : (
            bf0 != null && <Stat value={t(P.fat.start, { bf: pct(bf0) })} sub={t(P.fat.startSub, { date: shortDate(start, true) })} />
          )}
          {target != null && (
            <p>
              {path
                ? t(P.fat.path, { target: pct(target, 0), date: shortDate(path.finish, true), pace: Math.round(profile.pace * 10000) / 100 + "%" })
                : profile.pace === RECOMP
                  ? t(P.fat.recomp, { target: pct(target, 0) })
                  : t(P.fat.noPath, { target: pct(target, 0) })}{" "}
              {fatPlannedNow != null && today > start && t(P.fat.plannedNow, { bf: pct(fatPlannedNow) })}
            </p>
          )}
          <LineChart
            label={P.fat.aria}
            {...fatRange}
            today={today}
            line={fatLine}
            dots={fatDots}
            planned={path?.fat}
            target={fatTarget}
            fmt={(v) => pct(v)}
            tick={(v) => pct(v, 0)}
            steps={[0.01, 0.02, 0.05, 0.1]}
          />
          {!fatLine.length && <p className="note">{profile.source === "scale" ? P.fat.none : P.fat.noneWaist}</p>}
          <p className="note leading-normal">{profile.source === "scale" ? P.fat.scale : P.fat.waist}</p>
        </Section>
      )}

      <Section id="progress-weight" title={P.weight.title}>
        {hasWeighs && wNow ? (
          <>
            <Stat value={kg(wNow.y)} sub={t(P.weight.nowSub, { date: shortDate(wNow.date) })} />
            <p>
              {t(P.weight.since, { d: signed(wNow.y - profile.weightKg, kg(Math.abs(wNow.y - profile.weightKg))), date: shortDate(start, true) })}{" "}
              {rate != null &&
                (Math.abs(planned) < 0.01
                  ? t(P.weight.rateHold, { rate: signed(rate, Math.abs(weightIn(rate, units)).toFixed(2) + " " + units) })
                  : t(P.weight.rate, {
                      rate: signed(rate, Math.abs(weightIn(rate, units)).toFixed(2) + " " + units),
                      planned: signed(planned, Math.abs(weightIn(planned, units)).toFixed(2) + " " + units),
                    }))}
            </p>
            <LineChart
              label={P.weight.aria}
              {...weightRange}
              today={today}
              line={weightLine}
              dots={readings(weights, (w) => w.kg)}
              planned={plannedPath}
              fmt={kg}
              tick={(v) => String(Math.round(weightIn(v, units) * 10) / 10)}
              steps={units === "kg" ? [0.5, 1, 2, 5, 10] : [0.4536, 0.9072, 2.268, 4.536, 9.072]}
            />
          </>
        ) : (
          <Empty text={P.noWeighs} href="/eat/" link={P.noWeighsLink} />
        )}
      </Section>

      {showWaist && waistNow && (
        <Section id="progress-waist" title={P.waist.title}>
          <Stat value={cm(waistNow.y)} sub={t(P.weight.nowSub, { date: shortDate(waistNow.date) })} />
          {waistLine.length > 1 && (
            <p>{t(P.waist.since, { d: signed(waistNow.y - waistLine[0].y, cm(Math.abs(waistNow.y - waistLine[0].y))), date: shortDate(waistLine[0].date, true) })}</p>
          )}
          <LineChart
            label={P.waist.aria}
            {...rangeOf(start, today, waistLine)}
            today={today}
            line={waistLine}
            dots={readings(weights, (w) => w.waistCm)}
            fmt={cm}
            tick={(v) => lengthIn(v, units).toFixed(0)}
            steps={units === "kg" ? [1, 2, 5, 10] : [2.54, 5.08, 12.7]}
          />
        </Section>
      )}

      {cal && <Checks cal={cal} />}
    </>
  );
}

function Checks({ cal }: { cal: NonNullable<ReturnType<typeof useBody>["cal"]> }) {
  const C = P.checks;
  const list = [...cal.checks].reverse();
  return (
    <Section id="progress-checks" title={C.title}>
      {list.length ? (
        <>
          <ul className="grid">
            {list.map((c) => {
              const r = checkResult(c);
              const what = r === "down" || r === "up" ? t(C[r], { n: n0(Math.abs(c.change)) }) : C[r];
              return (
                <li key={c.date} className="flex flex-wrap justify-between gap-x-4 border-b border-line py-2">
                  <span>
                    <span className="text-muted">{shortDate(c.date, true)}</span> · {what}
                  </span>
                  <span className="tabular-nums">{t(C.kcal, { kcal: n0(roundKcal(c.kcal)) })}</span>
                </li>
              );
            })}
          </ul>
          <p className="note">{t(C.next, { date: shortDate(nextCheck(cal), true) })}</p>
        </>
      ) : (
        <p>{t(C.first, { date: shortDate(nextCheck(cal), true) })}</p>
      )}
    </Section>
  );
}

function Strength({ lifts, units }: { lifts: Lift[]; units: Units }) {
  const S = P.strength;
  const value = (l: Lift, y: number) =>
    l.measure === "load" ? t(S.load, { v: Math.round(fromKg(y, units) * 2) / 2 + " " + units }) : t(S.reps, { v: n0(y) });
  const short = (l: Lift, y: number) => (l.measure === "load" ? Math.round(fromKg(y, units) * 2) / 2 + " " + units : n0(y));
  return (
    <Section id="progress-strength" title={S.title}>
      {lifts.length ? (
        <>
          <ul className="grid">
            {lifts.map((l) => {
              const a = l.points[0];
              const b = l.points.at(-1)!;
              const d = b.y - a.y;
              return (
                <li key={l.name} className="flex items-center justify-between gap-4 border-b border-line py-3">
                  <span className="grid min-w-0">
                    <b className="text-h3 font-semibold">{l.name}</b>
                    <span>{value(l, b.y)}</span>
                    <span className="text-note text-muted">
                      {l.points.length > 1 ? t(S.since, { d: signed(d, short(l, Math.abs(d))), date: shortDate(a.date, true) }) : t(S.first, { date: shortDate(a.date, true) })}
                    </span>
                  </span>
                  <Spark points={l.points} label={t(S.spark, { name: l.name, a: short(l, a.y), b: short(l, b.y) })} />
                </li>
              );
            })}
          </ul>
          <p className="note leading-normal">
            {S.note}
            {lifts.some((l) => l.measure === "reps") && " " + S.noteReps}
          </p>
        </>
      ) : (
        <Empty text={S.empty} href="/train/" link={S.emptyLink} />
      )}
    </Section>
  );
}
