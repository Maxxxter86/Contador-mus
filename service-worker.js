const CACHE='mus-marcador-v10';
const BASE=new URL('./',self.registration.scope);
const ASSETS=['./','./index.html','./score.js','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mus-marcador-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;
if(r.mode==='navigate'){event.respondWith(fetch(r).then(async response=>{if(response.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone())}return response}).catch(()=>caches.match('./index.html')));return}
event.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(async response=>{if(response.ok){const cache=await caches.open(CACHE);await cache.put(r,response.clone())}return response})))});
