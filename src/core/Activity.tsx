import { useAssistant, openAssistant, micLabel } from "./assistantState";
import { Mic } from "lucide-react";
import { useEffect, useState } from "react";
import { Timer as TimerIcon, Pause, Play, X, Music2 } from "lucide-react";
import { useOS } from "./store";
import { useExperience, timeLeft, timeLabel } from "./experience";
export function ActivityIsland() {
  const x = useExperience();
  const mic = useAssistant(a => a.mic);
  const [now, setNow] = useState(Date.now());
  const [music, setMusic] = useState<{
    title: string;
    playing: boolean;
  } | null>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    const media = (e: Event) => setMusic((e as CustomEvent).detail);
    addEventListener("pixelos-media", media);
    return () => {
      clearInterval(t);
      removeEventListener("pixelos-media", media);
    };
  }, []);
  const left = timeLeft(x.timer, now);
  useEffect(() => {
    if (x.timer.active && left === 0) {
      x.patch({
        timer: { ...x.timer, active: false, end: null, remaining: 0 },
      });
      useOS.getState().notify("Timer complete", x.timer.label, "clock");
    }
  }, [left, x.timer.active]);
  const timer =
    x.timer.active || (x.timer.remaining !== 1500 && x.timer.remaining > 0);
  if (!timer && !music?.title) return mic !== "off" ? <div className="activity-island" aria-label="PixelAI live activity"><button className="island-summary" onClick={openAssistant}><Mic size={15}/><span>PixelAI</span><strong>{micLabel(mic)}</strong></button></div> : null;
  return (
    <div
      className={`activity-island ${expanded ? "expanded" : ""}`}
      aria-label="Live activity"
    >
      <button className="island-summary" onClick={() => setExpanded(!expanded)}>
        {timer ? <TimerIcon size={16} /> : <Music2 size={16} />}
        <span>{timer ? x.timer.label : music?.title}</span>
        <strong>
          {timer ? timeLabel(left) : music?.playing ? "Playing" : "Paused"}
        </strong>
      </button>
      {expanded && (
        <div className="island-actions">
          {timer ? (
            <>
              <button
                aria-label={x.timer.active ? "Pause timer" : "Resume timer"}
                onClick={() =>
                  x.patch({
                    timer: {
                      ...x.timer,
                      active: !x.timer.active,
                      remaining: left,
                      end: x.timer.active ? null : Date.now() + left * 1000,
                    },
                  })
                }
              >
                {x.timer.active ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button onClick={() => useOS.getState().open("clock")}>
                Open timer
              </button>
              <button
                aria-label="Dismiss timer"
                onClick={() => {
                  x.patch({
                    timer: {
                      label: "Focus timer",
                      remaining: 1500,
                      end: null,
                      active: false,
                    },
                  });
                  setExpanded(false);
                }}
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                aria-label={music?.playing ? "Pause music" : "Play music"}
                onClick={() => dispatchEvent(new Event("pixelos-media-toggle"))}
              >
                {music?.playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button onClick={() => useOS.getState().open("music")}>
                Open music
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

