import { test, expect } from "@playwright/test";
async function setupGuest(page: import("@playwright/test").Page) {
  await page.goto("/?view=classic");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page
    .getByRole("button", { name: "Enter PixelOS", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Make it private." }),
  ).toBeVisible();
}
test("PIN setup gates reloads, direct app links, and incorrect credentials", async ({
  page,
}) => {
  await setupGuest(page);
  await page.getByLabel("New pin", { exact: true }).fill("735192");
  await page.getByLabel("Confirm pin", { exact: true }).fill("735192");
  await page.getByRole("button", { name: "Save screen lock" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("pixelos-local-lock-v1")!),
  );
  expect(saved).toMatchObject({ version: 1, method: "pin" });
  expect(saved.hash).toMatch(/^[a-f0-9]{64}$/);
  expect(saved.salt).toMatch(/^[a-f0-9]{32}$/);
  expect(saved.hash).not.toBe("735192");
  await page.goto("/");
  await expect(page.getByRole("main", { name: "PixelOS lock screen" })).toBeVisible();
  await expect(page.locator('iframe[title="PixelOS Desktop"]')).toHaveCount(0);
  await page.goto("/?app=calculator");
  await expect(
    page.getByRole("main", { name: "PixelOS lock screen" }),
  ).toBeVisible();
  await expect(page.getByTestId("desktop")).toHaveCount(0);
  await page.getByLabel("PIN", { exact: true }).fill("000000");
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Incorrect pin");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("desktop")).toHaveCount(0);
  await page.getByLabel("PIN", { exact: true }).fill("735192");
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByLabel("Calculation", { exact: true })).toBeVisible();
  await page.evaluate(() => dispatchEvent(new CustomEvent("pixelos-lock")));
  await expect(
    page.getByRole("main", { name: "PixelOS lock screen" }),
  ).toBeVisible();
  await expect(page.getByTestId("desktop")).not.toBeVisible();
  await page.getByLabel("PIN", { exact: true }).fill("735192");
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByLabel("Calculation", { exact: true })).toBeVisible();
});
test("pattern setup confirms a pattern and can unlock it on a fresh visit", async ({
  page,
}) => {
  await setupGuest(page);
  await page.getByRole("button", { name: "Pattern", exact: true }).click();
  for (const label of ["New pattern", "Confirm pattern"])
    for (const n of [1, 2, 5, 8]) {
      await page
        .getByRole("button", { name: label + " point " + n, exact: true })
        .click();
    }
  await page.getByRole("button", { name: "Save screen lock" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("main", { name: "PixelOS lock screen" }),
  ).toBeVisible();
  for (const n of [1, 2, 5, 8])
    await page
      .getByRole("button", { name: "Pattern point " + n, exact: true })
      .click();
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
});
test("password lock can be configured, changed and removed in settings", async ({
  page,
}) => {
  await page.goto("/?app=settings");
  await expect(
    page.getByRole("heading", { name: "Appearance", exact: true }),
  ).toBeVisible();
  const mobile = await page.getByLabel("Settings category").isVisible();
  if (mobile)
    await page.getByLabel("Settings category").selectOption("Screen lock");
  else
    await page
      .getByRole("button", { name: "Screen lock", exact: true })
      .click();
  await page.getByRole("button", { name: "Password", exact: true }).click();
  await page.getByLabel("New password", { exact: true }).fill("test-secret-01");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("test-secret-02");
  await page.getByRole("button", { name: "Save screen lock" }).click();
  await expect(page.getByRole("status")).toContainText("do not match");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("test-secret-01");
  await page.getByRole("button", { name: "Save screen lock" }).click();
  await expect(page.getByRole("status")).toContainText("Screen lock saved");
  await page
    .getByLabel("Current password", { exact: true })
    .fill("wrong-secret");
  await page.getByRole("button", { name: "Remove lock", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Incorrect password");
  await page
    .getByLabel("Current password", { exact: true })
    .fill("test-secret-01");
  await page
    .getByLabel("New password", { exact: true })
    .fill("new-test-secret-02");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("new-test-secret-02");
  await page.getByRole("button", { name: "Save screen lock" }).click();
  await expect(page.getByRole("status")).toContainText("Screen lock saved");
  await page
    .getByLabel("Current password", { exact: true })
    .fill("new-test-secret-02");
  await page.getByRole("button", { name: "Remove lock", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Screen lock removed");
  await page.reload();
  await expect(page.getByTestId("desktop")).toBeVisible();
});
