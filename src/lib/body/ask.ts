/* "Ask your AI": what-if numbers for other step counts, and the text handed to the person's own
   AI (claude.ai or any other) when they press the button. Nothing is sent from the app: the text
   goes into a link the person opens, or onto their clipboard. Health answers are never included. */

import { STEP_BANDS, targets, type PlanInput, type StepBand } from "./plan";

export type StepOption = { steps: StepBand; kcal: number; factor: number };

/**
 * The daily target for each step band, all else the same. `delta` is any change the 2-week
 * checks have made, carried over so the figures match the one the plan shows.
 */
export function stepOptions(input: PlanInput, delta = 0): StepOption[] {
  return STEP_BANDS.map((steps) => {
    const t = targets({ ...input, steps });
    return { steps, kcal: t.kcal + delta, factor: t.factor };
  });
}

/**
 * The first band whose number is the same as every band above it, when that is not the top one:
 * from there, training days set the activity level and more steps do not change the target.
 */
export function stepsCapFrom(options: StepOption[]): StepBand | null {
  const last = options[options.length - 1].factor;
  let i = options.length - 1;
  while (i > 0 && options[i - 1].factor === last) i--;
  return i < options.length - 1 ? options[i].steps : null;
}

export type PromptParts = {
  /** Who the person is, in one line each: "Man, 38", "183 cm, 92.0 kg", ... */
  about: string[];
  /** The "How we got there" rows as the plan shows them, label and value. */
  rows: [string, string][];
  /** The final line, such as "Daily target: 2,090 kcal". */
  total: string;
  /** "Protein 202 g · fat 58 g · carbs 190 g". */
  macros: string;
  /** One line per step band, the person's own marked. */
  whatIf: string[];
  /** Plain-language notes the plan shows next to the numbers (health check, cap note). */
  notes: string[];
};

/** Claude's prompt box keeps about 14,000 characters; stay well inside it. */
export const MAX_PROMPT = 6000;

export function planPrompt(p: PromptParts, app: { name: string; url: string }): string {
  const lines = [
    `I'm using ${app.name} (${app.url}), a free habit app. It worked out a daily calorie and macro target for me. I'd like to understand it and question it.`,
    "",
    "About me:",
    ...p.about.map((a) => "- " + a),
    "",
    "How the app worked it out:",
    ...p.rows.map(([k, v]) => `- ${k}: ${v}`),
    `- ${p.total}`,
    p.macros,
    "",
    "The app's rules: resting energy from Mifflin-St Jeor, or Katch-McArdle when body fat comes from a scale; an activity factor on the FAO/WHO/UNU scale (1.4, 1.55, 1.7, 1.85), taken from training days and from steps, the lower of the two; about 7,700 kcal per kg; never below resting energy. Protein first, fat at a quarter of calories, carbs the rest. It rechecks the target from my weight trend every 2 weeks.",
    "",
    "The same plan with other daily steps:",
    ...p.whatIf.map((w) => "- " + w),
    ...(p.notes.length ? ["", ...p.notes] : []),
    "",
    "Please answer plainly and say if anything looks off. I know this is a general estimate, not medical advice.",
    "",
    "My question: ",
  ];
  const text = lines.join("\n");
  return text.length > MAX_PROMPT ? text.slice(0, MAX_PROMPT) : text;
}

/** A link that opens a new Claude chat with the text in the prompt box, not sent. */
export function claudeLink(prompt: string): string {
  return "https://claude.ai/new?q=" + encodeURIComponent(prompt);
}
