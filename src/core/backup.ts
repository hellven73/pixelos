import { validWallpaper } from "./wallpapers";
import { validateExperience, type ExperienceData } from "./experience";
import { githubLaunchUrl } from "./links";
import { apps } from "./registry";
import { defaults, type State } from "./store";
export type Backup = Pick<
  State,
  | "files"
  | "notes"
  | "tasks"
  | "events"
  | "settings"
  | "installed"
  | "dock"
  | "icons"
  | "code"
  | "bookmarks"
> & { experience?: ExperienceData };
const str = (v: unknown, max = 10000000): v is string =>
  typeof v === "string" && v.length <= max;
const num = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const safeUrl = (v: unknown) => {
  if (!str(v, 10000)) return false;
  try {
    return ["http:", "https:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};
export function parseBackup(input: unknown): Backup {
  const p = input as Backup;
  if (
    !p ||
    typeof p !== "object" ||
    !Array.isArray(p.files) ||
    !Array.isArray(p.notes) ||
    !p.settings
  )
    throw Error("Not a valid PixelOS backup.");
  if (p.files.length > 10000 || p.notes.length > 10000)
    throw Error("Backup contains too many items.");
  const ids = new Set<string>();
  for (const f of p.files) {
    if (
      !f ||
      !str(f.id, 100) ||
      ids.has(f.id) ||
      !str(f.name, 255) ||
      !f.name.trim() ||
      /[\/\\]/.test(f.name) ||
      !str(f.content, 40000000) ||
      !str(f.mime, 200) ||
      !num(f.modified) ||
      !["file", "folder"].includes(f.kind) ||
      (f.parent !== null && !str(f.parent, 100))
    )
      throw Error("Backup file data is invalid.");
    ids.add(f.id);
  }
  for (const f of p.files) {
    const seen = new Set([f.id]);
    let parent = f.parent;
    while (parent) {
      if (seen.has(parent)) throw Error("Backup contains a folder cycle.");
      seen.add(parent);
      const ancestor = p.files.find((v) => v.id === parent);
      if (!ancestor || ancestor.kind !== "folder")
        throw Error("Missing parent folder.");
      parent = ancestor.parent;
    }
  }
  if (
    !p.notes.every(
      (n) =>
        n &&
        str(n.id, 100) &&
        str(n.title, 1000) &&
        str(n.body) &&
        str(n.folder, 200) &&
        typeof n.pinned === "boolean" &&
        num(n.modified),
    )
  )
    throw Error("Backup notes are invalid.");
  if (
    !Array.isArray(p.tasks) ||
    !p.tasks.every(
      (t) =>
        t &&
        str(t.id, 100) &&
        str(t.title, 1000) &&
        str(t.category, 200) &&
        str(t.due, 30) &&
        typeof t.done === "boolean" &&
        ["low", "medium", "high"].includes(t.priority),
    )
  )
    throw Error("Backup tasks are invalid.");
  if (
    !Array.isArray(p.events) ||
    !p.events.every(
      (e) =>
        e &&
        str(e.id, 100) &&
        str(e.title, 1000) &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        str(e.time, 10) &&
        /^#[0-9a-f]{6}$/i.test(e.color) &&
        (e.allDay === undefined || typeof e.allDay === "boolean") &&
        (e.endDate === undefined || /^\d{4}-\d{2}-\d{2}$/.test(e.endDate)) &&
        (e.endTime === undefined ||
          /^([01]\d|2[0-3]):[0-5]\d$|^$/.test(e.endTime)) &&
        (e.description === undefined || str(e.description, 12000)) &&
        (e.location === undefined || str(e.location, 500)) &&
        (e.sourceUid === undefined || str(e.sourceUid, 1000)) &&
        (e.occurrenceKey === undefined || str(e.occurrenceKey, 100)) &&
        (e.timeZone === undefined || str(e.timeZone, 200)) &&
        (e.startUtc === undefined ||
          (str(e.startUtc, 40) && Number.isFinite(Date.parse(e.startUtc)))) &&
        (e.endUtc === undefined ||
          (str(e.endUtc, 40) && Number.isFinite(Date.parse(e.endUtc)))),
    )
  )
    throw Error("Backup calendar is invalid.");
  if (
    !Array.isArray(p.installed) ||
    !p.installed.every((id) => apps.some((a) => a.id === id))
  )
    throw Error("Unknown installed app.");
  if (
    !p.code ||
    typeof p.code !== "object" ||
    Object.entries(p.code).some(
      ([k, v]) =>
        !str(k, 200) ||
        k.includes("..") ||
        k.startsWith("/") ||
        !str(v, 5000000),
    )
  )
    throw Error("Backup source files are invalid.");
  const settings = { ...defaults };
  const t = p.settings;
  if (["dark", "light", "oled", "glass"].includes(t.theme))
    settings.theme = t.theme;
  if (/^#[0-9a-f]{6}$/i.test(t.accent)) settings.accent = t.accent;
  if (validWallpaper(t.wallpaper)) settings.wallpaper = t.wallpaper;
  if (
    str(t.customWallpaper, 7000000) &&
    t.customWallpaper.startsWith("data:image/")
  )
    settings.customWallpaper = t.customWallpaper;
  if (validWallpaper(t.lockWallpaper)) settings.lockWallpaper = t.lockWallpaper;
  if (
    str(t.customLockWallpaper, 7000000) &&
    t.customLockWallpaper.startsWith("data:image/")
  )
    settings.customLockWallpaper = t.customLockWallpaper;
  if (Array.isArray(t.wallpaperFavorites))
    settings.wallpaperFavorites = [
      ...new Set<string>(
        t.wallpaperFavorites.filter(
          (id: unknown): id is string =>
            typeof id === "string" && validWallpaper(id),
        ),
      ),
    ];
  if (str(t.name, 40)) settings.name = t.name;
  if (["left", "right", "bottom"].includes(t.dockPosition))
    settings.dockPosition = t.dockPosition;
  for (const key of [
    "motion",
    "dnd",
    "notifications",
    "widgets",
    "autoHide",
    "ambientSounds",
    "keyboardSounds",
  ] as const)
    if (typeof t[key] === "boolean") settings[key] = t[key];
  for (const [key, min, max] of [
    ["blur", 0, 40],
    ["transparency", 55, 100],
    ["dockSize", 36, 64],
    ["iconSize", 36, 72],
    ["volume", 0, 1],
    ["ambientVolume", 0, 100],
    ["keyboardVolume", 0, 100],
  ] as const)
    if (num(t[key])) settings[key] = Math.max(min, Math.min(max, t[key]));
  const icons: Backup["icons"] = {};
  if (p.icons && typeof p.icons === "object")
    for (const [id, pos] of Object.entries(p.icons))
      if (apps.some((a) => a.id === id) && pos && num(pos.x) && num(pos.y))
        icons[id] = {
          x: Math.max(8, Math.min(3000, pos.x)),
          y: Math.max(44, Math.min(2000, pos.y)),
        };
  return {
    ...(p.experience ? { experience: validateExperience(p.experience) } : {}),
    files: p.files,
    notes: p.notes,
    tasks: p.tasks,
    events: p.events,
    settings,
    installed: [
      ...new Set([
        ...p.installed,
        ...apps.filter((a) => a.core).map((a) => a.id),
      ]),
    ],
    dock: Array.isArray(p.dock)
      ? p.dock.filter((id) => p.installed.includes(id))
      : [],
    icons,
    code: p.code,
    bookmarks: Array.isArray(p.bookmarks)
      ? p.bookmarks.filter(safeUrl).map(githubLaunchUrl)
      : [],
  };
}
