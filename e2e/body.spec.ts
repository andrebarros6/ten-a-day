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
    await expect(main).toContainText("habits instead of numbers");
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
