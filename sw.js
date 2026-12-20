/* Hors ligne : garde le site, l'avis et les points en cache pour le terrain. */
var C="luka-hub-v5",CORE=["./","index.html","points.json","luka.jpg","avis-officiel.jpg","hero-pont.jpg","hero-pont-m.jpg","vendor/leaflet/leaflet.js","vendor/leaflet/leaflet.css","vendor/qr/qrcode.js"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var u=new URL(e.request.url);if(e.request.method!=="GET")return;
 if(u.origin===location.origin){e.respondWith(fetch(e.request).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request.url.split("?")[0],cp)});return r}).catch(function(){return caches.match(e.request.url.split("?")[0]).then(function(r){return r||caches.match("index.html")})}));return}
 if(/arcgisonline|cartocdn/.test(u.host)){e.respondWith(caches.open("luka-tiles").then(function(c){return c.match(e.request).then(function(h){var f=fetch(e.request).then(function(r){if(r.ok)c.put(e.request,r.clone());return r}).catch(function(){return h});return h||f})}))}});
