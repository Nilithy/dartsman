const C='dartsman-v194',F=['./','index.html','datenschutz.html','impressum.html','config.js','lang-fr.js','lang-es.js','lang-it.js','lang-nl.js','lang-pt.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range')||/\.mp3(\?|$)/.test(q.url)||/\?u=\d+$/.test(q.url))return;   /* ?u= ist die Suche nach Updates, nie speichern */
  const same=new URL(q.url).origin===location.origin,fresh=same&&(q.mode==='navigate'||/(\/|\.html|\.js|\.webmanifest)(\?|$)/.test(new URL(q.url).pathname));
  const net=fresh?fetch(q.url,{cache:'no-store',credentials:'same-origin'}):fetch(q);
  /* Schrift von Google auch offline: einmal geladen, dann aus dem Cache */
  const font=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(q.url);
  if(font){e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(q,cp)).catch(()=>{})}return r})));return}
  e.respondWith(net.then(r=>{if(r.ok&&same){const cp=r.clone();caches.open(C).then(c=>c.put(q,cp)).catch(()=>{})}return r}).catch(()=>caches.match(q,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'Dartsman',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'dm',renotify:true,data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if(c.url.startsWith(self.registration.scope)&&'focus' in c)return c.focus()}return self.clients.openWindow(u)}))});
