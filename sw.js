const cacheName='kaist-life-f09f14fa53c10f';
const files=["./","index.html","mark.svg","manifest.webmanifest","vendor/leaflet.css","styles.css","vendor/leaflet.js","vendor/lucide.js","coordinates.js","data.js","terrain.js","core.js","routes.js","files.js","map.js","planner.js","daily.js","app.js","icon-192.png","icon-512.png","duck.svg","vendor/fflate.js","vendor/pdf.mjs","vendor/pdf.worker.mjs"];
const local=new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(list=>Promise.all(list.filter(k=>k.startsWith('kaist-life-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  url.hash='';
  if(e.request.mode==='navigate')url.search='';
  if(e.request.method!=='GET'||!local.has(url.href))return;
  const key=url.href;
  const response=fetch(e.request).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status);
    return r;
  });
  e.waitUntil(response.then(r=>caches.open(cacheName).then(c=>c.put(key,r.clone()))).catch(()=>{}));
  e.respondWith(response.catch(async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(key)||Response.error();
  }));
});
