import { test, expect } from "@playwright/test";
test("PixelAI typed commands work and voice does not start without opt-in", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: undefined });
    Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, value: undefined });
  });
  await page.goto("/?app=clock");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.keyboard.press("Control+Shift+p");
  const dialog = page.getByRole("dialog", {name:"PixelAI assistant"});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("status")).toHaveText("Microphone off");
  await expect(dialog.getByText(/Voice input is not supported/)).toBeVisible();
  const field = dialog.getByRole("textbox",{name:"Ask PixelAI"});
  await field.fill("Calculate 12 * 8");
  await dialog.getByRole("button",{name:"Send command"}).click();
  await expect(dialog.getByText("The answer is 96.")).toBeVisible();
  await field.fill("How do I import a calendar?");
  await field.press("Enter");
  await expect(dialog.getByText(/Open PixelCalendar and use Import/)).toBeVisible();
  await field.fill("Set a timer for five minutes");
  await dialog.getByRole("button",{name:"Send command"}).click();
  await expect(dialog.getByText("Timer started for 5 minutes.")).toBeVisible();
  await dialog.getByRole("button",{name:"Close PixelAI assistant"}).click();
  await expect(page.getByLabel("Live activity")).toBeVisible();
  await expect(page.getByRole("timer")).not.toHaveText("25:00");
});
test("Hey Pixel starts only by opt-in, ignores unrelated speech and stops on blur", async ({ page }) => {
  await page.addInitScript(() => {
    const testWindow = window as unknown as { SpeechRecognition: unknown; emitSpeech?: (text:string) => void; starts?:number; stops?:number };
    testWindow.starts = 0; testWindow.stops = 0;
    class FakeRecognition {
      onstart: null | (()=>void) = null;
      onresult: null | ((e:unknown)=>void) = null;
      start() {
        testWindow.starts = (testWindow.starts ?? 0) + 1;
        testWindow.emitSpeech = (text) => this.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:text}}]});
        this.onstart?.();
      }
      abort() { testWindow.stops = (testWindow.stops ?? 0) + 1; testWindow.emitSpeech = undefined; }
    }
    testWindow.SpeechRecognition = FakeRecognition;
    Object.defineProperty(document, "hasFocus", {value:()=>true,configurable:true});
  });
  await page.goto("/?app=clock");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.keyboard.press("Control+Shift+p");
  const dialog = page.getByRole("dialog",{name:"PixelAI assistant"});
  await expect(dialog.getByRole("status")).toHaveText("Microphone off");
  expect(await page.evaluate(() => (window as any).starts)).toBe(0);
  await dialog.getByLabel(/Speak voice-command replies/).uncheck();
  await page.clock.install();
  await dialog.getByRole("button",{name:"Enable Hey Pixel"}).click();
  await expect(dialog.getByRole("status")).toHaveText("Listening for Hey Pixel");
  await page.clock.fastForward(11 * 60 * 1000);
  await expect(dialog.getByRole("status")).toHaveText("Listening for Hey Pixel");
  await dialog.getByRole("button",{name:"Keep listening and minimise"}).click();
  await expect(dialog).not.toBeVisible();
  await page.evaluate(() => (window as any).emitSpeech("open notes"));
  await expect(dialog).not.toBeVisible();
  await page.evaluate(() => (window as any).emitSpeech("Hey Pixel, calculate 3 * 7"));
  await expect(dialog.getByText("The answer is 21.")).toBeVisible();
  await expect(dialog.getByRole("status")).toHaveText("Listening for Hey Pixel");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(dialog.getByRole("status")).toHaveText("Hey Pixel paused");
  expect(await page.evaluate(() => (window as any).emitSpeech)).toBeUndefined();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(dialog.getByRole("status")).toHaveText("Listening for Hey Pixel");
  await dialog.getByRole("button",{name:"Close PixelAI assistant"}).click();
  await expect(dialog).not.toBeVisible();
  await page.evaluate(() => (window as any).emitSpeech("Hey Pixel, how do I import a calendar?"));
  await expect(dialog.getByText(/Open PixelCalendar and use Import/)).toBeVisible();
  await expect(dialog.getByRole("status")).toHaveText("Listening for Hey Pixel");
  await dialog.getByRole("button",{name:"Disable Hey Pixel"}).click();
  await expect(dialog.getByRole("status")).toHaveText("Microphone off");
  await page.reload();
  await expect(dialog).not.toBeVisible();
});

