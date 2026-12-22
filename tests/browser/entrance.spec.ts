import { test, expect } from "@playwright/test";
test("first-run guest setup, preferences and repeat visit", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Make it yours." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page.getByLabel("Display name").fill("Guest test");
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await page.getByRole("button", { name: "Enter PixelOS" }).click();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
  await page.reload();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
  await expect(page.getByRole("main", { name: "PixelOS welcome" })).toHaveCount(
    0,
  );
});
test("PixelID registration points to the existing portal and sign-in opens PixelID", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Create a PixelID" }).click();
  await expect(
    page.getByRole("link", { name: "Create my PixelID" }),
  ).toHaveAttribute("href", "https://hellven73.github.io/pixelid/?mode=signup");
  await page
    .getByRole("button", { name: "Continue to PixelID sign-in" })
    .click();
  await expect(
    page.getByText("One account. Everything Pixel.", { exact: true }),
  ).toBeVisible();
});
test("deep links bypass entrance; welcome replay is optional", async ({
  page,
}) => {
  await page.goto("/?app=calculator");
  await expect(page.getByLabel("Calculation", { exact: true })).toBeVisible();
  await page.goto("/?welcome=1");
  await expect(
    page.getByRole("heading", { name: "Make it yours." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Skip setup" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await expect(page).not.toHaveURL(/welcome=1/);
});
