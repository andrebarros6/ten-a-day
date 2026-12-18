import { describe, expect, it } from "vitest";
import { claudeLink, MAX_PROMPT, planPrompt, stepOptions, stepsCapFrom, type PromptParts } from "./ask";
import { roundKcal, type PlanInput } from "./plan";

/* The worked example from plan.test.ts: 92 kg man, 183 cm, 38, 26% (scale), 3 days, 5,000 to 7,500 steps. */
const example: PlanInput = {
  goal: "fatloss",
  level: "intermediate",
  sex: "male",
  age: 38,
  heightCm: 183,
  weightKg: 92,
  bodyFat: 0.26,
  bodyFatMeasured: true,
  targetBodyFat: 0.16,
  pace: 0.0075,
  trainingDays: 3,
  steps: "5to7k",
  health: { pregnant: "no", eatingDisorder: "no", condition: "no" },
};

describe("stepOptions", () => {
  it("gives the plan's own target for the person's band and more for more steps", () => {
    const o = stepOptions(example);
    expect(o.map((x) => x.steps)).toEqual(["under5k", "5to7k", "7to10k", "over10k"]);
    expect(roundKcal(o[1].kcal)).toBe(2090);
    expect(roundKcal(o[2].kcal)).toBe(2370);
  });

  it("keeps the resting-energy floor for fewer steps", () => {
    // 1.4 × 1,840 minus the 760 deficit falls under resting energy, so it is raised to it.
    expect(roundKcal(stepOptions(example)[0].kcal)).toBe(1840);
  });

  it("stops rising where training days set the level", () => {
    const o = stepOptions(example);
    expect(o[3].kcal).toBe(o[2].kcal);
    expect(stepsCapFrom(o)).toBe("7to10k");
  });

  it("has no cap when training days allow the top level", () => {
    expect(stepsCapFrom(stepOptions({ ...example, trainingDays: 5 }))).toBeNull();
  });

  it("carries the 2-week checks' change into every band", () => {
    const plain = stepOptions(example);
    const moved = stepOptions(example, -100);
    moved.forEach((x, i) => expect(x.kcal).toBeCloseTo(plain[i].kcal - 100));
  });
});

const parts: PromptParts = {
  about: ["Man, 38 years old", "183 cm, 92.0 kg"],
  rows: [["Resting energy, from your lean mass", "1,840"]],
  total: "Daily target: 2,090 kcal a day",
  macros: "Protein 202 g · fat 58 g · carbs 190 g",
  whatIf: ["Under 5,000 steps: 1,840 kcal", "5,000 to 7,500 steps: 2,090 kcal (yours)"],
  notes: [],
};
const app = { name: "Uberman", url: "uberman.barrosbuilds.com" };

describe("planPrompt", () => {
  it("includes the person's numbers, the working and the other step counts, and ends ready for a question", () => {
    const p = planPrompt(parts, app);
    expect(p).toContain("Uberman (uberman.barrosbuilds.com)");
    expect(p).toContain("- 183 cm, 92.0 kg");
    expect(p).toContain("- Resting energy, from your lean mass: 1,840");
    expect(p).toContain("- Daily target: 2,090 kcal a day");
    expect(p).toContain("- 5,000 to 7,500 steps: 2,090 kcal (yours)");
    expect(p.endsWith("My question: ")).toBe(true);
  });

  it("adds notes only when there are some", () => {
    expect(planPrompt({ ...parts, notes: ["Kept at maintenance."] }, app)).toContain("\nKept at maintenance.\n");
  });

  it("never mentions the health questions themselves", () => {
    expect(planPrompt(parts, app)).not.toMatch(/pregnan|eating disorder|medication/i);
  });

  it("stays inside the length limit", () => {
    const long = planPrompt({ ...parts, about: Array(500).fill("x".repeat(40)) }, app);
    expect(long.length).toBe(MAX_PROMPT);
  });
});

describe("claudeLink", () => {
  it("opens a new Claude chat with the text encoded", () => {
    const link = claudeLink("Steps & calories? 5,000 → 8,000");
    expect(link.startsWith("https://claude.ai/new?q=")).toBe(true);
    expect(decodeURIComponent(link.split("?q=")[1])).toBe("Steps & calories? 5,000 → 8,000");
  });
});
