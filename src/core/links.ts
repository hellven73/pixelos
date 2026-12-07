import type { AppId } from "./types";
import { apps } from "./registry";
export const ecosystemUrls = Object.fromEntries(apps.filter(app => app.launchUrl?.startsWith("https://")).map(app => [app.id, app.launchUrl])) as Partial<Record<AppId, string>>;
export function githubLaunchUrl(value: string) {
  try {
    const u = new URL(value);
    if (u.hostname.endsWith(".chatgpt.site")) {
      const app = u.hostname.startsWith("pixelid-") ? "pixelid" : u.hostname.startsWith("pixelstudy-") ? "pixelstudy" : "pixel";
      return "https://hellven73.github.io/" + app + "/";
    }
    if (
      [
        "pixelarcade.com.au",
        "www.pixelarcade.com.au",
        "pixel-arcade.com.au",
        "www.pixel-arcade.com.au",
      ].includes(u.hostname)
    )
      return (
        "https://hellven73.github.io/pixel-arcade" + u.pathname + u.search + u.hash
      );
  } catch {}
  return value;
}

export function browserTarget(raw: string) {
  const input = raw.trim();
  if (!input) return null;
  let url: string;
  let search = false;
  try {
    const u = new URL(input.includes("://") ? input : "https://" + input);
    if (
      !["http:", "https:"].includes(u.protocol) ||
      (!input.includes(".") && !input.includes("://"))
    )
      throw Error();
    url = githubLaunchUrl(u.href);
  } catch {
    url = "https://www.google.com/search?q=" + encodeURIComponent(input);
    search = true;
  }
  const u = new URL(url);
  if (
    (u.hostname === "google.com" || u.hostname === "www.google.com") &&
    u.pathname === "/search"
  )
    search = true;
  return { url, search };
}

export function requiresExternalBrowser(href: string) {
  try {
    const u = new URL(href);
    return (
      u.hostname === "youtube.com" ||
      u.hostname.endsWith(".youtube.com") ||
      u.hostname === "youtu.be" ||
      ((u.hostname === "google.com" || u.hostname === "www.google.com") &&
        u.pathname === "/search")
    );
  } catch {
    return false;
  }
}
