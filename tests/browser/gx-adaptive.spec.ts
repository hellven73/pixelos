import {test,expect} from "@playwright/test";
test.use({serviceWorkers:"block"});
test("Adaptive reader and approved embeds stay inside PixelOS",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","Desktop layout regression");
 await page.route("https://en.wikipedia.org/w/api.php?*",r=>r.fulfill({headers:{"access-control-allow-origin":"*"},contentType:"application/json",body:JSON.stringify({query:{pages:[{title:"Sydney",extract:"Introduction\n== History ==\nArticle text."}]}})}));
 await page.route("https://scratch.mit.edu/projects/123/embed",r=>r.fulfill({contentType:"text/html",body:"<p>Official player fixture</p>"}));
 await page.goto("/?app=browser");await page.locator(".boot-screen").waitFor({state:"hidden"});
 const gx=page.locator(".gx-app:visible"),address=gx.getByLabel("Address bar",{exact:true});
 await address.fill("https://en.wikipedia.org/wiki/Sydney");await address.press("Enter");
 await expect(gx.getByText("Article text.",{exact:true})).toBeVisible();
 await gx.getByRole("button",{name:"Increase reading text size"}).click();await expect(gx.locator(".gx-reader-text")).toHaveCSS("font-size","18px");
 await gx.getByRole("button",{name:"Pixel Control",exact:true}).click();await gx.getByRole("button",{name:"Organise open tabs"}).click();await expect(gx.getByRole("button",{name:"Study",exact:true})).toHaveAttribute("aria-pressed","true");await gx.getByRole("button",{name:"Close panel",exact:true}).click();
 await address.fill("https://scratch.mit.edu/projects/123");await address.press("Enter");await expect(gx.locator("iframe")).toHaveAttribute("src","https://scratch.mit.edu/projects/123/embed");
 await address.fill("https://example.com");await address.press("Enter");await expect(gx.getByText("Unavailable inside Pixel GX")).toBeVisible();expect(context.pages()).toHaveLength(1);
});
