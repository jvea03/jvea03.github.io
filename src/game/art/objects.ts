import { Pix, hash, type Ramp } from './pix';

const OUT = '#1c1424';
const BARK: Ramp = ['#3a2428', '#5a3830', '#7d5038', '#a27048'];
const STONE: Ramp = ['#3a3e52', '#565c74', '#7b8399', '#a9b2c0', '#d2d9de'];
const GOLD: Ramp = ['#7a5320', '#b98a30', '#e6c052', '#fbeb9c'];

/** Leafy crown: clusters of small balls so the silhouette is lumpy rather than round. */
function crown(p: Pix, cx: number, cy: number, rx: number, ry: number, r: Ramp, seed: number) {
  p.ball(cx, cy, rx * 0.86, ry * 0.86, r, { bias: -1 });
  for (let i = 0; i < 46; i++) {
    const a = hash(i, seed, 1) * 6.283, d = Math.sqrt(hash(i, seed, 2)), x = cx + Math.cos(a) * d * rx * 0.82, y = cy + Math.sin(a) * d * ry * 0.82;
    const lit = -((x - cx) / rx) * 0.9 - ((y - cy) / ry) * 1.7;
    p.ball(x, y, 3.6, 2.9, r, { bias: lit - 0.4, dither: 0.3 });
  }
}
function tree(r: Ramp, seed: number, w = 40, h = 52, glow?: string) {
  const p = new Pix(w, h), c = w / 2;
  p.limb(c, h - 18, 3, c, h - 5, 3.4, BARK); p.limb(c, h - 5, 2.6, c - 6, h - 3, 1.3, BARK); p.limb(c, h - 5, 2.6, c + 6, h - 3, 1.3, BARK); p.limb(c, h - 17, 2, c + 7, h - 23, 1.4, BARK);
  crown(p, c, h * 0.38, w * 0.46, h * 0.35, r, seed);
  p.outline(OUT);
  if (glow) for (let i = 0; i < 7; i++) { const x = c + (hash(i, seed, 5) - 0.5) * w * 0.7, y = h * 0.38 + (hash(i, seed, 6) - 0.5) * h * 0.5; p.rect(x, y, 2, 2, glow); p.set(x, y, '#ffffff'); }
  return p;
}
function pine(r: Ramp) {
  const p = new Pix(34, 56);
  p.limb(17, 42, 2.6, 17, 52, 3, BARK);
  for (let k = 3; k >= 0; k--) { const y0 = 3 + k * 10, w = 7 + k * 3; p.poly([[17, y0 - 2], [17 + w, y0 + 15], [17 - w, y0 + 15]], (x, y) => { const v = (17 - x) / w * 1.4 + 1.6 - ((y - y0) % 5) * 0.28 + (hash(x, y, k) - 0.5) * 0.9; return r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]; }); for (let x = 17 - w; x < 17 + w; x += 3) p.rect(x, y0 + 15, 2, 1 + (x % 2), r[0]); }
  return p.outline(OUT);
}

function house(roof: Ramp, seed: number, sign?: 'sword' | 'bed' | 'star') {
  const W = 84, H = 92, p = new Pix(W, H), wall = ['#a88860', '#cdb082', '#e8d2a4'], beam = ['#4a2c22', '#6b4530', '#8c6040'];
  // walls
  p.rect(6, 56, 72, 34, wall[1]);
  for (let i = 0; i < 60; i++) p.rect(8 + hash(i, seed, 1) * 66, 58 + hash(i, seed, 2) * 28, 3, 1, wall[i % 3 === 0 ? 2 : 0]);
  p.rect(6, 84, 72, 6, '#6c7086'); for (let i = 0; i < 12; i++) { p.rect(6 + i * 6, 84, 5, 5, i % 2 ? '#8d92a6' : '#7b8096'); p.rect(6 + i * 6, 84, 5, 1, '#b2b8c6'); }
  for (const x of [6, 28, 53, 75]) { p.rect(x, 56, 3, 30, beam[1]); p.rect(x, 56, 1, 30, beam[2]); }
  p.rect(6, 56, 72, 4, beam[0]); p.line(9, 60, 27, 72, beam[1], 2); p.line(74, 60, 56, 72, beam[1], 2); p.rect(9, 72, 19, 2, beam[1]); p.rect(56, 72, 19, 2, beam[1]);
  // windows with warm light
  for (const x of [12, 61]) { p.rect(x - 1, 63, 12, 13, beam[0]); p.rect(x, 64, 10, 11, '#f6c860'); p.rect(x, 64, 10, 4, '#fff0b0'); p.rect(x + 4, 64, 2, 11, beam[1]); p.rect(x, 69, 10, 1, beam[1]); p.rect(x - 2, 76, 14, 3, '#7a4a30'); for (let i = 0; i < 6; i++) p.rect(x - 2 + i * 2.3, 74 + (i % 2), 2, 2, ['#e86a6a', '#5aa85a', '#f2c94c'][i % 3]); }
  // door
  p.rect(33, 62, 18, 28, beam[0]); p.rect(35, 64, 14, 26, '#7a4a2c'); for (const x of [35, 40, 45]) { p.rect(x, 64, 1, 26, '#a06a40'); p.rect(x + 4, 64, 1, 26, '#54301f'); } p.rect(35, 69, 14, 1, '#40454f'); p.rect(35, 82, 14, 1, '#40454f'); p.rect(46, 76, 2, 2, GOLD[2]); p.rect(32, 89, 20, 3, '#9a9eb0');
  // roof
  const top = 8, bot = 58;
  p.poly([[14, top], [70, top], [83, bot], [1, bot]], (x, y) => {
    const row = Math.floor((y - top) / 5), sh = (x + (row % 2) * 4) % 8, ry = (y - top) % 5;
    if (ry === 4) return roof[0]; if (sh < 1) return roof[1]; const v = hash(Math.floor((x + (row % 2) * 4) / 8), row, seed);
    return ry === 0 ? roof[3] : v > 0.75 ? roof[3] : v < 0.2 ? roof[1] : roof[2];
  });
  p.rect(13, top - 2, 58, 4, roof[1]); p.rect(13, top - 2, 58, 1, roof[3]); p.rect(1, bot, 83, 2, beam[0]); p.line(14, top, 1, bot, roof[3]); p.line(70, top, 83, bot, roof[0]);
  // dormer and chimney
  p.rect(35, 30, 14, 14, wall[1]); p.poly([[42, 20], [53, 32], [31, 32]], roof[1]); p.line(42, 20, 31, 32, roof[3]); p.rect(38, 34, 8, 8, beam[0]); p.rect(39, 35, 6, 6, '#f6c860'); p.rect(42, 35, 1, 6, beam[0]);
  p.rect(58, 2, 9, 18, '#7b8096'); p.rect(57, 0, 11, 3, '#b2b8c6'); p.rect(58, 6, 4, 2, '#565c74'); p.rect(62, 11, 5, 2, '#565c74');
  p.outline(OUT);
  if (sign) {
    p.rect(52, 58, 2, 3, beam[0]); p.rect(51, 60, 13, 12, beam[0]); p.rect(52, 61, 11, 10, '#e2c890');
    if (sign === 'sword') { p.line(54, 69, 60, 63, '#596078', 2); p.line(54, 66, 57, 69, '#8a4a2c'); }
    if (sign === 'bed') { p.rect(54, 66, 8, 3, '#8c2f39'); p.rect(54, 64, 3, 2, '#ffffff'); p.rect(53, 69, 1, 1, OUT); p.rect(61, 69, 1, 1, OUT); }
    if (sign === 'star') { p.rect(57, 62, 1, 8, '#a8742c'); p.rect(54, 65, 7, 1, '#a8742c'); p.rect(56, 64, 3, 3, '#e0b152'); }
  }
  return p;
}

function chest(open: boolean, r: Ramp = BARK, g: Ramp = GOLD) {
  const p = new Pix(18, 18);
  p.rect(2, 8, 14, 9, r[2]); p.rect(2, 8, 14, 1, r[3]); p.rect(2, 15, 14, 2, r[1]);
  if (open) { p.rect(2, 2, 14, 5, r[1]); p.rect(2, 2, 14, 1, r[3]); p.rect(2, 7, 14, 3, '#120c18'); p.rect(4, 9, 10, 1, g[1]); } else { p.rect(2, 3, 14, 5, r[2]); p.rect(3, 2, 12, 1, r[3]); p.rect(2, 7, 14, 1, r[0]); }
  for (const x of [2, 14]) p.rect(x, open ? 2 : 3, 2, open ? 15 : 14, g[1]); p.rect(2, open ? 2 : 3, 1, 14, g[2]);
  p.rect(7, open ? 10 : 6, 4, 4, g[2]); p.rect(8, open ? 11 : 7, 2, 2, OUT);
  return p.outline(OUT);
}
function brazier(lit: number) {
  const p = new Pix(18, 30);
  p.limb(9, 20, 1.6, 9, 26, 1.8, STONE); p.rect(5, 26, 9, 3, STONE[1]); p.rect(5, 26, 9, 1, STONE[3]); p.poly([[2, 15], [16, 15], [13, 21], [5, 21]], (x) => (x < 7 ? STONE[2] : STONE[1])); p.rect(2, 14, 15, 2, STONE[3]);
  p.outline(OUT);
  if (lit) for (let y = 1; y < 15; y++) for (let x = 2; x < 16; x++) { const t = (15 - y) / 14, w = 5.5 * Math.sin(Math.min(1, (1 - t) * 1.5 + 0.12) * 1.57) * (1 - t * 0.35), c = 9 + Math.sin(y * 0.8 + lit * 2.1) * 1.7 * t, d = Math.abs(x - c) / Math.max(0.5, w); if (d < 1) p.set(x, y, d < 0.35 && t < 0.6 ? '#fff6c0' : d < 0.65 && t < 0.8 ? '#ffc648' : '#f0742c'); }
  else p.rect(5, 13, 8, 1, '#241a24');
  return p;
}
const box = (w: number, h: number, f: (p: Pix) => void, outline = true) => { const p = new Pix(w, h); f(p); return outline ? p.outline(OUT) : p; };

export const objects = (): Record<string, Pix> => {
  const leaf: Ramp = ['#1f4a34', '#2f6a3c', '#469048', '#70b452', '#a8d468'], leaf2: Ramp = ['#5a3420', '#94502a', '#cc7a34', '#eca848', '#fbd878'];
  const ench: Ramp = ['#152f46', '#1f4d5c', '#2c7270', '#4fa088', '#92d6a8'], ench2: Ramp = ['#2a2150', '#443472', '#64509a', '#9076c4', '#c4aae6'];
  const o: Record<string, Pix> = {
    tree0: tree(leaf, 1), tree1: tree(leaf, 2, 44, 56), tree2: tree(leaf2, 3), pine: pine(leaf.slice(0, 4)),
    etree0: tree(ench, 4, 44, 58), etree1: tree(ench, 5, 40, 54), etree2: tree(ench2, 6, 44, 58, '#ffd2f4'), epine: pine(ench.slice(0, 4)),
    house0: house(['#54242c', '#84343a', '#b04c44', '#d47858'], 1), house1: house(['#22385a', '#325680', '#4a7aa4', '#7ca8c4'], 2, 'sword'), house2: house(['#5c4420', '#8a6a2c', '#b8943c', '#dcc06a'], 3, 'bed'), house3: house(['#3a2c54', '#56427a', '#7660a0', '#a48cc8'], 4, 'star'),
    chest0: chest(false), chest1: chest(true), rchest0: chest(false, ['#2a2150', '#443472', '#64509a', '#9076c4']), rchest1: chest(true, ['#2a2150', '#443472', '#64509a', '#9076c4']),
    brazier0: brazier(0), brazier1: brazier(1), brazier2: brazier(2), brazier3: brazier(3),
  };
  o.bush = box(22, 18, (p) => crown(p, 11, 10, 10, 8, leaf, 7)); o.ebush = box(22, 18, (p) => crown(p, 11, 10, 10, 8, ench, 8));
  o.rock = box(20, 16, (p) => { p.ball(9, 9, 8, 6, STONE); p.ball(14, 11, 5, 4, STONE, { bias: -0.6 }); p.line(8, 6, 10, 10, STONE[1]); });
  o.fence = box(18, 16, (p) => { p.rect(1, 5, 16, 2, BARK[3]); p.rect(1, 7, 16, 1, BARK[1]); p.rect(1, 10, 16, 2, BARK[2]); p.rect(1, 12, 16, 1, BARK[1]); for (const x of [3, 12]) { p.rect(x, 2, 3, 13, BARK[2]); p.rect(x, 2, 1, 13, BARK[3]); } });
  o.sign = box(18, 20, (p) => { p.rect(8, 10, 2, 9, BARK[1]); p.rect(2, 3, 14, 8, BARK[2]); p.rect(2, 3, 14, 1, BARK[3]); p.rect(4, 5, 9, 1, BARK[0]); p.rect(4, 7, 7, 1, BARK[0]); });
  o.lamp = box(14, 36, (p) => { p.rect(6, 12, 2, 22, '#40404e'); p.rect(6, 12, 1, 22, '#6a6a7c'); p.rect(4, 33, 6, 2, '#40404e'); p.rect(3, 4, 8, 9, '#40404e'); p.rect(4, 5, 6, 7, '#ffd870'); p.rect(5, 6, 3, 4, '#fff6cc'); p.poly([[7, 0], [12, 4], [2, 4]], '#54546a'); });
  o.well = box(34, 38, (p) => { p.ball(17, 28, 15, 8, STONE); p.rect(3, 24, 28, 7, STONE[2]); for (let i = 0; i < 7; i++) { p.rect(3 + i * 4, 24 + (i % 2) * 3, 3, 3, STONE[i % 2 ? 1 : 3]); } p.ball(17, 23, 13, 5, ['#1b3f66', '#2f6f9f']); p.rect(5, 6, 2, 18, BARK[2]); p.rect(27, 6, 2, 18, BARK[1]); p.poly([[17, 0], [33, 9], [1, 9]], (x, y) => ((x + y) % 5 ? '#b04c44' : '#84343a')); p.rect(7, 12, 20, 2, BARK[3]); p.rect(16, 13, 1, 8, '#e2c890'); });
  o.barrel = box(16, 20, (p) => { p.ball(8, 10, 7, 9, BARK); p.rect(1, 5, 14, 2, '#7b8399'); p.rect(1, 14, 14, 2, '#565c74'); p.ball(8, 3, 5.4, 2, ['#5a3830', '#7d5038']); });
  o.crate = box(18, 18, (p) => { p.rect(1, 2, 16, 15, BARK[2]); p.rect(1, 2, 16, 2, BARK[3]); p.rect(1, 15, 16, 2, BARK[1]); p.rect(1, 2, 2, 15, BARK[3]); p.rect(15, 2, 2, 15, BARK[1]); p.line(3, 4, 14, 14, BARK[1], 2); });
  o.waystone = box(24, 38, (p) => { p.poly([[12, 1], [19, 8], [18, 32], [6, 32], [5, 8]], (x, y) => STONE[Math.max(0, Math.min(4, Math.round(3 - (x - 5) / 5 + (hash(x, y) - 0.5) * 0.8)))]); p.rect(2, 32, 20, 5, STONE[1]); p.rect(2, 32, 20, 1, STONE[4]); for (const [a, b, c, d] of [[12, 7, 15, 11], [15, 11, 12, 15], [12, 15, 9, 11], [9, 11, 12, 7], [12, 17, 12, 27], [9, 21, 15, 21], [10, 25, 14, 25]]) p.line(a, b, c, d, '#74f0e0'); p.rect(11, 10, 2, 2, '#ffffff'); });
  o.moonpetal = box(18, 18, (p) => { p.line(9, 9, 9, 16, '#3a7a5a', 2); p.ball(5, 14, 3, 1.6, ['#2c5a44', '#4fa088']); for (const [x, y] of [[9, 3], [4, 7], [14, 7], [6, 11], [12, 11]]) p.ball(x, y, 2.8, 2.6, ['#7c9ce8', '#b8d4ff', '#ffffff']); p.ball(9, 7.5, 2, 2, ['#ffd870', '#fff6cc']); });
  o.cocoon = box(26, 36, (p) => { p.ball(13, 19, 10, 15, ['#7c7890', '#aca8bc', '#d6d4de', '#f6f4f8']); for (let i = 0; i < 9; i++) p.line(4, 6 + i * 3.4, 22, 9 + i * 3, i % 2 ? '#8c88a0' : '#ffffff'); p.ball(12, 12, 4, 4.4, ['#bd7a52', '#f6c79a']); p.rect(8, 7, 8, 3, '#a83427'); p.rect(10, 12, 1, 2, OUT); p.rect(13, 12, 1, 2, OUT); p.line(13, 0, 13, 5, '#ffffff', 2); });
  o.crypt = box(68, 66, (p) => { p.ball(34, 44, 33, 30, ['#1f3a3c', '#2c5a4c', '#3f7a58', '#64a068']); p.rect(14, 20, 40, 44, STONE[1]); for (let y = 20; y < 64; y += 5) for (let x = 14; x < 54; x += 8) { p.rect(x + ((y / 5) % 2) * 4, y, 7, 4, STONE[hash(x, y) > 0.5 ? 2 : 1]); p.rect(x + ((y / 5) % 2) * 4, y, 7, 1, STONE[3]); } p.poly([[34, 6], [58, 21], [10, 21]], (x, y) => (y < 9 || y > 18 ? STONE[4] : STONE[(x + y) % 9 < 7 ? 2 : 3])); p.ball(34, 15, 3, 3, ['#c83c86', '#ff86b0', '#ffe6e0']); p.ball(34, 40, 11, 11, ['#0d0b16']); p.rect(23, 40, 23, 25, '#0d0b16'); for (let i = 0; i < 4; i++) p.rect(25 + i * 2, 50 + i * 4, 19 - i * 4, 2, ['#2c3048', '#3d4460', '#566080', '#7b8399'][3 - i]); for (const x of [16, 47]) { p.rect(x, 22, 5, 42, STONE[3]); p.rect(x + 3, 22, 2, 42, STONE[1]); } p.limb(12, 64, 3, 20, 30, 2, BARK); p.limb(20, 30, 2, 30, 23, 1.2, BARK); p.limb(58, 64, 3.4, 50, 34, 2, BARK); p.limb(50, 34, 2, 44, 26, 1, BARK); });
  o.door = box(18, 30, (p) => { p.rect(1, 1, 16, 28, '#40454f'); p.rect(3, 3, 12, 26, '#6b4530'); for (const x of [3, 7, 11]) p.rect(x, 3, 1, 26, '#a06a40'); for (const y of [7, 21]) { p.rect(1, y, 16, 3, STONE[1]); p.rect(1, y, 16, 1, STONE[3]); } p.rect(6, 13, 6, 6, GOLD[1]); p.rect(6, 13, 6, 1, GOLD[3]); p.rect(8, 15, 2, 3, OUT); });
  o.gate = box(18, 30, (p) => { p.rect(1, 1, 16, 2, STONE[3]); for (const x of [2, 6, 10, 14]) { p.rect(x, 3, 2, 25, STONE[1]); p.rect(x, 3, 1, 25, STONE[3]); p.set(x, 28, STONE[3]); } for (const y of [9, 19]) p.rect(1, y, 16, 2, STONE[2]); });
  o.stairs = box(18, 18, (p) => { for (let i = 0; i < 5; i++) p.rect(1, 1 + i * 3.2, 16, 3, ['#7a86a0', '#566080', '#3d4460', '#2c3048', '#191a2c'][i]); });
  o.pillar = box(20, 42, (p) => { p.limb(10, 8, 6, 10, 34, 6, ['#2c3048', '#3d4460', '#566080', '#7a86a0']); p.rect(2, 2, 16, 5, '#7a86a0'); p.rect(2, 6, 16, 2, '#3d4460'); p.rect(1, 35, 18, 6, '#566080'); p.rect(1, 35, 18, 1, '#a0aac0'); p.line(13, 12, 11, 24, '#2c3048'); });
  o.grave = box(18, 22, (p) => { p.ball(9, 8, 7, 7, STONE.slice(0, 4)); p.rect(2, 8, 14, 12, STONE[2]); p.rect(12, 8, 4, 12, STONE[1]); p.rect(5, 7, 8, 1, STONE[0]); p.rect(6, 10, 6, 1, STONE[0]); p.rect(5, 13, 7, 1, STONE[0]); p.rect(1, 19, 16, 2, '#336756'); });
  o.roots = box(26, 20, (p) => { p.limb(2, 18, 2, 12, 6, 3, BARK); p.limb(12, 6, 3, 23, 17, 2, BARK); p.limb(8, 18, 1.6, 17, 11, 2.4, BARK); p.ball(12, 7, 2.4, 2.4, ['#c83c86', '#ff86b0', '#ffe6e0']); });
  o.counter = box(18, 22, (p) => { p.rect(1, 3, 16, 18, '#7c4d32'); p.rect(0, 2, 18, 5, '#b07c50'); p.rect(0, 2, 18, 1, '#d8a878'); p.rect(3, 9, 5, 10, '#633c28'); p.rect(10, 9, 5, 10, '#633c28'); }, false);
  o.table = box(34, 24, (p) => { p.rect(4, 12, 3, 10, BARK[1]); p.rect(27, 12, 3, 10, BARK[1]); p.rect(1, 5, 32, 9, BARK[3]); p.rect(1, 13, 32, 2, BARK[1]); p.rect(6, 6, 6, 4, '#e8e0d0'); p.rect(19, 3, 4, 6, '#c9a04c'); p.rect(24, 7, 5, 3, '#a83427'); });
  o.bed = box(20, 32, (p) => { p.rect(1, 1, 18, 5, BARK[2]); p.rect(1, 1, 18, 1, BARK[3]); p.rect(2, 6, 16, 24, '#e8e0d0'); p.rect(4, 7, 12, 5, '#ffffff'); p.rect(2, 14, 16, 16, '#8c2f39'); p.rect(2, 14, 16, 2, '#d8a850'); p.rect(14, 16, 4, 14, '#6a2230'); });
  o.shelf = box(34, 34, (p) => { p.rect(1, 1, 32, 32, BARK[1]); for (const y of [4, 14, 24]) { p.rect(3, y, 28, 7, '#2a1c24'); for (let i = 0; i < 9; i++) if (hash(i, y) > 0.15) { const h = 4 + Math.floor(hash(i, y, 1) * 3); p.rect(3 + i * 3, y + 7 - h, 2, h, ['#a83427', '#2f5688', '#d19a35', '#33714b', '#744089'][Math.floor(hash(i, y, 2) * 5)]); } p.rect(1, y + 7, 32, 2, BARK[3]); } });
  o.hearth = box(36, 36, (p) => { p.rect(1, 1, 34, 34, STONE[1]); for (let y = 1; y < 34; y += 5) for (let x = 1; x < 34; x += 8) p.rect(x, y, 7, 4, STONE[hash(x, y) > 0.5 ? 2 : 1]); p.rect(0, 8, 36, 3, BARK[3]); p.rect(8, 15, 20, 20, '#120c18'); for (let i = 0; i < 5; i++) p.poly([[10 + i * 4, 33], [12 + i * 4, 20 + (i % 2) * 4], [15 + i * 4, 33]], i % 2 ? '#ffc648' : '#f0742c'); p.rect(14, 28, 8, 5, '#fff0a0'); p.rect(9, 32, 18, 2, BARK[0]); });
  o.rack = box(34, 30, (p) => { p.rect(1, 4, 32, 3, BARK[2]); p.rect(1, 24, 32, 4, BARK[1]); for (let i = 0; i < 4; i++) { const x = 5 + i * 7; p.rect(x, 3, 2, 18, i % 2 ? '#9fb0c0' : '#d2dce4'); p.rect(x - 2, 20, 6, 1, GOLD[2]); p.rect(x, 21, 2, 4, '#4a2c22'); } });
  o.anvil = box(24, 18, (p) => { p.rect(8, 9, 8, 5, '#40454f'); p.rect(5, 14, 14, 3, '#565c74'); p.poly([[1, 4], [20, 3], [20, 9], [7, 9]], '#565c74'); p.rect(4, 3, 17, 2, '#a9b2c0'); });
  o.altar = box(34, 34, (p) => { p.rect(2, 16, 30, 17, STONE[2]); p.rect(0, 14, 34, 4, STONE[4]); p.rect(2, 22, 30, 8, '#744089'); p.rect(2, 22, 30, 1, GOLD[2]); for (let a = 0; a < 8; a++) p.line(17, 7, 17 + Math.cos(a * 0.785) * 6.5, 7 + Math.sin(a * 0.785) * 6.5, GOLD[1]); p.ball(17, 7, 4, 4, GOLD); p.rect(16, 11, 2, 3, GOLD[1]); for (const x of [5, 27]) { p.rect(x, 8, 2, 6, '#f0e8d8'); p.rect(x, 5, 2, 3, '#ffc648'); } });
  o.mush = box(16, 16, (p) => { p.rect(6, 8, 3, 7, '#d8d0c0'); p.ball(7.5, 6, 6, 4.4, ['#1f6a78', '#2ea8a0', '#7cf0dc']); p.rect(4, 5, 2, 1, '#fff'.padEnd(7, 'f')); p.rect(9, 4, 2, 2, '#e8fff8'); p.rect(12, 11, 1, 4, '#d8d0c0'); p.ball(12.5, 10, 2.4, 1.8, ['#2ea8a0', '#7cf0dc']); });
  o.plate = box(16, 16, (p) => { p.rect(2, 3, 12, 11, '#59637f'); p.rect(2, 3, 12, 1, '#a0aac0'); p.rect(4, 6, 8, 6, '#404864'); p.rect(7, 7, 2, 4, '#74f0e0'); });
  o.stump = box(20, 16, (p) => { p.ball(10, 9, 8, 6, BARK); p.ball(10, 6, 7, 3.4, ['#c49668', '#e2bc8a']); p.ball(10, 6, 3, 1.4, ['#a27048']); });
  o.shadow = new Pix(18, 8); o.shadow.ball(8.5, 3.5, 8, 3.4, ['#0a081470']);
  o.glow = new Pix(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 32, a = Math.max(0, 1 - d); if (a > 0) o.glow.set(x, y, '#ffffff' + Math.round((Math.floor(a * a * 8) / 8) * 200).toString(16).padStart(2, '0')); }
  o.spark = new Pix(7, 7); o.spark.rect(3, 0, 1, 7, '#ffffff'); o.spark.rect(0, 3, 7, 1, '#ffffff'); o.spark.rect(2, 2, 3, 3, '#ffffff');
  o.dot = new Pix(3, 3); o.dot.rect(0, 0, 3, 3, '#ffffff'); o.pixel = new Pix(1, 1); o.pixel.set(0, 0, '#ffffff');
  o.leaf = new Pix(5, 4); o.leaf.rect(1, 0, 3, 1, '#ffffff'); o.leaf.rect(0, 1, 4, 2, '#ffffff'); o.leaf.rect(1, 3, 2, 1, '#ffffff');
  o.slash = new Pix(48, 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 6, y - 42), a = Math.atan2(42 - y, x - 6), t = a / 1.57; if (t > 0 && t < 1 && d < 40 && d > 40 - 11 * Math.sin(t * 3.14)) o.slash.set(x, y, d > 36 ? '#ffffff' : '#ffffff99'); }
  o.flame = new Pix(12, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) { const t = 1 - y / 15, w = 5.6 * Math.sin(Math.min(1.57, (1 - t) * 1.9 + 0.15)), d = Math.abs(x - 5.5) / Math.max(0.5, w); if (d < 1) o.flame.set(x, y, d < 0.4 && t < 0.6 ? '#fff6c0' : d < 0.75 ? '#ffb03c' : '#ee5a28'); }
  o.shard = new Pix(10, 22); o.shard.poly([[5, 0], [9, 9], [5, 21], [1, 9]], (x) => (x < 5 ? '#e8fbff' : '#82c8f0')); o.shard.outline('#3f78b8');
  o.bolt = new Pix(20, 80); { let x = 10; for (let y = 0; y < 80; y += 8) { const nx = 4 + hash(y, 77) * 12; o.bolt.line(x, y, nx, y + 8, '#ffe870', 3); o.bolt.line(x, y, nx, y + 8, '#ffffff'); x = nx; } }
  o.meteor = box(30, 30, (p) => { p.ball(15, 15, 12, 12, ['#3a1c24', '#6b2c28', '#b04a2c', '#f0943c']); p.ball(9, 9, 3, 3, ['#ffd870']); p.ball(18, 14, 2, 2, ['#ffb03c']); });
  o.puff = new Pix(20, 20); o.puff.ball(10, 10, 9, 9, ['#6a6678', '#8f8c9e', '#bab8c6', '#e4e4ec']);
  o.ring = new Pix(48, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot((x - 23.5) / 23, (y - 11.5) / 11); if (d < 1 && d > 0.82) o.ring.set(x, y, '#ffffff'); else if (d < 0.7 && d > 0.62) o.ring.set(x, y, '#ffffff99'); }
  o.bang = box(9, 13, (p) => { p.rect(3, 1, 3, 7, '#ffd84a'); p.rect(3, 10, 3, 2, '#ffd84a'); p.rect(3, 1, 1, 7, '#fff6c0'); }); o.quest = box(11, 13, (p) => { p.rect(2, 1, 7, 2, '#ffd84a'); p.rect(7, 2, 3, 4, '#ffd84a'); p.rect(4, 5, 4, 2, '#ffd84a'); p.rect(4, 6, 3, 2, '#ffd84a'); p.rect(4, 10, 3, 2, '#ffd84a'); p.rect(1, 2, 2, 2, '#ffd84a'); });
  o.cursor = box(14, 12, (p) => { p.poly([[1, 1], [12, 6], [1, 11]], '#ffd84a'); p.line(1, 1, 11, 5, '#fff6c0'); });
  return o;
};
