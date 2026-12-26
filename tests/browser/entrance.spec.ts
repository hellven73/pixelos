import { test, expect } from "@playwright/test";
test.use({ reducedMotion: "no-preference" });
test("first-run guest setup, preferences and repeat visit", async ({
  page,
}) => {
  await page.goto("/?view=classic");
  await expect(page.getByRole("heading", { name: "PixelOS" })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page.getByLabel("Display name").fill("Guest test");
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await page.getByRole("button", { name: "Enter PixelOS" }).click();
  await page.getByRole("button", { name: "Not now — enter PixelOS" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
  await page.reload();
  await expect(page.getByTestId("cinematic-boot")).toBeVisible();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toHaveClass(/theme-light/);
  await expect(page.getByRole("main", { name: "PixelOS welcome" })).toHaveCount(
    0,
  );
});
test("PixelID registration points to the existing portal and sign-in opens PixelID", async ({
  page,
}) => {
  await page.goto("/?view=classic");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Create a PixelID" }).click();
  await expect(
    page.getByRole("link", { name: "Create my PixelID" }),
  ).toHaveAttribute("href", "https://hellven73.github.io/pixelid/?mode=signup");
  await page
    .getByRole("button", { name: "Continue to PixelID sign-in" })
    .click();
  await page.getByRole("button", { name: "Not now — enter PixelOS" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(
    page.getByText("One account. Everything Pixel.", { exact: true }),
  ).toBeVisible();
});
test("deep links play the animation and bypass setup; welcome replay is optional", async ({
  page,
}) => {
  await page.goto("/?app=calculator");
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByLabel("Calculation", { exact: true })).toBeVisible();
  await page.goto("/?welcome=1");
  await expect(page.getByRole("heading", { name: "PixelOS" })).toBeVisible();
  await page.getByRole("button", { name: "Skip setup" }).click();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await expect(page).not.toHaveURL(/welcome=1/);
});

test("cinematic runs to completion and hands control to the desktop", async ({
  page,
}) => {
  await page.goto("/?welcome=1");
  await page.getByRole("button", { name: "Skip setup" }).click();
  const cinematic = page.getByRole("dialog", {
    name: "PixelOS cinematic entrance",
  });
  await expect(cinematic).toBeVisible();
  await expect(
    page.locator('[data-testid="workspace-shell"][inert]'),
  ).toHaveCount(1);
  await expect(page.getByTestId("desktop")).toBeVisible();
  await expect(cinematic).toHaveCount(0, { timeout: 12000 });
  await expect(
    page.locator('[data-testid="workspace-shell"][inert]'),
  ).toHaveCount(0);
  await expect(page.getByTestId("desktop")).toBeVisible();
});
test("reduced motion skips cinematic", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?welcome=1");
  await page.getByRole("button", { name: "Skip setup" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
  await expect(page.getByTestId("cinematic-boot")).toHaveCount(0);
});
test("Escape skips the cinema without invoking desktop shortcuts", async ({
  page,
}) => {
  await page.goto("/?welcome=1");
  await page.getByRole("button", { name: "Skip setup" }).click();
  await expect(page.getByTestId("cinematic-boot")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("cinematic-boot")).toHaveCount(0);
  await expect(page.getByTestId("desktop")).toBeVisible();
});

test("cinematic animates the Pixel logo when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type === "webgl" || type === "webgl2") return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto("/?welcome=1");
  await page.getByRole("button", { name: "Skip setup" }).click();
  const tile = page.locator(".px-mosaic i").first();
  await expect(tile).toBeVisible();
  const transform = () => tile.evaluate((el) => getComputedStyle(el).transform);
  const start = await transform();
  await expect.poll(transform).not.toBe(start);
  await expect(page.locator(".px-word")).toHaveText("PixelOS");
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByTestId("desktop")).toBeVisible();
});
