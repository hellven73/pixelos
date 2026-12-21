import { env, pipeline } from "@huggingface/transformers";

env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = true;
// Avoid cross-origin isolation requirements for the WASM backend.
env.backends.onnx.wasm!.numThreads = 1;
const MODEL = "HuggingFaceTB/SmolLM2-360M-Instruct";
const REVISION = "f794cd508df3bc77353d6cb4799e7bc42e5187ca";
const ctx = self as unknown as { postMessage: (value: unknown)=>void; onmessage: ((e:MessageEvent)=>void)|null };
type Generate = (messages: {role:string;content:string}[], options: {max_new_tokens:number;do_sample:boolean;return_full_text:boolean}) => Promise<unknown>;
type LoadOptions = {revision:string;dtype:"q4";device:"wasm";progress_callback:(info:{status:string;progress?:number})=>void};
const createGenerator = pipeline as unknown as (task:"text-generation",name:string,options:LoadOptions)=>Promise<Generate>;
let generator: Generate | null = null;
let loading = false;
ctx.onmessage = async e => {
  const m = e.data;
  if (m?.type === "load" && !generator && !loading) {
    loading = true;
    try {
      generator = await createGenerator("text-generation", MODEL, {
        revision: REVISION, dtype: "q4", device: "wasm",
        progress_callback: info => {
          if (info.status === "progress") ctx.postMessage({type:"progress",progress:info.progress});
        },
      });
      ctx.postMessage({type:"ready"});
    } catch {
      ctx.postMessage({type:"error",message:"Local model could not load. PixelOS guides are still available."});
    } finally { loading=false; }
  } else if (m?.type === "ask" && generator && typeof m.id === "number" && typeof m.question === "string" && Array.isArray(m.steps) && m.steps.length<=12 && m.steps.every((v:unknown)=>typeof v==="string")) {
    try {
      const output = await generator([
        {role:"system",content:"You select relevant sentences from a numbered PixelOS guide. Reply with only one to three sentence numbers, comma-separated. Example: 1,3. Do not write any other words. If none match, reply 0."},
        {role:"user",content:"Question: "+m.question.slice(0,350)+"\nGuide sentences:\n"+m.steps.map((v:string,i:number)=>(i+1)+". "+v.slice(0,450)).join("\n")+"\nRelevant sentence numbers:"},
      ], {max_new_tokens:24, do_sample:false, return_full_text:false});
      const result = (output as unknown as Array<{generated_text: unknown}>)[0]?.generated_text;
      const answer = typeof result === "string" ? result : Array.isArray(result) ? String(result.at(-1)?.content ?? "") : "";
      const match=answer.trim().match(/^\[?(\d{1,2}(?:\s*,\s*\d{1,2}){0,2})\]?[.!]?$/);
      ctx.postMessage({type:"answer",id:m.id,indices:match ? match[1].split(",").map(Number) : []});
    } catch { ctx.postMessage({type:"answer",id:m.id,indices:[]}); }
  }
};
