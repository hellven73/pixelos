import { githubLaunchUrl } from "./links";
import { youtubeVideoId } from "./tube";

export type GXRoute = { kind: "home"|"search"|"wiki"|"video"|"tube"|"embed"|"unavailable"; url: string; title: string; value?: string };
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
  "pixel-arcade":"arcade", pixelmaps:"maps", pixelstudy:"study",
  pixelmail:"mail", pixeltrip:"trip", pixelid:"pixelid",
};
const appIds = ["studio","clock","tube","chat","entertainment","console","weather","files","code","notes","terminal","music","photos","calendar","calculator","tasks","pixelid","settings","arcade","study","ai","trip","maps","mail","store","welcome","websites"] as const;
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
