const C='bikefit-v6';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// Eigene Dateien: erst Netz (Updates kommen an). Modell und Bibliothek: erst Cache.
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith('http'))return;const own=new URL(q.url).origin===location.origin;
const net=()=>fetch(q,own?{cache:'no-cache'}:{}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k))}return r});
e.respondWith(own?net().catch(()=>caches.match(q)):caches.match(q).then(h=>h||net()))});
