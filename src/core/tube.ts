const videoPattern = /^[A-Za-z0-9_-]{11}$/;

export function youtubeVideoId(input: string): string | null {
  const value = input.trim();
  if (videoPattern.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.split("/").filter(Boolean);
    let id: string | null = null;
    if (host === "youtu.be" && parts.length === 1) id = parts[0];
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (parts.length === 2 && ["shorts", "live", "embed"].includes(parts[0])) id = parts[1];
    }
    return id && videoPattern.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function youtubeWatchUrl(id: string) {
  return "https://www.youtube.com/watch?v=" + encodeURIComponent(id);
}

export function youtubeEmbedUrl(id: string) {
  return "https://www.youtube.com/embed/" + encodeURIComponent(id) + "?playsinline=1";
}
