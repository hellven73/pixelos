export type WebResult = { title: string; url: string; description: string; source?: string };
export type InstantAnswer = { heading: string; text: string; url: string; source: string };
export type SearchConfig = { endpoint: string };
const config = "pixelsearch-config.json";

export function stripHtml(input: unknown): string {
  return String(input || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function safeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function validateWebResults(value: unknown): WebResult[] {
  if (!value || typeof value !== "object" || !Array.isArray((value as { results?: unknown }).results)) return [];
  const results = (value as { results: unknown[] }).results;
  return results.flatMap(item => {
    if (!item || typeof item !== "object") return [];
    const r = item as Partial<WebResult>;
    if (typeof r.title !== "string" || typeof r.url !== "string" || typeof r.description !== "string") return [];
    const href = safeHttpsUrl(r.url);
    if (!href) return [];
    return [{
      title: r.title.slice(0, 220),
      url: href,
      description: r.description.slice(0, 550),
      ...(typeof r.source === "string" && r.source ? { source: r.source.slice(0, 40) } : {}),
    }];
  }).slice(0, 20);
}

type WikiSearchHit = { title?: unknown; pageid?: unknown; snippet?: unknown };
async function searchWikipedia(query: string, signal: AbortSignal): Promise<WebResult[]> {
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    srnamespace: "0",
    srprop: "snippet",
    srlimit: "8",
    format: "json",
    origin: "*",
  });
  const r = await fetch("https://en.wikipedia.org/w/api.php?" + params, { signal, credentials: "omit" });
  if (!r.ok) throw Error("Search source unavailable");
  const d = await r.json() as { query?: { search?: WikiSearchHit[] } };
  const hits = Array.isArray(d.query?.search) ? d.query.search : [];
  return hits.flatMap(h => {
    if (typeof h.title !== "string" || !h.title.trim()) return [];
    const title = h.title.trim();
    const url = "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
    return [{
      title: title.slice(0, 220),
      url,
      description: stripHtml(h.snippet || "Wikipedia encyclopedia article.").slice(0, 550),
      source: "Wikipedia",
    }];
  });
}

type HNHit = { title?: unknown; url?: unknown; objectID?: unknown; points?: unknown; num_comments?: unknown; author?: unknown };
async function searchHackerNews(query: string, signal: AbortSignal): Promise<WebResult[]> {
  const params = new URLSearchParams({
    query,
    hitsPerPage: "10",
    tags: "story",
  });
  const r = await fetch("https://hn.algolia.com/api/v1/search?" + params, { signal, credentials: "omit" });
  if (!r.ok) return [];
  const d = await r.json() as { hits?: HNHit[] };
  const hits = Array.isArray(d.hits) ? d.hits : [];
  return hits.flatMap(h => {
    if (typeof h.title !== "string" || !h.title.trim()) return [];
    const rawUrl = typeof h.url === "string" && h.url ? h.url : (typeof h.objectID === "string" ? "https://news.ycombinator.com/item?id=" + encodeURIComponent(h.objectID) : "");
    const href = safeHttpsUrl(rawUrl);
    if (!href) return [];
    const meta: string[] = [];
    if (typeof h.points === "number") meta.push(h.points + " points");
    if (typeof h.num_comments === "number") meta.push(h.num_comments + " comments");
    if (typeof h.author === "string" && h.author) meta.push("by " + h.author);
    return [{
      title: stripHtml(h.title).slice(0, 220),
      url: href,
      description: meta.length ? "Web link via Hacker News · " + meta.join(" · ") : "Web link via Hacker News",
      source: "Hacker News",
    }];
  });
}

type DDGTopic = { Text?: unknown; FirstURL?: unknown; Topics?: DDGTopic[] };
type DDGResponse = {
  Heading?: unknown;
  AbstractText?: unknown;
  AbstractURL?: unknown;
  AbstractSource?: unknown;
  RelatedTopics?: DDGTopic[];
};

async function fetchDDG(query: string, signal: AbortSignal): Promise<DDGResponse | null> {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    no_html: "1",
    skip_disambig: "1",
  });
  const r = await fetch("https://api.duckduckgo.com/?" + params, { signal, credentials: "omit" });
  if (!r.ok) throw Error("DuckDuckGo unavailable");
  return await r.json() as DDGResponse;
}

function flattenDDGTopics(topics: DDGTopic[] | undefined): WebResult[] {
  if (!Array.isArray(topics)) return [];
  const out: WebResult[] = [];
  for (const t of topics) {
    if (Array.isArray(t.Topics)) {
      out.push(...flattenDDGTopics(t.Topics));
    } else if (typeof t.Text === "string" && t.Text.trim() && typeof t.FirstURL === "string") {
      const href = safeHttpsUrl(t.FirstURL);
      if (!href) continue;
      const text = stripHtml(t.Text);
      const split = text.indexOf(" - ");
      const title = split > 0 ? text.slice(0, split) : text.slice(0, 80);
      out.push({
        title: title.slice(0, 220),
        url: href,
        description: text.slice(0, 550),
        source: "DuckDuckGo",
      });
    }
  }
  return out;
}

function instantFromResponse(d: DDGResponse | null): InstantAnswer | null {
  if (!d) return null;
  const text = stripHtml(d.AbstractText);
  const url = safeHttpsUrl(d.AbstractURL);
  const heading = stripHtml(d.Heading);
  if (!text || !url || !heading) return null;
  return { heading:heading.slice(0,120), text:text.slice(0,550), url, source:stripHtml(d.AbstractSource).slice(0,80)||"DuckDuckGo" };
}

export async function searchFreeWeb(query: string, signal: AbortSignal, onInstant?: (answer: InstantAnswer | null)=>void): Promise<WebResult[]> {
  const q = query.trim().slice(0, 200);
  if (!q) return [];
  const [wikiRes, hnRes, ddgRes] = await Promise.allSettled([
    searchWikipedia(q, signal),
    searchHackerNews(q, signal),
    fetchDDG(q, signal),
  ]);
  if (signal.aborted) throw new DOMException("Search aborted", "AbortError");
  if ([wikiRes, hnRes, ddgRes].every(r=>r.status === "rejected")) throw Error("Search sources unavailable");
  const combined: WebResult[] = [];
  const wiki = wikiRes.status === "fulfilled" ? wikiRes.value : [];
  const hn = hnRes.status === "fulfilled" ? hnRes.value : [];
  const ddg = ddgRes.status === "fulfilled" ? flattenDDGTopics(ddgRes.value?.RelatedTopics).slice(0,5) : [];
  if (!signal.aborted) onInstant?.(instantFromResponse(ddgRes.status==="fulfilled" ? ddgRes.value : null));
  // Interleave top Wikipedia & real web links first so results feel balanced.
  if (wiki[0]) combined.push(wiki[0]);
  combined.push(...hn.slice(0, 4));
  combined.push(...wiki.slice(1, 5));
  combined.push(...hn.slice(4));
  combined.push(...ddg);
  const seen = new Set<string>();
  return combined.filter(item => {
    const key = item.url;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 20);
}

export async function searchWeb(query: string, signal: AbortSignal, onInstant?: (answer: InstantAnswer | null)=>void): Promise<WebResult[] | null> {
  const q = query.trim().slice(0, 200);
  if (!q) return [];
  let endpointRaw = "";
  try {
    const r = await fetch("./" + config, { signal, cache: "no-store" });
    if (r.ok) {
      const data = await r.json() as Partial<SearchConfig>;
      if (typeof data.endpoint === "string") endpointRaw = data.endpoint.trim();
    }
  } catch (err) {
    if (signal.aborted) throw err;
  }
  if (!endpointRaw) return searchFreeWeb(q, signal, onInstant);
  const endpoint = new URL(endpointRaw);
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.port) {
    throw Error("Invalid search endpoint");
  }
  endpoint.searchParams.set("q", q);
  const result = await fetch(endpoint, { signal, credentials: "omit", cache: "no-store" });
  if (!result.ok) throw Error("Search service unavailable");
  return validateWebResults(await result.json());
}
