// The pop-up book stage (Grandma's Cottage) and every effect that flies about on it.
// World space: 1600 wide, floor at y = FLOOR. The scenery runs from -300 to 1900 so wide screens have no gaps.
(function (root) {
  const B = root.FTB = root.FTB || {}, art = B.art, INK = art.INK, FLOOR = 812, FONT = 'Georgia, "Times New Roman", serif';
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const STORY = ['Once upon a time, two very disagreeable individuals met in the', 'woods. There was meant to be a basket, a bonnet and a lesson about talking', 'to strangers. There was not meant to be an uppercut. The narrator would like it'];
  let sky, page, res = 1;

  function words(x, t, px, py, size, fill, o) {
    o = o || {}; x.font = (o.italic ? 'italic ' : '') + `${o.weight || 900} ${size}px ${FONT}`; x.textAlign = o.align || 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    if (o.edge) { x.lineWidth = o.edge + 12; x.strokeStyle = art.PAPER; x.strokeText(t, px, py); } if (o.ink) { x.lineWidth = o.ink; x.strokeStyle = o.inkColour || INK; x.strokeText(t, px, py); } x.fillStyle = fill; x.fillText(t, px, py);
  }
  function star(x, px, py, r, fill, rot, w) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + (rot || 0), q = i % 2 ? r * .48 : r; x[i ? 'lineTo' : 'moveTo'](px + q * Math.cos(a), py + q * Math.sin(a)); } x.closePath(); x.fillStyle = fill; x.fill(); if (w !== 0) { x.lineWidth = w || 4.5; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(); } }
  function burst(x, px, py, a, b, n, seed) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i * Math.PI / n + seed, q = i % 2 ? b : a * (1 + .22 * Math.sin(i * 2.7 + seed * 9)); x[i ? 'lineTo' : 'moveTo'](px + q * 1.1 * Math.cos(t), py + q * Math.sin(t)); } x.closePath(); }

  function prepare(scale) {
    bakeWind(Math.max(.6, Math.min(1.5, scale)));
    res = scale;
    sky = art.canvas(2200 * scale, 900 * scale); let x = sky.getContext('2d'); x.scale(scale, scale); x.translate(300, 0);
    let g = x.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, '#f2836b'); g.addColorStop(.5, '#f9b978'); g.addColorStop(1, '#fde3a8'); x.fillStyle = g; x.fillRect(-300, 0, 2200, 900);
    for (let i = 0; i < 60; i++) { const a = rnd(-300, 1900), b = rnd(40, 640), r = rnd(60, 200), q = x.createRadialGradient(a, b, 0, a, b, r), c = i % 3 ? '255,240,205' : '225,95,85'; q.addColorStop(0, `rgba(${c},.16)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(a - r * 2, b - r, r * 4, r * 2); }
    x.fillStyle = 'rgba(255,240,192,.35)'; x.beginPath(); x.arc(1180, 300, 195, 0, 7); x.fill(); x.fillStyle = '#fff0c0'; x.beginPath(); x.arc(1180, 300, 150, 0, 7); x.fill();
    x.fillStyle = x.createPattern(art.grain(), 'repeat'); x.fillRect(-300, 0, 2200, 900);
    page = art.canvas(2200 * scale, 260 * scale); x = page.getContext('2d'); x.scale(scale, scale); x.translate(300, -640);
    const edge = () => { x.beginPath(); x.moveTo(-320, 676); x.bezierCurveTo(100, 650, 600, 662, 800, 690); x.bezierCurveTo(1000, 662, 1500, 650, 1920, 676); };
    edge(); x.lineTo(1920, 900); x.lineTo(-320, 900); x.closePath(); g = x.createLinearGradient(0, 660, 0, 900); g.addColorStop(0, '#e9cfa0'); g.addColorStop(.35, '#fbeccb'); g.addColorStop(1, '#fff6e0'); x.fillStyle = g; x.fill();
    x.fillStyle = 'rgba(138,95,74,.4)'; x.textAlign = 'center'; STORY.forEach((t, i) => { x.font = `700 ${29 + i * 7}px ${FONT}`; const w = x.measureText(t).width, want = 1330 + i * 170; x.save(); x.translate(800, 742 + i * 56); x.scale(want / w, 1); x.fillText(t, 0, 0); x.restore(); });
    x.beginPath(); x.moveTo(740, 668); x.lineTo(690, 900); x.lineTo(910, 900); x.lineTo(860, 668); x.closePath(); g = x.createLinearGradient(700, 0, 900, 0); g.addColorStop(0, 'rgba(122,74,58,0)'); g.addColorStop(.5, 'rgba(122,74,58,.5)'); g.addColorStop(1, 'rgba(122,74,58,0)'); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fill(); x.fillStyle = x.createPattern(art.grain(), 'repeat'); x.fillRect(-320, 640, 2240, 260); x.restore();
    edge(); x.lineWidth = 6; x.strokeStyle = '#fff8e6'; x.stroke();
    flatten('far', ['hills', 'far'], [-310, 270, 2220, 420]); flatten('cottage', ['cottage'], [290, 190, 465, 480]); flatten('near', ['near'], [-310, 180, 2220, 530]); flatten('cloud', ['cloud'], [-110, -70, 225, 112]);
    flatten('page', ['grass'], [-300, 630, 2200, 270], g => g.drawImage(page, -300, 640, 2200, 260)); page = null;
  }
  const gran = { mood: 'watch', t: 0, hop: 0 };
  // Scenery is flattened (shadow, cream edge, picture) into one image per depth while loading. Live shadows are far too slow.
  const flat = {};
  function flatten(name, list, box, first) {
    const c = art.canvas(box[2] * res, box[3] * res), g = c.getContext('2d'); g.scale(res, res); g.translate(-box[0], -box[1]); if (first) first(g);
    for (const n of list) { g.save(); g.shadowColor = 'rgba(42,24,48,.3)'; g.shadowOffsetX = 5 * res; g.shadowOffsetY = 6 * res; art.stamp(g, 'set.' + n, 'edge'); g.restore(); art.stamp(g, 'set.' + n, 'top'); art.free('set.' + n); } flat[name] = { c, box };
  }
  function layer(x, name, dx) { const f = flat[name], b = f.box; x.drawImage(f.c, b[0] + (dx || 0), b[1], b[2], b[3]); }
  function back(x, cam, clock) {                                   // cam: how far the view has slid from the middle; far layers slide less
    x.fillStyle = '#f2836b'; x.fillRect(-900, -1500, 3400, 1501); x.drawImage(sky, -300 + cam * .5, 0, 2200, 900);
    for (const [cx, cy, s, k] of [[300, 235, 1, 0], [1390, 225, .8, 2], [640, 190, .6, 4], [-120, 210, .8, 1], [1760, 240, .9, 3]]) { const sway = Math.sin(clock * .012 + k) * 9; x.strokeStyle = 'rgba(122,74,58,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + cam * .42, -600); x.lineTo(cx + sway + cam * .42, cy - 20); x.stroke(); x.save(); x.translate(cx + sway + cam * .42, cy); x.scale(s, s); layer(x, 'cloud'); x.restore(); }
    layer(x, 'far', cam * .28); layer(x, 'cottage', cam * .14);
    // Grandma, enjoying the show
    x.save(); x.translate(520 + cam * .14, 384); x.beginPath(); x.rect(-41, -60, 82, 86); x.clip(); const bob = gran.mood === 'cheer' ? -Math.abs(Math.sin(clock * .2)) * 9 : gran.mood === 'gasp' ? -4 : Math.sin(clock * .05) * 2; x.translate(-8, 14 + bob); x.scale(.92, .92); art.stamp(x, 'gran.' + gran.mood, 'top'); x.restore();
    x.save(); x.translate(548 + cam * .14, 392 + (gran.mood === 'gasp' ? -7 : 0)); art.stamp(x, 'gran.corn', 'top'); x.restore();
    x.fillStyle = '#a8633e'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.rect(461 + cam * .14, 418, 120, 12); x.fill(); x.stroke();
    if (gran.t > 0 && --gran.t === 0) gran.mood = 'watch';
    layer(x, 'near', cam * .06); layer(x, 'page');
  }
  const mood = (m, t) => { if (gran.mood !== 'cheer' || m === 'cheer') { gran.mood = m; gran.t = t; } };

  // ---------- effects ----------
  let fx = [];
  const add = o => { fx.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, rot: 0, spin: 0 }, o)); if (fx.length > 140) fx.shift(); };
  const FX = {
    clear() { fx = []; }, count: () => fx.length,
    step() { for (const f of fx) { f.t++; f.x += f.vx; f.y += f.vy; f.vy += f.g; f.rot += f.spin; if (f.k === 'dust') { f.vx *= .9; } } fx = fx.filter(f => f.t < f.life); },
    hit(e) {
      const y = FLOOR + e.y; add({ k: 'burst', x: e.x, y, r: (e.big ? 50 + e.big * 23 : 40) * B.SIZE, life: e.big ? 12 : 8, seed: rnd(0, 6) });
      for (let i = 0; i < (e.big ? 7 : 3); i++) add({ k: 'star', x: e.x, y, vx: rnd(-9, 9), vy: rnd(-13, -3), g: .55, r: rnd(9, e.big ? 22 : 14), c: pick(['#ffd84a', '#ff8a5a', '#fff4c8']), life: rnd(28, 46), spin: rnd(-.2, .2) });
      if (e.word && e.big) FX.word({ text: e.word, x: e.x, y: e.wy || y - 200, size: e.big > 1 ? 88 : 64, rot: rnd(-.1, .08), life: 36, c: e.big > 1 ? '#ffd84a' : '#fff4e0' });
    },
    word(o) { fx = fx.filter(f => f.k !== 'word'); add(Object.assign({ k: 'word' }, o)); },      // one at a time, so they never pile up
    say(text, x, size, c) { add({ k: 'word', text, x: Math.min(1250, Math.max(350, x)), y: 340, size, rot: -.05, life: 44, c }); },
    block(e) { add({ k: 'shield', x: e.x, y: FLOOR + e.y, life: 16, r: e.big ? 84 : 60 }); for (let i = 0; i < 3; i++) add({ k: 'star', x: e.x, y: FLOOR + e.y, vx: rnd(-6, 6), vy: rnd(-8, -2), g: .5, r: rnd(7, 11), c: '#bfeaf0', life: 20, spin: .1 }); },
    leaf(x, y, vx) { add({ k: 'leaf', x, y: FLOOR + y, vx: vx * rnd(.3, .7), vy: rnd(-2.5, 1), g: .06, r: rnd(9, 15), rot: rnd(0, 6), spin: rnd(-.3, .3), c: pick(['#e0813a', '#c9502f', '#8fae4a', '#e9b25e']), life: rnd(26, 46) }); },
    broke(e) { add({ k: 'word', text: 'GUARD BREAK!', x: Math.min(1250, Math.max(350, e.x)), y: 320, size: 70, rot: -.06, life: 56, c: '#8fd8ea' }); for (let i = 0; i < 9; i++) add({ k: 'scrap', x: e.x, y: FLOOR + e.y, vx: rnd(-9, 9), vy: rnd(-12, 0), g: .5, r: rnd(8, 18), c: pick(['#8fd8ea', '#e4f3f4', '#fff']), life: 44, spin: rnd(-.3, .3) }); },
    dust(x, n, wide) { for (let i = 0; i < n; i++) add({ k: 'dust', x: x + rnd(-wide, wide), y: FLOOR + rnd(-4, 8), vx: rnd(-4, 4), vy: rnd(-1.4, -.3), r: rnd(12, 26), life: rnd(18, 30) }); },
    poof(x, y, kind) { FX.dust(x, 3, 14); const c = { apple: '#e4475a', pie: '#eab766', jam: '#c2264e', cupcake: '#f4c6d8', baguette: '#e9b25e' }[kind]; if (c) for (let i = 0; i < 5; i++) add({ k: 'scrap', x, y: FLOOR + y, vx: rnd(-5, 5), vy: rnd(-8, -2), g: .5, r: rnd(5, 11), c, life: 26, spin: rnd(-.3, .3) }); },
    wind(x, y, dir) { for (let i = 0; i < 2; i++) add({ k: 'wind', x: x + dir * rnd(60, 150), y: FLOOR + y + rnd(-110, 100), vx: dir * rnd(12, 19), life: rnd(10, 16), r: rnd(40, 100), dir }); },
    suck(x, y, dir) { for (let i = 0; i < 2; i++) { const far = rnd(260, 620); add({ k: 'wind', x: x + dir * far, y: FLOOR + y + rnd(-130, 150) * far / 500, vx: -dir * rnd(15, 22), life: Math.round(far / 26), r: rnd(40, 100), dir: -dir }); } },
    confetti() { for (let i = 0; i < 46; i++) add({ k: 'scrap', x: rnd(100, 1500), y: rnd(-120, 120), vx: rnd(-1.5, 1.5), vy: rnd(2, 5), g: .03, r: rnd(7, 14), c: pick(['#ffd84a', '#ef4a4a', '#5fbf6a', '#7a5ad0', '#fff4e0', '#8fd8ea']), life: rnd(120, 190), spin: rnd(-.12, .12) }); },
    bricks(x, n, tall) { for (let i = 0; i < n; i++) add({ k: 'brick', x: x + rnd(-40, 40), y: FLOOR - rnd(10, tall || 200), vx: rnd(-8, 8), vy: rnd(-11, -2), g: .7, r: rnd(.5, .85), life: rnd(26, 42), rot: rnd(0, 6), spin: rnd(-.25, .25) }); },
    shell(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'scrap', x: x + rnd(-40, 40), y: FLOOR + y + rnd(-30, 30), vx: rnd(-8, 8), vy: rnd(-12, -3), g: .55, r: rnd(7, 15), c: pick(['#fdf0d9', '#fff8ea', '#e8cfae', '#ffc93c']), life: rnd(34, 54), spin: rnd(-.3, .3) }); },
    crumbs(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'scrap', x: x + rnd(-16, 16), y: FLOOR + y + rnd(-16, 16), vx: rnd(-7, 7), vy: rnd(-10, -2), g: .6, r: rnd(5, 11), c: pick(['#d58a3f', '#b8702f', '#8a4a22', '#fffdf3']), life: rnd(24, 42), spin: rnd(-.3, .3) }); },
    icing(x, n) { for (let i = 0; i < n; i++) add({ k: 'scrap', x: x + rnd(-90, 60), y: FLOOR - rnd(4, 60), vx: rnd(-4, 5), vy: rnd(-8, -2), g: .6, r: rnd(5, 10), c: pick(['#fffdf3', '#ffd0e0', '#ff9ec0']), life: rnd(18, 32), spin: rnd(-.2, .2) }); },
    bubbles(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'bubble', x: x + rnd(-46, 46), y: FLOOR + y + rnd(-10, 60), vx: rnd(-.7, .7), vy: rnd(-2.6, -1), r: rnd(6, 13), life: rnd(26, 44) }); },
    glass(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'shard', x: x + rnd(-70, 70), y: FLOOR + y + rnd(-90, 90), vx: rnd(-10, 10), vy: rnd(-13, -2), g: .6, r: rnd(12, 30), rot: rnd(0, 6), spin: rnd(-.2, .2), life: rnd(34, 54), c: pick(['#a8e0e4', '#e4f8f8', '#7fbccb']) }); },
    sparkle(x, y, n, wide) { for (let i = 0; i < n; i++) add({ k: 'star', x: x + rnd(-wide, wide), y: FLOOR + y + rnd(-wide, wide), vx: rnd(-2, 2), vy: rnd(-3, 1), g: .06, r: rnd(6, 13), c: pick(['#ffd84a', '#fff4c8', '#8fd8ea', '#ff9ec0', '#8fe0b8']), life: rnd(16, 30), spin: rnd(-.15, .15) }); },
    mash(x, y, n, cs) { for (let i = 0; i < n; i++) add({ k: 'scrap', x: x + rnd(-30, 30), y: FLOOR + y + rnd(-20, 10), vx: rnd(-9, 9), vy: rnd(-11, -2), g: .6, r: rnd(6, 15), c: pick(cs), life: rnd(24, 42), spin: rnd(-.3, .3) }); },
    drip(x, y) { add({ k: 'drip', x, y: FLOOR + y, vy: 2, g: .5, r: rnd(5, 8), life: 26 }); },
    feather(x, y) { add({ k: 'feather', x, y, vx: rnd(-.6, .6), vy: 1.1, life: 520, rot: rnd(-.6, .6), seed: rnd(0, 6) }); },
    stalk(x, ry, big) { add({ k: 'stalk', x, y: FLOOR, h: ry * 2, life: big ? 62 : 44, flip: Math.random() < .5 ? -1 : 1 }); FX.dust(x, big ? 6 : 3, 50); FX.mash(x, -16, big ? 8 : 4, ['#8a5f3c', '#74ad62', '#c98a4a']); },
    mum(x, y) { fx = fx.filter(f => f.k !== 'mum'); add({ k: 'mum', x, y: FLOOR + y, from: y, life: 74 }); FX.dust(x, 12, 190); },
    // Porridge. n: 0 a cold lump, 1 a golden wave, 2 nothing but steam.
    serve(x, y, dir, n) {
      const cs = [['#f3deb0', '#d9b878', '#fff3d6'], ['#ffd84a', '#ffb43c', '#fff4c8'], ['#ff8a5a', '#e4475a', '#fff4e0']][n];
      if (n === 1) add({ k: 'slosh', x, y: FLOOR, dir, life: 20 }); if (n === 2) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; add({ k: 'steam', x: x + Math.cos(a) * 50, y: FLOOR + y + Math.sin(a) * 60, vx: Math.cos(a) * rnd(5, 9), vy: Math.sin(a) * rnd(3, 6) - 1.5, r: rnd(24, 44), life: rnd(22, 36) }); }
      for (let i = 0; i < [7, 14, 6][n]; i++) add({ k: 'blob', x: x + dir * rnd(40, 90), y: FLOOR + y + rnd(-16, 16), vx: dir * rnd(4, [11, 17, 8][n]), vy: rnd(-9, 1), g: .7, r: rnd(6, [15, 13, 9][n]), c: pick(cs), life: rnd(20, 34) });
    },
    steam(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'steam', x: x + rnd(-24, 24), y: FLOOR + y, vx: rnd(-.6, .6), vy: rnd(-3, -1.6), r: rnd(9, 17), life: rnd(20, 34) }); },
    draw(x, when) {               // 'under' the fighters, 'mid' between them, 'over' them
      for (const f of fx) {
        const q = f.t / f.life; if ((f.k === 'dust' || f.k === 'stalk' ? 'under' : f.k === 'burst' ? 'mid' : 'over') !== when) continue;
        x.save(); x.lineJoin = 'round';
        if (f.k === 'burst') { const s = Math.min(1, .45 + f.t * .16) * (q > .6 ? 1 - (q - .6) * 1.6 : 1), r = f.r * s; burst(x, f.x, f.y, r * 1.5, r * .86, 12, f.seed); x.lineWidth = 16; x.strokeStyle = art.PAPER; x.stroke(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.fillStyle = '#fff4c8'; x.fill(); burst(x, f.x, f.y, r * 1.02, r * .56, 11, f.seed + 1); x.fillStyle = '#ffb43c'; x.fill(); }
        else if (f.k === 'stalk') { const up = Math.min(1, f.t / 4), left = f.life - f.t; stalk(x, f.x, f.h * (up < 1 ? up : 1 + Math.sin(f.t * .7) * .05 * Math.max(0, 1 - f.t / 20)) * Math.min(1, left / 9), 0, f.flip); }
        else if (f.k === 'mum') { const down = Math.min(1, f.t / 4), up = Math.max(0, f.t - 44), y = f.from + (-100 * B.SIZE - f.from) * down - up * up * 1.3; x.translate(f.x, FLOOR + y); const q = f.t < 14 ? 1 - Math.sin(f.t / 14 * Math.PI) * .09 : 1; x.translate(0, 100 * B.SIZE); x.scale(B.SIZE * (2 - q), B.SIZE * q); x.translate(0, -100); art.stamp(x, 'shot.foot'); }
        else if (f.k === 'star') { x.globalAlpha = q > .75 ? (1 - q) * 4 : 1; star(x, f.x, f.y, f.r, f.c, f.rot, 4); }
        else if (f.k === 'word') { const s = f.t < 6 ? 1.7 - f.t * .13 : 1 + Math.sin(f.t * .5) * .012; x.globalAlpha = q > .8 ? (1 - q) * 5 : Math.min(1, f.t / 3); const v = FX.view, hw = Math.min(f.text.length * f.size * .42 + 20, v ? (v[1] - v[0]) / 2 : 1e4); x.translate(v ? Math.min(v[1] - hw, Math.max(v[0] + hw, f.x)) : f.x, f.y); x.rotate(f.rot); x.scale(s, s); words(x, f.text, 0, 0, f.size, f.c, { ink: 20, edge: 20 }); words(x, f.text, 0, 0, f.size, f.c); }
        else if (f.k === 'dust') { x.globalAlpha = Math.min(1, (1 - q) * 2); x.beginPath(); x.ellipse(f.x, f.y, f.r * (.7 + q * .5), f.r * (.5 + q * .35), 0, 0, 7); x.fillStyle = '#fff4e0'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
        else if (f.k === 'shield') { x.globalAlpha = 1 - q; const r = f.r * (.7 + q * .5); x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5; x[i ? 'lineTo' : 'moveTo'](f.x + Math.cos(a) * r * .8, f.y + Math.sin(a) * r); } x.closePath(); x.fillStyle = 'rgba(191,234,240,.65)'; x.fill(); x.lineWidth = 15; x.strokeStyle = INK; x.stroke(); x.lineWidth = 7; x.strokeStyle = '#8fd8ea'; x.stroke(); }
        else if (f.k === 'scrap') { x.globalAlpha = q > .8 ? (1 - q) * 5 : 1; x.translate(f.x, f.y); x.rotate(f.rot); x.scale(1, .5 + Math.abs(Math.sin(f.t * .13 + f.r)) * .5); x.fillStyle = f.c; x.fillRect(-f.r, -f.r * .6, f.r * 2, f.r * 1.2); }
        else if (f.k === 'bubble') { x.globalAlpha = Math.min(1, (1 - q) * 2.5); x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fillStyle = '#8fd14a'; x.fill(); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(f.x - f.r * .3, f.y - f.r * .3, f.r * .28, 0, 7); x.fillStyle = '#e6ffc0'; x.fill(); }
        else if (f.k === 'shard') { x.globalAlpha = q > .8 ? (1 - q) * 5 : 1; x.translate(f.x, Math.min(f.y, FLOOR + 6)); x.rotate(f.rot); const r = f.r; x.beginPath(); x.moveTo(-r, -r * .5); x.lineTo(r * .3, -r * .9); x.lineTo(r, r * .2); x.lineTo(-r * .2, r * .8); x.closePath(); x.lineWidth = 11; x.strokeStyle = art.PAPER; x.stroke(); x.fillStyle = f.c; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
        else if (f.k === 'brick') { x.globalAlpha = q > .8 ? (1 - q) * 5 : 1; x.translate(f.x, Math.min(f.y, FLOOR - 8)); x.rotate(f.rot); x.scale(f.r, f.r); art.stamp(x, 'shot.brick'); }
        else if (f.k === 'blob') { const y = Math.min(f.y, FLOOR + 6), flat = y > FLOOR + 5; x.globalAlpha = Math.min(1, (1 - q) * 4); x.beginPath(); x.ellipse(f.x, y, f.r * (flat ? 1.7 : 1.05), f.r * (flat ? .45 : .95), 0, 0, 7); x.fillStyle = f.c; x.fill(); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke(); }
        else if (f.k === 'steam') { x.globalAlpha = Math.min(.92, (1 - q) * 1.6); x.beginPath(); x.arc(f.x, f.y, f.r * (.6 + q * .7), 0, 7); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#c9b8b0'; x.stroke(); }
        else if (f.k === 'slosh') {                                // a wave of breakfast, the size of its hit box
          const s = B.SIZE, go = Math.min(1, f.t / 6), w = 300 * s * go, a = q > .55 ? (1 - q) / .45 : 1; x.globalAlpha = a; x.translate(f.x, f.y); x.scale(f.dir, 1); const h = 240 * s * (.5 + go * .5);
          x.beginPath(); x.moveTo(40, -10); x.bezierCurveTo(w * .3, -h * .5, w * .5, -h * 1.05, w * .86, -h); x.bezierCurveTo(w * 1.12, -h * .92, w * 1.08, -h * .6, w * .9, -h * .62); x.bezierCurveTo(w * .8, -h * .45, w * 1.02, -h * .2, w * 1.02, 0); x.closePath();
          x.lineWidth = 20; x.strokeStyle = art.PAPER; x.stroke(); x.fillStyle = '#ffd84a'; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.save(); x.clip(); x.lineCap = 'round'; x.lineWidth = 16; x.strokeStyle = '#fff0a8'; x.beginPath(); x.moveTo(w * .3, -h * .3); x.quadraticCurveTo(w * .5, -h * .84, w * .84, -h * .84); x.stroke(); x.strokeStyle = '#f0a034'; x.lineWidth = 22; x.beginPath(); x.moveTo(30, 0); x.quadraticCurveTo(w * .6, -h * .16, w * 1.02, 2); x.stroke(); x.restore();
        }
        else if (f.k === 'drip') { const y = Math.min(f.y, FLOOR + 4), flat = y > FLOOR; x.globalAlpha = Math.min(1, (1 - q) * 3); x.beginPath(); x.ellipse(f.x, y, f.r * (flat ? 1.8 : .8), f.r * (flat ? .5 : 1.2), 0, 0, 7); x.fillStyle = '#ffc93c'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
        else if (f.k === 'leaf') { x.globalAlpha = q > .7 ? (1 - q) * 3.3 : 1; leaf(x, f.x, f.y, f.r, f.rot, f.c); }
        else if (f.k === 'wind') { x.globalAlpha = 1 - q; x.lineCap = 'round'; x.strokeStyle = '#fffaf0'; x.lineWidth = 8; x.beginPath(); x.moveTo(f.x, f.y); x.quadraticCurveTo(f.x + f.dir * f.r * .6, f.y - 12, f.x + f.dir * f.r, f.y); x.stroke(); }
        else if (f.k === 'feather') { x.globalAlpha = Math.min(1, (1 - q) * 5); x.translate(f.x + Math.sin(f.t * .03 + f.seed) * 60, Math.min(f.y, FLOOR + 40)); x.rotate(Math.sin(f.t * .03 + f.seed) * .7 + .5); x.beginPath(); x.moveTo(0, 26); x.bezierCurveTo(-16, 8, -12, -18, 0, -28); x.bezierCurveTo(13, -16, 14, 8, 0, 26); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo(0, 36); x.lineTo(0, -14); x.lineWidth = 2.5; x.stroke(); }
        x.restore();
      }
    }
  };
  function swoosh(x, pts, colour) {                                 // the cream ribbon behind a big swing
    if (pts.length < 3) return; const n = pts.length; x.save(); x.translate(0, FLOOR); x.lineJoin = x.lineCap = 'round';
    for (const [w, c, a] of [[58, '#fff4c8', .6], [13, colour, .95]]) { x.globalAlpha = a; x.fillStyle = c; x.beginPath(); const L = [], R = []; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, k = w * .5 * i / (n - 1); L.push([p[0] - dy / l * k, p[1] + dx / l * k]); R.unshift([p[0] + dy / l * k, p[1] - dx / l * k]); } L.concat(R).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); }
    x.restore();
  }
  function leaf(x, px, py, r, a, c) { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * .9, r, 0); x.quadraticCurveTo(0, r * .9, -r, 0); x.fillStyle = c; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); x.restore(); }
  // Travelling wind: a turning curl the size of its hit box, streaks behind it, leaves going round, dust along the floor.
  // Drawn once while loading, one stamp for each of 20 turns, so a whole storm costs no more than a few pictures.
  const SPIN = 20, winds = {};
  function bakeWind(res) {
    for (const f of Object.values(B.FIGHTERS)) for (const m of Object.values(f.moves)) for (const o of m.shots || []) if (/^(huff|puff|storm)$/.test(o.k) && !winds[o.k]) {
      const r = o.r, h = o.ry || r, L = r * 3.1 + 24, up = h + 24, W = L + r + 28, H = up * 2;
      winds[o.k] = { r, L, up, W, H, at: Array.from({ length: SPIN }, (_, i) => { const c = art.canvas(Math.ceil(W * res), Math.ceil(H * res)), g = c.getContext('2d'); g.scale(res, res); g.translate(L, up); windArt(g, { k: o.k, r, ry: o.ry, y: o.y }, i / SPIN * Math.PI * 2); return c; }) };
    }
  }
  function gale(x, s, clock) {
    const w = winds[s.k], storm = s.k === 'storm', k = s.r / w.r;      // drawn at the exact size and place of its hit box
    x.save(); x.translate(s.x, FLOOR + s.y); x.scale((Math.sign(s.vx) || 1) * k, k); x.globalAlpha = Math.max(0, Math.min(1, s.t / 3, (s.life - s.t) / 6)) * (storm ? .85 : 1);
    x.drawImage(w.at[(Math.floor(clock) + s.uid * 3) % SPIN], -w.L, -w.up, w.W, w.H); x.restore();
  }
  function windArt(x, s, a) {
    const r = s.r, h = s.ry || r, storm = s.k === 'storm', n = storm ? 5 : s.k === 'puff' ? 4 : 3, both = (w, c) => { x.lineWidth = w + 6; x.strokeStyle = INK; x.stroke(); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
    x.save(); x.lineCap = x.lineJoin = 'round';
    for (let i = 0; i < n; i++) { const y = (i / (n - 1) - .5) * h * 1.6, l = r * (storm ? 1.5 : 1.9) * (1 + .3 * Math.sin(a + i * 2)), w = 10 * Math.sin(a + i); x.beginPath(); x.moveTo(-r * .5, y); x.bezierCurveTo(-r * .5 - l * .35, y - 12 + w, -r * .5 - l * .7, y + 12 + w, -r * .5 - l, y - w); both(storm ? 6 : 5, '#fffaf0'); }
    x.beginPath(); x.ellipse(0, 0, r, h, 0, 0, 7); x.fillStyle = storm ? 'rgba(190,228,236,.34)' : 'rgba(200,234,240,.78)'; x.fill(); if (!storm) { x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
    x.beginPath(); for (let i = 3; i < 30; i++) { const q = i / 30, t = -a + q * 11; x[i > 3 ? 'lineTo' : 'moveTo'](Math.cos(t) * r * .84 * q, Math.sin(t) * h * .84 * q); } both(s.k === 'huff' ? 4 : 7, storm ? '#e4f3f4' : '#6fa9b8');
    const L = ['#e0813a', '#8fae4a', '#c9502f', '#e9b25e']; for (let i = 0; i < (s.k === 'huff' ? 2 : 4); i++) { const t = -a + i * 1.7; leaf(x, Math.cos(t) * r * .95, Math.sin(t) * h * .85, s.k === 'huff' ? 9 : 14, t * 2, L[i]); }
    x.restore();
  }
  // Bricks and mortar. tall: how much of it is up so far, in world pixels.
  function wall(x, wx, tall, o) {
    o = o || {}; const k = B.SIZE, full = 252 * k, up = Math.min(full, tall); if (up < 2) return;
    x.save(); x.translate(wx + (o.shake ? Math.sin(o.shake * 2.4) * 5 : 0), FLOOR); x.beginPath(); x.rect(-90, -up - 6, 180, up + 14); x.clip(); x.translate(0, full - up); x.scale(k, k);
    if (o.fade) x.globalAlpha = o.fade; art.stamp(x, 'shot.wall'); if (o.cracked) art.stamp(x, 'shot.cracks', 'top'); x.restore();
  }
  // A puddle of icing on the floor, and the rolling pin seen from its end.
  function slick(x, s) { const k = Math.min(1, s.t / 8), left = s.life - s.t; x.save(); x.translate(s.x, FLOOR + 8); x.scale(s.half / 140 * (.3 + .7 * k), B.SIZE * k * 1.7); x.globalAlpha = Math.min(1, left / 60); art.stamp(x, 'shot.slick'); x.restore(); }
  // A poison apple: tossed in a little arc, then it sits there looking delicious.
  function trap(x, q, clock) { const k = Math.min(1, q.t / 14), px = q.from + (q.x - q.from) * k, py = k < 1 ? -190 * B.SIZE * (1 - k) - Math.sin(k * Math.PI) * 90 : 0, left = q.life - q.t, bob = k < 1 ? 0 : Math.sin(clock * .08) * .04; if (left < 70 && q.t % 10 < 4) return; if (k === 1) { x.fillStyle = 'rgba(143,209,74,.42)'; x.strokeStyle = 'rgba(93,163,46,.8)'; x.lineWidth = 3; x.beginPath(); x.ellipse(px, FLOOR + 6, q.r * (.92 + bob), 13, 0, 0, 7); x.fill(); x.stroke(); } x.save(); x.translate(px, FLOOR - 24 * B.SIZE + py); x.rotate(k < 1 ? k * 6.28 : bob * 2); x.scale(B.SIZE * 1.12, B.SIZE * 1.12); art.stamp(x, 'shot.poison'); x.restore(); }
  // The big mirror: up through the floor, somebody inside, and the shine over the top. draw() paints whoever is stuck in it.
  function bigMirror(x, mx, k, draw) {
    const s = B.SIZE, up = 390 * s; x.save(); x.translate(mx, FLOOR + 8); x.beginPath(); x.rect(-190, -up - 20, 380, up + 24); x.clip(); x.translate(0, up * (1 - k) * (1 - k)); x.save(); x.scale(s, s); art.stamp(x, 'shot.bigmirror'); x.restore();
    if (draw) { x.save(); x.beginPath(); x.moveTo(-100 * s, -36 * s); x.lineTo(-100 * s, -200 * s); x.bezierCurveTo(-100 * s, -305 * s, 100 * s, -305 * s, 100 * s, -200 * s); x.lineTo(100 * s, -36 * s); x.closePath(); x.clip(); x.translate(0, -36 * s); draw(); x.restore(); x.save(); x.scale(s, s); art.stamp(x, 'shot.shine', 'top'); x.restore(); } x.restore();
  }
  // A beanstalk standing on the floor, h tall. a leans it over (being chopped down).
  function stalk(x, px, h, a, flip, alpha) { if (h < 4) return; const k = h / 396; x.save(); x.translate(px, FLOOR + 6); x.rotate(a || 0); x.scale((flip || 1) * Math.max(.62, Math.min(1.2, k * 1.05)) * B.SIZE * 1.1, k); if (alpha !== undefined) x.globalAlpha *= alpha; art.stamp(x, 'shot.stalk'); x.restore(); }
  // A magic bean: tossed in a little arc, then it wriggles, and wriggles faster.
  function bean(x, q, clock) {
    const k = Math.min(1, q.t / 14), px = q.from + (q.x - q.from) * k, left = q.fuse - q.t; if (k === 1) { const w = 1 - left / (q.fuse - 14); x.fillStyle = 'rgba(116,173,98,' + (.25 + w * .35) + ')'; x.strokeStyle = left < 16 && q.t % 6 < 3 ? '#ffd84a' : '#4c8040'; x.lineWidth = 4; x.beginPath(); x.ellipse(q.x, FLOOR + 6, q.r * (.75 + w * .3), 14, 0, 0, 7); x.fill(); x.stroke(); }
    x.save(); x.translate(px, FLOOR + (k < 1 ? -190 * B.SIZE * (1 - k) - Math.sin(k * Math.PI) * 80 : 2)); x.scale(B.SIZE * 1.25, B.SIZE * 1.25);
    if (k < 1) x.rotate(k * 7); else { const w = 1 - left / (q.fuse - 14), s = 14 + w * 34; x.rotate(Math.sin(q.t * (.4 + w)) * .22); x.lineCap = 'round'; for (const [lw, c] of [[11, INK], [5, '#74ad62']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); x.moveTo(0, -4); x.quadraticCurveTo(-7, -s * .5, 0, -s); x.stroke(); } for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(d * 10, -s - 17, d * 24, -s - 8); x.quadraticCurveTo(d * 14, -s + 5, 0, -s); x.fillStyle = d > 0 ? '#a8d17a' : '#74ad62'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); } }
    art.stamp(x, 'shot.bean'); x.restore();
  }
  // Fee, Fi, Fo, Fum: the page itself buckles and the bump runs along it.
  function quake(x, s) {
    const d = Math.sign(s.vx) || 1, fade = Math.min(1, (s.life - s.t) / 5, .5 + s.t / 4), w = s.r * 1.12, h = s.ry * 2 * fade; x.save(); x.translate(s.x, FLOOR + 8); x.scale(d, 1); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK;
    x.lineWidth = 5; for (let i = 0; i < 3; i++) { const q = -w - 24 - i * 34; x.globalAlpha = .7 - i * .2; x.beginPath(); x.moveTo(q + 22, 2); x.lineTo(q + 10, -7); x.lineTo(q, 4); x.stroke(); } x.globalAlpha = 1;
    x.beginPath(); x.moveTo(-w * 1.25, 4); x.bezierCurveTo(-w * .5, 0, -w * .35, -h * .7, w * .12, -h); x.bezierCurveTo(w * .75, -h * 1.02, w * .98, -h * .6, w * .72, -h * .46); x.bezierCurveTo(w * .62, -h * .2, w * .8, 0, w * 1.05, 4); x.closePath(); x.lineWidth = 17; x.strokeStyle = art.PAPER; x.stroke(); x.fillStyle = '#fbeccb'; x.fill(); x.lineWidth = 5.5; x.strokeStyle = INK; x.stroke();
    x.save(); x.clip(); x.fillStyle = 'rgba(201,120,70,.55)'; x.beginPath(); x.moveTo(-w * 1.2, 12); x.bezierCurveTo(-w * .2, 0, w * .1, -h * .7, w * .72, -h * .5); x.lineTo(w * 1.1, 12); x.fill(); x.fillStyle = 'rgba(138,95,74,.45)'; for (let i = 0; i < 3; i++) x.fillRect(-w * .5 + i * 9, -h * .62 + i * h * .22, w * .62, 4); x.restore();
    for (let i = 0; i < 4; i++) { const a = s.t * .5 + i * 1.7; x.fillStyle = i % 2 ? '#c98a4a' : '#8a5f3c'; x.beginPath(); x.arc(w * (.2 + i * .22), -h * (.9 + Math.abs(Math.sin(a)) * .5), 4 + i % 2 * 2, 0, 7); x.fill(); x.lineWidth = 2.5; x.stroke(); } x.restore();
  }
  // Midnight, getting closer: the last hour runs down over a made-over fighter's head.
  function midnight(x, px, py, left) { const a = -left * Math.PI * 1.9; x.save(); x.translate(px, py); x.beginPath(); x.arc(0, 0, 33, 0, 7); x.fillStyle = art.PAPER; x.fill(); x.beginPath(); x.arc(0, 0, 27, 0, 7); x.fillStyle = '#f0b23c'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(0, 0, 19, 0, 7); x.fillStyle = '#fffdf3'; x.fill(); x.lineCap = 'round'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -10); x.stroke(); x.strokeStyle = '#e4475a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * 15, -Math.cos(a) * 15); x.stroke(); x.restore(); }
  // How the porridge is coming along: blue is cold, gold is just right, red is ruined.
  function oven(x, px, py, heat, c, clock) {
    const w = 118, h = 17, k = heat / c.max, a = c.at[0] / c.max, b = c.at[1] / c.max, hot = heat >= c.at[1], good = heat >= c.at[0] && !hot; x.save(); x.translate(px, py); if (good) { const q = 1.12 + Math.sin(clock * .7) * .05; x.scale(q, q); } x.lineJoin = 'round';
    x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.lineWidth = 17; x.strokeStyle = art.PAPER; x.stroke(); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); for (const [p, q, col] of [[0, a, '#8fc4f0'], [a, b, '#ffd84a'], [b, 1, '#ef5a4a']]) { x.fillStyle = col; x.fillRect(-w / 2 + w * p, -h / 2, w * (q - p), h); }
    const X = -w / 2 + w * Math.min(1, k); x.beginPath(); x.moveTo(X, h / 2 - 2); x.lineTo(X - 10, h / 2 + 15); x.lineTo(X + 10, h / 2 + 15); x.closePath(); x.lineWidth = 9; x.strokeStyle = art.PAPER; x.stroke(); x.fillStyle = INK; x.fill(); x.fillRect(X - 2.5, -h / 2 - 3, 5, h + 4); x.restore();
  }
  function cub(x, s) { const a = s.t * .55, d = Math.sign(s.vx) || 1; x.save(); x.translate(s.x, FLOOR - 6 * B.SIZE); x.scale(d * B.SIZE, B.SIZE); for (const [q, o] of [[-30, 0], [-14, 2], [4, 1], [18, 3]]) art.stamp((x.save(), x.translate(q + Math.cos(a + o) * 12, -4 + Math.min(0, Math.sin(a + o)) * 9), x), 'shot.cubfoot') || x.restore(); x.translate(0, -34 - Math.abs(Math.sin(a)) * 7); x.rotate(Math.sin(a) * .07); art.stamp(x, 'shot.cub'); x.restore(); }
  function hug(x, px, py, face, clock, left) { x.save(); x.translate(px + face * 14, FLOOR + 4 + py); x.rotate(Math.sin(clock * (left < 50 ? .9 : .25)) * (left < 50 ? .12 : .05)); x.scale(B.SIZE * .98, B.SIZE * .98); art.stamp(x, 'shot.hug'); x.restore(); }
  // Slam furniture comes up through the page. The pot goes over whoever is in it.
  function prop(x, k, px, t, left, clock) { const up = Math.min(1, t / 9), s = B.SIZE * (1 + Math.sin(up * Math.PI) * .12), gone = Math.min(1, left / 9); x.save(); x.translate(px, FLOOR + 8); x.globalAlpha = gone; if (k === 'pot') { x.save(); x.scale(B.SIZE * up, B.SIZE * up * (.92 + Math.sin(clock * .6) * .1)); art.stamp(x, 'shot.fire'); x.restore(); x.translate(0, -16 * B.SIZE); if (t > 28) x.rotate(Math.sin(clock * .9) * .025); } x.scale(s, s * up); art.stamp(x, 'shot.' + k); x.restore(); }
  // The bears come home. Everybody is in there somewhere.
  function brawl(x, px, T, dir, big, who) {
    const k = Math.min(1, T / 10) * B.SIZE * big, puff = (a, r, q) => { x.beginPath(); x.arc(Math.cos(a) * r * 1.12, -150 + Math.sin(a) * r * .86, q, 0, 7); }; x.save(); x.translate(px, FLOOR); x.scale(k * dir, k); const list = Array.from({ length: 11 }, (_, i) => [i / 11 * 6.28 + T * .05, 104 + Math.sin(T * .4 + i * 2) * 10, 58 + Math.sin(T * .3 + i * 3) * 9]);
    const pop = (name, from, to, a, r, s) => { const q = Math.sin(Math.min(1, Math.max(0, (T - from) / (to - from))) * Math.PI); if (q < .05) return; x.save(); x.translate(Math.cos(a) * (60 + r * q), -150 + Math.sin(a) * (50 + r * q)); x.rotate(Math.sin(T * .7) * .14); x.scale(s, s); typeof name === 'string' ? art.stamp(x, name) : name(); x.restore(); };
    pop('shot.papa', 14, 46, -1.7, 150, .95); pop('shot.mama', 36, 66, -.5, 140, .9); pop('shot.mama', 78, 108, -2.6, 140, .9); pop('shot.papa', 58, 108, -1.4, 170, 1.05);
    for (const [w, c] of [[24, art.PAPER], [10, INK]]) { x.lineWidth = w; x.strokeStyle = c; for (const q of list) { puff(...q); x.stroke(); } } x.fillStyle = '#fff4e0'; x.beginPath(); x.ellipse(0, -150, 130, 104, 0, 0, 7); x.fill(); for (const q of list) { puff(...q); x.fill(); } x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = '#d9c0a8'; for (let i = 0; i < 4; i++) { const a = T * .22 + i * 1.6; x.beginPath(); x.arc(Math.cos(a) * 46, -150 + Math.sin(a) * 36, 26 + i * 4, a, a + 2.2); x.stroke(); }
    pop('shot.paw', 20, 34, -.3, 110, 1); pop('shot.cub', 30, 54, .5, 110, 1); pop('shot.paw', 44, 58, 2.9, 110, 1); pop(who, 24, 44, 2.6, 120, 1); pop(who, 60, 88, .2, 130, 1); pop('shot.paw', 62, 76, -.9, 120, 1.05); pop('shot.cub', 70, 96, 2.6, 110, 1); pop('shot.paw', 82, 98, .1, 120, 1.1);
    for (let i = 0; i < 4; i++) { const a = T * .13 + i * 1.57; star(x, Math.cos(a) * 176, -150 + Math.sin(a) * 128, 15, i % 2 ? '#ffd84a' : '#ff8a5a', a, 4); } x.restore();
  }
  // Straw, then sticks, then bricks, going up round somebody. head() draws who is in the window.
  function home(x, px, T, tall, clock, head) {
    const n = T < 44 ? 1 : T < 80 ? 2 : 3, t0 = [0, 8, 44, 80][n], q = Math.min(1, (T - t0) / 9), k = Math.max(1.02, tall * 1.03 / 276), pop = q < 1 ? q * (1.7 - q * .7) : 1 + Math.sin((T - t0) * 1.1) * .025; if (T < 8) return; const pig = (i, dx, dy, d) => { x.save(); x.translate(px + dx, FLOOR + 6 + dy); x.rotate(Math.sin(clock * .5 + i * 2) * .12); x.scale(d * .82, .82); art.stamp(x, 'shot.pig' + i); x.restore(); }, hop = i => -Math.abs(Math.sin(T * .2 + i * 1.3)) * 34, roof = -tall * 1.02 - 12;
    pig(n === 1 ? 0 : 1, -190 * k + 8, hop(0), 1); x.save(); x.translate(px, FLOOR + 6); x.scale(k * (2 - pop) , k * pop); art.stamp(x, 'shot.house' + n); x.beginPath(); x.rect(-41, -240, 84, 76); x.clip(); x.translate(1, -196 + Math.sin(clock * .5) * 3); head(); x.restore(); x.save(); x.translate(px, FLOOR + 6); x.scale(k * (2 - pop), k * pop); x.fillStyle = '#fff8ea'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.rect(-52, -166, 106, 14); x.fill(); x.stroke(); x.restore();
    pig(2, 190 * k - 8, hop(1), -1); pig(n === 1 ? 1 : 0, Math.sin(T * .12) * 30, roof + hop(2) * .8, Math.cos(T * .12) > 0 ? 1 : -1);
  }
  function log(x, px, py, a) { x.save(); x.translate(px, FLOOR + py); x.rotate(a); x.scale(B.SIZE, B.SIZE); art.stamp(x, 'shot.log'); x.restore(); }
  function shot(x, s, clock) {
    if (s.k === 'cub') return cub(x, s); if (s.k === 'plan') { x.save(); x.translate(s.x, FLOOR + s.y + 4); x.scale((Math.sign(s.vx) || 1) * B.SIZE, B.SIZE); x.save(); x.fillStyle = '#4a8ad0'; x.strokeStyle = INK; x.lineWidth = 5; const l = Math.min(420, s.t * Math.abs(s.vx)); x.beginPath(); x.moveTo(-54, 38); x.lineTo(-54 - l, 38 + 6); x.lineTo(-54 - l, 48); x.lineTo(40, 48); x.lineTo(40, 34); x.closePath(); x.fill(); x.stroke(); x.restore(); x.rotate(Math.sin(s.t * .8) * .06); art.stamp(x, 'shot.plan'); x.restore(); return; }
    if (s.k === 'stalk') return; if (s.k === 'quake') return quake(x, s);
    if (s.k === 'foot') { const far = Math.min(1, -s.y / 1300); x.save(); x.fillStyle = INK; x.globalAlpha = .5 - far * .3; x.beginPath(); x.ellipse(s.x, FLOOR + 8, 176 - far * 90, 22 - far * 9, 0, 0, 7); x.fill(); x.globalAlpha = .9; x.lineWidth = 5; x.setLineDash([18, 12]); x.strokeStyle = '#ff9ec0'; x.beginPath(); x.ellipse(s.x, FLOOR + 8, 176, 24, 0, 0, 7); x.stroke(); x.restore(); }
    if (s.k === 'pumpkin') { const far = Math.min(1, -s.y / 900); x.save(); x.globalAlpha = .5; x.fillStyle = INK; x.beginPath(); x.ellipse(s.x, FLOOR + 6, 86 - far * 50, 15 - far * 7, 0, 0, 7); x.fill(); x.globalAlpha = .9; x.lineWidth = 4; x.setLineDash([14, 10]); x.strokeStyle = '#ef8a3c'; x.beginPath(); x.ellipse(s.x, FLOOR + 6, 92, 18, 0, 0, 7); x.stroke(); x.restore(); }
    if (s.k === 'glint' || s.k === 'makeover') { x.save(); x.translate(s.x, FLOOR + s.y); x.scale((Math.sign(s.vx) || 1) * B.SIZE * (s.k === 'glint' ? 1.15 : 1), B.SIZE * (s.k === 'glint' ? 1.15 : 1)); if (s.k === 'makeover') { x.rotate(Math.sin(s.t * .3) * .16); const q = 1 + Math.sin(s.t * .5) * .06; x.scale(q, 1 / q); } art.stamp(x, 'shot.' + s.k); x.restore(); return; }
    if (s.k === 'horse' || s.k === 'knight') { const a = s.t * .42 + s.uid; x.save(); x.translate(s.x, FLOOR - 14 * B.SIZE - Math.abs(Math.sin(a)) * 12); x.scale((Math.sign(s.vx) || 1) * B.SIZE, B.SIZE); x.rotate(Math.sin(a) * .07); art.stamp(x, 'shot.' + s.k); x.restore(); return; }
    if (s.k === 'bricks') { const d = Math.sign(s.vx) || 1, q = Math.min(1, s.t / 14); for (let i = 0; i < 9; i++) { const h = 24 + i * 25, a = q * q * 1.45 + i * .02, r = h * (1 - q * .22); x.save(); x.translate(s.x + d * (Math.sin(a) * r - 46 + (i % 2) * 12), FLOOR + Math.min(-14, -Math.cos(a) * r - (i * 37 % 20) * q)); x.rotate(d * (a + q * (i % 3 - 1) * .7)); x.scale(B.SIZE, B.SIZE); art.stamp(x, 'shot.brick'); x.restore(); } return; } if (s.k === 'huff' || s.k === 'puff' || s.k === 'storm') return gale(x, s, clock); x.save(); x.translate(s.x, FLOOR + s.y); x.scale(B.SIZE, B.SIZE); if (s.k === 'house') x.rotate(s.t * .13 * Math.sign(s.vx)); else if (s.k === 'pumpkin') x.rotate(s.vx ? s.t * .2 * Math.sign(s.vx) : Math.sin(s.t * .3) * .12); else if (s.k !== 'pie') x.rotate(s.t * .24 * Math.sign(s.vx)); art.stamp(x, 'shot.' + s.k); x.restore(); }
  B.stage = { FLOOR, FONT, prepare, back, mood, FX, swoosh, shot, wall, slick, log, trap, bean, stalk, bigMirror, midnight, oven, hug, prop, brawl, home, words, star, get res() { return res; } };
})(window);
