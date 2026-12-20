import { useState, type FormEvent } from "react";
import { Bookmark, ExternalLink, Play, Search, Trash2, Video } from "lucide-react";
import { youtubeEmbedUrl, youtubeVideoId, youtubeWatchUrl } from "../core/tube";
import "./tube.css";

type Saved = { id: string; name: string };
const KEY = "pixelos-tube-saved";
function readSaved(): Saved[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((item): item is Saved =>
      !!item && typeof item.id === "string" && youtubeVideoId(item.id) === item.id &&
      typeof item.name === "string").slice(0, 100) : [];
  } catch { return []; }
}

export default function PixelTube() {
  const [query, setQuery] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>(readSaved);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [theatre, setTheatre] = useState(false);
  const isSaved = saved.some(item => item.id === current);

  function openVideo(id: string) {
    setCurrent(id);
    setQuery(youtubeWatchUrl(id));
    setName(saved.find(item => item.id === id)?.name || "");
    setMessage("");
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const id = youtubeVideoId(query);
    if (!id) {
      setMessage("Paste a valid public YouTube video link, or use Search YouTube to find one.");
      return;
    }
    openVideo(id);
  }
  function updateSaved(items: Saved[]) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      setSaved(items);
      setMessage("");
    } catch {
      setMessage("Could not save this list in your browser.");
    }
  }
  function saveCurrent() {
    if (!current || isSaved) return;
    if (saved.length >= 100) {
      setMessage("Remove a saved video before adding another.");
      return;
    }
    updateSaved([{ id: current, name: name.trim().slice(0, 100) || "Video " + current }, ...saved]);
  }
  return (
    <section className={"tube-app" + (theatre ? " tube-theatre" : "")}>
      <header className="tube-header">
        <div className="tube-brand"><span><Play size={20} fill="currentColor" /></span><strong>PixelTube</strong></div>
        <a href="https://www.youtube.com/" target="_blank" rel="noopener">YouTube <ExternalLink size={14}/></a>
      </header>
      <form className="tube-search" onSubmit={submit}>
        <Search size={18} aria-hidden="true"/>
        <input aria-label="YouTube video link" placeholder="Paste a link or enter a search" value={query} onChange={e => {setQuery(e.target.value); setMessage("");}} required />
        <button type="submit"><Play size={15} /> Watch</button>
        <a href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(youtubeVideoId(query) ? "" : query.trim())} target="_blank" rel="noopener"><Search size={15}/> Search YouTube</a>
      </form>
      {message && <p role="status" className="tube-message">{message}</p>}
      <main className="tube-layout">
        <div className="tube-main">
          {current ? (
            <>
              <div className="tube-player">
                <iframe key={current} title="YouTube video player" src={youtubeEmbedUrl(current)}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen />
              </div>
              <div className="tube-actions">
                <a href={youtubeWatchUrl(current)} target="_blank" rel="noopener"><ExternalLink size={15}/> Open on YouTube</a>
                <button type="button" aria-pressed={theatre} onClick={() => setTheatre(!theatre)}>{theatre ? "Exit theatre" : "Theatre mode"}</button>
              </div>
              <div className="tube-save">
                <input value={name} onChange={e => setName(e.target.value)} aria-label="Saved video title" placeholder="Optional title for your watchlist" maxLength={100} />
                <button type="button" disabled={isSaved} onClick={saveCurrent}><Bookmark size={16} /> {isSaved ? "Saved" : "Save video"}</button>
              </div>
              <p className="tube-note">Playback is provided by YouTube. Some videos are unavailable for embedding.</p>
            </>
          ) : (
            <div className="tube-empty">
              <div className="tube-empty-icon"><Video size={38} strokeWidth={1.5}/></div>
              <h2>Watch a video.</h2>
              <p>Find a public video on YouTube, then paste its link to open it here.</p>
              <a href="https://www.youtube.com/results?search_query=" target="_blank" rel="noopener"><Search size={17}/> Find a video <ExternalLink size={14}/></a>
            </div>
          )}
        </div>
        {!theatre && <aside className="tube-library">
          <h3><Bookmark size={17}/> Watchlist <span>{saved.length}</span></h3>
          {saved.length === 0 ? <p>Save videos to come back to them later. This list stays on this device.</p> :
          <ul>{saved.map(item => <li key={item.id}>
            <button type="button" className="tube-saved-video" onClick={() => openVideo(item.id)}><span><Play size={17}/></span><div><strong>{item.name}</strong><small>YouTube video</small></div></button>
            <button type="button" className="tube-remove" aria-label={"Remove " + item.name} onClick={() => updateSaved(saved.filter(v => v.id !== item.id))}><Trash2 size={16}/></button>
          </li>)}</ul>}
        </aside>}
      </main>
    </section>
  );
}
