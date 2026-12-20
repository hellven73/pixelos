import { test, expect } from "@playwright/test";
test("PixelChat is available as an independent app and requires PixelID",async({page})=>{
  await page.goto("/?app=chat");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await expect(page.getByRole("heading",{name:"Good conversations start here."})).toBeVisible();
  await expect(page.getByRole("button",{name:"Open PixelID"})).toBeVisible();
  await expect(page.getByText("Invitation-only. No public directory.")).toBeVisible();
});
