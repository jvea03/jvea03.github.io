/* Little Guy Arcade service worker. Network-first HTML, versioned caches, no Firebase or Analytics. */
const VERSION = 'lga-shell-v5';
const SHELL = [
  '/games/',
  '/games/index.html',
  '/games/arcade.css',
  '/games/arcade.js',
  '/games/day.js',
  '/games/games.js',
  '/games/saves.js',
  '/games/config.js',
  '/games/appcheck.js',
  '/games/recaptcha.css',
  '/games/analytics.js',
  '/games/kit/littleguy.js',
  '/games/badges.json',
  '/games/badges.js',
  '/games/badges.svg',
  '/games/manifest.webmanifest',
  '/games/privacy.html',
  '/games/teachers.html',
  '/games/badges.html',
  '/games/art/logo-208.webp',
  '/games/art/logo-104.webp',
  '/games/icons/icon-192.png',
  '/games/icons/icon-512.png',
  '/games/fonts/nunito-700.woff2',
  '/games/fonts/nunito-900.woff2',
  '/games/fonts/titan-one.woff2',
];
const OFFLINE_GAMES = [
  '/hunt-and-peck/', '/hotel-nope/', '/holdout-highway/', '/grudgewood/', '/fern-fixes-it/',
  '/ember-camp/', '/lantern-legends/', '/windup-showdown/', '/wacky-derby/', '/little-legends/',
  '/pop-parade/', '/scrapyard-showdown/', '/midnight-museum/', '/the-last-wordsmith/',
  '/kettle-corps/', '/thunder-tugs/', '/capes-of-comet-bay/', '/drive-in-doomsday/', '/bearhelm/',
  '/gnarly-gnomes/', '/haymaker-hall/', '/marble-puttaway/', '/fairy-tale-beatdown/',
  '/gumboot-commandos/', '/sprout-and-jared-ultra/', '/frontline-command/',
  '/team-olivers-classroom-adventure/', '/cheese-moon-rocket/', '/vaultabulary/',
  '/billys-wordslide/', '/monster-dominoes-pop/', '/perfect-bounce/', '/cupcake-junction/', '/the-big-squeeze/',
];

const SKIP = /firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebaseappcheck\.googleapis\.com|recaptchaenterprise\.googleapis\.com|google-analytics\.com|analytics\.google\.com|googletagmanager\.com|www\.google\.com|www\.gstatic\.com|recaptcha/;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isHTML(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
}

function offlineGame(url) {
  return OFFLINE_GAMES.some(path => url.pathname === path || url.pathname.startsWith(path));
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (SKIP.test(url.href)) return;

  if (isHTML(req)) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(VERSION);
        cache.put(req, fresh.clone());
        return fresh;
      } catch {
        const cached = await caches.match(req) || await caches.match(url.pathname) || await caches.match('/games/');
        return cached || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } });
      }
    })());
    return;
  }

  const cacheable = url.pathname.startsWith('/games/') || offlineGame(url);
  if (!cacheable) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req);
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) cache.put(req, fresh.clone());
      return fresh;
    } catch {
      return cached || Response.error();
    }
  })());
});
