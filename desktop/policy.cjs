const HOST = "https://hellven73.github.io";
const SHELL_URL = HOST + "/pixelos/";
function isShell(value) {
  try { const u = new URL(value); return u.origin === HOST && (u.pathname === "/pixelos/" || u.pathname === "/pixelos/index.html") && !u.username && !u.password; } catch { return false; }
}
function publicHttps(value) {
  if (typeof value !== "string" || value.length > 4096) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    // Reject IP literals and common special-use host suffixes in the address bar.
    if (!u.hostname.includes(".") || /^(?:\d+\.\d+\.\d+\.\d+|\[)/.test(u.hostname) || /\.(?:local|localhost|internal|test|invalid|onion)$/.test(u.hostname)) return null;
    return u.href;
  } catch { return null; }
}
module.exports = { SHELL_URL, isShell, publicHttps };
