import { test, expect } from "@playwright/test";

test("PixelChess opens inside PixelOS, plays ranked chess and persists Elo", async ({ page }) => {
  test.setTimeout(60000);
  // Software WebGL in CI can block input and consume the entire test timeout.
  // Exercise the real accessible fallback on both viewport sizes.
  await page.addInitScript(() => {
    if (window === window.top) return;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/?app=pixelchess");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const game = page.frameLocator('iframe[title="PixelChess World Circuit"]');
  await expect(game.locator("#loading")).toBeHidden({timeout:25000});
  await expect(game.locator("#rating")).toHaveText("800");
  await expect(game.locator("#opponent option")).toHaveCount(8);
  await game.locator("#opponent").selectOption("spark");
  const board = game.locator("#viewport");
  for (const key of ["Enter", "ArrowUp", "ArrowUp", "Enter"]) await board.press(key);
  await expect(game.locator("#count")).toHaveText("2 moves",{timeout:25000});
  await expect(game.locator("#undo")).toBeDisabled();
  await expect(game.locator("#resign")).toBeEnabled({timeout:15000});
  await game.locator("#resign").click();
  await game.locator("#resign-confirm").click();
  await expect(game.locator("#rating")).toHaveText("764");
  await page.reload();
  await expect(game.locator("#loading")).toBeHidden({timeout:25000});
  await expect(game.locator("#rating")).toHaveText("764");
  await expect(game.locator("#losses")).toHaveText("1");
});
