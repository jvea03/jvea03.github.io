import { Pix, hash } from './pix';
/** Nine-slice window frame (24x24, 8px corners) used by the CSS menus. */
export function frameArt(sel = false): Pix {
  const p = new Pix(24, 24), a = sel ? ['#a8642a', '#ffc95c', '#fff3b8'] : ['#5c3c2c', '#b98744', '#f0d08a'], ink = '#0e0a14';
  p.rect(1, 0, 22, 24, ink); p.rect(0, 1, 24, 22, ink); p.rect(1, 1, 22, 22, a[1]); p.rect(1, 1, 22, 1, a[2]); p.rect(1, 1, 1, 22, a[2]); p.rect(22, 2, 1, 21, a[0]); p.rect(2, 22, 21, 1, a[0]);
  p.rect(3, 3, 18, 18, ink);
  for (const [x, y] of [[1, 1], [19, 1], [1, 19], [19, 19]]) { p.rect(x - 1, y - 1, 6, 6, ink); p.rect(x, y, 4, 4, a[1]); p.rect(x, y, 3, 1, a[2]); p.rect(x, y, 1, 3, a[2]); p.rect(x + 1, y + 1, 2, 2, '#c43c4e'); p.set(x + 1, y + 1, '#ffb0a0'); }
  for (let y = 4; y < 20; y++) for (let x = 4; x < 20; x++) p.clear(x, y);
  return p;
}
export function appIcon(warden: Pix, size: number): Pix {
  const base = 64, q = new Pix(base, base);
  q.rect(0, 0, 64, 64, '#1d1430'); q.ball(32, 34, 30, 30, ['#1d1430', '#2c1f48', '#472a5e', '#7a3a6a']);
  const s = new Pix(56, 50); // half-scale portrait, cropped to the skull
  for (let y = 0; y < 50; y++) for (let x = 0; x < 56; x++) { const i = (y * warden.w + (x + 30)) * 4; if (warden.data[i + 3]) for (let k = 0; k < 4; k++) s.data[(y * 56 + x) * 4 + k] = warden.data[i + k]; }
  q.blit(s, 4, 10);
  const o = new Pix(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (Math.floor((y / size) * base) * base + Math.floor((x / size) * base)) * 4, j = (y * size + x) * 4; for (let k = 0; k < 4; k++) o.data[j + k] = q.data[i + k]; }
  return o;
}
/** Parchment map of the starting region. Place names are HTML, so they stay readable. */
export function mapArt(): Pix {
  const W = 260, H = 160, p = new Pix(W, H), ink = '#7a5534', r = ['#b89a68', '#ccb07c', '#d8c090', '#e2cda2'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - x, H - y); p.set(x, y, e < 5 + hash(x >> 2, y >> 2) * 5 ? r[0] : r[1 + Math.floor(hash(x >> 3, y >> 3, 2) * 1.6 + hash(x, y, 3) * 1.1)]); }
  const line = (pts: number[][], c: string, t: number, dash = 0) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c1, d] = pts[i + 1], n = Math.ceil(Math.hypot(c1 - a, d - b)); for (let k = 0; k <= n; k++) if (!dash || Math.floor(k / dash) % 2 === 0) p.rect(Math.round(a + ((c1 - a) * k) / n + Math.sin(k * 0.12) * 2), Math.round(b + ((d - b) * k) / n), t, t, c); } };
  line([[144, 0], [150, 50], [138, 90], [150, 160]], '#6f9aa0', 4); line([[145, 0], [151, 50], [139, 90], [151, 160]], '#9cc0c0', 2);
  for (let i = 0; i < 150; i++) { const x = 84 + hash(i, 1) * 164, y = 16 + hash(i, 2) * 128; if (Math.abs(x - 146) < 12 || (Math.abs(y - 80) < 12 && x < 150) || (Math.abs(x - 198) < 26 && Math.abs(y - 43) < 14)) continue; p.poly([[x, y - 7], [x + 4, y + 2], [x - 4, y + 2]], i % 3 ? '#8a9a5c' : '#6f8450'); p.line(x, y - 7, x + 4, y + 2, '#55663c'); p.line(x, y + 2, x, y + 4, ink); }
  line([[44, 96], [90, 90], [122, 80], [150, 84], [180, 62], [198, 48], [218, 24]], '#a8543c', 2, 4);
  for (const [x, y] of [[26, 112], [38, 116], [50, 112], [32, 122], [46, 124]]) { p.rect(x, y, 8, 6, '#e8d8b0'); p.poly([[x + 4, y - 6], [x + 10, y], [x - 2, y]], '#a8543c'); p.rect(x + 3, y + 2, 2, 4, ink); }
  p.rect(190, 52, 16, 9, '#a89a88'); p.poly([[198, 44], [209, 52], [187, 52]], '#8a7a70'); p.rect(195, 55, 6, 6, '#3a2820');
  for (let i = 0; i < 9; i++) { const x = 14 + i * 15, y = 20 + hash(i, 5) * 16; if (x > 80) break; p.poly([[x, y - 10], [x + 10, y + 6], [x - 10, y + 6]], '#b09a78'); p.line(x, y - 10, x + 10, y + 6, ink); p.line(x, y - 10, x - 10, y + 6, '#9a7c54'); }
  p.ball(238, 136, 11, 11, ['#d8c090']); for (let a = 0; a < 8; a++) p.line(238, 136, 238 + Math.cos(a * 0.785) * (a % 2 ? 7 : 12), 136 + Math.sin(a * 0.785) * (a % 2 ? 7 : 12), a % 2 ? '#9a7c54' : '#a8543c');
  return p;
}
