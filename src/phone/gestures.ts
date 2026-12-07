export type Point = { x: number; y: number };
export function swipeDirection(
  start: Point,
  end: Point,
  threshold = 50,
): "left" | "right" | "up" | "down" | null {
  const dx = end.x - start.x,
    dy = end.y - start.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx < 0 ? "left" : "right";
  if (Math.abs(dy) > Math.abs(dx) * 1.2) return dy < 0 ? "up" : "down";
  return null;
}
