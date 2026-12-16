"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { addDays, daysBetween } from "@/lib/body/calibrate";
import { plannedOn, type Point } from "@/lib/body/progress";
import { m, t } from "@/lib/labels";

/* One line over time for Progress: the 7-day average (solid), the day's readings (faint dots),
   the planned path (dashed) and the target (dashed rule). A crosshair snaps to the nearest
   day on hover or arrow keys; every value is also in the table under the chart. */

const P = m.progress.chart;
const H = 184;
const PAD = { top: 14, right: 14, bottom: 26, left: 44 };

export type ChartProps = {
  /** What is plotted, for screen readers and the table. */
  label: string;
  from: string;
  to: string;
  today: string;
  line: Point[];
  dots?: Point[];
  planned?: Point[];
  target?: { y: number; label: string } | null;
  fmt: (y: number) => string;
  /** Shorter text for the axis; defaults to fmt. */
  tick?: (y: number) => string;
  /** Axis step candidates in data units, smallest first. */
  steps: number[];
};

export const shortDate = (key: string, withYear = false) =>
  new Date(key + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Axis ticks: the smallest step that gives at most 4 lines. */
function ticks(lo: number, hi: number, steps: number[]): { lo: number; hi: number; values: number[] } {
  const step = steps.find((s) => (Math.ceil(hi / s) - Math.floor(lo / s)) <= 4) ?? steps.at(-1)!;
  const a = Math.floor(lo / step) * step;
  const b = Math.max(a + step, Math.ceil(hi / step) * step);
  const values: number[] = [];
  for (let v = a; v <= b + step / 2; v += step) values.push(Math.round(v / step) * step);
  return { lo: a, hi: b, values };
}

/** A planned path cut to the chart's days, with its ends read off the path. */
function clip(path: Point[], from: string, to: string): Point[] {
  const inside = path.filter((p) => p.date > from && p.date < to);
  const ends = [from, to].map((date) => ({ date, y: plannedOn(path, date) }));
  const out: Point[] = [];
  if (ends[0].y != null) out.push({ date: from, y: ends[0].y });
  out.push(...inside);
  if (ends[1].y != null && to <= path.at(-1)!.date) out.push({ date: to, y: ends[1].y });
  else if (path.at(-1)!.date < to && path.at(-1)!.date > from) out.push(path.at(-1)!);
  return out;
}

export function LineChart(p: ChartProps) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const span = Math.max(1, daysBetween(p.from, p.to));
  const planned = p.planned?.length ? clip(p.planned, p.from, p.to) : [];
  const ys = [...p.line, ...(p.dots ?? []), ...planned].map((x) => x.y);
  if (p.target) ys.push(p.target.y);
  const raw = { lo: Math.min(...ys), hi: Math.max(...ys) };
  const { lo, hi, values } = ticks(raw.lo, raw.hi, p.steps);
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (d: string) => PAD.left + (Math.min(span, Math.max(0, daysBetween(p.from, d))) / span) * iw;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * ih;
  const path = (pts: Point[]) => pts.map((q, i) => (i ? "L" : "M") + x(q.date).toFixed(1) + " " + y(q.y).toFixed(1)).join(" ");
  const tick = p.tick ?? p.fmt;
  const todayIn = p.today > p.from && p.today < p.to;
  // The "Today" label only where it clears the dates at both ends.
  const todayLabel = todayIn && x(p.today) - PAD.left > 56 && W - PAD.right - x(p.today) > 72;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (!p.line.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    p.line.forEach((q, i) => {
      if (Math.abs(x(q.date) - px) < Math.abs(x(p.line[best].date) - px)) best = i;
    });
    setHover(best);
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!p.line.length) return;
    const last = p.line.length - 1;
    const cur = hover ?? last;
    const next = e.key === "ArrowLeft" ? cur - 1 : e.key === "ArrowRight" ? cur + 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next == null) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(last, next)));
  };

  const h = hover != null ? p.line[hover] : null;
  const hPlanned = h && p.planned?.length ? plannedOn(p.planned, h.date) : null;
  const latest = p.line.at(-1);

  return (
    <figure className="grid gap-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <svg width="18" height="8">
            <line x1="1" y1="4" x2="17" y2="4" stroke="var(--done)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {P.average}
        </span>
        {planned.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <svg width="18" height="8">
              <line x1="1" y1="4" x2="17" y2="4" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
            {P.planned}
          </span>
        )}
      </div>
      <div ref={ref} className="relative">
        <svg
          width={W}
          height={H}
          role="img"
          tabIndex={p.line.length ? 0 : -1}
          aria-label={latest ? t(P.aria, { what: p.label, value: p.fmt(latest.y), date: shortDate(latest.date) }) : p.label}
          className="block touch-pan-y rounded-control focus-visible:outline-2 focus-visible:outline-accent"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setHover(null)}
          onKeyDown={key}
          onBlur={() => setHover(null)}
        >
          {values.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" />
              <text x={PAD.left - 6} y={y(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--muted)" className="tabular-nums">
                {tick(v)}
              </text>
            </g>
          ))}
          <text x={PAD.left} y={H - 8} fontSize="11" fill="var(--muted)">
            {shortDate(p.from)}
          </text>
          <text x={W - PAD.right} y={H - 8} fontSize="11" fill="var(--muted)" textAnchor="end">
            {shortDate(p.to, p.to.slice(0, 4) !== p.from.slice(0, 4))}
          </text>
          {todayIn && (
            <g>
              <line x1={x(p.today)} x2={x(p.today)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--line)" strokeWidth="1" />
              {todayLabel && (
                <text x={x(p.today)} y={H - 8} fontSize="11" fill="var(--muted)" textAnchor="middle">
                  {P.today}
                </text>
              )}
            </g>
          )}
          {p.target && (
            <g>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(p.target.y)} y2={y(p.target.y)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" />
              <text x={PAD.left + 4} y={y(p.target.y) - 5} fontSize="11" fill="var(--muted)">
                {p.target.label}
              </text>
            </g>
          )}
          {planned.length > 1 && <path d={path(planned)} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" />}
          {(p.dots ?? []).map((q) => (
            <circle key={q.date} cx={x(q.date)} cy={y(q.y)} r="2.5" fill="var(--muted)" opacity="0.45" />
          ))}
          {p.line.length > 1 && <path d={path(p.line)} fill="none" stroke="var(--done)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
          {latest && <circle cx={x(latest.date)} cy={y(latest.y)} r="4" fill="var(--done)" stroke="var(--surface)" strokeWidth="2" />}
          {h && (
            <g>
              <line x1={x(h.date)} x2={x(h.date)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--muted)" strokeWidth="1" />
              <circle cx={x(h.date)} cy={y(h.y)} r="4.5" fill="var(--done)" stroke="var(--surface)" strokeWidth="2" />
            </g>
          )}
        </svg>
        <div aria-live="polite" className="sr-only">
          {h ? shortDate(h.date) + ": " + p.fmt(h.y) : ""}
        </div>
        {h && (
          <div
            className="pointer-events-none absolute top-1 grid gap-0.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-note shadow-sm"
            style={x(h.date) > W / 2 ? { right: W - x(h.date) + 10 } : { left: x(h.date) + 10 }}
            aria-hidden="true"
          >
            <b className="text-body-sm tabular-nums">{p.fmt(h.y)}</b>
            {hPlanned != null && <span className="text-muted">{t(P.plannedThen, { v: p.fmt(hPlanned) })}</span>}
            <span className="text-muted">{shortDate(h.date, true)}</span>
          </div>
        )}
      </div>
      {p.line.length > 0 && (
        <details className="text-note">
          <summary className="cursor-pointer text-muted">{P.table}</summary>
          <table className="mt-2 w-full max-w-sm text-left tabular-nums">
            <caption className="sr-only">{p.label}</caption>
            <thead>
              <tr className="text-muted">
                <th className="py-1 font-medium">{P.date}</th>
                <th className="py-1 font-medium">{P.average}</th>
                {p.planned?.length ? <th className="py-1 font-medium">{P.planned}</th> : null}
              </tr>
            </thead>
            <tbody>
              {[...p.line].reverse().map((q) => {
                const pl = p.planned?.length ? plannedOn(p.planned, q.date) : null;
                return (
                  <tr key={q.date} className="border-t border-line">
                    <td className="py-1">{shortDate(q.date, true)}</td>
                    <td className="py-1">{p.fmt(q.y)}</td>
                    {p.planned?.length ? <td className="py-1">{pl != null ? p.fmt(pl) : "–"}</td> : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  );
}

/** A small trend line for one lift: no axes, the last point marked. */
export function Spark({ points, label }: { points: Point[]; label: string }) {
  const w = 96;
  const h = 32;
  if (points.length < 2) return null;
  const from = points[0].date;
  const span = Math.max(1, daysBetween(from, points.at(-1)!.date));
  const ys = points.map((q) => q.y);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const x = (d: string) => 5 + (daysBetween(from, d) / span) * (w - 10);
  const y = (v: number) => 5 + (1 - (v - lo) / (hi - lo || 1)) * (h - 10);
  const end = points.at(-1)!;
  return (
    <svg width={w} height={h} role="img" aria-label={label} className="shrink-0">
      <path
        d={points.map((q, i) => (i ? "L" : "M") + x(q.date).toFixed(1) + " " + y(q.y).toFixed(1)).join(" ")}
        fill="none"
        stroke="var(--done)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={x(end.date)} cy={y(end.y)} r="4" fill="var(--done)" stroke="var(--surface)" strokeWidth="2" />
    </svg>
  );
}

/** The chart's day range: from the start (or the first reading) to today, at least 2 weeks. */
export function rangeOf(start: string, today: string, line: Point[], until?: string | null): { from: string; to: string } {
  const from = [start, line[0]?.date].filter(Boolean).sort()[0]!;
  const to = [today, until ?? today, addDays(from, 14)].sort().at(-1)!;
  return { from, to };
}
