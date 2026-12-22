import { describe, expect, it } from "vitest";
import { workArea, tileWindow } from "../src/core/windowLayout";
const dock = { dockPosition: "bottom" as const, dockSize: 48, autoHide: false };
describe("4.1 workspace layouts", () => {
  it("tiles two windows with an eight-pixel gap and room for the dock", () => {
    const a = workArea(1440, 900, dock);
    const left = tileWindow("left", 1440, 900, dock);
    const right = tileWindow("right", 1440, 900, dock);
    expect(left.x).toBe(8);
    expect(right.x! - (left.x! + left.w!)).toBeGreaterThanOrEqual(8);
    expect(right.x! + right.w!).toBe(a.x + a.w);
    expect(left.y! + left.h!).toBeLessThan(900);
  });
  it("reserves space for side docks and gives it back when hidden", () => {
    expect(workArea(1440, 900, { ...dock, dockPosition: "left" }).x).toBe(85);
    expect(workArea(1440, 900, { ...dock, dockPosition: "right" }).w).toBe(
      1347,
    );
    expect(workArea(1440, 900, { ...dock, autoHide: true }).h).toBeGreaterThan(
      workArea(1440, 900, dock).h,
    );
  });
  it("centres a standard window while falling back to fill on narrow desktops", () => {
    const centered = tileWindow("center", 1440, 900, dock);
    expect(centered.x! + centered.w! / 2).toBe(720);
    expect(tileWindow("left", 701, 900, dock)).toEqual({ max: true });
  });
});
