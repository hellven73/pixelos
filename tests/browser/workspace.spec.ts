import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }, testInfo) => {
  page.on("pageerror", (e) => console.log("PAGE ERROR:", e.message));
  test.skip(
    testInfo.project.name === "mobile",
    "Dedicated phone flows are covered by phone.spec.ts",
  );
});
test("launch, create files and retain notes and settings after reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip setup" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByPlaceholder("Search your digital world…").fill("welcome");
  await page.getByPlaceholder("Search your digital world…").press("Enter");
  await page.getByRole("button", { name: "Your files", exact: true }).click();
  await page.getByRole("button", { name: "Folder", exact: true }).click();
  await page.getByLabel("Item name").fill("Persistence test");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.locator(".file-item").filter({ hasText: "Persistence test" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".file-item").filter({ hasText: "Persistence test" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close PixelFiles", exact: true })
    .click();
  await page
    .getByRole("button", { name: "A new thought", exact: true })
    .click();
  await page.getByLabel("Note title", { exact: true }).fill("Saved thought");
  await page
    .getByLabel("Note body", { exact: true })
    .fill("This is persistent.");
  await page
    .getByRole("button", { name: "Preview Markdown", exact: true })
    .click();
  await page.reload();
  await expect(page.getByLabel("Note title", { exact: true })).toHaveValue(
    "Saved thought",
  );
  await page
    .getByRole("button", { name: "Close PixelNotes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Account settings", exact: true })
    .isVisible()
    .then(async (visible) => {
      if (visible)
        await page
          .getByRole("button", { name: "Account settings", exact: true })
          .click();
      else {
        await page.getByRole("button", { name: "Search", exact: true }).click();
        await page
          .getByPlaceholder("Search your digital world…")
          .fill("settings");
        await page
          .getByPlaceholder("Search your digital world…")
          .press("Enter");
      }
    });
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByRole("button", { name: "Pixel Light", exact: true }).click();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
  await page.getByRole("button", { name: "Wallpapers", exact: true }).click();
  await page.reload();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
});
test("search launches calculator with real results", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip setup" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByPlaceholder("Search your digital world…").fill("calculator");
  await page.getByPlaceholder("Search your digital world…").press("Enter");
  await page.getByLabel("Calculation", { exact: true }).fill("12*(3+4)");
  await page.getByLabel("Calculation", { exact: true }).press("Enter");
  await expect(page.locator(".calc-output")).toHaveText("84");
});
test("offline shell reloads and opens a lazy local app", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip setup" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByPlaceholder("Search your digital world…").fill("calculator");
  await page.getByPlaceholder("Search your digital world…").press("Enter");
  await expect(page.getByLabel("Calculation", { exact: true })).toBeVisible();
  await context.setOffline(false);
});
