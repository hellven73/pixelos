import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
export type WidgetKind =
  "clock" | "calendar" | "weather" | "tasks" | "notes" | "photo" | "system" | "assistant" | "custom";
export type DesktopWidget = {
  id: string;
  kind: WidgetKind;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  desk: number;
  html?: string;
  css?: string;
  js?: string;
};
export type WebApp = { id: string; name: string; url: string; color: string };
export type Timer = {
  end: number | null;
  remaining: number;
  label: string;
  active: boolean;
};
export type ExperienceData = {
  widgets: DesktopWidget[];
  websites: WebApp[];
  brightness: number;
  interface: "auto" | "desktop" | "phone";
  timer: Timer;
  watchlist: string[];
  recent: string[];
  lockFont: "sans" | "mono" | "serif";
};
const seed: ExperienceData = {
  widgets: [
    { id: "agenda", kind: "calendar", title: "Calendar", x: 24, y: 72, w: 204, h: 204, desk: 0 },
    { id: "weather-default", kind: "weather", title: "Weather", x: 240, y: 72, w: 204, h: 204, desk: 0 },
    { id: "photo-default", kind: "photo", title: "Photos", x: 24, y: 288, w: 420, h: 170, desk: 0 },
  ],
  websites: [],
  brightness: 100,
  interface: "auto",
  timer: { end: null, remaining: 1500, label: "Focus timer", active: false },
  watchlist: [],
  recent: [],
  lockFont: "sans",
};
const finite = (x: unknown): x is number =>
  typeof x === "number" && Number.isFinite(x);
export function websiteUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.hostname.endsWith(".chatgpt.site")
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export function validateExperience(value: unknown): ExperienceData {
  const p = (
    value && typeof value === "object" ? value : {}
  ) as Partial<ExperienceData>;
  const clamp = (v: unknown, fallback: number, min: number, max: number) =>
    finite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  return {
    widgets: Array.isArray(p.widgets)
      ? p.widgets
          .filter(
            (w) =>
              w &&
              typeof w.id === "string" &&
              typeof w.title === "string" &&
              [
                "clock",
                "calendar",
                "weather",
                "tasks",
                "notes",
                "photo",
                "system",
                "assistant",
                "custom",
              ].includes(w.kind),
          )
          .slice(0, 30)
          .map((w) => ({
            id: w.id.slice(0, 100),
            kind: w.kind,
            title: w.title.slice(0, 80),
            x: clamp(w.x, 160, 0, 4000),
            y: clamp(w.y, 86, 44, 3000),
            w: clamp(w.w, 280, 200, 900),
            h: clamp(w.h, 172, 140, 800),
            desk: Math.round(clamp(w.desk, 0, 0, 3)),
            html: typeof w.html === "string" ? w.html.slice(0, 100000) : "",
            css: typeof w.css === "string" ? w.css.slice(0, 100000) : "",
            js: typeof w.js === "string" ? w.js.slice(0, 100000) : "",
          }))
      : seed.widgets,
    websites: Array.isArray(p.websites)
      ? p.websites
          .filter(
            (w) =>
              w &&
              typeof w.id === "string" &&
              typeof w.name === "string" &&
              websiteUrl(w.url),
          )
          .slice(0, 50)
          .map((w) => ({
            ...w,
            name: w.name.slice(0, 60),
            color: /^#[a-f0-9]{6}$/i.test(w.color) ? w.color : "#b69aff",
          }))
      : [],
    brightness: clamp(p.brightness, 100, 35, 100),
    interface: ["auto", "desktop", "phone"].includes(p.interface || "")
      ? p.interface!
      : "auto",
    timer:
      p.timer && typeof p.timer.label === "string"
        ? {
            label: p.timer.label.slice(0, 80),
            end: finite(p.timer.end) ? p.timer.end : null,
            remaining: clamp(p.timer.remaining, 1500, 0, 86400),
            active: !!p.timer.active && finite(p.timer.end),
          }
        : seed.timer,
    watchlist: Array.isArray(p.watchlist)
      ? p.watchlist.filter((x) => typeof x === "string").slice(0, 200)
      : [],
    recent: Array.isArray(p.recent)
      ? p.recent.filter((x) => typeof x === "string").slice(0, 30)
      : [],
    lockFont: ["sans", "mono", "serif"].includes(p.lockFont || "")
      ? p.lockFont!
      : "sans",
  };
}
export const useExperience = create<
  ExperienceData & {
    patch: (p: Partial<ExperienceData>) => void;
    widget: (id: string, p: Partial<DesktopWidget>) => void;
  }
>()(
  persist(
    (set) => ({
      ...seed,
      patch: (p) => set(p),
      widget: (id, p) =>
        set((s) => ({
          widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...p } : w)),
        })),
    }),
    {
      name: "pixelos-experience-v3",
      storage: createJSONStorage(() => ({
        getItem: (key) => {
          try {
            return localStorage.getItem(key);
          } catch {
            return null;
          }
        },
        setItem: (key, value) => {
          try {
            localStorage.setItem(key, value);
          } catch {
            dispatchEvent(new Event("pixelos-storage-error"));
          }
        },
        removeItem: (key) => {
          try {
            localStorage.removeItem(key);
          } catch {
            dispatchEvent(new Event("pixelos-storage-error"));
          }
        },
      })),
      version: 1,
      migrate: (p) => {
        const data = validateExperience(p);
        // Only upgrade the untouched legacy default; keep user-arranged widgets.
        const time = data.widgets.find(w => w.id === "time");
        const agenda = data.widgets.find(w => w.id === "agenda");
        if (data.widgets.length === 2 && time?.kind === "clock" && agenda?.kind === "calendar" &&
            time.x === 24 && time.y === 86 && time.w === 280 && time.h === 172 && time.desk === 0 &&
            agenda.x === 24 && agenda.y === 274 && agenda.w === 280 && agenda.h === 212 && agenda.desk === 0) {
          return { ...data, widgets: seed.widgets };
        }
        return data;
      },
      merge: (p, current) => ({ ...current, ...validateExperience(p) }),
    },
  ),
);
export function sandboxDocument(html: string, css = "", js = "") {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';"><style>body{margin:0;color:#fff;font:14px system-ui;overflow:auto}*{box-sizing:border-box}${css.replace(/<\/style/gi, "<\\/style")}</style></head><body>${html}<script>${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
}
export function timeLeft(timer: Timer, now = Date.now()) {
  return timer.active && timer.end
    ? Math.max(0, Math.ceil((timer.end - now) / 1000))
    : timer.remaining;
}
export function timeLabel(seconds: number) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
export const widgetTemplates = [
  {
    name: "Clock",
    html: '<main><small>YOUR TIME</small><h1 id="time"></h1><p>Make every moment yours.</p></main>',
    css: "body{background:#14131a;display:grid;place-items:center;height:100vh}main{text-align:center}small{letter-spacing:.22em;color:#b69aff}h1{font-size:48px;font-weight:300;margin:12px 0}p{color:#96929f;font-size:12px}",
    js: 'function tick(){document.querySelector("#time").textContent=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}tick();setInterval(tick,1000);',
  },
  {
    name: "Daily intention",
    html: '<main><span>ONE THING TODAY</span><h1 contenteditable="true">Make something<br>that matters.</h1></main>',
    css: "body{height:100vh;background:#e9e3d9;color:#25232b;padding:26px}span{font-size:10px;letter-spacing:.2em}h1{font:32px Georgia;margin-top:24px;outline:none}",
    js: "",
  },
  {
    name: "Breathing",
    html: '<main><div class="orb"></div><p>Breathe in. Breathe out.</p></main>',
    css: "body{height:100vh;display:grid;place-items:center;background:#17141d}main{text-align:center}.orb{width:70px;height:70px;margin:20px auto;background:#b69aff;border-radius:50%;animation:breathe 8s ease-in-out infinite}p{color:#b0a8be;font-size:12px}@keyframes breathe{50%{transform:scale(1.5);opacity:.5}}@media(prefers-reduced-motion:reduce){.orb{animation:none}}",
    js: "",
  },
];

