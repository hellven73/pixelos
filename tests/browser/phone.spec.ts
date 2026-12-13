import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/?view=phone");
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
});
test("phone home, notes, app switcher and control centre work", async ({
  page,
}) => {
  await expect(
    page.getByRole("main", { name: "Phone home screen" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open PixelNotes", exact: true })
    .click();
  await page.locator(".note-row").first().click();
  await page.getByLabel("Note title", { exact: true }).fill("My phone note");
  await page
    .getByRole("button", { name: "Back to notes", exact: true })
    .click();
  await expect(
    page.locator(".note-row").filter({ hasText: "My phone note" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.getByRole("button", { name: "Recent apps", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Recent applications" }),
  ).toBeVisible();
  await page
    .locator(".phone-recent-open")
    .filter({ hasText: "PixelNotes" })
    .click();
  await expect(
    page.getByRole("region", { name: "PixelNotes window" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page
    .getByRole("button", { name: "Control centre", exact: true })
    .click();
  await page.getByRole("button", { name: /Appearance/ }).click();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
});
test("GitHub launch target replaces the old domain", async ({ page }) => {
  await page
    .getByRole("button", { name: "Open PixelBrowser", exact: true })
    .click();
  await page
    .getByLabel("New tab search", { exact: true })
    .fill("https://pixelarcade.com.au/");
  await page.getByLabel("New tab search", { exact: true }).press("Enter");
  await expect(
    page.locator('iframe[title="Embedded website"]'),
  ).toHaveAttribute("src", "https://hellven73.github.io/pixel-arcade/");
  await expect(page.getByLabel("Address bar", { exact: true })).toHaveValue(
    "https://hellven73.github.io/pixel-arcade/",
  );
});
test("mobile apps stay within the screen width", async ({ page }) => {
  for (const app of [
    "PixelFiles",
    "PixelNotes",
    "PixelCalculator",
    "PixelSettings",
    "PixelCode",
  ]) {
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.getByPlaceholder("Search your digital world…").fill(app);
    await page.getByPlaceholder("Search your digital world…").press("Enter");
    await expect(
      page.getByRole("region", { name: app + " window" }),
    ).toBeVisible();
    const overflow = await page
      .locator(".phone-app-content:visible")
      .evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(overflow).toBe(false);
    await page.getByRole("button", { name: "Home", exact: true }).click();
  }
});
