import { describe, expect, it } from "vitest";
import { youtubeEmbedUrl, youtubeVideoId } from "../src/core/tube";
import { apps } from "../src/core/registry";
import { useOS } from "../src/core/store";

const id = "M7lc1UVf-VE";
describe("PixelTube", () => {
  it("accepts official video URL forms and raw IDs", () => {
    for (const url of [id, "https://youtu.be/"+id, "https://www.youtube.com/watch?v="+id+"&t=12", "https://m.youtube.com/shorts/"+id, "https://www.youtube.com/live/"+id]) expect(youtubeVideoId(url)).toBe(id);
    expect(youtubeEmbedUrl(id)).toBe("https://www.youtube.com/embed/"+id+"?playsinline=1");
  });
  it("rejects invalid links, hosts, and embedded credentials", () => {
    for (const url of ["https://youtube.com.evil.test/watch?v="+id, "http://youtube.com/watch?v="+id, "https://evil@www.youtube.com/watch?v="+id, "javascript:alert(1)", "https://www.youtube.com/watch?v=invalid", "https://www.youtube.com/playlist?list="+id]) expect(youtubeVideoId(url)).toBeNull();
  });
  it("is registered and installed by default and once on upgrade", () => {
    expect(apps.find(a=>a.id==="tube")?.launchUrl).toBe("?app=tube");
    const current = useOS.getInitialState();
    expect(current.installed).toContain("tube");
    const installed = current.installed.filter(a => a !== "tube");
    const merge = useOS.persist.getOptions().merge!;
    expect((merge({...current, installed, experienceVersion:3},current) as typeof current).installed).toContain("tube");
    expect((merge({...current, installed, experienceVersion:4},current) as typeof current).installed).not.toContain("tube");
  });
});
