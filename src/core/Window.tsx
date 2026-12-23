import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  memo,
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
import { tileWindow, workArea } from "./windowLayout";
export const Window = memo(function Window({
  win,
  children,
  overview,
  focused,
}: {
  win: Win;
  children: ReactNode;
  overview: boolean;
  focused: boolean;
}) {
  const settings = useOS((s) => s.settings);
  const focus = useOS((s) => s.focus);
  const patchWindow = useOS((s) => s.patchWindow);
  const close = useOS((s) => s.close);
  const ref = useRef<HTMLElement>(null);
  const [snap, setSnap] = useState<"left" | "right" | "max" | null>(null);
  const a = appById(win.app);
  useLayoutEffect(() => {
    const target = document.querySelector(`.dock [data-dock-app="${win.app}"]`);
    if (!ref.current || !target) return;
    const icon = target.getBoundingClientRect();
    const bounds = ref.current.getBoundingClientRect();
    const cx = win.max ? bounds.x + bounds.width / 2 : win.x + win.w / 2;
    const cy = win.max ? bounds.y + bounds.height / 2 : win.y + win.h / 2;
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
  const area = workArea(innerWidth, innerHeight, settings);
  const tile = (side: "left" | "right" | "max") =>
    tileWindow(side, innerWidth, innerHeight, settings);
  function pointer(e: PointerEvent, edge = "move") {
    if (e.button !== 0) return;
    if (matchMedia("(max-width:700px)").matches) {
      const el = e.currentTarget as HTMLElement;
      const y = e.clientY;
      el.setPointerCapture(e.pointerId);
      const end = (p: globalThis.PointerEvent) => {
        if (p.clientY - y > 70) patchWindow(win.id, { min: true });
        el.removeEventListener("pointerup", end);
      };
      el.addEventListener("pointerup", end);
      return;
    }
    if (win.max) return;
    e.preventDefault();
    focus(win.id);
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
      if (target === "max") patchWindow(win.id, { ...patch, max: true });
      else if (target) patchWindow(win.id, tile(target));
      else patchWindow(win.id, patch);
      el.style.transition = "";
      setSnap(null);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }
  return (
    <>
      {snap &&
        (() => {
          const rect = tile(snap);
          const r = rect.max ? area : rect;
          return (
            <div
              className={"snap-preview " + snap}
              style={{
                left: r.x,
                top: r.y,
                width: r.w,
                height: r.h,
                right: "auto",
                bottom: "auto",
              }}
            />
          );
        })()}
      <section
        ref={ref}
        className={`os-window ${focused ? "focused-window" : ""} ${win.max ? "maximised" : ""} ${win.min ? "minimised" : ""} ${overview ? "overview-window" : ""}`}
        style={{
          left: win.x,
          top: win.y,
          width: win.w,
          height: win.h,
          zIndex: win.z + 10,
        }}
        onPointerDown={() => focus(win.id)}
        aria-label={a.name + " window"}
        data-window={win.id}
      >
        <header
          className="window-title"
          onPointerDown={(e) => {
            if (!(e.target as HTMLElement).closest("button")) pointer(e);
          }}
          onDoubleClick={(e) => {
            if (!(e.target as HTMLElement).closest("button"))
              patchWindow(win.id, { max: !win.max });
          }}
        >
          <div className="window-app">
            <a.icon size={15} />
            <span>{a.name}</span>
          </div>
          <div className="window-controls">
            <div className="window-tiles">
              <button
                title="Snap left"
                aria-label={"Snap " + a.name + " left"}
                onClick={() => patchWindow(win.id, tile("left"))}
              >
                <PanelLeftClose size={13} />
              </button>
              <button
                title="Snap right"
                aria-label={"Snap " + a.name + " right"}
                onClick={() => patchWindow(win.id, tile("right"))}
              >
                <PanelRightClose size={13} />
              </button>
            </div>
            <div className="window-actions">
              <button
                title="Minimise"
                aria-label={"Minimise " + a.name}
                onClick={() => patchWindow(win.id, { min: true })}
              >
                <Minus size={15} />
              </button>
              <button
                title={win.max ? "Restore" : "Maximise"}
                aria-label={"Maximise " + a.name}
                onClick={() => patchWindow(win.id, { max: !win.max })}
              >
                {win.max ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                title="Close"
                className="close"
                aria-label={"Close " + a.name}
                onClick={() => close(win.id)}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </header>
        <div className="window-content">{children}</div>
        <button
          className="mobile-home"
          aria-label="Return to desktop"
          onClick={() => patchWindow(win.id, { min: true })}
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
}, (prev, next) => prev.win === next.win && prev.overview === next.overview && prev.focused === next.focused);
