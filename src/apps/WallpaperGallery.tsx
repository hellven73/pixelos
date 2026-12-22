import { useRef, useState } from "react";
import {
  Heart,
  ImagePlus,
  Search,
  Shuffle,
  Monitor,
  LockKeyhole,
  Check,
  Images,
  ArrowLeft,
} from "lucide-react";
import { useOS } from "../core/store";
import { wallpapers, wallpaperStyle, type Wallpaper } from "../core/wallpapers";
import "./wallpaperGallery.css";
const categories = [
  "All",
  "Dark",
  "Abstract",
  "Space",
  "Nature",
  "Technology",
  "Architecture",
  "Motion",
];
export default function WallpaperGallery() {
  const s = useOS(),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("All"),
    [tab, setTab] = useState("Explore"),
    [selected, setSelected] = useState<Wallpaper | null>(null),
    [status, setStatus] = useState(""),
    [custom, setCustom] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const favorites = s.settings.wallpaperFavorites;
  const results = wallpapers.filter(
    (w) =>
      (category === "All" || w.category === category) &&
      (tab !== "Favourites" || favorites.includes(w.id)) &&
      (w.name + " " + w.category).toLowerCase().includes(query.toLowerCase()),
  );
  function favorite(id: string) {
    s.pref({
      wallpaperFavorites: favorites.includes(id)
        ? favorites.filter((f) => f !== id)
        : [...favorites, id],
    });
  }
  function apply(target: "desktop" | "lock" | "both") {
    if (!selected) return;
    const id = selected.id,
      image = id === "custom" ? custom : "";
    s.pref({
      ...(target === "desktop" || target === "both"
        ? { wallpaper: id, ...(image ? { customWallpaper: image } : {}) }
        : {}),
      ...(target === "lock" || target === "both"
        ? {
            lockWallpaper: id,
            ...(image ? { customLockWallpaper: image } : {}),
          }
        : {}),
    });
    setStatus(
      "Applied to " +
        (target === "both"
          ? "desktop & lock screen"
          : target === "lock"
            ? "lock screen"
            : "desktop"),
    );
    s.notify(
      selected.name,
      "Wallpaper updated.",
      "wallpapers",
      "PixelWallpapers",
    );
  }
  function preview(w: Wallpaper) {
    setSelected(w);
    setStatus("");
  }
  return (
    <div className="px-wall-gallery">
      <header>
        <div>
          <h1>PixelWallpapers</h1>
          <p>{wallpapers.length} wallpapers · Make it yours.</p>
        </div>
        <button onClick={() => input.current?.click()}>
          <ImagePlus size={17} /> Import image
        </button>
        <input
          ref={input}
          hidden
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (
              !file.type.startsWith("image/") ||
              file.size > 2 * 1024 * 1024
            ) {
              setStatus("Choose an image under 2 MB.");
              return;
            }
            const r = new FileReader();
            r.onload = () => {
              setCustom(String(r.result));
              preview({
                id: "custom",
                name: file.name,
                category: "Personal",
                background: "",
              });
            };
            r.readAsDataURL(file);
            e.target.value = "";
          }}
        />
      </header>
      {selected ? (
        <section className="px-wall-detail">
          <button
            className="px-wall-back"
            onClick={() => {
              setSelected(null);
              setStatus("");
            }}
          >
            <ArrowLeft size={16} /> Back to gallery
          </button>
          <div
            className="px-wall-detail-image"
            style={wallpaperStyle(selected.id, custom, true)}
          />
          <div className="px-wall-detail-info">
            <div>
              <small>{selected.category}</small>
              <h2>{selected.name}</h2>
              <p>
                {selected.credit ||
                  (selected.id === "custom"
                    ? "Personal image"
                    : "PixelOS original collection")}{" "}
                {selected.remote && (
                  <a
                    href={selected.source || "https://svs.gsfc.nasa.gov/"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {" "}
                    · {selected.credit || "Online source"} · {selected.resolution || "Online media"}
                  </a>
                )}
              </p>
            </div>
            {selected.id !== "custom" && (
              <button
                aria-label="Toggle favourite"
                aria-pressed={favorites.includes(selected.id)}
                onClick={() => favorite(selected.id)}
              >
                <Heart
                  fill={
                    favorites.includes(selected.id) ? "currentColor" : "none"
                  }
                />
              </button>
            )}
          </div>
          <div className="px-wall-actions">
            <button onClick={() => apply("desktop")}>
              <Monitor size={17} /> Desktop
            </button>
            <button onClick={() => apply("lock")}>
              <LockKeyhole size={17} /> Lock screen
            </button>
            <button className="px-wall-primary" onClick={() => apply("both")}>
              <Check size={17} /> Apply to both
            </button>
          </div>
          <p role="status">{status}</p>
        </section>
      ) : (
        <>
          <div className="px-wall-toolbar">
            <div className="px-wall-tabs">
              {["Explore", "Favourites"].map((t) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {t === "Favourites" && <Heart size={15} />} {t}
                </button>
              ))}
            </div>
            <label>
              <Search size={17} />
              <input
                aria-label="Search wallpapers"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search wallpapers"
              />
            </label>
            <button
              aria-label="Random wallpaper"
              disabled={!results.length}
              onClick={() =>
                preview(results[Math.floor(Math.random() * results.length)])
              }
            >
              <Shuffle size={18} />
            </button>
          </div>
          {tab === "Explore" && category === "All" && !query && (
            <button
              className="px-wall-feature"
              style={wallpaperStyle("monolith")}
              onClick={() => preview(wallpapers[0])}
            >
              <div>
                <small>PIXEL ORIGINALS</small>
                <h2>Monolith Chrome</h2>
                <span>Explore the collection →</span>
              </div>
            </button>
          )}
          <nav className="px-wall-categories" aria-label="Wallpaper categories">
            {categories.map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </nav>
          <div className="px-wall-grid">
            {results.map((w) => (
              <article key={w.id}>
                <button
                  className="px-wall-thumb"
                  style={wallpaperStyle(w.id, "", true)}
                  aria-label={"Preview " + w.name}
                  onClick={() => preview(w)}
                >
                  {w.video && <span className="px-wall-motion">● LIVE WALLPAPER</span>}
                  {s.settings.wallpaper === w.id && (
                    <span className="px-wall-applied">
                      <Check size={12} /> Desktop
                    </span>
                  )}
                </button>
                <div>
                  <button className="px-wall-name" onClick={() => preview(w)}>
                    <strong>{w.name}</strong>
                    <small>
                      {w.category}
                      {w.resolution ? " · " + w.resolution : w.remote ? " · NASA" : ""}
                    </small>
                  </button>
                  <button
                    aria-label={"Favourite " + w.name}
                    aria-pressed={favorites.includes(w.id)}
                    onClick={() => favorite(w.id)}
                  >
                    <Heart
                      size={17}
                      fill={favorites.includes(w.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!results.length && (
            <div className="px-wall-empty">
              <Images size={30} />
              <p>No wallpapers here yet.</p>
            </div>
          )}
          {status && <p role="status">{status}</p>}
        </>
      )}
    </div>
  );
}
