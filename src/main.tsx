import React from "react";
import { createRoot } from "react-dom/client";
import Shell from "./Shell";
import Entrance, { entranceKey } from "./Entrance";
import CinematicBoot from "./CinematicBoot";
import { readWorkspaceLock, lockStorageKey } from "./core/workspaceLock";
import { WorkspaceLockScreen } from "./core/LockControls";
import { initSystemSounds } from "./core/systemSounds";
import { InstallProvider } from "./install/InstallProvider";
import { useOS, recoveredCorruptData } from "./core/store";
import { ErrorBoundary } from "./core/ErrorBoundary";
import { apps } from "./core/registry";
import "./style.css";
import "./pixelui.css";
import "./desktop41.css";
import "./entrance.css";
const Desktop = React.lazy(() => import("./desktop/Desktop"));
async function start() {
  await useOS.persist.rehydrate();
  initSystemSounds();
  const s = useOS.getState();
  const launch =
    new URLSearchParams(location.search).get("app") ||
    location.hash.match(/^#app=([a-z]+)/)?.[1];
  if (launch && apps.some((app) => app.id === launch))
    s.open(launch as import("./core/types").AppId);
  const params = new URLSearchParams(location.search);
  // Direct app, install and explicit layout links retain their existing behaviour.
  const initialLock = readWorkspaceLock();
  const desktop = !launch && !params.has("install") && !params.has("view") && !params.has("welcome");
  const showEntrance = !desktop &&
    !initialLock &&
    (params.get("welcome") === "1" ||
      (!launch &&
        !params.has("install") &&
        (!params.has("view") || params.get("view") === "classic") &&
        !localStorage.getItem(entranceKey)));
  const playMotion = () =>
    useOS.getState().settings.motion &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Monolith replaces the legacy session-only boot screen on every document load.
  sessionStorage.setItem("pixelos-booted", "1");
  if (initialLock && params.get("welcome") === "1") {
    const url = new URL(location.href);
    url.searchParams.delete("welcome");
    history.replaceState(history.state, "", url);
  }
  if (
    !desktop && !showEntrance &&
    !useOS.getState().windows.length &&
    !localStorage.getItem("pixelos-welcomed")
  ) {
    s.open("welcome");
    localStorage.setItem("pixelos-welcomed", "1");
  }
  function Workspace() {
    const [entrance, setEntrance] = React.useState(showEntrance);
    const [cinematic, setCinematic] = React.useState(
      () => !desktop && !showEntrance && playMotion(),
    );
    const [locked, setLocked] = React.useState(!!initialLock);
    const [lockEpoch, setLockEpoch] = React.useState(0);
    const [workspaceMounted, setWorkspaceMounted] = React.useState(
      !showEntrance && !initialLock,
    );
    const lock = () => setLocked(true);
    React.useEffect(() => {
      const changed = (e: StorageEvent) => {
        if (e.key === lockStorageKey) {
          setLockEpoch((n) => n + 1);
          if (readWorkspaceLock()) {
            setEntrance(false);
            setLocked(true);
          }
        }
      };
      const lockDesktop = () => {
        if (desktop && readWorkspaceLock()) setLocked(true);
      };
      window.addEventListener("pixelos-lock", lockDesktop);
      window.addEventListener("storage", changed);
      return () => {
        window.removeEventListener("storage", changed);
        window.removeEventListener("pixelos-lock", lockDesktop);
      };
    }, []);
    const unlock = () => {
      setWorkspaceMounted(true);
      setLocked(false);
    };
    return entrance ? (
      <Entrance
        onEnter={(destination) => {
          localStorage.setItem(entranceKey, "1");
          localStorage.setItem("pixelos-welcomed", "1");
          sessionStorage.setItem("pixelos-booted", "1");
          if (params.get("welcome") === "1") {
            const url = new URL(location.href);
            url.searchParams.delete("welcome");
            history.replaceState(history.state, "", url);
          }
          if (destination === "account") {
            useOS.getState().open("pixelid");
            const accountWindow = useOS
              .getState()
              .windows.filter((w) => w.app === "pixelid")
              .sort((a, b) => b.z - a.z)[0];
            if (accountWindow)
              sessionStorage.setItem("pixelos-phone-active", accountWindow.id);
          }
          setCinematic(playMotion());
          setWorkspaceMounted(true);
          setEntrance(false);
        }}
      />
    ) : (
      <>
        {workspaceMounted && (
          <div
            data-testid="workspace-shell"
            hidden={locked}
            inert={cinematic || locked}
            aria-hidden={cinematic || locked || undefined}
          >
            {desktop ? (
              <React.Suspense fallback={<div role="status">Loading PixelOS…</div>}>
                <Desktop />
              </React.Suspense>
            ) : <Shell locked={locked} onLock={lock} />}
          </div>
        )}
        {locked && (
          <div inert={cinematic} aria-hidden={cinematic || undefined}>
            <WorkspaceLockScreen
              key={lockEpoch}
              onUnlock={unlock}
              active={!cinematic}
            />
          </div>
        )}
        {cinematic && <CinematicBoot onFinish={() => setCinematic(false)} />}
      </>
    );
  }
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <ErrorBoundary>
        <InstallProvider>
          <Workspace />
        </InstallProvider>
      </ErrorBoundary>
    </React.StrictMode>,
  );
  if (recoveredCorruptData)
    s.notify(
      "Workspace recovered",
      "Invalid local data was preserved for recovery. Export it from Settings → Storage.",
      "settings",
    );
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        if (reg.waiting)
          dispatchEvent(
            new CustomEvent("pixelos-update", { detail: reg.waiting }),
          );
        reg.addEventListener("updatefound", () =>
          reg.installing?.addEventListener("statechange", () => {
            if (reg.waiting && navigator.serviceWorker.controller)
              dispatchEvent(
                new CustomEvent("pixelos-update", { detail: reg.waiting }),
              );
          }),
        );
      })
      .catch(() =>
        useOS
          .getState()
          .notify(
            "Offline setup unavailable",
            "This browser could not register the offline worker.",
          ),
      );
  }
}
void start();
