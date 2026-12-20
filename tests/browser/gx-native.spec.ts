import {test,expect} from "@playwright/test";
test.use({serviceWorkers:"block"});
test("desktop bridge mounts a native page in the GX tab and synchronises navigation",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","Desktop-only bridge");
  await page.addInitScript(()=>{
    let listener:((state:unknown)=>void)|undefined;
    const calls:{action:string;bounds?:unknown}[]=[];
    Object.assign(window,{__gxCalls:calls,pixelGXDesktop:{
      sync:async(id:string,url:string,bounds:unknown)=>{calls.push({action:"sync",bounds});if(bounds&&listener)listener({id,url:"https://example.com/next",title:"Native example",loading:false,back:true,forward:false,message:""});return true;},
      command:async(_id:string,action:string)=>{calls.push({action});return true;},
      destroy:async()=>{calls.push({action:"destroy"});return true;},
      subscribe:(callback:(state:unknown)=>void)=>{listener=callback;return()=>{listener=undefined;}}
    }});
  });
  await page.goto("/?app=browser");
  await page.locator(".boot-screen").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"Maximise Pixel GX",exact:true}).click();
  const gx=page.locator(".gx-app:visible");
  const address=gx.getByLabel("Address bar",{exact:true});
  await address.fill("https://example.com");await address.press("Enter");
  await expect(gx.getByLabel("Native website content")).toBeVisible();
  await expect(address).toHaveValue("https://example.com/next").catch(async error=>{console.log("NATIVE DIAGNOSTIC",await page.evaluate(()=>{const el=document.querySelector(".gx-native-surface")!,r=el.getBoundingClientRect();return {rect:r.toJSON(),front:el.closest("[data-gx-front]")?.getAttribute("data-gx-front"),allowed:el.closest("[data-gx-native]")?.getAttribute("data-gx-native"),viewport:[innerWidth,innerHeight],visibility:document.visibilityState,dock:document.querySelector(".dock-region")?.getBoundingClientRect().toJSON(),points:[.04,.5,.96].flatMap(x=>[.04,.5,.96].map(y=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)?.outerHTML.slice(0,140))),calls:(window as unknown as {__gxCalls:unknown[]}).__gxCalls.slice(-6)};}));throw error;});
  await expect(gx.locator(".gx-tab.active")).toContainText("Native example");
  await gx.getByRole("button",{name:"Back",exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>((window as unknown as {__gxCalls:{action:string}[]}).__gxCalls).some(c=>c.action==="back"))).toBe(true);
  await gx.getByRole("button",{name:"Dashboard",exact:true}).click();
  await expect(gx.getByText("Quick launch")).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>((window as unknown as {__gxCalls:{action:string}[]}).__gxCalls).some(c=>c.action==="destroy"))).toBe(true);
  expect(context.pages()).toHaveLength(1);
});
