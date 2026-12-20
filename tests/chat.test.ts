import { describe, it, expect } from "vitest";
import { apps } from "../src/core/registry";
import { useOS } from "../src/core/store";
describe("PixelChat integration",()=>{
  it("is a native app available by default",()=>{
    expect(apps.find(a=>a.id==="chat")?.launchUrl).toBe("?app=chat");
    expect(useOS.getState().installed).toContain("chat");
  });
  it("installs once on upgrade and respects later removal",()=>{
    const current=useOS.getState();
    const installed=current.installed.filter(a=>a!=="chat");
    const merge=useOS.persist.getOptions().merge!;
    expect((merge({...current,installed,experienceVersion:4},current) as typeof current).installed).toContain("chat");
    expect((merge({...current,installed,experienceVersion:5},current) as typeof current).installed).not.toContain("chat");
  });
});
