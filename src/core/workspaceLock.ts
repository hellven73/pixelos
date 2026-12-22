// A local screen-lock verifier, separate from workspace backups and PixelID.
// It gates the interface; it does NOT encrypt or protect browser storage.
export const lockStorageKey = "pixelos-local-lock-v1";
const attemptKey = "pixelos-local-lock-attempts-v1";
export type LockMethod = "password" | "pin" | "pattern";
export type LockRecord = {
  version: 1;
  method: LockMethod;
  salt: string;
  hash: string;
};
export type LocalLock = LockRecord | { version: 0; method: "invalid" };
export const lockLabel = (method: LockMethod) =>
  ({ password: "Password", pin: "PIN", pattern: "Pattern" })[method];
const iterations = 600000;
const hex = (b: Uint8Array) =>
  Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
const unhex = (s: string) =>
  Uint8Array.from(s.match(/../g)!, (n) => parseInt(n, 16));
export function readWorkspaceLock(): LocalLock | null {
  const raw = localStorage.getItem(lockStorageKey);
  if (raw === null) return null;
  try {
    const r = JSON.parse(raw);
    if (
      r.version === 1 &&
      ["password", "pin", "pattern"].includes(r.method) &&
      /^[0-9a-f]{32}$/.test(r.salt) &&
      /^[0-9a-f]{64}$/.test(r.hash)
    )
      return r as LockRecord;
  } catch {}
  return { version: 0, method: "invalid" };
}
export function validateCredential(method: LockMethod, value: string) {
  if (method === "password")
    return value.length >= 8 && value.length <= 128
      ? ""
      : "Use 8–128 characters.";
  if (method === "pin") return /^\d{6,8}$/.test(value) ? "" : "Use 6–8 digits.";
  const points = value.split("-");
  return points.length >= 4 &&
    points.length <= 9 &&
    new Set(points).size === points.length &&
    points.every((p) => /^[1-9]$/.test(p))
    ? ""
    : "Connect at least four different points.";
}
async function derive(method: LockMethod, value: string, salt: string) {
  if (!crypto.subtle)
    throw Error("Screen locking requires a secure browser context.");
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(method + "\0" + value),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations },
        material,
        256,
      ),
    ),
  );
}
export async function createWorkspaceLock(method: LockMethod, value: string) {
  const error = validateCredential(method, value);
  if (error) throw Error(error);
  const before = localStorage.getItem(lockStorageKey);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const r: LockRecord = {
    version: 1,
    method,
    salt,
    hash: await derive(method, value, salt),
  };
  if (before !== localStorage.getItem(lockStorageKey))
    throw Error("The screen lock changed. Try again.");
  localStorage.setItem(lockStorageKey, JSON.stringify(r));
  localStorage.removeItem(attemptKey);
  return r;
}
export function removeWorkspaceLock() {
  localStorage.removeItem(lockStorageKey);
  localStorage.removeItem(attemptKey);
}
function attempts(salt: string): { failures: number; until: number } {
  try {
    const r = JSON.parse(localStorage.getItem(attemptKey) || "null");
    if (
      r?.salt === salt &&
      Number.isFinite(r.failures) &&
      Number.isFinite(r.until)
    )
      return { failures: r.failures, until: r.until };
  } catch {}
  return { failures: 0, until: 0 };
}
export async function verifyWorkspaceLock(
  value: string,
): Promise<{ ok: boolean; message: string }> {
  const r = readWorkspaceLock();
  if (!r || r.version !== 1)
    return { ok: false, message: "The local lock could not be verified." };
  const a = attempts(r.salt);
  if (a.until > Date.now())
    return {
      ok: false,
      message:
        "Too many attempts. Try again in " +
        Math.ceil((a.until - Date.now()) / 1000) +
        " seconds.",
    };
  const derived = await derive(r.method, value, r.salt);
  const latest = readWorkspaceLock();
  if (latest?.version !== 1 || latest.salt !== r.salt || latest.hash !== r.hash)
    return { ok: false, message: "The screen lock changed. Try again." };
  let mismatch = 0;
  for (let i = 0; i < r.hash.length; i++)
    mismatch |= derived.charCodeAt(i) ^ r.hash.charCodeAt(i);
  if (mismatch === 0) {
    localStorage.removeItem(attemptKey);
    return { ok: true, message: "" };
  }
  const failures = (a.until > 0 ? 0 : a.failures) + 1;
  const until = failures >= 5 ? Date.now() + 30000 : 0;
  localStorage.setItem(
    attemptKey,
    JSON.stringify({ salt: r.salt, failures, until }),
  );
  return {
    ok: false,
    message: until
      ? "Too many attempts. Try again in 30 seconds."
      : "Incorrect " + lockLabel(r.method).toLowerCase() + ". Try again.",
  };
}
