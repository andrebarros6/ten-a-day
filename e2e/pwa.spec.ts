import { devices, expect, test } from "@playwright/test";

/* The installable app: the service worker keeps a copy of the site so it opens with no signal. */

test("opens offline once visited: pages, reloads and section links", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first visit is not controlled yet; from the next load it is.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // Every page is saved on install, not only the ones visited.
  await expect
    .poll(() => page.evaluate(async () => !!(await caches.match("/protocols/"))), { timeout: 15000 })
    .toBe(true);
  // ...and the styles and fonts those pages use, found by reading them.
  const saved = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) urls.push(r.url);
    return urls;
  });
  expect(saved.some((u) => u.endsWith(".css"))).toBe(true);
  expect(saved.some((u) => u.endsWith(".woff2"))).toBe(true);

  await context.setOffline(true);

  await page.goto("/protocols/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Section links navigate inside the app (prefetch files), also offline.
  await page.getByRole("link", { name: "Train" }).first().click();
  await expect(page).toHaveURL(/\/train\/$/);
  await expect(page.getByRole("button", { name: "Build my plan" })).toBeVisible();

  // Ticking works offline: the data was always on the device.
  await page.goto("/");
  const box = page.getByRole("checkbox").first();
  await box.check({ force: true });
  await expect(box).toBeChecked();

  // A share link with a code still opens the saved page.
  await page.goto("/?ref=ABC123");
  await expect(page.getByRole("checkbox").first()).toBeVisible();
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: devices["iPhone 15"].userAgent });

  test("Today explains Add to Home Screen, and Not now hides it for good", async ({ page }) => {
    await page.goto("/");
    const hint = page.getByTestId("install-hint");
    await expect(hint).toContainText("Add to Home Screen");
    await expect(hint).toContainText("keeps its own data");
    await hint.getByRole("button", { name: "Not now" }).click();
    await expect(hint).toBeHidden();
    await page.reload();
    await expect(page.getByRole("checkbox").first()).toBeVisible();
    await expect(hint).toBeHidden();
  });
});

test("no install hint on a desktop browser with no install prompt", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  await expect(page.getByTestId("install-hint")).toHaveCount(0);
});
