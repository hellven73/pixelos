import { useEffect, useState } from "react";
import { Search, Play, Plus, Check, X, ExternalLink, Film } from "lucide-react";
import DOMPurify from "dompurify";
import { useExperience } from "../core/experience";
type Show = {
  id: number;
  name: string;
  genres: string[];
  summary: string | null;
  image: { medium: string; original: string } | null;
  rating: { average: number | null };
  premiered: string | null;
  url: string;
  officialSite: string | null;
  status: string;
};
type Episode = {
  id: number;
  name: string;
  season: number;
  number: number;
  airdate: string;
  summary: string | null;
};
const entertainmentUrl =
  "https://green-apple.worldcupeverybodyjump.workers.dev";
export default function Entertainment() {
  const x = useExperience();
  const [shows, setShows] = useState<Show[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("Discover");
  const [genre, setGenre] = useState("All genres");
  const [detail, setDetail] = useState<Show | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [embed, setEmbed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          q.trim()
            ? "https://api.tvmaze.com/search/shows?q=" + encodeURIComponent(q)
            : "https://api.tvmaze.com/shows?page=1",
          { signal: controller.signal },
        );
        if (!res.ok) throw Error("Catalogue is temporarily unavailable.");
        const data = await res.json();
        let found: Show[] = q.trim()
          ? data.map((d: { show: Show }) => d.show)
          : data.slice(0, 75);
        if (category === "My list") {
          const saved = await Promise.all(
            x.watchlist
              .filter((id) => !found.some((s) => String(s.id) === id))
              .slice(0, 50)
              .map((id) =>
                fetch(
                  "https://api.tvmaze.com/shows/" + encodeURIComponent(id),
                  { signal: controller.signal },
                )
                  .then((r) => (r.ok ? r.json() : null))
                  .catch(() => null),
              ),
          );
          found = [...found, ...saved.filter(Boolean)];
        }
        setShows(found);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            "Could not load the TV catalogue. Check your connection and try searching again.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [q, category]);
  useEffect(() => {
    setEpisodes([]);
    if (!detail) return;
    const c = new AbortController();
    fetch(`https://api.tvmaze.com/shows/${detail.id}/episodes`, {
      signal: c.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setEpisodes)
      .catch(() => {});
    return () => c.abort();
  }, [detail?.id]);
  const list = shows.filter(
    (s) =>
      (genre === "All genres" || s.genres.includes(genre)) &&
      (category !== "My list" || x.watchlist.includes(String(s.id))),
  );
  const hero = list[0];
  const toggle = (show: Show) =>
    x.patch({
      watchlist: x.watchlist.includes(String(show.id))
        ? x.watchlist.filter((v) => v !== String(show.id))
        : [...x.watchlist, String(show.id)],
    });
  return (
    <div className="entertainment-app">
      <header className="cinema-nav">
        <strong>
          <Film size={18} />
          PIXEL<span>WATCH</span>
        </strong>
        <nav>
          {["Discover", "My list"].map((c) => (
            <button
              className={category === c ? "selected" : ""}
              key={c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </nav>
        <label>
          <Search size={16} />
          <input
            aria-label="Search television"
            placeholder="Search shows"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <button onClick={() => setEmbed(!embed)}>
          {embed ? "Catalogue" : "Connected player"}
          <ExternalLink size={14} />
        </button>
      </header>
      {embed ? (
        <div className="connected-player">
          <div className="embed-notice">
            External service. Availability and playback rights are managed by
            its operator. If embedding is blocked,{" "}
            <a
              href={entertainmentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              open in browser
            </a>
            .
          </div>
          <iframe
            title="Connected entertainment service"
            src={entertainmentUrl}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            allow="fullscreen"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <>
          <section
            className="cinema-hero"
            style={
              hero?.image
                ? {
                    backgroundImage: `linear-gradient(90deg,#09090fe8,#09090f55),linear-gradient(0deg,#09090f,transparent),url(${hero.image.original})`,
                  }
                : undefined
            }
          >
            <div>
              <span className="eyebrow">TELEVISION, DISCOVERED</span>
              <h1>
                {loading
                  ? "Find your next story."
                  : hero?.name || "Your next story awaits."}
              </h1>
              {hero ? (
                <>
                  <div className="cinema-meta">
                    {hero.premiered?.slice(0, 4)} · {hero.genres.join(" / ")}{" "}
                    {hero.rating.average ? `· ${hero.rating.average}/10` : ""}
                  </div>
                  <p>
                    {DOMPurify.sanitize(hero.summary || "", {
                      ALLOWED_TAGS: [],
                    }).slice(0, 240)}
                  </p>
                  <div>
                    <button
                      className="cinema-primary"
                      onClick={() => setDetail(hero)}
                    >
                      Explore show
                    </button>
                    <button onClick={() => toggle(hero)}>
                      {x.watchlist.includes(String(hero.id)) ? (
                        <Check size={16} />
                      ) : (
                        <Plus size={16} />
                      )}
                      My list
                    </button>
                  </div>
                </>
              ) : (
                <p>Discover shows, explore episodes and keep a watchlist.</p>
              )}
            </div>
          </section>
          <section className="cinema-library">
            <div className="cinema-library-head">
              <h2>
                {category === "My list"
                  ? "Your watchlist"
                  : "Explore television"}
              </h2>
              <select
                aria-label="Filter genres"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
              >
                {["All genres", ...new Set(shows.flatMap((s) => s.genres))].map(
                  (g) => (
                    <option key={g}>{g}</option>
                  ),
                )}
              </select>
            </div>
            {loading ? (
              <p role="status">Loading catalogue…</p>
            ) : error ? (
              <p role="alert">{error}</p>
            ) : !list.length ? (
              <p>
                No shows here yet. Search for a title or save one to your list.
              </p>
            ) : (
              <div className="cinema-grid">
                {list.map((show) => (
                  <button
                    key={show.id}
                    className="show-card"
                    onClick={() => setDetail(show)}
                  >
                    {show.image ? (
                      <img src={show.image.medium} alt="" loading="lazy" />
                    ) : (
                      <div className="show-no-image">
                        <Film size={36} />
                      </div>
                    )}
                    <strong>{show.name}</strong>
                    <small>{show.genres.slice(0, 2).join(" · ")}</small>
                  </button>
                ))}
              </div>
            )}
            <footer>
              Catalogue and images:{" "}
              <a
                href="https://www.tvmaze.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                TVMaze
              </a>{" "}
              (CC BY-SA). Discovery only; no unauthorised playback is provided.
            </footer>
          </section>
        </>
      )}
      {detail && (
        <div className="app-modal">
          <section className="show-detail">
            <button
              aria-label="Close show details"
              className="detail-close"
              onClick={() => setDetail(null)}
            >
              <X />
            </button>
            <span className="eyebrow">{detail.status}</span>
            <h1>{detail.name}</h1>
            <div
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(
                  detail.summary || "No summary available.",
                ),
              }}
            />
            <div className="show-actions">
              <button onClick={() => toggle(detail)}>
                {x.watchlist.includes(String(detail.id)) ? (
                  <Check size={16} />
                ) : (
                  <Plus size={16} />
                )}
                My list
              </button>
              <a
                href={detail.officialSite || detail.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Official information
                <ExternalLink size={15} />
              </a>
              <a
                href={
                  "https://www.youtube.com/results?search_query=" +
                  encodeURIComponent(detail.name + " official trailer")
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                <Play size={15} />
                Find official trailer
              </a>
            </div>
            <h3>Episodes</h3>
            {episodes.length ? (
              episodes.map((e) => (
                <article key={e.id}>
                  <strong>
                    S{e.season} · E{e.number} — {e.name}
                  </strong>
                  <small>{e.airdate}</small>
                  <p>
                    {DOMPurify.sanitize(e.summary || "", { ALLOWED_TAGS: [] })}
                  </p>
                </article>
              ))
            ) : (
              <p>Episode information is unavailable or loading.</p>
            )}
            <a href={detail.url} target="_blank" rel="noopener noreferrer">
              Source: TVMaze
            </a>
          </section>
        </div>
      )}
    </div>
  );
}
