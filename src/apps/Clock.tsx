import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Timer, Globe2 } from "lucide-react";
import { timeLeft, timeLabel, useExperience } from "../core/experience";
export default function Clock() {
  const x = useExperience();
  const [now, setNow] = useState(Date.now());
  const [minutes, setMinutes] = useState(25);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = timeLeft(x.timer, now);
  return (
    <div className="clock-app premium-app">
      <span className="eyebrow">PIXEL CLOCK</span>
      <h1>A moment of focus.</h1>
      <div className="timer-face" role="timer">
        {timeLabel(left)}
      </div>
      <input
        aria-label="Timer label"
        value={x.timer.label}
        onChange={(e) =>
          x.patch({ timer: { ...x.timer, label: e.target.value } })
        }
      />
      <div className="timer-controls">
        <button
          className="primary"
          onClick={() =>
            x.patch({
              timer: {
                ...x.timer,
                remaining: left,
                active: !x.timer.active,
                end: x.timer.active ? null : Date.now() + left * 1000,
              },
            })
          }
          disabled={left === 0}
        >
          {x.timer.active ? <Pause size={18} /> : <Play size={18} />}{" "}
          {x.timer.active ? "Pause" : "Start"}
        </button>
        <button
          aria-label="Reset timer"
          onClick={() =>
            x.patch({
              timer: {
                ...x.timer,
                active: false,
                end: null,
                remaining: minutes * 60,
              },
            })
          }
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <div className="timer-presets">
        {[5, 15, 25, 45, 60].map((n) => (
          <button
            key={n}
            onClick={() => {
              setMinutes(n);
              x.patch({
                timer: {
                  ...x.timer,
                  remaining: n * 60,
                  active: false,
                  end: null,
                },
              });
            }}
          >
            {n} min
          </button>
        ))}
        <label>
          <input
            aria-label="Custom timer minutes"
            type="number"
            min={1}
            max={1440}
            value={minutes}
            onChange={(e) =>
              setMinutes(Math.max(1, Math.min(1440, Number(e.target.value))))
            }
          />
          <button
            onClick={() =>
              x.patch({
                timer: {
                  ...x.timer,
                  remaining: minutes * 60,
                  active: false,
                  end: null,
                },
              })
            }
          >
            Set
          </button>
        </label>
      </div>
      <p className="muted">
        <Timer size={14} /> Timers continue while PixelOS is open, including
        when minimised. The deadline is restored after a reload.
      </p>
      <div className="world-clocks">
        {[
          "Australia/Sydney",
          "Asia/Tokyo",
          "Europe/London",
          "America/New_York",
        ].map((zone) => (
          <div key={zone}>
            <Globe2 size={17} />
            <span>{zone.split("/")[1].replace("_", " ")}</span>
            <strong>
              {new Date(now).toLocaleTimeString([], {
                timeZone: zone,
                hour: "2-digit",
                minute: "2-digit",
              })}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}
