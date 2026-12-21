import { UserRound } from "lucide-react";
import { AssistantTrigger } from "../core/PixelAssistant";
import { useExperience } from "../core/experience";
import { ActivityIsland } from "../core/Activity";
import { InstallButton } from "../install/InstallProvider";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Search,
  SlidersHorizontal,
  Bell,
  Wifi,
  WifiOff,
  Battery,
  Command,
  Focus,
  Moon,
  Sun,
  Layers,
  Grid2X2,
  Home,
  ChevronLeft,
  X,
  Volume2,
  Lock,
  Check,
  Settings,
  RefreshCw,
  Globe,
  ExternalLink,
} from "lucide-react";
import { useOS } from "../core/store";
import { apps, appById } from "../core/registry";
import { AppIcon } from "../core/Icon";
import { Application } from "../apps";
import { Palette } from "../core/Palette";
import type { AppId, Win } from "../core/types";
import { pageOf } from "./layout";
import { spring, cancelMotion, swipeDestination } from "./motion";
import "./phone.css";
import { swipeDirection } from "./gestures";
import { SheetGrabber, SwipeCard } from "./GestureSurfaces";
type Props = {
  clock: Date;
  online: boolean;
  battery: number | null;
  boot: boolean;
  finishBoot: () => void;
  locked: boolean;
  lock: () => void;
  unlock: () => void;
  update: ServiceWorker | null;
};
export default function PhoneShell({
  clock,
  online,
  battery,
  boot,
  finishBoot,
  locked,
  lock,
  unlock,
  update,
}: Props) {
  const s = useOS();
  const experience = useExperience();
  const [active, setActive] = useState<string | null>(
    () =>
      sessionStorage.getItem("pixelos-phone-active") ||
      (new URLSearchParams(location.search).has("app") ||
      location.hash.startsWith("#app=")
        ? [...useOS.getState().windows].sort((a, b) => b.z - a.z)[0]?.id || null
        : null),
  );
  const [page, setPage] = useState(0);
  const [panel, setPanel] = useState<
    "control" | "notifications" | "library" | "search" | "recent" | null
  >(null);
  const [query, setQuery] = useState("");
  const [viewport, setViewport] = useState(() => ({
    height: visualViewport?.height || innerHeight,
    keyboard: false,
  }));
  const gesture = useRef({
    x: 0,
    y: 0,
    swiped: false,
    dx: 0,
    velocity: 0,
    lastX: 0,
    lastTime: 0,
    origin: 0,
  });
  const homeTrack = useRef<HTMLDivElement>(null);
  const homeElement = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    homeTrack.current?.style.setProperty("--home-drag", "0px");
  }, [page]);
  useEffect(
    () => () => {
      if (homeTrack.current) cancelMotion(homeTrack.current);
      if (homeElement.current) cancelMotion(homeElement.current);
    },
    [],
  );
  const statusGesture = useRef({ x: 0, y: 0 });
  const edgeGesture = useRef({ x: 0, y: 0 });
  const lockGesture = useRef({ x: 0, y: 0 });
  const navGesture = useRef({ y: 0, swiped: false });
  const current = s.windows.find((w) => w.id === active);
  const sorted = [...s.windows].sort((a, b) => b.z - a.z);
  const homeApps = apps.filter(
    (a) => s.installed.includes(a.id) && a.id !== "welcome",
  );
  const homePage = pageOf(homeApps, page, viewport.height < 800 ? 8 : 12);
  useEffect(() => {
    if (page >= homePage.count) setPage(homePage.count - 1);
  }, [homePage.count, page]);
  const dock = (["browser", "notes", "arcade", "mail"] as AppId[]).filter((a) =>
    s.installed.includes(a),
  );
  const recentNotice = s.notices[0];
  const [banner, setBanner] = useState<string | null>(null);
  useEffect(() => {
    if (active) sessionStorage.setItem("pixelos-phone-active", active);
    else sessionStorage.removeItem("pixelos-phone-active");
  }, [active]);
  useEffect(() => {
    const resize = () =>
      setViewport({
        height: visualViewport?.height || innerHeight,
        keyboard: innerHeight - (visualViewport?.height || innerHeight) > 150,
      });
    visualViewport?.addEventListener("resize", resize);
    addEventListener("resize", resize);
    return () => {
      visualViewport?.removeEventListener("resize", resize);
      removeEventListener("resize", resize);
    };
  }, []);
  useEffect(() => {
    const search = () => setPanel("search");
    addEventListener("pixelos-search", search);
    return () => removeEventListener("pixelos-search", search);
  }, []);
  useEffect(() => {
    if (recentNotice && s.settings.notifications && !s.settings.dnd) {
      setBanner(recentNotice.id);
      const t = setTimeout(() => setBanner(null), 4500);
      return () => clearTimeout(t);
    }
  }, [recentNotice?.id]);
  function open(id: AppId) {
    const existing = sorted.find((w) => w.app === id);
    if (existing) {
      s.patchWindow(existing.id, { min: false });
      s.focus(existing.id);
      setActive(existing.id);
    } else {
      s.open(id);
      const win = [...useOS.getState().windows]
        .sort((a, b) => b.z - a.z)
        .find((w) => w.app === id);
      if (win) setActive(win.id);
    }
    setPanel(null);
  }
  useEffect(() => {
    const activate = (e: Event) => {
      setActive((e as CustomEvent<string>).detail);
      setPanel(null);
    };
    addEventListener("pixelos-activate", activate);
    return () => removeEventListener("pixelos-activate", activate);
  }, []);
  const goHome = () => {
    setActive(null);
    setPage(0);
    setPanel(null);
  };
  function chooseWindow(win: Win) {
    s.patchWindow(win.id, { min: false });
    s.focus(win.id);
    setActive(win.id);
    setPanel(null);
  }
  function startNav(e: ReactPointerEvent<HTMLButtonElement>) {
    navGesture.current = { y: e.clientY, swiped: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function endNav(e: ReactPointerEvent<HTMLButtonElement>) {
    if (navGesture.current.y - e.clientY > 35) {
      navGesture.current.swiped = true;
      setPanel("recent");
    }
  }
  function summary(win: Win) {
    switch (win.app) {
      case "files":
        return `${s.files.filter((f) => !f.trash).length} items in your workspace`;
      case "notes":
        return `${s.notes.length} notes · ${s.notes[0]?.title || "A fresh page"}`;
      case "tasks":
        return `${s.tasks.filter((t) => !t.done).length} things left to do`;
      case "calendar":
        return `${s.events.length} moments planned`;
      default:
        return appById(win.app).offline
          ? "Ready whenever you are."
          : "Connected through GitHub Pages.";
    }
  }
  const rootStyle = {
    "--brightness": experience.brightness / 100,
    "--accent": s.settings.accent,
    "--blur": s.settings.blur + "px",
    "--opacity": s.settings.transparency / 100,
    "--phone-height": viewport.height + "px",
  } as React.CSSProperties;
  return (
    <div
      data-testid="desktop"
      className={`pixelos phone-os theme-${s.settings.theme} wallpaper-${s.settings.wallpaper} ${current ? "phone-in-app" : ""} ${current?.app === "maps" && !panel ? "phone-maps-active" : ""} ${!s.settings.motion ? "reduce-motion" : ""} ${viewport.keyboard ? "keyboard-open" : ""} ${viewport.height < 640 ? "compact-home" : ""}`}
      style={rootStyle}
    >
      <div
        className="wallpaper"
        style={
          s.settings.wallpaper === "custom"
            ? { backgroundImage: `url(${s.settings.customWallpaper})` }
            : undefined
        }
      />
      <div className="wallpaper-grain" />
      <ActivityIsland />
      <header
        className="phone-statusbar"
        onPointerDown={(e) => {
          statusGesture.current = { x: e.clientX, y: e.clientY };
          if (!(e.target as HTMLElement).closest("button"))
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (
            e.buttons === 1 &&
            Math.abs(e.clientY - statusGesture.current.y) > 10
          )
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (
            e.currentTarget.hasPointerCapture(e.pointerId) &&
            swipeDirection(
              statusGesture.current,
              { x: e.clientX, y: e.clientY },
              40,
            ) === "down"
          ) {
            const rect = e.currentTarget.getBoundingClientRect();
            setPanel(
              e.clientX - rect.left > rect.width / 2
                ? "control"
                : "notifications",
            );
          }
        }}
      >
        <span
          className="phone-status-time"
          title="Swipe down for notifications"
        >
          {clock.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}
        </span>
        <span className="phone-status-brand">
          <Command size={12} />
          pixelos
        </span>
        <div>
          <span
            role="img"
            aria-label={online ? "Browser online" : "Browser offline"}
          >
            {online ? <Wifi size={15} /> : <WifiOff size={15} />}
          </span>
          {battery !== null && (
            <span className="phone-battery">
              <Battery size={19} />
              <small>{battery}%</small>
            </span>
          )}
          <AssistantTrigger />
          <button
            aria-label="Control centre"
            onClick={() => setPanel("control")}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </header>
      <main
        ref={homeElement}
        className="phone-home"
        hidden={!!current}
        aria-label="Phone home screen"
        inert={!!panel}
        onPointerDown={(e) => {
          const now = performance.now();
          if (homeTrack.current) cancelMotion(homeTrack.current);
          gesture.current = {
            x: e.clientX,
            y: e.clientY,
            swiped: false,
            dx: 0,
            velocity: 0,
            lastX: e.clientX,
            lastTime: now,
            origin:
              parseFloat(
                homeTrack.current?.style.getPropertyValue("--home-drag") || "0",
              ) || 0,
          };
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const g = gesture.current,
            dx = e.clientX - g.x,
            dy = e.clientY - g.y,
            now = performance.now();
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) {
            g.swiped = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (!g.swiped) return;
          g.velocity = (e.clientX - g.lastX) / Math.max(1, now - g.lastTime);
          g.lastX = e.clientX;
          g.lastTime = now;
          if (Math.abs(dx) > Math.abs(dy) * 1.2) {
            g.dx =
              g.origin +
              ((page === 0 && dx > 0) || (page === homePage.count - 1 && dx < 0)
                ? dx * 0.28
                : dx);
            homeTrack.current?.style.setProperty("--home-drag", g.dx + "px");
          } else if (dy < 0)
            e.currentTarget.style.setProperty(
              "--home-pull",
              Math.max(-45, dy * 0.16) + "px",
            );
        }}
        onPointerUp={(e) => {
          const g = gesture.current,
            dy = e.clientY - g.y,
            dir = swipeDirection(g, { x: e.clientX, y: e.clientY }, 30),
            track = homeTrack.current;
          if ((dir === "left" || dir === "right") && track) {
            const v = performance.now() - g.lastTime > 100 ? 0 : g.velocity,
              next = swipeDestination(
                page,
                homePage.count,
                g.dx,
                v,
                track.clientWidth,
              );
            spring(
              track,
              g.dx,
              -(next - page) * track.clientWidth,
              (value) => track.style.setProperty("--home-drag", value + "px"),
              () => {
                if (next !== page) setPage(next);
              },
              s.settings.motion,
              v * 1000,
            );
          } else {
            if (track)
              spring(
                track,
                g.dx,
                0,
                (value) => track.style.setProperty("--home-drag", value + "px"),
                undefined,
                s.settings.motion,
              );
            if (dir === "up" && dy < -55) setPanel("library");
            else if (dir === "down" && dy > 55) setPanel("notifications");
          }
          const el = e.currentTarget,
            pull = parseFloat(el.style.getPropertyValue("--home-pull")) || 0;
          spring(
            el,
            pull,
            0,
            (value) => el.style.setProperty("--home-pull", value + "px"),
            undefined,
            s.settings.motion,
          );
        }}
        onPointerCancel={(e) => {
          gesture.current.swiped = false;
          const track = homeTrack.current;
          if (track)
            spring(
              track,
              gesture.current.dx,
              0,
              (value) => track.style.setProperty("--home-drag", value + "px"),
              undefined,
              s.settings.motion,
            );
          e.currentTarget.style.setProperty("--home-pull", "0px");
        }}
        onClickCapture={(e) => {
          if (gesture.current.swiped) {
            e.stopPropagation();
            gesture.current.swiped = false;
          }
        }}
      >
        <section className="phone-home-heading">
          <div>
            <span className="eyebrow">YOUR WORLD. IN YOUR HANDS.</span>
            <h1>
              {clock.getHours() < 12
                ? "Good morning."
                : clock.getHours() < 18
                  ? "Good afternoon."
                  : "Good evening."}
            </h1>
          </div>
          <button
            className="phone-notification-button"
            aria-label="Notification centre"
            onClick={() => setPanel("notifications")}
          >
            <Bell size={20} />
            {s.notices.length > 0 && <span>{s.notices.length}</span>}
          </button>
        </section>
        {s.settings.widgets && (
          <section className="phone-widgets">
            <button
              className="phone-clock-widget"
              onClick={() => open("calendar")}
            >
              <span>
                {clock.toLocaleDateString(undefined, { weekday: "long" })}
              </span>
              <strong>
                {clock.toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
              </strong>
              <small>
                {clock.toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                })}
              </small>
            </button>
            <button
              className={"phone-focus-widget " + (s.settings.dnd ? "on" : "")}
              onClick={() => s.pref({ dnd: !s.settings.dnd })}
            >
              <span>
                <Focus size={22} />
                <i className={"mini-switch " + (s.settings.dnd ? "on" : "")} />
              </span>
              <strong>
                {s.settings.dnd ? "In your own world." : "A little headspace."}
              </strong>
              <small>Focus {s.settings.dnd ? "on" : "off"}</small>
            </button>
          </section>
        )}
        <div className="phone-home-pages">
          <div
            className="phone-home-track"
            ref={homeTrack}
            style={{ "--home-page": page } as React.CSSProperties}
          >
            {Array.from({ length: homePage.count }, (_, n) => (
              <div
                key={n}
                className="phone-app-grid"
                aria-label={
                  n === page
                    ? "Home applications"
                    : `Home applications page ${n + 1}`
                }
                aria-hidden={n !== page}
                inert={n !== page}
              >
                {pageOf(homeApps, n, viewport.height < 800 ? 8 : 12).items.map(
                  (a) => (
                    <button
                      key={a.id}
                      aria-label={"Open " + a.name}
                      onClick={() => open(a.id)}
                    >
                      <AppIcon id={a.id} size={54} />
                      <span>{a.short}</span>
                    </button>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
        <div
          className="phone-page-controls"
          title="Swipe left or right to change home screen"
        >
          {Array.from({ length: homePage.count }, (_, n) => (
            <button
              key={n}
              aria-label={"Home screen page " + (n + 1)}
              aria-current={n === homePage.page}
              onClick={() => {
                const track = homeTrack.current;
                if (!track || n === page) return;
                spring(
                  track,
                  0,
                  -(n - page) * track.clientWidth,
                  (value) =>
                    track.style.setProperty("--home-drag", value + "px"),
                  () => setPage(n),
                  s.settings.motion,
                );
              }}
            />
          ))}
        </div>
        <button
          className="phone-home-search"
          aria-label="Search"
          onClick={() => setPanel("search")}
        >
          <Search size={15} />
          Search your world
        </button>
        <nav className="phone-dock" aria-label="Phone dock">
          {dock.map((id) => (
            <button
              aria-label={"Launch " + appById(id).name}
              key={id}
              onClick={() => open(id)}
            >
              <AppIcon id={id} size={51} />
            </button>
          ))}
        </nav>
      </main>
      {s.windows.map((win) => (
        <section
          key={win.id}
          className={"phone-application" + (win.app === "maps" ? " phone-maps-window" : "")}
          inert={!!panel}
          hidden={win.id !== active || panel === "recent"}
          aria-label={appById(win.app).name + " window"}
        >
          <header className="phone-app-header">
            <button aria-label="Back to home" onClick={goHome}>
              <ChevronLeft size={19} />
              <span>Home</span>
            </button>
            <span className="phone-app-title">{appById(win.app).name}</span>
            {win.app === "maps" && <a className="phone-maps-external" href="https://hellven73.github.io/pixelmaps/" target="_blank" rel="noopener noreferrer" aria-label="Open PixelMaps standalone" title="Open PixelMaps standalone"><ExternalLink size={18} /></a>}
            <button
              aria-label={"Close " + appById(win.app).name}
              onClick={() => {
                s.close(win.id);
                goHome();
              }}
            >
              <X size={18} />
            </button>
          </header>
          <div
            className="phone-back-gesture-zone"
            aria-hidden="true"
            onPointerDown={(e) => {
              edgeGesture.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (
                swipeDirection(
                  edgeGesture.current,
                  { x: e.clientX, y: e.clientY },
                  65,
                ) === "right"
              )
                goHome();
            }}
          />
          <div className="phone-app-content">
            <Application win={win} />
          </div>
        </section>
      ))}
      <nav className="phone-navigation" aria-label="Phone navigation">
        <button
          aria-label="Recent apps"
          className={panel === "recent" ? "selected" : ""}
          onClick={() => setPanel(panel === "recent" ? null : "recent")}
        >
          <Layers size={19} />
        </button>
        <button
          className="phone-home-indicator"
          aria-label="Home"
          onPointerDown={startNav}
          onPointerUp={endNav}
          onClick={() => {
            if (!navGesture.current.swiped) goHome();
          }}
        >
          <span />
        </button>
        <button
          aria-label="App library"
          className={panel === "library" ? "selected" : ""}
          onClick={() => setPanel(panel === "library" ? null : "library")}
        >
          <Grid2X2 size={19} />
        </button>
      </nav>
      {panel && panel !== "search" && (
        <div className="phone-panel-backdrop" onClick={() => setPanel(null)} />
      )}
      {panel === "library" && (
        <section className="phone-sheet phone-library" aria-label="App library">
          <SheetGrabber dismiss={() => setPanel(null)} />
          <header>
            <div>
              <span className="eyebrow">ALL YOUR POSSIBILITIES</span>
              <h2>App library</h2>
            </div>
            <button
              aria-label="Close app library"
              onClick={() => setPanel(null)}
            >
              <X size={20} />
            </button>
          </header>
          <label className="search-field">
            <Search size={18} />
            <input
              autoFocus
              placeholder="Find an app"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="phone-library-grid">
            {experience.websites
              .filter((a) => a.name.toLowerCase().includes(query.toLowerCase()))
              .map((a) => (
                <button
                  key={a.id}
                  aria-label={"Open " + a.name}
                  onClick={() =>
                    window.open(a.url, "_blank", "noopener,noreferrer")
                  }
                >
                  <span className="website-app-icon">
                    <Globe size={25} />
                  </span>
                  <span>{a.name}</span>
                </button>
              ))}
            {apps
              .filter(
                (a) =>
                  s.installed.includes(a.id) &&
                  (a.name + " " + a.category)
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              )
              .map((a) => (
                <button
                  aria-label={"Open " + a.name}
                  key={a.id}
                  onClick={() => open(a.id)}
                >
                  <AppIcon id={a.id} size={49} />
                  <span>{a.short}</span>
                </button>
              ))}
          </div>
          {!apps.some(
            (a) =>
              s.installed.includes(a.id) &&
              (a.name + " " + a.category)
                .toLowerCase()
                .includes(query.toLowerCase()),
          ) && <p className="empty">No matching apps.</p>}
        </section>
      )}
      {panel === "recent" && (
        <section className="phone-recents" aria-label="Recent applications">
          <header>
            <h2>
              Pick up where
              <br />
              you left off.
            </h2>
            <button
              aria-label="Close recent apps"
              onClick={() => setPanel(null)}
            >
              <X size={22} />
            </button>
          </header>
          <div className="phone-recent-cards">
            {sorted.map((win) => (
              <SwipeCard
                key={win.id}
                onDismiss={() => {
                  s.close(win.id);
                  if (active === win.id) setActive(null);
                }}
              >
                <header>
                  <AppIcon id={win.app} size={27} />
                  <strong>{appById(win.app).short}</strong>
                  <button
                    aria-label={"Dismiss " + appById(win.app).name}
                    onClick={() => {
                      s.close(win.id);
                      if (active === win.id) setActive(null);
                    }}
                  >
                    <X size={16} />
                  </button>
                </header>
                <button
                  className="phone-recent-open"
                  onClick={() => chooseWindow(win)}
                >
                  <AppIcon id={win.app} size={65} />
                  <strong>{appById(win.app).name}</strong>
                  <p>{summary(win)}</p>
                  <span>Return to app</span>
                </button>
              </SwipeCard>
            ))}
            {!sorted.length && (
              <div className="empty">
                <Layers size={40} />
                <h3>A fresh start.</h3>
                <p>Your open apps will appear here.</p>
              </div>
            )}
          </div>
          <button className="phone-recents-home" onClick={goHome}>
            <Home size={17} />
            Back to home screen
          </button>
        </section>
      )}
      {panel === "control" && (
        <section
          className="phone-sheet phone-control"
          aria-label="Phone control centre"
        >
          <SheetGrabber dismiss={() => setPanel(null)} />
          <header>
            <div>
              <span className="eyebrow">A LITTLE MORE YOU</span>
              <h2>Control centre</h2>
            </div>
            <button
              aria-label="Close control centre"
              onClick={() => setPanel(null)}
            >
              <X size={20} />
            </button>
          </header>
          <InstallButton className="phone-install-banner" />
          <AssistantTrigger control onOpen={() => setPanel(null)} />
          {s.installed.includes("pixelid") && <button className="phone-control-row" onClick={() => open("pixelid")}><UserRound size={18} /> PixelID · private workspace backup <ChevronLeft size={14} /></button>}
          <div className="phone-control-grid">
            <button
              className={s.settings.theme === "light" ? "on" : ""}
              onClick={() =>
                s.pref({
                  theme: s.settings.theme === "light" ? "dark" : "light",
                })
              }
            >
              {s.settings.theme === "light" ? (
                <Sun size={25} />
              ) : (
                <Moon size={25} />
              )}
              <strong>Appearance</strong>
              <small>{s.settings.theme === "light" ? "Light" : "Dark"}</small>
            </button>
            <button
              className={s.settings.dnd ? "on" : ""}
              onClick={() => s.pref({ dnd: !s.settings.dnd })}
            >
              <Focus size={25} />
              <strong>Focus</strong>
              <small>{s.settings.dnd ? "On" : "Off"}</small>
            </button>
            <button
              className={s.settings.notifications ? "on" : ""}
              onClick={() =>
                s.pref({ notifications: !s.settings.notifications })
              }
            >
              <Bell size={25} />
              <strong>Notifications</strong>
              <small>
                {s.settings.notifications ? "Banners on" : "Banners off"}
              </small>
            </button>
            <button
              className={s.settings.motion ? "on" : ""}
              onClick={() => s.pref({ motion: !s.settings.motion })}
            >
              <Layers size={25} />
              <strong>Motion</strong>
              <small>{s.settings.motion ? "Fluid" : "Reduced"}</small>
            </button>
          </div>
          <label className="phone-volume">
            <Sun size={19} />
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
          <label className="phone-volume">
            <Volume2 size={19} />
            <span>PixelMusic volume</span>
            <input
              type="range"
              aria-label="PixelMusic volume"
              min="0"
              max="1"
              step=".01"
              value={s.settings.volume}
              onChange={(e) => s.pref({ volume: Number(e.target.value) })}
            />
          </label>
          <button
            className="phone-control-row"
            onClick={() => open("settings")}
          >
            <Settings size={19} />
            All settings
            <ChevronLeft size={16} />
          </button>
          <button
            className="phone-control-row"
            onClick={() => {
              lock();
              setPanel(null);
            }}
          >
            <Lock size={19} />
            Lock workspace
          </button>
          {update && (
            <button
              className="phone-control-row"
              onClick={() => {
                navigator.serviceWorker.addEventListener(
                  "controllerchange",
                  () => location.reload(),
                  { once: true },
                );
                update.postMessage("SKIP_WAITING");
              }}
            >
              <RefreshCw size={19} />
              Apply available update
            </button>
          )}
          <p className="phone-connection">
            Browser {online ? "online" : "offline"} · Local guest workspace
          </p>
        </section>
      )}
      {panel === "notifications" && (
        <section
          className="phone-sheet phone-notices"
          aria-label="Phone notification centre"
        >
          <SheetGrabber dismiss={() => setPanel(null)} />
          <header>
            <div>
              <span className="eyebrow">YOUR UPDATES</span>
              <h2>Notifications</h2>
            </div>
            <button
              aria-label="Close notifications"
              onClick={() => setPanel(null)}
            >
              <X size={20} />
            </button>
          </header>
          {s.notices.length > 0 && (
            <button
              className="plain-link"
              onClick={() => useOS.setState({ notices: [] })}
            >
              Clear all
            </button>
          )}
          {s.notices.map((n) => (
            <article key={n.id}>
              <header>
                <small>
                  {n.app} ·{" "}
                  {new Date(n.time).toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
                <button
                  aria-label="Dismiss notification"
                  onClick={() =>
                    useOS.setState({
                      notices: s.notices.filter((v) => v.id !== n.id),
                    })
                  }
                >
                  <X size={16} />
                </button>
              </header>
              <strong>{n.title}</strong>
              <p>{n.body}</p>
              {n.action && (
                <button className="plain-link" onClick={() => open(n.action!)}>
                  Open {appById(n.action).short}
                </button>
              )}
            </article>
          ))}
          {!s.notices.length && (
            <div className="empty">
              <Bell size={35} />
              <h3>All caught up.</h3>
              <p>A little peace and quiet.</p>
            </div>
          )}
        </section>
      )}
      {panel === "search" && (
        <Palette
          close={() => {
            const newest = [...useOS.getState().windows].sort(
              (a, b) => b.z - a.z,
            )[0];
            if (newest && newest.z > (sorted[0]?.z ?? 0)) setActive(newest.id);
            setPanel(null);
          }}
        />
      )}
      {banner && !panel && s.notices.find((n) => n.id === banner) && (
        <button
          className="phone-banner"
          onClick={() => {
            const n = s.notices.find((n) => n.id === banner);
            setBanner(null);
            if (n?.action) open(n.action);
            else setPanel("notifications");
          }}
        >
          <Bell size={19} />
          <span>
            <strong>{s.notices.find((n) => n.id === banner)!.title}</strong>
            <small>{s.notices.find((n) => n.id === banner)!.body}</small>
          </span>
          <X
            size={16}
            onClick={(e) => {
              e.stopPropagation();
              setBanner(null);
            }}
          />
        </button>
      )}
      {locked && (
        <div
          className={"phone-lock lock-font-" + experience.lockFont}
          onPointerDown={(e) => {
            lockGesture.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (
              swipeDirection(
                lockGesture.current,
                { x: e.clientX, y: e.clientY },
                55,
              ) === "up"
            )
              unlock();
          }}
        >
          <span className="phone-lock-date">
            {clock.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </span>
          <strong>
            {clock.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })}
          </strong>
          <Lock size={22} />
          <button onClick={unlock} className="phone-unlock">
            <span />
            <span>Swipe up to open your world</span>
          </button>
          <small>
            Visual privacy screen · guest data stays in this browser
          </small>
        </div>
      )}
      {boot && (
        <button
          className="boot-screen"
          aria-label="Skip PixelOS startup"
          onClick={finishBoot}
        >
          <div className="pixel-assembly" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ animationDelay: i * 35 + "ms" }} />
            ))}
          </div>
          <h1>
            pixel<span>os</span>
          </h1>
          <p>Your world. In your hands.</p>
          <div className="boot-progress">
            <span />
          </div>
          <small>Tap to begin</small>
        </button>
      )}
    </div>
  );
}

