"use client";

import { useEffect, useState } from "react";
import { m, t } from "@/lib/labels";
import { EX } from "@/lib/train/exercises";
import {
  GOALS,
  HOME_KIT,
  LEVELS,
  MINUTES,
  normalize,
  options,
  type Day,
  type Item,
  type LiftKey,
  type Plan,
  type Setup,
} from "@/lib/train/engine";
import {
  nextDay,
  readiness,
  setsFor,
  suggest,
  type Draft,
  type DraftRow,
  type Readiness,
  type SessionLog,
  type Suggestion,
} from "@/lib/train/log";
import { useTenADay } from "./store";
import { finishDraft, saveSetup, setDraft, swap, useTraining } from "./train-store";
import { Button } from "./ui/button";

const T = m.train;

/* ---------- formatting ---------- */

const fmt = (n: number) => String(Math.round(n * 100) / 100);
const range = (a: number, b: number) => (a === b ? String(a) : a + "–" + b);
const rest = (s: number) => (s < 120 ? s + " s" : s % 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " min" : s / 60 + " min");

function loadLabel(load: number, it: Item, units: string): string {
  if (!load) return T.plan.bodyweight;
  return fmt(load) + " " + units + (it.perHand ? " " + T.plan.each : "");
}

function lastLabel(sets: SessionLog["sets"], units: Setup["units"]): string {
  const reps = sets.map((s) => s.reps).join(", ");
  const kg = Math.max(...sets.map((s) => s.kg));
  if (!kg) return reps;
  const load = units === "kg" ? kg : Math.round(kg * 2.20462 * 2) / 2;
  return fmt(load) + " " + units + " × " + reps;
}

/* ---------- top level ---------- */

export function TrainView() {
  const tr = useTraining();
  const [editing, setEditing] = useState(false);
  if (!tr.ready) return null;
  if (!tr.setup || editing)
    return (
      <SetupForm
        initial={tr.setup}
        onDone={(s) => {
          if (s) saveSetup(s);
          setEditing(false);
        }}
      />
    );
  if (tr.draft && tr.plan) return <Logger plan={tr.plan} days={tr.days} draft={tr.draft} sessions={tr.sessions} />;
  return <PlanView plan={tr.plan!} days={tr.days} sessions={tr.sessions} onEdit={() => setEditing(true)} />;
}

/* ---------- setup ---------- */

type Choice = { value: string; label: string; hint?: string };

function Tiles({
  name,
  legend,
  hint,
  choices,
  value,
  onChange,
  narrow,
}: {
  name: string;
  legend: string;
  hint?: string;
  choices: Choice[];
  value: string | undefined;
  onChange: (v: string) => void;
  narrow?: boolean;
}) {
  return (
    <fieldset className="q">
      <legend>{legend}</legend>
      {hint && <p className="note">{hint}</p>}
      <div className={"opts" + (narrow ? " narrow" : "")}>
        {choices.map((c) => (
          <label key={c.value} className="opt">
            <input type="radio" name={name} value={c.value} checked={value === c.value} onChange={() => onChange(c.value)} />
            <span>
              {c.label}
              {c.hint && <small>{c.hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const pairs = (o: Record<string, string[]>, keys: readonly string[]): Choice[] =>
  keys.map((k) => ({ value: k, label: o[k][0], hint: o[k][1] }));

type Form = Partial<Omit<Setup, "age" | "lifts">> & { age?: string; lifts: Record<string, { weight?: string; reps?: string }> };

function SetupForm({ initial, onDone }: { initial: Setup | null; onDone: (s: Setup | null) => void }) {
  const S = T.setup;
  const [f, setF] = useState<Form>(() =>
    initial
      ? {
          ...initial,
          age: String(initial.age),
          lifts: Object.fromEntries(
            Object.entries(initial.lifts).map(([k, v]) => [k, { weight: String(v!.weight), reps: String(v!.reps) }]),
          ),
        }
      : {
          level: "beginner",
          days: 3,
          minutes: 60,
          equipment: "gym",
          kit: [],
          sex: "na",
          units: "kg",
          avoid: { knees: false, back: false, shoulders: false },
          focus: "none",
          lifts: {},
        },
  );
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  const avoid = f.avoid ?? { knees: false, back: false, shoulders: false };
  const tuned = !!initial && (avoid.knees || avoid.back || avoid.shoulders || f.focus !== "none" || Object.keys(f.lifts).length > 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.goal) return;
    const lifts: Record<string, { weight: number; reps: number }> = {};
    for (const [k, v] of Object.entries(f.lifts)) lifts[k] = { weight: parseFloat(v.weight ?? ""), reps: parseInt(v.reps ?? "", 10) };
    onDone(normalize({ ...f, age: f.age ? Number(f.age) : 30, lifts } as Partial<Setup> & Record<string, unknown>));
  };

  return (
    <form onSubmit={submit} className="grid gap-7" noValidate>
      <Tiles name="goal" legend={S.goal} choices={pairs(S.goals, GOALS)} value={f.goal} onChange={(v) => set({ goal: v as Setup["goal"] })} />
      <Tiles
        name="level"
        legend={S.level}
        hint={S.levelHint}
        choices={pairs(S.levels, LEVELS)}
        value={f.level}
        onChange={(v) => set({ level: v as Setup["level"] })}
      />
      <Tiles
        name="days"
        legend={S.days}
        hint={S.daysHint}
        narrow
        choices={[2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) }))}
        value={String(f.days)}
        onChange={(v) => set({ days: Number(v) })}
      />
      <Tiles
        name="minutes"
        legend={S.minutes}
        hint={S.minutesHint}
        narrow
        choices={MINUTES.map((n) => ({ value: String(n), label: String(n) }))}
        value={String(f.minutes)}
        onChange={(v) => set({ minutes: Number(v) })}
      />
      <div className="grid gap-3">
        <Tiles
          name="equipment"
          legend={S.equipment}
          choices={pairs(S.equipments, ["gym", "home", "bodyweight"])}
          value={f.equipment}
          onChange={(v) => set({ equipment: v as Setup["equipment"] })}
        />
        {f.equipment === "home" && (
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {HOME_KIT.map((k) => (
              <label key={k} className="flex min-h-[44px] items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--done)]"
                  checked={!!f.kit?.includes(k)}
                  onChange={(e) => set({ kit: e.target.checked ? [...(f.kit ?? []), k] : (f.kit ?? []).filter((x) => x !== k) })}
                />
                {S.kit[k as keyof typeof S.kit]}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-6 gap-y-5">
        <label className="grid gap-1">
          <span className="label">{S.age}</span>
          <input
            className="field mono w-28"
            type="number"
            inputMode="numeric"
            min={16}
            max={90}
            placeholder="30"
            value={f.age ?? ""}
            onChange={(e) => set({ age: e.target.value })}
          />
        </label>
        <label className="grid gap-1">
          <span className="label">{S.sex}</span>
          <select className="field" value={f.sex} onChange={(e) => set({ sex: e.target.value as Setup["sex"] })}>
            {(["male", "female", "na"] as const).map((k) => (
              <option key={k} value={k}>
                {S.sexes[k]}
              </option>
            ))}
          </select>
          <span className="note">{S.sexHint}</span>
        </label>
        <label className="grid gap-1">
          <span className="label">{S.units}</span>
          <select className="field" value={f.units} onChange={(e) => set({ units: e.target.value as Setup["units"] })}>
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </select>
        </label>
      </div>

      <details className="border-y border-line py-3" open={tuned}>
        <summary className="cursor-pointer font-display text-xl font-bold">
          {S.more} <span className="ml-2 font-sans text-sm font-normal text-muted">{S.moreHint}</span>
        </summary>
        <div className="mt-4 grid gap-7">
          <fieldset className="q">
            <legend>{S.lifts}</legend>
            <p className="note">{S.liftsHint}</p>
            {(["squat", "bench", "deadlift", "ohp"] as LiftKey[]).map((k) => (
              <div key={k} className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_minmax(0,0.8fr)] items-center gap-2">
                <span id={"lift-" + k}>{S.liftNames[k]}</span>
                {(["weight", "reps"] as const).map((fld, i) => (
                  <span key={fld} className="contents">
                    {i === 1 && <span className="text-muted">×</span>}
                    <input
                      className="field mono w-full"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      placeholder={S[fld]}
                      aria-labelledby={"lift-" + k}
                      aria-label={S[fld]}
                      value={f.lifts[k]?.[fld] ?? ""}
                      onChange={(e) => set({ lifts: { ...f.lifts, [k]: { ...f.lifts[k], [fld]: e.target.value } } })}
                    />
                  </span>
                ))}
              </div>
            ))}
          </fieldset>
          <fieldset className="q">
            <legend>{S.avoid}</legend>
            <p className="note">{S.avoidHint}</p>
            {(["knees", "back", "shoulders"] as const).map((k) => (
              <label key={k} className="flex min-h-[44px] items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--done)]"
                  checked={avoid[k]}
                  onChange={(e) => set({ avoid: { ...avoid, [k]: e.target.checked } })}
                />
                {S.avoids[k]}
              </label>
            ))}
          </fieldset>
          <Tiles
            name="focus"
            legend={S.focus}
            choices={Object.entries(S.foci).map(([value, label]) => ({ value, label }))}
            value={f.focus}
            onChange={(v) => set({ focus: v as Setup["focus"] })}
          />
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!f.goal} className="min-h-12 px-6 text-lg">
          {initial ? S.save : S.build}
        </Button>
        {initial && (
          <Button type="button" variant="ghost" onClick={() => onDone(null)}>
            {S.cancel}
          </Button>
        )}
        {initial && <p className="note flex-[1_1_220px]">{S.replaceNote}</p>}
      </div>
    </form>
  );
}

/* ---------- plan ---------- */

let lastToast = { msg: "", at: 0 };
const recentToast = () => (Date.now() - lastToast.at < 1500 ? lastToast.msg : "");

function useReadiness(): Readiness {
  const { state, now } = useTenADay();
  return now ? readiness(state, now) : "green";
}

function startDraft(plan: Plan, days: Day[], day: number, sessions: SessionLog[], r: Readiness) {
  const rows: Draft["rows"] = {};
  for (const it of days[day].items) rows[it.name] = rowsFor(it, suggest(it, sessions, plan.setup.units, r, plan.kit), r);
  setDraft({ day, started: Date.now(), rows });
}

function rowsFor(it: Item, s: Suggestion, r: Readiness): DraftRow[] {
  return Array.from({ length: setsFor(it, r) }, (_, i) => ({
    load: s.load ? fmt(s.load) : "",
    reps: s.why === "up" || !s.last?.[i] ? it.reps : s.last[i].reps,
    rir: null,
    done: false,
  }));
}

function PlanView({ plan, days, sessions, onEdit }: { plan: Plan; days: Day[]; sessions: SessionLog[]; onEdit: () => void }) {
  const P = T.plan;
  const r = useReadiness();
  const { now } = useTenADay();
  const next = nextDay(sessions, days.length);
  const todayIdx = now ? (now.getDay() + 6) % 7 : -1;
  const o = plan.setup;
  // A message from the session just saved, shown once on the way back to the plan.
  const [toast, setToast] = useState(() => recentToast());
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div className="grid gap-7">
      <div className="grid gap-1.5">
        <h2 className="text-[clamp(28px,7vw,38px)] font-bold">{t(P.title, { weeks: plan.weeks })}</h2>
        <p>{t(P.summary, { days: days.length, split: P.splits[plan.split], minutes: o.minutes })}</p>
      </div>

      {r === "amber" && (
        <p className="rounded-[6px] bg-accent-soft px-3.5 py-2.5 text-[15px]" role="status">
          {P.amber}
        </p>
      )}

      <div className="card" data-testid="next-session">
        <span className="label">{P.next}</span>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <b className="font-display text-[26px] leading-tight">{days[next].name}</b>
          <span className="mono text-sm text-muted">{t(P.about, { n: days[next].minutes })}</span>
        </div>
        <p className="text-[15px] text-muted">{days[next].items.map((i) => i.name).join(" · ")}</p>
        <div>
          <Button type="button" className="min-h-12 px-6 text-lg" onClick={() => startDraft(plan, days, next, sessions, r)}>
            {P.start}
          </Button>
        </div>
      </div>

      <section className="grid gap-2">
        <h2 className="label">{P.weekLabel}</h2>
        <ol className="wk">
          {plan.week.map((wd) => (
            <li key={wd.weekday} className={wd.weekday === todayIdx ? "today" : undefined}>
              <span className="mono pt-0.5 text-sm text-muted">
                {P.weekdays[wd.weekday]}
                {wd.weekday === todayIdx && <span className="sr-only"> ({P.today})</span>}
              </span>
              <div className="grid min-w-0 gap-1">
                {wd.lift != null && <DayDetails day={days[wd.lift]} units={o.units} onStart={() => startDraft(plan, days, wd.lift!, sessions, r)} />}
                {wd.cardio && <p className="text-[15px]">{t(P.cardio[wd.cardio.kind], { n: wd.cardio.minutes })}</p>}
                {wd.lift == null && !wd.cardio && <p className="text-muted">{P.rest}</p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="text-[15px]">
          {plan.steps[0] === plan.steps[1]
            ? t(P.steps, { lo: plan.steps[0].toLocaleString("en") })
            : t(P.stepsRange, { lo: plan.steps[0].toLocaleString("en"), hi: plan.steps[1].toLocaleString("en") })}
        </p>
        <p className="note">{P.cardioHint}</p>
      </section>

      <section className="sec">
        <h2>{P.why}</h2>
        <ul>
          {plan.notes.map((n) => (
            <li key={n.key}>{t((T.notes as Record<string, string>)[n.key] ?? "", n.values ?? {})}</li>
          ))}
        </ul>
      </section>

      <div>
        <Button type="button" variant="ghost" onClick={onEdit}>
          {P.edit}
        </Button>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(18px+env(safe-area-inset-bottom,0px))] left-1/2 z-[9] max-w-[90vw] -translate-x-1/2 rounded-[5px] bg-ink px-4 py-[9px] text-sm text-bg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function DayDetails({ day, units, onStart }: { day: Day; units: Setup["units"]; onStart: () => void }) {
  return (
    <details>
      <summary>
        {day.name} <span className="mono ml-1 text-sm font-normal text-muted">{t(T.plan.about, { n: day.minutes })}</span>
      </summary>
      <ul className="mt-2 grid gap-1.5">
        {day.items.map((it) => (
          <li key={it.name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 text-[15px]">
            <span>
              {it.name}
              {it.superset && <span className="ml-1.5 text-muted">({it.superset})</span>}
            </span>
            <span className="mono text-right">
              {it.sets} × {range(it.reps, it.max)}
            </span>
            <span className="col-span-2 text-[13.5px] text-muted">
              {loadLabel(it.weight, it, units)}, rest {rest(it.rest)}
            </span>
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" className="mt-2.5" onClick={onStart}>
        {T.plan.start}
      </Button>
    </details>
  );
}

/* ---------- session logger ---------- */

function Logger({ plan, days, draft, sessions }: { plan: Plan; days: Day[]; draft: Draft; sessions: SessionLog[] }) {
  const L = T.log;
  const r = useReadiness();
  const day = days[draft.day] ?? days[0];
  const total = Object.values(draft.rows).reduce((a, rows) => a + rows.length, 0);
  const done = Object.values(draft.rows).reduce((a, rows) => a + rows.filter((x) => x.done).length, 0);

  const update = (ex: string, i: number, patch: Partial<DraftRow>) => {
    const rows = (draft.rows[ex] ?? []).map((row, j) => (j === i ? { ...row, ...patch } : row));
    setDraft({ ...draft, rows: { ...draft.rows, [ex]: rows } });
  };

  const end = () => {
    const ok = finishDraft(day.name, r);
    lastToast = { msg: ok ? L.saved : L.savedEmpty, at: Date.now() };
    window.scrollTo(0, 0);
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <span className="label">{L.title}</span>
        <h2 className="text-[clamp(28px,7vw,38px)] font-bold">{day.name}</h2>
        <p className="mono text-sm text-muted" aria-live="polite">
          {t(L.progress, { done, total })}
        </p>
        {r === "amber" && <p className="rounded-[6px] bg-accent-soft px-3.5 py-2.5 text-[15px]">{T.plan.amber}</p>}
      </div>

      {day.items.map((it) => (
        <ExerciseCard
          key={it.name}
          it={it}
          plan={plan}
          sessions={sessions}
          r={r}
          rows={draft.rows[it.name] ?? []}
          onRow={(i, patch) => update(it.name, i, patch)}
          onSwap={(to) => {
            const rows = { ...draft.rows };
            delete rows[it.name];
            swap(it.name, to);
            // Rows for the new exercise are filled in from its own history on the next render.
            setDraft({ ...draft, rows });
          }}
          onInit={(rows) => setDraft({ ...draft, rows: { ...draft.rows, [it.name]: rows } })}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="button" className="min-h-12 px-6 text-lg" onClick={end}>
          {L.finish}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (window.confirm(L.discardConfirm)) setDraft(null);
          }}
        >
          {L.discard}
        </Button>
      </div>
    </div>
  );
}

function ExerciseCard({
  it,
  plan,
  sessions,
  r,
  rows,
  onRow,
  onSwap,
  onInit,
}: {
  it: Item;
  plan: Plan;
  sessions: SessionLog[];
  r: Readiness;
  rows: DraftRow[];
  onRow: (i: number, patch: Partial<DraftRow>) => void;
  onSwap: (to: string) => void;
  onInit: (rows: DraftRow[]) => void;
}) {
  const L = T.log;
  const units = plan.setup.units;
  const s = suggest(it, sessions, units, r, plan.kit);
  const [swapping, setSwapping] = useState(false);
  const alts = options(plan.setup, plan.kit, it.slot).filter((n) => n !== it.name);
  const bw = it.weight === 0;
  const cue = EX[it.name]?.cue;

  // A swapped-in exercise has no rows yet.
  useEffect(() => {
    if (!rows.length) onInit(rowsFor(it, s, r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it.name, rows.length]);

  const advice =
    s.why === "start"
      ? bw
        ? L.none
        : t(L.start, { load: loadLabel(s.load, it, units) })
      : s.why === "up"
        ? t(L.up, { max: it.max, load: loadLabel(s.load, it, units) })
        : s.why === "hold"
          ? bw
            ? null
            : t(L.hold, { max: it.max, load: loadLabel(s.load, it, units) })
          : s.why === "held"
            ? L.held
            : s.why === "harder"
              ? t(L.harder, { next: s.next ?? "" })
              : L.top;

  return (
    <section className={"ex" + (it.superset ? " paired" : "")} aria-labelledby={"ex-" + it.name}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 id={"ex-" + it.name}>
          {it.name}
          {it.superset && <span className="ml-2 font-sans text-sm font-normal text-muted">({it.superset})</span>}
        </h3>
        {alts.length > 0 && (
          <Button type="button" variant="link" onClick={() => setSwapping((x) => !x)} aria-expanded={swapping}>
            {L.swap}
          </Button>
        )}
      </div>
      <p className="mono text-[13.5px]">
        {t(L.target, { sets: rows.length || it.sets, reps: range(it.reps, it.max), rir: range(it.rir[0], it.rir[1]), rest: rest(it.rest) })}
      </p>
      {it.superset && <p className="note">{T.plan.paired}</p>}
      {s.last && <p className="text-[14.5px]">{t(L.last, { sets: lastLabel(s.last, units) })}</p>}
      {advice && <p className="text-[14.5px] text-muted">{advice}</p>}
      {cue && <p className="note">{cue}</p>}

      {swapping && (
        <div className="card gap-1.5">
          <span className="label">{L.swapTitle}</span>
          {alts.map((n) => (
            <Button
              key={n}
              type="button"
              variant="ghost"
              className="justify-start"
              onClick={() => {
                setSwapping(false);
                onSwap(n);
              }}
            >
              {n}
            </Button>
          ))}
        </div>
      )}

      <div className="grid gap-2">
        <div className="setrow label !text-[11px]" aria-hidden>
          <span>{t(L.set, { n: "" }).trim()}</span>
          <span>{bw ? "" : L.load + " (" + units + ")"}</span>
          <span className="text-center">{L.reps}</span>
          <span title={L.rirHint}>{L.rir}</span>
          <span />
        </div>
        {rows.map((row, i) => (
          <div key={i} className={"setrow" + (row.done ? " is-done" : "")}>
            <span className="mono text-sm text-muted" aria-hidden>{t(L.setShort, { n: i + 1 })}</span>
            {bw ? (
              <span className="text-sm text-muted">{T.plan.bodyweight}</span>
            ) : (
              <input
                className="field mono w-full"
                type="text"
                inputMode="decimal"
                aria-label={t(L.set, { n: i + 1 }) + ", " + L.load}
                value={row.load}
                onChange={(e) => onRow(i, { load: e.target.value })}
              />
            )}
            <span className="stepper">
              <button type="button" aria-label={L.less} onClick={() => onRow(i, { reps: Math.max(0, row.reps - 1) })}>
                −
              </button>
              <b aria-label={t(L.set, { n: i + 1 }) + ", " + L.reps}>{row.reps}</b>
              <button type="button" aria-label={L.more} onClick={() => onRow(i, { reps: row.reps + 1 })}>
                +
              </button>
            </span>
            <select
              className="field mono w-full px-1"
              aria-label={t(L.set, { n: i + 1 }) + ", " + L.rirHint}
              value={row.rir == null ? "" : String(row.rir)}
              onChange={(e) => onRow(i, { rir: e.target.value === "" ? null : Number(e.target.value) })}
            >
              <option value="">–</option>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n === 5 ? "5+" : n}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="tickbtn"
              aria-pressed={row.done}
              aria-label={t(L.set, { n: i + 1 }) + ", " + L.done}
              onClick={() => onRow(i, { done: !row.done })}
            >
              ✓
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
