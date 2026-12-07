export function installPlatform(
  userAgent: string,
  platform = "",
  touchPoints = 0,
): "android" | "ios" | "desktop" {
  if (/Android/i.test(userAgent)) return "android";
  if (
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (platform === "MacIntel" && touchPoints > 1)
  )
    return "ios";
  return "desktop";
}
export function installUrl(href: string) {
  const u = new URL(href);
  u.search = "";
  u.hash = "";
  return u.href;
}
export function chromeInstallLink(href: string) {
  const u = new URL(installUrl(href));
  if (u.protocol !== "https:") return null;
  return `intent://${u.host}${u.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
}
