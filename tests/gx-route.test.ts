import { describe, expect, it } from "vitest";
import { gxRoute, gxAppTarget, gxAppURL, gxMode, gxCanOpenURL, suggestedGroup } from "../src/core/gxRoute";
describe("Pixel GX routing", () => {
  it("opens actual PixelOS apps without accepting lookalike domains",()=>{
    expect(gxAppTarget("https://pixelarcade.com.au/")?.app).toBe("arcade");
    expect(gxAppTarget("https://maps.google.com")?.app).toBe("maps");
    expect(gxAppTarget("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({app:"tube",payload:"gx-video:dQw4w9WgXcQ"});
    expect(gxAppTarget(gxAppURL("notes"))?.app).toBe("notes");
    expect(gxAppTarget("https://hellven73.github.io.evil.example/pixelmaps/")).toBeNull();
  });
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

describe("Adaptive route selection",()=>{
 it("uses only explicit provider embed paths",()=>{
  expect(gxRoute("https://scratch.mit.edu/projects/123/").url).toBe("https://scratch.mit.edu/projects/123/embed");
  expect(gxMode("https://scratch.mit.edu/projects/123")).toBe("embed");
  expect(gxMode("https://scratch.mit.edu/projects/123/editor")).toBe("unavailable");
  expect(gxMode("https://scratch.mit.edu.evil.example/projects/123")).toBe("unavailable");
  const osm=gxRoute("https://www.openstreetmap.org/export/embed.html?bbox=150,-34,151,-33&layer=mapnik&extra=1");
  expect(osm.kind).toBe("embed");expect(new URL(osm.url).searchParams.has("extra")).toBe(false);
  expect(gxMode("https://www.openstreetmap.org/export/embed.html?bbox=0,0,999,2")).toBe("unavailable");
  expect(gxMode("https://www.openstreetmap.org/")).toBe("unavailable");
 });
 it("distinguishes native apps, reader, search and desktop",()=>{
  expect(gxMode("https://youtube.com")).toBe("app");expect(gxMode("https://en.wikipedia.org/wiki/Sydney")).toBe("reader");expect(gxMode("Sydney")).toBe("search");expect(gxMode("https://example.com")).toBe("unavailable");expect(gxMode("https://example.com",true)).toBe("native");
  expect(suggestedGroup(gxRoute("https://en.wikipedia.org/wiki/Sydney"),"Gaming")).toBe("Study");expect(suggestedGroup(gxRoute("https://example.com"),"Gaming")).toBe("Everyday");
 });
});

describe("Browsable result visibility",()=>{
 it("includes only supported web routes and valid public desktop web links",()=>{
  for(const url of ["https://en.wikipedia.org/wiki/Sydney","https://scratch.mit.edu/projects/123","https://youtube.com/","https://hellven73.github.io/pixelmaps/"])
   expect(gxCanOpenURL(url)).toBe(true);
  for(const url of ["https://example.com","https://scratch.mit.edu/projects/123/editor","https://en.wikipedia.org/wiki/Category:Cities","https://youtube.com.evil.example","https://www.openstreetmap.org/"])
   expect(gxCanOpenURL(url)).toBe(false);
  expect(gxCanOpenURL("https://example.com",true)).toBe(true);
  for(const url of ["http://example.com","https://user:pass@example.com","https://example.com:444","https://127.0.0.1","https://host.local","javascript:alert(1)","search term"])
   expect(gxCanOpenURL(url,true)).toBe(false);
 });
});
