import type { AppId } from "./types";

export type PixelCommand =
  | { kind: "open"; app: AppId }
  | { kind: "timer"; seconds: number }
  | { kind: "theme"; theme: "dark" | "light" | "oled" }
  | { kind: "focus"; enabled: boolean }
  | { kind: "time" | "date" | "search" | "help" | "unknown" }
  | { kind: "math"; expression: string };

// Explicit, finite system actions. Never run arbitrary code or navigate to a spoken URL.
const aliases: Record<string, AppId> = {
  chess: "pixelchess", pixelchess: "pixelchess", "pixel chess": "pixelchess",
  calculator: "calculator", pixelcalc: "pixelcalc", "pixel calc": "pixelcalc",
  notes: "notes", pixelnotes: "notes", "pixel notes": "notes",
  calendar: "calendar", "pixel calendar": "calendar", pixelcalendar: "calendar",
  clock: "clock", "pixel clock": "clock", pixelclock: "clock",
  tasks: "tasks", "pixel tasks": "tasks", pixeltasks: "tasks",
  files: "files", "pixel files": "files", pixelfiles: "files",
  settings: "settings", weather: "weather", music: "music", photos: "photos",
  pixelai: "ai", "pixel ai": "ai", "ai chat": "ai",
  pixelstudy: "study", "pixel study": "study",
  "pixel maps": "maps", pixelmaps: "maps", maps: "maps",
  "pixel tube": "tube", pixeltube: "tube",
  "pixel gx": "browser", browser: "browser",
  pixelstore: "store", "pixel store": "store", store: "store",
  pixelid: "pixelid", "pixel id": "pixelid", studio: "studio", pixelstudio: "studio",
  pixelcode: "code", "pixel code": "code", code: "code",
  pixelweather: "weather", pixelmusic: "music", pixelphotos: "photos",
};
export function wakeCommand(value: string): string | null {
  const match = value.trim().match(/^hey[\s,]+pixel\b[\s,.:!?-]*(.*)$/i);
  return match ? match[1].trim() : null;
}
export function parsePixelCommand(input: string): PixelCommand {
  const raw = (wakeCommand(input) ?? input).trim();
  const q = raw.toLowerCase().replace(/[.!?]+$/, "").trim();
  if (!q || /^(help|what can you do)$/.test(q)) return { kind: "help" };
  const app = q.match(/^(?:open|launch|show me) (.+)$/)?.[1];
  if (app && Object.prototype.hasOwnProperty.call(aliases, app)) return { kind: "open", app: aliases[app] };
  const timer = q.match(/^(?:set|start) (?:a )?timer (?:for )?([\d]+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|forty-five|sixty) (second|minute|hour)s?$/);
  if (timer) {
    const numberWords: Record<string,number> = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,"forty-five":45,sixty:60};
    const seconds = (numberWords[timer[1]] ?? Number(timer[1])) * ({ second: 1, minute: 60, hour: 3600 }[timer[2]] ?? 0);
    if (Number.isSafeInteger(seconds) && seconds >= 1 && seconds <= 86400)
      return { kind: "timer", seconds };
    return { kind: "unknown" };
  }
  const theme = q.match(/^(?:turn on|switch to|enable|set theme to) (dark|light|oled)(?: mode)?$/)?.[1];
  if (theme === "dark" || theme === "light" || theme === "oled") return { kind: "theme", theme };
  if (/^(?:turn on|enable) (?:focus|do not disturb)(?: mode)?$/.test(q)) return { kind: "focus", enabled: true };
  if (/^(?:turn off|disable) (?:focus|do not disturb)(?: mode)?$/.test(q)) return { kind: "focus", enabled: false };
  if (/^(?:what(?:'s| is) the time|what time is it|time)$/.test(q)) return { kind: "time" };
  if (/^(?:what(?:'s| is) (?:today's|the) date|what day is it|date)$/.test(q)) return { kind: "date" };
  if (/^(?:open search|search|find something)$/.test(q)) return { kind: "search" };
  const math = q.match(/^(?:calculate|what is) ([\d\s.+*/%()^-]+)$/)?.[1];
  if (math && math.length <= 120) return { kind: "math", expression: math };
  return { kind: "unknown" };
}

