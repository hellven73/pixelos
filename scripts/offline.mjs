import fs from "node:fs";
import {execFileSync} from "node:child_process";
import path from "node:path";
const list = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? list(path.join(dir, e.name))
        : [path.join(dir, e.name).replaceAll("\\", "/")],
    );
const files = list("dist")
  .filter((f) => !f.endsWith("sw.js") && !f.endsWith(".wasm") && !f.includes("/assistantModel.worker-"))
  .map((f) => "./" + f.slice(5));
const hash = process.env.PIXELOS_REVISION || execFileSync("git",["rev-parse","--short=12","HEAD"],{encoding:"utf8"}).trim();
fs.writeFileSync(
  "dist/sw.js",
  `const PREFIX='pixelos-'+new URL(self.registration.scope).pathname.replaceAll('/','_')+'-';const CACHE=PREFIX+'${hash}';const ASSETS=${JSON.stringify(["./", ...files])};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.endsWith('/pixelsearch-config.json'))return;if(event.request.mode==='navigate'){event.respondWith(fetch(event.request,{cache:'no-cache'}).catch(()=>caches.open(CACHE).then(async c=>(await c.match(event.request))||c.match(new URL('./index.html',self.location).href))));return}event.respondWith(caches.open(CACHE).then(c=>c.match(event.request,{ignoreVary:true})).then(hit=>hit||fetch(event.request).then(response=>{if(response.ok&&ASSETS.some(a=>new URL(a,self.location).href===url.href)){const copy=response.clone();caches.open(CACHE).then(c=>c.put(event.request,copy))}return response}).catch(()=>event.request.mode==='navigate'?caches.open(CACHE).then(c=>c.match(new URL('./index.html',self.location).href)):Response.error())))});
`,
);

