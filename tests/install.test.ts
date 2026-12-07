import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  installPlatform,
  installUrl,
  chromeInstallLink,
} from "../src/install/platform";
import { requiresExternalBrowser } from "../src/core/links";
describe("App installation entry points", () => {
  it.each([
    ["Mozilla Android 17", "Linux", 0, "android"],
    ["Mozilla iPhone", "iPhone", 5, "ios"],
    ["Mozilla iPad", "iPad", 5, "ios"],
    ["Mozilla Macintosh", "MacIntel", 5, "ios"],
    ["Mozilla Macintosh", "MacIntel", 0, "desktop"],
    ["Mozilla Windows", "Win32", 0, "desktop"],
  ] as const)(
    "chooses correct instructions for %s",
    (ua, platform, touch, result) =>
      expect(installPlatform(ua, platform, touch)).toBe(result),
  );
  it("creates a clean installation URL while preserving project subpaths", () =>
    expect(
      installUrl("https://example.com/pixelos/?view=phone&install=1#home"),
    ).toBe("https://example.com/pixelos/"));
  it("only creates Chrome handoff links for HTTPS and includes a safe browser fallback", () => {
    expect(chromeInstallLink("http://localhost/")).toBeNull();
    const link = chromeInstallLink("https://example.com/pixelos/?install=1");
    expect(link).toContain(
      "intent://example.com/pixelos/#Intent;scheme=https;package=com.android.chrome;",
    );
    expect(link).toContain(encodeURIComponent("https://example.com/pixelos/"));
  });
  it("has a stable standalone manifest, real PNG icons and a start path in scope", () => {
    const manifest = JSON.parse(
      readFileSync("public/manifest.webmanifest", "utf8"),
    );
    expect(manifest.id).toBe("./");
    expect(manifest.display).toBe("standalone");
    const base = "https://example.com/pixelos/";
    expect(
      new URL(manifest.start_url, base).href.startsWith(
        new URL(manifest.scope, base).href,
      ),
    ).toBe(true);
    for (const size of [192, 512]) {
      const icon = manifest.icons.find(
        (i: { type: string; sizes: string; purpose: string }) =>
          i.type === "image/png" &&
          i.sizes === size + "x" + size &&
          i.purpose === "any",
      );
      expect(icon).toBeTruthy();
      const data = readFileSync("public/" + icon.src.replace("./", ""));
      expect(data.readUInt32BE(16)).toBe(size);
      expect(data.readUInt32BE(20)).toBe(size);
    }
  });
});
describe("Blocked YouTube website fallback", () => {
  it.each([
    "https://youtube.com/",
    "https://m.youtube.com/",
    "https://www.youtube.com/watch?v=example",
    "https://youtu.be/example",
  ])("opens %s outside the embedded frame", (url) =>
    expect(requiresExternalBrowser(url)).toBe(true),
  );
  it("does not misclassify lookalike domains", () =>
    expect(requiresExternalBrowser("https://youtube.com.example.org")).toBe(
      false,
    ));
});
