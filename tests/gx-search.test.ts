import {describe,it,expect,vi,afterEach} from "vitest";
import {validateWebResults,stripHtml,safeHttpsUrl,searchWeb} from "../src/core/gxSearch";
describe("PixelSearch results",()=>{
  it("only accepts valid HTTPS results with plain text fields",()=>{
    expect(validateWebResults({results:[{title:"Good",url:"https://example.com",description:"Description",source:"Web"},{title:"Bad",url:"javascript:alert(1)",description:"No"}]})).toEqual([{title:"Good",url:"https://example.com/",description:"Description",source:"Web"}]);
  });
  it("strips HTML tags and decodes common entities",()=>{
    expect(stripHtml('<span class="searchmatch">Minecraft</span> &amp; &quot;friends&quot;')).toBe('Minecraft & "friends"');
  });
  it("rejects unsafe URLs",()=>{
    expect(safeHttpsUrl("http://example.com")).toBeNull();
    expect(safeHttpsUrl("https://user:pass@example.com")).toBeNull();
    expect(safeHttpsUrl("https://example.com:8443")).toBeNull();
    expect(safeHttpsUrl("https://example.com/path")).toBe("https://example.com/path");
  });
});

describe("Free search fallback",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("uses direct public sources, deduplicates links and supplies an instant answer",async()=>{
    const mock=vi.fn(async(input:RequestInfo|URL)=>{
      const url=String(input);
      if(url.includes("pixelsearch-config.json"))return Response.json({endpoint:""});
      if(url.includes("en.wikipedia.org"))return Response.json({query:{search:[{title:"Test",snippet:"<b>Test</b> article"}]}});
      if(url.includes("hn.algolia.com"))return Response.json({hits:[{title:"Example",url:"https://example.com/"},{title:"Duplicate",url:"https://example.com/"}]});
      if(url.includes("api.duckduckgo.com"))return Response.json({Heading:"Test",AbstractText:"Answer",AbstractURL:"https://en.wikipedia.org/wiki/Test",AbstractSource:"Wikipedia",RelatedTopics:[]});
      throw Error("Unexpected endpoint");
    });
    vi.stubGlobal("fetch",mock);
    const instant=vi.fn();
    const results=await searchWeb("test",new AbortController().signal,instant);
    expect(results?.map(r=>r.source)).toEqual(["Wikipedia","Hacker News"]);
    expect(instant).toHaveBeenCalledWith(expect.objectContaining({heading:"Test",text:"Answer"}));
    expect(mock).toHaveBeenCalledTimes(4);
  });
  it("uses the configured provider alone when available",async()=>{
    const mock=vi.fn(async(input:RequestInfo|URL)=>String(input).includes("pixelsearch-config.json")?Response.json({endpoint:"https://example.com/search"}):Response.json({results:[{title:"Test",url:"https://example.com/",description:"Result"}]}));
    vi.stubGlobal("fetch",mock);
    expect(await searchWeb("test",new AbortController().signal)).toHaveLength(1);
    expect(mock).toHaveBeenCalledTimes(2);
  });
});
