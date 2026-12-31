import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../..', import.meta.url).pathname;
const PORT = 4173;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };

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
}

const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-gpu'], headless: true });
const errors = [];
async function open(path, width) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800 });
  page.on('pageerror', e => errors.push(path + ' ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(path + ' ' + m.text()); });
  await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'networkidle0', timeout: 30000 });
  return page;
}

try {
  const mobile = await open('/games/?emulator=1', 390);
  await mobile.waitForSelector('#featured .tile');
  const title = await mobile.title();
  if (title !== 'Little Guy Arcade') throw new Error('bad title ' + title);
  await mobile.close();

  const desk = await open('/games/?emulator=1', 1280);
  await desk.waitForSelector('a[data-game="hotel"]');
  await desk.close();

  const game = await open('/hotel-nope/', 390);
  await game.waitForSelector('h1');
  await game.close();

  const page = await open('/games/?emulator=1', 1280);
  await page.evaluate(() => {
    localStorage.setItem('hotel-nope-1', JSON.stringify({ s: [true, true, true] }));
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.getElementById('mine') && document.getElementById('mine').textContent.startsWith('3'));
  await page.click('#join');
  await page.click('#use');
  await page.waitForFunction(() => document.getElementById('who') && document.getElementById('who').textContent !== 'Your stars', { timeout: 15000 });
  const uid = await page.evaluate(() => JSON.parse(localStorage.getItem('lga-player')).uid);
  const score = await fetch(`http://127.0.0.1:8080/v1/projects/little-guy-arcade/databases/(default)/documents/players/${uid}/scores/hotel`);
  if (!score.ok) {
    // Old rules fallback still posts the player map.
    const player = await fetch(`http://127.0.0.1:8080/v1/projects/little-guy-arcade/databases/(default)/documents/players/${uid}`);
    if (!player.ok) throw new Error('star save did not reach the emulator');
  }
  await page.close();

  const serious = errors.filter(e => !/googletagmanager|google-analytics|recaptcha|favicon|net::ERR|Failed to load resource/.test(e));
  if (serious.length) throw new Error('console errors:\n' + serious.join('\n'));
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
