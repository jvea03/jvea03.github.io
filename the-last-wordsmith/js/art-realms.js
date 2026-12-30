/* Backdrops for each realm, small icons, and the letter tiles. All cut paper. */
(function (root) {
  const LW = root.LW = root.LW || {}, A = LW.ART, R = A.R, { mk, rng, mix, text, FACE } = LW.paper, Paper = LW.Paper;
  const FLOOR = .8; LW.FLOOR = FLOOR; // the ground line, as a part of the height
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', INK = '#2c2230';

  /* The page of the book that the scene stands on */
  const page = (p, W, H, base, ink, a, words, size) => {
    const g = p.g, z = size || 9; g.fillStyle = base; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; g.fillStyle = ink; g.font = z + 'px Georgia, serif'; g.textAlign = 'left'; const w = words.split(' '); let i = 0;
    for (let y = z * 1.4; y < H; y += z * 1.72) { let x = -6 - (i % 3) * 5; while (x < W) { const s = w[i++ % w.length]; g.fillText(s, x, y); x += g.measureText(s).width + z * .32; } } g.restore();
    const e = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .4, W / 2, H * .45, Math.max(W, H) * .75); e.addColorStop(0, 'rgba(60,30,20,0)'); e.addColorStop(1, 'rgba(60,30,20,.28)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
  };
  /* A strip of card across the whole width with a rolling (or jagged) top edge */
  const strip = (p, W, H, y, col, amp, seed, o) => { o = o || {}; const r = rng(seed), pts = [], n = Math.max(3, Math.round(W / (o.step || 46))), z = r() * 6; for (let i = -1; i <= n + 1; i++) pts.push([i * W / n, y - Math.sin(i * 1.3 + z) * amp - (o.jag ? (i % 2 ? amp : 0) : 0) - r() * amp * .4]); if (o.jag) { p.poly(pts.concat([[W + 60, H + 12], [-60, H + 12]]), [col, col], o); return; } const q = new Path2D(); q.moveTo(-40, H + 12); q.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) q.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); q.lineTo(W + 60, H + 12); q.closePath(); p.lay(q, col, o); };
  const card = c => [c, c];
  const string = (p, x, y) => p.line(x, -2, x, y, 'rgba(90,64,48,.8)', .5);
  /* A tree: trunk with two branches, and a crown of three leaves of card */
  const tree = (p, x, gy, h, w, trunk, leaf, o) => { const t = gy - h; p.poly([[x - w * .17, gy + 5], [x - w * .1, t + h * .45], [x - w * .34, t + h * .26], [x - w * .28, t + h * .23], [x - w * .03, t + h * .36], [x, t + h * .1], [x + w * .07, t + h * .36], [x + w * .3, t + h * .2], [x + w * .36, t + h * .24], [x + w * .11, t + h * .46], [x + w * .19, gy + 5]], card(trunk)); if (o && o.sleep) { const y = t + h * .62; p.curve(x - w * .09, y, x - w * .05, y + 2, x - w * .01, y, INK, .8); p.curve(x + w * .04, y, x + w * .08, y + 2, x + w * .12, y, INK, .8); } [[-.34, .2, .42, .13], [.36, .17, .42, .13], [0, .08, .55, .15]].forEach(([a, b, c, d], i) => p.ell(x + a * w, t + b * h, c * w, Math.min(d * h, c * w * .8), card(i === 2 ? mix(leaf, '#fff4c8', .12) : leaf))); };
  const tuft = (p, x, y, k, c) => p.poly([[x - 5 * k, y], [x - 4 * k, y - 7 * k], [x - 1.6 * k, y - 2 * k], [x + .4 * k, y - 10 * k], [x + 2.2 * k, y - 2 * k], [x + 5 * k, y - 6 * k], [x + 5 * k, y]], card(c));
  const crystal = (p, x, y, h, w, lean, c) => { const L = mix(c, '#ffffff', .42); p.poly([[x - w, y], [x - w * .8 + lean * .6, y - h * .72], [x + lean, y - h], [x + w * .8 + lean * .6, y - h * .66], [x + w, y]], card(c)); p.poly([[x - w, y], [x - w * .8 + lean * .6, y - h * .72], [x + lean, y - h], [x - w * .05, y]], L); };
  const star = (p, x, y, r, c) => { const q = []; for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, d = i % 2 ? r * .45 : r; q.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } p.poly(q, card(c)); };

  const PAINT = {
    whisperwood(p, W, H, g) {
      page(p, W, H, '#f0e2c0', '#8a7458', .42, 'once there was a wood where every tree could talk and all night long they told each other stories until somebody mixed up the words and now the trees grow teapots'); const tw = Math.max(34, Math.min(W * .2, H * .36)), r = rng(5);
      string(p, W * .53, H * .1); p.ell(W * .53, H * .2, H * .1, H * .1, card('#f2bf4e'));
      strip(p, W, H, g * .8, '#c2d3a6', 9, 3); for (const f of [.16, .36, .66, .86]) tree(p, W * f, g * .94, g * (.66 + r() * .12), tw * .72, '#8c7c58', '#a5c48e'); strip(p, W, H, g * .92, '#93b678', 7, 8); for (const f of [.27, .78]) tree(p, W * f, g, g * .84, tw * .86, '#75624a', '#76a26a', { sleep: 1 });
      strip(p, W, H, g * .99, '#6b9d5c', 5, 12); tree(p, W * .015, g + 6, g * 1.02, tw * 1.25, '#58432f', '#3f7d5c', { sleep: 1 }); tree(p, W * .99, g + 6, g * 1.04, tw * 1.25, '#58432f', '#3f7d5c');
      strip(p, W, H, g + 4, '#4f8a56', 3, 15); p.poly([[W * .04, H + 6], [W * .26, g + 7], [W * .76, g + 7], [W * .97, H + 6]], card('#dcb67c')); for (let x = 4; x < W; x += 13 + r() * 9) tuft(p, x, H + 2, .8 + r() * .35, '#2f6b48');
    },
    caverns(p, W, H, g) {
      page(p, W, H, '#353062', '#b8b4ee', .3, 'say your name into the dark and wait for it to come back older than it left echo echo echo the walls remember every song and sing none of them'); const r = rng(23), C = ['#6c80dc', '#c8549c', '#38a4ac'];
      strip(p, W, H, g * .52, '#46407c', 12, 4, { jag: 1, step: 26 }); for (let x = 8; x < W; x += 24 + r() * 20) crystal(p, x, g * .74, 20 + r() * 26, 4 + r() * 3, (r() - .5) * 14, mix(C[Math.floor(r() * 3)], '#46407c', .45)); strip(p, W, H, g * .74, '#3a3468', 8, 9, { jag: 1, step: 30 });
      const roof = (c, h, st, seed) => { const q = rng(seed), pts = [[-10, -10]]; for (let x = -10; x < W + 20; x += st) pts.push([x, 4 + q() * 5], [x + st * .5, h * (.5 + q() * .6)]); pts.push([W + 20, 4], [W + 20, -10]); p.poly(pts, card(c)); }; roof('#544c8c', H * .34, 30, 6); roof('#2a2450', H * .22, 21, 2);
      [[.3, .3, 1], [.7, .24, 0], [.52, .4, 2]].forEach(([x, y, c], i) => { string(p, W * x, g * y); p.poly([[W * x, g * y], [W * x + 6, g * y + 8], [W * x, g * y + 18], [W * x - 6, g * y + 8]], card(C[c])); p.letter('ECH'[i], W * x, g * y + 9, 6, '#ffffff'); });
      strip(p, W, H, g, '#6a6098', 3, 14); [[.04, 52, 8, 7, 0], [.11, 32, 6, -6, 1], [.97, 60, 9, -8, 2], [.89, 34, 6, 6, 0]].forEach(q => crystal(p, W * q[0], g + 7, q[1] * H / 180, q[2], q[3], C[q[4]])); strip(p, W, H, g + 5, '#837ab0', 2, 18);
      p.ell(W * .47, H * .955, W * .15, H * .03, card('#38a4ac')); p.ell(W * .45, H * .95, W * .08, H * .012, '#90ecdc'); for (let x = 0; x < W; x += 24 + r() * 26) p.poly([[x - 9, H + 3], [x - 5, H - 6 - r() * 4], [x + 4, H - 8 - r() * 4], [x + 10, H + 3]], card('#443c72'));
    },
    library(p, W, H, g) {
      page(p, W, H, '#e6cfa4', '#7c5a40', .36, 'please return all books by the date stamped inside the cover the librarian is watching the librarian has always been watching quiet please no running no whispering no forgetting'); const r = rng(37), B = ['#a83a40', '#35688f', '#4a8453', '#cf9a35', '#76509b', '#b86a38', '#33898a', '#e0cba0'];
      const shelf = (x, w, dim) => { const m = c => mix(c, '#c8a880', dim); p.rect(x, -8, w, g + 12, card(m('#7c4a30'))); for (let y = 5; y < g - 8; y += 27) { p.rect(x + 3, y, w - 6, 21, m('#4c2a22'), { flat: 1 }); let q = x + 5; while (q < x + w - 8) { const bw = 3 + r() * 4, bh = 12 + r() * 6.5; if (r() < .12) { q += 5; continue; } const c = m(B[Math.floor(r() * 8)]); p.poly([[q, y + 21 - bh], [q + bw, y + 21 - bh + (r() - .5)], [q + bw, y + 21], [q, y + 21]], card(c), { up: .5 }); if (bw > 4) p.rect(q + 1, y + 25 - bh, bw - 2, 1.4, m('#f4cc54'), { flat: 1 }); q += bw + .4; } p.rect(x + 1.5, y + 21, w - 3, 3.4, card(m('#a0693f')), { up: .6 }); } };
      const cx = W * .5, ww = Math.min(H * .2, W * .2), wy = g * .34; for (let x = -8; x < W; x += 60) if (Math.abs(x + 28 - cx) > ww + 10) shelf(x, 56, .38);
      const arch = (k, c) => { const z = ww + k, q = new Path2D(); q.moveTo(cx - z, wy + ww * 1.7 + k); q.lineTo(cx - z, wy); q.arc(cx, wy, z, 3.1416, 0); q.lineTo(cx + z, wy + ww * 1.7 + k); q.closePath(); p.lay(q, c, {}); }; arch(6, '#9a6240'); arch(0, '#6f9cc4'); p.ell(cx + ww * .35, wy - ww * .3, ww * .24, ww * .24, card('#fff4cc')); star(p, cx - ww * .4, wy - ww * .2, 3.4, '#fff4cc'); star(p, cx - ww * .1, wy + ww * .4, 2.6, '#fff4cc'); p.rect(cx - 1.4, wy - ww, 2.8, ww * 2.7, card('#9a6240')); p.rect(cx - ww, wy + ww * .55, ww * 2, 2.8, card('#9a6240'));
      [[-1, .78], [1, .78]].forEach(([d, y]) => { const x = cx + d * (ww + 18); string(p, x, g * y - 22); p.rect(x - 5, g * y - 2, 10, 3, card('#cf9a35')); p.rect(x - 2, g * y - 13, 4, 11, card('#fff4dc')); p.d(`M${x} ${g * y - 23}q5 6 0 10q-5 -4 0 -10Z`, card('#ffb93c')); });
      shelf(-16, 50, 0); shelf(W - 34, 50, 0); p.poly([[W - 54, g + 6], [W - 51, g + 6], [W - 36, -4], [W - 39, -4]], card('#d8a868')); p.poly([[W - 43, g + 6], [W - 40, g + 6], [W - 25, -4], [W - 28, -4]], card('#d8a868')); for (let i = 1; i < 9; i++) { const y = g + 6 - i * g / 8.6, x = W - 53 + (g + 6 - y) / (g + 10) * 15; p.poly([[x, y], [x + 12, y], [x + 12, y + 2.4], [x, y + 2.4]], card('#d8a868'), { up: .6 }); }
      p.rect(-10, g, W + 20, H, card('#8a5638')); for (let y = g + 9; y < H; y += 9) p.line(0, y, W, y, '#6c402a', .6); p.poly([[W * .08, H + 5], [W * .2, g + 6], [W * .82, g + 6], [W * .94, H + 5]], card('#a83a48')); p.poly([[W * .12, H + 5], [W * .225, g + 9], [W * .795, g + 9], [W * .9, H + 5]], card('#c4525a'), { up: .4 });
      [[.06, 1], [.93, .99]].forEach(([x, y], i) => { for (let k = 0; k < 3 + i; k++) p.rect(W * x - 9 + (k % 2) * 3, H * y - 4 - k * 4.6, 19, 4.6, card(B[(k * 3 + i) % 7]), { up: .5 }); });
    },
    kingdom(p, W, H, g) {
      page(p, W, H, '#f6c98c', '#a8603c', .34, 'long live the king long live the king of what was his name it was on the coins it was on the banners it was here a moment ago long live the king'); const r = rng(41);
      p.ell(W * .4, g * .6, H * .25, H * .25, card('#f7b05c')); p.ell(W * .4, g * .6, H * .16, H * .16, card('#fde3a0')); [[.12, .16, 30], [.66, .12, 40], [.9, .3, 26], [.34, .28, 22]].forEach(([x, y, w]) => { string(p, W * x, g * y); const q = W * x, z = g * y + 5; p.d(`M${q - w} ${z}q0 -6 ${w * .4} -6q${w * .2} -8 ${w * .7} -5q${w * .5} -3 ${w * .6} 5q${w * .3} 0 ${w * .3} 6Z`, card('#fff0dc')); });
      const tower = (x, w, h, c, cut) => { const y = g - h, pts = [[x, g + 10], [x, y]]; if (cut) { for (let i = 0; i <= 5; i++) pts.push([x + w * i / 5, y + (i % 2 ? 12 : 0) + r() * 12]); } else for (let i = 0; i < 7; i++) pts.push([x + w * i / 7, y - (i % 2 ? 0 : 6)], [x + w * (i + 1) / 7, y - (i % 2 ? 0 : 6)]); pts.push([x + w, g + 10]); p.poly(pts, card(c)); for (let i = 0; i < 3; i++) if (cut) p.rect(x + r() * w, y - 5 - r() * 22, 3 + r() * 3, 3 + r() * 3, card(c), { up: .6 }); for (let z = y + 24; z < g - 14; z += 24) p.d(`M${x + w / 2 - 2.5} ${z + 9}v-6q2.5 -5 5 0v6Z`, r() < .4 ? '#ffd870' : mix(c, '#2c1430', .5)); };
      [[.01, 28, .56, 0], [.2, 18, .44, 1], [.46, 32, .7, 1], [.62, 20, .48, 0], [.76, 24, .6, 1]].forEach(q => tower(W * q[0], q[1], H * q[2], '#c4746c', q[3])); strip(p, W, H, g * .86, '#a85a64', 3, 7, { jag: 1, step: 12 });
      tower(-6, 34, H * .74, '#7c4058', 1); tower(W - 32, 38, H * .68, '#7c4058', 0); [[14, .3], [W - 14, .36]].forEach(([x, y]) => { p.poly([[x - 9, g * y], [x + 9, g * y], [x + 9, g * y + 38], [x, g * y + 30], [x - 9, g * y + 38]], card('#c23a40')); p.ell(x, g * y + 13, 5.4, 5.4, card('#f8e0b8')); }); // the crests are blank
      p.rect(-10, g, W + 20, H, card('#8c5c62')); for (let y = g + 2, k = 0; y < H + 4; y += 8, k++) for (let x = -14 - (k % 2) * 11; x < W + 12; x += 22) p.rect(x + .6, y + .6, 20.6, 6.8, card(mix('#c08a7c', '#8a5a62', r() * .7 + (y - g) / (H - g) * .3)), { up: .45 }); [[.06, 1.02, 14], [.94, 1.02, 16], [.62, 1.04, 11]].forEach(q => p.poly([[W * q[0] - q[2], H * q[1]], [W * q[0] - q[2] * .6, H * q[1] - q[2] * .9], [W * q[0] + q[2] * .3, H * q[1] - q[2] * 1.1], [W * q[0] + q[2], H * q[1]]], card('#7c4e58')));
    },
    silent(p, W, H, g) {
      page(p, W, H, '#1f1c40', '#a49ce0', .2, 'shh'); const r = rng(53);
      [['#28244f', .42], ['#322d60', .3], ['#3d3773', .18]].forEach(([c, k]) => { const pts = [], n = 22; for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = 1 + r() * .14; pts.push([W * .52 + Math.cos(a) * d * H * k * 1.7, g * .44 + Math.sin(a) * d * H * k]); } p.poly(pts, card(c)); });
      for (let i = 0; i < 30; i++) p.letter(ABC[Math.floor(r() * 26)], r() * W, r() * g * .86, 5 + r() * 6, mix('#3d3773', '#b0a4f0', r() * .7), (r() - .5) * 1.4, { lift: .8 }); for (let i = 0; i < 9; i++) star(p, r() * W, r() * g * .6, 1.6 + r() * 1.6, '#e8e0ff');
      const isle = (x, y, w) => { string(p, x, y); p.poly([[x - w, y], [x + w, y], [x + w * .55, y + w * .5], [x + 2, y + w], [x - w * .5, y + w * .45]], card('#5c5290')); p.poly([[x - w - 2, y + 2], [x - w, y - 3], [x + w, y - 3], [x + w + 2, y + 2]], card('#c4b8e4')); }; isle(W * .13, g * .44, 19); p.letter('?', W * .13, g * .44 - 11, 13, '#e8e0ff', .1, { lift: 1 }); isle(W * .85, g * .34, 23); p.rect(W * .85 - 7, g * .34 - 16, 14, 14, card('#e8e0f4')); p.poly([[W * .85 - 11, g * .34 - 15], [W * .85, g * .34 - 27], [W * .85 + 11, g * .34 - 15]], card('#8878c0')); p.rect(W * .85 - 2.5, g * .34 - 9, 5, 7, '#3d3773');
      strip(p, W, H, g - 2, '#8f86ba', 2, 4, { step: 30 }); strip(p, W, H, g + 2, '#f2ecdf', 1.6, 6, { step: 22 }); for (let y = g + 9; y < H + 6; y += 7) { p.line(0, y + 2.6, W, y + 2.6, '#a8b4dc', .4); let x = W * .1; const end = W * (.4 + r() * .5); while (x < end) { const w = 4 + r() * 13; p.line(x, y, x + w, y, mix('#4a4272', '#f2ecdf', x > end * .6 ? .65 : .1), 1.1); x += w + 4; } } p.line(W * .07, g + 3, W * .07, H, '#d86c84', .6);
    },
    hollow(p, W, H, g) { // the Scrambler's lair: a hole torn through the book itself
      page(p, W, H, '#8c6c70', '#3c2030', .4, 'eht dne eht nde the edn blorptastic eht ned teh end eht dne'); const r = rng(67), cx = W * .56, cy = g * .5;
      ['#74505c', '#5e3a4c', '#48283e', '#331a30', '#1f0e20', '#0c050e'].forEach((c, j) => { const k = [.92, .74, .58, .44, .32, .21][j], pts = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = (i % 2 ? 1.12 : .94) + r() * .12; pts.push([cx + Math.cos(a) * d * H * k * 1.25, cy + Math.sin(a) * d * H * k]); } p.poly(pts, card(c), { rim: mix(c, '#f0dcd4', .5) }); });
      for (let i = 0; i < 34; i++) { const a = i * .55, d = H * (.24 + i * .015); p.letter(ABC[(i * 7) % 26], cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d, 5 + i * .14, mix('#e07898', '#7c4058', (i % 3) * .3), a, { lift: .8 }); }
      strip(p, W, H, g - 5, '#6c4654', 5, 5, { jag: 1, step: 19 }); strip(p, W, H, g + 1, '#ead9cc', 2, 9, { step: 26 }); for (let y = g + 9; y < H + 4; y += 7) { let x = r() * 14; while (x < W) { const w = 4 + r() * 13; if (r() < .7) p.line(x, y, x + w, y, '#b89c9c', 1); x += w + 4; } } [[.1, .97, .3], [.9, .98, -.2], [.74, .87, .1], [.3, .86, -.3]].forEach(([x, y, a]) => p.at(W * x, H * y, 1, a, p => { p.poly([[-11, -7], [9, -8], [11, 6], [-9, 8]], card('#fff4e6')); [-3, 0, 3].forEach(z => p.line(-6, z, 6, z, '#a88c8c', .8)); })); for (let i = 0; i < 12; i++) p.ell(r() * W, g + 7 + r() * (H - g), 1 + r() * 5, .7 + r() * 1.2, '#48283e', { flat: 1 });
    },
  };
  /* Backdrops are kept once drawn: W, H in units, k pixels to a unit. */
  const cache = {};
  LW.backdrop = function (id, W, H, k) {
    W = Math.ceil(W); H = Math.ceil(H); k = Math.max(1, Math.round((k || 3) * 4) / 4); const key = [id, W, H, k].join(); if (cache[key]) return cache[key];
    const ks = Object.keys(cache); if (ks.length > 4) delete cache[ks[0]];
    const p = new Paper(W, H, k, 1.8); PAINT[id](p, W, H, Math.round(H * FLOOR)); return cache[key] = p.canvas();
  };

  /* ---- icons, 16 x 16 units ---- */
  const I = {}, G = R.gold, S = R.steel;
  const ic = (id, f) => { I[id] = f; };
  ic('battle', p => { p.limb(3, 13, 13, 3, 1.3, .9, S); p.limb(13, 13, 3, 3, 1.3, .9, S); p.limb(2, 10, 6, 14, .8, .8, G); p.limb(14, 10, 10, 14, .8, .8, G); });
  ic('elite', p => { p.ell(8, 7, 6, 6, R.bone); p.rect(5, 11, 7, 3, R.bone); p.ell(5.6, 7, 1.7, 1.7, INK); p.ell(10.4, 7, 1.7, 1.7, INK); p.set(8, 10, INK); [6, 8, 10].forEach(x => p.set(x, 13, INK)); p.poly([[3, 3], [4, 0], [8, 2], [12, 0], [13, 3]], G); });
  ic('guard', p => { p.limb(4, 15, 4, 1, .8, .8, R.bark); p.poly([[5, 1], [14, 4], [5, 9]], R.red); });
  ic('boss', p => { p.poly([[2, 13], [1, 4], [5, 8], [8, 2], [11, 8], [15, 4], [14, 13]], G); p.rect(2, 12, 13, 2, G); p.ell(8, 10, 1.2, 1.2, R.red); });
  ic('treasure', p => { p.ell(8, 6, 7, 5, R.rust, { bottom: .3 }); p.rect(1, 7, 14, 7, R.rust); p.rect(1, 7, 14, 1, G); p.rect(2, 3, 2, 11, G); p.rect(12, 3, 2, 11, G); p.rect(7, 6, 3, 4, G); p.set(8, 8, INK); });
  ic('merchant', p => { p.ell(8, 8, 7, 7, R.pink); p.ell(8, 8, 4.6, 4.6, R.violet); p.ell(8, 8, 2.4, 2.4, R.pink); p.limb(2, 14, 14, 14, 1, 1, R.leaf); });
  ic('shrine', p => { p.ell(8, 5, 4.6, 4.6, R.ghost); p.path([[11, 6], [10, 11], [5, 14]], 2.4, .8, R.ghost); });
  ic('puzzle', p => { p.rect(1, 1, 14, 14, R.paper); p.letter('?', 8, 8, 10, '#a83038', .08, { lift: .5 }); });
  ic('word', p => { p.poly([[8, 0], [10, 6], [16, 8], [10, 10], [8, 16], [6, 10], [0, 8], [6, 6]], ['#1f7a80', '#3cc0b0', '#98f0d8', '#f0fffa']); });
  ic('secret', p => { p.ell(8, 8, 7, 4.6, ['#5c4696', '#b8a0ec', '#ffffff']); p.ell(8, 8, 3, 3, R.violet[1]); p.ell(8, 8, 1.3, 1.3, INK); p.set(7, 7, '#ffffff'); });
  ic('hit', p => { p.limb(4, 12, 13, 3, 1.4, 1, S); p.limb(2, 9, 7, 14, 1, 1, G); p.limb(4, 12, 2, 14, 1, 1, R.leather); });
  ic('multi', p => { p.limb(2, 11, 9, 2, 1, .8, S); p.limb(6, 14, 14, 5, 1, .8, S); p.limb(1, 9, 4, 12, .8, .8, G); p.limb(5, 12, 8, 15, .8, .8, G); });
  ic('heavy', p => { p.limb(3, 14, 9, 7, 1.2, 1.2, R.bark); p.poly([[6, 3], [11, 0], [16, 7], [11, 10]], R.red); });
  ic('charge', p => { p.poly([[6, 1], [11, 1], [9, 10], [7, 10]], R.red); p.ell(8, 13, 1.6, 1.6, R.red); });
  ic('rest', p => { [3, 8, 13].forEach(x => p.ell(x, 9, 1.6, 1.6, R.rock)); });
  ic('shield', p => { p.poly([[2, 2], [8, 0], [14, 2], [13, 9], [8, 15], [3, 9]], R.blue); p.line(8, 1, 8, 13, G[3]); p.line(3, 6, 13, 6, G[3]); }); I.guardmove = I.shield; I.block = I.shield;
  ic('mend', p => { p.rect(6, 1, 4, 14, ['#2f7a3c', '#58c060', '#b4f0a0']); p.rect(1, 6, 14, 4, ['#2f7a3c', '#58c060', '#b4f0a0']); }); I.regen = I.mend;
  ic('poison', p => { p.ell(8, 10, 5, 5, R.moss); p.poly([[8, 0], [12, 8], [4, 8]], R.moss); p.set(6, 9, '#f4ffc8'); });
  ic('muffle', p => { p.poly([[1, 6], [5, 6], [9, 2], [9, 14], [5, 10], [1, 10]], R.violet); p.line(11, 5, 15, 11, R.red[3]); p.line(15, 5, 11, 11, R.red[3]); });
  ic('frost', p => { [[8, 1, 8, 15], [2, 4, 14, 12], [14, 4, 2, 12]].forEach(q => p.limb(...q, .8, .8, ['#7cc8ea', '#e4fbff'])); }); I.freeze = I.frost; I.frozen = I.frost;
  ic('curse', p => { p.ell(8, 8, 6, 6, R.shade); p.ell(8, 8, 4, 2.4, ['#ff8ce0', '#ffe0f8']); p.ell(8, 8, 1, 2, INK); });
  ic('erase', p => { p.poly([[1, 10], [9, 2], [15, 7], [7, 15]], R.pink); p.poly([[1, 10], [4, 7], [10, 12], [7, 15]], R.paper); });
  ic('swap', p => { p.limb(2, 5, 11, 5, .9, .9, R.teal); p.poly([[10, 1], [15, 5], [10, 9]], R.teal); p.limb(5, 11, 14, 11, .9, .9, G); p.poly([[6, 7], [1, 11], [6, 15]], G); }); ic('fresh', p => { p.rect(1, 4, 11, 11, R.paper); p.rect(1, 13, 11, 2, G); p.line(4, 7, 8, 7, INK); p.line(6, 7, 6, 11, INK); p.rect(10, 0, 3, 9, R.teal); p.rect(7, 3, 9, 3, R.teal); }); I.shuffle = I.fresh; ic('map', p => { p.poly([[1, 3], [5, 1], [10, 3], [15, 1], [15, 13], [10, 15], [5, 13], [1, 15]], R.paper); p.line(5, 2, 5, 12, R.paper[0]); p.line(10, 3, 10, 14, R.paper[0]); p.line(3, 11, 7, 8, R.red[2]); p.line(7, 8, 9, 10, R.red[2]); p.ell(12, 6, 1.6, 1.6, R.red); });
  ic('call', p => { p.poly([[1, 6], [13, 1], [13, 14], [1, 10]], G); p.rect(3, 10, 3, 5, R.bark); });
  ic('edict', p => { p.rect(3, 1, 10, 13, R.paper); [4, 7, 10].forEach(y => p.line(5, y, 10, y, INK)); p.ell(11, 13, 2.4, 2.4, R.red); });
  ic('seal', p => { p.path([[4, 8], [4, 3], [8, 1], [12, 3], [12, 8]], 1, 1, S); p.rect(2, 7, 12, 8, G); p.ell(8, 10, 1.2, 1.2, INK); p.rect(8, 10, 1, 4, INK); });
  ic('borrow', p => { p.ell(8, 7, 6, 7, R.bone); p.ell(5.6, 6, 1.6, 1.2, INK); p.ell(10.4, 6, 1.6, 1.2, INK); p.path([[5, 10], [8, 12], [11, 10]], .7, .7, INK); });
  ic('burn', p => { p.ell(8, 10, 5, 5, ['#b5341a', '#f0752a', '#ffc04a']); p.poly([[8, 0], [13, 9], [3, 9]], ['#b5341a', '#f0752a', '#ffc04a']); p.ell(8, 12, 2.4, 2.6, '#fff0b0'); }); I.fire = I.burn;
  ic('weaken', p => { p.poly([[4, 1], [12, 1], [12, 8], [15, 8], [8, 15], [1, 8], [4, 8]], R.violet); }); ic('mark', p => { p.ell(8, 8, 7, 7, R.red); p.ell(8, 8, 5, 5, R.bone); p.ell(8, 8, 2.4, 2.4, R.red); });
  ic('barrier', p => { p.ell(8, 8, 7, 7, ['#1f7a80', '#3cc0b0', '#98f0d8']); p.ell(8, 8, 5, 5, '#123c48'); p.ell(6, 5, 2, 1.2, '#f0fffa'); }); ic('focus', p => { p.poly([[8, 1], [15, 9], [11, 9], [11, 15], [5, 15], [5, 9], [1, 9]], G); }); ic('luck', p => { [[5, 5], [11, 5], [5, 10], [11, 10]].forEach(q => p.ell(q[0], q[1], 3, 3, R.moss)); p.path([[8, 8], [10, 15]], .8, .8, R.moss[1]); }); ic('reflect', p => { p.ell(8, 7, 5.4, 6.4, G); p.ell(8, 7, 3.8, 4.8, ['#64a0d8', '#e4fbff']); p.rect(7, 13, 3, 3, G); }); ic('revive', p => { p.ell(5, 5, 3.6, 3.6, R.pink); p.ell(11, 5, 3.6, 3.6, R.pink); p.poly([[1, 6], [15, 6], [8, 15]], R.pink); }); I.heart = I.revive;
  ic('potion', p => { p.rect(6, 1, 5, 3, R.bark); p.rect(6, 4, 5, 3, ['#acdcf4', '#ffffff']); p.ell(8, 10, 5.6, 5.4, R.red); p.ell(6, 8, 1.4, 1.4, '#ffffff'); }); ic('charm', p => { p.path([[3, 2], [8, 7], [13, 2]], .7, .7, G); p.poly([[8, 5], [13, 9], [8, 15], [3, 9]], R.blue); p.set(7, 8, '#ffffff'); });
  ic('blank', p => { p.rect(1, 1, 14, 14, R.violet); p.poly([[8, 3], [9.6, 7], [13, 8], [9.6, 9.6], [8, 13], [6.4, 9.6], [3, 8], [6.4, 7]], '#fff2a8'); });
  ic('scroll', p => { p.rect(3, 3, 10, 10, R.paper); p.ell(8, 3, 6.4, 2, R.paper); p.ell(8, 13, 6.4, 2, R.paper); [6, 8, 10].forEach(y => p.line(5, y, 11, y, R.paper[0])); });
  ic('coin', p => { p.ell(8, 8, 6.4, 6.8, G); p.ell(8, 8, 4, 4.6, G, { l: -.2 }); p.rect(7, 5, 2, 7, G[4]); }); ic('quill', p => { p.poly([[4, 11], [3, 6], [8, 1], [14, 1], [13, 7], [8, 12]], ['#2a7c78', '#4cac98', '#90dcc0', '#dcfff0']); p.limb(2, 15, 12, 3, .6, .6, R.bone); }); ic('book', p => { p.poly([[1, 3], [8, 5], [15, 3], [15, 13], [8, 15], [1, 13]], R.leather); p.poly([[2, 2], [8, 4], [8, 13], [2, 11]], R.paper); p.poly([[14, 2], [8, 4], [8, 13], [14, 11]], R.paper); p.line(8, 4, 8, 13, R.paper[0]); }); ic('bag', p => { p.ell(8, 10, 6.4, 5.4, R.leather); p.rect(5, 3, 6, 4, R.leather); p.rect(4, 6, 8, 1, G); });
  ic('hint', p => { p.ell(8, 6, 5.4, 5.4, ['#d07820', '#ffc04a', '#fff2a8']); p.rect(6, 11, 5, 4, S); }); ic('gear', p => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.limb(8, 8, 8 + Math.cos(a) * 6.4, 8 + Math.sin(a) * 6.4, 1.3, 1.3, S); } p.ell(8, 8, 4.8, 4.8, S); p.ell(8, 8, 2, 2, INK); }); ic('star', p => { p.poly([[8, 0], [10.4, 5.4], [16, 6], [11.6, 10], [13, 16], [8, 12.6], [3, 16], [4.4, 10], [0, 6], [5.6, 5.4]], G); }); ic('lock', I.seal); ic('page', p => { p.poly([[3, 1], [11, 1], [14, 4], [13, 15], [2, 14]], R.paper); p.letter('O', 7, 6, 5, R.red[2]); p.line(5, 11, 11, 11, INK); p.line(5, 13, 10, 13, INK); });
  // equipment
  const staff = (ramp, top) => p => { p.limb(3, 15, 11, 5, .9, .9, R.bark); top(p, ramp); };
  ic('twig', p => { p.limb(3, 15, 12, 2, 1, .8, R.bark); p.limb(8, 8, 13, 8, .8, .5, R.bark); p.ell(13, 7, 2, 1.4, R.moss); }); ic('short', staff(0, p => { p.rect(9, 1, 6, 5, R.paper); p.line(10, 3, 13, 3, INK); })); ic('ember', staff(0, p => { p.ell(12, 4, 3.6, 3.8, ['#b5341a', '#f0752a', '#ffc04a', '#fff0b0']); })); ic('exclaim', p => { p.poly([[6, 0], [11, 0], [9.6, 10], [7.4, 10]], R.pink); p.ell(8.5, 13.4, 1.8, 1.8, R.pink); }); ic('epic', p => { p.limb(2, 15, 9, 7, .9, .9, R.bark); p.rect(6, 1, 9, 9, R.leather); p.rect(7, 2, 7, 6, R.paper); [3, 5].forEach(y => p.line(8, y, 12, y, INK)); });
  const cloak = (ramp, x) => p => { p.poly([[5, 1], [11, 1], [15, 15], [1, 15]], ramp); p.rect(5, 1, 7, 2, G); if (x) x(p); };
  ic('patch', cloak(R.teal, p => { p.rect(5, 6, 4, 4, R.leaf); p.rect(9, 11, 3, 3, R.pink); })); ic('jacket', cloak(R.leather, p => { p.rect(6, 6, 5, 4, G); })); ic('thorn', cloak(R.moss, p => { [[3, 8], [12, 7], [2, 13], [14, 12], [8, 6]].forEach(q => p.limb(q[0], q[1], q[0] + 1, q[1] - 2, .7, .4, R.bone[4])); })); ic('binder', cloak(R.violet, p => { [5, 8, 11].forEach(y => p.line(6, y, 10, y, G[3])); }));
  ic('none', p => { p.ell(8, 8, 6, 6, R.leaf); [[6, 6], [10, 6], [6, 10], [10, 10]].forEach(q => p.set(q[0], q[1], INK)); }); ic('comma', p => { p.ell(9, 5, 4, 4, G); p.path([[12, 6], [10, 11], [5, 15]], 2, .7, G); }); ic('heartgear', p => { p.ell(5, 5, 3.6, 3.6, R.blue); p.ell(11, 5, 3.6, 3.6, R.blue); p.poly([[1, 6], [15, 6], [8, 15]], R.blue); }); ic('nib', p => { p.poly([[8, 15], [3, 6], [5, 1], [11, 1], [13, 6]], G); p.line(8, 14, 8, 7, INK); p.ell(8, 6, 1, 1, INK); }); ic('tongue', p => { p.path([[4, 2], [6, 8], [10, 12]], 3, 3.4, S); p.line(5, 3, 9, 10, S[0]); });
  // upgrades
  I.health = I.heart; I.power = I.quill; I.spell = I.word; I.defense = I.jacket; I.fortune = I.luck; I.healing = I.mend;
  const icons = {};
  LW.icon = function (id) { if (icons[id]) return icons[id]; const p = new Paper(19, 19, 6, .7); p.g.translate(1.5, 1); (I[id] || I.puzzle)(p); return icons[id] = p.canvas(); };
  LW.ICONS = I;

  /* ---- letter tiles: a square of card, 24 x 26 units. Special ones are cut from other paper and carry a sticker. ---- */
  const TILE = { // card, letter, sticker
    plain: ['#fff7e4', '#9c2b2f'], heal: ['#c9ecb4', '#1f6a34', '#3f9a4c'], gold: ['#ffd65a', '#8a3c10', '#fff3b0'], shield: ['#bcdcf6', '#1f4a84', '#3c7cc0'], charge: ['#d8c4ff', '#4a2494', '#ffe25c'],
    wild: ['#ffb4d4', '#8c1f5c', '#fff4fa'], legend: ['#ff9a4c', '#fff8dc', '#ffe25c'], frozen: ['#d4f0fb', '#2f6f9c', '#ffffff'], cursed: ['#4a2a5c', '#ffc4ee', '#2a1238'], off: ['#2c2648', '#4c4470'],
  };
  LW.TILE_COLORS = TILE; const TK = 7;
  LW.tile = t => { const c = mk(1, 1); LW.drawTile(c, t); return c; };
  LW.drawTile = function (c, t) {
    const kind = t.off ? 'off' : t.sp || 'plain', [col, ink, tag] = TILE[kind], p = new Paper(24, 26, TK, .8), id = t.id || 1, r = rng(id * 7919), j = () => (r() - .5) * .9;
    if (kind === 'off') { const g = p.g; g.setLineDash([2, 2]); g.strokeStyle = ink; g.lineWidth = .8; g.strokeRect(3, 3, 18, 19); g.setLineDash([]); [[6, 7, 17, 10], [17, 10, 7, 13], [7, 13, 18, 17]].forEach(q => p.line(...q, ink, 1.4)); }
    else p.at(12, 12, 1, (r() - .5) * .07, p => {
      const w = 10.4; if (kind === 'legend') { const q = []; for (let i = 0; i < 40; i++) { const s = Math.floor(i / 10), f = (i % 10) / 10 * 2 - 1, o = i % 2 ? 9.4 : 11; q.push(s === 0 ? [f * 10.4, -o] : s === 1 ? [o, f * 10.4] : s === 2 ? [-f * 10.4, o] : [-o, -f * 10.4]); } p.poly(q, card(col)); } else p.poly([[-w + j(), -w + j()], [w + j(), -w + j()], [w + j(), w + j()], [-w + j(), w + j()]], card(kind === 'plain' && id % 4 === 2 ? '#f6e0ae' : col));
      if (kind === 'gold') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; p.poly([[0, 0], [Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a + .3) * 9, Math.sin(a + .3) * 9]], '#ffe690'); } }
      if (kind === 'frozen') { p.poly([[-w, w], [-w + 3, w + 3.4], [-w + 6, w]], '#ffffff'); p.poly([[2, w], [4.6, w + 3], [8, w]], '#ffffff'); p.poly([[-w, -w], [-3, -w], [-w, -2]], '#ffffff', { lift: 1 }); p.line(4, 9, 9, 3, '#ffffff', .8); p.line(6, 9.6, 9.6, 5.6, '#ffffff', .8); }
      const free = kind === 'wild' && !t.as; if (free) { star(p, 0, .5, 8.4, tag); p.ell(0, .6, 2.4, 2.4, '#e0609c'); } else p.letter((t.as || t.ch).toUpperCase(), 0, kind === 'cursed' ? 1.4 : .2, 12.6, ink, 0, { lift: kind === 'plain' ? .25 : .4 });
      if (kind === 'heal') { p.d('M-10.5 -5.500Q-9 -11 -3 -10.500Q-4 -5 -10.5 -5.500Z', card(tag)); p.line(-9.5, -6.2, -4, -9.6, '#c9ecb4', .5); } if (kind === 'shield') p.poly([[-10.6, -10.4], [-6.8, -11.4], [-3, -10.4], [-3.6, -6], [-6.8, -3.8], [-10, -6]], card(tag)); if (kind === 'charge') p.poly([[-8, -11.4], [-4, -11.4], [-6, -8], [-3.4, -8], [-9, -2.4], [-7.6, -6.6], [-10.4, -6.6]], card(tag)); if (kind === 'legend') star(p, -7.6, -7.4, 4, tag); if (kind === 'wild' && t.as) star(p, -7.8, -7.8, 3.6, tag);
      if (kind === 'cursed' && t.n) { p.ell(7, -7, 4.8, 4.8, card(t.n < 2 ? '#d8344c' : tag)); p.letter(String(t.n), 7, -7, 5.4, '#ffffff'); } else if (LW.words && LW.words.isRare(t.ch) && !free) { p.ell(6, 8, .9, .9, ink); p.ell(8.4, 8, .9, .9, ink); }
    });
    const s = p.canvas(kind === 'off'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0);
  };
})(typeof window === 'undefined' ? globalThis : window);
