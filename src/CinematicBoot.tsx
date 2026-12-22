import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import "./cinematic.css";

export const cinematicDuration = 7400;

// A pixel mosaic based on PixelOS's own P mark. Fully procedural, no video
// downloads or dependencies; deterministically arranges every flying fragment.
const mosaic = [
  "1111100",
  "1111110",
  "1100011",
  "1100011",
  "1111110",
  "1111100",
  "1100000",
  "1100000",
  "1100011",
  "1100011",
];
const fragments = mosaic.flatMap((row, y) =>
  [...row].flatMap((px, x) => {
    if (px !== "1") return [];
    const n = x + y * 7;
    const angle = n * 2.399963;
    const radius = 24 + (n % 7) * 5;
    return [
      {
        id: n,
        style: {
          "--x": (x - 3) * 13 + "px",
          "--y": (y - 4.5) * 13 + "px",
          "--dx": Math.cos(angle) * radius + "vmin",
          "--dy": Math.sin(angle) * radius + "vmin",
          "--rotation": ((n * 47) % 360) + "deg",
          "--delay": ((n * 37) % 570) + "ms",
          "--hue": 253 + (n % 6) * 5,
        } as CSSProperties,
      },
    ];
  }),
);
const stars = Array.from({ length: 38 }, (_, n) => ({
  id: n,
  style: {
    "--azimuth": n * 137.508 + "deg",
    "--distance": 33 + (n % 8) * 7 + "vmin",
    "--star-delay": (n % 11) * 95 + "ms",
    "--star-size": 2 + (n % 4) + "px",
  } as CSSProperties,
}));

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
        <div className="px-cinema-nebula" />
        <div className="px-cinema-perspective" />
        <div className="px-cinema-stars">
          {stars.map(({ id, style }) => (
            <i key={id} style={style} />
          ))}
        </div>
        <div className="px-cinema-rings">
          <i />
          <i />
          <i />
        </div>
        <div className="px-cinema-centre">
          <div className="px-cinema-emblem">
            <div className="px-cinema-fragments">
              {fragments.map(({ id, style }) => (
                <i key={id} style={style} />
              ))}
            </div>
            <img src="./icon.svg" alt="" className="px-cinema-logo" />
            <div className="px-cinema-halo" />
          </div>
          <div className="px-cinema-wordmark">
            Pixel<span>OS</span>
          </div>
          <div className="px-cinema-track">
            <i />
          </div>
        </div>
        <div className="px-cinema-ripple" />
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
