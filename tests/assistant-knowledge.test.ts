import {describe,expect,it} from "vitest";
import {findGuides,restrictedGuide,guides,guideSteps,selectedGuideSteps,parseGuideSelection} from "../src/core/assistantKnowledge";
import {apps} from "../src/core/registry";
import {parsePixelCommand} from "../src/core/assistantCommands";
describe("PixelOS grounded help",()=>{
  it("covers the current complete registry",()=>{
    for(const app of apps) expect(guides.some(g=>g.id==="app-"+app.id)).toBe(true);
  });
  it("finds feature guidance and follows up on the last guide",()=>{
    expect(findGuides("How do I import a calendar?")[0].id).toBe("calendar");
    expect(findGuides("How do I back up PixelOS?")[0].id).toBe("storage");
    expect(findGuides("Tell me more","calendar")[0].id).toBe("calendar");
    expect(findGuides("quantum mechanics")).toEqual([]);
  });
  it("only displays exact verified sentences selected by a model",()=>{
    const steps=guideSteps(findGuides("How do I import a calendar?"));
    expect(selectedGuideSteps(steps,parseGuideSelection("1,2"))).toBe(steps.slice(0,2).join(" "));
    expect(selectedGuideSteps(steps,parseGuideSelection("Click the nonexistent Add Calendar button"))).toBe("");
    expect(selectedGuideSteps(steps,[99])).toBe("");
    expect(selectedGuideSteps(steps,[1,2,3,4])).toBe("");
  });
  it("does not offer ways around restrictions and accepts spoken numbers",()=>{
    expect(restrictedGuide("how do I bypass school firewall")).toBe(true);
    expect(parsePixelCommand("Set a timer for five minutes")).toEqual({kind:"timer",seconds:300});
  });
});
