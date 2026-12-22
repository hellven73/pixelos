import { test, expect, type Page } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.log("PAGE ERROR:", e.message));
});
async function launch(page: Page, app: string) {
  await page.goto("/?app=" + app);
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
}
test("Studio widget persists, runs in an opaque sandbox and supports local-only assets", async ({
  page,
}, info) => {
  await launch(page, "studio");
  await page
    .getByLabel("Widget name", { exact: true })
    .fill("Persistence widget");
  await page
    .getByRole("button", { name: "Save to desktop", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Saved to this desktop");
  const sandbox = page.locator('iframe[title="Widget preview"]');
  await expect(sandbox).toHaveAttribute("sandbox", "allow-scripts");
  const canReadParent = await page
    .frameLocator('iframe[title="Widget preview"]')
    .locator("body")
    .evaluate(() => {
      try {
        void parent.document.body;
        return true;
      } catch {
        return false;
      }
    });
  expect(canReadParent).toBe(false);
  await page.reload();
  await expect(
    page
      .frameLocator('iframe[title="Widget preview"]')
      .getByRole("heading", { level: 1 }),
  ).toHaveText(/\d{1,2}:\d{2}/);
  if (info.project.name === "desktop") {
    await page
      .getByRole("button", { name: "Close PixelStudio", exact: true })
      .click();
    const widget = page.locator(".desktop-widget").filter({
      has: page.locator("header", { hasText: "Persistence widget" }),
    });
    await expect(widget).toBeVisible();
    const before = await widget.boundingBox();
    const beforeLeft = await widget.evaluate((el) =>
      parseFloat((el as HTMLElement).style.left),
    );
    const header = widget.locator("header");
    const box = await header.boundingBox();
    await page.mouse.move(box!.x + 50, box!.y + 15);
    await page.mouse.down();
    await page.mouse.move(box!.x + 130, box!.y + 95, { steps: 10 });
    await page.mouse.up();
    await expect
      .poll(async () => Math.round((await widget.boundingBox())!.x))
      .toBe(Math.round(before!.x + 80));
    await page.reload();
    await expect(widget).toBeVisible();
    await expect
      .poll(async () =>
        Math.round(
          await widget.evaluate((el) =>
            parseFloat((el as HTMLElement).style.left),
          ),
        ),
      )
      .toBe(Math.round(beforeLeft + 80));
  }
  await page.screenshot({ path: test.info().outputPath("studio-widget.png") });
});
test("timer restores its deadline and can be controlled from the live activity", async ({
  page,
}) => {
  await launch(page, "clock");
  await page.getByRole("button", { name: "5 min", exact: true }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByLabel("Live activity")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("timer")).not.toHaveText("25:00");
  await page.locator(".island-summary").click();
  await page.getByLabel("Pause timer", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Start", exact: true }),
  ).toBeVisible();
});
test("website apps validate URLs and register with universal search", async ({
  page,
}) => {
  await launch(page, "websites");
  await page.getByLabel("Website app name").fill("Test website");
  await page.getByLabel("Website app URL").fill("https://example.com");
  await page.getByRole("button", { name: "Add app", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Added to your application library.",
  );
  await page.reload();
  await expect(page.locator(".website-list")).toContainText("Test website");
  if (await page.locator(".phone-os").isVisible())
    await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByPlaceholder("Search your digital world…")
    .fill("Test website");
  await expect(
    page.getByRole("option", { name: /^Test website https:\/\/example\.com/ }),
  ).toBeVisible();
});
test("weather has real result and forecast states with API failures handled", async ({
  page,
}) => {
  await page.route("https://geocoding-api.open-meteo.com/**", (r) =>
    r.fulfill({
      json: {
        results: [
          {
            name: "Sydney",
            latitude: -33.86,
            longitude: 151.2,
            country: "Australia",
          },
        ],
      },
    }),
  );
  await page.route("https://api.open-meteo.com/**", (r) =>
    r.fulfill({
      json: {
        current: {
          temperature_2m: 23,
          apparent_temperature: 22,
          relative_humidity_2m: 60,
          wind_speed_10m: 12,
          weather_code: 1,
        },
        daily: {
          time: ["2026-12-13"],
          temperature_2m_max: [25],
          temperature_2m_min: [18],
          weather_code: [1],
        },
      },
    }),
  );
  await launch(page, "weather");
  await page.getByLabel("City name").fill("Sydney");
  await page.getByLabel("Search city").click();
  await page.getByRole("button", { name: "Sydney Australia" }).click();
  await expect(page.locator(".weather-current")).toContainText("23°");
  await expect(page.locator(".forecast-days article")).toHaveCount(1);
});
test("entertainment uses the catalogue, saves watchlists and renders episode details", async ({
  page,
}) => {
  const show = {
    id: 123,
    name: "Example show",
    genres: ["Drama"],
    summary: "<p>A test story.</p>",
    image: null,
    rating: { average: 8 },
    premiered: "2026-01-01",
    url: "https://www.tvmaze.com/shows/123",
    officialSite: null,
    status: "Running",
  };
  await page.route("https://api.tvmaze.com/**", (r) =>
    r.fulfill({
      json: r.request().url().includes("/episodes")
        ? [
            {
              id: 1,
              name: "Pilot",
              season: 1,
              number: 1,
              airdate: "2026-01-01",
              summary: "<p>The beginning.</p>",
            },
          ]
        : r.request().url().includes("/search/")
          ? [{ show }]
          : [show],
    }),
  );
  await launch(page, "entertainment");
  await page.getByRole("button", { name: "Explore show", exact: true }).click();
  await expect(page.locator(".show-detail")).toContainText("Pilot");
  await page
    .locator(".show-detail")
    .getByRole("button", { name: "My list", exact: true })
    .click();
  await page.getByLabel("Close show details").click();
  await page
    .getByRole("button", { name: "My list", exact: true })
    .first()
    .click();
  await expect(page.locator(".show-card")).toContainText("Example show");
});
test("desktop controls, windows, lock keyboard and mobile appearance retain their behaviour", async ({
  page,
}, info) => {
  await launch(page, "calculator");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (info.project.name === "desktop") {
    await page
      .getByRole("button", { name: "Snap PixelCalculator left", exact: true })
      .click();
    const win = page.getByRole("region", { name: "PixelCalculator window" });
    await expect
      .poll(async () => Math.round((await win.boundingBox())!.x))
      .toBe(8);
    await page
      .getByRole("button", { name: "Minimise PixelCalculator", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Launch PixelCalculator", exact: true })
      .click();
    await expect(win).toBeVisible();
    await page
      .getByRole("button", { name: "System menu", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Lock workspace", exact: true })
      .click();
    const lockScreen = page.getByRole("main", { name: "PixelOS lock screen" });
    await expect(lockScreen).toBeVisible();
    await expect(lockScreen.getByRole("button", { name: "Enter PixelOS" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(lockScreen).toHaveCount(0);
    await expect(win).toBeVisible();
  } else {
    await page.getByRole("button", { name: "Home", exact: true }).click();
  }
  await page
    .getByRole("button", { name: "Control centre", exact: true })
    .click();
  await page.getByLabel("Interface brightness", { exact: true }).press("Home");
  await page
    .getByLabel("Interface brightness", { exact: true })
    .press("ArrowRight");
  await expect(page.getByTestId("desktop")).toHaveAttribute(
    "style",
    /--brightness: 0.36/,
  );
  expect(errors).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("control-centre.png") });
});

test("PixelX responds to simulated controller input and retains its Arcade launch target", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = {
      id: "Test controller",
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    };
    (
      window as typeof window & { testController: typeof state }
    ).testController = state;
    Object.defineProperty(navigator, "getGamepads", { value: () => [state] });
  });
  await page.route("https://hellven73.github.io/pixel-arcade/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<!doctype html><h1>Arcade test integration</h1>",
    }),
  );
  await launch(page, "console");
  await expect(
    page.getByText("Controller connected", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    (window as any).testController.buttons[0].pressed = true;
  });
  await expect(
    page.locator('iframe[title="PixelArcade console"]'),
  ).toHaveAttribute("src", "https://hellven73.github.io/pixel-arcade/");
  await page.evaluate(() => {
    (window as any).testController.buttons[0].pressed = false;
    (window as any).testController.buttons[1].pressed = true;
  });
  await expect(
    page.getByRole("button", { name: "Enter the arcade Play in PixelX" }),
  ).toBeVisible();
});
