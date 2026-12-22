import React from "react";
import { createRoot } from "react-dom/client";
import Shell from "./Shell";
import { initSystemSounds } from "./core/systemSounds";
import { InstallProvider } from "./install/InstallProvider";
import { useOS, recoveredCorruptData } from "./core/store";
import { ErrorBoundary } from "./core/ErrorBoundary";
import { apps } from "./core/registry";
import "./style.css";
import "./pixelui.css";
import "./desktop41.css";
async function start() {
  await useOS.persist.rehydrate();
  initSystemSounds();
  const s = useOS.getState();
  const launch =
    new URLSearchParams(location.search).get("app") ||
    location.hash.match(/^#app=([a-z]+)/)?.[1];
  if (launch && apps.some((app) => app.id === launch))
    s.open(launch as import("./core/types").AppId);
  if (
    !useOS.getState().windows.length &&
    !localStorage.getItem("pixelos-welcomed")
  ) {
    s.open("welcome");
    localStorage.setItem("pixelos-welcomed", "1");
  }
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <ErrorBoundary>
        <InstallProvider>
          <Shell />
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
