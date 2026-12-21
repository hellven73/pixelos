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
  } else if (m?.type === "ask" && generator && typeof m.id === "number" && typeof m.question === "string" && typeof m.context === "string") {
    try {
      const output = await generator([
        {role:"system",content:"You are PixelAI, a PixelOS product guide. Use ONLY the provided PixelOS documentation. Give a short, accurate explanation of supported features; never invent steps, reveal private information, suggest bypassing restrictions, execute actions, or answer unrelated questions. If the docs do not answer, say so."},
        {role:"user",content:"PixelOS documentation:\n"+m.context.slice(0,2600)+"\n\nQuestion: "+m.question.slice(0,350)},
      ], {max_new_tokens:120, do_sample:false, return_full_text:false});
      const result = (output as unknown as Array<{generated_text: unknown}>)[0]?.generated_text;
      const answer = typeof result === "string" ? result : Array.isArray(result) ? String(result.at(-1)?.content ?? "") : "";
      ctx.postMessage({type:"answer",id:m.id,text:answer.trim().slice(0,1400)});
    } catch { ctx.postMessage({type:"answer",id:m.id,text:""}); }
  }
};
