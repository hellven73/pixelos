import { useRef, useState, useEffect } from "react";
import {
  Music2,
  Images,
  Upload,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Plus,
  Trash2,
  FolderHeart,
} from "lucide-react";
import { useOS, importFiles, download } from "../core/store";
export default function Media({ kind }: { kind: "music" | "photos" }) {
  const s = useOS();
  const isMusic = kind === "music";
  const media = s.files.filter(
    (f) =>
      !f.trash &&
      f.kind === "file" &&
      f.mime.startsWith(isMusic ? "audio/" : "image/"),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [slide, setSlide] = useState(false);
  const [album, setAlbum] = useState("All");
  const [albums, setAlbums] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(
        localStorage.getItem("pixelos-" + kind + "-albums") || "{}",
      );
    } catch {
      return {};
    }
  });
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const current = media.find((f) => f.id === selected);
  const visible =
    album === "All"
      ? media
      : media.filter((f) => albums[album]?.includes(f.id));
  useEffect(() => {
    localStorage.setItem("pixelos-" + kind + "-albums", JSON.stringify(albums));
  }, [albums]);
  useEffect(() => {
    if (audio.current) audio.current.volume = s.settings.volume;
  }, [s.settings.volume]);
  useEffect(() => {
    if (!isMusic) return;
    dispatchEvent(
      new CustomEvent("pixelos-media", {
        detail: current ? { title: current.name, playing } : null,
      }),
    );
  }, [current?.name, playing, isMusic]);
  useEffect(() => {
    if (!isMusic) return;
    const toggle = () => {
      if (!audio.current) return;
      if (audio.current.paused)
        void audio.current
          .play()
          .then(() => setPlaying(true))
          .catch(() => {});
      else {
        audio.current.pause();
        setPlaying(false);
      }
    };
    addEventListener("pixelos-media-toggle", toggle);
    return () => {
      removeEventListener("pixelos-media-toggle", toggle);
      dispatchEvent(new CustomEvent("pixelos-media", { detail: null }));
    };
  }, [isMusic]);
  const next = (direction = 1) => {
    const list = visible.length ? visible : media;
    if (!list.length) return;
    const i = list.findIndex((f) => f.id === selected);
    setSelected(
      list[
        shuffle
          ? Math.floor(Math.random() * list.length)
          : (i + direction + list.length) % list.length
      ].id,
    );
    setZoom(1);
    setRotation(0);
  };
  useEffect(() => {
    if (isMusic && current && audio.current) {
      audio.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [selected]);
  useEffect(() => {
    if (!slide || isMusic) return;
    const t = setInterval(() => next(1), 3500);
    return () => clearInterval(t);
  }, [slide, selected, visible.length]);
  async function exportImage() {
    if (!current || !canvas.current) return;
    const img = new Image();
    img.onload = () => {
      const c = canvas.current!;
      const swapped = rotation % 180 !== 0;
      c.width = swapped ? img.naturalHeight : img.naturalWidth;
      c.height = swapped ? img.naturalWidth : img.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.filter = `brightness(${brightness}%)`;
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      c.toBlob((b) => {
        if (b)
          download(current.name.replace(/\.[^.]+$/, "") + "-edited.png", b);
      }, "image/png");
    };
    img.src = current.content;
  }
  function choose(id: string) {
    setSelected(id);
    setZoom(1);
    setRotation(0);
    setBrightness(100);
  }
  return (
    <div className="media-app split-app">
      <aside className="app-sidebar">
        <div className="sidebar-label">
          YOUR {isMusic ? "LISTENING ROOM" : "GALLERY"}
        </div>
        <button
          className={album === "All" ? "selected" : ""}
          onClick={() => setAlbum("All")}
        >
          {isMusic ? <Music2 size={17} /> : <Images size={17} />}All{" "}
          {isMusic ? "tracks" : "photos"}
        </button>
        {Object.keys(albums).map((name) => (
          <button
            key={name}
            className={album === name ? "selected" : ""}
            onClick={() => setAlbum(name)}
          >
            <FolderHeart size={17} />
            {name}
          </button>
        ))}
        <button
          onClick={() => {
            const name = prompt(isMusic ? "Playlist name" : "Album name");
            if (name?.trim()) {
              setAlbums((a) => ({ ...a, [name.trim()]: a[name.trim()] || [] }));
              setAlbum(name.trim());
            }
          }}
        >
          <Plus size={16} />
          New {isMusic ? "playlist" : "album"}
        </button>
        <div className="sidebar-bottom">
          {media.length} local {isMusic ? "tracks" : "images"}
          <small>Imported files stay in this browser.</small>
        </div>
      </aside>
      <main className="media-main">
        <header className="app-toolbar">
          <strong>
            {album === "All"
              ? isMusic
                ? "Your soundtrack"
                : "Little moments, kept."
              : album}
          </strong>
          <span className="spacer" />
          {album !== "All" && (
            <button
              aria-label="Delete album"
              onClick={() => {
                setAlbums((a) => {
                  const next = { ...a };
                  delete next[album];
                  return next;
                });
                setAlbum("All");
              }}
            >
              <Trash2 size={16} />
            </button>
          )}
          <button onClick={() => upload.current?.click()}>
            <Upload size={16} />
            Import {isMusic ? "audio" : "images"}
          </button>
          <input
            ref={upload}
            hidden
            type="file"
            multiple
            accept={isMusic ? "audio/*" : "image/*"}
            onChange={(e) => {
              if (e.target.files)
                void importFiles(
                  e.target.files,
                  isMusic ? "music" : "pictures",
                );
              e.target.value = "";
            }}
          />
        </header>
        {!media.length ? (
          <div className="empty media-empty">
            {isMusic ? <Music2 size={52} /> : <Images size={52} />}
            <h2>{isMusic ? "Set the mood." : "Make room for memories."}</h2>
            <p>
              Import your{" "}
              {isMusic ? "MP3, WAV or other browser-supported audio" : "photos"}{" "}
              to get started.
            </p>
            <button className="primary" onClick={() => upload.current?.click()}>
              <Upload size={16} />
              Choose files
            </button>
          </div>
        ) : isMusic ? (
          <>
            <div className="music-hero">
              <div className={"album-art " + (playing ? "playing" : "")}>
                <Music2 size={65} strokeWidth={1} />
                <div className="record-ring" />
              </div>
              <div>
                <span className="eyebrow">YOUR LOCAL LISTENING ROOM</span>
                <h1>
                  {current?.name.replace(/\.[^.]+$/, "") ||
                    "A little background magic."}
                </h1>
                <p>
                  {current
                    ? "Local audio · " +
                      (album === "All" ? "Your collection" : album)
                    : "Pick a track. Find your rhythm."}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    if (!selected && visible[0]) setSelected(visible[0].id);
                    else if (audio.current) {
                      if (playing) audio.current.pause();
                      else
                        audio.current
                          .play()
                          .catch(() =>
                            s.notify(
                              "Playback unavailable",
                              "This audio format may not be supported.",
                            ),
                          );
                      setPlaying(!playing);
                    }
                  }}
                >
                  {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
                  {playing ? "Pause" : "Play"}
                </button>
              </div>
            </div>
            <div className="track-list">
              {visible.map((f, i) => (
                <div key={f.id} className={f.id === selected ? "selected" : ""}>
                  <button onClick={() => choose(f.id)}>
                    <small>{String(i + 1).padStart(2, "0")}</small>
                    <Music2 size={16} />
                    <strong>{f.name}</strong>
                  </button>
                  <select
                    aria-label={"Add " + f.name + " to playlist"}
                    value=""
                    onChange={(e) => {
                      if (e.target.value)
                        setAlbums((a) => ({
                          ...a,
                          [e.target.value]: [
                            ...new Set([...(a[e.target.value] || []), f.id]),
                          ],
                        }));
                    }}
                  >
                    <option value="">Add to playlist</option>
                    {Object.keys(albums).map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                  {album !== "All" && (
                    <button
                      aria-label="Remove from playlist"
                      onClick={() =>
                        setAlbums((a) => ({
                          ...a,
                          [album]: a[album].filter((id) => id !== f.id),
                        }))
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="photo-grid">
              {visible.map((f) => (
                <div key={f.id} className={f.id === selected ? "selected" : ""}>
                  <button onClick={() => choose(f.id)}>
                    <img src={f.content} alt={f.name} />
                    <span>{f.name}</span>
                  </button>
                  <select
                    aria-label={"Add " + f.name + " to album"}
                    value=""
                    onChange={(e) => {
                      if (e.target.value)
                        setAlbums((a) => ({
                          ...a,
                          [e.target.value]: [
                            ...new Set([...(a[e.target.value] || []), f.id]),
                          ],
                        }));
                    }}
                  >
                    <option value="">Add to album</option>
                    {Object.keys(albums).map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            {current && (
              <div className="photo-view">
                <div className="photo-tools">
                  <strong>{current.name}</strong>
                  <span className="spacer" />
                  <button title="Previous image" onClick={() => next(-1)}>
                    <SkipBack size={16} />
                  </button>
                  <button title="Next image" onClick={() => next()}>
                    <SkipForward size={16} />
                  </button>
                  <button
                    title="Zoom in"
                    onClick={() => setZoom((z) => Math.min(5, z + 0.25))}
                  >
                    <ZoomIn size={16} />
                  </button>
                  <button
                    title="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
                  >
                    <ZoomOut size={16} />
                  </button>
                  <button
                    title="Rotate image"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                  >
                    <RotateCw size={16} />
                  </button>
                  <button
                    title="Slideshow"
                    className={slide ? "active" : ""}
                    onClick={() => setSlide(!slide)}
                  >
                    {slide ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <button title="Export edited image" onClick={exportImage}>
                    <Download size={16} />
                  </button>
                  <button
                    onClick={() => {
                      setSelected(null);
                      setSlide(false);
                    }}
                  >
                    Close
                  </button>
                </div>
                <div className="photo-stage">
                  <img
                    src={current.content}
                    alt={current.name}
                    style={{
                      transform: `scale(${zoom}) rotate(${rotation}deg)`,
                      filter: `brightness(${brightness}%)`,
                    }}
                  />
                </div>
                <label>
                  Brightness
                  <input
                    aria-label="Image brightness"
                    type="range"
                    min="25"
                    max="175"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                  />
                  {brightness}%
                </label>
                <canvas hidden ref={canvas} />
              </div>
            )}
          </>
        )}
        {isMusic && (
          <div className="music-player">
            <audio
              ref={audio}
              src={current?.content}
              loop={repeat}
              onTimeUpdate={() => setProgress(audio.current?.currentTime || 0)}
              onLoadedMetadata={() => {
                setDuration(audio.current?.duration || 0);
                if (audio.current) audio.current.volume = s.settings.volume;
              }}
              onEnded={() => {
                if (media.length > 1) next();
                else setPlaying(false);
              }}
              onPause={() => setPlaying(false)}
              onPlay={() => setPlaying(true)}
              onError={() =>
                s.notify(
                  "Audio could not play",
                  "Choose a browser-supported audio format.",
                )
              }
            />
            <div className="player-track">
              <Music2 size={22} />
              <span>
                {current?.name || "Nothing playing"}
                <small>Local playback</small>
              </span>
            </div>
            <div className="player-centre">
              <div>
                <button
                  title="Shuffle"
                  className={shuffle ? "active" : ""}
                  onClick={() => setShuffle(!shuffle)}
                >
                  <Shuffle size={15} />
                </button>
                <button title="Previous track" onClick={() => next(-1)}>
                  <SkipBack size={18} />
                </button>
                <button
                  className="play-button"
                  aria-label={playing ? "Pause music" : "Play music"}
                  onClick={() => {
                    if (!selected && visible[0]) setSelected(visible[0].id);
                    else if (audio.current) {
                      if (playing) audio.current.pause();
                      else audio.current.play().catch(() => {});
                    }
                  }}
                >
                  {playing ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <button title="Next track" onClick={() => next()}>
                  <SkipForward size={18} />
                </button>
                <button
                  title="Repeat"
                  className={repeat ? "active" : ""}
                  onClick={() => setRepeat(!repeat)}
                >
                  <Repeat size={15} />
                </button>
              </div>
              <label>
                <small>
                  {Math.floor(progress / 60)}:
                  {String(Math.floor(progress % 60)).padStart(2, "0")}
                </small>
                <input
                  aria-label="Playback position"
                  type="range"
                  min="0"
                  max={duration || 1}
                  step=".1"
                  value={Math.min(progress, duration || 1)}
                  onChange={(e) => {
                    if (audio.current)
                      audio.current.currentTime = Number(e.target.value);
                  }}
                />
                <small>
                  {Math.floor(duration / 60)}:
                  {String(Math.floor(duration % 60)).padStart(2, "0")}
                </small>
              </label>
            </div>
            <label className="player-volume">
              <Volume2 size={16} />
              <input
                aria-label="Music volume"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={s.settings.volume}
                onChange={(e) => s.pref({ volume: Number(e.target.value) })}
              />
            </label>
          </div>
        )}
      </main>
    </div>
  );
}
