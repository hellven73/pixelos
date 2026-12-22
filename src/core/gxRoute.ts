import { githubLaunchUrl } from "./links";
import { youtubeVideoId } from "./tube";

export type GXRoute = { kind: "home"|"search"|"wiki"|"video"|"tube"|"embed"|"unavailable"; url: string; title: string; value?: string };
// Curated Pixel Game Hub origins that Pixel GX is allowed to embed.
// Keeping this explicit prevents arbitrary websites from being framed in the web edition.
const gamePortHosts = new Set([
  "v2.fiveplay.lol", "wasmarcade.com", "m1stermo.github.io", "gtavc.projetoescola.com",
  "rgc.zone", "mcsm-web.pages.dev", "raz0red.github.io", "recompiledgames.com",
  "digitalcybersoft.github.io", "qwasm.m-h.org.uk", "q3js.com", "wolf3d.wadcmd.com",
  "gn-math.github.io", "gn-math.dev", "dezm0n.itch.io", "celeste.r58playz.dev",
  "gd-webport.pages.dev", "vinmannie.github.io", "tws2401.github.io", "olivers.tools",
  "smash.fun", "gididaf.github.io", "tripplyons.github.io", "web.zquestclassic.com",
  "yikes.pw", "morrowind.virtastic.app", "d07riv.github.io", "nfs3.xyz", "nfsmw-web.xyz",
  "nfsu2.xyz", "fifa14.online", "fifastreet.online", "burnout3.online",
  "tonyhawksunderground2.online", "tekken5.online", "gh3.thediaryofchris.net",
  "wasm.rip",
]);

export function gxSearchURL(query: string) {
  return "https://hellven73.github.io/pixelos/?gx-search=" + encodeURIComponent(query);
}
export function gxRoute(raw: string): GXRoute {
  const input = raw.trim();
  if (!input) return {kind:"home",url:"",title:"Start"};
  if (!/^[a-z][a-z0-9+.-]*:/i.test(input) && !/^[^\s/]+\.[^\s/]+(?:\/|$)/.test(input))
    return {kind:"search",url:gxSearchURL(input),title:input,value:input};
  let u: URL;
  try {
    u = new URL(githubLaunchUrl(new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : "https://"+input).href));
    if (u.protocol !== "https:" || u.username || u.password || u.port) throw Error();
  } catch {
    return {kind:"unavailable",url:input,title:"Unavailable"};
  }
  const unavailable: GXRoute = {kind:"unavailable",url:u.href,title:u.hostname};
  const host = u.hostname;
  if (["youtube.com","www.youtube.com","m.youtube.com","youtu.be"].includes(host)) {
    const id = youtubeVideoId(u.href);
    if (id) return {kind:"video",url:u.href,title:"YouTube video",value:id};
    const q = u.pathname === "/results" ? u.searchParams.get("search_query") || "" : "";
    return {kind:"tube",url:u.href,title:"PixelTube",value:q};
  }
  if (["google.com","www.google.com","duckduckgo.com","www.bing.com"].includes(host) && u.searchParams.get("q")) {
    const q = u.searchParams.get("q")!;
    return {kind:"search",url:gxSearchURL(q),title:q,value:q};
  }
  if (host === "en.wikipedia.org") {
    const q = u.searchParams.get("search");
    if (q) return {kind:"search",url:gxSearchURL(q),title:q,value:q};
    if (u.pathname.startsWith("/wiki/")) {
      try { const title = decodeURIComponent(u.pathname.slice(6)).replace(/_/g," ");
        if (title && !title.includes(":")) return {kind:"wiki",url:u.href,title,value:title};
      } catch {}
    }
    return unavailable;
  }
  if (host === "maps.google.com" || (["google.com","www.google.com"].includes(host) && u.pathname.startsWith("/maps")))
    return gxRoute("https://hellven73.github.io/pixelmaps/");
  // Only documented embed endpoints; do not attempt to frame arbitrary websites.
  // Pixel Game Hub ports are explicitly approved for in-app embedding.
  if (gamePortHosts.has(host)) return {kind:"embed",url:u.href,title:"Pixel Game Hub",value:"game"};
  if (host === "scratch.mit.edu") {
    const project=u.pathname.match(/^\/projects\/(\d{1,12})(?:\/embed)?\/?$/);
    if(project) return {kind:"embed",url:`https://scratch.mit.edu/projects/${project[1]}/embed`,title:"Scratch project",value:"scratch"};
  }
  if ((host==="www.openstreetmap.org"||host==="openstreetmap.org")&&u.pathname==="/export/embed.html") {
    const rawBox=u.searchParams.get("bbox")||"";
    const parts=rawBox.split(",");const box=parts.map(Number);
    if(parts.length===4&&parts.every(x=>x.trim()!=="")&&box.every(Number.isFinite)&&box[0]>=-180&&box[2]<=180&&box[1]>=-85&&box[3]<=85&&box[0]<box[2]&&box[1]<box[3]) {
      const params=new URLSearchParams({bbox:box.join(","),layer:"mapnik"});
      const marker=u.searchParams.get("marker");if(marker){const m=marker.split(",");const a=m.map(Number);if(m.length===2&&m.every(x=>x.trim()!=="")&&a.every(Number.isFinite)&&Math.abs(a[0])<=85&&Math.abs(a[1])<=180)params.set("marker",a.join(","));}
      return {kind:"embed",url:"https://www.openstreetmap.org/export/embed.html?"+params,title:"OpenStreetMap",value:"osm"};
    }
  }
  if (host === "hellven73.github.io") {
    if (/^\/pixelos\/?$/.test(u.pathname) && u.searchParams.get("gx-search")) {
      const q=u.searchParams.get("gx-search")!; return {kind:"search",url:gxSearchURL(q),title:q,value:q};
    }
    if (/^\/pixel-arcade(?:\/|$)/.test(u.pathname)) return {kind:"embed",url:u.href,title:"PixelArcade"};
    if (/^\/pixelmaps(?:\/|$)/.test(u.pathname)) return {kind:"embed",url:u.href,title:"PixelMaps"};
  }
  return unavailable;
}

export type GXAppTarget = {app: import("./types").AppId; payload?: string};
const serviceApps: Record<string, import("./types").AppId> = {
  "pixel-arcade":"arcade", pixelcalc:"pixelcalc", pixelmaps:"maps", pixelstudy:"study",
  pixelmail:"mail", pixeltrip:"trip", pixelid:"pixelid",
};
const appIds = ["pixelcalc","studio","clock","tube","chat","entertainment","console","weather","files","code","notes","terminal","music","photos","calendar","calculator","tasks","pixelid","settings","arcade","study","ai","trip","maps","mail","store","welcome","websites"] as const;
export function gxAppURL(id: import("./types").AppId) {
  return "https://hellven73.github.io/pixelos/?app="+encodeURIComponent(id);
}
export function gxAppTarget(raw: string): GXAppTarget | null {
  const input=raw.trim();
  const r=gxRoute(input);
  if(r.kind==="video")return {app:"tube",payload:"gx-video:"+r.value};
  if(r.kind==="tube")return {app:"tube",...(r.value?{payload:"gx-search:"+r.value}: {})};
  try {
    const u=new URL(r.url);
    if(u.protocol!=="https:"||u.hostname!=="hellven73.github.io"||u.username||u.password||u.port)return null;
    const part=u.pathname.split("/").filter(Boolean)[0];
    if(part==="pixelos"){
      const id=u.searchParams.get("app");
      if(id && (appIds as readonly string[]).includes(id))return {app:id as typeof appIds[number]};
      return null;
    }
    if(part==="pixel-arcade" && /^\/pixel-arcade\/ai(?:\/|$)/.test(u.pathname))return {app:"ai"};
    const id=Object.hasOwn(serviceApps,part)?serviceApps[part]:undefined;
    return id?{app:id}:null;
  } catch {return null;}
}

export type GXMode="app"|"reader"|"embed"|"search"|"dashboard"|"native"|"unavailable";
export function gxMode(raw:string,desktop=false):GXMode{
  if(gxAppTarget(raw))return "app";
  const r=gxRoute(raw);
  if(r.kind==="home")return "dashboard";
  if(r.kind==="search")return "search";
  if(r.kind==="wiki")return "reader";
  if(r.kind==="embed"||r.kind==="video")return "embed";
  return desktop&&r.kind==="unavailable"&&r.url.startsWith("https://")?"native":"unavailable";
}
export const gxModeLabel:Record<GXMode,string>={app:"PixelOS app",reader:"Article reader",embed:"Official embed",search:"PixelSearch",dashboard:"Dashboard",native:"Desktop Chromium",unavailable:"Unavailable in web edition"};
export type GXGroup="Gaming"|"Everyday"|"Study";
export function suggestedGroup(route:GXRoute,previous:GXGroup):GXGroup{
  if(route.kind==="home")return previous;
  if(route.kind==="wiki"||route.value==="scratch")return "Study";
  if(route.kind==="video"||route.kind==="tube"||route.title==="PixelArcade")return "Gaming";
  if(route.kind==="search")return previous;
  return "Everyday";
}

/** Search visibility is based on supported routes, not a claim of live reachability. */
export function gxCanOpenURL(raw:string,desktop=false):boolean {
  let url:URL;
  try {
    url=new URL(raw);
    if(url.protocol!=="https:"||url.username||url.password||url.port)return false;
  } catch {return false;}
  const mode=gxMode(url.href,desktop);
  if(mode==="native"){
    // Match the desktop public HTTPS address policy for result visibility.
    return url.href.length<=4096&&url.hostname.includes(".")&&!/^(?:\d+\.\d+\.\d+\.\d+|\[)/.test(url.hostname)&&!/\.(?:local|localhost|internal|test|invalid|onion)$/.test(url.hostname);
  }
  return mode!=="unavailable";
}
