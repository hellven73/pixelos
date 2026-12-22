import { test, expect } from "@playwright/test";
test("gallery filters, favourites, applies both surfaces and persists", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Desktop wallpaper and banner layout",
  );
  await page.goto("/?app=wallpapers");
  await expect(
    page.getByRole("heading", { name: "PixelWallpapers" }),
  ).toBeVisible();
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.getByRole("button", { name: "Favourite Liquid Onyx" }).click();
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Preview Liquid Onyx" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Preview Liquid Onyx" }).click();
  await page.getByRole("button", { name: "Apply to both" }).click();
  await expect(page.locator(".wallpaper")).toHaveCSS(
    "background-image",
    /liquid-onyx\.webp/,
  );
  await expect(page.locator(".pixel-notification-banner")).toContainText(
    "Wallpaper updated.",
  );
  await page.getByRole("button", { name: "Dismiss banner" }).click();
  await page.getByRole("button", { name: "Back to gallery" }).click();
  await page.screenshot({ path: "/tmp/pixel-wall-gallery.png" });
  await page.reload();
  await expect(page.locator(".wallpaper")).toHaveCSS(
    "background-image",
    /liquid-onyx\.webp/,
  );
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Preview Liquid Onyx" }),
  ).toBeVisible();
  await page.evaluate(() => dispatchEvent(new CustomEvent("pixelos-lock")));
  await expect(
    page.getByRole("main", { name: "PixelOS lock screen" }),
  ).toHaveCSS("background-image", /liquid-onyx\.webp/);
});
test("mobile wallpaper preview and apply", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Mobile gallery");
  await page.goto("/?app=wallpapers");
  await expect(
    page.getByRole("heading", { name: "PixelWallpapers" }),
  ).toBeVisible();
  await page.getByLabel("Search wallpapers").fill("Jade Flow");
  await page.getByRole("button", { name: "Preview Jade Flow" }).click();
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await expect(page.locator(".wallpaper")).toHaveCSS(
    "background-image",
    /jade\.webp/,
  );
  await expect(page.locator(".pixel-notification-banner")).toContainText(
    "Wallpaper updated.",
  );
});
