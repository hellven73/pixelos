import { test, expect } from "@playwright/test";

test("PixelChess opens inside PixelOS, plays ranked chess and persists Elo", async ({ page }) => {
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
  await game.locator("#resign").click();
  await game.locator("#resign-confirm").click();
  await expect(game.locator("#rating")).toHaveText("764");
  await page.reload();
  await expect(game.locator("#loading")).toBeHidden({timeout:25000});
  await expect(game.locator("#rating")).toHaveText("764");
  await expect(game.locator("#losses")).toHaveText("1");
});
