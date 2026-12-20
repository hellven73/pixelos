import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Bookmark, ChevronDown, Compass, Clapperboard, ExternalLink, Flame, Play, Search, Trash2, Video, X } from "lucide-react";
import { youtubeEmbedUrl, youtubeVideoId, youtubeWatchUrl } from "../core/tube";
import { filterTubeVideos, tubeCategories, tubeThumbnail, validateTubeFeed, mergeTubeVideos, searchTube, tubeDuration, type TubeCategory, type TubeFeed, type TubeVideo } from "../core/tubeFeed";
import initialFeed from "../../public/tube-feed.json";
import "./tube.css";

type TubeView = "discover" | "shorts" | "saved" | "watch";
type Saved = { id: string; name: string };
const KEY = "pixelos-tube-saved";
const FEATURED_CHANNEL = "UCAjipR1MDND0A7sPTH0yvvA";
function readSaved(): Saved[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((item): item is Saved =>
      !!item && typeof item.id === "string" && youtubeVideoId(item.id) === item.id &&
      typeof item.name === "string").slice(0, 100) : [];
  } catch { return []; }
}
const compact = (n: number) => Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const dateLabel = (date: string) => Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date));

function Thumbnail({id, title, large = false, short = false, duration}: {id: string; title: string; large?: boolean; short?: boolean; duration?: number}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id]);
  return <div className={"tube-thumb" + (large ? " tube-thumb-large" : "") + (short ? " tube-thumb-short" : "")}>
    {!failed ? <img src={tubeThumbnail(id)} alt="" loading={large ? "eager" : "lazy"} onError={() => setFailed(true)} /> : <div className="tube-thumb-fallback"><Video size={32}/></div>}
    <span className="tube-thumb-play" aria-hidden="true"><Play size={19} fill="currentColor"/></span>
    {tubeDuration(duration) && <span className="tube-duration">{tubeDuration(duration)}</span>}
    <span className="tube-sr-only">{title}</span>
  </div>;
}
function VideoCard({video, open, saved, toggleSave}: {video: TubeVideo; open: () => void; saved: boolean; toggleSave: () => void}) {
  return <article className="tube-card">
    <button type="button" className="tube-card-open" onClick={open} aria-label={"Watch " + video.title}>
      <Thumbnail id={video.id} title={video.title} short={video.isShort === true} duration={video.durationSeconds}/>
      <div className="tube-card-info">
        <div className="tube-channel-dot" aria-hidden="true">{video.channel.slice(0,1)}</div>
        <div><h3>{video.title}</h3><p>{video.channel}</p><small>{typeof video.views === "number" && Number.isFinite(video.views) && video.views >= 0 ? compact(video.views) + " views · " : ""}{dateLabel(video.published)}</small></div>
      </div>
    </button>
    <button className={"tube-card-save" + (saved ? " is-saved" : "")} aria-label={(saved ? "Remove saved " : "Save ") + video.title} aria-pressed={saved} onClick={toggleSave}><Bookmark size={17} fill={saved ? "currentColor" : "none"}/></button>
  </article>;
}

export default function PixelTube() {
  const [feed, setFeed] = useState<TubeFeed>(() => validateTubeFeed(initialFeed));
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [category, setCategory] = useState<TubeCategory>("All");
  const [sort, setSort] = useState<"latest"|"popular"|"relevance">("latest");
  const [view, setView] = useState<TubeView>("discover");
  const [previousView, setPreviousView] = useState<"discover" | "shorts" | "saved">("discover");
  const [current, setCurrent] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>(readSaved);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [theatre, setTheatre] = useState(false);
  const [limit, setLimit] = useState(24);
  const [channelOnly, setChannelOnly] = useState(false);
  const [remote, setRemote] = useState<{key:string;videos:TubeVideo[];next:string|null;status:"idle"|"loading"|"ready"|"error"}>({key:"",videos:[],next:null,status:"idle"});
  const remoteAbort = useRef<AbortController | null>(null);
  const searchKey = submitted && !channelOnly ? "search:" + submitted + ":" + sort : !submitted && category === "All" && sort === "latest" ? "discover" : "";
  const remoteCurrent = searchKey && remote.key === searchKey ? remote : null;
  const allVideos = mergeTubeVideos(feed.videos, remoteCurrent?.videos || []);
  const activeRemote = useRef(new Map<string, TubeVideo>());
  const app = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const active = allVideos.find(v => v.id === current) || (current ? activeRemote.current.get(current) : undefined);
  const isSaved = saved.some(item => item.id === current);
  const selectView = (newView: TubeView) => { setView(newView); app.current?.scrollTo({top:0}); };
  useEffect(() => {
    const controller = new AbortController();
    fetch("./tube-feed.json", {signal:controller.signal, cache:"no-cache"})
      .then(r => { if (!r.ok) throw new Error("Feed unavailable"); return r.json(); })
      .then(data => {const candidate = validateTubeFeed(data); if (candidate.videos.length) setFeed(candidate);})
      .catch(() => {/* bundled snapshot remains usable */});
    return () => controller.abort();
  }, []);

  function openVideo(id: string) {
    if (view !== "watch") setPreviousView(view);
    setCurrent(id);
    const existing = allVideos.find(v => v.id === id) || activeRemote.current.get(id);
    setName(saved.find(item => item.id === id)?.name || existing?.title || "");
    setMessage("");
    setTheatre(false);
    selectView("watch");
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const id = youtubeVideoId(query);
    if (id) { openVideo(id); return; }
    if (/^https?:\/\//i.test(query.trim())) {
      setMessage("Paste a valid public YouTube video link.");
      return;
    }
    setMessage("");
    setCategory("All");
    setChannelOnly(false);
    setSubmitted(query.trim().slice(0,100));
    setSort(query.trim() ? "relevance" : "latest");
    setLimit(24);
    selectView("discover");
  }
  function home() {
    setChannelOnly(false); setQuery(""); setSubmitted(""); setCategory("All"); setSort("latest"); setLimit(24);
    setMessage(""); selectView("discover");
  }
  function openShorts() {
    setChannelOnly(false); setQuery(""); setSubmitted(""); setCategory("All"); setSort("latest"); setLimit(24); setMessage(""); selectView("shorts");
  }
  function fetchRemote(key: string, next: string | null = null) {
    if (!key || remoteCurrent?.status === "loading") return;
    remoteAbort.current?.abort();
    const controller = new AbortController();
    remoteAbort.current = controller;
    setRemote(prev => ({key,videos:next && prev.key===key?prev.videos:[],next:next || null,status:"loading"}));
    searchTube(key === "discover" ? "" : submitted, key === "discover" ? "discover" : "search", sort, next, controller.signal)
      .then(page => {
        if (controller.signal.aborted) return;
        page.videos.forEach(v => activeRemote.current.set(v.id,v));
        setRemote(prev => prev.key===key ? {key,videos:mergeTubeVideos(prev.videos,page.videos),next:page.nextPageToken===next?null:page.nextPageToken,status:"ready"} : prev);
      })
      .catch(() => { if (!controller.signal.aborted) setRemote(prev => prev.key===key?{...prev,status:"error"}:prev); });
  }
  useEffect(() => {
    if (searchKey.startsWith("search:")) fetchRemote(searchKey);
    else if (remote.key !== searchKey) {remoteAbort.current?.abort();setRemote({key:searchKey,videos:[],next:null,status:"idle"});}
    return () => remoteAbort.current?.abort();
  }, [searchKey]);
  function updateSaved(items: Saved[]) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      setSaved(items);
      setMessage("");
    } catch { setMessage("Could not save this list in your browser."); }
  }
  function toggleSaved(id: string, title: string) {
    if (saved.some(item => item.id === id)) {
      updateSaved(saved.filter(item => item.id !== id)); return;
    }
    if (saved.length >= 100) {setMessage("Remove a saved video before adding another."); return;}
    updateSaved([{ id, name: title.trim().slice(0,240) || "Video " + id }, ...saved]);
  }

  const shorts = view === "shorts";
  const localResults = filterTubeVideos(shorts ? feed.videos.filter(v => v.isShort === true) : channelOnly ? feed.videos.filter(v=>v.channelId===FEATURED_CHANNEL) : submitted ? feed.videos : feed.videos.filter(v => v.fullLength === true), channelOnly ? "" : submitted, category, sort);
  const remoteSearch = !shorts && !!submitted && !channelOnly;
  const remoteDiscover = !shorts && !submitted && searchKey === "discover";
  const remoteVideos = remoteCurrent?.videos || [];
  const results = remoteSearch && (remoteCurrent?.status !== "error" || remoteVideos.length > 0) && remoteCurrent?.status !== "idle" && remoteCurrent
    ? remoteVideos.filter(v=>category==="All"||v.category===category)
    : remoteDiscover ? mergeTubeVideos(localResults,remoteVideos.filter(v=>v.fullLength)) : localResults;
  const canFetchMore = (remoteSearch || remoteDiscover) && remoteCurrent?.status !== "loading" && (!!remoteCurrent?.next || (remoteDiscover && (!remoteCurrent || remoteCurrent.status === "idle")));
  const canRetry = (remoteSearch || remoteDiscover) && remoteCurrent?.status === "error";
  const loadNext = () => {
    if (regular.length > limit) setLimit(n=>n+24);
    else if (canFetchMore || canRetry) {setLimit(n=>n+24);fetchRemote(searchKey,remoteCurrent?.next || null);}
  };
  const featured = !shorts && !submitted && category === "All" && sort === "latest" ? results.filter(v => v.channelId === FEATURED_CHANNEL).slice(0, 3) : [];
  const regular = results.filter(v => !featured.some(p => p.id === v.id));
  const related = filterTubeVideos(allVideos.filter(v=>v.id!==current && (active?.isShort ? v.isShort === true : v.fullLength === true)), "", active?.category || "All", "latest").slice(0,8);
  useEffect(() => {
    const node = more.current, root = app.current;
    if (!node || !root || (view !== "discover" && view !== "shorts") || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && regular.length > limit) { observer.disconnect(); setLimit(n => n + 24); }
    }, {root, rootMargin:"0px 0px 300px 0px"});
    observer.observe(node);
    return () => observer.disconnect();
  }, [limit, regular.length, view, submitted, category, sort]);
  return (
    <section ref={app} className={"tube-app" + (theatre ? " tube-theatre" : "")}>
      <header className="tube-header">
        <button className="tube-brand" onClick={home} aria-label="PixelTube home"><span><Play size={19} fill="currentColor" /></span><strong>Pixel<span>Tube</span></strong></button>
        <form className="tube-search" onSubmit={submit}>
          <Search size={18} aria-hidden="true"/>
          <input aria-label="Search videos or paste a YouTube link" placeholder="Search videos or paste a link" value={query} onChange={e => {setQuery(e.target.value); setMessage("");}} />
          {query && <button type="button" className="tube-clear" aria-label="Clear search" onClick={()=>{setChannelOnly(false);setQuery("");setSubmitted("");setSort("latest");setLimit(24);}}><X size={16}/></button>}
          <button type="submit" className="tube-search-button">{youtubeVideoId(query) ? "Watch" : "Search"}</button>
        </form>
        <button className="tube-header-bookmark" onClick={()=>selectView("saved")} aria-label="Open watchlist"><Bookmark size={20}/><span>{saved.length}</span></button>
      </header>
      <nav className="tube-nav" aria-label="Video library">
        <button onClick={home} aria-current={view==="discover"&&sort==="latest" ? "page":undefined}><Compass size={17}/> Discover</button>
        <button onClick={()=>{setSort("popular");setCategory("All");setChannelOnly(false);setQuery("");setSubmitted("");setSort("latest");setLimit(24);selectView("discover");}} aria-current={view==="discover"&&sort==="popular" ? "page":undefined}><Flame size={17}/> Popular in feed</button>
        <button onClick={openShorts} aria-current={view==="shorts" ? "page":undefined}><Clapperboard size={17}/> Shorts</button>
        <button onClick={()=>selectView("saved")} aria-current={view==="saved" ? "page":undefined}><Bookmark size={17}/> Watchlist</button>
      </nav>
      {message && <p role="status" className="tube-message">{message}</p>}
      {(view === "discover" || view === "shorts") && <>
        <div className="tube-category-row" role="group" aria-label="Categories">
          {tubeCategories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>{setCategory(c);setLimit(24);}}>{c}</button>)}
        </div>
        <div className="tube-feed-heading">
          <div><h1>{submitted ? 'Results for “'+submitted+'”' : shorts ? "Shorts" : category!=="All" ? category : sort==="popular" ? "Popular in this feed" : "Discover"}</h1>
          <p>{results.length} {shorts ? "Shorts" : submitted ? "videos" : "regular videos"} · {remoteSearch && remoteCurrent?.status==="ready" ? "YouTube search" : remoteSearch && remoteCurrent?.status==="loading" ? "Searching YouTube…" : feed.updatedAt ? "Feed updated " + dateLabel(feed.updatedAt) : "Public channel catalogue"}</p></div>
          <label className="tube-sort"><span className="tube-sr-only">Sort videos</span><select value={sort} onChange={e=>setSort(e.target.value==="popular"?"popular":e.target.value==="relevance"?"relevance":"latest")}>{submitted && <option value="relevance">Best match</option>}<option value="latest">Latest uploads</option><option value="popular">Most viewed</option></select><ChevronDown size={14}/></label>
        </div>
        {featured.length > 0 && <section className="tube-featured"><div className="tube-featured-header"><h2>Featured: PixelRaid</h2><button onClick={()=>{setChannelOnly(true);setQuery("PixelRaid");setSubmitted("PixelRaid");setSort("latest");setCategory("All");setLimit(24);}}>View channel videos</button></div><div className="tube-grid">{featured.map(video=><VideoCard key={video.id} video={video} open={()=>openVideo(video.id)} saved={saved.some(v=>v.id===video.id)} toggleSave={()=>toggleSaved(video.id,video.title)}/>)}</div></section>}
        {featured.length>0 && regular.length>0 && <h2 className="tube-latest-heading">Latest from all channels</h2>}
        {remoteSearch && remoteCurrent?.status === "error" && <p role="status" className="tube-message">Live YouTube search is temporarily unavailable. Showing available results.</p>}
        {remoteSearch && remoteCurrent?.status === "loading" && !results.length ? <p role="status" className="tube-message">Searching YouTube…</p> : results.length > 0 ? <div className={"tube-grid" + (shorts ? " tube-shorts-grid" : "")}>{regular.slice(0,limit).map(video=><VideoCard key={video.id} video={video} open={()=>openVideo(video.id)} saved={saved.some(v=>v.id===video.id)} toggleSave={()=>toggleSaved(video.id,video.title)}/>)}</div>
          : <div className="tube-empty"><Search size={32}/><h2>No videos found</h2><p>Try a different search, or paste a public YouTube video link.</p><button onClick={home}>Clear filters</button></div>}
        {(regular.length > limit || canFetchMore || canRetry) && <button ref={more} className="tube-more" onClick={loadNext}>{regular.length>limit ? "Show more "+(shorts?"Shorts":"videos") : canRetry ? "Retry YouTube search" : "Load more from YouTube"} <ChevronDown size={16}/></button>}
        {remoteCurrent?.status==="loading" && results.length>0 && <p role="status" className="tube-end">Loading more videos…</p>}
        {regular.length <= limit && results.length > 0 && !canFetchMore && !canRetry && remoteCurrent?.status!=="loading" && <p className="tube-end">You’re caught up with this feed. New uploads appear as it refreshes.</p>}
        <p className="tube-note">YouTube provides public video search and embedded playback. Discover features regular videos; Shorts uses verified Shorts playlists. Search and playback are subject to YouTube availability.</p>
      </>}
      {view==="watch" && current && <main className="tube-watch">
        <div className="tube-main">
          <button className="tube-back" onClick={()=>selectView(previousView)}><ArrowLeft size={16}/> Back to {previousView === "shorts" ? "Shorts" : previousView === "saved" ? "watchlist" : "videos"}</button>
          <div className={"tube-player" + (active?.isShort ? " tube-player-short" : "")}><iframe key={current} title="YouTube video player" src={youtubeEmbedUrl(current)} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/></div>
          <h1 className="tube-watch-title">{active?.title || saved.find(v=>v.id===current)?.name || "YouTube video"}</h1>
          {active && <p className="tube-watch-meta">{active.channel} · {dateLabel(active.published)}</p>}
          <div className="tube-actions">
            <a href={youtubeWatchUrl(current)} target="_blank" rel="noopener"><ExternalLink size={15}/> Open on YouTube</a>
            <button aria-pressed={theatre} onClick={()=>setTheatre(!theatre)}>{theatre?"Exit theatre":"Theatre mode"}</button>
          </div>
          <div className="tube-save"><input value={name} onChange={e=>setName(e.target.value)} aria-label="Saved video title" placeholder="Optional title for your watchlist" maxLength={240}/><button disabled={isSaved} onClick={()=>toggleSaved(current,name)}><Bookmark size={16}/> {isSaved?"Saved":"Save video"}</button></div>
          <p className="tube-note">YouTube hosts the player and determines playback availability.</p>
        </div>
        {!theatre && <aside className="tube-related"><h2>More to watch</h2>{related.map(v=><button className="tube-related-item" key={v.id} aria-label={"Watch " + v.title} onClick={()=>openVideo(v.id)}><Thumbnail id={v.id} title={v.title}/><div><strong>{v.title}</strong><small>{v.channel}</small></div></button>)}</aside>}
      </main>}
      {view==="saved" && <main className="tube-saved-page">
        <div className="tube-feed-heading"><div><h1>Watchlist</h1><p>{saved.length} saved videos · Stored on this device</p></div></div>
        {saved.length === 0 ? <div className="tube-empty"><Bookmark size={32}/><h2>Nothing saved yet</h2><p>Save a video to watch later.</p><button onClick={home}>Discover videos</button></div> :
          <div className="tube-grid">{saved.map(item=><article key={item.id} className="tube-card"><button className="tube-card-open" onClick={()=>openVideo(item.id)} aria-label={item.name+" YouTube video"}><Thumbnail id={item.id} title={item.name}/><div className="tube-card-info"><div><h3>{item.name}</h3><p>{feed.videos.find(v=>v.id===item.id)?.channel || "YouTube video"}</p></div></div></button><button className="tube-card-save" aria-label={"Remove "+item.name} onClick={()=>toggleSaved(item.id,item.name)}><Trash2 size={17}/></button></article>)}</div>}
      </main>}
    </section>
  );
}
