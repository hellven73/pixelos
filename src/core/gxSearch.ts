export type WebResult={title:string;url:string;description:string};
export type SearchConfig={endpoint:string};
const config="pixelsearch-config.json";
export function validateWebResults(value: unknown): WebResult[] {
  if(!value || typeof value!=="object" || !Array.isArray((value as {results?:unknown}).results))return [];
  const results=(value as {results:unknown[]}).results;
  return results.flatMap(item=>{
    if(!item || typeof item!=="object")return [];
    const r=item as Partial<WebResult>;
    if(typeof r.title!=="string" || typeof r.url!=="string" || typeof r.description!=="string")return [];
    try {const u=new URL(r.url);if(u.protocol!=="https:"||u.username||u.password||u.port)return [];
      return [{title:r.title.slice(0,220),url:u.href,description:r.description.slice(0,550)}];
    }catch{return [];}
  }).slice(0,20);
}
export async function searchWeb(query:string,signal:AbortSignal):Promise<WebResult[]|null>{
  const r=await fetch("./"+config,{signal,cache:"no-store"});
  if(!r.ok)throw Error("Search configuration unavailable");
  const data=await r.json() as Partial<SearchConfig>;
  if(!data.endpoint)return null;
  const endpoint=new URL(data.endpoint);
  if(endpoint.protocol!=="https:"||endpoint.username||endpoint.password||endpoint.port)throw Error("Invalid search endpoint");
  endpoint.searchParams.set("q",query.trim().slice(0,200));
  const result=await fetch(endpoint,{signal,credentials:"omit",cache:"no-store"});
  if(!result.ok)throw Error("Search service unavailable");
  return validateWebResults(await result.json());
}
