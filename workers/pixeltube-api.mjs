const ORIGINS = new Set(["https://hellven73.github.io", "https://pixelarcade.com.au", "https://www.pixelarcade.com.au"]);
const API = "https://www.googleapis.com/youtube/v3/";
const FEATURED_QUERY = "science|education|technology|gaming|sport";
const ID = /^[A-Za-z0-9_-]{11}$/;
const TOKEN = /^[A-Za-z0-9_=-]{1,300}$/;
const categories = {"10":"Music","17":"Sports","20":"Gaming","22":"Entertainment","23":"Entertainment","24":"Entertainment","25":"Other","26":"Creativity","27":"Learning","28":"Technology","1":"Creativity","2":"Other","15":"Other","19":"Other","29":"Other"};
function json(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {status, headers: {"Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":status === 200 ? "public, max-age=900" : "no-store","Vary":"Origin", ...(ORIGINS.has(origin) ? {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS"} : {})}});
}
function durationSeconds(value) {
  const m = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value || "");
  return m ? Number(m[1] || 0)*86400 + Number(m[2] || 0)*3600 + Number(m[3] || 0)*60 + Number(m[4] || 0) : 0;
}
export function publicVideo(v, discover = false) {
  const details=v.contentDetails, snippet=v.snippet, status=v.status;
  if (!ID.test(v.id || "") || !snippet || !details || status?.privacyStatus !== "public" || status?.embeddable !== true) return null;
  // Never surface age-restricted videos or bypass country restrictions.
  if (details.contentRating?.ytRating === "ytAgeRestricted") return null;
  const restriction=details.regionRestriction;
  if (restriction?.blocked?.includes("AU") || (Array.isArray(restriction?.allowed) && !restriction.allowed.includes("AU"))) return null;
  const duration=durationSeconds(details.duration);
  if (!duration || (discover && duration < 240) || snippet.liveBroadcastContent !== "none" || !snippet.title || !snippet.channelTitle || !Number.isFinite(Date.parse(snippet.publishedAt))) return null;
  const views=Number(v.statistics?.viewCount);
  return {id:v.id,title:snippet.title.slice(0,240),channel:snippet.channelTitle.slice(0,100),channelId:snippet.channelId,category:categories[snippet.categoryId] || "Other",published:snippet.publishedAt,durationSeconds:duration,...(Number.isFinite(views)&&views>=0?{views}:{}),...(duration>=240?{fullLength:true}:{})};
}
async function youtube(path, params, key) {
  const url=new URL(API+path);
  for (const [k,v] of Object.entries(params)) if (v) url.searchParams.set(k,v);
  // Secret stays on the Worker. Never log or return the upstream URL or response errors.
  url.searchParams.set("key",key.trim());
  const response=await fetch(url,{headers:{"Accept":"application/json"}, signal:AbortSignal.timeout(12000)});
  if (!response.ok) {
    const details=await response.json().catch(()=>({}));
    const reason=details?.error?.errors?.[0]?.reason || details?.error?.details?.[0]?.reason || details?.error?.status || "";
    const msg=String(details?.error?.message||"");
    const safeReason=/api key.{0,35}(invalid|not valid|expired)|invalid api key/i.test(msg)?"invalid_key":/not been used|api.*disabled|access not configured/i.test(msg)?"api_not_enabled":/referer|referrer|ip address|restricted/i.test(msg)?"key_restriction":/quota|rate limit/i.test(msg)?"quota":/parameter|invalid argument|invalid value/i.test(msg)?"invalid_parameter":/^[A-Za-z_]{1,80}$/.test(reason)?reason:"unknown";
    throw new Error("YouTube API "+response.status+" ("+safeReason+"_"+path+")");
  }
  return response.json();
}
export default {
  async fetch(request, env, ctx) {
    const url=new URL(request.url), origin=request.headers.get("Origin")||"";
    if (!ORIGINS.has(origin)) return json({error:"Origin not allowed"},403);
    if (request.method==="OPTIONS") return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Max-Age":"3600","Vary":"Origin"}});
    if (request.method!=="GET") return json({error:"Method not allowed"},405,origin);
    if (url.pathname!=="/search") return json({error:"Not found"},404,origin);
    if (!env.YOUTUBE_API_KEY) return json({error:"Video search not configured"},503,origin);
    const mode=url.searchParams.get("mode")||"search", discover=mode==="discover";
    if (!discover && mode!=="search") return json({error:"Invalid search mode"},400,origin);
    const q=discover ? FEATURED_QUERY : (url.searchParams.get("q")||"").trim().replace(/\s+/g," ");
    const page=url.searchParams.get("page")||"";
    if (q.length<2 || q.length>100 || (page && !TOKEN.test(page))) return json({error:"Invalid search parameters"},400,origin);
    const order=discover?"relevance":({latest:"date",popular:"viewCount"}[url.searchParams.get("sort")]||"relevance");
    const cacheUrl=new URL(url.origin+"/search");
    for (const [k,v] of Object.entries({mode,q,page,order,origin})) cacheUrl.searchParams.set(k,v);
    const cacheKey=new Request(cacheUrl.toString());
    const cache=(/** @type {any} */ (globalThis)).caches?.default;
    const cached=cache && await cache.match(cacheKey).catch(()=>undefined);
    if (cached) return cached;
    try {
      const result=await youtube("search",{part:"snippet",type:"video",q,order,maxResults:"24",safeSearch:"strict",regionCode:"AU",videoEmbeddable:"true",videoDuration:discover?"medium":"",pageToken:page},env.YOUTUBE_API_KEY);
      const ids=(result.items||[]).map(i=>i.id?.videoId).filter(id=>ID.test(id||""));
      const verified=ids.length?await youtube("videos",{part:"snippet,contentDetails,status,statistics",id:ids.join(",")},env.YOUTUBE_API_KEY):{items:[]};
      const byId=new Map((verified.items||[]).map(v=>[v.id,publicVideo(v,discover)]));
      const videos=ids.map(id=>byId.get(id)).filter(Boolean);
      const response=json({videos,nextPageToken:TOKEN.test(result.nextPageToken||"")?result.nextPageToken:null},200,origin);
      if (cache && ctx?.waitUntil) ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
      return response;
    } catch(error) {
      return json({error:/^YouTube API [0-9]{3} \([A-Za-z_]{1,80}\)$/.test(error?.message||"")?error.message:"YouTube search temporarily unavailable."},503,origin);
    }
  }
};
