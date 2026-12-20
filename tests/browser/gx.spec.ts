import {test,expect} from "@playwright/test";
test("Pixel GX keeps unavailable pages and search inside PixelOS", async ({page,context})=>{
  await page.goto("/?app=browser");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const app=page.locator(".gx-app:visible");
  const input=app.getByLabel("Address bar",{exact:true});
  const before=context.pages().length;
  await input.fill("https://instagram.com");
  await input.press("Enter");
  await expect(app.getByText("Unavailable inside Pixel GX")).toBeVisible();
  expect(context.pages().length).toBe(before);
  await app.getByRole("button",{name:"Back",exact:true}).click();
  await expect(app.getByText("Quick launch")).toBeVisible();
  await app.getByRole("button",{name:"New tab",exact:true}).click();
  await app.getByRole("button",{name:"Split screen",exact:true}).click();
  await expect(app.locator(".gx-pane:visible")).toHaveCount(2);
  await app.getByRole("button",{name:"Pixel Control",exact:true}).click();
  await expect(app.getByText("Unload background tabs")).toBeVisible();
  await app.getByRole("button",{name:"Accent #2ee6d6",exact:true}).click();
  await expect(app).toHaveAttribute("style",/2ee6d6/);
  await app.getByRole("button",{name:"Close panel",exact:true}).click();
  await app.getByRole("button",{name:"Study",exact:true}).click();
  await expect(app.getByText("Quick launch")).toBeVisible();
});

test("Pixel GX search uses real provider response contract and launches registered apps",async({page,context})=>{
  await page.route("**/pixelsearch-config.json",r=>r.fulfill({contentType:"application/json",body:JSON.stringify({endpoint:"https://search.example.test/search"})}));
  await page.route("https://search.example.test/search?*",r=>r.fulfill({contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify({results:[{title:"Example result",url:"https://example.com/",description:"A test web result."}]})}));
  await page.goto("/?app=browser");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const gx=page.locator(".gx-app:visible");
  await gx.getByLabel("Address bar",{exact:true}).fill("PixelTube");
  await gx.getByLabel("Address bar",{exact:true}).press("Enter");
  await expect(gx.getByText("Example result")).toBeVisible();
  const count=context.pages().length;
  await gx.locator(".gx-app-result").filter({hasText:"PixelTube"}).click();
  await expect(page.getByRole("region",{name:"PixelTube window"})).toBeVisible();
  expect(context.pages().length).toBe(count);
});
