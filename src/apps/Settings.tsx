import { wallpaperStyle } from "../core/wallpapers";
import { useExperience } from "../core/experience";
import PixelIDAccount from "./PixelIDAccount";
import { LockSettings } from "../core/LockControls";
import { InstallButton } from "../install/InstallProvider";
import { useState, useEffect, useRef } from "react";
import { get } from "idb-keyval";
import {
  Palette,
  Image,
  PanelBottom,
  Accessibility,
  Bell,
  UserRound,
  HardDrive,
  Keyboard,
  Shield,
  Download,
  Upload,
  RotateCcw,
  Check,
  Cloud,
  Monitor,
  Sun,
  Moon,
  LogIn,
  LogOut,
  Package,
  Volume2,
  Eye,
} from "lucide-react";
import { useOS, defaults, download } from "../core/store";
import { apps } from "../core/registry";
import { parseBackup } from "../core/backup";
import { previewKeyboard } from "../core/systemSounds";
import PixelMemory from "../core/PixelMemory";
const sections = [
  { id: "Appearance", icon: Palette },
  { id: "Wallpapers", icon: Image },
  { id: "Dock", icon: PanelBottom },
  { id: "Accessibility", icon: Accessibility },
  { id: "Sound", icon: Volume2 },
  { id: "Notifications", icon: Bell },
  { id: "Install app", icon: Download },
  { id: "Account", icon: UserRound },
  { id: "Storage", icon: HardDrive },
  { id: "Privacy", icon: Shield },
  { id: "Screen lock", icon: Shield },
  { id: "Applications", icon: Package },
  { id: "Gestures", icon: Accessibility },
  { id: "Memory", icon: HardDrive },
  { id: "Shortcuts", icon: Keyboard },
];
export default function Settings({ initial }: { initial?: string }) {
  const s = useOS();
  const experience = useExperience();
  const [section, setSection] = useState(initial || "Appearance");
  const [storage, setStorage] = useState<StorageEstimate>({});
  const [status, setStatus] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const wallpaper = useRef<HTMLInputElement>(null);
  useEffect(() => {
    navigator.storage?.estimate().then(setStorage);
  }, []);
  const toggle = (
    label: string,
    value: boolean,
    action: () => void,
    desc?: string,
  ) => (
    <div className="setting-row">
      <div>
        <strong>{label}</strong>
        {desc && <small>{desc}</small>}
      </div>
      <button
        role="switch"
        aria-checked={value}
        aria-label={label}
        className={"switch " + (value ? "on" : "")}
        onClick={action}
      >
        <span />
      </button>
    </div>
  );
  const range = (
    label: string,
    value: number,
    min: number,
    max: number,
    action: (value: number) => void,
  ) => (
    <label className="setting-row">
      <span>
        <strong>{label}</strong>
        <small>
          {value}
          {label === "Dock size" || label === "Icon size" || label === "Blur"
            ? " px"
            : "%"}
        </small>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => action(Number(e.target.value))}
      />
    </label>
  );
  const exportData = () => {
    const {
      files,
      notes,
      tasks,
      events,
      settings,
      installed,
      dock,
      icons,
      code,
      bookmarks,
    } = useOS.getState();
    download(
      "pixelos-backup-" + new Date().toISOString().slice(0, 10) + ".json",
      JSON.stringify(
        {
          version: 3,
          experience: useExperience.getState(),
          files,
          notes,
          tasks,
          events,
          settings,
          installed,
          dock,
          icons,
          code,
          bookmarks,
        },
        null,
        2,
      ),
      "application/json",
    );
  };

  return (
    <div className="settings-app split-app">
      <aside className="app-sidebar">
        <div className="settings-profile">
          <span>
            <UserRound size={24} />
          </span>
          <strong>{s.settings.name}</strong>
          <small>Local workspace · optional PixelID</small>
        </div>
        {sections.map((v) => (
          <button
            key={v.id}
            className={section === v.id ? "selected" : ""}
            onClick={() => {
              setSection(v.id);
              setStatus("");
            }}
          >
            <v.icon size={17} />
            {v.id}
          </button>
        ))}
      </aside>
      <label className="phone-settings-nav">
        <span>Settings</span>
        <select
          aria-label="Settings category"
          value={section}
          onChange={(e) => {
            setSection(e.target.value);
            setStatus("");
          }}
        >
          {sections.map((v) => (
            <option key={v.id} value={v.id}>
              {v.id}
            </option>
          ))}
        </select>
      </label>
      <main className="settings-main">
        <div className="eyebrow">MAKE YOURSELF AT HOME</div>
        <h1>{section}</h1>
        <p className="settings-intro">
          {section === "Appearance"
            ? "A workspace that feels like you."
            : section === "Account"
              ? "Your local workspace is ready. Connect your PixelID when you choose."
              : section === "Privacy"
                ? "Know what stays here and what connects to the internet."
                : "Every little detail, your way."}
        </p>
        {section === "Appearance" && (
          <>
            <div className="experience-controls">
              <label>
                Interface
                <select
                  aria-label="Interface mode"
                  value={experience.interface}
                  onChange={(e) =>
                    experience.patch({
                      interface: e.target.value as typeof experience.interface,
                    })
                  }
                >
                  <option value="auto">Automatic</option>
                  <option value="desktop">Desktop</option>
                  <option value="phone">Phone</option>
                </select>
              </label>
              <label>
                Lock screen clock
                <select
                  aria-label="Lock screen clock font"
                  value={experience.lockFont}
                  onChange={(e) =>
                    experience.patch({
                      lockFont: e.target.value as typeof experience.lockFont,
                    })
                  }
                >
                  <option value="sans">Minimal</option>
                  <option value="mono">Monospace</option>
                  <option value="serif">Editorial</option>
                </select>
              </label>
              <label>
                Interface brightness
                <input
                  aria-label="Settings brightness"
                  type="range"
                  min="35"
                  max="100"
                  value={experience.brightness}
                  onChange={(e) =>
                    experience.patch({ brightness: Number(e.target.value) })
                  }
                />
              </label>
            </div>
            <h3>Choose your atmosphere</h3>
            <div className="theme-choices">
              {[
                { id: "dark", name: "Pixel Dark" },
                { id: "light", name: "Pixel Light" },
                { id: "oled", name: "OLED Black" },
                { id: "glass", name: "Frosted Glass" },
              ].map((t) => (
                <button
                  key={t.id}
                  className={s.settings.theme === t.id ? "selected" : ""}
                  onClick={() =>
                    s.pref({ theme: t.id as typeof s.settings.theme })
                  }
                >
                  <span className={"theme-preview " + t.id}>
                    <i />
                    <i />
                    <i />
                  </span>
                  <strong>{t.name}</strong>
                  {s.settings.theme === t.id && <Check size={14} />}
                </button>
              ))}
            </div>
            <h3>Pixel Themes</h3>
            <div className="settings-group theme-pack-grid">
              <label className="setting-row"><span><strong>Icon pack</strong><small>Choose your app icon style.</small></span>
                <select aria-label="Icon pack" value={s.settings.iconPack || "glass"} onChange={(e) => s.pref({ iconPack: e.target.value as "glass" | "mono" | "neon" })}>
                  <option value="glass">Liquid glass</option><option value="mono">Mono system</option><option value="neon">Neon arcade</option>
                </select>
              </label>
              <label className="setting-row"><span><strong>Font pack</strong><small>Change the PixelOS typography.</small></span>
                <select aria-label="Font pack" value={s.settings.fontPack || "system"} onChange={(e) => s.pref({ fontPack: e.target.value as "system" | "editorial" | "mono" })}>
                  <option value="system">System</option><option value="editorial">Editorial</option><option value="mono">Mono</option>
                </select>
              </label>
              <label className="setting-row"><span><strong>Sound pack</strong><small>Set the interaction sound personality.</small></span>
                <select aria-label="Sound pack" value={s.settings.soundPack || "ambient"} onChange={(e) => s.pref({ soundPack: e.target.value as "ambient" | "minimal" | "arcade" })}>
                  <option value="ambient">Ambient glass</option><option value="minimal">Minimal</option><option value="arcade">Arcade</option>
                </select>
              </label>
            </div>
            <h3>Your signature colour</h3>
            <div className="accent-choices">
              {[
                "#b69aff",
                "#83b8ff",
                "#75d9bd",
                "#efa5bd",
                "#f0c97d",
                "#ed947c",
              ].map((color) => (
                <button
                  key={color}
                  style={{ background: color }}
                  aria-label={"Accent " + color}
                  onClick={() => s.pref({ accent: color })}
                >
                  {s.settings.accent === color && <Check size={17} />}
                </button>
              ))}
              <label title="Custom accent">
                <input
                  aria-label="Custom accent colour"
                  type="color"
                  value={s.settings.accent}
                  onChange={(e) => s.pref({ accent: e.target.value })}
                />
              </label>
            </div>
            <div className="settings-group">
              {range("Transparency", s.settings.transparency, 55, 100, (v) =>
                s.pref({ transparency: v }),
              )}
              {range("Blur", s.settings.blur, 0, 40, (v) =>
                s.pref({ blur: v }),
              )}
              {range("Icon size", s.settings.iconSize, 36, 72, (v) =>
                s.pref({ iconSize: v }),
              )}
              {toggle(
                "Desktop widgets",
                s.settings.widgets,
                () => s.pref({ widgets: !s.settings.widgets }),
                "Show the clock and focus widget.",
              )}
            </div>
          </>
        )}
        {section === "Wallpapers" && (
          <>
            <div
              className="wallpaper-thumb"
              style={wallpaperStyle(
                s.settings.wallpaper,
                s.settings.customWallpaper,
              )}
            />
            <button className="primary" onClick={() => s.open("wallpapers")}>
              <Image size={17} /> Open PixelWallpapers
            </button>
            {s.settings.lockWallpaper && (
              <button
                onClick={() =>
                  s.pref({ lockWallpaper: "", customLockWallpaper: "" })
                }
              >
                Reset lock-screen wallpaper
              </button>
            )}
            <button
              className="primary"
              onClick={() => wallpaper.current?.click()}
            >
              <Upload size={16} />
              Choose your own wallpaper
            </button>
            <input
              ref={wallpaper}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) {
                  setStatus("Choose an image under 5 MB.");
                  return;
                }
                const r = new FileReader();
                r.onload = () =>
                  s.pref({
                    customWallpaper: r.result as string,
                    wallpaper: "custom",
                  });
                r.readAsDataURL(file);
              }}
            />
            <p className="muted">
              Wallpapers animate gently when motion is enabled. Your custom
              image stays in this browser.
            </p>
          </>
        )}
        {section === "Dock" && (
          <div className="settings-group">
            {range("Dock size", s.settings.dockSize, 36, 64, (v) =>
              s.pref({ dockSize: v }),
            )}
            <label className="setting-row">
              <strong>Position</strong>
              <select
                value={s.settings.dockPosition}
                onChange={(e) =>
                  s.pref({
                    dockPosition: e.target
                      .value as typeof s.settings.dockPosition,
                  })
                }
              >
                <option value="bottom">Bottom</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>
            {toggle(
              "Automatically hide dock",
              s.settings.autoHide,
              () => s.pref({ autoHide: !s.settings.autoHide }),
              "Move your pointer to the dock edge to reveal it.",
            )}
            <div className="setting-row">
              <p>
                Drag dock icons to rearrange them. Right-click an app to pin or
                unpin it.
              </p>
            </div>
          </div>
        )}
        {section === "Accessibility" && (
          <div className="settings-group">
            {toggle(
              "Interface animations",
              s.settings.motion,
              () => s.pref({ motion: !s.settings.motion }),
              "Your device’s reduced-motion preference takes priority.",
            )}
            <div className="setting-row">
              <div>
                <strong>Keyboard navigation</strong>
                <small>
                  Tab to navigate. Enter to activate. Escape to dismiss
                  overlays.
                </small>
              </div>
              <Keyboard size={20} />
            </div>
            <div className="setting-row">
              <div>
                <strong>Readable text and focus outlines</strong>
                <small>
                  Browser zoom and system text size are supported. All app icons
                  use SVG.
                </small>
              </div>
              <Eye size={20} />
            </div>
          </div>
        )}
        {section === "Sound" && (
          <>
            <div className="settings-group">
              {toggle(
                "Ambient sound",
                s.settings.ambientSounds,
                () => s.pref({ ambientSounds: !s.settings.ambientSounds }),
                "A soft, evolving synth pad while PixelOS is visible.",
              )}
              {range("Ambient volume", s.settings.ambientVolume, 0, 100, (v) =>
                s.pref({ ambientVolume: v }),
              )}
              {toggle(
                "Keyboard sounds",
                s.settings.keyboardSounds,
                () => s.pref({ keyboardSounds: !s.settings.keyboardSounds }),
                "Soft mechanical clicks when you type in PixelOS.",
              )}
              {range(
                "Keyboard volume",
                s.settings.keyboardVolume,
                0,
                100,
                (v) => s.pref({ keyboardVolume: v }),
              )}
              <div className="setting-row">
                <div>
                  <strong>Try the keyboard</strong>
                  <small>Preview the sound at your selected volume.</small>
                </div>
                <button onClick={() => void previewKeyboard()}>
                  Play sample
                </button>
              </div>
              <label className="setting-row">
                <strong>Typing test</strong>
                <input
                  type="text"
                  placeholder="Type something…"
                  aria-label="Typing sound test"
                />
              </label>
            </div>
            <p className="muted">
              Sounds are generated locally, pause when this tab is hidden, and
              do not play in external embedded sites. PixelMusic has its own
              volume control.
            </p>
          </>
        )}
        {section === "Memory" && (
          <>
            <div className="eyebrow">PIXEL MEMORY</div>
            <h2>Restore your workspace</h2>
            <p className="settings-intro">Save named snapshots of your PixelOS setup and jump back to them whenever you need.</p>
            <PixelMemory />
            <div className="settings-group performance-settings">
              {toggle("Memory Saver", s.settings.memorySaver !== false, () => s.pref({ memorySaver: s.settings.memorySaver === false }), "Suspends background app content while you work in another window.")}
              {toggle("Low Power Mode", !!s.settings.lowPowerMode, () => s.pref({ lowPowerMode: !s.settings.lowPowerMode }), "Stops motion wallpapers and reduces visual effects.")}
              <button onClick={() => s.hibernate()}>Hibernate all open apps</button>
            </div>
          </>
        )}
        {section === "Notifications" && (
          <div className="settings-group">
            {toggle(
              "Notification banners",
              s.settings.notifications,
              () => s.pref({ notifications: !s.settings.notifications }),
              "History remains available in the notification centre.",
            )}
            {toggle(
              "Focus mode",
              s.settings.dnd,
              () => s.pref({ dnd: !s.settings.dnd }),
              "Silence notification banners.",
            )}
            <div className="setting-row">
              <p>
                Calendar and task reminders run while PixelOS is open. This
                build does not schedule background push notifications.
              </p>
            </div>
            <button
              onClick={() =>
                s.notify(
                  "A little hello",
                  "Your notifications are ready.",
                  "settings",
                )
              }
            >
              Send a test notification
            </button>
          </div>
        )}
        {section === "Install app" && (
          <>
            <div className="settings-install-intro">
              <Download size={31} />
              <div>
                <h3>Your desktop, one tap away.</h3>
                <p>
                  Put PixelOS on your home screen and launch it in its own app
                  window.
                </p>
              </div>
            </div>
            <InstallButton className="primary" />
            <p className="settings-install-copy">
              Open the installation guide for your device. If you’re using
              PixelOS inside ChatGPT, open the site in Chrome on Android or
              Safari on iPhone first.
            </p>
            <p className="settings-install-copy">
              Your browser handles installation and updates. Local apps use this
              device’s browser storage. Connected apps still need internet.
            </p>
          </>
        )}
        {section === "Account" && (
          <>
            <div className="settings-group">
              <label className="setting-row">
                <span>
                  <strong>Display name</strong>
                  <small>Used in your local workspace.</small>
                </span>
                <input
                  aria-label="Display name"
                  maxLength={40}
                  value={s.settings.name}
                  onChange={(e) => s.pref({ name: e.target.value })}
                />
              </label>
            </div>
            <PixelIDAccount />
          </>
        )}
        {section === "Storage" && (
          <>
            <button
              className="plain-link"
              onClick={async () => {
                const raw = await get<string>("pixelos-recovery");
                if (raw)
                  download("pixelos-recovery.json", raw, "application/json");
                else setStatus("No preserved recovery data exists.");
              }}
            >
              Export preserved recovery data
            </button>
            <div className="storage-summary">
              <HardDrive size={30} />
              <div>
                <strong>
                  {((storage.usage || 0) / 1024 / 1024).toFixed(1)} MB
                </strong>
                <small>
                  Browser origin storage used
                  {storage.quota
                    ? " · " +
                      ((storage.quota || 0) / 1024 / 1024 / 1024).toFixed(1) +
                      " GB estimated quota"
                    : ""}
                </small>
              </div>
            </div>
            <div className="settings-group">
              <div className="setting-row">
                <div>
                  <strong>Export your workspace</strong>
                  <small>
                    Files, notes, events, tasks, settings and code as JSON.
                  </small>
                </div>
                <button onClick={exportData}>
                  <Download size={16} />
                  Export
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Restore a backup</strong>
                  <small>Replaces this local workspace. Export first.</small>
                </div>
                <button onClick={() => importRef.current?.click()}>
                  <Upload size={16} />
                  Import
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Request persistent storage</strong>
                  <small>
                    Your browser decides whether to protect data from automatic
                    eviction.
                  </small>
                </div>
                <button
                  onClick={async () =>
                    setStatus(
                      (await navigator.storage?.persist?.())
                        ? "Persistent storage granted."
                        : "Browser did not grant persistent storage.",
                    )
                  }
                >
                  Request
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Reset preferences</strong>
                  <small>
                    Restore appearance and dock preferences to defaults.
                  </small>
                </div>
                <button
                  onClick={() => {
                    s.pref(defaults);
                    setStatus("Preferences reset.");
                  }}
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              </div>
            </div>
            <input
              hidden
              ref={importRef}
              type="file"
              accept="application/json,.json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 100 * 1024 * 1024)
                    throw Error("Backup is too large.");
                  const value = parseBackup(JSON.parse(await file.text()));
                  if (confirm("Replace your local data with this backup?")) {
                    if (value.experience)
                      useExperience.getState().patch(value.experience);
                    const {
                      files,
                      notes,
                      tasks,
                      events,
                      settings,
                      installed,
                      dock,
                      icons,
                      code,
                      bookmarks,
                    } = value;
                    useOS.setState({
                      files,
                      notes,
                      tasks,
                      events,
                      settings: { ...defaults, ...settings },
                      installed,
                      dock: dock.filter((a) => installed.includes(a)),
                      icons,
                      code,
                      bookmarks,
                      windows: [],
                    });
                    setStatus("Workspace restored.");
                  }
                } catch (error) {
                  setStatus((error as Error).message);
                }
                e.target.value = "";
              }}
            />
            <p className="muted">
              Browser storage can be cleared by your device, browser settings or
              private mode. Keep backups of anything important. File imports are
              limited to 25 MB per item.
            </p>
          </>
        )}
        {section === "Screen lock" && <LockSettings />}
        {section === "Privacy" && (
          <div className="privacy-copy">
            <div className="settings-group">
              {toggle(
                "Pixel Wrapped usage tracking",
                !!s.settings.usageTracking,
                () => s.pref({ usageTracking: !s.settings.usageTracking }),
                "Optional and local-only. Nothing is uploaded or shared.",
              )}
            </div>
            <Shield size={34} />
            <h3>Your workspace, explained.</h3>
            <p>
              PixelOS stores local data in this browser’s IndexedDB. It cannot
              access your physical files unless you select them through an
              upload picker or drag and drop.
            </p>
            <p>
              Browser, Arcade, AI and Mail connect to third-party websites when
              you launch them. Those sites manage their own authentication, data
              and privacy.
            </p>
            <p>
              Code previews run inside a sandbox without access to the PixelOS
              origin, storage or network. The optional local screen lock gates
              the interface but does not provide encryption or account security.
            </p>
            <p>
              Guest workspaces are shared by people using the same browser
              profile. For private separation, use separate browser profiles.
              Cloud backups are never uploaded automatically.
            </p>
            <p>
              No physical Wi-Fi, Bluetooth or display brightness controls are
              simulated.
            </p>
          </div>
        )}
        {section === "Applications" && (
          <div className="settings-group">
            {apps.map((a) => (
              <div className="setting-row" key={a.id}>
                <div>
                  <strong>{a.name}</strong>
                  <small>
                    {a.offline ? "Offline capable" : "Internet required"} · v
                    {a.version}
                  </small>
                </div>
                <button
                  disabled={a.core}
                  onClick={() => s.install(a.id, !s.installed.includes(a.id))}
                >
                  {a.core
                    ? "System app"
                    : s.installed.includes(a.id)
                      ? "Uninstall"
                      : "Install"}
                </button>
              </div>
            ))}
          </div>
        )}
        {section === "Gestures" && (
          <div className="settings-group">
            {[
              ["Swipe left / right on home", "Change home screen"],
              ["Swipe up on home", "Open the app library"],
              ["Swipe down from the top left", "Show notifications"],
              ["Swipe down from the top right", "Open control centre"],
              ["Swipe up from the bottom bar", "Show recent apps"],
              ["Swipe up a recent app card", "Close that app"],
              ["Swipe down a panel’s top handle", "Dismiss the panel"],
              ["Swipe right from the left edge in an app", "Return home"],
              ["Swipe up on the lock screen", "Unlock the local screen lock"],
            ].map(([gesture, result]) => (
              <div className="setting-row" key={gesture}>
                <div>
                  <strong>{gesture}</strong>
                  <small>{result}</small>
                </div>
              </div>
            ))}
            <p className="muted" style={{ padding: 16 }}>
              Buttons provide the same actions. Your device’s own edge gestures
              may take priority in some browsers.
            </p>
          </div>
        )}
        {section === "Shortcuts" && (
          <div className="settings-group">
            {[
              ["Search everything", "Ctrl / Cmd + K"],
              ["Switch windows", "Alt + Tab"],
              ["Workspace overview", "Ctrl / Cmd + Alt + M"],
              ["Next / previous desktop", "Ctrl / Cmd + Alt + ← / →"],
              ["Lock workspace", "Ctrl / Cmd + Alt + L"],
              ["Dismiss panels", "Escape"],
              ["Maximise window", "Double-click title bar"],
              ["Snap window", "Drag to screen edge"],
              ["Find in code", "Ctrl / Cmd + F"],
              ["Replace in code", "Ctrl / Cmd + H"],
            ].map(([label, key]) => (
              <div className="setting-row" key={label}>
                <strong>{label}</strong>
                <kbd>{key}</kbd>
              </div>
            ))}
            <p className="muted">
              Your operating system or browser may reserve some shortcuts.
            </p>
          </div>
        )}
        {status && (
          <p className="settings-status" role="status">
            {status}
          </p>
        )}
      </main>
    </div>
  );
}
