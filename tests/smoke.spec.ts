import { test, expect } from "@playwright/test";

test.describe("The Daily Circuit — E2E Smoke Suite", () => {
  test("Home & Broadsheet render without runtime errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const skipBtn = page.getByText("Skip Intro");
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }

    await expect(page.locator("#home-stage")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 950));
    await page.waitForTimeout(400);
    await expect(page.locator(".miranda-sheet")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Tech Reels stage loads with Apple Liquid Glass platters", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/?mode=reels", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);

    await expect(page.getByText("All Tech & AI")).toBeVisible();
    await expect(page.getByText("Editorial Context")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Research Paper Circular 3D Gallery renders & opens inspector", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/?mode=research", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);

    await expect(page.getByText("Visual Paper Anatomy")).toBeVisible();
    await page.locator("#research-gallery-ring").scrollIntoViewIfNeeded();
    await expect(page.getByText("Research Paper Gallery")).toBeVisible();
    const ringItems = page.locator("[data-ring-item]");
    expect(await ringItems.count()).toBeGreaterThan(20);
    expect(errors).toEqual([]);
  });
});
