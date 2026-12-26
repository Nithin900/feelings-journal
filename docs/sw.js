// Keeps the journal opening without internet. The version is stamped by tools/build.py.
const V='pf-e08d984490';
const FILES=['./','index.html','style.css','content.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/figtree.woff2','fonts/literata.woff2'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pf-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
