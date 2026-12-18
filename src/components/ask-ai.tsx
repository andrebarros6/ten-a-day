"use client";

/* Under "How we got there": the same plan at other step counts, and the buttons that hand the
   plan to the person's own AI. Nothing leaves the device unless they press one. */

import { useEffect, useRef, useState } from "react";
import { claudeLink, planPrompt, stepsCapFrom, type PromptParts, type StepOption } from "@/lib/body/ask";
import { roundKcal, type StepBand } from "@/lib/body/plan";
import { meta } from "@/lib/content";
import { m, t } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";
import { Button } from "./ui/button";

const P = m.body.plan;
const bands = m.body.about.stepBands;
const n0 = (x: number) => Math.round(x).toLocaleString("en-GB");
const signed = (x: number) => (x > 0 ? "+" : "−") + n0(Math.abs(x));

/** "Under 5,000: 2,090 kcal (yours)" lines for the prompt, and the cap note if there is one. */
export function whatIfLines(options: StepOption[], current: StepBand): { lines: string[]; capNote: string | null } {
  const cap = stepsCapFrom(options);
  const lines = options.map(
    (o) => `${bands[o.steps]} ${P.stepsWord}: ${n0(roundKcal(o.kcal))} kcal` + (o.steps === current ? ` (${P.yours})` : ""),
  );
  return { lines, capNote: cap ? t(P.capNote, { band: bands[cap].toLowerCase() }) : null };
}

export function WhatIf({ options, current, days }: { options: StepOption[]; current: StepBand; days: number }) {
  const mine = roundKcal(options.find((o) => o.steps === current)!.kcal);
  const cap = stepsCapFrom(options);
  return (
    <div>
      <span className="label mb-1.5 block">{P.whatIf}</span>
      <p className="note mb-1.5 leading-normal">{P.whatIfHint}</p>
      <dl className="text-sm" data-testid="what-if">
        {options.map((o) => {
          const k = roundKcal(o.kcal);
          const own = o.steps === current;
          return (
            <div key={o.steps} className={"flex justify-between gap-3 border-b border-line py-1.5" + (own ? " font-semibold" : "")}>
              <dt>
                {bands[o.steps]} {P.stepsWord}
                {own && <span className="text-muted font-normal"> · {P.yours}</span>}
              </dt>
              <dd className="mono">
                {n0(k)}
                {!own && k !== mine && <span className="text-muted"> ({signed(k - mine)})</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {cap && <p className="note mt-1.5 leading-normal">{t(P.stepsCap, { band: bands[cap].toLowerCase(), days })}</p>}
    </div>
  );
}

export function AskAI({ parts }: { parts: PromptParts }) {
  const prompt = planPrompt(parts, { name: meta.name, url: SITE_URL.replace(/^https?:\/\//, "") });
  const [toast, setToast] = useState<string | null>(null);
  const pre = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const copy = () => {
    const fallback = () => {
      const sel = window.getSelection();
      if (pre.current && sel) {
        const range = document.createRange();
        range.selectNodeContents(pre.current);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      setToast(P.askSelected);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(prompt).then(() => setToast(P.askCopied), fallback);
    else fallback();
  };

  return (
    <div className="grid gap-2">
      <span className="label block">{P.ask}</span>
      <p className="note leading-normal">{P.askHint}</p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button asChild>
          <a href={claudeLink(prompt)} target="_blank" rel="noopener noreferrer" data-testid="ask-claude">
            {P.askClaude}
          </a>
        </Button>
        <Button type="button" variant="ghost" onClick={copy}>
          {P.askCopy}
        </Button>
      </div>
      {/* The copy fallback selects this when the clipboard is blocked. */}
      <pre ref={pre} className="sr-only" data-testid="ask-text">
        {prompt}
      </pre>
      {toast && (
        <p className="toast" role="status">
          {toast}
        </p>
      )}
    </div>
  );
}
