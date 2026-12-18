import { expect, test, type Page } from "@playwright/test";

/* The body plan setup on /eat/ (not linked until launch). */

async function trainFor(page: Page, goal: string) {
  await page.goto("/train/");
  await page.locator(`input[name=goal][value=${goal}]`).check({ force: true });
  await page.locator("input[name=equipment][value=bodyweight]").check({ force: true });
  await page.getByRole("button", { name: "Build my plan" }).click();
  await expect(page.getByTestId("next-session")).toBeVisible();
}

async function aboutYou(page: Page) {
  await page.goto("/eat/");
  await page.getByRole("button", { name: "Start, about 3 minutes" }).click();
  await expect(page.getByRole("heading", { name: "About you" })).toBeFocused();
  await page.getByRole("radio", { name: "Man", exact: true }).check({ force: true });
  await page.getByLabel("Age").fill("38");
  await page.getByLabel("Height cm").fill("183");
  await page.getByLabel("Weight kg").fill("92");
  await page.getByLabel("Body fat percent").fill("26");
  await page.getByRole("radio", { name: "5,000 to 7,500" }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
}

async function answer(page: Page, ed: "Yes" | "No" | "Prefer not to say") {
  const groups = page.locator("fieldset");
  await groups.nth(0).getByRole("radio", { name: "No", exact: true }).check({ force: true });
  await groups.nth(1).getByRole("radio", { name: ed, exact: true }).check({ force: true });
  await groups.nth(2).getByRole("radio", { name: "No", exact: true }).check({ force: true });
}

test("asks for Workouts first", async ({ page }) => {
  await page.goto("/eat/");
  await expect(page.getByRole("link", { name: "Set up Workouts" })).toBeVisible();
});

test("fat loss: the worked example gives 2,090 kcal and survives a reload", async ({ page }) => {
  await trainFor(page, "fatloss");
  await aboutYou(page);

  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("Answer all three");
  await answer(page, "No");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Your body fat target" })).toBeVisible();
  await expect(page.locator("main")).toContainText("about 81.0 kg");
  await expect(page.getByRole("radio", { name: /0\.75% a week/ })).toBeChecked();
  await expect(page.locator("main")).toContainText("−760 kcal a day");
  await page.getByRole("button", { name: "See my plan" }).click();

  const main = page.locator("main");
  await expect(main).toContainText("2,090");
  await expect(main).toContainText("202 g");
  await expect(main).toContainText("58 g");
  await expect(main).toContainText("190 g");

  // What if: more steps raise the target until 3 training days cap the level.
  const whatIf = page.getByTestId("what-if");
  await expect(whatIf).toContainText("2,370");
  await expect(whatIf).toContainText("(+280)");
  await expect(main).toContainText("From 7,500 to 10,000 steps up, your 3 training days set the level");

  // Ask Claude opens a new chat with the plan in the prompt box; health answers stay out.
  const ask = page.getByTestId("ask-claude");
  await expect(ask).toHaveAttribute("target", "_blank");
  const href = (await ask.getAttribute("href"))!;
  expect(href.startsWith("https://claude.ai/new?q=")).toBe(true);
  const prompt = decodeURIComponent(href.split("?q=")[1]);
  expect(prompt).toContain("Daily target: 2,090 kcal a day");
  expect(prompt).toContain("5,000 to 7,500 steps: 2,090 kcal (yours)");
  expect(prompt).not.toMatch(/pregnan|eating disorder/i);

  await page.getByRole("button", { name: "Start the plan" }).click();
  await page.reload();
  await expect(main).toContainText("2,090");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tenaday.body.v1")!).profile.started)).toMatch(/^\d{4}-\d\d-\d\d$/);
});

for (const ed of ["Yes", "Prefer not to say"] as const) {
  test(`an eating disorder answer of "${ed}" never shows a calorie number`, async ({ page }) => {
    await trainFor(page, "fatloss");
    await aboutYou(page);
    await answer(page, ed);
    await expect(page.locator("main [role=status]")).toContainText("not calorie or macro numbers");
    await page.getByRole("button", { name: "Next" }).click();

    // The target step is skipped: no deficit, so no target.
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    const main = page.locator("main");
    await expect(main).toContainText("habits instead of numbers");
    await expect(main).not.toContainText(/kcal|\d,\d{3}|\d+ g\b|protein first/i);
    await page.getByRole("button", { name: "Start the plan" }).click();
    await page.reload();
    await expect(main).toContainText("Eat shows habits here, not numbers");
    await expect(main).not.toContainText(/kcal|\d,\d{3}|\d+ g\b/i);
  });
}

test("a health yes keeps maintenance; strength skips the target", async ({ page }) => {
  await trainFor(page, "strength");
  await aboutYou(page);
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await answer(page, "No");
  await page.locator("fieldset").nth(2).getByRole("radio", { name: "Yes", exact: true }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  const main = page.locator("main");
  await expect(main).toContainText("No calorie deficit for now.");
  await expect(main).toContainText("No deficit: maintenance");
});

test("bad numbers are marked and block the next step", async ({ page }) => {
  await trainFor(page, "fatloss");
  await page.goto("/eat/");
  await page.getByRole("button", { name: "Start, about 3 minutes" }).click();
  await page.getByLabel("Weight kg").fill("9");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await expect(page.getByLabel("Weight kg")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();
});

async function setUpExample(page: Page) {
  await trainFor(page, "fatloss");
  await aboutYou(page);
  await answer(page, "No");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "See my plan" }).click();
  await page.getByRole("button", { name: "Start the plan" }).click();
  await expect(page.getByTestId("kcal-left")).toHaveText("2,090");
}

async function add(page: Page, meal: string, kcal: string, p = "", name = "") {
  await page.getByRole("button", { name: `Add to ${meal}` }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add a meal" });
  await expect(sheet).toBeVisible();
  if (name) await sheet.getByLabel("What was it?").fill(name);
  await sheet.getByLabel("Calories").fill(kcal);
  if (p) await sheet.getByLabel("Protein g").fill(p);
  return sheet;
}

test("eat: log meals, then protein plus a walk ticks Food and walking", async ({ page }) => {
  await setUpExample(page);

  const sheet = await add(page, "dinner", "640", "58", "Chicken, rice and salad");
  await sheet.getByLabel("Fat g").fill("18");
  await sheet.getByLabel("Carbs g").fill("60");
  await expect(sheet).toContainText("add up to 634 kcal, close to");
  await sheet.getByRole("button", { name: "Add to dinner" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId("kcal-left")).toHaveText("1,450");
  await expect(page.locator("main")).toContainText("58 / 202 g");

  // Calories are required; the sheet says so and stays open.
  const bad = await add(page, "snacks", "");
  await bad.getByRole("button", { name: "Add to snacks" }).click();
  await expect(bad.getByRole("alert")).toBeVisible();
  await bad.getByLabel("Calories").fill("700");
  await bad.getByLabel("Protein g").fill("150");
  await bad.getByRole("button", { name: "Add to snacks" }).click();
  await expect(page.locator("main")).toContainText("Protein reached. Walk after one meal");

  await page.goto("/");
  await expect(page.locator("#chk-9")).not.toBeChecked();
  await page.goto("/eat/");
  await page.getByRole("checkbox", { name: "A 5 to 10 minute walk after a meal" }).check();
  await page.goto("/");
  await expect(page.locator("#chk-9")).toBeChecked();

  // Taking the snack away undoes the tick.
  await page.goto("/eat/");
  await page.getByRole("button", { name: "Remove 700 kcal" }).click();
  await expect(page.getByTestId("kcal-left")).toHaveText("1,450");
  await page.reload();
  await expect(page.getByTestId("kcal-left")).toHaveText("1,450");
  await page.goto("/");
  await expect(page.locator("#chk-9")).not.toBeChecked();
});

test("eat, habits version: protein at three meals plus a walk ticks Food and walking", async ({ page }) => {
  await trainFor(page, "fatloss");
  await aboutYou(page);
  await answer(page, "Yes");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start the plan" }).click();
  for (const meal of ["breakfast", "lunch", "dinner"]) await page.getByRole("checkbox", { name: `Protein at ${meal}` }).check();
  await page.getByRole("checkbox", { name: "Plants at lunch" }).check();
  await page.getByRole("checkbox", { name: "A 5 to 10 minute walk after a meal" }).check();
  await expect(page.locator("main")).not.toContainText(/kcal|\d,\d{3}|\d+ g\b/i);
  await page.goto("/");
  await expect(page.locator("#chk-9")).toBeChecked();
});

/* Today's cards. Default setup lifts Mon, Wed and Fri; 16 Dec 2026 is a Wednesday. */
const WED_LUNCH = new Date(2026, 11, 16, 13, 0);
const THU = new Date(2026, 11, 17, 9, 0);

test("today: the workout card starts the next session and follows it", async ({ page }) => {
  await page.clock.setFixedTime(WED_LUNCH);
  await page.goto("/");
  await expect(page.locator("#chk-3 ~ div")).toContainText("Strength or cardio. One rest day a week.");
  await expect(page.getByTestId("train-card")).toHaveCount(0);
  await expect(page.getByTestId("food-card")).toHaveCount(0);

  await trainFor(page, "fatloss");
  await page.goto("/");
  const card = page.getByTestId("train-card");
  await expect(card).toContainText("Full Body A");
  await expect(card).toContainText(/About \d+ min\./);
  // No checklist history yet, so no readiness verdict.
  await expect(page.getByTestId("readiness")).toHaveCount(0);

  await card.getByRole("button", { name: "Start session" }).click();
  await expect(page).toHaveURL(/\/train\/$/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tenaday.train.v1")!).draft.day)).toBe(0);
  await page.goto("/");
  await expect(card).toContainText(/Full Body A in progress: 0 of \d+ sets done\./);
  await card.getByRole("link", { name: "Continue session" }).click();
  await expect(page).toHaveURL(/\/train\/$/);
});

test("today: a rest day names the next lift", async ({ page }) => {
  await page.clock.setFixedTime(THU);
  await trainFor(page, "fatloss");
  await page.goto("/");
  await expect(page.getByTestId("train-card")).toContainText("Rest day. Next lift: Full Body A.");
});

test("today: the readiness note follows the last week of sleep", async ({ page }) => {
  await page.clock.setFixedTime(WED_LUNCH);
  await trainFor(page, "fatloss");
  const seed = (masks: number[]) =>
    page.evaluate((ms) => {
      const days: Record<string, { m: number; t: number }> = {};
      ms.forEach((m, i) => (days[`2026-12-${String(15 - i).padStart(2, "0")}`] = { m, t: 1 }));
      localStorage.setItem("tenaday.v1", JSON.stringify({ wake: "07:00", bed: "23:00", st: 1, days }));
    }, masks);
  const all = 255; // protocols 1 to 8
  const noSleep = 127; // 1 to 7
  await seed([all, all, all, all, noSleep, all, all]);
  await page.goto("/");
  await expect(page.getByTestId("readiness")).toContainText("Ready to progress. 6 of the last 7 nights with Sleep dark ticked");

  await seed([noSleep, noSleep, noSleep, all, all, all, all]);
  await page.reload();
  await expect(page.getByTestId("readiness")).toContainText("Hold loads today. The last three nights missed Sleep dark");
});

test("today: the food card shows the day and opens the sheet for this meal", async ({ page }) => {
  await page.clock.setFixedTime(WED_LUNCH);
  await setUpExample(page);
  await page.goto("/");
  const card = page.getByTestId("food-card");
  await expect(card).toContainText("0 of 2,090\u00a0kcal · protein 0 of 202\u00a0g. No walk yet.");

  await card.getByRole("link", { name: "Log lunch" }).click();
  const sheet = page.getByRole("dialog", { name: "Add a meal" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("radio", { name: "Lunch" })).toBeChecked();
  await expect(page).toHaveURL(/\/eat\/$/);
  await sheet.getByLabel("Calories").fill("640");
  await sheet.getByLabel("Protein g").fill("58");
  await sheet.getByRole("button", { name: "Add to lunch" }).click();
  await expect(sheet).toBeHidden();

  await page.goto("/");
  await expect(card).toContainText("640 of 2,090\u00a0kcal · protein 58 of 202\u00a0g");
});

test("today: the habits food card has no numbers", async ({ page }) => {
  await trainFor(page, "fatloss");
  await aboutYou(page);
  await answer(page, "Yes");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start the plan" }).click();
  await page.getByRole("checkbox", { name: "Protein at lunch" }).check();
  await page.goto("/");
  const card = page.getByTestId("food-card");
  await expect(card).toContainText("Protein at 1 of 3 meals. No walk yet.");
  await expect(card).not.toContainText(/kcal|\d+ g\b/);
  await expect(card.getByRole("link", { name: "Open Eat" })).toHaveAttribute("href", "/eat/");
});

/* Weigh-ins and the 2-week check. The worked example plans 0.69 kg a week of loss on 2,090 kcal. */
const START = new Date(2026, 11, 17, 9, 0);
const at = (days: number) => new Date(START.getTime() + days * 86400000);
const PLANNED = -(760 * 7) / 7700;

// Seeds from /privacy/, a page that doesn't load the body plan, so no open Eat page writes over it.
async function seedWeights(page: Page, fromDay: number, startKg: number, perWeek: number, days = 14) {
  await page.goto("/privacy/");
  return page.evaluate(
    ([fromDay, startKg, perWeek, days]) => {
      const b = JSON.parse(localStorage.getItem("tenaday.body.v1")!);
      const d0 = Date.parse("2026-12-17T12:00:00Z") + fromDay * 864e5;
      for (let i = 0; i < days; i++) b.weights[new Date(d0 + i * 864e5).toISOString().slice(0, 10)] = { kg: startKg + (perWeek * i) / 7, waistCm: null };
      localStorage.setItem("tenaday.body.v1", JSON.stringify(b));
    },
    [fromDay, startKg, perWeek, days],
  );
}

test("weigh-in: bad numbers are marked, a good one is saved and averaged", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  const card = page.getByTestId("weigh-in");
  await expect(card).toContainText("Next 2-week check: Thu 31 Dec.");
  await card.getByLabel("Weight kg").fill("5");
  await card.getByRole("button", { name: "Save weigh-in" }).click();
  await expect(card.getByRole("alert")).toContainText("between 35 and 250 kg");
  await expect(card.getByLabel("Weight kg")).toHaveAttribute("aria-invalid", "true");
  await card.getByLabel("Weight kg").fill("92,4");
  await card.getByLabel("Waist cm").fill("98");
  // Body fat came from a scale at setup, so each weigh-in asks for a reading.
  await card.getByLabel("Body fat %").fill("75");
  await card.getByRole("button", { name: "Save weigh-in" }).click();
  await expect(card.getByLabel("Body fat %")).toHaveAttribute("aria-invalid", "true");
  await card.getByLabel("Body fat %").fill("25.1");
  await card.getByRole("button", { name: "Save weigh-in" }).click();
  await expect(card).toContainText("Today: 92.4 kg · waist 98.0 cm · body fat 25.1%");
  await expect(card).toContainText("Last 7 days: 92.4 kg · waist 98.0 cm · body fat 25.1%, from 1 weigh-in.");
  await page.reload();
  await expect(card).toContainText("Today: 92.4 kg");
  await card.getByRole("button", { name: "Change" }).click();
  await expect(card.getByLabel("Weight kg")).toHaveValue("92.4");
});

test("2-week check: losing 30% slower than planned takes 150 kcal off", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  await seedWeights(page, 0, 92, PLANNED * 0.7);
  await page.clock.setFixedTime(at(14));
  await page.goto("/eat/");
  const check = page.getByTestId("check");
  await expect(check).toContainText("Your average weight went from 91.8 kg to 91.3 kg: −0.48 kg a week, against a plan of −0.69 kg.");
  await expect(check).toContainText("You're losing slower than planned, so calories go down 150 to 1,940 kcal.");
  await expect(page.getByTestId("kcal-left")).toHaveText("1,940");
  // No break offer before 8 weeks.
  await expect(check.getByRole("button", { name: /break/ })).toHaveCount(0);
  await check.getByRole("button", { name: "Got it" }).click();
  await expect(check).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("kcal-left")).toHaveText("1,940");
  await expect(page.getByTestId("check")).toHaveCount(0);
  await page.getByText("Your plan and answers").click();
  await expect(page.locator("main")).toContainText("From your 2-week checks");
  await page.goto("/");
  await expect(page.getByTestId("food-card")).toContainText("0 of 1,940 kcal");
});

test("2-week check: without weigh-ins in both weeks nothing changes", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  await page.clock.setFixedTime(at(15));
  await page.goto("/eat/");
  await expect(page.getByTestId("check")).toContainText("nothing to compare yet. Calories stay at 2,090 kcal.");
  await expect(page.getByTestId("kcal-left")).toHaveText("2,090");
  await expect(page.getByTestId("weigh-in")).toContainText("Next 2-week check: Fri 15 Jan.");
});

test("diet break: offered after 8 weeks, runs at maintenance, then the plan resumes", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  await seedWeights(page, 42, 88, PLANNED);
  await page.clock.setFixedTime(at(56));
  await page.goto("/eat/");
  const check = page.getByTestId("check");
  await expect(check).toContainText("close enough to plan, so calories stay at 2,090 kcal.");
  await expect(check).toContainText("eating below maintenance for 8 weeks. A break of 1 or 2 weeks at maintenance (2,850 kcal)");
  await check.getByRole("button", { name: "Take a 1-week break" }).click();
  await expect(page.getByTestId("break")).toContainText("eating at maintenance, 2,850 kcal, until Wed 17 Feb.");
  await expect(page.getByTestId("kcal-left")).toHaveText("2,850");
  await expect(page.getByTestId("weigh-in")).toContainText("Next 2-week check: Thu 4 Mar.");

  await page.clock.setFixedTime(at(63));
  await page.goto("/eat/");
  await expect(page.getByTestId("break")).toHaveCount(0);
  await expect(page.getByTestId("kcal-left")).toHaveText("2,090");
});

test("no weigh-ins or checks when numbers are hidden", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await trainFor(page, "fatloss");
  await aboutYou(page);
  await answer(page, "Yes");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start the plan" }).click();
  await expect(page.getByText("Eat shows habits here, not numbers")).toBeVisible();
  await page.clock.setFixedTime(at(20));
  await page.goto("/eat/");
  await expect(page.getByText("Eat shows habits here, not numbers")).toBeVisible();
  await expect(page.getByTestId("weigh-in")).toHaveCount(0);
  await expect(page.getByTestId("check")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tenaday.body.v1")!).cal.checks)).toEqual([]);
});

test("2-week check: a waist drop stops a cut when weight alone says eat less", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  await page.goto("/privacy/");
  await page.evaluate(() => {
    const b = JSON.parse(localStorage.getItem("tenaday.body.v1")!);
    b.weights["2026-12-17"] = { kg: 92, waistCm: 100, bf: null };
    b.weights["2026-12-24"] = { kg: 91.9, waistCm: 98.5, bf: null };
    localStorage.setItem("tenaday.body.v1", JSON.stringify(b));
  });
  await page.clock.setFixedTime(at(14));
  await page.goto("/eat/");
  await expect(page.getByTestId("check")).toContainText(
    "Weight alone says eat less, but your waist is down 1.5 cm: likely muscle replacing fat, so calories stay at 2,090 kcal.",
  );
  await expect(page.getByTestId("kcal-left")).toHaveText("2,090");
});

test("keep my weight: maintenance calories, today's weight as the target, no finish date", async ({ page }) => {
  await trainFor(page, "fatloss");
  await aboutYou(page);
  await answer(page, "No");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: /Keep my weight/ }).check({ force: true });
  const main = page.locator("main");
  await expect(main).toContainText("swapping fat for muscle");
  await expect(main).toContainText("about 92.0 kg");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(main).toContainText("keep my weight");
  await expect(main).toContainText("2,850");
  await page.getByRole("button", { name: "Start the plan" }).click();
  await expect(page.getByTestId("kcal-left")).toHaveText("2,850");
  await page.reload();
  await expect(page.getByTestId("kcal-left")).toHaveText("2,850");
});

/* Progress: what Eat and Train stored, as trends. */

test("progress: points to Train, then Eat, before there is anything to show", async ({ page }) => {
  await page.goto("/progress/");
  await expect(page.getByRole("heading", { name: "Progress", level: 1 })).toBeVisible();
  await expect(page.locator("main")).toContainText("Set up your training plan first");
  await trainFor(page, "fatloss");
  await page.goto("/progress/");
  await expect(page.locator("main")).toContainText("Set up the body plan on Eat");
  await expect(page.getByTestId("progress-strength")).toContainText("No sessions logged yet.");
  await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Progress" })).toHaveAttribute("aria-current", "page");
});

test("progress: body fat against its path, weight, waist, checks and lifts", async ({ page }) => {
  await page.clock.setFixedTime(START);
  await setUpExample(page);
  await page.goto("/progress/");
  // Before any weigh-in: the starting reading and the path.
  const fat = page.getByTestId("progress-fat");
  await expect(fat).toContainText("26.0%");
  await expect(fat).toContainText(/Target 16% by \d{1,2} \w{3} 2027, at 0\.75% of your weight a week\./);
  await expect(page.getByTestId("progress-weight")).toContainText("No weigh-ins yet.");
  await expect(page.getByTestId("progress-checks")).toContainText("Your first check is on 31 Dec 2026.");

  await page.goto("/privacy/");
  await page.evaluate(() => {
    const b = JSON.parse(localStorage.getItem("tenaday.body.v1")!);
    const d0 = Date.parse("2026-12-17T12:00:00Z");
    for (let i = 0; i < 14; i++)
      b.weights[new Date(d0 + i * 864e5).toISOString().slice(0, 10)] = { kg: 92 - i * 0.05, waistCm: 100 - i * 0.1, bf: 0.26 - i * 0.001 };
    localStorage.setItem("tenaday.body.v1", JSON.stringify(b));
    const tr = JSON.parse(localStorage.getItem("tenaday.train.v1")!);
    const set = (kg: number, reps: number) => ({ ex: "Squat", n: 1, kg, reps, rir: 2 });
    tr.sessions = [
      { id: "a", date: "2026-12-18", day: 0, name: "A", readiness: "green", sets: [set(100, 5)] },
      { id: "b", date: "2026-12-22", day: 0, name: "A", readiness: "green", sets: [set(102.5, 5)] },
    ];
    localStorage.setItem("tenaday.train.v1", JSON.stringify(tr));
  });
  // Opening Eat on the 14th day runs the check, which Progress then lists.
  await page.clock.setFixedTime(at(14));
  await page.goto("/eat/");
  await expect(page.getByTestId("check")).toBeVisible();
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Progress" }).click();

  await expect(fat).toContainText("About 25.0%");
  await expect(fat).toContainText("The plan expected about");
  await expect(fat).toContainText("Home scales can be off by a few points");
  const weight = page.getByTestId("progress-weight");
  await expect(weight).toContainText("91.5 kg");
  await expect(weight).toContainText("−0.5 kg since you started on 17 Dec 2026.");
  await expect(weight).toContainText("Last 2 weeks: −0.27 kg a week, against a plan of −0.69 kg.");
  await expect(page.getByTestId("progress-waist")).toContainText("−1.0 cm since 17 Dec 2026.");
  await expect(page.getByTestId("progress-checks")).toContainText(/31 Dec 2026 · .+\d kcal/);
  const lifts = page.getByTestId("progress-strength");
  await expect(lifts).toContainText("Squat");
  await expect(lifts).toContainText("119.5 kg est. max");
  await expect(lifts).toContainText("+3 kg since 18 Dec 2026");

  // The chart reads out the day under the crosshair, from the keyboard too.
  const chart = weight.getByRole("img", { name: /^Weight, 7-day average: 91\.5 kg on 30 Dec/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await expect(weight.locator("[aria-live]")).toHaveText("17 Dec: 92.0 kg");
  await weight.getByText("Show the numbers").click();
  await expect(weight.getByRole("table")).toContainText("17 Dec 2026");
});
