import { describe, expect, it } from "vitest";
import snapshot from "../public/tube-feed.json";
import { validateTubeFeed, filterTubeVideos, tubeThumbnail } from "../src/core/tubeFeed";

describe("PixelTube public catalogue", () => {
  it("includes real metadata from multiple official channels and the featured channel", () => {
    const feed = validateTubeFeed(snapshot);
    expect(feed.videos.length).toBeGreaterThan(30);
    expect(feed.videos.some(v=>v.channelId==="UCAjipR1MDND0A7sPTH0yvvA")).toBe(true);
    expect(new Set(feed.videos.map(v=>v.id)).size).toBe(feed.videos.length);
    expect(new Set(feed.videos.map(v=>v.category)).size).toBeGreaterThanOrEqual(5);
  });
  it("contains verified regular uploads and keeps other uploads searchable", () => {
    const {videos} = validateTubeFeed(snapshot);
    const regular = videos.filter(v => v.fullLength === true);
    expect(regular.length).toBeGreaterThan(30);
    expect(regular.filter(v => v.channelId === "UCAjipR1MDND0A7sPTH0yvvA").length).toBeGreaterThan(0);
    expect(videos.some(v => v.fullLength !== true)).toBe(true);
  });
  it("identifies Shorts using the separate public shorts playlists", () => {
    const {videos} = validateTubeFeed(snapshot);
    const shorts = videos.filter(v => v.isShort === true);
    expect(shorts.length).toBeGreaterThan(30);
    expect(shorts.every(v => v.fullLength !== true)).toBe(true);
    expect(shorts.some(v => v.channelId === "UCAjipR1MDND0A7sPTH0yvvA")).toBe(true);
  });
  it("filters by text, category and view sorting", () => {
    const feed = validateTubeFeed(snapshot);
    const nasa = filterTubeVideos(feed.videos, "nasa", "Science");
    expect(nasa.length).toBeGreaterThan(0);
    expect(nasa.every(v=>v.category==="Science" && v.channel==="NASA")).toBe(true);
    const ordered = filterTubeVideos(feed.videos, "", "All", "popular");
    expect(ordered[0].views ?? -1).toBeGreaterThanOrEqual(ordered[1].views ?? -1);
    expect(filterTubeVideos(feed.videos, "notavideotitleunmatched", "All")).toEqual([]);
    expect(tubeThumbnail(nasa[0].id)).toContain("https://i.ytimg.com/vi/");
  });
  it("rejects malformed feed entries", () => {
    expect(validateTubeFeed({videos:[{id:"javascript:alert(1)"}]}).videos).toEqual([]);
    expect(validateTubeFeed(null).videos).toEqual([]);
  });
});
