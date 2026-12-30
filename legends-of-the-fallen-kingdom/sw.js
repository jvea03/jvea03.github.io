// Generated at build time from tools/sw-template.js
const CACHE = 'lofk-a826f7ba5674-2';
const FILES = ["./","./assets/index-C_qApl5z.css","./assets/index-SM8PImvp.js","./assets/jacquard-24-latin-400-normal-BjeQ7q1F.woff2","./assets/jersey-15-latin-400-normal-aNWaXnCO.woff2","./assets/phaser-Cjhs7sq8.js","./assets/rolldown-runtime-Dl_DZoUm.js","./assets/sprites/bg-crypt.png","./assets/sprites/bg-forest.png","./assets/sprites/bg-sanctum.png","./assets/sprites/icons.json","./assets/sprites/icons.png","./assets/sprites/monsters.json","./assets/sprites/monsters.png","./assets/sprites/objects.json","./assets/sprites/objects.png","./assets/tilesets/world.png","./assets/ui/frame-sel.png","./assets/ui/frame.png","./assets/ui/icon-192.png","./assets/ui/icon-512.png","./assets/ui/map.png","./index.html","./manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lofk-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') {
    // Pages: newest version when online, cached version when offline.
    e.respondWith(fetch(e.request).catch(() => caches.match('./', { cacheName: CACHE })));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
