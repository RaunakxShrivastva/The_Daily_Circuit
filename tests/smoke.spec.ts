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
    await page.locator("#page-02").scrollIntoViewIfNeeded();
    await expect(page.locator("#page-02")).toBeVisible();
    await expect(page.getByText("TODAY'S BEST MODEL & EFFICIENCY LEDGER")).toBeVisible();
    await expect(page.getByText("TODAY'S TOP GITHUB REPOSITORIES")).toBeVisible();

    await page.locator("#page-02").getByRole("button", { name: /Read Full Story/i }).click();
    await expect(page.getByRole("button", { name: "Evidence Desk" })).toBeVisible();
    await page.getByRole("button", { name: /Close/i }).first().click();

    // Verify Notch Cmd+K Search & AI Search
    await page.keyboard.press("Control+k");
    await expect(page.locator("#notch-search-input")).toBeVisible();
    await page.locator("#notch-search-input").fill("FlashAttention");
    await expect(page.getByText("FlashAttention-2").first()).toBeVisible();
    await page.getByRole("button", { name: /Ask AI/i }).click();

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

  test("Research Studio Gallery renders & opens full Paper Workspace", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/?mode=research", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);

    await expect(page.locator("#homeHero")).toBeVisible();
    await page.locator("#gallerySection").scrollIntoViewIfNeeded();
    await expect(page.getByText("Research Paper Gallery")).toBeVisible();

    const cards = page.locator("#gallerySection article");
    expect(await cards.count()).toBeGreaterThanOrEqual(5);
    await cards.first().click();

    await expect(page.locator("#paperWorkspace")).toBeVisible();
    await expect(page.locator("#applePdfViewer")).toBeVisible();
    await page.getByRole("button", { name: "Structured Notes", exact: true }).click();
    await expect(page.getByText(/FULL PAPER NOTES/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Download Notes/i })).toBeVisible();

    await expect(page.locator("#anatomySection canvas")).toBeVisible();
    await expect(page.locator("#mindmapSection")).toBeVisible();
    await expect(page.locator("#flowchartSection")).toBeVisible();
    await page.locator("#flowchartSection").getByRole("button", { name: /Next/i }).click();

    await expect(page.locator("#mathCodeSection")).toBeVisible();
    const mathSliders = page.locator("#mathCodeSection input[type='range']");
    expect(await mathSliders.count()).toBe(2);
    await mathSliders.first().fill("12");
    await page.getByRole("button", { name: "Copy PyTorch" }).click();

    await page.locator("#paperWorkspace").getByRole("button", { name: /Break It/i }).click();
    await expect(page.getByText(/FAULT ACTIVE|FAULT INJECTED/i).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
