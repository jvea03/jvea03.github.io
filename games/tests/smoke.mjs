import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../..', import.meta.url).pathname;
const PORT = 4173;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };

function serve() {
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = join(ROOT, path);
      if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end('no'); return; }
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
      res.end(readFileSync(file));
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

async function waitFor(url, ms = 30000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try { const r = await fetch(url); if (r.ok || r.status === 404) return; } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('timeout ' + url);
}

const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const server = await serve();
let emu;
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  emu = spawn('npx', ['firebase', 'emulators:start', '--only', 'firestore,auth', '--project', 'little-guy-arcade'], { cwd: ROOT, stdio: 'pipe' });
  await waitFor('http://127.0.0.1:8080/');
  await waitFor('http://127.0.0.1:9099/');
}

const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-gpu'], headless: true });
const errors = [];
const seen = [];
const firestore4xx = [];
const gaRequests = [];
async function open(path, width) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800 });
  page.on('pageerror', e => errors.push(path + ' ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(path + ' ' + m.text()); });
  page.on('request', req => {
    const url = req.url();
    if (/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/.test(url)) gaRequests.push(path + ' ' + url);
    if (/firestore\.googleapis\.com|identitytoolkit|securetoken|127\.0\.0\.1:8080|127\.0\.0\.1:9099/.test(url)) {
      seen.push({ url, method: req.method(), headers: req.headers() });
    }
  });
  page.on('response', res => {
    const url = res.url();
    if (res.request().method() === 'OPTIONS') return;
    if (!/firestore\.googleapis\.com|127\.0\.0\.1:8080/.test(url)) return;
    if (res.status() >= 400) firestore4xx.push(res.status() + ' ' + url);
  });
  await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  return page;
}

try {
  const mobile = await open('/games/?emulator=1', 390);
  await mobile.waitForSelector('#featured .tile');
  const title = await mobile.title();
  if (title !== 'Little Guy Arcade') throw new Error('bad title ' + title);
  await mobile.keyboard.press('/');
  const focused = await mobile.evaluate(() => document.activeElement && document.activeElement.id);
  if (focused !== 'q') throw new Error('slash did not focus search');
  await mobile.type('#q', 'hotel');
  await mobile.waitForFunction(() => document.getElementById('found').textContent.includes('found'));
  const hits = await mobile.$$eval('#results a[data-game]', as => as.map(a => a.dataset.game));
  if (!hits.includes('hotel')) throw new Error('search missed hotel');
  await mobile.close();

  const badgePage = await open('/games/', 390);
  await badgePage.waitForSelector('.grecaptcha-badge', { timeout: 15000 });
  const badgeHidden = await badgePage.$eval('.grecaptcha-badge', el => getComputedStyle(el).visibility === 'hidden');
  if (!badgeHidden) throw new Error('reCAPTCHA badge is still visible');
  const notice = await badgePage.$eval('footer .recaptcha-note', el => el.textContent);
  if (!notice.includes('protected by reCAPTCHA')) throw new Error('missing reCAPTCHA notice');
  const arcadeDiscord = await badgePage.$$eval('a[data-discord]', as => as.length);
  if (arcadeDiscord < 2) throw new Error('arcade Discord links missing');
  await badgePage.close();

  const desk = await open('/games/?emulator=1', 1280);
  await desk.waitForSelector('a[data-game="hotel"]');
  const featured = await desk.$eval('#t-featured', el => el.textContent);
  if (!/Featured game of the day/.test(featured)) throw new Error('missing featured of the day');
  const featuredHeight = await desk.$eval('#featured .tile', el => el.getBoundingClientRect().height);
  if (featuredHeight < 200) throw new Error('featured card collapsed to ' + featuredHeight + 'px');
  await desk.waitForSelector('#challenge-list li');
  await desk.waitForSelector('#badge-list-home li');
  const install = await desk.$('#install');
  if (!install) throw new Error('missing install button');
  await desk.waitForFunction(() => [...performance.getEntriesByType('resource')].some(e => e.name.includes(':runAggregationQuery')), { timeout: 8000 });
  const signedOut = await desk.evaluate(() => !localStorage.getItem('lga-player'));
  if (!signedOut) throw new Error('expected a signed-out arcade visit');
  if (firestore4xx.length) throw new Error('signed-out Firestore 4xx:\n' + firestore4xx.join('\n'));
  const agg = seen.filter(x => x.url.includes(':runAggregationQuery') && x.method !== 'OPTIONS');
  if (!agg.length) throw new Error('no rating count query');
  if (agg.some(x => !/\/ratings\/[a-z][a-z0-9-]{1,31}:runAggregationQuery/.test(x.url))) {
    throw new Error('rating count query missed the ratings parent: ' + agg.map(x => x.url).join(', '));
  }
  await desk.close();

  const visit = await open('/games/?utm_source=newsletter&emulator=1', 390);
  await visit.waitForFunction(() => typeof window.lgaVisit === 'function');
  const first = await visit.evaluate(() => window.lgaVisit());
  if (first.source !== 'newsletter' || first.landing !== '/games/') throw new Error('signup source missed utm: ' + JSON.stringify(first));
  await visit.goto(`http://127.0.0.1:${PORT}/hotel-nope/?utm_source=other`, { waitUntil: 'domcontentloaded' });
  await visit.waitForFunction(() => typeof window.lgaVisit === 'function');
  const kept = await visit.evaluate(() => window.lgaVisit());
  if (kept.source !== 'newsletter' || kept.landing !== '/games/') throw new Error('signup source changed mid-session: ' + JSON.stringify(kept));
  await visit.close();

  const badges = await open('/games/badges.html', 390);
  await badges.waitForSelector('#badge-list .badge-art');
  const badgeCount = await badges.$$eval('#badge-list .badge-art', nodes => nodes.length);
  if (badgeCount < 10) throw new Error('badge art missing, saw ' + badgeCount);
  const slots = await badges.$$eval('#showcase .show-slot', nodes => nodes.length);
  if (slots !== 5) throw new Error('showcase should have 5 slots');
  await badges.close();

  const game = await open('/hotel-nope/', 390);
  await game.waitForSelector('h1');
  const og = await game.$eval('meta[property="og:image"]', el => el.content);
  if (!og.endsWith('/games/og/hotel.jpg')) throw new Error('bad og image ' + og);
  const ogRes = await fetch(`http://127.0.0.1:${PORT}/games/og/hotel.jpg`);
  if (!ogRes.ok) throw new Error('og image did not resolve');
  const hotelDiscord = await game.$eval('a[data-discord]', a => ({ href: a.href, target: a.target, rel: a.rel, text: a.textContent }));
  if (hotelDiscord.href !== 'https://discord.gg/z288eBGb6r' || hotelDiscord.target !== '_blank' || !hotelDiscord.rel.includes('noopener')) {
    throw new Error('hotel Discord link is wrong: ' + JSON.stringify(hotelDiscord));
  }
  await game.close();

  const learn = await open('/hunt-and-peck/', 390);
  if (await learn.$('a[data-discord]')) throw new Error('learning game should not link Discord');
  await learn.close();
  const teachers = await open('/games/teachers.html', 390);
  if (await teachers.$('a[data-discord]')) throw new Error('Teacher Pack page should not link Discord');
  await teachers.close();

  const page = await open('/games/?emulator=1', 1280);
  await page.evaluate(() => {
    localStorage.setItem('hotel-nope-1', JSON.stringify({ s: [true, true, true] }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('mine') && document.getElementById('mine').textContent.startsWith('3'));
  await page.waitForFunction(() => !document.getElementById('acts').hidden);
  await page.click('#join');
  await page.waitForSelector('#pick[open]');
  await page.click('#use');
  await page.waitForFunction(() => {
    const who = document.getElementById('who');
    const oops = document.getElementById('oops');
    return (who && who.textContent !== 'Your stars') || (oops && oops.textContent);
  }, { timeout: 20000 });
  const joinState = await page.evaluate(() => ({
    who: document.getElementById('who').textContent,
    oops: document.getElementById('oops').textContent,
    player: localStorage.getItem('lga-player'),
  }));
  if (joinState.who === 'Your stars') throw new Error('join failed: ' + (joinState.oops || 'no player name') + ' ' + joinState.player);
  const uid = await page.evaluate(() => JSON.parse(localStorage.getItem('lga-player')).uid);
  const score = await fetch(`http://127.0.0.1:8080/v1/projects/little-guy-arcade/databases/(default)/documents/players/${uid}/scores/hotel`);
  if (!score.ok) {
    const player = await fetch(`http://127.0.0.1:8080/v1/projects/little-guy-arcade/databases/(default)/documents/players/${uid}`);
    if (!player.ok) throw new Error('star save did not reach the emulator');
  }

  const clickHotelRate = () => page.evaluate(() => {
    const button = [...document.querySelectorAll('button[data-rate="hotel"]')].find(el => el.getClientRects().length);
    if (!button) throw new Error('no visible hotel Like button');
    button.click();
  });
  await clickHotelRate();
  await page.waitForFunction(() => [...document.querySelectorAll('button[data-rate="hotel"]')].some(el => el.getClientRects().length && el.getAttribute('aria-pressed') === 'true'), { timeout: 10000 });
  const vote = await fetch(`http://127.0.0.1:8080/v1/projects/little-guy-arcade/databases/(default)/documents/ratings/hotel/votes/${uid}`);
  if (!vote.ok) throw new Error('vote did not reach the emulator');
  await clickHotelRate();
  await page.waitForFunction(() => [...document.querySelectorAll('button[data-rate="hotel"]')].some(el => el.getClientRects().length && el.getAttribute('aria-pressed') === 'false'), { timeout: 10000 });

  const quiet = await page.evaluate(() => typeof window.gtag === 'function' || [...document.scripts].some(s => /googletagmanager|google-analytics/.test(s.src)));
  if (quiet) throw new Error('smoke browser loaded Google Analytics');
  const user = 'smoke' + Date.now().toString(36);
  await page.click('#signup');
  await page.waitForSelector('#acct[open]');
  await page.type('#user', user);
  await page.type('#pass', 'smoke-pass-1');
  await page.click('#go');
  await page.waitForFunction(() => {
    const player = JSON.parse(localStorage.getItem('lga-player') || '{}');
    return !!player.login && !document.getElementById('acct').open;
  }, { timeout: 20000 });
  await page.click('#signout');
  await page.waitForSelector('#bye[open]');
  await page.click('#bye-go');
  await page.waitForFunction(() => !JSON.parse(localStorage.getItem('lga-player') || '{}').login, { timeout: 15000 });
  await page.click('#signin');
  await page.waitForSelector('#acct[open]');
  await page.type('#user', user);
  await page.type('#pass', 'smoke-pass-1');
  await page.click('#go');
  await page.waitForFunction(() => {
    const player = JSON.parse(localStorage.getItem('lga-player') || '{}');
    return !!player.login && !document.getElementById('acct').open;
  }, { timeout: 20000 });

  await page.evaluate(() => {
    const recent = { ids: ['hotel', 'fern'] };
    localStorage.setItem('lga-recent', JSON.stringify(recent));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('continue').hidden);
  const cont = await page.$$eval('#continue-top a[data-game]', as => as.map(a => a.dataset.game));
  if (!cont.includes('hotel')) throw new Error('continue playing missed hotel');

  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, { timeout: 15000 }).catch(() => {});
  await page.evaluate(async () => { if (navigator.serviceWorker) await navigator.serviceWorker.ready; });
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
  const offlineTitle = await page.title();
  if (offlineTitle !== 'Little Guy Arcade') throw new Error('offline arcade did not load');
  await page.setOfflineMode(false);
  await page.close();

  const authOrStore = seen.filter(x => x.method !== 'OPTIONS' && /identitytoolkit|securetoken|firestore|8080|9099/.test(x.url) && !/exchangeRecaptcha/.test(x.url));
  const missing = authOrStore.filter(x => !x.headers['x-firebase-appcheck']);
  if (!authOrStore.length) throw new Error('no firestore or auth requests were seen');
  if (missing.length) throw new Error('missing App Check header on ' + missing.map(x => x.url).slice(0, 5).join(', '));

  const serious = errors.filter(e => !/googletagmanager|google-analytics|recaptcha|favicon|net::ERR|Failed to load resource|ServiceWorker|service worker/.test(e));
  if (serious.length) throw new Error('console errors:\n' + serious.join('\n'));
  if (gaRequests.length) throw new Error('GA requests during smoke:\n' + gaRequests.join('\n'));
  console.log('smoke ok');
  await browser.close();
  server.close();
  if (emu) emu.kill('SIGTERM');
  process.exit(0);
} catch (e) {
  console.error(e);
  await browser.close();
  server.close();
  if (emu) emu.kill('SIGTERM');
  process.exit(1);
}
