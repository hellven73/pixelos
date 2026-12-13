import { useEffect, useRef, useState } from "react";
import {
  Gamepad2,
  ArrowUpRight,
  MonitorPlay,
  Fullscreen,
  Keyboard,
} from "lucide-react";
import { useOS } from "../core/store";
import { ecosystemUrls } from "../core/links";
export default function Console() {
  const s = useOS();
  const root = useRef<HTMLDivElement>(null);
  const [pad, setPad] = useState("");
  const [active, setActive] = useState(0);
  const actions = useRef<HTMLButtonElement[]>([]);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => {
    let id = 0;
    let last = 0;
    const tick = (now: number) => {
      const p = Array.from(navigator.getGamepads?.() || []).find(Boolean);
      setPad(p?.id || "");
      if (
        p &&
        now - last > 240 &&
        root.current &&
        root.current.getClientRects().length > 0 &&
        getComputedStyle(root.current).visibility !== "hidden"
      ) {
        const left = p.buttons[14]?.pressed || p.axes[0] < -0.5;
        const right = p.buttons[15]?.pressed || p.axes[0] > 0.5;
        if (left || right) {
          const v = (activeRef.current + (right ? 1 : -1) + 3) % 3;
          setActive(v);
          actions.current[v]?.focus();
          last = now;
        }
        if (p.buttons[0]?.pressed) {
          actions.current[activeRef.current]?.click();
          last = now;
        }
        if (p.buttons[1]?.pressed) {
          setEmbedded(false);
          last = now;
        }
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="console-app" ref={root}>
      <header>
        <strong>
          <Gamepad2 size={22} />
          PIXEL X
        </strong>
        <span>{pad ? "Controller connected" : "Keyboard / touch"}</span>
        <button
          aria-label="Toggle console fullscreen"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else
              void root.current
                ?.requestFullscreen()
                .catch(() =>
                  s.notify(
                    "Fullscreen unavailable",
                    "Use your browser fullscreen control.",
                  ),
                );
          }}
        >
          <Fullscreen size={17} />
        </button>
      </header>
      {embedded ? (
        <div className="console-play">
          <button onClick={() => setEmbedded(false)}>Return to console</button>
          <a
            href={ecosystemUrls.arcade}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open externally
            <ArrowUpRight size={14} />
          </a>
          <iframe
            title="PixelArcade console"
            src={ecosystemUrls.arcade}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            allow="fullscreen; gamepad"
          />
        </div>
      ) : (
        <>
          <main>
            <span className="eyebrow">YOUR NEXT ADVENTURE</span>
            <h1>
              Press play.
              <br />
              <span>Stay a while.</span>
            </h1>
            <p>Your PixelArcade library, on the big screen.</p>
            <div className="console-tiles">
              {[
                {
                  title: "Enter the arcade",
                  sub: "Play in PixelX",
                  icon: Gamepad2,
                  action: () => setEmbedded(true),
                },
                {
                  title: "Open PixelArcade",
                  sub: "Full browser compatibility",
                  icon: MonitorPlay,
                  action: () =>
                    window.open(
                      ecosystemUrls.arcade,
                      "_blank",
                      "noopener,noreferrer",
                    ),
                },
                {
                  title: "Your workspace",
                  sub: "Return to desktop",
                  icon: Keyboard,
                  action: () =>
                    s.windows
                      .filter((w) => w.app === "console")
                      .forEach((w) => s.patchWindow(w.id, { min: true })),
                },
              ].map((a, i) => (
                <button
                  key={a.title}
                  ref={(el) => {
                    if (el) actions.current[i] = el;
                  }}
                  className={active === i ? "selected" : ""}
                  onFocus={() => setActive(i)}
                  onClick={a.action}
                >
                  <a.icon size={38} />
                  <strong>{a.title}</strong>
                  <small>{a.sub}</small>
                </button>
              ))}
            </div>
          </main>
          <footer>
            <Gamepad2 size={16} />
            {pad
              ? "D-pad / left stick to move · A to select · B to return"
              : "Connect a controller and press a button, or use Tab and Enter."}
            <span>
              Favourites, recent games and any supported scores stay in
              PixelArcade.
            </span>
          </footer>
        </>
      )}
    </div>
  );
}
