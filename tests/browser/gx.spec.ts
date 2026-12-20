import {test,expect} from "@playwright/test";
test.use({serviceWorkers:"block"});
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
  await page.route("**/search?*",r=>r.fulfill({contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify({results:[{title:"Example result",url:"https://example.com/",description:"An unsupported result."},{title:"Supported article",url:"https://en.wikipedia.org/wiki/Sydney",description:"A readable result."}]})}));
  await page.goto("/?app=browser");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const gx=page.locator(".gx-app:visible");
  await gx.getByLabel("Address bar",{exact:true}).fill("PixelTube");
  await gx.getByLabel("Address bar",{exact:true}).press("Enter");
  await expect(gx.getByText("Supported article")).toBeVisible();
  await expect(gx.getByText("Example result")).toHaveCount(0);
  await expect(gx.locator(".gx-result-count")).toHaveText("1 results");
  const count=context.pages().length;
  await gx.locator(".gx-app-result").filter({hasText:"PixelTube"}).click();
  await expect(page.getByRole("region",{name:"PixelTube window"})).toBeVisible();
  expect(context.pages().length).toBe(count);
});

test("Pixel GX hides unsupported instant answers and reports an empty supported result list",async({page})=>{
  await page.route("**/pixelsearch-config.json",r=>r.fulfill({contentType:"application/json",body:JSON.stringify({endpoint:""})}));
  const json=(body:unknown)=>({contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(body)});
  await page.route("https://en.wikipedia.org/w/api.php?*",r=>r.fulfill(json({query:{search:[]}})));
  await page.route("https://hn.algolia.com/api/v1/search?*",r=>r.fulfill(json({hits:[{title:"Unsupported story",url:"https://example.com/"}]})));
  await page.route("https://api.duckduckgo.com/?*",r=>r.fulfill(json({Heading:"Unsupported answer",AbstractText:"Not openable",AbstractURL:"https://example.com/",RelatedTopics:[]})));
  await page.goto("/?app=browser");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const gx=page.locator(".gx-app:visible");
  await gx.getByLabel("Address bar",{exact:true}).fill("unmatched query");
  await gx.getByLabel("Address bar",{exact:true}).press("Enter");
  await expect(gx.getByText("No results that can open inside Pixel GX.")).toBeVisible();
  await expect(gx.locator(".gx-result-count")).toHaveText("0 results");
  await expect(gx.locator(".gx-web-result")).toHaveCount(0);
  await expect(gx.locator(".gx-instant")).toHaveCount(0);
});
