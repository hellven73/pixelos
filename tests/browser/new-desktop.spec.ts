import {test,expect} from "@playwright/test";
test("PixelOS desktop opens by default and links to the original apps",async({page})=>{
  await page.goto("/");
  const desk=page.frameLocator('iframe[title="PixelOS Desktop"]');
  await desk.getByRole("navigation").getByRole("button",{name:"Finder",exact:true}).click();
  await expect(desk.getByRole("region",{name:"Finder"})).toBeVisible();
  await desk.getByRole("navigation").getByRole("button",{name:"Pixel Apps",exact:true}).click();
  await expect(desk.getByRole("button",{name:"PixelAI",exact:true})).toBeVisible();
  await desk.getByRole("button",{name:"Open PixelOS Classic"}).click();
  await expect(page).toHaveURL(/view=classic/);
});