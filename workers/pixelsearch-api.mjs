// Optional provider adapter. Deploy only after the owner approves a search plan and quota.
const ORIGIN="https://hellven73.github.io";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export class SearchQuota {
  constructor(ctx){this.storage=ctx.storage;}
  async fetch(request){
    const now=new Date(), month=now.toISOString().slice(0,7);
    const allowed=await this.storage.transaction(async tx=>{
      const saved=await tx.get("monthly");
      const count=saved?.month===month?saved.count:0;
      if(count>=600)return false;
      await tx.put("monthly",{month,count:count+1});
      return true;
    });
    return Response.json({allowed});
  }
}
function plain(s){return String(s||"").replace(/<[^>]*>/g,"").slice(0,550);}
export default {
  async fetch(request,env){
    if(request.headers.get("Origin")!==ORIGIN)return json({error:"Forbidden"},403);
    const u=new URL(request.url);
    if(request.method!=="GET"||u.pathname!=="/search")return json({error:"Not found"},404);
    const q=(u.searchParams.get("q")||"").trim();
    if(!q||q.length>200)return json({error:"Invalid search query"},400);
    if(!env.BRAVE_SEARCH_API_KEY||!env.SEARCH_QUOTA)return json({error:"Web search not configured"},503);
    try {
      const guard=env.SEARCH_QUOTA.get(env.SEARCH_QUOTA.idFromName("global"));
      const permitted=await guard.fetch("https://quota.internal/reserve");
      if(!(await permitted.json()).allowed)return json({error:"Monthly search quota reached"},429);
      const api=new URL("https://api.search.brave.com/res/v1/web/search");
      api.searchParams.set("q",q);
      api.searchParams.set("country","AU");
      api.searchParams.set("search_lang","en");
      api.searchParams.set("safesearch","strict");
      api.searchParams.set("count","15");
      const r=await fetch(api,{headers:{"Accept":"application/json","X-Subscription-Token":env.BRAVE_SEARCH_API_KEY},signal:AbortSignal.timeout(10000)});
      if(!r.ok)return json({error:"Provider unavailable"},503);
      const data=await r.json();
      const items=Array.isArray(data?.web?.results)?data.web.results:[];
      return json({results:items.map(x=>({title:plain(x.title),url:String(x.url||""),description:plain(x.description)}))});
    }catch{return json({error:"Web search unavailable"},503);}
  }
};