"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { dayKey } from "@/lib/day";
import { m, t } from "@/lib/labels";
import { healthOutcome, paceOptions, RECOMP, roundG, roundKcal, STEP_BANDS, targets, targetWeight, type Answer, type StepBand, type Targets } from "@/lib/body/plan";
import {
  bodyFatOf,
  defaultTarget,
  FLOOR,
  inRange,
  lengthFrom,
  lengthIn,
  LIMITS,
  toPlanInput,
  usesTarget,
  weightFrom,
  weightIn,
  type BodySex,
  type FatSource,
  type Profile,
} from "@/lib/body/profile";
import type { Setup, Units } from "@/lib/train/engine";
import { calibrated } from "@/lib/body/calibrate";
import { stepOptions } from "@/lib/body/ask";
import { checkIfDue, saveProfile, useBody } from "./body-store";
import { BreakNote, CheckCard, WeighIn } from "./checkin";
import { EatToday } from "./eat";
import { useTenADay } from "./store";
import { useTraining } from "./train-store";
import { AskAI, WhatIf, whatIfLines } from "./ask-ai";
import { Button } from "./ui/button";

const B = m.body;

/* ---------- formatting ---------- */

const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const pct = (share: number) => Math.round(share * 100) + "%";
const ratePct = (r: number) => Math.round(r * 10000) / 100 + "%";
const kgLabel = (kg: number, u: Units) => weightIn(kg, u).toFixed(1) + " " + u;
const lenUnit = (u: Units) => (u === "kg" ? "cm" : "in");

function dateLabel(d: Date, now: Date): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString("en-GB", opts);
}

/* ---------- top level ---------- */

export function BodyView() {
  const tr = useTraining();
  const body = useBody();
  const { now } = useTenADay();
  const today = now ? dayKey(now) : null;
  const base = useMemo(() => (body.profile && tr.setup ? targets(toPlanInput(body.profile, tr.setup)) : null), [body.profile, tr.setup]);
  // The 2-week check runs when the plan is shown on or after its day.
  useEffect(() => {
    if (base && today && tr.setup && !base.outcome.maintenanceOnly) checkIfDue(base, tr.setup.goal);
  }, [base, today, tr.setup]);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const id = window.setTimeout(() => setSaved(false), 2500);
    return () => window.clearTimeout(id);
  }, [saved]);
  if (!tr.ready || !body.ready || !today) return null;

  if (!tr.setup)
    return (
      <div className="grid justify-items-start gap-3">
        <h1 className="text-title font-bold">{B.title}</h1>
        <p className="callout">{B.needTrain}</p>
        <Link href="/train/" className="font-semibold text-accent underline underline-offset-2">
          {B.needTrainLink}
        </Link>
      </div>
    );

  if (!body.profile || editing)
    return (
      <SetupFlow
        setup={tr.setup}
        initial={body.profile}
        onCancel={body.profile ? () => setEditing(false) : undefined}
        onDone={(p) => {
          saveProfile(p);
          setEditing(false);
          setSaved(true);
        }}
      />
    );

  const formula = base ?? targets(toPlanInput(body.profile, tr.setup));
  // Calibration only runs on plans with a deficit or surplus the person chose, never after a health flag.
  const cal = formula.outcome.maintenanceOnly ? null : body.cal;
  const plan = calibrated(formula, cal, today);
  const steady = calibrated(formula, cal && { ...cal, breakUntil: null }, today);
  const units = tr.setup.units;
  return (
    <EatToday
      plan={plan}
      started={body.profile.started}
      top={
        cal && (
          <>
            <BreakNote plan={plan} cal={cal} />
            <CheckCard base={formula} cal={cal} units={units} today={today} />
          </>
        )
      }
      weigh={cal && <WeighIn weights={body.weights} cal={cal} units={units} today={today} scale={body.profile.source === "scale"} />}
    >
      <details className="border-y border-line py-3">
        <summary className="cursor-pointer font-display text-xl font-bold">{m.body.eat.plan}</summary>
        <div className="mt-4 grid gap-4">
          <PlanBody profile={body.profile} setup={tr.setup} plan={steady} delta={steady.kcal - formula.kcal} />
          <div>
            <Button type="button" variant="ghost" onClick={() => setEditing(true)}>
              {B.plan.edit}
            </Button>
          </div>
        </div>
      </details>
      {saved && (
        <p className="toast" role="status">
          {B.plan.saved}
        </p>
      )}
    </EatToday>
  );
}

/* ---------- setup ---------- */

type Step = "start" | "about" | "health" | "target" | "plan";
type HealthForm = { pregnant: Answer | null; eatingDisorder: Answer | null; condition: Answer | null };

type Form = {
  sex: BodySex | null;
  age: string;
  height: string;
  weight: string;
  source: FatSource;
  fat: string;
  waist: string;
  steps: StepBand | null;
  health: HealthForm;
  target: number | null;
  pace: number;
};

const str = (x: number | null | undefined, digits = 0) => (x == null ? "" : String(Math.round(x * 10 ** digits) / 10 ** digits));
const parse = (s: string) => parseFloat(s.replace(",", "."));

function initialForm(p: Profile | null, s: Setup): Form {
  const u = s.units;
  if (p)
    return {
      sex: p.sex,
      age: String(p.age),
      height: str(lengthIn(p.heightCm, u), u === "kg" ? 0 : 1),
      weight: str(weightIn(p.weightKg, u), 1),
      source: p.source,
      fat: p.bodyFat == null ? "" : str(p.bodyFat * 100, 1),
      waist: p.waistCm == null ? "" : str(lengthIn(p.waistCm, u), 1),
      steps: p.steps,
      health: { ...p.health },
      target: p.targetBodyFat,
      pace: p.pace,
    };
  return {
    sex: s.sex === "male" || s.sex === "female" ? s.sex : null,
    age: s.age ? String(s.age) : "",
    height: "",
    weight: "",
    source: "scale",
    fat: "",
    waist: "",
    steps: null,
    health: { pregnant: null, eatingDisorder: null, condition: null },
    target: null,
    pace: 0.0075,
  };
}

/** The numbers typed so far, in kg and cm, and which ones are off. */
function measure(f: Form, u: Units) {
  const age = parse(f.age);
  const heightCm = lengthFrom(parse(f.height), u);
  const weightKg = weightFrom(parse(f.weight), u);
  const bodyFat = parse(f.fat) / 100;
  const waistCm = lengthFrom(parse(f.waist), u);
  const bad = {
    sex: !f.sex,
    age: !inRange(age, LIMITS.age),
    height: !inRange(heightCm, LIMITS.heightCm),
    weight: !inRange(weightKg, LIMITS.weightKg),
    fat: f.source === "scale" && !inRange(bodyFat, LIMITS.bodyFat),
    waist: f.source === "waist" && !inRange(waistCm, LIMITS.waistCm),
    steps: !f.steps,
  };
  return { age, heightCm, weightKg, bodyFat, waistCm, bad, ok: !Object.values(bad).some(Boolean) };
}

function toProfile(f: Form, u: Units, started: string): Profile | null {
  const x = measure(f, u);
  const h = f.health;
  if (!x.ok || !h.pregnant || !h.eatingDisorder || !h.condition) return null;
  return {
    sex: f.sex!,
    age: Math.round(x.age),
    heightCm: x.heightCm,
    weightKg: x.weightKg,
    source: f.source,
    bodyFat: f.source === "scale" ? x.bodyFat : null,
    waistCm: f.source === "waist" ? x.waistCm : null,
    steps: f.steps!,
    health: { pregnant: h.pregnant, eatingDisorder: h.eatingDisorder, condition: h.condition },
    targetBodyFat: f.target,
    pace: f.pace,
    started,
  };
}

function SetupFlow({
  setup,
  initial,
  onDone,
  onCancel,
}: {
  setup: Setup;
  initial: Profile | null;
  onDone: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const u = setup.units;
  const [f, setF] = useState<Form>(() => initialForm(initial, setup));
  const [step, setStep] = useState<Step>(initial ? "about" : "start");
  const [tried, setTried] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));

  useEffect(() => {
    // Move focus to the new heading so screen readers hear each step; not on first render.
    if (first.current) {
      first.current = false;
      return;
    }
    head.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  const x = measure(f, u);
  const age = inRange(x.age, LIMITS.age) ? x.age : 30;
  const answered = !!(f.health.pregnant && f.health.eatingDisorder && f.health.condition);
  const outcome = answered ? healthOutcome(f.health as Profile["health"], age) : null;
  const withTarget = usesTarget(setup.goal) && !outcome?.maintenanceOnly;
  const steps: Step[] = ["about", "health", ...(withTarget ? (["target"] as Step[]) : []), "plan"];
  const profile = toProfile({ ...f, target: withTarget ? f.target : null }, u, initial?.started ?? dayKey(new Date()));

  const go = (s: Step) => {
    setTried(false);
    setStep(s);
  };
  const idx = steps.indexOf(step);
  const back = () => (idx > 0 ? go(steps[idx - 1]) : initial ? onCancel?.() : go("start"));
  const next = () => {
    if (step === "about" && !x.ok) return setTried(true);
    if (step === "health" && !answered) return setTried(true);
    const to = steps[idx + 1];
    if (to === "target" && f.target == null) {
      const bf = bodyFatOf({ source: f.source, bodyFat: x.bodyFat, waistCm: x.waistCm, heightCm: x.heightCm, sex: f.sex! });
      if (bf != null) set({ target: defaultTarget(bf, f.sex!) });
    }
    go(to);
  };

  if (step === "start") return <Start head={head} onStart={() => go("about")} />;

  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (step === "plan" && profile) onDone(profile);
        else next();
      }}
    >
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between">
          <button type="button" onClick={back} aria-label={B.back} className="-ml-3 flex size-11 items-center justify-center text-ink">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <span className="label">{t(B.step, { n: idx + 1, total: steps.length })}</span>
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s} className={"h-1 rounded-full " + (i <= idx ? "bg-accent" : "bg-line")} />
          ))}
        </div>
      </div>

      {step === "about" && <About f={f} set={set} u={u} x={x} tried={tried} head={head} />}
      {step === "health" && <HealthCheck f={f} set={set} age={x.age} tried={tried} head={head} />}
      {step === "target" && <Target f={f} set={set} u={u} x={x} goal={setup.goal} head={head} />}
      {step === "plan" && profile && (
        <div className="grid gap-4">
          <h1 ref={head} tabIndex={-1} className="text-title font-bold outline-none">
            {B.plan.title}
          </h1>
          <PlanBody profile={profile} setup={setup} plan={targets(toPlanInput(profile, setup))} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="min-h-12 px-6 text-lg">
          {step === "plan" ? B.plan.button : step === "target" ? B.target.button : B.next}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {m.train.setup.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

type Head = { head: React.RefObject<HTMLHeadingElement | null> };

function Title({ head, children }: Head & { children: React.ReactNode }) {
  return (
    <h1 ref={head} tabIndex={-1} className="text-title font-bold outline-none">
      {children}
    </h1>
  );
}

function Start({ head, onStart }: Head & { onStart: () => void }) {
  const S = B.start;
  return (
    <div className="grid gap-6">
      <span className="justify-self-start rounded-chip bg-accent-soft px-2 py-0.5 font-mono text-micro tracking-label text-accent uppercase">{S.badge}</span>
      <Title head={head}>{S.title}</Title>
      <p className="max-w-read text-lg text-muted">{S.lead}</p>
      <ol className="grid gap-4 border-t border-line pt-5">
        {S.points.map((p, i) => (
          <li key={p} className="flex gap-3.5">
            <span className="mono pt-0.5 text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
            <span>{p}</span>
          </li>
        ))}
      </ol>
      <div className="grid justify-items-start gap-2">
        <Button type="button" className="min-h-12 px-6 text-lg" onClick={onStart}>
          {S.button}
        </Button>
        <p className="note">{S.foot}</p>
      </div>
    </div>
  );
}

type Measured = ReturnType<typeof measure>;
type StepProps = Head & { f: Form; set: (p: Partial<Form>) => void };

function Tiles<V extends string>({
  name,
  legend,
  hint,
  choices,
  value,
  onChange,
  invalid,
  cols,
  plain,
}: {
  name: string;
  legend: string;
  hint?: string;
  choices: { value: V; label: string }[];
  value: V | null;
  onChange: (v: V) => void;
  invalid?: boolean;
  cols?: string;
  /** A question in a sentence rather than a short label. */
  plain?: boolean;
}) {
  const look = plain ? "mb-1.5! font-sans! text-body-sm! leading-snug! font-normal!" : "label mb-1! font-mono! text-caption! font-normal!";
  return (
    <fieldset className="q" aria-invalid={invalid || undefined}>
      <legend className={look + (invalid ? " text-accent!" : "")}>{legend}</legend>
      {hint && <p className="note">{hint}</p>}
      <div className="opts mt-0!" style={cols ? { gridTemplateColumns: cols } : undefined}>
        {choices.map((c) => (
          <label key={c.value} className="opt">
            <input type="radio" name={name} value={c.value} checked={value === c.value} onChange={() => onChange(c.value)} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function NumberField({
  label,
  value,
  onChange,
  invalid,
  decimal,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  decimal?: boolean;
  className?: string;
}) {
  return (
    <label className={"grid gap-1.5 " + (className ?? "")}>
      <span className={"label" + (invalid ? " text-accent!" : "")}>{label}</span>
      <input
        className={"field mono w-full text-lg" + (invalid ? " border-accent!" : "")}
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function About({ f, set, u, x, tried, head }: StepProps & { u: Units; x: Measured; tried: boolean }) {
  const A = B.about;
  const bad = tried ? x.bad : ({} as Partial<Measured["bad"]>);
  const est = f.source === "waist" && !x.bad.waist && !x.bad.height && f.sex ? bodyFatOf({ ...x, source: "waist", sex: f.sex }) : null;
  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <Title head={head}>{A.title}</Title>
        <p className="text-muted">
          {A.lead} {t(A.units, { units: u === "kg" ? "kg and cm" : "lb and inches" })}
        </p>
      </div>
      <Tiles
        name="sex"
        legend={A.sex}
        hint={A.sexHint}
        cols="repeat(2, minmax(0, 1fr))"
        choices={(["male", "female"] as const).map((k) => ({ value: k, label: A.sexes[k] }))}
        value={f.sex}
        onChange={(v) => set({ sex: v })}
        invalid={bad.sex}
      />
      <div className="grid grid-cols-3 gap-2.5">
        <NumberField label={A.age} value={f.age} onChange={(v) => set({ age: v })} invalid={bad.age} />
        <NumberField label={t(A.height, { unit: lenUnit(u) })} value={f.height} onChange={(v) => set({ height: v })} invalid={bad.height} decimal={u !== "kg"} />
        <NumberField label={t(A.weight, { unit: u })} value={f.weight} onChange={(v) => set({ weight: v })} invalid={bad.weight} decimal />
      </div>
      <div className="grid gap-3">
        <Tiles
          name="source"
          legend={A.fat}
          cols="repeat(2, minmax(0, 1fr))"
          choices={(["scale", "waist"] as const).map((k) => ({ value: k, label: A.sources[k] }))}
          value={f.source}
          onChange={(v) => set({ source: v })}
        />
        {f.source === "scale" ? (
          <>
            <label className="flex items-center gap-2.5">
              <input
                className={"field mono w-24 text-lg" + (bad.fat ? " border-accent!" : "")}
                type="text"
                inputMode="decimal"
                aria-label={A.fatLabel}
                aria-invalid={bad.fat || undefined}
                value={f.fat}
                onChange={(e) => set({ fat: e.target.value })}
              />
              <span className="text-lg">%</span>
            </label>
            <p className="note leading-normal">{A.scaleNote}</p>
          </>
        ) : (
          <>
            <label className="flex items-center gap-2.5">
              <input
                className={"field mono w-24 text-lg" + (bad.waist ? " border-accent!" : "")}
                type="text"
                inputMode="decimal"
                aria-invalid={bad.waist || undefined}
                value={f.waist}
                onChange={(e) => set({ waist: e.target.value })}
              />
              <span>{t(A.waistLabel, { unit: lenUnit(u) })}</span>
            </label>
            {est != null && (
              <p className="callout" role="status">
                {t(A.waistEstimate, { pct: pct(est) })}
              </p>
            )}
          </>
        )}
      </div>
      <Tiles
        name="steps"
        legend={A.steps}
        hint={A.stepsHint}
        cols="repeat(2, minmax(0, 1fr))"
        choices={STEP_BANDS.map((k) => ({ value: k, label: A.stepBands[k] }))}
        value={f.steps}
        onChange={(v) => set({ steps: v })}
        invalid={bad.steps}
      />
      {tried && !x.ok && (
        <p className="callout" role="alert">
          {A.invalid}
        </p>
      )}
    </div>
  );
}

function HealthCheck({ f, set, age, tried, head }: StepProps & { age: number; tried: boolean }) {
  const H = B.health;
  const keys = ["pregnant", "eatingDisorder", "condition"] as const;
  const minor = age < 18;
  const answered = keys.every((k) => f.health[k]);
  const out = answered ? healthOutcome(f.health as Profile["health"], age) : null;
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <Title head={head}>{H.title}</Title>
        <p className="text-muted">{H.lead}</p>
      </div>
      <div className="border-t border-line">
        <div className="flex items-baseline justify-between gap-3 border-b border-line py-3">
          <span>{H.under18}</span>
          <span className="mono text-note whitespace-nowrap text-muted">{t(H.fromAge, { answer: minor ? H.answers.yes : H.answers.no })}</span>
        </div>
        {keys.map((k) => (
          <div key={k} className="border-b border-line py-2.5">
            <Tiles
              name={k}
              legend={H.questions[k]}
              cols="1fr 1fr 1.6fr"
              plain
              choices={(["yes", "no", "skip"] as const).map((a) => ({ value: a, label: H.answers[a] }))}
              value={f.health[k]}
              onChange={(v) => set({ health: { ...f.health, [k]: v } })}
              invalid={tried && !f.health[k]}
            />
          </div>
        ))}
      </div>
      {(out?.maintenanceOnly || (minor && !out)) && (
        <div className="callout" role="status">
          <b className="font-semibold">{H.flagged}</b> {H.flaggedBody}
          {out?.hideNumbers && <span className="mt-1.5 block">{H.habits}</span>}
        </div>
      )}
      {tried && !answered && (
        <p className="callout" role="alert">
          {H.unanswered}
        </p>
      )}
    </div>
  );
}

function Target({ f, set, u, x, goal, head }: StepProps & { u: Units; x: Measured; goal: Setup["goal"] }) {
  const T = B.target;
  const sex = f.sex!;
  const bf = bodyFatOf({ ...x, source: f.source, sex })!;
  const target = f.target ?? defaultTarget(bf, sex);
  const lo = FLOOR[sex];
  const hi = Math.max(lo, Math.round(bf * 100) / 100);
  const step = (d: number) => set({ target: Math.min(hi, Math.max(lo, Math.round((target + d) * 100) / 100)) });
  const goalKg = targetWeight(x.weightKg, bf, target);
  const toLose = x.weightKg - goalKg;
  const now = new Date();
  const paces = paceOptions(x.weightKg, bf, target, now);
  const est = f.source === "waist";
  return (
    <div className="grid gap-4">
      <Title head={head}>{T.title}</Title>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-card border border-line bg-surface px-3.5 py-3">
          <span className="label block">{T.now}</span>
          <b className="stat text-stat">{(est ? "~" : "") + pct(bf)}</b>
          <span className="mono text-note text-muted">{kgLabel(x.weightKg, u)}</span>
        </div>
        <div className="rounded-card border border-ink bg-surface px-3.5 py-3">
          <span className="label block">{T.target}</span>
          <div className="flex items-center justify-between">
            <button type="button" aria-label={T.lower} disabled={target <= lo} onClick={() => step(-0.01)} className="-ml-2 size-11 text-2xl disabled:opacity-30">
              −
            </button>
            <b className="stat text-stat" aria-live="polite">
              {pct(target)}
            </b>
            <button type="button" aria-label={T.raise} disabled={target >= hi} onClick={() => step(0.01)} className="-mr-2 size-11 text-2xl disabled:opacity-30">
              +
            </button>
          </div>
          {/* Keeping weight swaps fat for muscle, so the target weight is today's. */}
          <span className="mono text-note text-muted">{t(T.about, { kg: kgLabel(goal === "fatloss" && f.pace === RECOMP ? x.weightKg : goalKg, u) })}</span>
        </div>
      </div>
      <p className="note leading-normal">{toLose > 0.05 ? t(T.toLose, { kg: kgLabel(toLose, u) }) : T.atTarget}</p>

      {goal === "fatloss" && toLose > 0.05 && (
        <fieldset className="q">
          <legend className="label mb-1! font-mono! text-caption! font-normal!">{T.pace}</legend>
          <div className="grid gap-2">
            {paces.map((p) => (
              <label key={p.rate} className="relative block">
                <input
                  type="radio"
                  name="pace"
                  className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                  checked={f.pace === p.rate}
                  onChange={() => set({ pace: p.rate })}
                />
                <span className="block min-h-11 rounded-card border border-line bg-surface px-3.5 py-2.5 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-[var(--bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                  <span className="flex items-baseline justify-between gap-2">
                    <b className="font-semibold">{t(T.perWeek, { rate: ratePct(p.rate) })}</b>
                    <span className="mono text-sm">{t(T.weeks, { n: Math.round(p.weeks) })}</span>
                  </span>
                  <span className="mt-0.5 flex items-baseline justify-between gap-2 text-note opacity-85">
                    <span>
                      {T.paces[String(p.rate) as keyof typeof T.paces]} · {t(T.kcal, { kcal: n0(roundKcal(p.deficit)) })}
                    </span>
                    <span className="mono whitespace-nowrap">{t(T.finish, { date: dateLabel(p.finish, now) })}</span>
                  </span>
                </span>
              </label>
            ))}
            <label className="relative block">
              <input
                type="radio"
                name="pace"
                className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                checked={f.pace === RECOMP}
                onChange={() => set({ pace: RECOMP })}
              />
              <span className="block min-h-11 rounded-card border border-line bg-surface px-3.5 py-2.5 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-[var(--bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                <span className="flex items-baseline justify-between gap-2">
                  <b className="font-semibold">{T.recomp}</b>
                  <span className="mono text-sm">{T.recompSide}</span>
                </span>
                <span className="mt-0.5 block text-note opacity-85">{T.recompSub}</span>
              </span>
            </label>
          </div>
          <p className="note mt-1 leading-normal">{f.pace === RECOMP ? T.recompNote : T.finishNote}</p>
        </fieldset>
      )}
      {goal === "health" && toLose > 0.05 && <p className="note leading-normal">{T.healthNote}</p>}
    </div>
  );
}

/* ---------- the plan ---------- */

function PlanBody({ profile, setup, plan, delta = 0 }: { profile: Profile; setup: Setup; plan: Targets; delta?: number }) {
  const P = B.plan;
  const goal = m.train.setup.goals[setup.goal][0];
  const bf = bodyFatOf(profile);
  const target = usesTarget(setup.goal) && !plan.outcome.maintenanceOnly ? profile.targetBodyFat : null;

  if (plan.outcome.hideNumbers)
    return (
      <div className="grid gap-3">
        <p className="text-muted">{goal}</p>
        <p className="callout">{P.habitsLead}</p>
        <p className="note leading-normal">{P.habitsNote}</p>
      </div>
    );

  const weekly = Math.abs(plan.weeklyRate * profile.weightKg);
  const recomp = setup.goal === "fatloss" && profile.pace === RECOMP && target != null;
  const sub = [
    goal,
    target != null && bf != null ? pct(bf) + " to " + pct(target) : null,
    recomp ? P.recomp : weekly > 0.05 ? t(P.perWeek, { kg: kgLabel(weekly, setup.units) }) : P.maintenance,
  ]
    .filter(Boolean)
    .join(" · ");
  const kcal = roundKcal(plan.kcal);
  const macros = [
    { key: "protein", g: plan.protein, k: 4, hint: P.proteinHint, bar: "bg-done" },
    { key: "fat", g: plan.fat, k: 9, hint: P.fatHint, bar: "bg-muted" },
    { key: "carbs", g: plan.carbs, k: 4, hint: P.carbsHint, bar: "bg-muted" },
  ] as const;
  const stepsLabel = B.about.stepBands[profile.steps].toLowerCase();
  const adjustLabel =
    plan.capped.includes("resting")
      ? P.raised
      : plan.adjust === 0
        ? P.none
        : setup.goal === "fatloss"
          ? t(P.deficit, { rate: ratePct(-plan.weeklyRate) })
          : setup.goal === "health"
            ? P.healthCut
            : P.surplus;
  const signed = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + n0(Math.abs(x));
  const rows: [string, string][] = [
    [profile.source === "scale" ? P.restingLean : P.restingBasic, n0(roundKcal(plan.resting))],
    [t(P.factor, { factor: plan.factor, days: setup.days, steps: stepsLabel }), n0(roundKcal(plan.maintenance))],
    [adjustLabel, signed(roundKcal(plan.kcal - delta) - roundKcal(plan.maintenance))],
    ...(Math.round(delta) !== 0 ? [[m.body.eat.check.fromChecks, signed(kcal - roundKcal(plan.kcal - delta))] as [string, string]] : []),
  ];
  const options = stepOptions(toPlanInput(profile, setup), delta);
  const whatIf = whatIfLines(options, profile.steps);
  const u = setup.units;
  const askParts = {
    about: [
      P.aboutSex[profile.sex] + ", " + t(P.aboutAge, { age: profile.age }),
      Math.round(lengthIn(profile.heightCm, u)) + " " + lenUnit(u) + ", " + kgLabel(profile.weightKg, u),
      ...(bf != null ? [t(P.aboutBodyFat, { pct: pct(bf), source: P.fatSource[profile.source] })] : []),
      t(P.aboutTraining, { days: setup.days, steps: stepsLabel }),
      t(P.aboutGoal, { goal: sub }),
    ],
    rows,
    total: P.daily + ": " + n0(kcal) + " " + P.kcalUnit,
    macros: `${P.protein} ${roundG(plan.protein)} g · ${P.fat.toLowerCase()} ${roundG(plan.fat)} g · ${P.carbs.toLowerCase()} ${roundG(plan.carbs)} g`,
    whatIf: whatIf.lines,
    notes: [...(plan.outcome.maintenanceOnly ? [P.flaggedNote] : []), ...(whatIf.capNote ? [whatIf.capNote] : [])],
  };

  return (
    <div className="grid gap-4">
      <p className="text-muted">{sub}</p>
      {plan.outcome.maintenanceOnly && (
        <p className="callout">
          <b className="font-semibold">{B.health.flagged}</b> {B.health.flaggedBody}
        </p>
      )}
      <div className="rounded-card border border-line bg-surface px-4 py-3.5">
        <div className="flex items-baseline gap-2">
          <b className="stat text-stat-lg">{n0(kcal)}</b>
          <span className="text-muted">{P.kcalUnit}</span>
        </div>
        <div className="mt-3.5 grid gap-2.5">
          {macros.map((x) => (
            <div key={x.key}>
              <div className="flex justify-between text-sm">
                <span>
                  <b className="font-semibold">{P[x.key]}</b> · {x.hint}
                </span>
                <span className="mono">{roundG(x.g)} g</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-line/60" aria-hidden="true">
                <div className={"h-2 rounded-full " + x.bar} style={{ width: Math.round(((x.g * x.k) / plan.kcal) * 100) + "%" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <span className="label mb-1.5 block">{P.how}</span>
        <dl className="text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-line py-1.5">
              <dt>{k}</dt>
              <dd className="mono">{v}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 py-1.5 font-semibold">
            <dt>{P.daily}</dt>
            <dd className="mono">{n0(kcal)}</dd>
          </div>
        </dl>
      </div>
      <p className="note leading-normal">{P.note}</p>
      <WhatIf options={options} current={profile.steps} days={setup.days} />
      <AskAI parts={askParts} />
    </div>
  );
}

