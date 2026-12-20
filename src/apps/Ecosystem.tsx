import { useState, useEffect, useRef } from "react";
import { ExternalLink, RotateCw, Expand, Shield, WifiOff } from "lucide-react";
import { appById } from "../core/registry";
import type { AppId } from "../core/types";
import { ecosystemUrls as urls } from "../core/links";
export default function Ecosystem({ app }: { app: AppId }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (app !== "mail") return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== new URL(urls.mail!).origin || event.source !== frame.current?.contentWindow || event.data?.type !== "pixelmail:badge" || !Number.isInteger(event.data.unread) || event.data.unread < 0) return;
      dispatchEvent(new CustomEvent("pixelos-mail-badge", {detail: Math.min(event.data.unread,999)}));
    };
    addEventListener("message", receive);
    return () => {removeEventListener("message",receive);dispatchEvent(new CustomEvent("pixelos-mail-badge", {detail:0}));};
  }, [app]);
  const [revision, setRevision] = useState(0);
  const url = urls[app]!;
  const a = appById(app);
  return (
    <div className={"ecosystem-app" + (app === "maps" ? " maps-embed" : "")}>
      <div className="app-toolbar" style={app === "maps" ? { minHeight: 34, height: 34, flexShrink: 0 } : undefined}>
        {app !== "maps" && <><a.icon size={17} />
        <strong>{a.name}</strong></>}
        <span className="spacer" />
        <button
          title="Reload connected application"
          onClick={() => setRevision((v) => v + 1)}
        >
          <RotateCw size={16} />
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} />
          {app === "maps" ? "Open standalone" : "Open externally"}
        </a>
      </div>
      {app !== "maps" && <div className="embed-notice">
        <Shield size={14} />
        <span>
          {app === "trip"
            ? "PixelTrip · guest trip planning. AI, routing and cloud storage depend on connected services. Open externally for PixelID sign-in."
            : app === "study"
            ? "PixelStudy · reading, practice papers and your library. No sign-in required; progress saves on this device."
            : app === "mail"
            ? "Original PixelMail · internal messages only · separate PixelMail account."
            : app === "ai"
              ? "Original PixelAI models, history and capabilities · availability depends on the original service."
              : "Original PixelArcade library · favourites and recent games are managed by PixelArcade."}{" "}
          {app === "study" ? "Open externally for a full-screen study session." : "If embedding or sign-in is blocked, open externally."}
        </span>
      </div>}
      {navigator.onLine ? (
        <iframe
          ref={frame}
          key={revision}
          title={a.name + " integration"}
          src={app === "maps" ? url + "?embed=pixelos&v=103" : url}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
          allow={app === "maps" ? "fullscreen; autoplay; geolocation" : "fullscreen; autoplay"}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="empty">
          <WifiOff size={36} />
          <h3>This app needs a connection.</h3>
          <p>Your local PixelOS apps are still available.</p>
        </div>
      )}
    </div>
  );
}
