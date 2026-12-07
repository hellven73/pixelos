const active = new WeakMap<HTMLElement, () => void>();
export function cancelMotion(el: HTMLElement) {
  active.get(el)?.();
  active.delete(el);
}
export function springFrame(
  position: number,
  velocity: number,
  target: number,
  dt: number,
) {
  const v = velocity + (-300 * (position - target) - 30 * velocity) * dt;
  return { position: position + v * dt, velocity: v };
}
export function spring(
  el: HTMLElement,
  from: number,
  to: number,
  paint: (n: number) => void,
  complete?: () => void,
  motion = true,
  initialVelocity = 0,
) {
  cancelMotion(el);
  if (!motion || matchMedia("(prefers-reduced-motion:reduce)").matches) {
    paint(to);
    complete?.();
    return;
  }
  let p = from,
    v = initialVelocity,
    last = performance.now(),
    frame = 0,
    cancelled = false;
  active.set(el, () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  });
  const step = (now: number) => {
    if (cancelled) return;
    const next = springFrame(
      p,
      v,
      to,
      Math.min(0.032, Math.max(0.001, (now - last) / 1000)),
    );
    last = now;
    p = next.position;
    v = next.velocity;
    paint(p);
    if (Math.abs(p - to) < 0.3 && Math.abs(v) < 5) {
      active.delete(el);
      paint(to);
      complete?.();
    } else frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
export function swipeDestination(
  page: number,
  count: number,
  dx: number,
  velocity: number,
  width: number,
) {
  if (
    Math.abs(dx) < Math.max(45, width * 0.18) &&
    !(Math.abs(velocity) > 0.5 && Math.abs(dx) > 20)
  )
    return page;
  return Math.max(0, Math.min(count - 1, page + (dx < 0 ? 1 : -1)));
}
