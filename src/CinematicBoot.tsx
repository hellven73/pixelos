import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import ChromeSculpture from "./ChromeSculpture";
import "./cinematic.css";

export const cinematicDuration = 9200;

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
        <div className="px-cinema-type px-cinema-type-first">
          PIXEL<span>OS</span>
        </div>
        <div className="px-cinema-art">
          <ChromeSculpture />
        </div>
        <div className="px-cinema-focal" />
        <div className="px-cinema-type px-cinema-type-final">
          <span className="px-cinema-logo-frame">
            <img src="./icon.svg" alt="" />
          </span>
          Pixel<span>OS</span>
        </div>
        <div className="px-cinema-line">
          <i />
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
