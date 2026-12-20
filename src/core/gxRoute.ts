import { githubLaunchUrl } from "./links";
import { youtubeVideoId } from "./tube";

export type GXRoute = { kind: "home"|"search"|"wiki"|"video"|"tube"|"embed"|"unavailable"; url: string; title: string; value?: string };
const wiki = "https://en.wikipedia.org";
export function gxSearchURL(query: string) {
  return wiki + "/w/index.php?search=" + encodeURIComponent(query);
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
    if (/^\/pixel-arcade(?:\/|$)/.test(u.pathname)) return {kind:"embed",url:u.href,title:"PixelArcade"};
    if (/^\/pixelmaps(?:\/|$)/.test(u.pathname)) return {kind:"embed",url:u.href,title:"PixelMaps"};
  }
  return unavailable;
}
