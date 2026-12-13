import { useState } from "react";
import {
  Search,
  Package,
  Check,
  Shield,
  Wifi,
  HardDrive,
  ChevronRight,
  X,
  Image,
  LayoutGrid,
} from "lucide-react";
import { apps } from "../core/registry";
import { AppIcon } from "../core/Icon";
import { useOS } from "../core/store";
import type { AppId } from "../core/types";
export default function Store() {
  const s = useOS();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All apps");
  const [detail, setDetail] = useState<AppId | null>(null);
  const app = apps.find((a) => a.id === detail);
  return (
    <div className="store-app">
      <header className="store-header">
        <div>
          <span className="eyebrow">PIXEL STORE</span>
          <h1>Everything, in your orbit.</h1>
          <p>Apps for a world that moves with you.</p>
        </div>
        <label className="search-field">
          <Search size={17} />
          <input
            placeholder="Discover an app"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </header>
      <div className="store-feature">
        <div>
          <span className="eyebrow">BUILT FOR YOUR NEXT IDEA</span>
          <h2>
            From a spark
            <br />
            to something real.
          </h2>
          <p>
            Meet PixelStudio. Make your own desktop widgets,
            <br />
            right here in your desktop.
          </p>
          <button onClick={() => setDetail("studio")}>
            Explore PixelStudio <ChevronRight size={15} />
          </button>
        </div>
        <div className="store-code-art">
          <div>
            <span />
            <span />
            <span />
          </div>
          <pre>
            <em>&lt;possibility&gt;</em>
            <br /> <span>hello</span>: 'your next big idea',
            <br /> <span>built</span>: 'by you',
            <br /> <span>starts</span>: 'right here'
            <br />
            <em>&lt;/possibility&gt;</em>
          </pre>
        </div>
      </div>
      <div className="store-categories">
        {[
          "All apps",
          "Installed",
          "Wallpapers",
          "Themes",
          "Widgets",
          "Productivity",
          "Create",
          "Internet",
          "Entertainment",
          "Utilities",
          "Education",
          "Travel",
          "Developer",
          "System",
        ].map((c) => (
          <button
            key={c}
            className={category === c ? "selected" : ""}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {category === "Wallpapers" && (
        <div className="store-personalisation">
          {["aurora", "midnight", "dawn", "grid"]
            .filter((w) => w.includes(q.toLowerCase()) || !q)
            .map((w) => (
              <button key={w} onClick={() => s.pref({ wallpaper: w })}>
                <span className={"wallpaper-thumb wallpaper-" + w} />
                <strong>
                  {w === "aurora" ? "Orbit" : w[0].toUpperCase() + w.slice(1)}
                </strong>
                <small>
                  {s.settings.wallpaper === w ? "Applied" : "Apply wallpaper"}
                </small>
              </button>
            ))}
          <button onClick={() => s.open("settings", "Wallpapers")}>
            <Image size={30} />
            <strong>Your own wallpaper</strong>
            <small>Upload in Settings</small>
          </button>
        </div>
      )}
      {category === "Themes" && (
        <div className="store-personalisation">
          {(["dark", "light", "oled", "glass"] as const).map((t) => (
            <button key={t} onClick={() => s.pref({ theme: t })}>
              <span className={"store-theme-preview theme-" + t}>
                <span />
                <span />
                <span />
              </span>
              <strong>
                {t === "oled" ? "AMOLED" : t[0].toUpperCase() + t.slice(1)}
              </strong>
              <small>
                {s.settings.theme === t ? "Applied" : "Apply theme"}
              </small>
            </button>
          ))}
        </div>
      )}
      {category === "Widgets" && (
        <div className="store-widget-feature">
          <LayoutGrid size={45} />
          <h2>A desktop made by you.</h2>
          <p>
            Build from a clock, daily intention or breathing template. Import a
            widget shared with you, review its source, and save it to your
            desktop.
          </p>
          <button
            className="primary"
            onClick={() => {
              s.install("studio", true);
              s.open("studio");
            }}
          >
            Open PixelStudio
          </button>
        </div>
      )}
      <div className="store-grid">
        {apps
          .filter(
            (a) =>
              a.id !== "welcome" &&
              (category === "All apps" ||
                (category === "Installed" && s.installed.includes(a.id)) ||
                a.category === category) &&
              (a.name + " " + a.description)
                .toLowerCase()
                .includes(q.toLowerCase()),
          )
          .map((a) => (
            <article key={a.id}>
              <button
                className="store-app-info"
                onClick={() => setDetail(a.id)}
              >
                <AppIcon id={a.id} size={51} />
                <span>
                  <strong>{a.name}</strong>
                  <small>
                    {a.category} ·{" "}
                    {a.offline ? "Works offline" : "Internet required"}
                  </small>
                </span>
              </button>
              <p>{a.description}</p>
              <button
                className={s.installed.includes(a.id) ? "installed" : "install"}
                onClick={() =>
                  s.installed.includes(a.id)
                    ? s.open(a.id)
                    : s.install(a.id, true)
                }
              >
                {s.installed.includes(a.id) ? "Open" : "Install"}
                {s.installed.includes(a.id) && <Check size={13} />}
              </button>
            </article>
          ))}
      </div>
      <footer className="store-footer">
        <Shield size={16} />
        Curated built-in apps. No third-party executable packages are accepted
        in this version.
        <span className="spacer" />
        Versions and permissions are listed in each app.
      </footer>
      {app && (
        <div className="app-modal">
          <section className="store-detail">
            <button
              className="detail-close"
              aria-label="Close app details"
              onClick={() => setDetail(null)}
            >
              <X size={19} />
            </button>
            <AppIcon id={app.id} size={68} />
            <h2>{app.name}</h2>
            <p>{app.description}</p>
            <div>
              <span>{app.category}</span>
              <span>Version {app.version}</span>
              <span>{app.offline ? "Offline capable" : "Online app"}</span>
            </div>
            <h3>Application permissions</h3>
            <ul>
              {(app.permissions.length
                ? app.permissions
                : ["No data permissions required"]
              ).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="muted">
              Built-in apps share the local workspace. Connected websites run in
              isolated frames and use their own accounts.
            </p>
            <button
              className="primary"
              onClick={() => {
                if (!s.installed.includes(app.id)) s.install(app.id, true);
                else {
                  s.open(app.id);
                  setDetail(null);
                }
              }}
            >
              {s.installed.includes(app.id)
                ? "Open application"
                : "Install application"}
            </button>
            {!app.core && s.installed.includes(app.id) && (
              <button
                onClick={() => {
                  s.install(app.id, false);
                  setDetail(null);
                }}
              >
                Uninstall
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
