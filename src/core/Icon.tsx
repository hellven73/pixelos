import { useEffect, useState } from "react";
import { appById } from "./registry";
import type { AppId } from "./types";
import "./app-icons.css";

const publicAsset = (name: string) => new URL(name, document.baseURI).toString();

const appAssets: Partial<Record<AppId, string>> = {
  wallpapers: "app-wallpapers.svg",
  pixelchess: "app-pixelchess.svg",
  files: "app-files.svg",
  notes: "app-notes.svg",
  music: "app-music.svg",
  photos: "app-photos.svg",
  calendar: "app-calendar.svg",
  tasks: "app-tasks.svg",
  study: "app-study.svg",
  store: "app-store.svg",
  studio: "app-studio.svg",
  entertainment: "app-entertainment.svg",
  websites: "app-websites.svg",
  gamehub: "app-gamehub.svg",
  code: "app-code.svg",
  terminal: "app-terminal.svg",
  arcade: "app-arcade.svg",
  console: "app-console.svg",
  lens: "app-lens.svg",
  clock: "app-clock.svg",
};
export function AppIcon({ id, size = 46 }: { id: AppId; size?: number }) {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (id !== "mail") return;
    const listener = (e: Event) => setUnread((e as CustomEvent<number>).detail);
    addEventListener("pixelos-mail-badge", listener);
    return () => removeEventListener("pixelos-mail-badge", listener);
  }, [id]);
  const app = appById(id);
  if (!app) return null;
  return (
    <span
      className={"app-icon icon-" + id}
      style={
        {
          width: size,
          height: size,
          "--icon-color": app.color,
        } as React.CSSProperties
      }
    >
      {id === "mail" && unread > 0 && (
        <span className="mail-unread" aria-label={`${unread} unread messages`}>
          {unread > 99 ? "99+" : unread}
        </span>
      )}
      {appAssets[id] ? (
        <img src={publicAsset(appAssets[id]!)} alt="" width={size * 0.68} height={size * 0.68} />
      ) : id === "browser" ? (
        <img
          src={publicAsset("gx-icon.svg")}
          alt=""
          width={size * 0.85}
          height={size * 0.85}
        />
      ) : id === "ai" ? (
        <img src={publicAsset("openai-logo.svg")} alt="OpenAI logo" width={size * 0.68} height={size * 0.68} />
      ) : id === "tube" ? (
        <img src={publicAsset("brand-youtube.svg")} alt="YouTube logo" width={size * 0.72} height={size * 0.72} />
      ) : id === "chat" ? (
        <img src={publicAsset("brand-discord.svg")} alt="Discord logo" width={size * 0.72} height={size * 0.72} />
      ) : id === "mail" ? (
        <img src={publicAsset("brand-gmail.svg")} alt="Gmail logo" width={size * 0.72} height={size * 0.72} />
      ) : id === "maps" ? (
        <img src={publicAsset("brand-googlemaps.svg")} alt="Google Maps logo" width={size * 0.72} height={size * 0.72} />
      ) : (
        <app.icon
          size={size * 0.62}
          strokeWidth={2.35}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
