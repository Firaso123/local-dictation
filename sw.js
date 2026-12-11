// Bump SHELL for every app release. Keep model caches and shared runtime intact.
const SHELL='dictation-shell-v0.1.4',RUNTIME='dictation-runtime-v1';
const paths=['./','./index.html','./app.js','./core.js','./worker.js','./capture.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
const shellUrls=new Set(paths.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(SHELL);
 await c.addAll(paths.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name!==SHELL&&(name==='dictation-shell-v1'||name.startsWith('dictation-shell-v0.')))await caches.delete(name);
 }
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{
 if(e.data?.type==='CLAIM_CLIENTS')e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||r.headers.has('range')||r.cache==='no-store')return;
 if(u.origin===self.location.origin&&(shellUrls.has(u.href)||(r.mode==='navigate'&&u.href.startsWith(self.registration.scope)))){
  e.respondWith((async()=>{
   const c=await caches.open(SHELL);
   const hit=await c.match(r);
   if(hit)return hit;
   try{return await fetch(r);}catch(err){
    if(r.mode==='navigate'){const fallback=await c.match(new URL('./index.html',self.registration.scope));if(fallback)return fallback;}
    throw err;
   }
  })());
 }else if(['cdn.jsdelivr.net','unpkg.com'].includes(u.hostname)){
  e.respondWith((async()=>{
   const c=await caches.open(RUNTIME);
   const hit=await c.match(r);if(hit)return hit;
   const res=await fetch(r);
   if(res.ok||res.type==='opaque'){try{await c.put(r,res.clone());}catch(err){console.warn('Runtime cache failed',err);}}
   return res;
  })());
 }
});
