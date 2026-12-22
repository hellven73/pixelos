import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import "./cinematic.css";

export const cinematicDuration = 4700;

// Each tile flies along its own arc into the Pixel monogram.
const tiles = [
  "1111111100",
  "1111111110",
  "1110000111",
  "1110000111",
  "1110000111",
  "1110001110",
  "1111111100",
  "1111111000",
  "1110000011",
  "1110000011",
].flatMap((row, y) =>
  Array.from(row, (bit, x) => {
    if (bit === "0") return null;
    const n = y * 10 + x,
      angle = n * 2.39996,
      radius = 42 + (n % 29);
    return (
      <i
        key={n}
        style={
          {
            left: x * 10 + "%",
            top: y * 10 + "%",
            "--dx": Math.cos(angle) * radius + "vmax",
            "--dy": Math.sin(angle) * radius + "vmax",
            "--ax": Math.cos(angle + 1.25) * 22 + "vmin",
            "--ay": Math.sin(angle + 1.25) * 22 + "vmin",
            "--delay": ((n * 37) % 650) + "ms",
            "--tone":
              "hsl(" +
              (263 + x * 1.8) +
              " 99% " +
              (90 - y * 2.5 - x * 1.1) +
              "%)",
          } as CSSProperties
        }
      />
    );
  }),
);

export default function CinematicBoot({ onFinish }: { onFinish: () => void }) {
  const skip = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const callback = useRef(onFinish);
  callback.current = onFinish;

  useEffect(() => {
    skip.current?.focus({ preventScroll: true });
    function finish() {
      if (finished.current) return;
      finished.current = true;
      callback.current();
    }
    const timer = window.setTimeout(finish, cinematicDuration);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motionChanged = () => {
      if (media.matches) finish();
    };
    media.addEventListener("change", motionChanged);
    const key = (e: KeyboardEvent) => {
      // Keep desktop shortcuts from being triggered behind the cinematic.
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopImmediatePropagation();
        finish();
      } else if (e.key !== "Tab") {
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", key, true);
      media.removeEventListener("change", motionChanged);
    };
  }, []);

  return (
    <div
      className="px-cinema"
      role="dialog"
      aria-modal="true"
      aria-label="PixelOS cinematic entrance"
      data-testid="cinematic-boot"
    >
      <div className="px-cinema-curtain" aria-hidden="true">
        <div className="px-arrival">
          <div className="px-pulse" />
          <div className="px-mosaic">{tiles}</div>
          <div className="px-word">
            {Array.from("PixelOS", (letter, i) => (
              <span key={i} style={{ animationDelay: 2250 + i * 65 + "ms" }}>
                {letter}
              </span>
            ))}
          </div>
        </div>
      </div>
      <span className="px-cinema-sr" role="status">
        Starting PixelOS.
      </span>
      <button
        ref={skip}
        className="px-cinema-skip"
        onClick={() => {
          if (finished.current) return;
          finished.current = true;
          callback.current();
        }}
      >
        Skip animation <ArrowRight size={15} />
      </button>
    </div>
  );
}
