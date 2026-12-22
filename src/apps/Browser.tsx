import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Gamepad2, Globe, History, LayoutGrid, MapPin, Plus, Radio, RotateCw, Search, Settings2, Shield, SplitSquareHorizontal, Volume2, X, Zap, Play } from "lucide-react";
import { useOS, uid } from "../core/store";
import { gxRoute, gxAppTarget, gxAppURL, gxMode, gxModeLabel, gxCanOpenURL, suggestedGroup, type GXRoute } from "../core/gxRoute";
import { apps } from "../core/registry";
import { searchWeb, type WebResult, type InstantAnswer } from "../core/gxSearch";
import { youtubeEmbedUrl } from "../core/tube";
import { searchTube, tubeThumbnail, type TubeVideo } from "../core/tubeFeed";
import { isPixelBrowserOwner, pixelBrowserOwnerOnly } from "../core/pixelid";
import {NativePage,integratedGX,type NativeState} from "../core/gxNative";
import GXBookmarkSync from "./GXBookmarkSync";
import "./gx.css";


const DESKTOP_RELEASES = "https://github.com/hellven73/pixelos/releases";
const GAME_LAUNCH_PREFIX = "pixel-game:";
const decodeGameLaunch = (value: string) => {
  if (!value.startsWith(GAME_LAUNCH_PREFIX)) return null;
  try { return decodeURIComponent(value.slice(GAME_LAUNCH_PREFIX.length)); }
  catch { return null; }
};
const shortcuts = [
  {name:"PixelArcade", url:"https://hellven73.github.io/pixel-arcade/", icon:Gamepad2, text:"Play your favourite games", color:"#a78bfa"},
  {name:"PixelTube", url:"https://www.youtube.com/", icon:Play, text:"Discover videos", color:"#ff527c"},
  {name:"PixelMaps", url:"https://hellven73.github.io/pixelmaps/", icon:MapPin, text:"Explore the world", color:"#36d9ab"},
];
const groups = ["Gaming","Everyday","Study"] as const;
type Group = typeof groups[number];
type Tab = {id:string; group:Group; stack:GXRoute[]; index:number; rev:number};
const newTab = (group:Group):Tab => ({id:uid(),group,stack:[gxRoute("")],index:0,rev:0});
const current = (t:Tab) => t.stack[t.index];
const nativeKey=(t:Tab)=>`${t.id}:${t.index}:${t.rev}`;
const isNative=(t:Tab)=>integratedGX()&&current(t).kind==="unavailable"&&current(t).url.startsWith("https://");
type WikiItem = {title:string;pageid:number};
type ReaderData = {title:string;extract:string;truncated:boolean};
function useLocal<T,>(key:string, fallback:T, valid:(value:unknown)=>value is T) {
  const [v,set] = useState<T>(()=>{try {const x:unknown=JSON.parse(localStorage.getItem(key)||"null"); return valid(x)?x:fallback;}catch{return fallback;}});
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{}},[key,v]);
  return [v,set] as const;
}
const isBool = (x:unknown):x is boolean => typeof x==="boolean";
const isColor = (x:unknown):x is string => typeof x==="string" && /^#[0-9a-f]{6}$/i.test(x);
function WikiSearch({query,go}:{query:string;go:(url:string)=>void}) {
  const [items,setItems]=useState<WikiItem[]>([]);
  const [status,setStatus]=useState("loading");
  useEffect(()=>{
    const c=new AbortController(); setStatus("loading");setItems([]);
    const params=new URLSearchParams({action:"query",list:"search",srsearch:query.slice(0,200),srnamespace:"0",srlimit:"15",format:"json",origin:"*"});
    fetch("https://en.wikipedia.org/w/api.php?"+params,{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
      if(c.signal.aborted)return;
      const values=d.query?.search;
      if(!Array.isArray(values))throw Error();
      setItems(values.filter((v:WikiItem)=>v&&typeof v.title==="string"&&Number.isInteger(v.pageid)&&gxCanOpenURL("https://en.wikipedia.org/wiki/"+encodeURIComponent(v.title.replace(/ /g,"_")))));setStatus("ready");
    }).catch(()=>{if(!c.signal.aborted)setStatus("error");});
    return ()=>c.abort();
  },[query]);
  return <><p className="gx-muted">Knowledge results · Wikipedia</p>
    {status==="loading"?<p role="status">Searching Wikipedia…</p>:status==="error"?<p role="status">Wikipedia search is unavailable right now.</p>:items.length===0?<p>No matching articles.</p>:items.map(i=><button className="gx-result" key={i.pageid} onClick={()=>go("https://en.wikipedia.org/wiki/"+encodeURIComponent(i.title.replace(/ /g,"_")))}><Globe size={18}/><span><strong>{i.title}</strong><small>Wikipedia · article summary</small></span></button>)}</>;
}
function WikiReader({title}:{title:string}) {
  const [readingSize,setReadingSize]=useState(17);
  const [data,setData]=useState<ReaderData|null>(null);
  const [status,setStatus]=useState("loading");
  useEffect(()=>{
    const c=new AbortController();setStatus("loading");setData(null);
    const params=new URLSearchParams({action:"query",prop:"extracts",explaintext:"1",exsectionformat:"wiki",redirects:"1",titles:title,format:"json",formatversion:"2",origin:"*"});
    fetch("https://en.wikipedia.org/w/api.php?"+params,{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
      if(c.signal.aborted)return;
      const p=d.query?.pages?.[0];if(!p||typeof p.extract!=="string")throw Error();
      setData({title:typeof p.title==="string"?p.title:title,extract:p.extract.slice(0,120000),truncated:p.extract.length>120000});setStatus("ready");
    }).catch(()=>{if(!c.signal.aborted)setStatus("error");});
    return ()=>c.abort();
  },[title]);
  return <section className="gx-scroll gx-reader"><div className="gx-reader-tools"><span>Article reader · Wikipedia</span><button aria-label="Decrease reading text size" disabled={readingSize<=14} onClick={()=>setReadingSize(n=>n-1)}>A−</button><button aria-label="Increase reading text size" disabled={readingSize>=24} onClick={()=>setReadingSize(n=>n+1)}>A+</button></div><h1>{data?.title||title}</h1>{status==="loading"?<p role="status">Loading article…</p>:status==="error"?<p role="status">Article unavailable.</p>:<><div className="gx-reader-text" style={{fontSize:readingSize}}>{data?.extract.split(/\n+/).filter(Boolean).map((line,i)=>/^={2,6}.*={2,6}$/.test(line.trim())?<h2 key={i}>{line.replace(/^=+|=+$/g,"").trim()}</h2>:<p key={i}>{line}</p>)}</div>{data?.truncated&&<p>Article shortened to fit this reader.</p>}<small>Source: Wikipedia contributors · CC BY-SA · {data?.title||title}<br/>https://en.wikipedia.org/wiki/{encodeURIComponent((data?.title||title).replace(/ /g,"_"))}</small></>}</section>;
}
function Videos({query,go}:{query:string;go:(url:string)=>void}) {
  const [videos,setVideos]=useState<TubeVideo[]>([]);
  const [status,setStatus]=useState("loading");
  const [text,setText]=useState(query);
  const [submitted,setSubmitted]=useState(query);
  const [next,setNext]=useState<string|null>(null);
  const [page,setPage]=useState<string|null>(null);
  useEffect(()=>{setText(query);setSubmitted(query);setPage(null);setNext(null);},[query]);
  useEffect(()=>{
    const c=new AbortController();setStatus("loading");if(!page)setVideos([]);
    searchTube(submitted,submitted?"search":"discover","relevance",page,c.signal).then(d=>{
      if(c.signal.aborted)return;setVideos(v=>page?[...new Map([...v,...d.videos].map(x=>[x.id,x])).values()]:d.videos);setNext(d.nextPageToken===page?null:d.nextPageToken);setStatus("ready");
    }).catch(()=>{if(!c.signal.aborted)setStatus("error");});
    return ()=>c.abort();
  },[submitted,page]);
  return <section className="gx-scroll"><h2>PixelTube</h2><form className="gx-search" onSubmit={e=>{e.preventDefault();setSubmitted(text.trim().slice(0,100));setPage(null);setNext(null);}}><Search size={18}/><input aria-label="Search videos" placeholder="Search videos" value={text} onChange={e=>setText(e.target.value)}/><button type="submit">Search</button></form>
    <p className="gx-muted">Free search covers Wikipedia, Hacker News and DuckDuckGo Instant Answers.</p>
    {status==="loading"&&<p role="status">Loading videos…</p>}{status==="error"&&<p role="status">Video service unavailable. Try a different search later.</p>}{status==="ready"&&!videos.length&&<p>No videos found.</p>}
    <div className="gx-video-grid">{videos.map(v=><button key={v.id} className="gx-video-card" onClick={()=>go("https://www.youtube.com/watch?v="+v.id)}><img src={tubeThumbnail(v.id)} loading="lazy" alt=""/><strong>{v.title}</strong><small>{v.channel}</small></button>)}</div>
    {next&&status==="ready"&&<button className="gx-primary" onClick={()=>setPage(next)}>Load more videos</button>}
    </section>;
}
function WebResults({query,go}:{query:string;go:(url:string)=>void}) {
  const desktop=integratedGX()||Boolean(window.pixelGXDesktop?.open);
  const [preview,setPreview]=useState<string|null>(null);
  const [results,setResults]=useState<WebResult[]>([]);
  const [instant,setInstant]=useState<InstantAnswer|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"missing"|"error">("loading");
  useEffect(()=>{
    const c=new AbortController();setStatus("loading");setResults([]);setInstant(null);setPreview(null);
    searchWeb(query,c.signal,ans=>{if(!c.signal.aborted)setInstant(ans&&gxCanOpenURL(ans.url,desktop)?ans:null);}).then(data=>{
      if(c.signal.aborted)return;
      if(data===null){setStatus("missing");return;}
      setResults(data.filter(r=>gxCanOpenURL(r.url,desktop)));setStatus("ready");
    }).catch(()=>{if(!c.signal.aborted)setStatus("error");});
    return ()=>c.abort();
  },[query,desktop]);
  return <div className="gx-web-results">
    {instant&&<article className="gx-instant"><div className="gx-instant-meta"><Zap size={14}/><span>Instant Answer · {instant.source}</span></div><h3>{instant.heading}</h3><p>{instant.text}</p><button onClick={()=>go(instant.url)}>{gxRoute(instant.url).kind==="wiki"?"Read inside Pixel GX":"Open source"}</button></article>}
    {status==="loading"&&<p role="status">Searching available sources…</p>}
    {status==="missing"&&<div className="gx-search-notice"><Globe size={24}/><div><strong>Search provider unavailable</strong><p>Apps, Videos and Knowledge are available now.</p></div></div>}
    {status==="error"&&<div className="gx-search-notice"><Globe size={24}/><div><strong>Web search is temporarily unavailable</strong><p>Try another search later.</p></div></div>}
    {status==="ready"&&<p className="gx-result-count">{results.length} results</p>}
    {status==="ready"&&!results.length&&<p>No results that can open inside Pixel GX. Try a different query.</p>}
    {results.map(r=><article className="gx-web-result" key={r.url}><button onClick={()=>go(r.url)}><div className="gx-result-source"><span className="gx-source-icon"><Globe size={15}/></span><span>{new URL(r.url).hostname}{r.source&&<em className="gx-source-badge">{r.source}</em>}<small>{r.url}</small></span></div><h2>{r.title}</h2><p>{r.description}</p><small className="gx-result-availability">{gxModeLabel[gxMode(r.url,desktop)]}</small></button><button className="gx-preview-toggle" aria-expanded={preview===r.url} onClick={()=>setPreview(p=>p===r.url?null:r.url)}>{preview===r.url?"Close preview":"Preview result"}</button>{preview===r.url&&<div className="gx-preview"><strong>Search preview · {r.source||"Search provider"}</strong><p>{r.description||"No description supplied by this source."}</p><small>{gxModeLabel[gxMode(r.url,desktop)]} · from search metadata, not a live webpage.</small><button className="gx-primary" onClick={()=>go(r.url)}>Open in Pixel GX</button></div>}</article>)}
  </div>;
}
function SearchPage({query,go}:{query:string;go:(url:string)=>void}) {
  const [mode,setMode]=useState<"web"|"apps"|"knowledge"|"videos">("web");
  const [term,setTerm]=useState(query);
  const words=query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching=apps.filter(a=>a.id!=="browser"&&words.every(w=>(a.name+" "+a.short+" "+a.description).toLowerCase().includes(w)));
  const appResults=(all:boolean)=><div className="gx-app-results">{(all&&matching.length===0?apps.filter(a=>a.id!=="browser"):matching).map(a=><button key={a.id} className="gx-app-result" onClick={()=>go(gxAppURL(a.id))}><span className="gx-app-result-icon" style={{color:a.color}}><a.icon size={24}/></span><span><strong>{a.name}</strong><small>{a.description}</small></span><span className="gx-launch-label">Launch</span></button>)}</div>;
  return <section className="gx-search-page gx-scroll">
    <header className="gx-results-head"><div className="gx-search-brand"><Zap size={23} fill="currentColor"/><strong>PIXEL<span>SEARCH</span></strong></div>
    <form className="gx-query" onSubmit={e=>{e.preventDefault();go(term);}}><Search size={19}/><input aria-label="Search results query" value={term} onChange={e=>setTerm(e.target.value)}/><button type="button" aria-label="Clear query" onClick={()=>setTerm("")}><X size={17}/></button><button type="submit" className="gx-query-submit" aria-label="Submit search"><Search size={20}/></button></form>
    <nav className="gx-result-nav" aria-label="Search categories">{(["web","apps","videos","knowledge"] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==="web"?<Globe size={15}/>:m==="apps"?<LayoutGrid size={15}/>:m==="videos"?<Play size={15}/>:<Bookmark size={15}/>}<span>{m==="web"?"Web":m==="apps"?"Apps":m==="videos"?"Videos":"Knowledge"}</span></button>)}</nav></header>
    <div className="gx-results-body">
      {mode==="web"?<>{matching.length>0&&<div className="gx-native-results"><h2>PixelOS apps</h2>{appResults(false)}</div>}<WebResults query={query} go={go}/></>:mode==="apps"?<><h2>PixelOS apps</h2>{!matching.length&&<p className="gx-muted">No exact app matches. Browse available apps.</p>}{appResults(true)}</>:mode==="knowledge"?<WikiSearch query={query} go={go}/>:<Videos query={query} go={go}/>}
    </div>
  </section>;
}
function Page({route,go,input,setInput,active,rev,bookmarks}:{route:GXRoute;go:(url:string)=>void;input:string;setInput:(s:string)=>void;active:boolean;rev:number;bookmarks:string[]}) {
  const [failed,setFailed]=useState(false);
  const [secondaryInput,setSecondaryInput]=useState("");
  const [desktopError,setDesktopError]=useState(false);
  const nativeAvailable=Boolean(window.pixelGXDesktop);
  const openNative=()=>{setDesktopError(false);window.pixelGXDesktop?.open?.(route.url).then(ok=>{if(!ok)setDesktopError(true);}).catch(()=>setDesktopError(true));};
  if(route.kind==="home")return <div className="gx-home gx-scroll">
    <div className="gx-hero"><div className="gx-hero-art" aria-hidden="true"/><div className="gx-hero-body"><p className="gx-kicker"><Radio size={14}/> GAMING WORKSPACE</p><h1>Gear up.<br/>Game on.</h1><p>Search, read, play and explore with Adaptive rendering. All inside PixelOS.</p>
    <form className="gx-search gx-start-search" onSubmit={e=>{e.preventDefault();go(active?input:secondaryInput);}}><Search size={20}/><input aria-label={active?"New tab search":"Split tab search"} value={active?input:secondaryInput} onChange={e=>active?setInput(e.target.value):setSecondaryInput(e.target.value)} placeholder="Search Pixel GX or enter an address"/><button type="submit">Go</button></form></div></div>
    {!nativeAvailable&&<p className="gx-muted">Want native website browsing? <a href={DESKTOP_RELEASES} target="_blank" rel="noopener noreferrer">PixelOS Desktop downloads</a></p>}{nativeAvailable&&<p className="gx-muted">Desktop · regular HTTPS websites open in Pixel GX.</p>}
    <h2>Quick launch</h2><div className="gx-shortcuts">{shortcuts.map(s=><button key={s.name} style={{"--tile":s.color} as CSSProperties} onClick={()=>go(s.url)}><s.icon size={27}/><strong>{s.name}</strong><small>{s.text}</small></button>)}</div>
    <h2>Saved shortcuts</h2><div className="gx-shortcuts">{bookmarks.length?bookmarks.map(u=><button key={u} onClick={()=>go(u)}><Bookmark size={20}/><strong>{gxRoute(u).title}</strong><small>{u}</small></button>):<p className="gx-muted">Star an address to save it here.</p>}</div>
  </div>;
  if(route.kind==="search")return <SearchPage key={route.url+rev} query={route.value||""} go={go}/>;
  if(route.kind==="wiki")return <WikiReader key={route.url+rev} title={route.value||""}/>;
  if(route.kind==="tube")return <Videos key={route.url+rev} query={route.value||""} go={go}/>;
  if(route.kind==="unavailable"&&nativeAvailable&&route.url.startsWith("https://")&&!failed)return <section className="gx-empty"><Globe size={43}/><h2>Open in native Pixel GX</h2><p>Use the desktop Chromium viewer for this website. Normal device, network and website restrictions apply.</p><small>{route.url}</small><button className="gx-primary" onClick={openNative}>Open website</button>{desktopError&&<p role="status">This address could not be opened by the desktop viewer.</p>}<button onClick={()=>go("")}>Return to dashboard</button></section>;
  if(route.kind==="unavailable"||failed)return <section className="gx-empty"><Shield size={43}/><h2>Unavailable inside Pixel GX</h2><p>This website does not have an approved internal integration, or its embed did not load. Pixel GX respects website and device restrictions.</p><small>{route.url}</small><button className="gx-primary" onClick={()=>go("")}>Return to dashboard</button></section>;
  return <div className="gx-embed"><div className="gx-embed-bar"><Shield size={14}/><span>{route.kind==="video"?"Official YouTube player":route.value==="scratch"?"Official Scratch project player":route.value==="osm"?"OpenStreetMap official embed":route.value==="game"?"Pixel Game Hub port":"Supported Pixel app"}</span><button onClick={()=>setFailed(true)}>Not loading?</button></div><iframe key={rev} title={route.kind==="video"?"YouTube video player":route.value==="game"?"Pixel Game Hub game":"Embedded website"} src={route.kind==="video"?youtubeEmbedUrl(route.value!):route.url} sandbox={route.kind==="video"?"allow-scripts allow-same-origin allow-presentation":route.value==="osm"?"allow-scripts":route.value==="scratch"?"allow-scripts allow-same-origin":route.value==="game"?"allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation":"allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox"} loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture; pointer-lock; autoplay" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>;
}
export default function Browser({ initialUrl = "" }: { initialUrl?: string }) {
  const s=useOS();
  const [group,setGroup]=useState<Group>("Gaming");
  const [tabs,setTabs]=useState<Tab[]>(()=>[newTab("Gaming")]);
  const [selected,setSelected]=useState(()=>tabs[0].id);
  const [input,setInput]=useState("");
  const [nativeStates,setNativeStates]=useState<Record<string,NativeState>>({});
  useEffect(()=>window.pixelGXDesktop?.subscribe?.(state=>{setNativeStates(old=>({...old,[state.id]:state}));if(state.url.startsWith("https://")&&useOS.getState().history[0]!==state.url)useOS.setState(st=>({history:[state.url,...st.history.filter(u=>u!==state.url)].slice(0,200)}));}),[]);
  const [split,setSplit]=useState<string|null>(null);
  const [panel,setPanel]=useState<"history"|"bookmarks"|"control"|null>(null);
  const [accent,setAccent]=useLocal("pixelgx-accent","#a970ff",isColor);
  const [saver,setSaver]=useLocal("pixelgx-saver",true,isBool);
  const [motion,setMotion]=useLocal("pixelgx-motion",true,isBool);
  const [smart,setSmart]=useLocal("pixelgx-smart-groups",false,isBool);
  const [ownerAllowed,setOwnerAllowed]=useState(!pixelBrowserOwnerOnly);
  const [gameLocked,setGameLocked]=useState(false);
  useEffect(()=>{ if (pixelBrowserOwnerOnly) void isPixelBrowserOwner().then(setOwnerAllowed).catch(()=>setOwnerAllowed(false)); },[]);
  const tab=tabs.find(t=>t.id===selected)||tabs[0];
  const route=current(tab);
  const native=isNative(tab)?nativeStates[nativeKey(tab)]:undefined;
  const displayURL=gameLocked ? "Pixel Game Hub · Locked game" : (native?.url||route.url);
  useEffect(()=>{setInput(displayURL);},[displayURL,tab.id]);
  const groupTabs=tabs.filter(t=>t.group===group);
  const activate=(t:Tab)=>{setSelected(t.id);setInput(current(t).url);setPanel(null);setSplit(old=>old===t.id?tab.id:old);};
  function add(g=group){if(gameLocked)return tab;const t=newTab(g);setTabs(ts=>[...ts,t]);activate(t);return t;}
  function switchGroup(g:Group){setGroup(g);setSplit(null);const t=tabs.find(t=>t.group===g);if(t)activate(t);else add(g);}
  function close(id:string){const rest=tabs.filter(t=>t.id!==id);if(split===id)setSplit(null);if(tab.id===id){setSplit(null);let next=rest.find(t=>t.group===group);if(!next){next=newTab(group);rest.push(next);}activate(next);}setTabs(rest);}
  function go(raw:string,id=tab.id){
    if(gameLocked)return;
    const target=gxAppTarget(raw);
    if(target){
      const state=useOS.getState();
      if(!state.installed.includes(target.app)){state.notify("App not installed","Install this app from PixelStore first.","store");return;}
      if(target.payload){
        const existing=state.windows.find(w=>w.app===target.app&&w.desk===state.desktop);
        if(existing){state.patchWindow(existing.id,{payload:target.payload});state.open(target.app);}
        else state.open(target.app,target.payload);
      }else state.open(target.app);
      setPanel(null);
      return;
    }
    const r=gxRoute(raw);const nextGroup=smart&&id===tab.id&&!split?suggestedGroup(r,group):null;if(nextGroup)setGroup(nextGroup);setTabs(ts=>ts.map(t=>t.id===id?{...t,group:nextGroup||t.group,stack:[...t.stack.slice(0,t.index+1),r],index:t.index+1,rev:t.rev+1}:t));if(id===tab.id){setInput(r.url);setPanel(null);}if(r.url.startsWith("https://"))useOS.setState(st=>({history:[r.url,...st.history.filter(u=>u!==r.url)].slice(0,200)}));}
  useEffect(() => {
    if (!initialUrl) return;
    const gameUrl = decodeGameLaunch(initialUrl);
    if (gameUrl) {
      const gameRoute = gxRoute(gameUrl);
      if (gameRoute.kind === "embed" && gameRoute.value === "game") {
        setGameLocked(true);
        setTabs(ts => ts.map(t => t.id === tab.id
          ? { ...t, stack: [gameRoute], index: 0, rev: t.rev + 1 }
          : t));
        setInput("Pixel Game Hub · Locked game");
        setPanel(null);
        return;
      }
    }
    go(initialUrl);
    // Browser windows opened by Pixel Game Hub receive a locked game payload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);
  function move(delta:number){if(gameLocked)return;if(native&&(delta<0?native.back:native.forward)){void window.pixelGXDesktop?.command?.(nativeKey(tab),delta<0?"back":"forward");return;}const index=tab.index+delta;if(index<0||index>=tab.stack.length)return;setTabs(ts=>ts.map(t=>t.id===tab.id?{...t,index}:t));setInput(tab.stack[index].url);setPanel(null);}
  function bookmark(){if(!displayURL.startsWith("https://"))return;useOS.setState(st=>({bookmarks:st.bookmarks.includes(displayURL)?st.bookmarks.filter(u=>u!==displayURL):[...st.bookmarks,displayURL]}));}
  function organize(){const updated=tabs.map(t=>({...t,group:suggestedGroup(current(t),t.group)}));setTabs(updated);setGroup(updated.find(t=>t.id===tab.id)?.group||group);setSplit(null);}
  function moveTab(g:Group){setTabs(ts=>ts.map(t=>t.id===tab.id?{...t,group:g}:t));setGroup(g);setSplit(null);}
  function toggleSplit(){if(gameLocked)return;if(split){setSplit(null);return;}const other=groupTabs.find(t=>t.id!==tab.id);if(other)setSplit(other.id);else{const t=newTab(group);setTabs(ts=>[...ts,t]);setSplit(t.id);}}
  const flip=(v:typeof panel)=>setPanel(p=>p===v?null:v);
  const visibleIds=[tab.id,...(split?[split]:[])];
  const mounted=tabs.filter(t=>!saver||visibleIds.includes(t.id));
  const shortcut=(e:FormEvent)=>{e.preventDefault();if(!gameLocked)go(input);};
  if (!ownerAllowed) return <div className="gx-owner-gate"><Shield size={46}/><h1>PixelBrowser is private</h1><p>This browser is reserved for the PixelOS owner. Sign in with the authorised PixelID account to continue.</p><button className="gx-primary" onClick={()=>s.open("pixelid")}>Open PixelID</button></div>;
  return <div className={"gx-app "+(!motion||saver?"gx-quiet":"")} style={{"--gx-accent":accent} as CSSProperties}>
    <aside className="gx-rail"><div className="gx-logo" title="Pixel GX"><img src="./gx-icon.svg" alt="" width="32" height="32"/></div><button title="Dashboard" aria-label="Dashboard" onClick={()=>go("")}><LayoutGrid/></button>{shortcuts.map(a=><button key={a.name} title={a.name} aria-label={"Open "+a.name+" in GX"} onClick={()=>go(a.url)}><a.icon/></button>)}<div className="gx-grow"/><button title="Bookmarks" aria-label="Bookmarks" onClick={()=>flip("bookmarks")} aria-pressed={panel==="bookmarks"}><Bookmark/></button><button title="History" aria-label="History" onClick={()=>flip("history")} aria-pressed={panel==="history"}><History/></button><button title="Pixel Control" aria-label="Pixel Control" onClick={()=>flip("control")} aria-pressed={panel==="control"}><Settings2/></button></aside>
    <main className="gx-main"><div className="gx-workspaces"><strong>PIXEL<span>GX</span></strong><div className="gx-group-list">{groups.map(g=><button key={g} aria-pressed={g===group} onClick={()=>switchGroup(g)}>{g}</button>)}</div><span className="gx-indicator" title={saver?"Background tabs unloaded":"Background tabs kept mounted"}><Zap size={13}/>{saver?" Saver on":" Saver off"}</span></div>
    <div className="gx-tabs">{groupTabs.map(t=><div key={t.id} className={"gx-tab "+(t.id===tab.id?"active":"")}><button onClick={()=>activate(t)} title={nativeStates[nativeKey(t)]?.title||current(t).title}><Globe size={14}/><span>{nativeStates[nativeKey(t)]?.title||current(t).title}</span></button><button aria-label={"Close "+current(t).title+" tab"} onClick={()=>close(t.id)}><X size={13}/></button></div>)}<button className="gx-new" aria-label="New tab" disabled={gameLocked} onClick={()=>add()}><Plus size={18}/></button></div>
    <form className="gx-address" onSubmit={shortcut}><button type="button" aria-label="Back" disabled={gameLocked||(!tab.index&&!native?.back)} onClick={()=>move(-1)}><ArrowLeft size={18}/></button><button type="button" aria-label="Forward" disabled={gameLocked||(tab.index===tab.stack.length-1&&!native?.forward)} onClick={()=>move(1)}><ArrowRight size={18}/></button><button type="button" aria-label="Refresh page" onClick={()=>{if(isNative(tab)){void window.pixelGXDesktop?.command?.(nativeKey(tab),"reload");}else setTabs(ts=>ts.map(t=>t.id===tab.id?{...t,rev:t.rev+1}:t));}}><RotateCw size={17}/></button><div className="gx-address-input"><Shield size={15}/><input aria-label="Address bar" placeholder="Search or enter address" value={gameLocked ? "Pixel Game Hub · Locked game" : input} readOnly={gameLocked} onChange={e=>{if(!gameLocked)setInput(e.target.value);}}/><button type="button" title="Bookmark page" aria-label="Bookmark page" aria-pressed={s.bookmarks.includes(displayURL)} disabled={!displayURL.startsWith("https://")} onClick={bookmark}><Bookmark size={17} fill={s.bookmarks.includes(displayURL)?"currentColor":"none"}/></button></div><button type="submit" aria-label="Go" disabled={gameLocked}><Search size={17}/></button><button type="button" aria-label="Split screen" aria-pressed={!!split} disabled={gameLocked} onClick={toggleSplit}><SplitSquareHorizontal size={18}/></button></form>
    <div className="gx-content">{panel&&<aside className="gx-panel"><div className="gx-panel-head"><h2>{panel==="control"?"Pixel Control":panel==="history"?"History":"Bookmarks"}</h2><button aria-label="Close panel" onClick={()=>setPanel(null)}><X size={19}/></button></div>
    {panel==="control"?<><h3>RGB accent</h3><div className="gx-colors">{["#a970ff","#ff477e","#2ee6d6","#67a8ff","#ffc65c"].map(c=><button key={c} title={c} aria-label={"Accent "+c} aria-pressed={accent===c} style={{background:c}} onClick={()=>setAccent(c)}/>)}<input aria-label="Custom accent" type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></div><h3>Smart tabs</h3><label><input type="checkbox" checked={smart} onChange={e=>setSmart(e.target.checked)}/> Automatically group supported pages</label><button className="gx-primary" onClick={organize}>Organise open tabs</button><label>Move current tab<select aria-label="Move current tab" value={tab.group} onChange={e=>moveTab(e.target.value as Group)}>{groups.map(g=><option key={g}>{g}</option>)}</select></label><h3>Performance</h3><label><input type="checkbox" checked={saver} onChange={e=>setSaver(e.target.checked)}/> Unload background tabs</label><small>{mounted.length} mounted tab(s) · {tabs.length-mounted.length} unloaded. This does not cap system RAM or CPU.</small><label><input type="checkbox" checked={motion} onChange={e=>setMotion(e.target.checked)}/> Animations (paused in saver)</label><h3><Volume2 size={16}/> PixelOS sounds</h3><label><input type="checkbox" checked={s.settings.keyboardSounds} onChange={e=>s.pref({keyboardSounds:e.target.checked})}/> Keyboard sounds</label><label><input type="checkbox" checked={s.settings.ambientSounds} onChange={e=>s.pref({ambientSounds:e.target.checked})}/> Ambient sounds</label></>:<>{panel==="history"&&<button className="gx-primary" onClick={()=>useOS.setState({history:[]})}>Clear history</button>}{panel==="bookmarks"&&<GXBookmarkSync/>}{(panel==="history"?s.history:s.bookmarks).map(u=><div className="gx-list-row" key={u}><button onClick={()=>go(u)}><strong>{gxRoute(u).title}</strong><small>{u}</small></button>{panel==="bookmarks"&&<button aria-label={"Remove "+u} onClick={()=>useOS.setState(st=>({bookmarks:st.bookmarks.filter(x=>x!==u)}))}><X size={14}/></button>}</div>)}</>}
    </aside>}
    <div className={"gx-panes "+(split?"gx-split":"")}>{mounted.map(t=>{const shown=visibleIds.includes(t.id);return <div key={t.id} className="gx-pane" hidden={!shown}>{split&&shown&&<div className="gx-pane-label"><span>{current(t).title}</span>{t.id!==tab.id&&<button onClick={()=>activate(t)}>Focus tab</button>}</div>}{isNative(t)?<NativePage key={nativeKey(t)} id={nativeKey(t)} url={nativeStates[nativeKey(t)]?.url||current(t).url} state={nativeStates[nativeKey(t)]}/>:<Page key={current(t).url+":"+t.rev} route={current(t)} go={u=>go(u,t.id)} input={input} setInput={setInput} active={t.id===tab.id} rev={t.rev} bookmarks={s.bookmarks}/>}</div>;})}</div></div>
    <footer className="gx-status"><Shield size={12}/> <span className="gx-mode-label">{gxModeLabel[gxMode(displayURL,Boolean(window.pixelGXDesktop))]}</span> ·  {integratedGX()?"Native Chromium · HTTPS":window.pixelGXDesktop?"Desktop web viewer available":"Internal browsing only"} <span/>{tabs.length} tabs · {group}</footer></main>
  </div>;
}
