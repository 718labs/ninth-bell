const CACHE="ninth-bell-20261224-nb00003";
const SHELL=["./","./index.html","./manifest.webmanifest","./src/styles.css?v=20261224-nb00003","./src/content.js?v=20261224-nb00003","./src/engine.js?v=20261224-nb00003","./src/save.js?v=20261224-nb00003","./src/app.js?v=20261224-nb00003","./src/pwa.js?v=20261224-nb00003","./favicon.ico","./favicon-32.png","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;
 if(r.mode==="navigate"){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(ca=>ca.put("./index.html",c));return res;}).catch(()=>caches.match("./index.html")));return;}
 e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>{if(res&&res.ok){const cl=res.clone();caches.open(CACHE).then(ca=>ca.put(r,cl));}return res;})));});
