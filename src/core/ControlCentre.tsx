import { useState, type RefObject } from "react";
import {
  Airplay,
  BatteryCharging,
  Bluetooth,
  ChevronRight,
  Focus,
  Lock,
  Maximize,
  Moon,
  Music2,
  Play,
  Pause,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  Wifi,
  WifiOff,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { useOS } from "./store";
import { useExperience } from "./experience";
import type { AppId } from "./types";

type Props = {
  close: () => void;
  onOpenApp?: (app: AppId) => void;
  lock?: () => void;
  root?: RefObject<HTMLElement | null>;
  update?: ServiceWorker | null;
  mobile?: boolean;
  online?: boolean;
};

export default function ControlCentre({
  close,
  onOpenApp,
  lock,
  root,
  update,
  mobile = false,
  online = navigator.onLine,
}: Props) {
  const s = useOS();
  const experience = useExperience();
  const [airplane, setAirplane] = useState(false);
  const [bluetooth, setBluetooth] = useState(true);
  const [wifi, setWifi] = useState(online);
  const [playing, setPlaying] = useState(false);

  const open = (app: AppId) => {
    onOpenApp?.(app);
    if (!onOpenApp) s.open(app);
    close();
  };

  const fullscreen = () => {
    const node = root?.current || document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else node.requestFullscreen?.().catch(() => {});
  };

  return (
    <section
      className={"pixel-control-centre " + (mobile ? "pixel-control-mobile" : "pixel-control-desktop")}
      aria-label="Control Centre"
    >
      <header className="pixel-control-header">
        <div>
          <span className="eyebrow">PIXELOS CONTROL CENTRE</span>
          <h2>Control Centre</h2>
        </div>
        <button aria-label="Close Control Centre" onClick={close}>
          <X size={mobile ? 21 : 18} />
        </button>
      </header>

      <div className="pixel-control-grid">
        <div className="pixel-connectivity">
          <button className={wifi && !airplane ? "active blue" : ""} onClick={() => setWifi(v => !v)} aria-label="Toggle Wi-Fi">
            {wifi && !airplane ? <Wifi /> : <WifiOff />}
            <span><strong>Wi‑Fi</strong><small>{wifi && !airplane ? "Connected" : "Off"}</small></span>
          </button>
          <button className={bluetooth && !airplane ? "active blue" : ""} onClick={() => setBluetooth(v => !v)} aria-label="Toggle Bluetooth">
            <Bluetooth />
            <span><strong>Bluetooth</strong><small>{bluetooth && !airplane ? "On" : "Off"}</small></span>
          </button>
          <button className={airplane ? "active orange" : ""} onClick={() => setAirplane(v => !v)} aria-label="Toggle Airplane mode">
            <Airplay />
            <span><strong>Airplane</strong><small>{airplane ? "On" : "Off"}</small></span>
          </button>
          <button onClick={() => open("browser")} aria-label="Open Pixel GX">
            <Sparkles />
            <span><strong>Pixel GX</strong><small>Private browser</small></span>
          </button>
        </div>

        <div className="pixel-now-playing">
          <div className="pixel-now-playing-art"><Music2 size={23} /></div>
          <div className="pixel-now-playing-copy">
            <small>NOW PLAYING</small>
            <strong>{playing ? "PixelMusic" : "Nothing playing"}</strong>
            <span>{playing ? "Your local soundtrack" : "Choose something to listen to"}</span>
          </div>
          <button aria-label={playing ? "Pause music" : "Play music"} onClick={() => setPlaying(v => !v)}>
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
        </div>

        <label className="pixel-control-slider">
          <Sun size={17} />
          <input aria-label="Interface brightness" type="range" min="35" max="100" value={experience.brightness} onChange={e => experience.patch({ brightness: Number(e.target.value) })} />
        </label>
        <label className="pixel-control-slider">
          <Volume2 size={17} />
          <input aria-label="Volume" type="range" min="0" max="1" step=".01" value={s.settings.volume} onChange={e => s.pref({ volume: Number(e.target.value) })} />
        </label>

        <div className="pixel-control-actions">
          <button onClick={() => s.pref({ theme: s.settings.theme === "light" ? "dark" : "light" })} aria-label="Appearance">
            {s.settings.theme === "light" ? <Sun /> : <Moon />}
            <span><strong>Appearance</strong><small>{s.settings.theme === "light" ? "Light" : "Dark"}</small></span>
          </button>
          <button className={s.settings.dnd ? "active purple" : ""} onClick={() => s.pref({ dnd: !s.settings.dnd })}>
            <Focus /><span><strong>Focus</strong><small>{s.settings.dnd ? "On" : "Off"}</small></span>
          </button>
          <button className={s.settings.lowPowerMode ? "active green" : ""} onClick={() => s.pref({ lowPowerMode: !s.settings.lowPowerMode })}>
            <Zap /><span><strong>Low Power</strong><small>{s.settings.lowPowerMode ? "On" : "Off"}</small></span>
          </button>
          <button className={s.settings.motion ? "active blue" : ""} onClick={() => s.pref({ motion: !s.settings.motion })}>
            <Wind /><span><strong>Motion</strong><small>{s.settings.motion ? "On" : "Reduced"}</small></span>
          </button>
          <button onClick={fullscreen}>
            <Maximize /><span><strong>Fullscreen</strong><small>Workspace display</small></span>
          </button>
        </div>
      </div>

      <div className="pixel-control-bottom">
        <button onClick={() => open("settings")}><Settings /><span>Settings</span><ChevronRight size={15} /></button>
        <button onClick={() => open("calendar")}><RotateCcw /><span>Today and Calendar</span><ChevronRight size={15} /></button>
        {lock && <button onClick={() => { lock(); close(); }}><Lock /><span>Lock workspace</span><ChevronRight size={15} /></button>}
      </div>

      <div className="pixel-control-status">
        <span>{airplane ? "Airplane mode" : wifi ? "Wi‑Fi connected" : "Offline"}</span>
        <span><BatteryCharging size={14} /> {s.settings.memorySaver === false ? "Performance mode" : "Memory saver"}</span>
        <span><SlidersHorizontal size={14} /> {s.windows.length} open app{s.windows.length === 1 ? "" : "s"}</span>
      </div>

      {update && (
        <button className="pixel-control-update" onClick={() => {
          navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
          update.postMessage("SKIP_WAITING");
        }}>Update PixelOS</button>
      )}
    </section>
  );
}
