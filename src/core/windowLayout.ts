import type { Settings, Win } from "./types";

export type Tile = "left" | "right" | "max" | "center";
type Dock = Pick<Settings, "dockPosition" | "dockSize" | "autoHide">;

export function workArea(width: number, height: number, dock: Dock) {
  const clearance = dock.autoHide ? 12 : dock.dockSize + 37;
  const x = dock.dockPosition === "left" ? clearance : 8;
  const right = width - (dock.dockPosition === "right" ? clearance : 8);
  const bottom = height - (dock.dockPosition === "bottom" ? clearance : 8);
  return { x, y: 44, w: Math.max(0, right - x), h: Math.max(0, bottom - 44) };
}

export function tileWindow(
  tile: Tile,
  width: number,
  height: number,
  dock: Dock,
): Partial<Win> {
  const a = workArea(width, height, dock);
  if (tile === "max") return { max: true };
  if (tile === "center") {
    const w = Math.min(980, a.w),
      h = Math.min(640, a.h);
    return { x: a.x + (a.w - w) / 2, y: a.y + (a.h - h) / 2, w, h, max: false };
  }
  const w = Math.floor((a.w - 8) / 2);
  if (w < 360 || a.h < 260) return { max: true };
  return {
    x: tile === "left" ? a.x : a.x + a.w - w,
    y: a.y,
    w,
    h: a.h,
    max: false,
  };
}
