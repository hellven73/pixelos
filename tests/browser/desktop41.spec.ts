import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "4.1 desktop shell");
  await page.goto("/?app=files");
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
});
test("Files paths, sorting, selection and preview", async ({ page }) => {
  const files = page.getByRole("region", { name: "PixelFiles window" });
  await files.locator(".file-item").filter({ hasText: "Documents" }).dblclick();
  await expect(
    files.getByRole("navigation", { name: "File path" }),
  ).toContainText("Documents");
  await files.getByLabel("Sort files").selectOption("modified");
  await files
    .locator(".file-item")
    .filter({ hasText: "Welcome to PixelOS.md" })
    .click();
  await files.getByRole("button", { name: "Preview selected file" }).click();
  await expect(files.getByLabel("File contents")).toBeVisible();
  await files.getByLabel("Close preview").click();
  await files
    .getByRole("navigation", { name: "File path" })
    .getByRole("button", { name: "All files" })
    .click();
  await expect(
    files.locator(".file-item").filter({ hasText: "Documents" }),
  ).toBeVisible();
});
test("Window menu offers dock-aware tiling and the keyboard centres a window", async ({
  page,
}) => {
  const win = page.getByRole("region", { name: "PixelFiles window" });
  await page.getByRole("button", { name: "Window", exact: true }).click();
  await page.getByRole("button", { name: "Tile left", exact: true }).click();
  await expect
    .poll(async () => Math.round((await win.boundingBox())!.x))
    .toBe(8);
  await page.keyboard.press("Control+Shift+ArrowDown");
  await expect
    .poll(async () => Math.round((await win.boundingBox())!.x))
    .toBeGreaterThan(8);
  await page.getByRole("button", { name: "Window", exact: true }).click();
  await page
    .getByRole("button", { name: "Fill workspace", exact: true })
    .click();
  await expect(win).toHaveClass(/maximised/);
  const boundary = await page.locator(".dock").boundingBox();
  await expect
    .poll(async () => {
      const box = (await win.boundingBox())!;
      return box.y + box.height;
    })
    .toBeLessThanOrEqual(boundary!.y + 2);
});
test("Notifications retain read state and filter unread items", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Close PixelFiles" }).click();
  await page
    .locator(".desktop")
    .click({ button: "right", position: { x: 600, y: 250 } });
  await page.getByRole("button", { name: "Refresh desktop" }).click();
  await page.getByRole("button", { name: "Notification centre" }).click();
  const centre = page.getByRole("region", { name: "Notification centre" });
  await expect(centre).toContainText("Desktop refreshed");
  await centre.getByRole("button", { name: "Mark all as read" }).click();
  await centre.getByRole("button", { name: "Unread", exact: true }).click();
  await expect(centre).toContainText("No unread notifications");
  await centre.getByRole("button", { name: "All", exact: true }).click();
  await expect(centre).toContainText("Desktop refreshed");
  await page.reload();
  await page.getByRole("button", { name: "Notification centre" }).click();
  await expect(centre).toContainText("You're up to date");
});
