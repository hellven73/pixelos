import { describe, expect, it, vi } from "vitest";
import worker, {publicVideo} from "../workers/pixeltube-api.mjs";
import {mergeTubeVideos,tubeDuration,searchTube} from "../src/core/tubeFeed";
const video = {id:"M7lc1UVf-VE",snippet:{title:"Science lesson",channelTitle:"Learning Channel",channelId:"channel",categoryId:"27",publishedAt:"2026-01-01",liveBroadcastContent:"none"},status:{privacyStatus:"public",embeddable:true},contentDetails:{duration:"PT8M35S"},statistics:{viewCount:"42"}};
const origin="https://hellven73.github.io";
describe("Official public video gateway",()=>{
  it("rejects age restrictions, blocked regions, private videos and disabled embeds",()=>{
    expect(publicVideo(video)?.durationSeconds).toBe(515);
    expect(publicVideo({...video,contentDetails:{...video.contentDetails,contentRating:{ytRating:"ytAgeRestricted"}}})).toBeNull();
    expect(publicVideo({...video,contentDetails:{...video.contentDetails,regionRestriction:{allowed:["US"]}}})).toBeNull();
    expect(publicVideo({...video,status:{...video.status,privacyStatus:"private"}})).toBeNull();
    expect(publicVideo({...video,status:{...video.status,embeddable:false}})).toBeNull();
    expect(publicVideo({...video,contentDetails:{duration:"PT1M"}},true)).toBeNull();
  });
  it("uses strict public search, confirms video metadata, paginates and never exposes credentials",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(Response.json({items:[{id:{videoId:video.id}}],nextPageToken:"CAIQAA"})).mockResolvedValueOnce(Response.json({items:[video]}));
    vi.stubGlobal("fetch",mock);
    try {
      const r=await worker.fetch(new Request("https://worker.example/search?q=science&page=first",{headers:{Origin:origin}}),{YOUTUBE_API_KEY:"test-secret"},{});
      expect(r.status).toBe(200);
      const data=await r.json();
      expect(data.videos).toHaveLength(1);
      expect(data.nextPageToken).toBe("CAIQAA");
      expect(JSON.stringify(data)).not.toContain("test-secret");
      const search=mock.mock.calls[0][0] as URL;
      expect(search.searchParams.get("safeSearch")).toBe("strict");
      expect(search.searchParams.get("videoEmbeddable")).toBe("true");
      expect(search.searchParams.get("regionCode")).toBe("AU");
      expect(search.searchParams.get("pageToken")).toBe("first");
      expect((await worker.fetch(new Request("https://worker.example/search?q=science",{headers:{Origin:"https://unrelated.test"}}),{YOUTUBE_API_KEY:"test-secret"},{})).status).toBe(403);
    } finally {vi.unstubAllGlobals();}
  });
  it("formats durations, deduplicates pages, and validates remote payload",async()=>{
    const v=publicVideo(video)!;
    expect(tubeDuration(515)).toBe("8:35");expect(tubeDuration(3661)).toBe("1:01:01");
    expect(mergeTubeVideos([v],[v])).toHaveLength(1);
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({videos:[v],nextPageToken:"next"})));
    try {expect((await searchTube("science","search","relevance",null,new AbortController().signal)).videos).toHaveLength(1);}
    finally {vi.unstubAllGlobals();}
  });
});
