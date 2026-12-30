/* A cut-paper kit. Everything in the game is snipped out with this at start-up, so there are no image files.
   Shapes are measured in "units" and drawn k times larger. Each one is a piece of card: slightly uneven edges,
   a pale rim where the scissors went, and a shadow on whatever lies underneath.
   Colors are either one color (a flat detail, no shadow) or a "ramp" from dark to light (a lifted piece of card). */
(function (root) {
  const LW = root.LW = root.LW || {};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const cache = {};
  function rgb(c) { return cache[c] || (cache[c] = c.length < 5 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); }
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex([0, 1, 2].map(i => p[i] + (q[i] - p[i]) * t)); };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const along = (ramp, v) => { const n = ramp.length - 1, x = Math.max(0, Math.min(n, v * n)), i = Math.min(n - 1, Math.floor(x)); return n < 1 ? ramp[0] : mix(ramp[i], ramp[i + 1], x - i); };

  /* Paper grain: specks and short fibers on a see-through tile. */
  let grainTile; const grain = () => {
    if (grainTile) return grainTile; const r = rng(77), c = grainTile = mk(256, 256), g = c.getContext('2d'), im = g.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const v = r(), d = v < .5; im.data[i * 4] = d ? 60 : 255; im.data[i * 4 + 1] = d ? 40 : 250; im.data[i * 4 + 2] = d ? 40 : 235; im.data[i * 4 + 3] = r() * 22; } g.putImageData(im, 0, 0);
    for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 3 + r() * 8; g.strokeStyle = r() < .5 ? 'rgba(70,45,45,.10)' : 'rgba(255,250,235,.16)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } return c;
  };

  class Paper {
    constructor(w, h, k, lift) { this.w = w; this.h = h; this.k = k || 5; this.lift = lift === undefined ? 1 : lift; this.c = mk(w * this.k, h * this.k); this.g = this.c.getContext('2d'); this.g.scale(this.k, this.k); this.g.lineJoin = 'round'; this.g.lineCap = 'round'; this.n = 1; this.sc = 1; }
    /* Lay one piece down. o.flat: no shadow; o.on: only over what is already there; o.rim: 0 for none; o.up: extra lift; o.a: opacity */
    lay(path, col, o) {
      const g = this.g, L = this.lift * (o.up || 1); g.save(); if (o.a !== undefined) g.globalAlpha = o.a; if (o.on) g.globalCompositeOperation = 'source-atop'; if (col === null) { g.globalCompositeOperation = 'destination-out'; col = '#000000'; o.flat = 1; }
      const flat = o.flat || o.on; if (!flat) { g.shadowColor = 'rgba(28,14,34,.5)'; g.shadowOffsetX = .35 * L * this.k; g.shadowOffsetY = .8 * L * this.k; g.shadowBlur = 1.3 * L * this.k; }
      g.fillStyle = col; g.fill(path); g.shadowColor = 'transparent'; if (!flat && o.rim !== 0) { g.strokeStyle = o.rim || mix(col, '#fff6e6', .42); g.lineWidth = (o.rw || .42 * Math.max(.7, Math.min(1.5, this.lift))) / this.sc; g.stroke(path); } g.restore(); return this;
    }
    tone(c, o, abs) { if (c === null || typeof c === 'string') { if (o.lift === undefined && !o.up) o.flat = 1; return c; } return along(c, abs && o.l !== undefined ? o.l : .62 + (o.l || 0) * .8); }
    /* a closed curve through points */
    static round(pts) { const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(pts[n - 1], pts[0]); p.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } p.closePath(); return p; }
    static flat(pts) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
    /* a round piece; o.top / o.bottom cut it straight (-1 to 1 of its height) */
    ell(cx, cy, rx, ry, ramp, o) {
      o = Object.assign({}, o); const col = this.tone(ramp, o), r = rng(this.n++ * 97), n = Math.max(10, Math.min(30, Math.round((rx + ry) * 1.1))), w = Math.min(.03, .22 / Math.max(rx, ry)) * (o.flat ? .4 : 1), pts = [], cut = o.top !== undefined || o.bottom !== undefined;
      const m = cut ? 40 : n; for (let i = 0; i < m; i++) { const a = i / m * 6.2832, q = 1 + (r() * 2 - 1) * w + (cut ? 0 : .5 * (6.2832 / m) ** 2 / 4); let y = Math.sin(a); if (o.top !== undefined) y = Math.max(o.top, y); if (o.bottom !== undefined) y = Math.min(o.bottom, y); pts.push([cx + Math.cos(a) * rx * q, cy + y * ry * q]); }
      return this.lay(cut ? Paper.flat(pts) : Paper.round(pts), col, o);
    }
    poly(pts, ramp, o) {
      o = Object.assign({}, o); const col = this.tone(ramp, o, 1), r = rng(this.n++ * 131), out = [], n = pts.length;
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = o.flat ? 1 : Math.min(8, Math.floor(d / 7) + 1); for (let j = 0; j < m; j++) { const t = j / m, z = j ? (r() * 2 - 1) * Math.min(.32, d * .02) : 0; out.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / (d || 1) * z, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / (d || 1) * z]); } }
      return this.lay(o.soft ? Paper.round(out) : Paper.flat(out), col, o);
    }
    rect(x, y, w, h, ramp, o) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ramp, o); }
    limb(x0, y0, x1, y1, r0, r1, ramp, o) { return this.path([[x0, y0], [x1, y1]], r0, r1 === undefined ? r0 : r1, ramp, o); }
    /* a ribbon through points, r0 wide at the start and r1 at the end, with rounded ends */
    path(pts, r0, r1, ramp, o) {
      o = Object.assign({}, o); const col = this.tone(ramp, o), n = pts.length - 1, P = [], seg = n > 1 ? 7 : 3; this.n++;
      for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)]; for (let j = 0; j < seg; j++) { const t = j / seg, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); P.push(n > 1 ? [f(0), f(1)] : [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t]); } } P.push(pts[n]);
      const L = [], R = [], N = P.length - 1; let a0 = 0, a1 = 0; for (let i = 0; i <= N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], an = Math.atan2(b[1] - a[1], b[0] - a[0]), q = r0 + (r1 - r0) * i / N; if (!i) a0 = an; if (i === N) a1 = an; L.push([P[i][0] + Math.sin(an) * q, P[i][1] - Math.cos(an) * q]); R.push([P[i][0] - Math.sin(an) * q, P[i][1] + Math.cos(an) * q]); }
      const p = new Path2D(); L.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.arc(P[N][0], P[N][1], Math.max(.05, r1), a1 - 1.5708, a1 + 1.5708); R.reverse().forEach(q => p.lineTo(q[0], q[1])); p.arc(P[0][0], P[0][1], Math.max(.05, r0), a0 + 1.5708, a0 + 4.7124); p.closePath(); return this.lay(p, col, o);
    }
    line(x0, y0, x1, y1, c, w) { const g = this.g; g.strokeStyle = Array.isArray(c) ? c[1] : c; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); return this; }
    curve(x0, y0, mx, my, x1, y1, c, w) { const g = this.g; g.strokeStyle = c; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); return this; }
    set(x, y, c) { const g = this.g; g.fillStyle = c; g.beginPath(); g.arc(x + .5, y + .5, .62, 0, 6.3); g.fill(); return this; }
    /* any shape, written as an SVG path */
    d(s, ramp, o) { o = Object.assign({}, o); return this.lay(new Path2D(s), this.tone(ramp, o), o); }
    /* draw something moved, resized or turned */
    at(x, y, k, a, f) { const g = this.g, was = this.sc; g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(k, k); this.sc *= k; f(this); this.sc = was; g.restore(); return this; }
    /* a cut-out letter, centered on x, y; size is its height */
    letter(ch, x, y, size, color, a, o) {
      o = o || {}; const g = this.g; g.save(); g.translate(x, y); if (a) g.rotate(a); if (o.a !== undefined) g.globalAlpha = o.a; g.font = size / .7 + 'px ' + FACE; g.textAlign = 'center'; g.fillStyle = color; if (o.lift) { g.shadowColor = 'rgba(28,14,34,.5)'; g.shadowOffsetX = .3 * this.k * o.lift; g.shadowOffsetY = .7 * this.k * o.lift; g.shadowBlur = 1.2 * this.k * o.lift; } g.fillText(ch, 0, size / 2); g.restore(); return this;
    }
    canvas(noGrain) { if (!noGrain) { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, this.c.width, this.c.height); g.restore(); } this.c.w = this.w; this.c.h = this.h; return this.c; }
  }

  /* ---- the scissor-cut alphabet: each letter is a few straight snips. Lower case is drawn as small capitals. ---- */
  const FACE = "Wordsmith, Rockwell, Georgia, serif";
  const O = '1.2,0 3,0 4.2,1.5 4.2,4.5 3,6 1.2,6 0,4.5 0,1.5 1.2,0', P = '0,6 0,0 2.8,0 3.8,1 3.8,2.6 2.8,3.6 0,3.6';
  const CUT = {
    A: '0,6 1.75,0 2.45,0 4.2,6|.7,4.1 3.5,4.1', B: '0,0 2.6,0 3.5,.8 3.5,2.1 2.6,2.9|0,2.9 2.8,2.9 3.9,3.8 3.9,5 2.8,6 0,6 0,0', C: '4,1.5 2.9,0 1.2,0 0,1.5 0,4.5 1.2,6 2.9,6 4,4.5', D: '0,0 2.4,0 4,1.6 4,4.4 2.4,6 0,6 0,0', E: '3.4,0 0,0 0,6 3.4,6|0,3 2.8,3', F: '3.4,0 0,0 0,6|0,3 2.8,3', G: '4,1.4 2.9,0 1.2,0 0,1.5 0,4.5 1.2,6 2.9,6 4.1,4.8 4.1,3.3 2.4,3.3',
    H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '1.1,0 1.1,6|0,0 2.2,0|0,6 2.2,6', J: '3,0 3,4.7 2,6 1,6 0,4.7', K: '0,0 0,6|3.7,0 0,3.7|1.3,2.6 3.9,6', L: '0,0 0,6 3.2,6', M: '0,6 0,0 2.4,3.7 4.8,0 4.8,6', N: '0,6 0,0 4,6 4,0', O, P, Q: O + '|2.6,4.1 4.4,6.5', R: P + '|1.7,3.6 3.9,6',
    S: '3.8,1.3 2.8,0 1,0 0,1 0,1.9 1,2.8 2.8,3.1 3.8,4 3.8,5 2.8,6 1,6 0,4.7', T: '0,0 4.2,0|2.1,0 2.1,6', U: '0,0 0,4.6 1.2,6 2.8,6 4,4.6 4,0', V: '0,0 1.8,6 2.4,6 4.2,0', W: '0,0 1.2,6 1.7,6 2.9,1.6 4.1,6 4.6,6 5.8,0', X: '0,0 4,6|4,0 0,6', Y: '0,0 2.1,3.2 4.2,0|2.1,3.2 2.1,6', Z: '0,0 3.8,0 0,6 3.8,6',
    0: '1.1,0 2.6,0 3.6,1.5 3.6,4.5 2.6,6 1.1,6 0,4.5 0,1.5 1.1,0', 1: '0,1.4 1.5,0 1.5,6', 2: '0,1.4 1,0 2.6,0 3.6,1 3.6,2.2 0,6 3.7,6', 3: '0,1 1,0 2.6,0 3.4,.9 3.4,2 2.5,2.9 1.2,2.9|2.5,2.9 3.7,3.9 3.7,5 2.6,6 1,6 0,4.9', 4: '3,6 3,0 0,4.2 4,4.2', 5: '3.4,0 .3,0 .1,2.6 2.5,2.6 3.6,3.6 3.6,4.9 2.5,6 1,6 0,5', 6: '3.2,.3 1.6,0 0,2.4 0,4.8 1,6 2.6,6 3.6,4.9 3.6,3.8 2.6,2.8 .3,2.8', 7: '0,0 3.6,0 1.3,6', 8: '1,2.8 .2,2 .2,1 1.1,0 2.5,0 3.4,1 3.4,2 2.6,2.8 1,2.8 0,3.8 0,5 1,6 2.6,6 3.6,5 3.6,3.8 2.6,2.8', 9: '3.3,3.2 1,3.2 0,2.2 0,1.1 1,0 2.6,0 3.6,1.2 3.6,3.6 2,6 .5,5.8',
    '!': '.4,0 .4,3.9|.4,5.5 .4,6.1', '?': '0,1.3 .9,0 2.5,0 3.4,1 3.4,2.1 1.7,3.3 1.7,4.2|1.7,5.5 1.7,6.1', '.': '.3,5.5 .3,6.1', ',': '.5,5.4 0,7', "'": '.3,0 .1,1.6', '"': '.2,0 .1,1.6|1.6,0 1.5,1.6', '-': '0,3.2 2,3.2', '+': '0,3.2 3,3.2|1.5,1.7 1.5,4.7', ':': '.3,2.2 .3,2.8|.3,5.5 .3,6.1', '/': '2.4,0 0,6', '(': '1.1,-.4 0,1.6 0,4.6 1.1,6.6', ')': '0,-.4 1.1,1.6 1.1,4.6 0,6.6', '%': '3.6,0 .4,6|0,.6 .9,.6|3.1,5.4 4,5.4', '&': '4.2,6 .6,1.8 .6,.8 1.4,0 2.2,0 2.9,.8 2.9,1.7 0,4 0,5 1,6 2.4,6 4.1,3.6', '*': '0,1 2.6,3|2.6,1 0,3|1.3,.4 1.3,3.6', '=': '0,2.3 3,2.3|0,4.3 3,4.3', '×': '0,2 2.8,5|2.8,2 0,5', ' ': '',
  };
  const ADV = {}, OUT = {};
  function snip(def, ch, small) { // strokes to flat outlines, in 1000 units to the em
    const top = small ? 545 : 700, hw = small ? 57 : 68, u = (top - hw * 2) / 6, r = rng(ch.charCodeAt(0) * 31 + (small ? 7 : 0)), turn = /[A-Za-z]/.test(ch) ? (r() - .5) * .045 : 0, polys = []; let right = 0;
    const lines = def ? def.split('|').map(s => s.split(' ').map(q => { const [x, y] = q.split(',').map(Number); right = Math.max(right, x * u + hw * 2); return [x * u + hw, top - hw - y * u]; })) : [];
    for (const L of lines) {
      const n = L.length, shut = n > 2 && L[0][0] === L[n - 1][0] && L[0][1] === L[n - 1][1], N = []; for (let i = 0; i < n - 1; i++) { const dx = L[i + 1][0] - L[i][0], dy = L[i + 1][1] - L[i][1], d = Math.hypot(dx, dy); N.push([-dy / d, dx / d]); }
      for (let i = 0; i < n - 1; i++) { const a = L[i].slice(), b = L[i + 1].slice(), [x, y] = N[i]; if (!shut && i === 0) { a[0] -= y * hw * .96; a[1] += x * hw * .96; } if (!shut && i === n - 2) { b[0] += y * hw * .96; b[1] -= x * hw * .96; } polys.push([[a[0] + x * hw, a[1] + y * hw], [b[0] + x * hw, b[1] + y * hw], [b[0] - x * hw, b[1] - y * hw], [a[0] - x * hw, a[1] - y * hw]]); }
      for (let i = shut ? 0 : 1; i < n - 1; i++) { const p = N[(i - 1 + n - 1) % (n - 1)], q = N[i], turnL = p[0] * q[1] - p[1] * q[0], s = turnL > 0 ? -1 : 1, mx = p[0] + q[0], my = p[1] + q[1], d = Math.hypot(mx, my), c = L[i]; if (d < .05) continue; const m = Math.min(1.5, 2 / d) * hw; polys.push([c, [c[0] + p[0] * hw * s, c[1] + p[1] * hw * s], [c[0] + mx / d * m * s, c[1] + my / d * m * s], [c[0] + q[0] * hw * s, c[1] + q[1] * hw * s]]); }
    }
    const cx = right / 2, cy = top / 2, co = Math.cos(turn), si = Math.sin(turn); OUT[ch] = polys.map(p => { let q = p.map(([x, y]) => [Math.round(cx + (x - cx) * co - (y - cy) * si) + 28, Math.round(cy + (x - cx) * si + (y - cy) * co)]), a = 0; q.forEach((v, i) => { const w = q[(i + 1) % q.length]; a += v[0] * w[1] - w[0] * v[1]; }); return a > 0 ? q.reverse() : q; });
    ADV[ch] = def ? Math.round(right) + 56 : 250;
  }
  for (const ch in CUT) { snip(CUT[ch], ch); if (/[A-Z]/.test(ch)) snip(CUT[ch], ch.toLowerCase(), 1); }
  const FONT = { h: 7, width(s) { let w = 0; for (const ch of String(s)) w += ADV[ch] || 420; return w / 100; } }; // at scale 1 a capital is 7 units tall

  /* Write on a canvas; y is the top of a capital. o: color, edge (outline color), scale, align ('c','r') */
  function text(g, s, x, y, o) {
    o = o || {}; const k = o.scale || 1; g.font = 10 * k + 'px ' + FACE; g.textAlign = o.align === 'c' ? 'center' : o.align === 'r' ? 'right' : 'left'; g.lineJoin = 'round'; s = String(s);
    if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.ew || 2.2 + k * .5; g.strokeText(s, x + .25, y + 7 * k + .5); g.strokeText(s, x, y + 7 * k); } g.fillStyle = o.color || '#fff'; g.fillText(s, x, y + 7 * k);
  }

  /* The alphabet as a real font for buttons and headings, built in memory: a small TrueType file. */
  function installFont() {
    if (!root.FontFace) return Promise.resolve();
    const chars = Object.keys(ADV).sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0)), glyphs = [{ w: 420, d: new Uint8Array(0) }]; let most = 0, many = 0;
    const b16 = (a, v) => a.push(v >> 8 & 255, v & 255), b32 = (a, v) => { b16(a, v >>> 16); b16(a, v & 65535); };
    for (const ch of chars) {
      const cs = OUT[ch], a = [];
      if (cs.length) {
        const all = cs.flat(), X = all.map(p => p[0]), Y = all.map(p => p[1]); most = Math.max(most, all.length); many = Math.max(many, cs.length);
        b16(a, cs.length); b16(a, Math.min(...X) & 65535); b16(a, Math.min(...Y) & 65535); b16(a, Math.max(...X) & 65535); b16(a, Math.max(...Y) & 65535);
        let e = -1; cs.forEach(c => { e += c.length; b16(a, e); }); b16(a, 0); all.forEach((q, i) => a.push(i ? 1 : 65)); let p = 0; X.forEach(v => { b16(a, v - p & 65535); p = v; }); p = 0; Y.forEach(v => { b16(a, v - p & 65535); p = v; }); while (a.length % 4) a.push(0);
      }
      glyphs.push({ w: ADV[ch], d: Uint8Array.from(a) });
    }
    const T = {}, n = glyphs.length; let a;
    const loca = []; let off = 0; const glyf = []; glyphs.forEach(q => { b32(loca, off); glyf.push(...q.d); off += q.d.length; }); b32(loca, off); T.glyf = glyf; T.loca = loca;
    a = []; b32(a, 0x10000); b32(a, 0x10000); b32(a, 0); b32(a, 0x5F0F3CF5); b16(a, 3); b16(a, 1000); b32(a, 0); b32(a, 0); b32(a, 0); b32(a, 0); b16(a, 0); b16(a, -200 & 65535); b16(a, 800); b16(a, 800); b16(a, 0); b16(a, 8); b16(a, 2); b16(a, 1); b16(a, 0); T.head = a;
    a = []; b32(a, 0x10000); b16(a, 800); b16(a, -200 & 65535); b16(a, 0); b16(a, 800); b16(a, 0); b16(a, 0); b16(a, 800); b16(a, 1); for (let i = 0; i < 7; i++) b16(a, 0); b16(a, n); T.hhea = a;
    a = []; b32(a, 0x10000); b16(a, n); b16(a, most + 4); b16(a, many + 2); b16(a, 0); b16(a, 0); b16(a, 2); for (let i = 0; i < 8; i++) b16(a, 0); T.maxp = a;
    a = []; glyphs.forEach(q => { b16(a, q.w); b16(a, 0); }); T.hmtx = a;
    const segs = chars.map((c, i) => [c.charCodeAt(0), i + 1]).concat([[65535, 0]]), sc = segs.length, es = Math.floor(Math.log2(sc)), sr = 2 * Math.pow(2, es);
    a = []; b16(a, 4); b16(a, 16 + sc * 8); b16(a, 0); b16(a, sc * 2); b16(a, sr); b16(a, es); b16(a, sc * 2 - sr); segs.forEach(s => b16(a, s[0])); b16(a, 0); segs.forEach(s => b16(a, s[0])); segs.forEach(s => b16(a, s[1] ? s[1] - s[0] & 65535 : 1)); segs.forEach(() => b16(a, 0));
    const cm = []; b16(cm, 0); b16(cm, 1); b16(cm, 3); b16(cm, 1); b32(cm, 12); T.cmap = cm.concat(a);
    const nm = 'Wordsmith', nr = []; b16(nr, 0); b16(nr, 4); b16(nr, 54); [1, 2, 4, 6].forEach(id => { b16(nr, 3); b16(nr, 1); b16(nr, 0x409); b16(nr, id); b16(nr, nm.length * 2); b16(nr, 0); }); for (const c of nm) b16(nr, c.charCodeAt(0)); T.name = nr;
    a = []; b32(a, 0x30000); for (let i = 0; i < 7; i++) b32(a, 0); T.post = a;
    a = []; b16(a, 4); b16(a, 500); b16(a, 400); b16(a, 5); b16(a, 0); for (let i = 0; i < 10; i++) b16(a, 100); b16(a, 0); for (let i = 0; i < 10; i++) a.push(0); for (let i = 0; i < 4; i++) b32(a, 0); a.push(76, 87, 32, 32); b16(a, 64); b16(a, 32); b16(a, 215); b16(a, 800); b16(a, -200 & 65535); b16(a, 0); b16(a, 800); b16(a, 200); b32(a, 1); b32(a, 0); b16(a, 545); b16(a, 700); b16(a, 0); b16(a, 32); b16(a, 1); T['OS/2'] = a;
    const tags = Object.keys(T).sort(), out = [], e = Math.floor(Math.log2(tags.length)); b32(out, 0x10000); b16(out, tags.length); b16(out, 16 * 2 ** e); b16(out, e); b16(out, tags.length * 16 - 16 * 2 ** e);
    let at = 12 + tags.length * 16; const body = [];
    const sum = d => { let s = 0; for (let i = 0; i < d.length; i += 4) s = s + ((d[i] << 24 | (d[i + 1] || 0) << 16 | (d[i + 2] || 0) << 8 | (d[i + 3] || 0)) >>> 0) >>> 0; return s; };
    tags.forEach(t => { const d = T[t]; for (const c of t) out.push(c.charCodeAt(0)); b32(out, sum(d)); b32(out, at); b32(out, d.length); for (const v of d) body.push(v); at += d.length; while (at % 4) { body.push(0); at++; } });
    const face = new FontFace('Wordsmith', Uint8Array.from(out.concat(body)).buffer);
    return face.load().then(f => document.fonts.add(f)).catch(() => { /* headings fall back to a plain font */ });
  }

  LW.Paper = Paper; LW.paper = { mk, rgb, hex, mix, rng, along, text, grain, FONT, FACE, installFont };
})(typeof window === 'undefined' ? globalThis : window);
