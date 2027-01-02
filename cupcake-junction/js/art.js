// Pixel art. Everything is drawn on small canvases, one dot at a time, and the page blows them up with hard edges.
// Small things start as the smooth drawings in shapes.js and are cut down to a few colors, shaded and outlined here.
const Art = (() => {
  const S = Shapes, { TOWN, RAIL, REC } = DATA, { FACE, TAU } = S;
  // ---------- colors and dots ----------
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), NIGHT = [44, 16, 62], SUN = [255, 244, 184];
  const dark = (c, t) => hex(mixc(rgb(c), NIGHT, t)), lite = (c, t) => hex(mixc(rgb(c), SUN, t));
  const ramps = {}; const ramp = c => ramps[c] ||= [dark(c, .52), dark(c, .26), c, lite(c, .3), lite(c, .58)];   // shadows lean purple, lights lean yellow
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(a, b, s) * (1 - u) + hash(a + 1, b, s) * u) * (1 - v) + (hash(a, b + 1, s) * (1 - u) + hash(a + 1, b + 1, s) * u) * v; };
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const R = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, c, x, y, r, ry = r) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry + .1)))); if (w) R(g, c, x - w, y + j, w * 2, 1); } };
  const line = (g, c, x0, y0, x1, y1, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(g, c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w); };

  // Dark edge round a sprite, tinted by the color it borders. shade also lights the top left rim and darkens the lower right.
  function finish(c, shade, edge = true) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 127;
    const put = (i, a) => { d[i] = a[0]; d[i + 1] = a[1]; d[i + 2] = a[2]; d[i + 3] = 255; }, get = (x, y) => { const i = (y * w + x) * 4; return [src[i], src[i + 1], src[i + 2]]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (on(x, y)) { if (!shade) continue; const a = get(x, y); if (!on(x, y + 1) || !on(x + 1, y)) put(i, mixc(a, NIGHT, .24)); else if (!on(x, y - 1) || !on(x - 1, y)) put(i, mixc(a, SUN, .34)); continue; }
      if (!edge) continue; const n = on(x, y - 1) ? [x, y - 1] : on(x - 1, y) ? [x - 1, y] : on(x + 1, y) ? [x + 1, y] : on(x, y + 1) ? [x, y + 1] : null; if (n) put(i, mixc(get(...n), [38, 12, 34], .74));
    }
    g.putImageData(im, 0, 0); return c;
  }
  const store = {}, spr = (k, w, h, f, shade, edge) => store[k] ||= finish((() => { const c = make(w, h); f(c.getContext('2d')); return c; })(), shade, edge);
  // Cut a smooth drawing down to w by h dots: each dot takes the color that covers most of it.
  function pixelize(k, w, h, k1, ox, oy, f, edge = true) {
    return store[k] ||= (() => {
      const Q = 5, b = make(w * Q, h * Q), g = b.getContext('2d', { willReadFrequently: true }); g.scale(k1 * Q, k1 * Q); g.translate(ox, oy); f(g);
      const s = g.getImageData(0, 0, w * Q, h * Q).data, c = make(w, h), o = c.getContext('2d'), im = o.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const n = {}; let best = null, full = 0;
        for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const p = ((y * Q + j) * w * Q + x * Q + i) * 4; if (s[p + 3] < 128) continue; full++; const q = (s[p] >> 4) << 8 | (s[p + 1] >> 4) << 4 | s[p + 2] >> 4, e = n[q] ||= [0, 0, 0, 0]; e[0]++; e[1] += s[p]; e[2] += s[p + 1]; e[3] += s[p + 2]; if (!best || e[0] > best[0]) best = e; }
        if (full < Q * Q * .45) continue; const p = (y * w + x) * 4; for (let m = 0; m < 3; m++) im.data[p + m] = Math.round(best[m + 1] / best[0] / 6) * 6; im.data[p + 3] = 255;
      }
      o.putImageData(im, 0, 0); return finish(c, true, edge);
    })();
  }
  const draw = (g, c, x, y, flip) => { x = Math.round(x); y = Math.round(y); if (!flip) return g.drawImage(c, x, y); g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); };
  const stand = (g, c, x, y, flip) => draw(g, c, x - c.width / 2, y - c.height + 1, flip);   // feet at x, y

  // ---------- small things ----------
  const ing = (i, n = 28) => pixelize(`i${i}${n}`, n, n, (n - 2) / 96, 48 * n / (n - 2), 48 * n / (n - 2), g => S.DRAW[i](g));
  const cake = (r, n = 28) => pixelize(`c${r}${n}`, n, Math.round(n * 1.12), (n - 2) / 92, 46 * n / (n - 2), 58 * n / (n - 2), g => S.cupcake(g, r));
  const catSpr = (n = 48, m = 0, cap = true) => pixelize(`k${n}${m}${cap}`, n, n, (n - 2) / 200, 100 / (n - 2), 100 / (n - 2), g => S.cat(g, m, cap));
  const face = (w, t = 0) => pixelize(`f${w}${t}`, 64, 64, .32, 0, 0, g => S.person(g, w, t));
  const head = w => pixelize(`h${w}`, 32, 32, .2, -20, 5, g => S.person(g, w, 0));
  const mouse = n => pixelize('mouse' + n, n, n, (n - 2) / 84, 44, 40, S.mouse);
  const loco = (n = 72) => pixelize('loco' + n, n, Math.round(n * .62), (n - 2) / 150, 72, 90, g => S.loco(g)), LOCOX = 72;
  const wagon = (r, c, n = 48) => pixelize(`w${r}${c}${n}`, n, Math.round(n * .84), (n - 2) / 96, 49, 80, g => S.wagon(g, r, c));
  const land = (t, n) => pixelize(`l${t}${n}`, n, Math.round(n * .86), (n - 2) / 232, 117, 180, g => S.LAND[t](g));
  const lineCache = {};
  function text(str, size, col, edge) { return lineCache[[str, size, col, edge]] ||= (() => { const m = make(1, 1).getContext('2d'); m.font = `700 ${size}px Jersey, monospace`; const w = Math.ceil(m.measureText(str).width) + 4, c = make(w, size + 6), g = c.getContext('2d'); g.font = m.font; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, 2, size / 2 + 3); const im = g.getImageData(0, 0, w, size + 6), a = rgb(col); for (let i = 0; i < im.data.length; i += 4) { const on = im.data[i + 3] > 110; im.data[i] = a[0]; im.data[i + 1] = a[1]; im.data[i + 2] = a[2]; im.data[i + 3] = on ? 255 : 0; } g.putImageData(im, 0, 0); return edge ? finish(c, false) : c; })(); }

  // ---------- villagers, 18 by 28 ----------
  const SHIRT = ['#c8354e', '#2f86a8', '#e0a030', '#7a55b0', '#4f9150', '#d86a42', '#3f5fa8', '#b04a80'], SKINS = ['#f2c8a2', '#a86a42', '#e7b48d', '#8a5536', '#d39a6a'], HAIRS = ['#4a2f28', '#c9692c', '#d8d0c4', '#33202c', '#eac25a', '#8a4b2a'];
  function chibi(o, dir, f) {
    return spr(`v${o.key}${dir}${f}`, 20, 31, g => {
      const s = ramp(o.skin), h = ramp(o.hair), c = ramp(o.coat), p = ramp(o.pants || '#4a4a72'), side = dir === 'side', b = f % 2, y = b ? 1 : 0;
      const L = side ? [[7, f === 1 ? -2 : f === 3 ? 2 : 0], [9, f === 1 ? 2 : f === 3 ? -2 : 0]] : [[6, 0], [11, 0]];
      if (o.skirt) { R(g, c[1], 5, 21 + y, 10, 4); R(g, c[2], 5, 21 + y, 7, 4); } L.forEach(([x, k], i) => { R(g, i ? p[1] : p[2], x + k, 23, 3, 4); R(g, '#5a3324', x + k, 27, 3 + (side ? 1 : 0), 2); });
      R(g, c[2], 5, 15 + y, 10, 8); R(g, c[1], 12, 15 + y, 3, 8); R(g, c[3], 6, 15 + y, 3, 2); if (!side) { R(g, o.trim || c[4], 9, 15 + y, 2, 3); R(g, c[1], 4, 16 + y, 2, 5); R(g, c[1], 14, 16 + y, 2, 5); R(g, s[2], 4, 21 + y, 2, 2); R(g, s[2], 14, 21 + y, 2, 2); } else { R(g, c[3], 9 + (f === 1 ? 2 : f === 3 ? -2 : 0), 17 + y, 2, 4); R(g, s[2], 9 + (f === 1 ? 2 : f === 3 ? -2 : 0), 21 + y, 2, 2); }
      R(g, s[2], 4, 5 + y, 12, 10); R(g, s[2], 5, 4 + y, 10, 12); R(g, s[1], 6, 14 + y, 8, 1); R(g, s[1], 14, 7 + y, 1, 7); R(g, s[3], 5, 9 + y, 2, 2);
      // hair
      if (side) { R(g, h[2], 4, 3 + y, 11, 4); R(g, h[2], 3, 5 + y, 5, o.long ? 11 : 7); R(g, h[3], 6, 3 + y, 6, 1); R(g, h[1], 3, 10 + y, 3, o.long ? 7 : 2); R(g, h[2], 13, 6 + y, 2, 2); R(g, '#2b1422', 12, 9 + y, 1, 3); R(g, '#e58a78', 12, 13 + y, 2, 1); }
      else { R(g, h[2], 4, 3 + y, 12, 4); R(g, h[2], 3, 5 + y, 2, o.long ? 11 : 6); R(g, h[1], 15, 5 + y, 2, o.long ? 11 : 6); R(g, h[3], 6, 3 + y, 6, 1); R(g, h[2], 5, 7 + y, 3, 1); R(g, h[2], 12, 7 + y, 3, 1); for (const x of [7, 12]) { R(g, '#2b1422', x, 9 + y, 1, 3); R(g, '#fff', x, 9 + y, 1, 1); R(g, '#2b1422', x, 10 + y, 1, 2); } R(g, '#e8927f', 5, 12 + y, 2, 1); R(g, '#e8927f', 13, 12 + y, 2, 1); R(g, s[0], 9, 13 + y, 2, 1); }
      if (o.beard) { R(g, ramp(o.beard)[2], 5, 12 + y, 10, 4); R(g, s[0], 9, 13 + y, 2, 1); } if (o.tache) R(g, o.tache, 7, 12 + y, 6, 1);
      if (o.hat) { const q = ramp(o.hat); R(g, q[2], 4, 1 + y, 12, 4); R(g, q[3], 5, 1 + y, 6, 1); R(g, q[1], side ? 5 : 3, 5 + y, side ? 13 : 14, 1); R(g, o.trim || q[4], 4, 4 + y, 12, 1); }
      if (o.cup) { draw(g, cake(o.cup, 11), 10, 15 + y); }
    });
  }
  const folk = i => ({ key: 'x' + i, skin: SKINS[i * 3 % 5], hair: HAIRS[i * 5 % 6], coat: SHIRT[i % 8], pants: i % 3 ? '#4a4a72' : '#6b4a3a', long: i % 3 === 1, skirt: i % 3 === 1, hat: i % 7 === 3 ? '#d8b56a' : 0, cup: i % 4 === 2 ? ['straw', 'mint', 'lemon'][i % 3] : 0 });
  const HATS = { cap: 1, sou: 1, bee: '#f1e0b3', bobble: '#d9482b', wrap: '#2f9fb0', bowler: '#cdba98' };
  const star = w => { const f = FACE[w], h = HATS[f.hat]; return { key: w, skin: f.skin, hair: f.hair, coat: f.coat, trim: f.trim, long: ['long', 'plaits', 'tower'].includes(f.style), skirt: w === 'otto' || w === 'wanda' || w === 'plum', hat: h === 1 ? f.coat : h, beard: f.beard, tache: f.tache }; };
  const person = (who, dir, f) => chibi(typeof who === 'string' ? star(who) : folk(who), dir, f);

  // ---------- plants and furniture ----------
  function blobs(g, c, list, seed) {   // leafy clumps, lit from the top left
    const r = ramp(c), dots = []; for (const [x, y, q] of list) for (let i = 0; i < q * q * .9; i++) { const a = hash(i, q, seed + x) * TAU, d = Math.sqrt(hash(i, x, seed + 9)) * q; dots.push([x + Math.cos(a) * d, y + Math.sin(a) * d * .9, (Math.cos(a) * .5 + Math.sin(a) * .85) * d / q, x, y, q]); }
    for (const [x, y, q] of list) disc(g, r[1], x, y, q, q * .9); dots.sort((a, b) => b[2] - a[2]);
    for (const [x, y, l] of dots) { const t = l + (hash(x * 9 | 0, y * 9 | 0, seed) - .5) * .5; const k = t > .55 ? 0 : t > .12 ? 1 : t > -.35 ? 2 : t > -.72 ? 3 : 4; R(g, r[k], x - 1, y, 3, 1); R(g, r[k], x, y - 1, 1, 1); }
  }
  const trunk = (g, x, y, h, w = 5) => { R(g, '#8a5630', x - w / 2, y - h, w, h); R(g, '#b07a48', x - w / 2, y - h, 1, h); R(g, '#5c3322', x + w / 2 - 1, y - h, 2, h); R(g, '#5c3322', x - w / 2 - 1, y - 2, w + 3, 2); };
  const tree = (c = '#4f9a45', v = 0) => spr('t' + c + v, 42, 54, g => { trunk(g, 21, 52, 16); blobs(g, c, [[21, 31, 14], [11, 27, 9], [31, 27, 9], [15, 16, 10], [27, 17, 10], [21, 11, 9]], 3 + v); if (v === 2) for (const [x, y] of [[12, 20], [22, 13], [30, 22], [18, 29], [27, 33], [9, 29]]) { R(g, '#d8324a', x, y, 3, 3); R(g, '#ff9a8a', x, y, 1, 1); } });
  const pine = (snow, v = 0) => spr('p' + snow + v, 34, 54, g => { trunk(g, 17, 52, 8, 4); const r = ramp(snow ? '#3f8a6c' : '#3a7d52'); for (let k = 0; k < 4; k++) { const y0 = 33 - k * 9, w = 15 - k * 3; for (let j = 0; j < 13; j++) { const q = w * (j + 2) / 14 + (hash(j, k, v) > .5 ? 1 : 0); for (let x = -q; x < q; x++) { const l = x / q + (hash(x + 20, j, k) - .5) * .9; R(g, j > 10 ? r[0] : l > .5 ? r[1] : l > -.4 ? r[2] : r[3], 17 + x, y0 + j); } } if (snow) for (let x = -w; x < w; x++) { const d = Math.abs(x) / w, y = y0 + 1 + d * 11; if (hash(x + 30, k, 5) > .22) R(g, x > w * .2 ? '#c5d9ee' : '#ffffff', 17 + x, y, 1, 2 + (hash(x, k) > .5)); } } });
  const palm = (v = 0) => spr('pa' + v, 52, 60, g => { for (let i = 0; i < 38; i++) { const x = 24 + Math.sin(i / 38 * 1.5) * (v ? -7 : 7); R(g, i % 4 ? '#b98250' : '#8a5630', x, 58 - i, 5, 1); R(g, '#d6a56c', x, 58 - i, 1, 1); R(g, '#7a4a2c', x + 4, 58 - i, 1, 1); } const cx = v ? 18 : 33, r = ramp('#4fa850'); for (const [a, l] of [[2.8, 18], [.35, 18], [3.7, 19], [-.55, 19], [-1.1, 15], [-2.1, 15], [2.2, 12], [.95, 12]]) for (let i = 0; i < l; i++) { const t = i / l, x = cx + Math.cos(a) * i, y = 20 + Math.sin(a) * i * .8 + t * t * 12, q = Math.round(Math.sin(t * 3 + .15) * 3) + 1; R(g, r[3], x, y - q, 2, q); R(g, r[1], x, y, 2, q); R(g, r[4], x, y); } R(g, '#7a4a2c', cx - 2, 20, 4, 4); R(g, '#9a6540', cx + 2, 21, 4, 4); });
  const bush = (c, fl) => spr('b' + c + fl, 24, 18, g => { blobs(g, c, [[7, 10, 6], [16, 10, 6], [12, 7, 6]], 7); if (fl) for (const [x, y] of [[5, 7], [11, 4], [17, 8], [9, 12], [14, 11]]) { R(g, fl, x, y, 2, 2); R(g, '#fff6c8', x, y); } });
  const lamp = () => spr('lamp', 11, 38, g => { R(g, '#4a4460', 4, 12, 3, 25); R(g, '#6e688a', 4, 12, 1, 25); R(g, '#37324a', 2, 34, 7, 3); R(g, '#4a4460', 1, 2, 9, 2); R(g, '#ffe48a', 2, 4, 7, 7); R(g, '#fff9d8', 3, 5, 3, 4); R(g, '#4a4460', 2, 11, 7, 2); R(g, '#4a4460', 4, 1, 3, 1); });
  const barrel = () => spr('barrel', 16, 19, g => { const r = ramp('#b0703a'); R(g, r[2], 2, 2, 12, 15); R(g, r[2], 1, 5, 14, 9); for (const x of [4, 8, 12]) R(g, r[1], x, 2, 1, 15); R(g, r[3], 2, 4, 2, 11); R(g, '#77738a', 1, 5, 14, 2); R(g, '#77738a', 1, 12, 14, 2); R(g, r[3], 3, 1, 10, 2); });
  const crate = i => spr('crate' + i, 18, 20, g => { const r = ramp('#c98a4e'); R(g, r[2], 1, 7, 16, 11); R(g, r[1], 1, 10, 16, 1); R(g, r[1], 1, 14, 16, 1); R(g, r[3], 1, 7, 16, 1); R(g, r[0], 2, 4, 14, 3); if (i) for (const [x, y] of [[0, 0], [7, 0], [3, -2]]) draw(g, ing(i, 11), x, y); });
  const fence = n => spr('fence' + n, n, 14, g => { const r = ramp('#c08a55'); for (const y of [4, 9]) { R(g, r[2], 1, y, n - 2, 2); R(g, r[3], 1, y, n - 2, 1); } for (let x = 2; x < n - 3; x += 14) { R(g, r[2], x, 1, 4, 12); R(g, r[3], x, 1, 1, 12); R(g, r[1], x + 3, 1, 1, 12); } });
  const bench = () => spr('bench', 38, 20, g => { const r = ramp('#b5733c'); for (const y of [2, 6]) { R(g, r[2], 1, y, 36, 3); R(g, r[3], 1, y, 36, 1); } R(g, r[2], 1, 11, 36, 3); R(g, r[3], 1, 11, 36, 1); for (const x of [4, 31]) { R(g, r[0], x, 9, 3, 2); R(g, r[0], x, 14, 3, 5); } });

  // ---------- towns ----------
  // kind of ground, its color, path, plants, and how the houses are built
  const LOOK = {
    puddle: { ground: '#78b54a', path: '#d9a866', tree: '#4f9a45', wall: ['#f6e3b8', '#f0cfa0', '#e6dfb6'], tex: 'timber', roof: ['#c4473c', '#b5653a', '#4b82a8'], rt: 'shingle', fl: ['#ffe45e', '#ff8fb0', '#ffffff'], star: 'penny' },
    pip: { ground: '#8fbd57', path: '#c79a68', boards: 1, tree: '#5f9c4c', wall: ['#e9eef0', '#7fb2cc', '#f0d98a'], tex: 'plank', roof: ['#3f6a98', '#c4473c', '#4a7f8c'], rt: 'shingle', sea: '#3f8fd0', fl: ['#ffffff', '#8fc8ff'], star: 'marrow' },
    clatter: { ground: '#8c9a58', path: '#a39aa2', cobble: 1, tree: '#7f8f3f', wall: ['#b85f4a', '#a8543f', '#c4775a'], tex: 'brick', roof: ['#56506e', '#6a4a62', '#4d5f74'], rt: 'shingle', fl: ['#f0a040'], star: 'olive', smoke: 1 },
    honey: { ground: '#c3ae48', path: '#e0bc78', tree: '#d8842f', tree2: '#c95a34', wall: ['#f8e6b0', '#f3d58e', '#eadba8'], tex: 'timber', roof: ['#d9a441', '#c98d34', '#b5793a'], rt: 'thatch', petal: '#e8862e', fl: ['#ffd23e', '#ff7f50'], star: 'bram' },
    custard: { ground: '#e6eff8', path: '#bfcfe2', snow: 1, wall: ['#a5683c', '#945a34', '#b47a48'], tex: 'log', roof: ['#8a5a4a', '#5f7a98', '#8a4a4a'], rt: 'snow', petal: '#ffffff', fl: ['#b8d4f0'], star: 'ingrid' },
    tumble: { ground: '#f0d48a', path: '#fbeab8', sand: 1, palm: 1, wall: ['#dfc07a', '#f0b890', '#d4b068'], tex: 'bamboo', roof: ['#b98a42', '#c99a4c', '#a87838'], rt: 'thatch', sea: '#22aab8', fl: ['#ff7f9a', '#fff'], star: 'wanda' },
    sand: { ground: '#eebb68', path: '#f8d898', sand: 1, palm: 1, wall: ['#f0d6a0', '#e8c488', '#f4dfb4'], tex: 'adobe', roof: ['#2f93a8', '#c84a58', '#8a4aa0'], rt: 'dome', fl: ['#e06a50'], star: 'zafira' },
    meringue: { ground: '#9cc46a', path: '#e6dcea', cobble: 1, tree: '#f09ac0', wall: ['#fbf2f6', '#f6dfe8', '#ece2f4'], tex: 'marble', roof: ['#a84a7a', '#6f559a', '#4f7ab0'], rt: 'mansard', petal: '#ffc4dc', fl: ['#ff9ac4', '#fff', '#c9a0ff'], star: 'otto' },
  };
  function wall(g, x, y, w, h, c, tex) {
    const r = ramp(c); R(g, r[2], x, y, w, h);
    if (tex === 'plank') for (let j = 0; j < h; j += 4) { R(g, r[3], x, y + j, w, 1); R(g, r[1], x, y + j + 3, w, 1); for (let k = 0; k < 3; k++) R(g, r[1], x + hash(j, k, w) * w, y + j, 1, 3); }
    if (tex === 'log') for (let j = 0; j < h; j += 5) { R(g, r[3], x, y + j, w, 1); R(g, r[1], x, y + j + 3, w, 1); R(g, r[0], x, y + j + 4, w, 1); for (const e of [x - 2, x + w - 2]) { R(g, r[4], e, y + j, 4, 4); R(g, r[1], e + 1, y + j + 1, 2, 2); } }
    if (tex === 'brick') { R(g, r[1], x, y, w, h); for (let j = 0; j * 4 < h; j++) for (let i = -1; i * 7 < w; i++) { const a = Math.max(x, x + i * 7 + j % 2 * 3), b = Math.min(x + w, x + i * 7 + j % 2 * 3 + 6); if (b > a) { const q = hash(i, j, w); R(g, q > .8 ? r[3] : q < .15 ? dark(c, .14) : r[2], a, y + j * 4, b - a, 3); R(g, r[3], a, y + j * 4, b - a, 1); } } }
    if (tex === 'bamboo') for (let i = 0; i < w; i += 4) { R(g, r[3], x + i, y, 1, h); R(g, r[1], x + i + 3, y, 1, h); R(g, r[1], x + i, y + hash(i, 3) * h, 3, 1); R(g, r[1], x + i, y + hash(i, 8) * h, 3, 1); }
    if (tex === 'adobe' || tex === 'timber') for (let i = 0; i < w * h / 24; i++) R(g, hash(i, 2, w) > .5 ? r[3] : dark(c, .1), x + hash(i, 5, w) * (w - 3), y + hash(i, 6, w) * (h - 1), 3, 1);
    if (tex === 'timber') { const b = ['#7a4a2c', '#9a6338']; for (const i of [0, w / 2 - 1, w - 3]) { R(g, b[0], x + i, y, 3, h); R(g, b[1], x + i, y, 1, h); } R(g, b[0], x, y, w, 3); R(g, b[1], x, y, w, 1); R(g, b[0], x, y + h - 3, w, 3); }
    if (tex === 'marble') { for (let j = 0; j < h; j += 6) { R(g, dark(c, .1), x, y + j + 5, w, 1); for (let i = j / 6 % 2 * 6; i < w; i += 12) R(g, dark(c, .1), x + i, y + j, 1, 5); } for (const i of [0, w - 5]) { R(g, '#ffffff', x + i, y, 5, h); R(g, dark(c, .22), x + i + 4, y, 1, h); R(g, '#f0c04a', x + i - 1, y, 7, 2); R(g, '#f0c04a', x + i - 1, y + h - 6, 7, 2); } }
    g.fillStyle = 'rgba(52,18,66,.34)'; g.fillRect(x, y, w, 3); g.fillStyle = 'rgba(52,18,66,.16)'; g.fillRect(x, y + 3, w, 2); g.fillRect(x + w - 4, y, 4, h);
    const s = ramp('#9a92a0'); for (let i = 0; i < w; i += 6) { R(g, s[2], x + i, y + h - 4, Math.min(6, w - i), 4); R(g, s[3], x + i, y + h - 4, Math.min(5, w - i), 1); R(g, s[1], x + i + 5, y + h - 4, i + 5 < w ? 1 : 0, 4); R(g, s[1], x + i, y + h - 1, Math.min(6, w - i), 1); }
  }
  function roof(g, cx, y, w, h, c, t) {   // y: where the eaves are; the roof rises h above it
    const r = ramp(c);
    if (t === 'dome') { R(g, '#f4dfb4', cx - w / 2 + 2, y - 8, w - 4, 8); for (let x = -w / 2 + 2; x < w / 2 - 4; x += 8) { R(g, '#f4dfb4', cx + x, y - 12, 5, 5); R(g, '#fff2cf', cx + x, y - 12, 5, 1); } R(g, '#c99a60', cx - w / 2 + 2, y - 2, w - 4, 2); const q = w * .3; for (let j = 0; j < h; j++) { const k = j / h, hw = k < .2 ? q * k * 1.4 * k * 5 : q * Math.sin(Math.min(1, (k - .2) / .55 + .29) * 1.57); for (let x = -hw; x < hw; x++) { const l = x / q + (k - .5) * .5 + (hash(x + 40, j) - .5) * .16; R(g, l > .5 ? r[0] : l > .15 ? r[1] : l > -.35 ? r[2] : l > -.6 ? r[3] : r[4], cx + x, y - 8 - h + j); } } R(g, '#f0c04a', cx - 1, y - h - 14, 2, 7); R(g, '#fff0a0', cx - 2, y - h - 11, 3, 2); return; }
    const half = j => w * (.34 + .16 * Math.min(1, (j + 3) / h));
    if (t === 'thatch') { for (let j = 0; j < h; j++) for (let x = -half(j); x < half(j); x++) { const q = hash(Math.round(x + 90), j / 5 | 0, 4), e = j % 9 > 6; R(g, e ? r[q > .5 ? 0 : 1] : q > .72 ? r[4] : q > .4 ? r[3] : q > .15 ? r[2] : r[1], cx + x, y - h + j); } for (let x = -w / 2; x < w / 2; x++) { const q = hash(Math.round(x + 90), 77); R(g, q > .5 ? r[2] : r[1], cx + x, y, 1, 1 + q * 4); } R(g, r[0], cx - half(0) - 1, y - h - 2, half(0) * 2 + 2, 4); for (let x = -half(0); x < half(0); x += 5) R(g, r[3], cx + x, y - h - 2, 3, 3); return; }
    for (let j = 0, n = 0; j < h; j += 4, n++) { const hw = half(j + 2); for (let x = -hw - 3 + n % 2 * 3; x < hw; x += 6) { const a = Math.max(-hw, x), b = Math.min(hw, x + 6), q = hash(Math.round(x + 100), n, w); if (b <= a) continue; const k = q > .82 ? r[3] : q < .2 ? dark(c, .14) : r[2]; R(g, k, cx + a, y - h + j, b - a, 4); R(g, lite(c, .18), cx + a, y - h + j, b - a, 1); R(g, r[1], cx + b - 1, y - h + j, 1, 4); R(g, r[0], cx + a + 1, y - h + j + 3, b - a - 2, 1); R(g, r[1], cx + a, y - h + j + 3, 1, 1); } }
    const trim = t === 'mansard' ? '#f0c04a' : t === 'snow' ? '#7a4a2c' : '#8a5630', tr = ramp(trim); for (let j = 0; j < h; j++) { const a = half(j); R(g, tr[2], cx - a - 1, y - h + j, 3, 1); R(g, tr[1], cx + a - 2, y - h + j, 3, 1); } R(g, tr[3], cx - half(0) - 1, y - h - 2, half(0) * 2 + 2, 2); R(g, tr[2], cx - half(0) - 1, y - h, half(0) * 2 + 2, 1); R(g, tr[2], cx - w / 2 - 2, y, w + 4, 3); R(g, tr[3], cx - w / 2 - 2, y, w + 4, 1); R(g, tr[0], cx - w / 2 - 2, y + 2, w + 4, 1);
    if (t === 'snow') { for (let x = -w / 2 - 3; x < w / 2 + 3; x++) { const i = Math.round(x), lo = h * .66 + Math.sin(i * .35) * 3 + noise(i * .2, 3, 1) * 6; for (let j = -4; j < lo; j++) { if (Math.abs(x) > half(Math.max(0, j)) + 3) continue; const e = lo - j; R(g, e < 2 ? '#9fb9dc' : e < 4 ? '#cfe0f2' : x > w * .22 ? '#e2ecf8' : '#ffffff', cx + x, y - h + j); } const ic = hash(i, 9) > .6 ? 2 + hash(i, 4) * 5 : 1; R(g, '#ffffff', cx + x, y - 1, 1, 3); R(g, '#cfe4f8', cx + x, y + 2, 1, ic); } }
    if (t === 'mansard') for (let x = -w / 2; x < w / 2; x += 7) { disc(g, '#ffffff', cx + x + 3, y + 1, 4, 3); R(g, '#e2cfe0', cx + x + 1, y + 3, 4, 1); }
  }
  const pane = (g, x, y, w, h, shut) => { R(g, '#7a4a2c', x - 2, y - 2, w + 4, h + 4); R(g, '#a86e3e', x - 2, y - 2, w + 4, 1); R(g, shut ? '#5a5470' : '#ffd877', x, y, w, h); if (!shut) { R(g, '#fff3b8', x, y, w, h / 2); R(g, '#fffbe6', x + 1, y + 1, 2, h - 3); } R(g, '#7a4a2c', x + w / 2 - .5, y, 1, h); if (h > 9) R(g, '#7a4a2c', x, y + h / 2, w, 1); R(g, '#5c3322', x - 3, y + h + 2, w + 6, 1); };
  const box = (g, x, y, w, c) => { R(g, '#9a5a34', x, y, w, 4); R(g, '#6f3c24', x, y + 3, w, 1); for (let i = 0; i < w; i += 2) { R(g, '#4f9a45', x + i, y - 2 - (i % 4 ? 1 : 0), 2, 3); if (i % 4 === 0) R(g, c[i / 4 % c.length], x + i, y - 3, 2, 2); } };
  const door = (g, x, y, w, h, c) => { const r = ramp(c); R(g, '#5c3322', x - 2, y - h - 2, w + 4, h + 2); R(g, '#a86e3e', x - 2, y - h - 2, w + 4, 1); R(g, r[2], x, y - h, w, h); for (let i = 3; i < w; i += 4) R(g, r[1], x + i, y - h, 1, h); R(g, r[3], x, y - h, 1, h); R(g, '#ffd877', x + 3, y - h + 3, w - 6, 5); R(g, '#f0c04a', x + w - 3, y - h / 2, 2, 2); R(g, '#b9b2bf', x - 3, y - 1, w + 6, 3); R(g, '#ded8e2', x - 3, y - 1, w + 6, 1); };
  function awning(g, x, y, w, h, c) { const a = ramp(c), b = ramp('#fff3dc'); for (let i = 0; i < w; i++) { const k = (i / 6 | 0) % 2 ? b : a, n = i % 6, d = n === 0 || n === 5 ? 0 : n === 1 || n === 4 ? 1 : 2; R(g, k[3], x + i, y, 1, 2); R(g, k[2], x + i, y + 2, 1, h - 2); R(g, k[1], x + i, y + h - 2, 1, 2 + d); } R(g, '#5c3322', x - 1, y - 1, w + 2, 1); g.fillStyle = 'rgba(52,18,66,.3)'; g.fillRect(x + 2, y + h + 2, w - 4, 2); }
  function building(k, t, shut) {   // 120 wide, 124 tall, door step on the bottom row
    return spr(['house', k, t, shut].join(), 120, 124, g => {
      const K = LOOK[t], cx = 60, B = 121, W = K.wall, Ro = K.roof;
      if (k === 'bakery') {
        const ch = ramp('#a8604a'); R(g, ch[2], 82, 24, 13, 34); for (let j = 0; j < 34; j += 4) { R(g, ch[1], 82, 27 + j, 13, 1); R(g, ch[1], 85 + j % 8, 24 + j, 1, 3); } R(g, ch[3], 80, 21, 17, 4); R(g, ch[0], 80, 25, 17, 1);
        wall(g, 18, 74, 84, 47, W[0], K.tex); roof(g, cx, 76, 98, 40, Ro[0], K.rt); pane(g, 26, 92, 30, 15, shut); if (!shut) { ['straw', 'lemon', 'mint'].forEach((r, i) => draw(g, cake(r, 11), 26 + i * 10, 95)); box(g, 24, 111, 34, K.fl); awning(g, 22, 82, 38, 8, '#d6405e'); } else { line(g, '#b07a48', 24, 94, 57, 106, 3); line(g, '#c98a4e', 24, 106, 57, 94, 3); }
        door(g, 74, B, 17, 29, shut ? '#7a7086' : '#b04a3a');
        if (shut) { R(g, '#6f3c24', 29, 52, 62, 19); R(g, '#f0c988', 31, 54, 58, 15); R(g, '#ffe3b0', 31, 54, 58, 2); const q = text('For sale', 12, '#6b2a1a'); draw(g, q, cx - q.width / 2, 53); } else if (K.rt === 'dome') draw(g, cake('sprinkle', 32), 62, 18); else draw(g, cake('sprinkle', 36), 42, 24);
      } else if (k === 'cafe') {
        wall(g, 20, 56, 80, 65, W[1], K.tex); roof(g, cx, 58, 94, 36, Ro[1], K.rt); for (const x of [28, 53, 78]) pane(g, x, 66, 13, 11); awning(g, 16, 85, 88, 9, K.rt === 'snow' ? '#3f7fb8' : Ro[1]); pane(g, 27, 99, 30, 12); door(g, 70, B, 17, 24, '#4f7a5a');
        for (const x of [9, 104]) { R(g, '#5c3322', x + 2, 112, 2, 9); R(g, '#fff3dc', x - 4, 109, 14, 3); R(g, '#cbb9a8', x - 4, 111, 14, 1); draw(g, cake(x < 50 ? 'cocoa' : 'rose', 12), x - 3, 97); }
        R(g, '#6f3c24', 92, 94, 1, 4); R(g, '#6f3c24', 88, 97, 11, 9); R(g, '#ffe3b0', 89, 98, 9, 7); R(g, '#8a4a34', 91, 100, 4, 3); R(g, '#8a4a34', 95, 101, 1, 1);
      } else if (k === 'market') {
        for (const [x, c, d] of [[4, '#d04a4a', 0], [62, '#3f8fb0', 3]]) { for (const p of [x + 2, x + 48]) { R(g, '#8a5630', p, 62 + d, 3, 57 - d); R(g, '#b07a48', p, 62 + d, 1, 57 - d); } const r = ramp('#c08048'); R(g, r[0], x + 4, 78 + d, 45, 18); R(g, r[2], x, 96, 53, 22); for (let j = 0; j < 22; j += 5) { R(g, r[3], x, 96 + j, 53, 1); R(g, r[1], x, 100 + j, 53, 1); } R(g, r[3], x - 1, 94, 55, 3); R(g, r[0], x, 117, 53, 1);
          const a = TOWN[t].sells; for (let i = 0; i < 3; i++) { const q = a[(i + (x > 50 ? 3 : 0)) % a.length]; R(g, r[1], x + 2 + i * 17, 90, 15, 6); R(g, r[0], x + 2 + i * 17, 95, 15, 1); draw(g, ing(q, 15), x + 2 + i * 17, 79); } const s = ramp(c), w2 = ramp('#fff3dc'); for (let j = 0; j < 18; j++) for (let i = -j * .25; i < 53 + j * .25; i++) { const z = (Math.floor((i + 60) / 7)) % 2 ? w2 : s; R(g, j < 2 ? z[3] : j > 15 ? z[1] : z[2], x + i, 52 + d + j); } for (let i = -4; i < 57; i += 7) { const z = (Math.floor((i + 60) / 7)) % 2 ? w2 : s; R(g, z[1], x + i, 70 + d, 5, 3); } }
      } else {
        wall(g, 10, 82, 100, 39, W[2], K.tex); wall(g, 44, 44, 32, 46, W[2], K.tex === 'log' ? 'plank' : K.tex); roof(g, cx, 46, 42, 22, Ro[2], K.rt); roof(g, 27, 84, 42, 15, Ro[2], K.rt === 'dome' ? 'shingle' : K.rt); roof(g, 93, 84, 42, 15, Ro[2], K.rt === 'dome' ? 'shingle' : K.rt);
        disc(g, '#6f3c24', 60, 62, 11); disc(g, '#f0c04a', 60, 62, 10); disc(g, '#fffaf0', 60, 62, 8); line(g, '#3b1633', 60, 62, 60, 56); line(g, '#3b1633', 60, 62, 64, 64); for (const [x, y] of [[59, 55], [59, 68], [53, 62], [66, 62]]) R(g, '#a86e3e', x, y, 1, 1); pane(g, 18, 94, 16, 13); pane(g, 86, 94, 16, 13); door(g, 50, B, 20, 31, '#3f6a98'); R(g, '#6f3c24', 45, 74, 30, 15); R(g, '#ffe3b0', 46, 75, 28, 13); draw(g, loco(20), 50, 75);
      }
    });
  }
  const zoomFor = (W, H) => W > H * 1.05 ? Math.max(1.5, Math.min(5, Math.floor(Math.min(W / 400, H / 160) * 2) / 2)) : Math.max(1.5, Math.min(5, Math.floor(Math.min(W / 196, H / 262) * 2) / 2));
  const wide = (W, H) => W > H * 1.05;
  // Where the four buildings stand, in dots: across on a wide screen, two by two on a tall one.
  function layout(w, h) {
    const k = ['market', 'cafe', 'bakery', 'station'];
    if (wide(w, h)) { const gap = Math.min(w / 4.02, 138), y = Math.round(Math.max(h * .64, Math.min(h - 46, 128))); return k.map((id, i) => ({ id, x: Math.round(w / 2 + (i - 1.5) * gap), y })); }
    const gx = Math.min(w * .25, 66), y1 = Math.round(h * .5), y2 = Math.round(h * .85); return [[2, -1, y1], [1, 1, y1], [0, -1, y2], [3, 1, y2]].map(([i, d, y]) => ({ id: k[i], x: Math.round(w / 2 + d * gx), y }));
  }
  function ground(g, w, h, K, rows, sea) {
    const im = g.createImageData(w, h), d = im.data, G = [dark(K.ground, .2), dark(K.ground, .08), K.ground, lite(K.ground, .14), lite(K.ground, .3)].map(rgb), P = [dark(K.path, .32), dark(K.path, .14), K.path, lite(K.path, .2), lite(K.path, .42)].map(rgb), Se = K.sea ? [dark(K.sea, .28), dark(K.sea, .12), K.sea, lite(K.sea, .2), '#e8fbff'].map(rgb) : null, wet = [dark(K.boards || K.sand ? '#e8c98a' : K.ground, .2), '#f4dfa4', '#fbeec0'].map(rgb);
    const isPath = (x, y) => rows.some(r => { const c = r.y + 15 + Math.sin(x / 38 + r.y) * 3, n = (noise(x / 7, y / 7, 3) - .5) * 9; return Math.abs(y - c) < 14 + n || r.doors.some(q => Math.abs(x - q) < 9 + n * .5 && y > r.y - 4 && y < c); }) || rows.length > 1 && Math.abs(x - w / 2 - Math.sin(y / 20) * 3) < 8 + (noise(x / 7, y / 7, 3) - .5) * 7 && y > rows[0].y + 14 && y < rows[1].y + 14;
    const coast = x => sea + Math.sin(x / 29) * 4 + (noise(x / 11, 2, 6) - .5) * 8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, q = hash(x, y, 1); let c; const e = Se ? coast(x) - y : -99;
      if (e > 0) c = e < 2 ? Se[4] : e < 4 ? Se[3] : e > 5 && e < 7 && noise(x / 6, 9, 2) > .45 ? Se[4] : noise(x / 15, y / 5, 8) > .66 ? Se[3] : noise(x / 19, y / 6, 4) > .62 ? Se[1] : e > sea * .55 ? Se[1] : Se[2];
      else if (e > -12 && Se) c = e > -3 ? wet[0] : q > .93 ? wet[2] : wet[1];
      else if (isPath(x, y)) {
        if (!isPath(x, y - 1) || !isPath(x - 1, y)) c = P[0]; else if (!isPath(x, y + 2)) c = P[3];
        else if (K.cobble) { const b = y / 6 | 0, a = x + b % 2 * 5 + Math.floor(hash(b, 1) * 3), u = a % 10, v = y % 6; c = u === 0 || v === 0 ? P[0] : u === 1 || v === 1 ? P[4] : u === 9 || v === 5 ? P[1] : hash(a / 10 | 0, b) > .7 ? P[3] : hash(a / 10 | 0, b) < .2 ? P[1] : P[2]; }
        else if (K.boards) { const v = y % 6, a = hash(y / 6 | 0, 3) * 40 | 0; c = v === 0 ? P[0] : v === 1 ? P[4] : (x + a) % 42 === 0 ? P[0] : hash(x / 6 | 0, y) > .86 ? P[1] : hash(y / 6 | 0, 5) > .6 ? P[3] : P[2]; }
        else c = q > .975 ? P[4] : q < .03 ? P[0] : noise(x / 9, y / 5, 5) > .64 ? P[3] : noise(x / 6, y / 4, 7) > .68 ? P[1] : P[2];
      } else { const n = noise(x / 17, y / 12, 1) + (noise(x / 5, y / 4, 2) - .5) * .35; c = n > .74 ? G[3] : n < .28 ? G[1] : G[2]; if (q > .985) c = G[4]; else if (q < .03 && !K.sand) c = G[0]; if (K.sand && (y + Math.sin(x / 9) * 2 | 0) % 13 === 0 && noise(x / 20, y / 9, 3) > .5) c = G[1]; }
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < w * h / 130; i++) { const x = hash(i, 11) * w | 0, y = hash(i, 12) * h | 0; if (isPath(x, y) || isPath(x, y + 3) || Se && coast(x) - y > -15) continue; if (!K.sand && hash(i, 13) > .16) { const a = K.snow ? '#c8d9ec' : dark(K.ground, .24), b = K.snow ? '#ffffff' : lite(K.ground, .26); R(g, a, x, y, 1, 2); R(g, a, x + 2, y - 1, 1, 3); R(g, a, x + 4, y, 1, 2); R(g, b, x + 1, y - 1, 1, 1); } else if (!K.snow) { const c = K.fl[i % K.fl.length]; if (K.sand && i % 3) { R(g, '#fff6dc', x, y, 2, 1); R(g, dark(K.ground, .2), x, y + 1, 2, 1); continue; } R(g, '#4f8f3c', x + 1, y + 2, 1, 2); R(g, c, x, y, 3, 1); R(g, c, x + 1, y - 1, 1, 3); R(g, '#fff3a0', x + 1, y, 1, 1); } }
    return isPath;
  }
  const shadow = (g, x, y, w, h = 4) => { g.fillStyle = 'rgba(44,16,62,.26)'; for (let j = -h; j <= h; j++) { const q = Math.round(w * Math.sqrt(1 - j * j / (h * h + 1))); g.fillRect(Math.round(x - q), Math.round(y + j), q * 2, 1); } };
  function town(g, w, h, t, shut) {
    const K = LOOK[t], L = layout(w, h), tall = !wide(w, h), rows = (tall ? [[L[0], L[1]], [L[2], L[3]]] : [L]).map(a => ({ y: a[0].y, doors: a.filter(b => b.id !== 'market').map(b => b.x + (b.id === 'bakery' ? 22 : b.id === 'cafe' ? 18 : 0)) })), top = L[0].y, sea = K.sea ? Math.max(20, top - (tall ? 62 : 54)) : 0;
    ground(g, w, h, K, rows, sea); const things = [], put = (c, x, y, sh) => things.push([c, x, y, sh]), tr = (x, y, i) => put(K.palm ? palm(i % 2) : K.snow ? pine(1, i % 3) : tree(i % 3 === 1 && K.tree2 ? K.tree2 : K.tree, t === 'honey' && i % 3 === 0 ? 2 : i % 2), x, y, 13);
    // trees along the back, and a landmark looking over the roofs
    const lx = tall ? w * .3 : L[0].x + 46; if (!K.sea) for (let r = 0; r < 3; r++) for (let x = -10 + r % 2 * 15, i = 0; x < w + 20; x += K.palm ? 52 : 30, i++) { const y = top - (tall ? 86 : 78) + r * 15 + hash(i, r, 4) * 8; if (K.palm && hash(i, r) > .6 || r && t !== 'puddle' && Math.abs(x + 4 - lx) < 50) continue; tr(x + hash(i, r, 2) * 8, y, i + r); }
    if (t !== 'puddle') put(land(t, tall ? 88 : 80), lx, top - (tall ? 98 : 68), 0); if (K.sea) for (const x of [.56, .7, .9]) tr(w * x, top - 46 + x * 9, x * 10 | 0);
    for (const b of L) { if (b.id === 'bakery' && shut === 'none') { tr(b.x - 34, b.y - 12, 1); tr(b.x + 34, b.y - 12, 2); put(bench(), b.x, b.y, 18); put(catSpr(30, 0, false), b.x - 6, b.y - 6); continue; } put(building(b.id, t, b.id === 'bakery' && shut === 'sale'), b.x, b.y, b.id === 'market' ? 54 : 46); }
    const bu = K.snow ? '#a9c4de' : K.sand ? '#7fa04a' : t === 'honey' ? '#b98a30' : dark(K.ground, .06);
    for (const r of rows) { const a = L.filter(b => b.y === r.y); for (let i = 0; i <= a.length; i++) { const x = i === 0 ? 3 : i === a.length ? w - 4 : (a[i - 1].x + a[i].x) / 2; put(lamp(), x, r.y + 3, 5); if (i && i < a.length) put(bush(bu, K.fl[0]), x + 1, r.y - 6, 9); } }
    const mk = L.find(b => b.id === 'market'), st = L.find(b => b.id === 'station'); put(barrel(), mk.x + 52, mk.y + 4, 7); put(crate(TOWN[t].sells[2]), mk.x - 50, mk.y + 7, 8); put(crate(0), st.x + 46, st.y + 5, 8);
    const low = Math.max(...L.map(b => b.y)) + 44; if (low < h + 8) { for (let x = 4; x < w; x += 118) put(fence(74), x + 37, low, 0); for (let x = 96, i = 0; x < w; x += 118, i++) put(i % 2 ? bush(bu, K.fl[K.fl.length - 1]) : bush(bu, 0), x, low + 1, 9); if (low + 40 < h) for (let i = 0; i < w / 34; i++) tr(hash(i, 31) * w, low + 46 + hash(i, 32) * (h - low), i); }
    things.sort((a, b) => a[2] - b[2]); for (const [c, x, y, s] of things) { if (s) shadow(g, x + 3, y - 1, s, Math.min(5, 1 + s / 9)); stand(g, c, x, y); }
    L.sea = sea; return L;
  }
  const puff = (r, c = '#ffffff') => spr('pf' + Math.round(r) + c, r * 2 + 4, r * 2 + 4, g => { const q = Math.round(r); disc(g, dark(c, .16), q + 2, q + 2, q); disc(g, c, q + 1, q + 1, q - 1); }, false, false);
  const cloud = (v = 0) => spr('cl' + v, 84, 38, g => { const a = [[20, 26, 11], [36, 18, 15], [54, 20, 13], [67, 27, 9], [42, 28, 12]]; for (const [x, y, r] of a) disc(g, '#b7d3ee', x, y + 1, r); for (const [x, y, r] of a) disc(g, '#dcebfa', x - 1, y - 1, r - 1); for (const [x, y, r] of a) disc(g, '#ffffff', x - 2, y - 3, r - 3); R(g, '#b7d3ee', 12, 34, 60, 2); }, false, false);

  // ---------- the map ----------
  const tallMap = (W, H) => W < H * 1.05;
  function spot(W, H, t) { const p = TOWN[t].pos, v = tallMap(W, H), top = 112, bot = 34; return [W * p[v ? 2 : 0], top + (H - top - bot) * p[v ? 3 : 1]]; }
  const BEND = { 'puddle-pip': -.1, 'puddle-clatter': .1, 'pip-clatter': -.1, 'clatter-honey': .08, 'puddle-honey': .12, 'honey-custard': .12, 'clatter-custard': -.08, 'pip-tumble': -.1, 'clatter-sand': -.12, 'tumble-sand': -.1, 'sand-meringue': -.12, 'custard-meringue': .1 };
  function along(W, H, a, b, f) { let k = BEND[a + '-' + b], A = a, B = b; if (k === undefined) { k = BEND[b + '-' + a]; A = b; B = a; f = 1 - f; } const p = spot(W, H, A), q = spot(W, H, B), dx = q[0] - p[0], dy = q[1] - p[1], c = [(p[0] + q[0]) / 2 - dy * k, (p[1] + q[1]) / 2 + dx * k], m = 1 - f; return [m * m * p[0] + 2 * m * f * c[0] + f * f * q[0], m * m * p[1] + 2 * m * f * c[1] + f * f * q[1]]; }
  const COAST = [[[.26, 1.02], [.37, .9], [.46, .79], [.58, .75], [.74, .75], [.88, .68], [1.02, .66]], [[.45, 1.02], [.52, .78], [.6, .64], [.68, .58], [.78, .66], [.86, .88], [1.02, .82]]];
  const bend = (a, v) => { for (let i = 1; i < a.length; i++) if (v <= a[i][0]) { const t = (v - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * t; } return a[a.length - 1][1]; };
  const zoomMap = (W, H) => Math.max(1.5, Math.min(4, Math.floor(Math.min(W, H * 1.6) / (tallMap(W, H) ? 195 : 380) * 2) / 2));
  function map(g, W, H, open, z) {
    const w = g.canvas.width, h = g.canvas.height, v = tallMap(W, H), at = t => spot(W, H, t).map(n => n / z), u = Math.min(w, h * (v ? .62 : 1)) / 200, im = g.createImageData(w, h), d = im.data;
    const mats = { grass: '#7ab84e', honey: '#cdb04a', custard: '#eaf2fa', clatter: '#a8a568', sand: '#efc06e', meringue: '#e8a8c8', puddle: '#8cc858' }, cols = {}; for (const k in mats) cols[k] = [dark(mats[k], .2), dark(mats[k], .08), mats[k], lite(mats[k], .2)].map(rgb); const Se = ['#2c6cb0', '#3f8fd0', '#62b4e0', '#e8fbff', '#f6e2a8', '#dcbc78'].map(rgb);
    const zones = [['custard', 62, 1.2], ['honey', 56, 1.1], ['clatter', 44, 1.15], ['sand', 66, 1.25], ['meringue', 56, 1.2], ['puddle', 50, 1.1]].map(([t, r, e]) => [t, r * u, e, ...at(t)]), isle = at('tumble');
    const wet = (x, y) => { const n = (noise(x / 13, y / 13, 5) - .5) * 13; return v ? (y / h < .45 ? -40 : x - bend(COAST[1], y / h) * w) + n : (x / w < .26 ? -40 : y - bend(COAST[0], x / w) * h) + n; };
    const kind = (X0, Y0) => { const x = X0 + (noise(X0 / 24, Y0 / 24, 21) - .5) * 64 + (noise(X0 / 7, Y0 / 7, 23) - .5) * 15, y = Y0 + (noise(X0 / 24, Y0 / 24, 22) - .5) * 64 + (noise(X0 / 7, Y0 / 7, 24) - .5) * 15; let b = 'grass', s = 1; const n = (noise(x / 15, y / 15, 1) - .5) * .5 + (noise(x / 4, y / 4, 2) - .5) * .12; for (const [t, r, e, a, c] of zones) { const q = Math.hypot((x - a) / e, (y - c) / .85) / r + n; if (q < s) { s = q; b = t; } } return b; };
    const above = [];   // the region of the dot above, for the dark line between two regions
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, e = wet(x, y), is = 33 * u * (1 + (noise(x / 9, y / 9, 7) - .5) * .5) - Math.hypot((x - isle[0]) / 1.35, (y - isle[1] + 4)); let c, q = hash(x, y, 2);
      if (e > 0 && is < 0) { const k = Math.min(e, -is); c = k < 1.5 ? Se[3] : k < 6 ? Se[2] : k > 8 && k < 9.5 && noise(x / 7, y / 7, 3) > .5 ? Se[3] : k > 34 || noise(x / 16, y / 5, 4) > .7 ? Se[0] : Se[1]; }
      else if (e > 0 && is >= 0) c = is < 2 ? Se[5] : is > 9 && noise(x / 8, y / 8, 8) > .5 ? cols.grass[2] : q > .95 ? Se[5] : Se[4];
      else if (e > -4) c = e > -1.5 ? Se[5] : Se[4];
      else { const k = kind(x, y), C = cols[k], n = noise(x / 11, y / 8, 9) + (noise(x / 3, y / 3, 6) - .5) * .3; c = n > .7 ? C[3] : n < .28 ? C[1] : C[2]; if (q < .035) c = C[0]; if (above[x] && k !== above[x]) c = C[0]; above[x] = k; if (k === 'sand' && (y + Math.sin(x / 8) * 2 | 0) % 9 === 0 && noise(x / 15, y / 7, 3) > .5) c = C[1]; }
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const rail = [], pts = (a, b) => { const o = []; for (let i = 0; i <= 120; i++) o.push(along(W, H, a, b, i / 120).map(n => n / z)); return o; }; for (const [a, b] of RAIL) rail.push([a, b, pts(a, b)]);
    for (const [a, b, p] of rail) { const on = open.includes(a) && open.includes(b), under = a === 'pip' && b === 'tumble' || a === 'tumble'; if (!on) { p.forEach((q, i) => { if (i % 6 < 2) R(g, wet(q[0], q[1]) > 0 ? '#b8dcf0' : '#8a6a4a', q[0], q[1], 2, 2); }); continue; } if (under) { p.forEach((q, i) => { if (i % 6 < 3) { R(g, '#f4fbff', q[0] - 1, q[1] - 1, 3, 3); } }); continue; }
      for (const q of p) disc(g, '#c9a878', q[0], q[1], 4, 3); let s = 0; for (let i = 1; i < p.length; i++) { s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s < 4) continue; s = 0; const r = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) + 1.57, c = Math.cos(r) * 3.4, e = Math.sin(r) * 3.4; line(g, '#6f3c24', p[i][0] - c, p[i][1] - e, p[i][0] + c, p[i][1] + e, 1.5); } for (const k of [-1, 1]) for (let i = 1; i < p.length; i++) { const r = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) + 1.57, c = Math.cos(r) * 1.7 * k, e = Math.sin(r) * 1.7 * k; line(g, k < 0 ? '#e8e4ee' : '#8f8aa0', p[i - 1][0] + c, p[i - 1][1] + e, p[i][0] + c, p[i][1] + e); } }
    const th = [], near = (x, y) => rail.some(([, , p]) => p.some((q, i) => i % 4 === 0 && Math.hypot(q[0] - x, q[1] - y + 2) < 11));
    for (let i = 0; i < w * h / 360; i++) { const x = hash(i, 51) * w, y = hash(i, 52) * h; if (wet(x, y) > -7 || near(x, y) || Object.keys(TOWN).some(t => { const [a, b] = at(t); return Math.abs(a - x) < 31 && y > b - 36 && y < b + 20; })) continue; const k = kind(x, y); if (k === 'sand' || k === 'clatter' && i % 2) { if (k === 'sand' && i % 5 === 0) th.push([mini(palm(i % 2), 'pa' + i % 2), x, y]); continue; } th.push([k === 'custard' ? mini(pine(1), 'p1') : mini(tree(k === 'honey' ? i % 2 ? '#d8842f' : '#c95a34' : k === 'meringue' ? '#f09ac0' : '#4f9a45'), k + i % 2), x, y]); }
    for (const t in TOWN) { const [x, y] = at(t); th.push([land(t, v ? 50 : 58), x, y - 3, t]); } th.sort((a, b) => a[2] - b[2]);
    for (const [c, x, y, t] of th) { if (!t) shadow(g, x + 1, y - 1, 6, 2); stand(g, c, x, y); }
    for (const t in TOWN) { const [x, y] = at(t); if (!open.includes(t)) for (const [a, b, k] of [[-20, -14, 0], [14, -24, 1], [6, -6, 2]]) { const c = mini(cloud(), 'cl'); g.globalAlpha = .93; draw(g, c, x + a - c.width / 2, y + b - c.height / 2); g.globalAlpha = 1; void k; } disc(g, '#4a2014', x, y, 5, 4); disc(g, open.includes(t) ? '#f0c04a' : '#a79a90', x, y, 4, 3); disc(g, open.includes(t) ? '#d6405e' : '#cfc6bc', x, y, 2, 2); }
  }
  // Half-size copy that keeps hard edges.
  const mini = (c, k) => store['mini' + k] ||= (() => { const o = make(c.width / 2, c.height / 2), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return finish(o, false); })();

  // ---------- title ----------
  function title(g, w, h) {
    const sky = ['#4f9fe0', '#6ab2ea', '#86c5f0', '#a4d7f5', '#c4e8f6', '#e4f4ea'], hz = Math.round(h * .74); for (let y = 0; y < hz; y++) for (let x = 0; x < w; x += 1) { const f = y / hz * 5.2, k = Math.min(5, Math.floor(f) + (f % 1 > ((x + y * 2) % 4 + .5) / 4 ? 1 : 0)); R(g, sky[k], x, y); }
    const ridge = (c, b, a, s, sd, snow) => { const r = ramp(c); for (let x = 0; x < w; x++) { const y = Math.round(hz - b + (.5 - noise(x / s, 1, sd)) * a + (noise(x / 6, 2, sd) - .5) * 5); for (let j = y; j < hz + 30; j++) { const n = noise(x / 5 + j / 9, j / 7, sd); R(g, snow && j - y < 9 + n * 9 ? (n > .5 ? '#ffffff' : '#dbe9f8') : j === y ? r[3] : n > .62 ? r[3] : n < .34 ? r[1] : r[2], x, j); } } };
    const m = Math.min(h, 230); ridge('#8fb4dc', m * .24, m * .3, 34, 3, 1); ridge('#6aa08c', m * .1, m * .16, 42, 5); for (let x = -5, i = 0; x < w + 20; x += 13, i++) stand(g, i % 4 ? tree(['#3f8a4a', '#4f9a45', '#5aa64a'][i % 3], i % 2) : pine(0, i % 3), x + hash(i, 1) * 6, hz + 2 + hash(i, 2) * 5);
    const K = { ground: '#78b54a', path: '#d9a866', fl: ['#ffe45e', '#ff8fb0', '#ffffff'] }, c = make(w, Math.max(8, h - hz)), q = c.getContext('2d'); ground(q, c.width, c.height, K, [], 0); g.drawImage(c, 0, hz);
    const ty = Math.round(h * .9); R(g, '#b08a62', 0, ty - 1, w, 7); for (let x = 0; x < w; x++) if (hash(x, 3) > .6) R(g, '#8f6c4a', x, ty + hash(x, 4) * 6); for (let x = 0; x < w; x += 7) { R(g, '#6f3c24', x, ty, 4, 5); R(g, '#8a5630', x, ty, 4, 1); } R(g, '#d8d4e0', 0, ty, w, 1); R(g, '#8f8aa0', 0, ty + 1, w, 1); return ty;
  }
  function logo() {   // a wooden sign with the name iced on it
    return spr('logo', 216, 118, g => {
      for (const x of [34, 176]) { R(g, '#6f5a50', x, 0, 2, 12); R(g, '#a89a90', x, 0, 1, 12); }
      const r = ramp('#c07a3c'); for (let k = 0; k < 4; k++) { const y = 11 + k * 25, a = [3, 0, 2, 5][k], b = [4, 2, 0, 3][k]; R(g, r[2], 3 + a, y, 210 - a - b, 24); R(g, r[3], 3 + a, y, 210 - a - b, 2); R(g, r[1], 3 + a, y + 21, 210 - a - b, 3); for (let i = 0; i < 34; i++) R(g, hash(i, k, 2) > .5 ? r[1] : lite('#c07a3c', .14), 8 + hash(i, k, 3) * 180, y + 4 + hash(i, k, 4) * 15, 6 + hash(i, k, 5) * 16, 1); R(g, r[0], 3 + a, y + 24, 210 - a - b, 1); }
      for (const x of [8, 202]) for (let k = 0; k < 4; k++) { R(g, '#5a4a52', x, 20 + k * 25, 4, 4); R(g, '#b8aeb8', x, 20 + k * 25, 2, 2); }
      const word = (s, y, sz) => { const t = make(216, 62), q = t.getContext('2d'); q.font = `700 ${sz}px Oleo, serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 108, 30); const im = q.getImageData(0, 0, 216, 62), d = im.data, on = (x, yy) => yy >= 0 && yy < 62 && d[(yy * 216 + x) * 4 + 3] > 120, top = [], o = make(216, 62), p = o.getContext('2d');
        for (let x = 0; x < 216; x++) for (let j = 0; j < 62; j++) if (on(x, j)) { const drip = 31 + Math.round(Math.sin(x / 4.3) * 3 + Math.sin(x / 2.1) * 2); R(p, !on(x, j - 1) || !on(x - 1, j) ? '#fff6e8' : j < drip ? (j === drip - 1 ? '#e0668e' : '#ff9cbc') : !on(x, j + 1) ? '#c98238' : '#f8d28c', x, j); } void top; finish(o, false); const f = make(216, 64), e = f.getContext('2d'); e.drawImage(o, 0, 2); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#4a1f1a'; e.fillRect(0, 0, 216, 64); g.drawImage(f, 1, y + 1); g.drawImage(f, 0, y + 2); g.drawImage(o, 0, y); };
      word('Cupcake', 7, 50); word('Junction', 52, 50); for (let i = 0; i < 26; i++) { const x = i % 2 ? 10 + hash(i, 1) * 14 : 190 + hash(i, 1) * 14; R(g, ['#d6405e', '#3f9fc0', '#ffd84a', '#8a5ac0'][i % 4], x, 38 + hash(i, 2) * 64, i % 3 ? 3 : 1, i % 3 ? 1 : 3); } draw(g, cake('straw', 26), 184, 84);
    });
  }

  // ---------- pictures for the page ----------
  const urls = {};
  function pic(kind, id, px) { return kind === 'ing' ? ing(id, px < 36 ? 22 : 30) : kind === 'cake' ? cake(id, px < 40 ? 22 : px > 120 ? 44 : 32) : kind === 'who' ? px < 70 ? head(id) : face(id) : catSpr(48); }
  const img = (kind, id, px, tint) => {
    const c = pic(kind, id, px), k = [kind, id, c.width, tint].join(); urls[k] ||= (() => { const o = make(c.width, c.height), g = o.getContext('2d'); if (kind === 'who') { R(g, FACE[id].bg, 0, 0, o.width, o.height); R(g, dark(FACE[id].bg, .12), 0, o.height * .7, o.width, o.height); } g.drawImage(c, 0, 0); if (tint) { g.globalCompositeOperation = 'source-in'; R(g, tint, 0, 0, o.width, o.height); } return o.toDataURL(); })();
    const n = Math.max(1, Math.round(px / c.width * 2) / 2); return `<img class="px ${kind}" src="${urls[k]}" alt="" width="${c.width * n}" height="${c.height * n}">`;
  };
  // Wooden frames and buttons: a small square that the page stretches round each box. Rings go from the outside in.
  function frame(rings, fill, cut = 1) { const n = 16, q = 6, c = make(n, n), g = c.getContext('2d'); rings.forEach((k, i) => { const [a, b] = Array.isArray(k) ? k : [k, k], m = n - i * 2, t = Math.max(0, cut - i); R(g, a, i + t, i, m - t * 2, 1); R(g, a, i, i + t, 1, m - t * 2); R(g, b, i + t, n - 1 - i, m - t * 2, 1); R(g, b, n - 1 - i, i + t, 1, m - t * 2); if (t) for (const [x, y] of [[i + 1, i + 1], [n - 2 - i, i + 1], [i + 1, n - 2 - i], [n - 2 - i, n - 2 - i]]) R(g, a, x, y); }); const k = rings.length; R(g, fill, k, k, n - k * 2, n - k * 2); const o = make(n * q, n * q), e = o.getContext('2d'); e.imageSmoothingEnabled = false; e.drawImage(c, 0, 0, n * q, n * q); return `url(${o.toDataURL()})`; }
  const css = { panel: [['#4a2014', '#c8702c', ['#f0a850', '#9a4a1e'], '#8a3f1a', ['#d8a868', '#fff0c8']], '#fbdfa4'], bar: [['#4a2014', ['#e09a4a', '#8a4a1e'], ['#c8782e', '#a85c22']], '#b9692a'], tan: [['#5c2c14', ['#fff2cc', '#c88a48'], ['#f8d594', '#dca45c']], '#f4cd8a'], cta: [['#4a1220', ['#ff9a92', '#8f1f3c'], ['#e2506a', '#b02c4c']], '#cf3a58'], inset: [['#b9793c', ['#dba866', '#ffeec0']], '#f6d192'], dark: [['#2e1024', ['#8a5a7a', '#3c1830']], '#5c2c50'], gold: [['#5c2c14', ['#fff6bc', '#c98a1c'], ['#ffe070', '#eab030']], '#ffd24a'], paper: [['#8a5630', ['#fff8e0', '#dcb878']], '#fff0cc'] };
  for (const k in css) document.documentElement.style.setProperty('--f-' + k, frame(...css[k]));
  return { ...S, S, LOOK, R, disc, draw, stand, make, hash, finish, pixelize, ramp, dark, lite, ing, cake, cat: catSpr, face, head, mouse, loco, wagon, land, text, person, tree, pine, palm, lamp, barrel, crate, bush, zoomFor, zoomMap, layout, town, puff, cloud, shadow, map, spot, along, title, logo, img };
})();
