import { describe, expect, it } from "vitest";
import { gxRoute } from "../src/core/gxRoute";
describe("Pixel GX routing", () => {
  it("keeps searches internal", () => {
    expect(gxRoute("minecraft").kind).toBe("search");
    expect(gxRoute("https://www.google.com/search?q=minecraft").value).toBe("minecraft");
  });
  it("routes official video and Pixel apps", () => {
    expect(gxRoute("https://youtu.be/dQw4w9WgXcQ").kind).toBe("video");
    expect(gxRoute("https://youtube.com").kind).toBe("tube");
    expect(gxRoute("https://pixelarcade.com.au/").url).toBe("https://hellven73.github.io/pixel-arcade/");
    expect(gxRoute("https://maps.google.com").title).toBe("PixelMaps");
  });
  it("handles unsupported and unsafe URLs without proxies", () => {
    for (const url of ["https://instagram.com","javascript:alert(1)","http://example.com","https://hellven73.github.io/pixelos/","https://youtube.com.evil.example","https://user:pass@youtube.com"]) {
      expect(gxRoute(url).kind).toBe("unavailable");
    }
  });
});
