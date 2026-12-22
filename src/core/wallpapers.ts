import type { CSSProperties } from "react";
export type Wallpaper = {
  id: string;
  name: string;
  category: string;
  background: string;
  credit?: string;
  source?: string;
  resolution?: string;
  previewBackground?: string;
  remote?: boolean;
  video?: string;
  poster?: string;
};
const art = (id: string, name: string, category: string): Wallpaper => ({
  id,
  name,
  category,
  background: `#10131d url("./wallpapers/${id}.webp") center/cover no-repeat`,
});
const gradient = (
  id: string,
  name: string,
  category: string,
  background: string,
): Wallpaper => ({ id, name, category, background });
const unsplash = (
  id: string,
  name: string,
  category: string,
  photo: string,
): Wallpaper => {
  const base = `https://images.unsplash.com/${photo}`;
  const full = `${base}?auto=format&fit=crop&w=3840&q=90`;
  const preview = `${base}?auto=format&fit=crop&w=900&q=76`;
  return {
    id,
    name,
    category,
    background: `#10131d url("${full}") center/cover no-repeat`,
    previewBackground: `#10131d url("${preview}") center/cover no-repeat`,
    credit: "Unsplash",
    source: "https://unsplash.com/",
    resolution: "4K",
    remote: true,
  };
};
const nasa = (
  id: string,
  name: string,
  file: string,
  credit: string,
): Wallpaper => ({
  id,
  name,
  category: "Space",
  background: `#101222 url("https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014800/a014866/${file}") center/cover no-repeat`,
  credit,
  remote: true,
});
const videoWallpaper = (
  id: string,
  name: string,
  video: string,
  poster: string,
): Wallpaper => ({
  id,
  name,
  category: "Motion",
  background: `#07101d url("${poster}") center/cover no-repeat`,
  previewBackground: `#07101d url("${poster}") center/cover no-repeat`,
  credit: "NASA",
  source: "https://svs.gsfc.nasa.gov/",
  resolution: "4K video",
  remote: true,
  video,
  poster,
});

export const wallpapers: Wallpaper[] = [
  gradient(
    "monolith",
    "Monolith Chrome",
    "Dark",
    '#090909 url("./chrome-sculpture.webp") center/cover no-repeat',
  ),
  art("liquid-onyx", "Liquid Onyx", "Dark"),
  art("iridescent", "Iridescent Silk", "Abstract"),
  art("solar-metal", "Solar Metal", "Abstract"),
  art("frosted", "Frosted Alloy", "Technology"),
  art("jade", "Jade Flow", "Abstract"),
  art("ultraviolet", "Ultraviolet", "Abstract"),
  art("desert-dusk", "Desert Dusk", "Nature"),
  art("alpine-blue", "Alpine Blue", "Nature"),
  art("misty-forest", "Misty Forest", "Nature"),
  art("silent-orbit", "Silent Orbit", "Space"),
  art("ember-planet", "Ember Planet", "Space"),
  art("amethyst-orbit", "Amethyst Orbit", "Space"),
  gradient(
    "aurora",
    "Violet Horizon",
    "Abstract",
    '#171025 url("./wallpaper.svg") center/cover no-repeat',
  ),
  gradient(
    "midnight",
    "Midnight",
    "Dark",
    "radial-gradient(ellipse at 65% 70%, #29454c, transparent 60%),radial-gradient(ellipse at 15% 25%, #151b35,transparent 70%),#070c16",
  ),
  gradient(
    "dawn",
    "Soft Dawn",
    "Nature",
    "radial-gradient(ellipse at 80% 75%, #f1b8b5,transparent 65%),radial-gradient(ellipse at 15% 20%,#515b92,transparent 75%),#9b81ac",
  ),
  gradient(
    "grid",
    "Dot Matrix",
    "Technology",
    "radial-gradient(#bea8f231 1px,transparent 1px) 0 0/17px 17px,#13101c",
  ),
  gradient(
    "carbon",
    "Carbon",
    "Dark",
    "repeating-linear-gradient(132deg,#17191e 0 1px,#0c0d10 1px 6px)",
  ),
  gradient(
    "eclipse",
    "Eclipse",
    "Space",
    "radial-gradient(circle at 50% 49%,#08090d 0 19%,#bac7de 19.3%,#5d74b099 20%,transparent 30%),#03050a",
  ),
  gradient(
    "deep-ocean",
    "Deep Ocean",
    "Nature",
    "radial-gradient(ellipse at 35% 0%,#69c5dc90,transparent 50%),linear-gradient(145deg,#104b69,#071523 80%)",
  ),
  gradient(
    "neon-grid",
    "Neon Grid",
    "Technology",
    "repeating-linear-gradient(0deg,transparent 0 35px,#8f76ff35 36px 37px),repeating-linear-gradient(90deg,transparent 0 35px,#8f76ff35 36px 37px),radial-gradient(ellipse at 50% 10%,#422389,#08051a 65%)",
  ),
  gradient(
    "tangerine",
    "Tangerine",
    "Abstract",
    "radial-gradient(ellipse at 10% 90%,#f7a062,transparent 55%),radial-gradient(ellipse at 85% 10%,#fc7487,transparent 70%),#552d62",
  ),
  gradient(
    "blackout",
    "Blackout",
    "Dark",
    "linear-gradient(145deg,#151619,#020203 50%)",
  ),
  gradient(
    "deep-violet",
    "Deep Violet",
    "Dark",
    "radial-gradient(ellipse at 25% 80%,#593498,transparent 55%),radial-gradient(ellipse at 90% 10%,#35235e,transparent 55%),#080711",
  ),
  gradient(
    "polar",
    "Polar Light",
    "Nature",
    "radial-gradient(ellipse at 20% 20%,#42dea578,transparent 43%),radial-gradient(ellipse at 70% 45%,#639bff75,transparent 55%),linear-gradient(#0a1531,#070c19)",
  ),
  gradient(
    "prism",
    "Prism",
    "Abstract",
    "conic-gradient(from 125deg at 50% 60%,#191431,#34678d,#d182bd,#f7c7a5,#644ec0,#191431)",
  ),
  gradient(
    "cobalt",
    "Cobalt",
    "Abstract",
    "radial-gradient(ellipse at 74% 88%,#2886df,transparent 60%),linear-gradient(140deg,#151849,#22359a)",
  ),
  gradient(
    "cherry",
    "Cherry Noir",
    "Dark",
    "radial-gradient(ellipse at 65% 50%,#7e1e42,transparent 55%),#120710",
  ),
  gradient(
    "architecture",
    "Brutalist",
    "Architecture",
    "repeating-linear-gradient(116deg,#1c2026 0 12%,#353d49 12% 13%,#11141a 13% 26%),#0b1019",
  ),
  gradient(
    "blueprint",
    "Blueprint",
    "Technology",
    "repeating-linear-gradient(0deg,transparent 0 39px,#95c6ff30 40px 41px),repeating-linear-gradient(90deg,transparent 0 39px,#95c6ff30 40px 41px),#123b5b",
  ),
  gradient(
    "glacier",
    "Glacier",
    "Abstract",
    "conic-gradient(from 220deg at 65% 70%,#163446,#9dd9dd,#d7f0fa,#5b879d,#163446)",
  ),
  gradient(
    "velvet",
    "Velvet",
    "Abstract",
    "radial-gradient(ellipse at 30% 80%,#a72c71,transparent 65%),radial-gradient(ellipse at 82% 14%,#54338e,transparent 60%),#1d0e2b",
  ),
  gradient(
    "terracotta",
    "Terracotta",
    "Architecture",
    "linear-gradient(122deg,#674543 20%,#bc8064 20% 40%,#e2b394 40% 52%,#8d4f44 52% 74%,#482f37 74%)",
  ),
  gradient(
    "moonstone",
    "Moonstone",
    "Dark",
    "radial-gradient(ellipse at 55% 30%,#69727c,transparent 35%),linear-gradient(145deg,#191e26,#030407 70%)",
  ),
  unsplash("lunar-glass", "Lunar Glass", "Space", "photo-1444703686981-a3abbc4d4fe3"),
  unsplash("blue-nebula", "Blue Nebula", "Space", "photo-1534791547706-5a6f85b56f0a"),
  unsplash("arctic-silence", "Arctic Silence", "Nature", "photo-1470770841072-f978cf4d019e"),
  unsplash("neon-rain", "Neon Rain", "Technology", "photo-1519608487953-e999c86e7455"),
  unsplash("brutalist-light", "Brutalist Light", "Architecture", "photo-1518005020951-eccb494ad742"),
  unsplash("pink-dune", "Pink Dune", "Nature", "photo-1500530855697-b586d89ba3ee"),
  unsplash("deep-space", "Deep Space", "Space", "photo-1462331940025-496dfbfc7564"),
  unsplash("mountain-void", "Mountain Void", "Nature", "photo-1500534623283-312aade485b7"),
  unsplash("concrete-geometry", "Concrete Geometry", "Architecture", "photo-1487958449943-2429e8be8625"),
  unsplash("liquid-gradient", "Liquid Gradient", "Abstract", "photo-1557683316-973673baf926"),
  unsplash("emerald-night", "Emerald Night", "Nature", "photo-1518837695005-2083093ee35b"),
  unsplash("electric-bloom", "Electric Bloom", "Abstract", "photo-1531058020387-3be344556be6"),
  unsplash("ocean-glass", "Ocean Glass", "Nature", "photo-1518837695005-2083093ee35b"),
  unsplash("dark-gallery", "Dark Gallery", "Dark", "photo-1518709268805-4e9042af9f23"),
  videoWallpaper(
    "jwst-pan",
    "JWST Pan",
    "https://svs.gsfc.nasa.gov/vis/a020000/a020300/a020352/JWST_Top_Pan_Cam_h264_4K.mp4",
    "https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014800/a014866/CepheusC_CepheusB_Spitzer_desktop.png",
  ),
  videoWallpaper(
    "jwst-flyby",
    "Webb Flyby",
    "https://svs.gsfc.nasa.gov/vis/a020000/a020300/a020352/Webb_Flyby_V3_h264_4K.mp4",
    "https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014800/a014866/RosetteNebula_WISE_desktop.png",
  ),
  videoWallpaper(
    "earth-orbit",
    "Earth From Orbit",
    "https://svs.gsfc.nasa.gov/vis/a030000/a030700/a030771/ISS_View_of_Planet_Earth_2160p.mp4",
    "https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014800/a014866/W39_Spitzer_WISE_desktop.png",
  ),
  videoWallpaper(
    "nircam-drift",
    "NIRCam Drift",
    "https://svs.gsfc.nasa.gov/vis/a020000/a020300/a020352/NIRCAM_tt_h264_4K.mp4",
    "https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014800/a014866/M81andM82_Wallpaper_desktop.png",
  ),
  nasa(
    "cepheus",
    "Cepheus Clouds",
    "CepheusC_CepheusB_Spitzer_desktop.png",
    "NASA/JPL-Caltech",
  ),
  nasa(
    "rosette",
    "Rosette Nebula",
    "RosetteNebula_WISE_desktop.png",
    "NASA/JPL-Caltech/UCLA",
  ),
  nasa(
    "w39",
    "Stellar Nursery W39",
    "W39_Spitzer_WISE_desktop.png",
    "NASA/JPL-Caltech/University of Wisconsin",
  ),
  nasa(
    "m81",
    "M81 & M82",
    "M81andM82_Wallpaper_desktop.png",
    "NASA/JPL-Caltech/UCLA",
  ),
];
export const validWallpaper = (id: unknown) =>
  id === "custom" || wallpapers.some((w) => w.id === id);
export function wallpaperStyle(id: string, custom = "", preview = false): CSSProperties {
  const wallpaper = wallpapers.find((w) => w.id === id) || wallpapers[13];
  return {
    background:
      id === "custom" && custom.startsWith("data:image/")
        ? `#12121a url("${custom}") center/cover no-repeat`
        : (preview ? wallpaper.previewBackground || wallpaper.background : wallpaper.background),
  };
}
