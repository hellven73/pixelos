import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const snapshot = JSON.parse(readFileSync(new URL("../../public/tube-feed.json", import.meta.url), "utf8")) as { videos: { title: string; fullLength?: boolean; isShort?: boolean }[] };

test("PixelTube has a real feed, searchable categories, native playback and a local watchlist", async ({ page }) => {
  await page.route("https://pixeltube-api.wgrblx.workers.dev/search**", route => route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Test fallback"})}));
  await page.route("https://www.youtube.com/embed/**", route => route.fulfill({ contentType: "text/html", body: "<p>Mock embedded player</p>" }));
  await page.route("https://i.ytimg.com/**", route => route.fulfill({ status: 404 }));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  const input = page.getByLabel("Search videos or paste a YouTube link");
  await expect(page.getByRole("heading", {name:"Featured: PixelRaid"})).toBeVisible();
  await expect(page.locator(".tube-card").first()).toBeVisible();
  const regularTitles = new Set(snapshot.videos.filter(v => "fullLength" in v && v.fullLength === true).map(v => v.title));
  const rendered = await page.locator(".tube-card h3").allTextContents();
  expect(rendered.length).toBeGreaterThan(0);
  expect(rendered.every(title => regularTitles.has(title))).toBe(true);
  await expect(page.locator(".tube-feed-heading")).toContainText("regular videos");
  await input.fill("NASA");
  await page.locator(".tube-search").getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("heading", {name:"Results for “NASA”"})).toBeVisible();
  await expect(page.locator(".tube-card").first()).toContainText("NASA");
  await page.locator(".tube-card-open").first().click();
  await expect(page.getByTitle("YouTube video player")).toBeVisible();
  await input.fill("https://example.com/not-a-video");
  await page.locator(".tube-search").getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("status").filter({hasText:"Paste a valid public YouTube video link"})).toBeVisible();
  await input.fill("https://youtu.be/M7lc1UVf-VE");
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  await expect(page.getByTitle("YouTube video player")).toHaveAttribute("src", "https://www.youtube.com/embed/M7lc1UVf-VE?playsinline=1");
  await page.getByLabel("Saved video title").fill("My video");
  await page.getByRole("button", { name: "Save video", exact:true }).click();
  await page.getByRole("button", {name:"Open watchlist"}).click();
  await expect(page.getByRole("button", { name: "My video YouTube video" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", {name:"Open watchlist"}).click();
  await page.getByRole("button", { name: "My video YouTube video" }).click();
  await expect(page.getByTitle("YouTube video player")).toBeVisible();
  await page.getByRole("button", {name:"Open watchlist"}).click();
  await page.getByRole("button", { name: "Remove My video" }).click();
  await expect(page.getByRole("button", { name: "My video YouTube video" })).toHaveCount(0);
});

test("Discover loads more real videos on scroll and Shorts play separately", async ({page}) => {
  await page.route("https://www.youtube.com/embed/**", route => route.fulfill({ contentType: "text/html", body: "<p>Mock embedded player</p>" }));
  await page.route("https://i.ytimg.com/**", route => route.fulfill({ status: 404 }));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({ state: "hidden" });
  await expect(page.locator(".tube-card").first()).toBeVisible();
  const initial = await page.locator(".tube-card").count();
  await page.locator(".tube-more").scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator(".tube-card").count()).toBeGreaterThan(initial);
  await page.getByRole("button", {name:"Shorts", exact:true}).click();
  await expect(page.getByRole("heading", {name:"Shorts", exact:true})).toBeVisible();
  const shortTitles = new Set(snapshot.videos.filter(v => v.isShort).map(v => v.title));
  const rendered = await page.locator(".tube-card h3").allTextContents();
  expect(rendered.length).toBeGreaterThan(0);
  expect(rendered.every(title => shortTitles.has(title))).toBe(true);
  await page.locator(".tube-card-open").first().click();
  await expect(page.locator(".tube-player-short iframe")).toBeVisible();
  await page.getByRole("button", {name:"Back to Shorts"}).click();
  await expect(page.getByRole("heading", {name:"Shorts", exact:true})).toBeVisible();
});

test("YouTube public API search loads additional verified pages", async ({page}) => {
  const v = [
    {id:"M7lc1UVf-VE", title:"Space science first result",channel:"NASA",channelId:"NASA-channel",category:"Science",published:"2026-01-01",durationSeconds:515},
    {id:"dQw4w9WgXcQ", title:"Space science second result",channel:"NASA",channelId:"NASA-channel",category:"Science",published:"2026-01-02",durationSeconds:240}
  ];
  await page.route("https://pixeltube-api.wgrblx.workers.dev/search**", route=>{
    const next=new URL(route.request().url()).searchParams.has("page");
    return route.fulfill({contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify({videos:[v[next?1:0]],nextPageToken:next?null:"page2"})});
  });
  await page.route("https://i.ytimg.com/**",route=>route.fulfill({status:404}));
  await page.route("https://www.youtube.com/embed/**",route=>route.fulfill({contentType:"text/html",body:"<p>Mock player</p>"}));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.getByLabel("Search videos or paste a YouTube link").fill("space science");
  await page.locator(".tube-search").getByRole("button",{name:"Search",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Space science first result"})).toBeVisible();
  await expect(page.locator(".tube-duration")).toHaveText("8:35");
  await page.getByRole("button",{name:"Load more from YouTube"}).click();
  await expect(page.getByRole("heading",{name:"Space science second result"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Space science first result"})).toBeVisible();
  await page.getByRole("button",{name:"Watch Space science second result"}).click();
  await expect(page.getByTitle("YouTube video player")).toBeVisible();
});

test("Queue reordering persists and recent videos can be cleared", async ({page}) => {
  await page.route("https://www.youtube.com/embed/**", route => route.fulfill({contentType:"text/html",body:"<p>Mock player</p>"}));
  await page.route("https://i.ytimg.com/**", route => route.fulfill({status:404}));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  const cards=page.locator(".tube-card");
  await expect(cards.first()).toBeVisible();
  const first=(await cards.nth(0).locator("h3").textContent())!;
  const second=(await cards.nth(1).locator("h3").textContent())!;
  await cards.nth(0).getByRole("button",{name:"Add to queue "+first,exact:true}).click();
  await cards.nth(1).getByRole("button",{name:"Add to queue "+second,exact:true}).click();
  await page.locator(".tube-nav").getByRole("button",{name:/^Queue/}).click();
  const rows=page.locator(".tube-queue-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText(first);
  await page.getByRole("button",{name:"Move up "+second,exact:true}).click();
  await expect(rows.first()).toContainText(second);
  await page.reload();
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.locator(".tube-nav").getByRole("button",{name:/^Queue/}).click();
  await expect(rows.first()).toContainText(second);
  await page.getByRole("button",{name:"Play next",exact:true}).click();
  await expect(page.getByTitle("YouTube video player")).toBeVisible();
  await expect(page.locator(".tube-watch-title")).toHaveText(second);
  await page.getByRole("button",{name:"Open watchlist"}).click();
  await expect(page.getByRole("heading",{name:"Recently opened"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Reopen "+second,exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Clear history",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Recently opened"})).toHaveCount(0);
});

test("Time budget filters loaded regular videos by actual duration", async ({page}) => {
  await page.route("https://pixeltube-api.wgrblx.workers.dev/search**", route => route.fulfill({contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify({videos:[
    {id:"M7lc1UVf-VE",title:"Fits your time",channel:"Test channel",channelId:"test-channel",category:"Science",published:"2026-01-01",durationSeconds:300,fullLength:true},
    {id:"dQw4w9WgXcQ",title:"Exceeds your time",channel:"Test channel",channelId:"test-channel",category:"Science",published:"2026-01-02",durationSeconds:900,fullLength:true}
  ],nextPageToken:null})}));
  await page.route("https://i.ytimg.com/**", route => route.fulfill({status:404}));
  await page.goto("/?app=tube");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"10 min or less",exact:true}).click();
  await expect(page.locator(".tube-card").first()).toBeVisible();
  await expect(page.getByRole("heading",{name:"Fits your time"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Exceeds your time"})).toHaveCount(0);
  const times=await page.locator(".tube-card .tube-duration").allTextContents();
  expect(times.length).toBeGreaterThan(0);
  expect(times.every(t=>t.split(":").reduce((n,x)=>n*60+Number(x),0)<=600)).toBe(true);
  await page.getByRole("button",{name:"Any length",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Featured: PixelRaid"})).toBeVisible();
});
