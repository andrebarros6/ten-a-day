"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KEEP } from "@/lib/content";
import { dayKey } from "@/lib/day";
import { m } from "@/lib/labels";
import { isDone, maskOf, streak } from "@/lib/score";
import { EAT_LIVE } from "@/lib/site";
import { useTenADay } from "./store";

export function Streak() {
  const { state, now } = useTenADay();
  const s = now ? streak(state, now, KEEP) : 0;
  return (
    <div className="text-right" aria-live="polite">
      <span className="label">{m.masthead.streak}</span>
      <b className="stat text-stat">{s}</b>
      <span className="text-note text-muted">{s === 1 ? m.masthead.day : m.masthead.days}</span>
    </div>
  );
}

/* Five sections (spec.md, Decisions 2026-12-14; Progress added 16 Dec 2026): a floating pill at the bottom on phones,
   tabs under the header on wider screens. One element; globals.css (.sections) does both. */
const SECTIONS = [
  { href: "/", label: m.nav.today, match: (p: string) => p === "/" },
  { href: "/train/", label: m.nav.train, match: (p: string) => p === "/train/" },
  ...(EAT_LIVE ? [{ href: "/eat/", label: m.nav.eat, match: (p: string) => p === "/eat/" }] : []),
  { href: "/progress/", label: m.nav.progress, match: (p: string) => p === "/progress/" },
  {
    href: "/protocols/",
    label: m.nav.protocols,
    match: (p: string) => p === "/protocols/" || p.startsWith("/protocol/") || p === "/supplements/" || p === "/about/",
  },
];

const norm = (p: string) => (p.endsWith("/") ? p : p + "/");

export function Sections() {
  const path = norm(usePathname());
  return (
    <nav aria-label={m.nav.label} className="sections">
      {SECTIONS.map((s) => (
        <Link key={s.href} href={s.href} aria-current={s.match(path) ? "page" : undefined}>
          {s.label}
        </Link>
      ))}
    </nav>
  );
}

/** Today's done marker for one protocol, for the Protocols list. */
export function DoneMark({ n }: { n: number }) {
  const { state, now } = useTenADay();
  const done = now ? isDone(maskOf(state, dayKey(now)), n) : false;
  if (!done) return null;
  return (
    <span className="text-done" title={m.hub.doneToday}>
      <span aria-hidden="true">✓</span>
      <span className="sr-only">{m.hub.doneToday}</span>
    </span>
  );
}
