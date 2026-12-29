/* Ancienne adresse : vide le cache et laisse la place à luka.gaugein.fr */
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf("luka-hub")===0}).map(function(x){return caches.delete(x)}))}).then(function(){return self.registration.unregister()}))});
