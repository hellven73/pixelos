import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Minus,
  Maximize2,
  Minimize2,
  X,
  PanelLeftClose,
  PanelRightClose,
} from "lucide-react";
import { useOS } from "./store";
import { appById } from "./registry";
import type { Win } from "./types";
export function Window({
  win,
  children,
  overview,
}: {
  win: Win;
  children: ReactNode;
  overview: boolean;
}) {
  const s = useOS();
  const ref = useRef<HTMLElement>(null);
  const [snap, setSnap] = useState<"left" | "right" | "max" | null>(null);
  const a = appById(win.app);
  useLayoutEffect(() => {
    const target = document.querySelector(`.dock [data-dock-app="${win.app}"]`);
    if (!ref.current || !target) return;
    const icon = target.getBoundingClientRect();
    const cx = win.max ? innerWidth / 2 : win.x + win.w / 2;
    const cy = win.max ? (innerHeight + 38) / 2 : win.y + win.h / 2;
    ref.current.style.setProperty(
      "--dock-x",
      `${icon.x + icon.width / 2 - cx}px`,
    );
    ref.current.style.setProperty(
      "--dock-y",
      `${icon.y + icon.height / 2 - cy}px`,
    );
  }, [win.x, win.y, win.w, win.h, win.max, win.min, win.app]);
  if (!a) return null;
  function pointer(e: PointerEvent, edge = "move") {
    if (e.button !== 0) return;
    if (matchMedia("(max-width:700px)").matches) {
      const el = e.currentTarget as HTMLElement;
      const y = e.clientY;
      el.setPointerCapture(e.pointerId);
      const end = (p: globalThis.PointerEvent) => {
        if (p.clientY - y > 70) s.patchWindow(win.id, { min: true });
        el.removeEventListener("pointerup", end);
      };
      el.addEventListener("pointerup", end);
      return;
    }
    if (win.max) return;
    e.preventDefault();
    s.focus(win.id);
    const el = ref.current!;
    const start = { px: e.clientX, py: e.clientY };
    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);
    let patch = { x: win.x, y: win.y, w: win.w, h: win.h };
    let target: typeof snap = null;
    const move = (p: globalThis.PointerEvent) => {
      const dx = p.clientX - start.px,
        dy = p.clientY - start.py;
      if (edge === "move") {
        patch.x = Math.max(
          -win.w + 120,
          Math.min(innerWidth - 100, win.x + dx),
        );
        patch.y = Math.max(36, Math.min(innerHeight - 100, win.y + dy));
        target =
          p.clientY < 44
            ? "max"
            : p.clientX < 18
              ? "left"
              : p.clientX > innerWidth - 18
                ? "right"
                : null;
        setSnap(target);
      } else {
        if (edge.includes("e")) patch.w = Math.max(360, win.w + dx);
        if (edge.includes("s")) patch.h = Math.max(260, win.h + dy);
        if (edge.includes("w")) {
          patch.w = Math.max(360, win.w - dx);
          patch.x = win.x + win.w - patch.w;
        }
        if (edge.includes("n")) {
          patch.h = Math.max(260, win.h - dy);
          patch.y = Math.max(36, win.y + win.h - patch.h);
        }
      }
      Object.assign(el.style, {
        left: patch.x + "px",
        top: patch.y + "px",
        width: patch.w + "px",
        height: patch.h + "px",
        transition: "none",
      });
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      if (target === "max") s.patchWindow(win.id, { ...patch, max: true });
      else if (target)
        s.patchWindow(win.id, {
          x: target === "left" ? 8 : innerWidth / 2 + 4,
          y: 44,
          w: innerWidth / 2 - 12,
          h: innerHeight - 132,
        });
      else s.patchWindow(win.id, patch);
      el.style.transition = "";
      setSnap(null);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }
  return (
    <>
      {snap && <div className={"snap-preview " + snap} />}
      <section
        ref={ref}
        className={`os-window ${win.max ? "maximised" : ""} ${win.min ? "minimised" : ""} ${overview ? "overview-window" : ""}`}
        style={{
          left: win.x,
          top: win.y,
          width: win.w,
          height: win.h,
          zIndex: win.z + 10,
        }}
        onPointerDown={() => s.focus(win.id)}
        aria-label={a.name + " window"}
        data-window={win.id}
      >
        <header
          className="window-title"
          onPointerDown={(e) => {
            if (!(e.target as HTMLElement).closest("button")) pointer(e);
          }}
          onDoubleClick={() => s.patchWindow(win.id, { max: !win.max })}
        >
          <div className="window-app">
            <a.icon size={15} />
            <span>{a.name}</span>
          </div>
          <span className="window-state">
            {a.offline ? "LOCAL WORKSPACE" : "CONNECTED APP"}
          </span>
          <div className="window-controls">
            <button
              title="Snap left"
              aria-label={"Snap " + a.name + " left"}
              onClick={() =>
                s.patchWindow(win.id, {
                  max: false,
                  x: 8,
                  y: 44,
                  w: innerWidth / 2 - 12,
                  h: innerHeight - 132,
                })
              }
            >
              <PanelLeftClose size={13} />
            </button>
            <button
              title="Snap right"
              aria-label={"Snap " + a.name + " right"}
              onClick={() =>
                s.patchWindow(win.id, {
                  max: false,
                  x: innerWidth / 2 + 4,
                  y: 44,
                  w: innerWidth / 2 - 12,
                  h: innerHeight - 132,
                })
              }
            >
              <PanelRightClose size={13} />
            </button>
            <button
              aria-label={"Minimise " + a.name}
              onClick={() => s.patchWindow(win.id, { min: true })}
            >
              <Minus size={15} />
            </button>
            <button
              aria-label={"Maximise " + a.name}
              onClick={() => s.patchWindow(win.id, { max: !win.max })}
            >
              {win.max ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button
              className="close"
              aria-label={"Close " + a.name}
              onClick={() => s.close(win.id)}
            >
              <X size={16} />
            </button>
          </div>
        </header>
        <div className="window-content">{children}</div>
        <button
          className="mobile-home"
          aria-label="Return to desktop"
          onClick={() => s.patchWindow(win.id, { min: true })}
        >
          <span />
        </button>
        {!win.max &&
          ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((edge) => (
            <div
              key={edge}
              className={"resize-handle " + edge}
              onPointerDown={(e) => pointer(e, edge)}
            />
          ))}
      </section>
    </>
  );
}
