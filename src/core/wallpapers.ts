import type { CSSProperties } from "react";
export type Wallpaper = {
  id: string;
  name: string;
  category: string;
  background: string;
  credit?: string;
  remote?: boolean;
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
export function wallpaperStyle(id: string, custom = ""): CSSProperties {
  return {
    background:
      id === "custom" && custom.startsWith("data:image/")
        ? `#12121a url("${custom}") center/cover no-repeat`
        : (wallpapers.find((w) => w.id === id) || wallpapers[13]).background,
  };
}
