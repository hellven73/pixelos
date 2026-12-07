import { useEffect, useRef, type ReactNode } from "react";
import { useOS } from "../core/store";
import { swipeDirection } from "./gestures";
import { spring, cancelMotion } from "./motion";
export function SheetGrabber({ dismiss }: { dismiss: () => void }) {
  const enabled = useOS((s) => s.settings.motion);
  const start = useRef({ x: 0, y: 0, time: 0 });
  const drag = useRef(0);
  const ref = useRef<HTMLElement | null>(null);
  useEffect(
    () => () => {
      if (ref.current) cancelMotion(ref.current);
    },
    [],
  );
  const paint = (el: HTMLElement, y: number) =>
    (el.style.transform = `translate3d(0,${y}px,0)`);
  return (
    <div
      className="phone-sheet-grabber"
      aria-hidden="true"
      onPointerDown={(e) => {
        const el = e.currentTarget.parentElement!;
        ref.current = el;
        cancelMotion(el);
        el.style.animation = "none";
        start.current = { x: e.clientX, y: e.clientY, time: performance.now() };
        drag.current = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        drag.current = Math.max(0, e.clientY - start.current.y);
        paint(e.currentTarget.parentElement!, drag.current);
      }}
      onPointerUp={(e) => {
        const el = e.currentTarget.parentElement!,
          d = e.clientY - start.current.y,
          v = d / Math.max(1, performance.now() - start.current.time);
        const close =
          swipeDirection(start.current, { x: e.clientX, y: e.clientY }, 65) ===
            "down" ||
          (d > 25 && v > 0.6);
        spring(
          el,
          drag.current,
          close ? el.clientHeight + 35 : 0,
          (y) => paint(el, y),
          close ? dismiss : undefined,
          enabled,
          v * 1000,
        );
      }}
      onPointerCancel={(e) => {
        const el = e.currentTarget.parentElement!;
        spring(el, drag.current, 0, (y) => paint(el, y), undefined, enabled);
      }}
    >
      <span />
    </div>
  );
}
export function SwipeCard({
  children,
  onDismiss,
}: {
  children: ReactNode;
  onDismiss: () => void;
}) {
  const enabled = useOS((s) => s.settings.motion);
  const start = useRef({ x: 0, y: 0, time: 0 }),
    dragging = useRef(false),
    delta = useRef(0),
    ref = useRef<HTMLElement>(null);
  useEffect(
    () => () => {
      if (ref.current) cancelMotion(ref.current);
    },
    [],
  );
  const paint = (el: HTMLElement, y: number) => {
    el.style.transform = `translate3d(0,${y}px,0) scale(${1 - Math.min(0.07, Math.abs(y) / 5000)})`;
    el.style.opacity = String(Math.max(0, 1 + y / 450));
  };
  return (
    <article
      className="phone-swipe-card"
      ref={ref}
      onPointerDown={(e) => {
        cancelMotion(e.currentTarget);
        start.current = { x: e.clientX, y: e.clientY, time: performance.now() };
        dragging.current = false;
        delta.current = 0;
      }}
      onPointerMove={(e) => {
        if (e.buttons !== 1) return;
        const dy = e.clientY - start.current.y,
          dx = e.clientX - start.current.x;
        if (dy < -14 && Math.abs(dy) > Math.abs(dx) * 1.2) {
          dragging.current = true;
          delta.current = Math.max(-500, dy);
          e.currentTarget.setPointerCapture(e.pointerId);
          paint(e.currentTarget, delta.current);
        }
      }}
      onPointerUp={(e) => {
        if (!dragging.current) return;
        const el = e.currentTarget,
          d = e.clientY - start.current.y,
          v = d / Math.max(1, performance.now() - start.current.time);
        const close =
          swipeDirection(start.current, { x: e.clientX, y: e.clientY }, 65) ===
            "up" ||
          (d < -25 && v < -0.6);
        spring(
          el,
          delta.current,
          close ? -Math.max(500, el.clientHeight + 100) : 0,
          (y) => paint(el, y),
          close ? onDismiss : undefined,
          enabled,
          v * 1000,
        );
      }}
      onPointerCancel={(e) => {
        dragging.current = false;
        const el = e.currentTarget;
        spring(el, delta.current, 0, (y) => paint(el, y), undefined, enabled);
      }}
      onClickCapture={(e) => {
        if (dragging.current) {
          e.stopPropagation();
          dragging.current = false;
        }
      }}
    >
      {children}
    </article>
  );
}
