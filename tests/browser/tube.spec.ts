import { test, expect } from "@playwright/test";

test("PixelTube validates links, opens the official player and saves local links", async ({ page }) => {
  await page.route("https://www.youtube.com/embed/**", route => route.fulfill({ contentType: "text/html", body: "<p>Mock embedded player</p>" }));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  const input = page.getByLabel("YouTube video link");
  await input.fill("https://example.com/not-a-video");
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  await expect(page.getByRole("status").filter({hasText:"Paste a valid public YouTube video link"})).toBeVisible();
  await input.fill("https://youtu.be/M7lc1UVf-VE");
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  await expect(page.getByTitle("YouTube video player")).toHaveAttribute("src", "https://www.youtube.com/embed/M7lc1UVf-VE?playsinline=1");
  await page.getByLabel("Saved video title").fill("My video");
  await page.getByRole("button", { name: "Save video" }).click();
  await expect(page.getByRole("button", { name: "My video YouTube video" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "My video YouTube video" }).click();
  await expect(page.getByTitle("YouTube video player")).toBeVisible();
  await page.getByRole("button", { name: "Remove My video" }).click();
  await expect(page.getByRole("button", { name: "My video YouTube video" })).toHaveCount(0);
});
