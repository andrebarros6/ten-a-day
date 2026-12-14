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
