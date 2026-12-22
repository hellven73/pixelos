export const PIXELOS_RELEASE = "4.2.0";

export const PIXELOS_PATCH_NOTES = [
  "Pixel Game Hub now opens curated game ports directly inside Pixel GX.",
  "Added recognisable app marks plus Liquid Glass, Mono and Neon icon packs.",
  "Added Pixel Lens for image scanning, text extraction, codes and translation.",
  "Added Pixel Memory workspace snapshots and restore points.",
  "Added Pixel Wrapped with private, opt-in local usage tracking.",
  "Added Pixel Themes controls for fonts and sound packs.",
  "PixelAI 2.0 includes voice, system awareness and app control.",
  "PixelBrowser can be restricted to the authorised PixelID owner.",
];

export const PIXELOS_PATCH_NOTE_BODY = PIXELOS_PATCH_NOTES.map(
  (note) => "• " + note,
).join("\n");
