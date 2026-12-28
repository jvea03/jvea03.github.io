import { Pix, hash, type Ramp } from './pix';

const OUT = '#1a1220';
const eye = (p: Pix, x: number, y: number, c = '#ffd84a') => { p.set(x, y, c); p.set(x + 1, y, c); p.set(x, y + 1, '#fff6c0'); p.set(x + 1, y + 1, c); };

function slime(r: Ramp, crown = false) {
  const p = new Pix(30, 26);
  p.ball(15, 17, 13, 8, r); p.ball(15, 13, 9, 8, r, { bias: 0.4 });
  for (let x = 3; x < 27; x++) if (p.alpha(x, 24) || p.alpha(x, 23)) p.set(x, 24, r[0]);
  p.rect(10, 7, 3, 2, '#ffffffcc'); p.set(9, 9, '#ffffff99'); p.set(14, 7, '#ffffff66');
  p.ball(19, 19, 2.4, 1.6, r, { bias: 2 }); p.ball(8, 18, 1.4, 1.2, r, { bias: 2 });
  for (const x of [13, 19]) { p.rect(x, 12, 2, 4, OUT); p.set(x, 12, '#fff'.padEnd(7, 'f')); }
  p.rect(15, 17, 4, 1, OUT); p.rect(16, 18, 2, 1, '#7a2a3a');
  if (crown) { p.rect(10, 3, 9, 3, '#e0a930'); for (const x of [10, 14, 18]) { p.rect(x, 1, 1, 2, '#ffe27a'); } p.set(14, 4, '#d23c4e'); p.rect(10, 5, 9, 1, '#9a6a1c'); }
  return p.outline(OUT);
}

function wolf() {
  const p = new Pix(44, 32), g: Ramp = ['#2b2a3a', '#45465a', '#686c80', '#979cab', '#c8ccd0'], f = g.slice(0, 3);
  p.limb(9, 15, 3.5, 2, 9, 1.4, g); p.limb(3, 9, 1.6, 1.5, 6, 0.8, g);
  p.limb(12, 20, 3, 10, 25, 1.6, f); p.limb(10, 25, 1.6, 12, 29, 1.4, f); p.limb(29, 20, 3, 31, 29, 1.4, f);
  p.ball(17, 17, 10, 6.5, g); p.ball(26, 16, 7.5, 7.5, g);
  p.limb(14, 20, 3.4, 15, 25, 1.8, g); p.limb(15, 25, 1.7, 17, 29, 1.6, g); p.limb(26, 20, 3, 26, 29, 1.6, g);
  p.rect(16, 29, 4, 2, g[2]); p.rect(26, 29, 4, 2, g[2]); p.rect(31, 29, 3, 2, g[1]); p.rect(11, 29, 3, 2, g[1]);
  for (let i = 0; i < 9; i++) p.line(19 + i, 10 + (i % 2), 17 + i, 7 + (i % 3), g[i % 2 ? 1 : 2]);
  p.poly([[29, 8], [30, 1], [34, 7]], g[2]); p.poly([[33, 7], [36, 1], [37, 8]], g[3]); p.line(31, 4, 32, 7, '#7a4a52');
  p.ball(33, 11, 5.6, 5, g); p.limb(37, 12, 2.8, 41, 13, 1.8, g);
  p.rect(41, 11, 2, 2, OUT); p.line(36, 15, 42, 15, OUT); p.poly([[35, 16], [41, 16], [37, 18]], '#8a2f3a'); p.set(39, 16, '#fff6e0'); p.set(41, 16, '#fff6e0'); p.set(41, 17, '#fff6e0'); p.set(37, 16, '#fff6e0');
  p.rect(34, 9, 3, 1, OUT); eye(p, 35, 10, '#ff5a3c');
  return p.outline(OUT);
}

function spider() {
  const p = new Pix(42, 30), b: Ramp = ['#241633', '#3f2453', '#63397a', '#9058a0'], l = '#38224a', lh = '#7a4c90';
  for (const [x, k, e] of [[14, 4, 1], [18, 8, 7], [23, 33, 36], [27, 37, 41]] as const) { p.line(x, 17, k, 5 + Math.abs(x - 20) / 2, l, 2); p.line(k, 5 + Math.abs(x - 20) / 2, e, 27, l, 2); p.line(x, 16, k, 4 + Math.abs(x - 20) / 2, lh); }
  p.ball(13, 14, 10, 9, b); p.ball(25, 18, 6.5, 5.5, b, { bias: 0.4 });
  p.poly([[11, 9], [15, 9], [13, 13]], '#d8463e'); p.poly([[13, 12], [16, 17], [10, 17]], '#d8463e'); p.set(12, 10, '#ff9a70');
  for (let i = 0; i < 26; i++) { const x = 4 + Math.floor(hash(i, 1) * 18), y = 6 + Math.floor(hash(i, 2) * 16); if (p.alpha(x, y)) p.set(x, y, b[Math.floor(hash(i, 3) * 2) + 1]); }
  for (const [x, y] of [[26, 15], [29, 15], [27, 18], [30, 18]]) { p.rect(x, y, 2, 2, '#ff4a4a'); p.set(x, y, '#ffd0b0'); }
  p.line(28, 22, 28, 26, '#e8dcc0'); p.line(31, 21, 32, 25, '#e8dcc0');
  return p.outline(OUT);
}

function goblin() {
  const p = new Pix(34, 34), s: Ramp = ['#264a2c', '#3d7038', '#649a42', '#9cc65a'], c: Ramp = ['#3a2422', '#633c2c', '#8f5e3a'];
  p.limb(13, 24, 2.4, 12, 30, 1.6, s); p.limb(19, 24, 2.4, 21, 30, 1.8, s); p.rect(10, 30, 5, 2, c[1]); p.rect(20, 30, 5, 2, c[2]);
  p.limb(10, 18, 2, 6, 24, 1.8, s.slice(0, 3));
  p.ball(16, 20, 6, 6.5, c); p.rect(11, 23, 11, 2, '#c49a48'); p.rect(15, 23, 3, 2, '#f2d47c');
  p.poly([[10, 11], [0, 6], [8, 15]], s[1]); p.poly([[23, 11], [33, 5], [24, 15]], s[2]); p.line(3, 8, 9, 12, '#b8705a'); p.line(24, 12, 30, 7, '#b8705a');
  p.ball(17, 11, 8, 7, s); p.limb(22, 13, 1.8, 26, 15, 1, s);
  p.rect(10, 4, 14, 3, '#7a2f34'); p.rect(12, 3, 10, 1, '#b04a42'); p.poly([[10, 5], [5, 8], [10, 8]], '#7a2f34');
  p.rect(14, 8, 4, 1, OUT); p.rect(20, 8, 3, 1, OUT); eye(p, 15, 9, '#ffe04a'); eye(p, 21, 9, '#ffe04a'); p.set(16, 10, OUT); p.set(22, 10, OUT);
  p.rect(15, 16, 7, 1, OUT); p.set(16, 15, '#fff6e0'); p.set(20, 15, '#fff6e0');
  p.limb(21, 18, 2, 26, 21, 1.8, s); p.line(26, 21, 31, 13, '#c6ced6', 2); p.line(27, 20, 32, 12, '#f4f8fa'); p.line(24, 20, 28, 23, '#6b4524', 2);
  return p.outline(OUT);
}

function skeleton() {
  const p = new Pix(36, 38), b: Ramp = ['#6c6070', '#a89c98', '#d8cdb6', '#f8f0da'], d = '#2a2030';
  p.line(14, 24, 13, 34, b[1], 2); p.line(19, 24, 21, 34, b[2], 2); p.set(13, 29, b[3]); p.set(20, 29, b[3]); p.rect(11, 34, 5, 2, b[1]); p.rect(20, 34, 5, 2, b[2]);
  p.line(11, 16, 7, 21, b[1], 2); p.line(7, 21, 9, 26, b[1], 2);
  p.poly([[5, 17], [12, 18], [12, 26], [8, 29], [4, 25]], (x, y) => ((x - 8) ** 2 + (y - 22) ** 2 < 4 ? '#c9a04c' : x < 7 ? '#7f5a34' : '#5c3c26'));
  p.rect(16, 14, 2, 10, b[1]); for (const y of [15, 17, 19]) { p.rect(12, y, 10, 1, b[2]); p.set(12, y + 1, b[1]); p.set(21, y + 1, b[1]); p.rect(13, y, 3, 1, b[3]); }
  p.rect(13, 22, 8, 3, b[1]); p.rect(14, 22, 3, 1, b[3]); p.rect(12, 23, 10, 3, '#4b3550'); p.poly([[13, 26], [21, 26], [18, 31], [14, 30]], '#4b3550');
  p.ball(17, 7, 7, 6.5, b); p.rect(14, 11, 7, 3, b[2]); for (const x of [15, 17, 19]) p.rect(x, 12, 1, 2, d);
  p.rect(14, 6, 3, 4, d); p.rect(19, 6, 3, 4, d); p.set(15, 8, '#6ff0d0'); p.set(20, 8, '#6ff0d0'); p.set(18, 10, d); p.line(11, 3, 13, 6, b[0]);
  p.line(22, 15, 26, 20, b[2], 2); p.line(26, 21, 32, 5, '#8c96a4', 2); p.line(27, 20, 33, 4, '#dce6ea'); p.line(23, 19, 29, 22, '#b08a3e', 2); p.set(30, 11, '#7a4a34'); p.set(29, 13, '#7a4a34');
  return p.outline(OUT);
}

function wisp() {
  const p = new Pix(32, 36), g: Ramp = ['#24506a', '#3f8a9a', '#7fd0c4', '#d4fbe4'];
  p.ball(16, 13, 10, 10.5, g);
  for (let y = 14; y < 33; y++) { const t = (y - 14) / 19; for (let x = 0; x < 32; x++) { const c = 16 + Math.sin(y * 0.55) * 2.2 * t, w = 10 * (1 - t * 0.75) + Math.sin(x * 1.5 + y * 0.3) * 1.2; if (Math.abs(x - c) < w) p.set(x, y, g[Math.max(0, Math.min(3, Math.floor(2.6 - t * 2.4 - (x - c) / w * 0.9 + (hash(x >> 1, y >> 1) - 0.5) * 0.7)))]); } }
  p.limb(7, 17, 2.4, 2, 22, 1.4, g); p.limb(25, 17, 2.4, 29, 21, 1.4, g);
  p.rect(12, 10, 4, 5, '#0f2436'); p.rect(20, 10, 4, 5, '#0f2436'); p.rect(13, 12, 2, 2, '#fff2a0'); p.rect(21, 12, 2, 2, '#fff2a0'); p.ball(18, 19, 2.4, 3, ['#0f2436']);
  return p.outline('#17324a');
}

function guard() {
  const p = new Pix(46, 46), a: Ramp = ['#1e1c2e', '#37364e', '#5a5b78', '#9296b0'], g = '#9a7a3a', gh = '#dcb95c';
  p.poly([[13, 14], [7, 40], [14, 43], [26, 41], [24, 14]], (x, y) => ((x + y) % 7 < 3 ? '#5c1f34' : '#451629'));
  p.limb(18, 30, 3.8, 17, 40, 3, a); p.limb(26, 30, 3.8, 28, 40, 3, a); p.rect(14, 41, 7, 3, a[1]); p.rect(26, 41, 7, 3, a[2]);
  p.ball(22, 22, 9, 10, a); p.rect(14, 28, 17, 2, g); p.rect(21, 27, 4, 4, gh); p.line(22, 14, 22, 27, a[0]); p.poly([[17, 30], [29, 30], [27, 36], [19, 36]], a[1]);
  p.ball(12, 16, 5, 4.4, a); p.limb(11, 20, 2.8, 9, 28, 2.6, a); p.ball(32, 16, 5.4, 4.6, a); p.line(28, 18, 36, 18, gh); p.line(8, 18, 16, 18, g);
  p.ball(23, 8, 6.5, 7, a); p.rect(19, 8, 10, 3, '#100c18'); p.rect(22, 9, 2, 1, '#8af0ff'); p.rect(26, 9, 2, 1, '#8af0ff'); p.line(24, 1, 24, 7, gh); p.poly([[18, 5], [12, 0], [19, 2]], a[2]); p.poly([[28, 4], [34, 0], [29, 7]], a[3]);
  p.limb(33, 20, 2.8, 36, 27, 2.6, a); p.line(36, 44, 40, 4, '#4f586c', 3); p.line(38, 40, 42, 4, '#c2cede'); p.line(39, 28, 41, 10, '#7fe4ee'); p.line(32, 29, 42, 31, g, 2); p.rect(35, 30, 3, 8, '#4a2c22');
  return p.outline(OUT);
}

/** Boss: Vaelroth, the Rootbound Warden. A dead king's guardian overgrown by the thing it was guarding. */
function warden() {
  const p = new Pix(112, 100), w: Ramp = ['#241a24', '#40292c', '#664236', '#946548', '#c49668'], m: Ramp = ['#1c3830', '#2c5a40', '#4c8a4c', '#90bc58'], bone: Ramp = ['#5c5260', '#968a88', '#cfc3aa', '#f6eed2'], glow: Ramp = ['#7a1f5c', '#c83c86', '#ff86b0', '#ffe6e0'];
  // root tangle
  for (let i = 0; i < 11; i++) { const x = 14 + i * 8.5, s = hash(i, 9) * 8 - 4; p.limb(56 + (x - 56) * 0.45, 68, 5.5, x + s, 88, 3.4, w); p.limb(x + s, 88, 3.4, x + s * 2.4 + (x - 56) * 0.12, 97, 1.2, w); }
  // body
  p.ball(56, 58, 24, 24, w); p.ball(56, 50, 27, 15, w);
  for (let i = 0; i < 34; i++) { const x = 34 + hash(i, 1) * 44, y = 42 + hash(i, 2) * 34; p.line(x, y, x + (hash(i, 3) - 0.5) * 5, y + 4 + hash(i, 4) * 7, w[Math.floor(hash(i, 5) * 2)]); }
  // cracked chest core
  p.poly([[48, 48], [57, 44], [66, 50], [68, 62], [58, 74], [47, 64]], '#180c1c'); p.ball(58, 58, 8, 10, glow); p.ball(56, 55, 3, 4, ['#ffd0d8', '#ffffff']);
  for (const [a, b, c, d] of [[50, 46, 53, 72], [58, 44, 58, 74], [65, 47, 63, 70]]) p.line(a, b, c, d, w[2], 2);
  for (const [a, b, c, d] of [[47, 66, 38, 76], [68, 60, 77, 70], [66, 48, 76, 42], [48, 48, 39, 41]]) { p.line(a, b, c, d, glow[1]); p.line(a, b + 1, (a + c) / 2, (b + d) / 2 + 1, glow[2]); }
  // arms
  p.limb(34, 48, 8, 18, 58, 6, w); p.limb(18, 58, 6, 14, 76, 5, w); for (const [x, y] of [[6, 84], [12, 88], [19, 87], [23, 80]]) p.limb(14, 76, 3, x, y, 1, w);
  p.limb(78, 48, 8, 94, 54, 6.5, w); p.limb(94, 54, 6.5, 99, 70, 5.5, w); for (const [x, y] of [[92, 82], [99, 85], [106, 81], [109, 73]]) p.limb(99, 70, 3.4, x, y, 1, w);
  // antlers
  for (const s of [-1, 1]) { const X = (x: number) => 58 + s * x; p.limb(X(9), 20, 3, X(22), 10, 2.2, w); p.limb(X(22), 10, 2.2, X(30), 1, 1, w); p.limb(X(16), 14, 2, X(15), 2, 1, w); p.limb(X(22), 10, 2, X(36), 12, 1, w); p.limb(X(26), 6, 1.4, X(24), 0, 0.8, w); }
  // moss mantle
  for (let i = 0; i < 30; i++) { const x = 30 + i * 1.8, y = 38 + Math.abs(x - 57) * 0.22 + hash(i, 6) * 5; p.ball(x, y, 3 + hash(i, 7) * 2.4, 2.4 + hash(i, 8) * 2, m); if (i % 3 === 0) p.line(x, y, x + 1, y + 7 + hash(i, 4) * 8, m[1]); }
  // skull
  p.ball(58, 25, 12.5, 12, bone); p.poly([[50, 30], [68, 30], [66, 43], [60, 47], [54, 43]], (x) => (x < 56 ? bone[2] : x > 64 ? bone[0] : bone[1]));
  p.poly([[50, 22], [57, 25], [56, 31], [50, 30]], '#160c18'); p.poly([[61, 25], [69, 22], [69, 30], [62, 31]], '#160c18'); p.ball(54, 27, 1.8, 2, glow); p.ball(65, 27, 1.8, 2, glow);
  p.poly([[58, 32], [61, 32], [60, 36]], '#2a1c2c'); for (let x = 54; x < 66; x += 2) p.line(x, 38, x, 41, '#2a1c2c'); p.line(60, 14, 57, 21, bone[0]); p.line(57, 21, 60, 23, bone[0]);
  p.poly([[47, 18], [50, 9], [54, 14], [58, 7], [62, 14], [67, 9], [69, 18]], (_x, y) => (y > 16 ? '#8a6a2c' : '#c8a044')); p.rect(57, 14, 3, 3, glow[1]);
  for (let i = 0; i < 9; i++) p.ball(24 + hash(i, 12) * 66, 46 + hash(i, 13) * 42, 1.4, 1.2, glow, { bias: 1 });
  return p.outline('#150d18');
}

export const monsters = (): Record<string, Pix> => ({
  slime: slime(['#1c4a4a', '#2a7a62', '#4fae6a', '#93dc78', '#d8f8a0']),
  goldslime: slime(['#8a5418', '#c98a22', '#f0be3c', '#ffe27a', '#fffbd0'], true),
  wolf: wolf(), spider: spider(), goblin: goblin(), skeleton: skeleton(), wisp: wisp(), guard: guard(), warden: warden(),
});
