import { wallpapers, wallpaperStyle } from "./core/wallpapers";
import { InstallButton } from "./install/InstallProvider";
import { useEffect, useState, useRef, type PointerEvent } from "react";
import {
  Command,
  Search,
  SlidersHorizontal,
  Bell,
  Wifi,
  WifiOff,
  UserRound,
  Layers,
  Grid2X2,
  Lock,
  RefreshCw,
  FolderPlus,
  Image,
  Check,
  Sun,
  Moon,
  Volume2,
  Expand,
  Focus,
  ChevronRight,
  Plus,
  X,
  Battery,
  HardDrive,
  Globe,
  CalendarDays,
  MemoryStick,
  Power,
  Save,
  Trash2,
} from "lucide-react";
import { useOS, uid } from "./core/store";
import { apps, appById } from "./core/registry";
import { AppIcon } from "./core/Icon";
import { Window } from "./core/Window";
import { Palette } from "./core/Palette";
import { Application } from "./apps";
import type { AppId } from "./core/types";
import PhoneShell from "./phone/PhoneShell";
import { usePhoneLayout } from "./phone/layout";
import { DesktopWidgets } from "./core/Widgets";
import { PixelAssistant, AssistantTrigger } from "./core/PixelAssistant";
import { useAssistant } from "./core/assistantState";
import { ActivityIsland } from "./core/Activity";
import { useExperience } from "./core/experience";
import {
  NotificationCentre,
  markRead,
  NotificationBanner,
} from "./core/Notifications";
import { workArea, tileWindow } from "./core/windowLayout";
import { PIXELOS_RELEASE, PIXELOS_PATCH_NOTE_BODY } from "./core/release";
import TodayPanel from "./core/TodayPanel";
export default function Shell({
  locked,
  onLock,
}: {
  locked: boolean;
  onLock: () => void;
}) {
  const experience = useExperience();
  const s = useOS();
  const activeWallpaper = wallpapers.find((w) => w.id === s.settings.wallpaper);
  const phone = usePhoneLayout();
  const assistantOpen = useAssistant((a) => a.open);
  useEffect(() => {
    if (!s.installed.includes("gamehub")) s.install("gamehub", true);
  }, [s.installed, s.install]);
  const [clock, setClock] = useState(new Date());
  const [boot, setBoot] = useState(!sessionStorage.getItem("pixelos-booted"));
  const [panel, setPanel] = useState<
    | "control"
    | "notifications"
    | "launcher"
    | "search"
    | "menu"
    | "today"
    | "windows"
    | null
  >(null);
  const [overview, setOverview] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [battery, setBattery] = useState<number | null>(null);
  const [context, setContext] = useState<{
    x: number;
    y: number;
    app?: AppId;
  } | null>(null);
  const [selection, setSelection] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [launcherQ, setLauncherQ] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [update, setUpdate] = useState<ServiceWorker | null>(null);
  const dragDock = useRef<AppId | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const wallpaperVideo = useRef<HTMLVideoElement>(null);
  const knownNotices = useRef(new Set(s.notices.map((n) => n.id)));
  const [viewport, setViewport] = useState({ w: innerWidth, h: innerHeight });
  useEffect(() => {
    const resize = () => setViewport({ w: innerWidth, h: innerHeight });
    addEventListener("resize", resize);
    return () => removeEventListener("resize", resize);
  }, []);
  const area = workArea(viewport.w, viewport.h, s.settings);
  const unreadCount = s.notices.filter((n) => !n.read).length;
  const wins = s.windows.filter((w) => w.desk === s.desktop);
  const focused = wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0];
  useEffect(() => {
    if (s.settings.memorySaver === false || !focused) return;
    const stale = s.windows.some((w) => w.desk === s.desktop && !w.min && w.id !== focused.id && w.app !== "welcome");
    if (stale) useOS.setState({ windows: s.windows.map((w) => w.desk === s.desktop && w.id !== focused.id && w.app !== "welcome" ? { ...w, min: true } : w) });
  }, [focused?.id, s.settings.memorySaver, s.desktop, s.windows]);
  useEffect(() => {
    if (!s.settings.usageTracking || !focused?.app) return;
    try {
      const usage = JSON.parse(localStorage.getItem("pixelos-usage-v1") || "{}") as Record<string, number>;
      usage[focused.app] = (usage[focused.app] || 0) + 1;
      localStorage.setItem("pixelos-usage-v1", JSON.stringify(usage));
    } catch {}
  }, [focused?.id, s.settings.usageTracking]);
  const desktopApps: AppId[] = [
    "wallpapers",
    "pixelid",
    "files",
    "notes",
    "browser",
    "arcade",
    "study",
    "mail",
    "chat",
    "trip",
    "maps",
    "store",
    "tube",
    "gamehub",
    "lens",
    "wrapped",
  ];
  const visibleDesktopApps = desktopApps.filter((id) =>
    s.installed.includes(id),
  );
  const desktopIconPosition = (id: AppId, i: number) => {
    const pitch = Math.max(96, s.settings.iconSize + 36);
    const rows = Math.max(3, Math.min(5, Math.floor((area.h - 38) / pitch)));
    return (
      s.icons[id] || {
        x: Math.max(
          area.x,
          area.x + area.w - 88 - Math.floor(i / rows) * pitch,
        ),
        y: 64 + (i % rows) * pitch,
      }
    );
  };
  const style = {
    "--work-x": area.x + "px",
    "--work-y": area.y + "px",
    "--work-w": area.w + "px",
    "--work-h": area.h + "px",
    "--brightness": experience.brightness / 100,
    "--accent": s.settings.accent,
    "--blur": s.settings.blur + "px",
    "--opacity": s.settings.transparency / 100,
    "--dock-size": s.settings.dockSize + "px",
    "--desktop-size": s.settings.iconSize + "px",
  } as React.CSSProperties;
  useEffect(() => {
    const syncWallpaperVideo = () => {
      const video = wallpaperVideo.current;
      if (!video) return;
      if (document.hidden || s.settings.lowPowerMode || !s.settings.motion) video.pause();
      else video.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", syncWallpaperVideo);
    return () => document.removeEventListener("visibilitychange", syncWallpaperVideo);
  }, [s.settings.lowPowerMode, s.settings.motion, activeWallpaper?.video]);
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!boot) return;
    const t = setTimeout(() => {
      setBoot(false);
      sessionStorage.setItem("pixelos-booted", "1");
    }, 650);
    return () => clearTimeout(t);
  }, [boot]);
  useEffect(() => {
    const connected = () => setOnline(navigator.onLine);
    addEventListener("online", connected);
    addEventListener("offline", connected);
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        addEventListener: (type: string, cb: () => void) => void;
      }>;
    };
    nav
      .getBattery?.()
      .then((b) => {
        setBattery(Math.round(b.level * 100));
        b.addEventListener("levelchange", () =>
          setBattery(Math.round(b.level * 100)),
        );
      })
      .catch(() => {});
    const upd = (e: Event) =>
      setUpdate((e as CustomEvent<ServiceWorker>).detail);
    addEventListener("pixelos-update", upd);
    return () => {
      removeEventListener("online", connected);
      removeEventListener("offline", connected);
      removeEventListener("pixelos-update", upd);
    };
  }, []);
  useEffect(() => {
    const key = "pixelos-last-release-notified";
    let seen = "";
    try { seen = localStorage.getItem(key) || ""; } catch {}
    if (seen === PIXELOS_RELEASE) return;
    s.notify(
      "PixelOS " + PIXELOS_RELEASE + " is here",
      PIXELOS_PATCH_NOTE_BODY,
      undefined,
      "PixelOS Updates",
    );
    try { localStorage.setItem(key, PIXELOS_RELEASE); } catch {}
  }, [s.notify]);

  useEffect(() => {
    const storage = () =>
      s.notify(
        "Storage could not be saved",
        "Export a backup from Settings. Your browser may be out of space or private storage may be disabled.",
        "settings",
      );
    addEventListener("pixelos-storage-error", storage);
    return () => removeEventListener("pixelos-storage-error", storage);
  }, []);
  useEffect(() => {
    const search = () => {
      if (!locked) setPanel("search");
    };
    const lock = () => {
      onLock();
      setPanel(null);
    };
    const over = () => {
      if (!locked) setOverview((v) => !v);
    };
    const today = () => {
      if (!locked) setPanel("today");
    };
    const key = (e: KeyboardEvent) => {
      if (locked) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel((p) => (p === "search" ? null : "search"));
      }
      if (e.key === "Escape") {
        setPanel(null);
        setContext(null);
        setOverview(false);
      }
      if (e.altKey && e.key === "Tab") {
        e.preventDefault();
        const ws = wins.filter((w) => !w.min).sort((a, b) => b.z - a.z);
        if (ws.length) s.focus(ws[1]?.id || ws[0].id);
      }
      if (
        !phone &&
        !locked &&
        focused &&
        e.ctrlKey &&
        e.shiftKey &&
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
      ) {
        e.preventDefault();
        const side =
          e.key === "ArrowLeft"
            ? "left"
            : e.key === "ArrowRight"
              ? "right"
              : e.key === "ArrowUp"
                ? "max"
                : "center";
        s.patchWindow(
          focused.id,
          tileWindow(side, innerWidth, innerHeight, s.settings),
        );
      }
      if ((e.ctrlKey || e.metaKey) && e.altKey) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          s.setDesktop((s.desktop + 1) % 4);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          s.setDesktop((s.desktop + 3) % 4);
        }
        if (e.key.toLowerCase() === "l") {
          e.preventDefault();
          lock();
        }
        if (e.key.toLowerCase() === "m") {
          e.preventDefault();
          over();
        }
      }
    };
    addEventListener("pixelos-search", search);
    addEventListener("pixelos-lock", lock);
    addEventListener("pixelos-overview", over);
    addEventListener("pixelos-today", today);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("pixelos-search", search);
      removeEventListener("pixelos-lock", lock);
      removeEventListener("pixelos-overview", over);
      removeEventListener("pixelos-today", today);
      removeEventListener("keydown", key);
    };
  }, [wins, s.desktop, locked, phone, focused, s.settings]);
  useEffect(() => {
    const n = s.notices[0];
    if (!n || knownNotices.current.has(n.id)) {
      setToast(null);
      return;
    }
    knownNotices.current.add(n.id);
    if (!n.read && !s.settings.dnd && s.settings.notifications) {
      setToast(n.id);
      const t = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(t);
    } else setToast(null);
  }, [s.notices[0]?.id]);
  useEffect(() => {
    if (
      s.settings.dnd ||
      !s.settings.notifications ||
      panel === "notifications"
    )
      setToast(null);
  }, [s.settings.dnd, s.settings.notifications, panel]);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const date = now.toLocaleDateString("en-CA");
      s.events.forEach((e) => {
        if (
          !e.reminded &&
          e.date === date &&
          (!e.time || e.time <= now.toTimeString().slice(0, 5))
        ) {
          s.notify(
            e.title,
            "Your calendar reminder.",
            "calendar",
            "PixelCalendar",
          );
          s.setEvents(
            useOS
              .getState()
              .events.map((v) =>
                v.id === e.id ? { ...v, reminded: true } : v,
              ),
          );
        }
      });
      s.tasks
        .filter((t) => !t.done && t.due === date)
        .forEach((t) => {
          const key = "pixelos-task-" + t.id + "-" + date;
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, "1");
            s.notify("Due today", t.title, "tasks", "PixelTasks");
          }
        });
    };
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [s.events, s.tasks]);
  function selectArea(e: PointerEvent) {
    if (e.target !== e.currentTarget || e.button !== 0) return;
    setPanel(null);
    setContext(null);
    setSelected([]);
    const start = { x: e.clientX, y: e.clientY };
    const node = e.currentTarget as HTMLElement;
    node.setPointerCapture(e.pointerId);
    const move = (p: globalThis.PointerEvent) => {
      const rect = {
        x: Math.min(start.x, p.clientX),
        y: Math.min(start.y, p.clientY),
        w: Math.abs(p.clientX - start.x),
        h: Math.abs(p.clientY - start.y),
      };
      setSelection(rect);
      const ids = visibleDesktopApps.filter((id, i) => {
        const pos = desktopIconPosition(id, i);
        return (
          pos.x >= rect.x - 55 &&
          pos.x <= rect.x + rect.w &&
          pos.y >= rect.y - 60 &&
          pos.y <= rect.y + rect.h
        );
      });
      setSelected(ids);
    };
    const up = () => {
      setSelection(null);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
  }
  function moveIcon(e: PointerEvent, id: AppId) {
    if (e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    const original = {
      x: parseFloat(el.style.left),
      y: parseFloat(el.style.top),
    };
    const start = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
    let pos = original;
    const move = (p: globalThis.PointerEvent) => {
      pos = {
        x: Math.max(
          8,
          Math.min(innerWidth - 90, original.x + p.clientX - start.x),
        ),
        y: Math.max(
          44,
          Math.min(innerHeight - 120, original.y + p.clientY - start.y),
        ),
      };
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";
    };
    const up = () => {
      useOS.setState((st) => ({ icons: { ...st.icons, [id]: pos } }));
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  }
  const toggle = (p: typeof panel) => {
    setContext(null);
    setPanel(panel === p ? null : p);
  };
  if (phone)
    return (
      <>
        <PhoneShell
          clock={clock}
          online={online}
          battery={battery}
          boot={boot}
          finishBoot={() => {
            setBoot(false);
            sessionStorage.setItem("pixelos-booted", "1");
          }}
          lock={onLock}
          update={update}
        />
        <PixelAssistant blocked={locked || boot} />
      </>
    );
  return (
    <>
      <div
        ref={root}
        className={`pixelos theme-${s.settings.theme} wallpaper-${s.settings.wallpaper} icon-pack-${s.settings.iconPack || "glass"} font-pack-${s.settings.fontPack || "system"} sound-pack-${s.settings.soundPack || "ambient"} ${!s.settings.motion ? "reduce-motion" : ""} ${s.settings.lowPowerMode ? "low-power" : ""} ${focused && !overview ? "has-open-window" : ""}`}
        style={style}
        data-testid="desktop"
        data-gx-native={String(
          !boot &&
            !locked &&
            !panel &&
            !overview &&
            !context &&
            !toast &&
            !assistantOpen &&
            focused?.app === "browser",
        )}
      >
        <div
          className="wallpaper"
          style={wallpaperStyle(
            s.settings.wallpaper,
            s.settings.customWallpaper,
          )}
        >
          {s.settings.motion && !s.settings.lowPowerMode && activeWallpaper?.video && (
            <video
              ref={wallpaperVideo}
              className="wallpaper-video"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster={activeWallpaper.poster}
              aria-hidden="true"
            >
              <source src={activeWallpaper.video} type="video/mp4" />
            </video>
          )}
        </div>
        <div className="wallpaper-grain" />
        <ActivityIsland />
        <header className="menubar">
          <div className="menu-left">
            <button
              className="os-logo"
              aria-label="System menu"
              onClick={() => toggle("menu")}
            >
              <img src="./icon.svg" width={23} height={23} alt="" />
            </button>
            <button
              className="app-menu-name"
              onClick={() =>
                focused
                  ? s.open(focused.app, undefined, true)
                  : toggle("launcher")
              }
            >
              {focused ? appById(focused.app)?.name : "PixelOS"}
            </button>
            <button
              className="desktop-menu-item"
              onClick={() => s.open("files")}
            >
              File
            </button>
            <button
              className="desktop-menu-item"
              onClick={() => toggle("windows")}
              aria-expanded={panel === "windows"}
            >
              Window
            </button>
            <button
              className="desktop-menu-item"
              onClick={() => s.open("welcome")}
            >
              Help
            </button>
          </div>
          <div className="menu-right">
            <AssistantTrigger />
            <button aria-label="Open Today" className={panel === "today" ? "active" : ""} onClick={() => toggle("today")}>
              <CalendarDays size={16} />
            </button>
            <button aria-label="Search" onClick={() => toggle("search")}>
              <Search size={16} />
            </button>
            <span
              role="img"
              className="network"
              title={
                online ? "Browser reports online" : "Browser reports offline"
              }
              aria-label={online ? "Browser online" : "Browser offline"}
            >
              {online ? <Wifi size={16} /> : <WifiOff size={16} />}
            </span>
            {battery !== null && (
              <span className="battery">
                <Battery size={18} />
                {battery}%
              </span>
            )}
            <button
              aria-label="Notification centre"
              className={unreadCount ? "has-notice" : ""}
              aria-expanded={panel === "notifications"}
              onClick={() => toggle("notifications")}
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="notice-count">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            <button
              aria-label="Control centre"
              onClick={() => toggle("control")}
              className={panel === "control" ? "active" : ""}
            >
              <SlidersHorizontal size={17} />
            </button>
            <button className="menu-clock" onClick={() => s.open("calendar")}>
              {clock.toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
              <span>
                {clock.toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </button>
            <button
              className="profile"
              aria-label="Account settings"
              onClick={() => s.open("settings", "Account")}
            >
              <UserRound size={15} />
            </button>
          </div>
        </header>
        <main
          className="desktop"
          aria-label="Desktop"
          onPointerDown={selectArea}
          onContextMenu={(e) => {
            if (e.target === e.currentTarget) {
              e.preventDefault();
              setContext({
                x: Math.min(e.clientX, innerWidth - 240),
                y: Math.min(e.clientY, innerHeight - 280),
              });
            }
          }}
        >
          <div className="mobile-heading">
            <span className="eyebrow">YOUR DIGITAL WORLD</span>
            <h1>
              Hello, {s.settings.name === "Guest" ? "there" : s.settings.name}.
            </h1>
            <p>Make a little room for possibility.</p>
          </div>
          {visibleDesktopApps.map((id, i) => (
            <button
              key={id}
              data-dock-app={id}
              className={
                "desktop-icon " + (selected.includes(id) ? "selected" : "")
              }
              style={{
                left: desktopIconPosition(id, i).x,
                top: desktopIconPosition(id, i).y,
              }}
              onPointerDown={(e) => moveIcon(e, id)}
              onDoubleClick={() => s.open(id)}
              onClick={() => {
                setSelected([id]);
                if (matchMedia("(max-width: 700px)").matches) s.open(id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") s.open(id);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setContext({
                  x: Math.min(e.clientX, innerWidth - 240),
                  y: Math.min(e.clientY, innerHeight - 240),
                  app: id,
                });
              }}
            >
              <AppIcon id={id} size={s.settings.iconSize} />
              <span>{appById(id).name}</span>
            </button>
          ))}
          {s.settings.widgets && <DesktopWidgets />}
          <div className="desktop-signature">
            <Command size={16} />
            <strong>
              pixel<span>os</span>
              <sup>4.1</sup>
            </strong>
          </div>
        </main>
        {selection && (
          <div
            className="selection-rect"
            style={{
              left: selection.x,
              top: selection.y,
              width: selection.w,
              height: selection.h,
            }}
          />
        )}
        {overview && (
          <div className="overview-backdrop">
            <div className="overview-top">
              <h2>Your workspaces</h2>
              <button onClick={() => setOverview(false)}>
                <X size={18} />
                Done
              </button>
            </div>
            <div className="workspace-choices">
              {[0, 1, 2, 3].map((n) => (
                <button
                  className={n === s.desktop ? "selected" : ""}
                  key={n}
                  onClick={() => s.setDesktop(n)}
                >
                  <span className="workspace-mini">
                    <Command size={24} />
                  </span>
                  <span>Desktop {n + 1}</span>
                  <small>
                    {s.windows.filter((w) => w.desk === n).length} windows
                  </small>
                </button>
              ))}
            </div>
            <div className="overview-list">
              {wins.map((w) => (
                <button
                  key={w.id}
                  onClick={() => {
                    s.patchWindow(w.id, { min: false });
                    s.focus(w.id);
                    setOverview(false);
                  }}
                >
                  <AppIcon id={w.app} />
                  <span>{appById(w.app).name}</span>
                  <select
                    aria-label={"Move " + appById(w.app).name + " to desktop"}
                    value={w.desk}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      s.patchWindow(w.id, { desk: Number(e.target.value) })
                    }
                  >
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        Desktop {n + 1}
                      </option>
                    ))}
                  </select>
                </button>
              ))}
            </div>
          </div>
        )}
        {s.windows.map((w) => (
          <div
            key={w.id}
            data-gx-front={String(w.id === focused?.id && !w.min)}
            style={{
              display: w.desk === s.desktop && !overview ? "contents" : "none",
            }}
          >
            <Window win={w} overview={false} focused={w.id === focused?.id}>
              {w.desk === s.desktop && !w.min ? <Application win={w} /> : null}
            </Window>
          </div>
        ))}
        <div
          className={`dock-region position-${s.settings.dockPosition} ${s.settings.autoHide ? "autohide" : ""}`}
        >
          <nav className="dock" aria-label="Application dock">
            <button
              className="dock-item"
              title="Application launcher"
              aria-label="Application launcher"
              onClick={() => toggle("launcher")}
            >
              <span className="launcher-icon">
                <Grid2X2 size={25} />
              </span>
            </button>
            <span className="dock-divider" />
            {[...new Set([...s.dock, ...wins.map((w) => w.app)])].map((id) => (
              <button
                key={id}
                data-dock-app={id}
                className={
                  "dock-item " +
                  (wins.some((w) => w.app === id) ? "running" : "") +
                  (focused?.app === id ? " dock-focused" : "")
                }
                title={appById(id).name}
                aria-label={"Launch " + appById(id).name}
                onClick={() => s.open(id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContext({
                    x: Math.min(e.clientX, innerWidth - 240),
                    y: Math.min(e.clientY - 180, innerHeight - 240),
                    app: id,
                  });
                }}
                draggable
                onDragStart={() => (dragDock.current = id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const from = dragDock.current;
                  if (from && s.dock.includes(from) && s.dock.includes(id)) {
                    const dock = s.dock.filter((v) => v !== from);
                    dock.splice(dock.indexOf(id), 0, from);
                    useOS.setState({ dock });
                  }
                }}
              >
                <AppIcon id={id} size={s.settings.dockSize} />
                <span className="dock-tooltip">
                  {appById(id).name}
                  {wins.some((w) => w.app === id && w.min) && (
                    <small>Minimised · click to restore</small>
                  )}
                </span>
              </button>
            ))}
            <span className="dock-divider" />
            <button
              className="dock-item"
              aria-label="Workspace overview"
              title="Workspace overview"
              onClick={() => setOverview((v) => !v)}
            >
              <span className="launcher-icon overview-icon">
                <Layers size={24} />
              </span>
            </button>
          </nav>
        </div>
        <div className="workspace-pager" aria-label="Virtual desktops">
          {[0, 1, 2, 3].map((n) => (
            <button
              key={n}
              aria-label={"Switch to desktop " + (n + 1)}
              aria-current={n === s.desktop}
              onClick={() => s.setDesktop(n)}
            />
          ))}
        </div>
        {panel && panel !== "search" && (
          <div className="panel-dismiss" onPointerDown={() => setPanel(null)} />
        )}
        {panel === "menu" && (
          <div className="system-menu floating-panel">
            <strong>
              PixelOS <span className="muted">4.1</span>
            </strong>
            <button
              onClick={() => {
                s.open("welcome");
                setPanel(null);
              }}
            >
              <Command size={16} />
              About this workspace
            </button>
            <button
              onClick={() => {
                s.open("settings");
                setPanel(null);
              }}
            >
              <SlidersHorizontal size={16} />
              System settings
            </button>
            <InstallButton />
            {update && (
              <button
                onClick={() => {
                  navigator.serviceWorker.addEventListener(
                    "controllerchange",
                    () => location.reload(),
                    { once: true },
                  );
                  update.postMessage("SKIP_WAITING");
                }}
              >
                <RefreshCw size={16} />
                Apply available update
              </button>
            )}
            <hr />
            <button
              onClick={() => {
                onLock();
                setPanel(null);
              }}
            >
              <Lock size={16} />
              Lock workspace
            </button>
            <small>Visual privacy screen · guest session</small>
          </div>
        )}
        {panel === "control" && (
          <section
            className="control-centre floating-panel"
            aria-label="Control centre"
          >
            <div className="panel-title">
              <strong>Control centre</strong>
              <span className="eyebrow">YOUR SPACE</span>
            </div>
            <AssistantTrigger control onOpen={() => setPanel(null)} />
            {s.installed.includes("pixelid") && (
              <button
                className="control-row"
                onClick={() => {
                  s.open("pixelid");
                  setPanel(null);
                }}
              >
                <UserRound size={17} /> PixelID · private workspace backup{" "}
                <ChevronRight size={14} />
              </button>
            )}
            <div className="control-grid">
              <button
                className={s.settings.theme === "light" ? "on" : ""}
                onClick={() =>
                  s.pref({
                    theme: s.settings.theme === "light" ? "dark" : "light",
                  })
                }
              >
                {s.settings.theme === "light" ? <Sun /> : <Moon />}
                <strong>Appearance</strong>
                <small>{s.settings.theme === "light" ? "Light" : "Dark"}</small>
              </button>
              <button
                className={s.settings.dnd ? "on" : ""}
                onClick={() => s.pref({ dnd: !s.settings.dnd })}
              >
                <Focus />
                <strong>Focus</strong>
                <small>{s.settings.dnd ? "On" : "Off"}</small>
              </button>
              <button
                onClick={() => {
                  if (document.fullscreenElement) document.exitFullscreen?.();
                  else
                    root.current
                      ?.requestFullscreen?.()
                      .catch(() =>
                        s.notify(
                          "Fullscreen unavailable",
                          "Use your browser’s fullscreen menu.",
                        ),
                      );
                }}
              >
                <Expand />
                <strong>Fullscreen</strong>
                <small>Workspace display</small>
              </button>
              <button
                className={s.settings.motion ? "on" : ""}
                onClick={() => s.pref({ motion: !s.settings.motion })}
              >
                <Layers />
                <strong>Motion</strong>
                <small>{s.settings.motion ? "Fluid" : "Reduced"}</small>
              </button>
              <button
                className={s.settings.lowPowerMode ? "on" : ""}
                onClick={() => s.pref({ lowPowerMode: !s.settings.lowPowerMode })}
              >
                <MemoryStick />
                <strong>Low power</strong>
                <small>{s.settings.lowPowerMode ? "On" : "Off"}</small>
              </button>
            </div>
            <label className="volume-control">
              <Sun size={18} />
              <span>Interface brightness</span>
              <input
                aria-label="Interface brightness"
                type="range"
                min="35"
                max="100"
                value={experience.brightness}
                onChange={(e) =>
                  experience.patch({ brightness: Number(e.target.value) })
                }
              />
            </label>
            <label className="volume-control">
              <Volume2 size={18} />
              <span>PixelMusic volume</span>
              <input
                aria-label="PixelMusic volume"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={s.settings.volume}
                onChange={(e) => s.pref({ volume: Number(e.target.value) })}
              />
            </label>
            <button
              className="control-row"
              onClick={() =>
                s.pref({ notifications: !s.settings.notifications })
              }
            >
              <Bell size={17} />
              Notification banners
              <span
                className={
                  "mini-switch " + (s.settings.notifications ? "on" : "")
                }
              />
            </button>
            <div className="performance-card">
              <div><strong><MemoryStick size={16} /> Performance</strong><small>{s.settings.memorySaver === false ? "Full power" : "Memory saver active"} · {s.windows.length} window{s.windows.length === 1 ? "" : "s"}</small></div>
              <button className={s.settings.memorySaver === false ? "" : "active"} onClick={() => s.pref({ memorySaver: s.settings.memorySaver === false })}>Saver</button>
              <button onClick={() => s.hibernate()}><Power size={14} /> Hibernate</button>
            </div>
            <div className="workspace-card">
              <div><strong>Workspaces</strong><small>Save your apps, windows and dock layout.</small></div>
              <div className="workspace-save"><input aria-label="Workspace name" placeholder="e.g. School" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} /><button disabled={!workspaceName.trim()} onClick={() => { s.saveWorkspace(workspaceName); setWorkspaceName(""); }}><Save size={14} /> Save</button></div>
              {s.workspaces.slice(0, 4).map((w) => <div className="workspace-row" key={w.id}><span>{w.name}<small>{w.windows.length} apps · Desktop {w.desktop + 1}</small></span><button onClick={() => s.restoreWorkspace(w.id)}>Open</button><button aria-label={"Delete " + w.name} onClick={() => s.deleteWorkspace(w.id)}><Trash2 size={14} /></button></div>)}
            </div>
            <div className="system-status">
              {online ? <Wifi size={16} /> : <WifiOff size={16} />} Browser{" "}
              {online ? "online" : "offline"}
              <span className="spacer" />
              <HardDrive size={15} /> Local storage
            </div>
            <button
              className="plain-link"
              onClick={() => {
                s.open("settings");
                setPanel(null);
              }}
            >
              Open all settings <ChevronRight size={14} />
            </button>
          </section>
        )}
        {panel === "today" && <TodayPanel close={() => setPanel(null)} />}
        {panel === "notifications" && (
          <NotificationCentre close={() => setPanel(null)} />
        )}
        {panel === "windows" && (
          <section
            className="window-menu floating-panel"
            aria-label="Window layouts"
          >
            <strong>Window layouts</strong>
            {(["left", "right", "max", "center"] as const).map((side, i) => (
              <button
                key={side}
                disabled={!focused}
                onClick={() => {
                  if (focused)
                    s.patchWindow(
                      focused.id,
                      tileWindow(side, innerWidth, innerHeight, s.settings),
                    );
                  setPanel(null);
                }}
              >
                <span className={"tile-glyph tile-" + side} />
                <span>
                  {
                    [
                      "Tile left",
                      "Tile right",
                      "Fill workspace",
                      "Centre window",
                    ][i]
                  }
                </span>
              </button>
            ))}
            <hr />
            <button
              onClick={() => {
                setPanel(null);
                setOverview(true);
              }}
            >
              <Layers size={16} /> All workspaces
            </button>
          </section>
        )}
        {panel === "launcher" && (
          <section
            className="launcher floating-panel"
            aria-label="Applications"
          >
            <div className="launcher-header">
              <div>
                <span className="eyebrow">EVERYTHING, IN ONE PLACE</span>
                <h2>Your applications</h2>
              </div>
              <button
                aria-label="Close launcher"
                onClick={() => setPanel(null)}
              >
                <X size={19} />
              </button>
            </div>
            <label className="search-field">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Find an application"
                value={launcherQ}
                onChange={(e) => setLauncherQ(e.target.value)}
              />
            </label>
            <div className="launcher-grid">
              {experience.websites
                .filter((a) =>
                  a.name.toLowerCase().includes(launcherQ.toLowerCase()),
                )
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      window.open(a.url, "_blank", "noopener,noreferrer");
                      setPanel(null);
                    }}
                  >
                    <span className="website-app-icon">
                      <Globe size={26} />
                    </span>
                    <strong>{a.name}</strong>
                    <small>Website app</small>
                  </button>
                ))}
              {apps
                .filter(
                  (a) =>
                    s.installed.includes(a.id) &&
                    a.name.toLowerCase().includes(launcherQ.toLowerCase()),
                )
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      s.open(a.id);
                      setPanel(null);
                    }}
                  >
                    <AppIcon id={a.id} size={52} />
                    <strong>{a.name}</strong>
                    <small>{a.category}</small>
                  </button>
                ))}
            </div>
            <footer>
              <span>
                {s.installed.length + experience.websites.length} apps in your
                workspace
              </span>
              <button
                onClick={() => {
                  s.open("store");
                  setPanel(null);
                }}
              >
                Explore PixelStore <ChevronRight size={14} />
              </button>
            </footer>
          </section>
        )}
        {panel === "search" && <Palette close={() => setPanel(null)} />}
        {context && (
          <div
            className="context-menu floating-panel"
            style={{ left: context.x, top: context.y }}
            onPointerLeave={() => {}}
          >
            {context.app ? (
              <>
                <strong>{appById(context.app).name}</strong>
                <button
                  onClick={() => {
                    s.open(context.app!, undefined, true);
                    setContext(null);
                  }}
                >
                  Open new window
                </button>
                <button
                  onClick={() => {
                    useOS.setState({
                      dock: s.dock.includes(context.app!)
                        ? s.dock.filter((a) => a !== context.app)
                        : [...s.dock, context.app!],
                    });
                    setContext(null);
                  }}
                >
                  {s.dock.includes(context.app)
                    ? "Unpin from dock"
                    : "Pin to dock"}
                </button>
                <button
                  onClick={() => {
                    s.windows
                      .filter((w) => w.app === context.app)
                      .forEach((w) => s.close(w.id));
                    setContext(null);
                  }}
                >
                  Close app windows
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setSelected([]);
                    setContext(null);
                    s.notify(
                      "Desktop refreshed",
                      "Your saved arrangement is up to date.",
                    );
                  }}
                >
                  <RefreshCw size={15} />
                  Refresh desktop
                </button>
                <button
                  onClick={() => {
                    s.addFile({
                      name:
                        "New folder " +
                        new Date().toLocaleTimeString().replaceAll(":", "-"),
                      parent: null,
                      kind: "folder",
                    });
                    s.open("files");
                    setContext(null);
                  }}
                >
                  <FolderPlus size={15} />
                  New folder
                </button>
                <button
                  onClick={() => {
                    s.open("wallpapers");
                    setContext(null);
                  }}
                >
                  <Image size={15} />
                  Change wallpaper
                </button>
                <button
                  onClick={() => {
                    useOS.setState({ icons: {} });
                    setContext(null);
                  }}
                >
                  <Grid2X2 size={15} />
                  Arrange icons
                </button>
                <button
                  onClick={() => {
                    s.pref({ widgets: !s.settings.widgets });
                    setContext(null);
                  }}
                >
                  {s.settings.widgets && <Check size={15} />}Desktop widgets
                </button>
                <hr />
                <button
                  onClick={() => {
                    setOverview(true);
                    setContext(null);
                  }}
                >
                  <Layers size={15} />
                  Show workspaces
                </button>
              </>
            )}
          </div>
        )}
        {toast && s.notices.find((n) => n.id === toast) && (
          <NotificationBanner
            notice={s.notices.find((n) => n.id === toast)!}
            onDismiss={() => setToast(null)}
            onOpen={() => {
              const n = s.notices.find((n) => n.id === toast);
              if (n) {
                markRead(n.id);
                if (n.action) s.open(n.action);
                else setPanel("notifications");
              }
              setToast(null);
            }}
          />
        )}
        {boot && (
          <div
            className="boot-screen"
            onClick={() => {
              setBoot(false);
              sessionStorage.setItem("pixelos-booted", "1");
            }}
          >
            <div className="pixel-assembly" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} style={{ animationDelay: i * 35 + "ms" }} />
              ))}
            </div>
            <h1>
              pixel<span>os</span>
            </h1>
            <p>One account. Every app. Everything connected.</p>
            <div className="boot-progress">
              <span />
            </div>
            <small>Click anywhere to begin</small>
          </div>
        )}
      </div>
      <PixelAssistant blocked={locked || boot} />
    </>
  );
}
