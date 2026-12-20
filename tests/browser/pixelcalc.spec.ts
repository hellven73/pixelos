import {test,expect} from "@playwright/test";
test.use({serviceWorkers:"block"});
test("PixelCalc opens inside PixelOS and the original calculator remains available",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","Desktop launcher regression");
 await page.route("https://hellven73.github.io/pixelcalc/",r=>r.fulfill({contentType:"text/html",body:"<h1>PixelCalc</h1><button>Pixel AI</button>"}));
 await page.goto("/?app=pixelcalc");await page.locator(".boot-screen").waitFor({state:"hidden"});
 const frame=page.frameLocator('iframe[title="PixelCalc maths workspace"]');
 await expect(frame.getByRole("heading",{name:"PixelCalc"})).toBeVisible();
 await expect(frame.getByRole("button",{name:"Pixel AI"})).toBeVisible();
 expect(context.pages()).toHaveLength(1);
 await page.goto("/?app=calculator");await expect(page.getByLabel("Calculation",{exact:true})).toBeVisible();
});
