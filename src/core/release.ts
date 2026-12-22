export const PIXELOS_RELEASE = "4.1.1";

export const PIXELOS_PATCH_NOTES = [
  "Pixel Game Hub now opens curated game ports directly inside Pixel GX.",
  "Added an allowlist for supported game embeds.",
  "Enabled fullscreen, pointer lock and popup controls for browser games.",
];

export const PIXELOS_PATCH_NOTE_BODY = PIXELOS_PATCH_NOTES.map(
  (note) => "• " + note,
).join("\n");
