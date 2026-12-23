import { githubLaunchUrl } from "./links";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";
import { parseBackup } from "./backup";
import { apps } from "./registry";
export let recoveredCorruptData = false;
let pendingStorage: Promise<void> = Promise.resolve();
export async function flushStorage() {
  await pendingStorage;
}
import type {
  AppId,
  VFile,
  Win,
  Note,
  Task,
  CalEvent,
  Notice,
  Settings,
  WorkspaceSnapshot,
} from "./types";
export const uid = () => crypto.randomUUID();
export const defaults: Settings = {
  theme: "dark",
  accent: "#b69aff",
  wallpaper: "aurora",
  customWallpaper: "",
  lockWallpaper: "",
  customLockWallpaper: "",
  wallpaperFavorites: [],
  motion: true,
  blur: 24,
  transparency: 88,
  dockSize: 48,
  dockPosition: "bottom",
  autoHide: false,
  iconSize: 52,
  dnd: false,
  notifications: true,
  volume: 0.7,
  ambientSounds: false,
  ambientVolume: 25,
  keyboardSounds: false,
  keyboardVolume: 35,
  name: "Guest",
  widgets: true,
  iconPack: "glass",
  fontPack: "system",
  soundPack: "ambient",
  usageTracking: false,
  lowPowerMode: false,
  memorySaver: true,
};
export const seedFiles: VFile[] = [
  {
    id: "documents",
    name: "Documents",
    parent: null,
    kind: "folder",
    content: "",
    mime: "",
    modified: Date.now(),
  },
  {
    id: "pictures",
    name: "Pictures",
    parent: null,
    kind: "folder",
    content: "",
    mime: "",
    modified: Date.now(),
  },
  {
    id: "music",
    name: "Music",
    parent: null,
    kind: "folder",
    content: "",
    mime: "",
    modified: Date.now(),
  },
  {
    id: "projects",
    name: "Projects",
    parent: null,
    kind: "folder",
    content: "",
    mime: "",
    modified: Date.now(),
  },
  {
    id: "readme",
    name: "Welcome to PixelOS.md",
    parent: "documents",
    kind: "file",
    mime: "text/markdown",
    content:
      "# Your space. Your pace.\n\nWelcome to PixelOS. Your files and preferences live in this browser.\n\n- Open apps from the dock or launcher\n- Press Ctrl / Cmd + K to find anything\n- Double-click a window title to maximise\n- Drag a window to an edge to snap\n- Export a backup in Settings\n\nThis is a virtual workspace, with no unrestricted access to your computer. Cloud accounts require configuration.\n",
    modified: Date.now(),
  },
];
export type State = {
  files: VFile[];
  notes: Note[];
  tasks: Task[];
  events: CalEvent[];
  windows: Win[];
  settings: Settings;
  installed: AppId[];
  flowAdded: boolean;
  experienceVersion: number;
  dock: AppId[];
  desktop: number;
  icons: Record<string, { x: number; y: number }>;
  notices: Notice[];
  bookmarks: string[];
  history: string[];
  code: Record<string, string>;
  calcHistory: string[];
  workspaces: WorkspaceSnapshot[];
  saveWorkspace: (name: string) => void;
  restoreWorkspace: (id: string) => void;
  deleteWorkspace: (id: string) => void;
  hibernate: () => void;
  open: (app: AppId, payload?: string, newInstance?: boolean) => void;
  patchWindow: (id: string, patch: Partial<Win>) => void;
  focus: (id: string) => void;
  close: (id: string) => void;
  pref: (patch: Partial<Settings>) => void;
  notify: (title: string, body: string, action?: AppId, app?: string) => void;
  addFile: (
    file: Partial<VFile> & Pick<VFile, "name" | "parent" | "kind">,
  ) => string;
  updateFile: (id: string, patch: Partial<VFile>) => void;
  moveFile: (id: string, parent: string | null) => void;
  deleteFile: (id: string, permanent?: boolean) => void;
  saveNote: (note: Note) => void;
  setTasks: (tasks: Task[]) => void;
  setEvents: (events: CalEvent[]) => void;
  setDesktop: (n: number) => void;
  install: (app: AppId, on: boolean) => void;
};
const storage = {
  getItem: async (name: string) => {
    try {
      let journal: string | null = null;
      try {
        journal = localStorage.getItem(name + "-pending");
      } catch {}
      const raw = journal || (await get<string>(name));
      if (!raw) return null;
      try {
        const value = JSON.parse(raw);
        parseBackup(value.state);
        return raw;
      } catch {
        await set("pixelos-recovery", raw);
        recoveredCorruptData = true;
        return null;
      }
    } catch {
      dispatchEvent(new Event("pixelos-storage-error"));
      return null;
    }
  },
  setItem: async (name: string, value: string) => {
    try {
      try {
        if (value.length < 2000000)
          localStorage.setItem(name + "-pending", value);
        else localStorage.removeItem(name + "-pending");
      } catch {}
      pendingStorage = pendingStorage
        .catch(() => {})
        .then(() => set(name, value));
      await pendingStorage;
      try {
        if (localStorage.getItem(name + "-pending") === value)
          localStorage.removeItem(name + "-pending");
      } catch {}
    } catch {
      dispatchEvent(new Event("pixelos-storage-error"));
    }
  },
  removeItem: async (name: string) => {
    try {
      localStorage.removeItem(name + "-pending");
    } catch {}
    await del(name);
  },
};
export function startPixelTransition(update: () => void) {
  const doc = typeof document === "undefined" ? null : (document as Document & { startViewTransition?: (update: () => void) => unknown });
  if (doc?.startViewTransition) doc.startViewTransition(update);
  else update();
}

export const useOS = create<State>()(
  persist(
    (put, read) => ({
      files: seedFiles,
      notes: [
        {
          id: "first",
          title: "A fresh start",
          body: "# A fresh start\n\nA place for your next big idea.\n\n- [ ] Make something you love\n- [ ] Take a little break\n\nEverything is saved automatically in this browser.",
          folder: "Personal",
          pinned: true,
          modified: Date.now(),
        },
      ],
      tasks: [],
      events: [],
      windows: [],
      settings: defaults,
      flowAdded: true,
      experienceVersion: 7,
      installed: [
        "wallpapers",
        "pixelchess",
        "pixelcalc",
        "studio",
        "clock",
        "websites",
        "entertainment",
        "tube",
        "chat",
        "console",
        "weather",
        "trip",
        "maps",
        "pixelid",
        "welcome",
        "files",
        "notes",
        "browser",
        "gamehub",
        "lens",
        "wrapped",
        "code",
        "terminal",
        "music",
        "photos",
        "calendar",
        "calculator",
        "tasks",
        "settings",
        "store",
        "arcade",
        "study",
        "ai",
        "mail",
      ],
      dock: [
        "files",
        "browser",
        "notes",
        "code",
        "music",
        "tube",
        "arcade",
        "ai",
        "settings",
      ],
      desktop: 0,
      icons: {},
      notices: [],
      bookmarks: ["https://hellven73.github.io/pixel/"],
      history: [],
      code: {
        "index.html":
          '<main>\n  <span>MADE IN PIXELOS</span>\n  <h1>Hello, world.</h1>\n  <p>Your next idea starts here.</p>\n  <button onclick="hello()">Say hello</button>\n</main>',
        "style.css":
          "body { background: #171321; color: #f5efff; font-family: system-ui; display: grid; place-items: center; min-height: 90vh; }\nmain { text-align: center; }\nspan { color: #b69aff; letter-spacing: .2em; font-size: 12px; }\nh1 { font-size: 48px; letter-spacing: -.05em; }\nbutton { background: #b69aff; border: 0; padding: 12px 20px; border-radius: 8px; cursor: pointer; }",
        "script.js":
          'function hello() {\n  console.log("Hello from PixelOS!");\n  document.querySelector("h1").textContent = "You made this.";\n}',
      },
      calcHistory: [],
      workspaces: [],
      saveWorkspace: (name) => {
        const s = read();
        const clean = name.trim().slice(0, 40);
        if (!clean) return;
        const snapshot: WorkspaceSnapshot = {
          id: uid(), name: clean, desktop: s.desktop,
          windows: s.windows.map((w) => ({ ...w })),
          icons: { ...s.icons }, dock: [...s.dock], createdAt: Date.now(),
        };
        put({ workspaces: [snapshot, ...s.workspaces].slice(0, 8) });
      },
      restoreWorkspace: (id) => {
        const snapshot = read().workspaces.find((w) => w.id === id);
        if (!snapshot) return;
        put({
          desktop: snapshot.desktop,
          windows: snapshot.windows.map((w) => ({ ...w, min: false })),
          icons: { ...snapshot.icons },
          dock: [...snapshot.dock],
        });
      },
      deleteWorkspace: (id) => put((s) => ({ workspaces: s.workspaces.filter((w) => w.id !== id) })),
      hibernate: () => put((s) => ({ windows: s.windows.map((w) => ({ ...w, min: true })) })),
      open: (app, payload, newInstance = false) => {
        const s = read();
        if (!s.installed.includes(app)) return;
        const existing = s.windows.find(
          (w) =>
            w.app === app && (app === "pixelchess" || w.desk === s.desktop),
        );
        if (existing && (app === "pixelchess" || (!newInstance && !payload))) {
          if (app === "pixelchess" && existing.desk !== s.desktop)
            s.setDesktop(existing.desk);
          s.patchWindow(existing.id, { min: false });
          s.focus(existing.id);
          dispatchEvent(
            new CustomEvent("pixelos-activate", { detail: existing.id }),
          );
          return;
        }
        const id = uid();
        const count = s.windows.length;
        const width = Math.min(
          980,
          typeof innerWidth === "undefined" ? 980 : innerWidth - 60,
        );
        const height = Math.min(
          640,
          typeof innerHeight === "undefined" ? 640 : innerHeight - 150,
        );
        startPixelTransition(() => {
          put({
            windows: [
              ...s.windows,
              {
                id,
                app,
                x: Math.max(12, (innerWidth - width) / 2 + (count % 4) * 22 - 30),
                y: Math.max(50, 70 + (count % 4) * 24),
                w: width,
                h: height,
                z: Math.max(0, ...s.windows.map((w) => w.z)) + 1,
                min: false,
                max: false,
                desk: s.desktop,
                payload,
              },
            ],
          });
          dispatchEvent(new CustomEvent("pixelos-activate", { detail: id }));
        });
      },
      patchWindow: (id, patch) =>
        put((s) => ({
          windows: s.windows.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        })),
      focus: (id) =>
        put((s) => ({
          windows: s.windows.map((w) =>
            w.id === id
              ? { ...w, z: Math.max(0, ...s.windows.map((w) => w.z)) + 1 }
              : w,
          ),
        })),
      close: (id) =>
        put((s) => ({ windows: s.windows.filter((w) => w.id !== id) })),
      pref: (patch) => put((s) => ({ settings: { ...s.settings, ...patch } })),
      notify: (title, body, action, app = "PixelOS") =>
        put((s) => ({
          notices: [
            {
              id: uid(),
              app,
              title,
              body,
              time: Date.now(),
              action,
              read: false,
            },
            ...s.notices,
          ].slice(0, 100),
        })),
      addFile: (file) => {
        const id = uid();
        const name = file.name.trim();
        if (
          file.parent !== null &&
          !read().files.some(
            (f) => f.id === file.parent && f.kind === "folder" && !f.trash,
          )
        )
          throw Error("Parent folder not found.");
        if (!name || /[\/\\]/.test(name))
          throw Error("Use a name without slashes.");
        if (
          read().files.some(
            (f) => f.parent === file.parent && f.name === name && !f.trash,
          )
        )
          throw Error("That name already exists in this folder.");
        put((s) => ({
          files: [
            ...s.files,
            {
              content: "",
              mime: "text/plain",
              modified: Date.now(),
              ...file,
              name,
              id,
            },
          ],
        }));
        return id;
      },
      updateFile: (id, patch) => {
        if (patch.name) {
          const f = read().files.find((f) => f.id === id);
          if (!patch.name.trim() || /[\/\\]/.test(patch.name))
            throw Error("Invalid file name.");
          if (
            read().files.some(
              (o) =>
                o.id !== id &&
                o.parent === f?.parent &&
                o.name === patch.name &&
                !o.trash,
            )
          )
            throw Error("That name already exists.");
        }
        put((s) => ({
          files: s.files.map((f) =>
            f.id === id ? { ...f, ...patch, modified: Date.now() } : f,
          ),
        }));
      },
      moveFile: (id, parent) => {
        const s = read();
        if (
          parent !== null &&
          !s.files.some(
            (f) => f.id === parent && f.kind === "folder" && !f.trash,
          )
        )
          throw Error("Destination must be a folder.");
        let p = parent;
        while (p) {
          if (p === id) throw Error("A folder cannot contain itself.");
          p = s.files.find((f) => f.id === p)?.parent ?? null;
        }
        const f = s.files.find((f) => f.id === id);
        if (!f) return;
        if (
          s.files.some(
            (o) =>
              o.id !== id &&
              o.parent === parent &&
              o.name === f.name &&
              !o.trash,
          )
        )
          throw Error("Destination already has that name.");
        s.updateFile(id, { parent });
      },
      deleteFile: (id, permanent = false) => {
        const all = read().files;
        const ids = new Set([id]);
        let prev = 0;
        while (prev !== ids.size) {
          prev = ids.size;
          all
            .filter((f) => f.parent && ids.has(f.parent))
            .forEach((f) => ids.add(f.id));
        }
        put({
          files: permanent
            ? all.filter((f) => !ids.has(f.id))
            : all.map((f) => (ids.has(f.id) ? { ...f, trash: true } : f)),
        });
      },
      saveNote: (note) =>
        put((s) => ({
          notes: s.notes.some((n) => n.id === note.id)
            ? s.notes.map((n) => (n.id === note.id ? note : n))
            : [note, ...s.notes],
        })),
      setTasks: (tasks) => put({ tasks }),
      setEvents: (events) => put({ events }),
      setDesktop: (desktop) =>
        put({ desktop: Math.max(0, Math.min(3, desktop)) }),
      install: (app, on) =>
        put((s) => ({
          installed: on
            ? [...new Set([...s.installed, app])]
            : s.installed.filter((a) => a !== app),
          windows: on ? s.windows : s.windows.filter((w) => w.app !== app),
          dock: on ? s.dock : s.dock.filter((a) => a !== app),
        })),
    }),
    {
      name: "pixelos-v1",
      version: 1,
      storage: createJSONStorage(() => storage),
      skipHydration: true,
      merge: (saved, current) => {
        if (!saved || typeof saved !== "object") return current;
        const p = saved as Partial<State>;
        const safe = parseBackup(p);
        const windows = Array.isArray(p.windows)
          ? p.windows
              .filter(
                (w) =>
                  w &&
                  typeof w.id === "string" &&
                  safe.installed.includes(w.app) &&
                  [w.x, w.y, w.w, w.h, w.z, w.desk].every(Number.isFinite),
              )
              .map((w) => ({
                ...w,
                w: Math.max(360, Math.min(3000, w.w)),
                h: Math.max(260, Math.min(2000, w.h)),
                x: Math.max(-100, Math.min(innerWidth - 100, w.x)),
                y: Math.max(36, Math.min(innerHeight - 100, w.y)),
                desk: Math.max(0, Math.min(3, w.desk)),
              }))
          : [];
        return {
          ...current,
          ...safe,
          installed: [
            ...new Set<AppId>([
              ...safe.installed,
              ...((p.experienceVersion || 0) < 7
                ? (["pixelchess"] as AppId[])
                : []),
              ...((p.experienceVersion || 0) < 6
                ? (["pixelcalc"] as AppId[])
                : []),
              ...((p.experienceVersion || 0) < 5 ? (["chat"] as AppId[]) : []),
              ...((p.experienceVersion || 0) < 4 ? (["tube"] as AppId[]) : []),
              "study",
              "mail",
              "arcade",
              "ai",
              "pixelid",
              "maps",
              ...((p.experienceVersion || 0) < 3
                ? ([
                    "trip",
                    "studio",
                    "clock",
                    "websites",
                    "entertainment",
                    "console",
                    "weather",
                  ] as AppId[])
                : []),
            ]),
          ],
          experienceVersion: 7,
          flowAdded: true,
          bookmarks: safe.bookmarks.map(githubLaunchUrl),
          windows,
          workspaces: Array.isArray(p.workspaces)
            ? p.workspaces
                .filter((w) => w && typeof w.id === "string" && typeof w.name === "string" && Array.isArray(w.windows))
                .slice(0, 8)
                .map((w) => ({ ...w, name: w.name.slice(0, 40), createdAt: Number.isFinite(w.createdAt) ? w.createdAt : Date.now() })) as WorkspaceSnapshot[]
            : [],
          desktop: Number.isInteger(p.desktop)
            ? Math.max(0, Math.min(3, p.desktop!))
            : 0,
          notices: Array.isArray(p.notices)
            ? p.notices
                .filter(
                  (n) =>
                    n &&
                    typeof n.title === "string" &&
                    typeof n.body === "string" &&
                    (!n.action || apps.some((a) => a.id === n.action)),
                )
                .slice(0, 100)
            : [],
          history: Array.isArray(p.history)
            ? p.history.map(githubLaunchUrl).filter((u) => {
                try {
                  return ["https:", "http:"].includes(new URL(u).protocol);
                } catch {
                  return false;
                }
              })
            : [],
          calcHistory: Array.isArray(p.calcHistory)
            ? p.calcHistory.filter((v) => typeof v === "string").slice(0, 50)
            : [],
        };
      },
      onRehydrateStorage: () => (_s, error) => {
        if (error) dispatchEvent(new Event("pixelos-storage-error"));
      },
    },
  ),
);
export function download(
  name: string,
  content: Blob | string,
  mime = "text/plain",
) {
  const url = URL.createObjectURL(
    content instanceof Blob ? content : new Blob([content], { type: mime }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function importFiles(
  files: FileList | File[],
  parent: string | null,
) {
  for (const file of Array.from(files)) {
    if (file.size > 25 * 1024 * 1024) {
      useOS
        .getState()
        .notify(
          "File too large",
          `${file.name}: maximum import size is 25 MB.`,
        );
      continue;
    }
    try {
      const content = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        if (
          file.type.startsWith("text/") ||
          /\.(md|js|css|html|json|ts|txt|csv)$/i.test(file.name)
        )
          r.readAsText(file);
        else r.readAsDataURL(file);
      });
      useOS.getState().addFile({
        name: file.name,
        parent,
        kind: "file",
        content,
        mime: file.type || "text/plain",
      });
    } catch (e) {
      useOS.getState().notify("Import failed", String(e));
    }
  }
}
