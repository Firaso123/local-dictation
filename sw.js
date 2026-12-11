const SHELL='dictation-shell-v1',RUNTIME='dictation-runtime-v1';
const paths=['./','./index.html','./app.js','./worker.js','./capture.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{await (await caches.open(SHELL)).addAll(paths);await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||r.headers.has('range'))return;
 if(u.origin===self.location.origin){e.respondWith((async()=>{const c=await caches.open(SHELL);try{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);return res;}catch(err){if(r.mode==='navigate'){const hit=await c.match('./index.html');if(hit)return hit;}throw err;}})());}
 else if(['cdn.jsdelivr.net','unpkg.com'].includes(u.hostname)){e.respondWith((async()=>{const c=await caches.open(RUNTIME);const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque'){try{await c.put(r,res.clone());}catch(err){console.warn('Runtime cache failed',err);}}return res;})());}
});
