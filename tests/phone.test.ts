import { swipeDirection } from "../src/phone/gestures";
import { describe, it, expect } from "vitest";
import { pageOf } from "../src/phone/layout";
import {
  browserTarget,
  ecosystemUrls,
  githubLaunchUrl,
} from "../src/core/links";
describe("Phone home pagination", () => {
  it("keeps every installed app reachable", () => {
    const apps = Array.from({ length: 16 }, (_, i) => i);
    const first = pageOf(apps, 0),
      second = pageOf(apps, 1);
    expect(first.count).toBe(2);
    expect([...first.items, ...second.items]).toEqual(apps);
  });
  it("clamps screens after an app is removed", () => {
    expect(pageOf([1, 2], 3).page).toBe(0);
    expect(pageOf([], 0).count).toBe(1);
  });
});
describe("GitHub launch destinations and browser fallback", () => {
  it("keeps ecosystem applications on their GitHub Pages destinations", () => {
    expect(
      [ecosystemUrls.arcade, ecosystemUrls.ai, ecosystemUrls.mail].every(
        (u) => new URL(u!).hostname === "hellven73.github.io",
      ),
    ).toBe(true);
  });
  it("launches PixelStudy through its dedicated GitHub Pages repository", () => {
    expect(ecosystemUrls.study).toBe("https://hellven73.github.io/pixelstudy/");
  });
  it("migrates existing domain shortcuts while preserving paths, query and fragment", () =>
    expect(
      githubLaunchUrl("https://pixelarcade.com.au/arcade/?play=test#home"),
    ).toBe("https://hellven73.github.io/pixel-arcade/arcade/?play=test#home"));
  it("maps a typed old address to GitHub", () =>
    expect(browserTarget("pixelarcade.com.au")?.url).toBe(
      "https://hellven73.github.io/pixel-arcade/",
    ));
  it("maps the hyphenated spelling supplied by the user", () =>
    expect(browserTarget("pixel-arcade.com.au")?.url).toBe(
      "https://hellven73.github.io/pixel-arcade/",
    ));
  it("marks text searches for external results instead of an iframe", () => {
    const target = browserTarget("pixel arcade games");
    expect(target?.search).toBe(true);
    expect(target?.url).toBe(
      "https://www.google.com/search?q=pixel%20arcade%20games",
    );
  });
  it("keeps direct embeddable addresses in browser tabs", () =>
    expect(browserTarget("https://example.com")).toEqual({
      url: "https://example.com/",
      search: false,
    }));
  it("never executes javascript URLs", () => {
    const target = browserTarget("javascript:alert(1)");
    expect(target?.search).toBe(true);
    expect(target?.url.startsWith("https://www.google.com/search?")).toBe(true);
  });
});

describe("Phone gesture recognition", () => {
  it.each([
    ["right", 100, 0],
    ["left", -100, 0],
    ["up", 0, -100],
    ["down", 0, 100],
  ] as const)("recognizes intentional %s swipes", (direction, x, y) =>
    expect(swipeDirection({ x: 0, y: 0 }, { x, y })).toBe(direction),
  );
  it("does not turn taps or short movement into navigation", () => {
    expect(swipeDirection({ x: 10, y: 10 }, { x: 15, y: 17 })).toBeNull();
    expect(swipeDirection({ x: 0, y: 0 }, { x: 45, y: 0 })).toBeNull();
  });
  it("ignores diagonal movement to avoid accidental activation", () =>
    expect(swipeDirection({ x: 0, y: 0 }, { x: 100, y: 100 })).toBeNull());
});

it("migrates a retired hosting bookmark to the GitHub workspace", () => {
  expect(githubLaunchUrl("https://legacy.chatgpt.site/old-path")).toBe("https://hellven73.github.io/pixel/");
});
