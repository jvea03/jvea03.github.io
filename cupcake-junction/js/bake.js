// The baking line on screen. The rules of a shift are in sim.js; this draws them and takes the taps.
const Bake = (() => {
  const A = Art, $ = s => document.querySelector(s); let L = null, raf = 0, last = 0, cv, g, W, H, done, bits = [], pops = [], jolt = [], mouth = 0, held = false, first = false, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gap = () => Math.min(W / (L.n + 1.5), 215), off = () => (W - gap() * (L.n + 1.5)) / 2, beltY = () => H * .76, X = x => off() + gap() * (x - .25);
  function size() { W = $('#line').clientWidth; place(); const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); place(); }
  function place() { if (!L) return; $('#keys').style.gridTemplateColumns = `repeat(${L.n}, ${gap()}px)`; $('#keys').style.paddingLeft = X(1) - gap() / 2 + 'px'; }
  function start(r, isFirst, cb) {
    cv = $('#belt'); g = cv.getContext('2d'); first = isFirst; done = cb; bits = []; pops = []; jolt = []; mouth = 0; held = false;
    L = Sim.line(r, Math.random() * 1e9, !isFirst && Sim.D.REC[r].need.length > 3); $('#line').hidden = false; $('#lname').textContent = Sim.D.REC[r].name;
    $('#keys').innerHTML = L.need.map((i, k) => `<button data-k="${k}" aria-label="${Sim.D.ING[i][0]}, key ${k + 1}">${A.img('ing', i, 52)}<kbd>${k + 1}</kbd></button>`).join('');
    $('#lhint').hidden = !first; $('#lhint').textContent = 'Each hopper adds one ingredient. Press it when a cake is right underneath.'; size(); Snd.fast(true); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); $('#keys button').focus({ preventScroll: true });
  }
  function press(k) { if (!L || held) return; if (Sim.drop(L, k)) { jolt[k] = 1; Snd.fx('drop'); const b = $(`#keys [data-k="${k}"]`); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); } } }
  function frame(t) {
    raf = requestAnimationFrame(frame); let dt = Math.min(.05, (t - last) / 1000); last = t; if (held) return;
    Sim.lineStep(L, dt / 2); Sim.lineStep(L, dt / 2);
    for (const e of L.ev) {
      const x = X((e.c ? e.c.x : e.at + 1)), y = beltY();
      if (e.k === 'hit') { Snd.fx(e.p ? 'perfect' : 'hit', L.streak); if (e.p) pops.push({ x, y: y - gap() * .8, t: 0, s: 'Perfect' }); puff(x, y - gap() * .3, e.p ? 9 : 4, ['#ffd25e', '#fff', '#ff9fb8']); if (first && L.streak >= L.n) $('#lhint').textContent = 'Keep going! A run of good drops speeds up the belt. Gold cakes count as three.'; if (L.streak > L.n * 4) $('#lhint').hidden = true; }
      if (e.k === 'splat') { Snd.fx('splat'); puff(X(e.at + 1), y - 6, 8, ['#f6d68a', '#fff3f6']); }
      if (e.k === 'mouse') { Snd.fx('squeak'); pops.push({ x, y: y - gap() * .8, t: 0, s: 'Squeak!' }); }
      if (e.k === 'done') { Snd.fx('done'); pops.push({ x: X(L.end) - 20, y: y - gap(), t: 0, s: '+' + e.n }); }
      if (e.k === 'eaten') { Snd.fx('munch'); mouth = 1; pops.push({ x: X(L.end) - 20, y: y - gap() * 1.1, t: 0, s: 'Yum' }); }
    }
    L.ev.length = 0; mouth = Math.max(0, mouth - dt * 2.2); jolt = jolt.map(j => Math.max(0, (j || 0) - dt * 7)); draw(t / 1000, dt);
    $('#lmade').textContent = L.made; $('#lstreak').textContent = L.streak; $('#ltime i').style.transform = `scaleX(${Math.max(0, 1 - L.t / Sim.LINE.time)})`;
    if (L.over) stop(true);
  }
  function puff(x, y, n, c) { if (calm.matches) return; for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 190, vy: -60 - Math.random() * 150, t: 0, c: c[i % c.length], r: 2 + Math.random() * 3.500 }); }
  const frostOf = n => n.find(i => i === 'butter' || i === 'cheese') || n.find(i => i === 'mallow');
  function cake(c, s) {
    const all = (1 << L.n) - 1, f = frostOf(L.need); if (c.kind === 'mouse') return A.at(g, 0, -42 * s, s * .9, 0, () => A.mouse(g));
    A.at(g, 0, -46 * s, s, 0, () => {
      if (c.kind === 'gold') { g.globalAlpha = .55; for (let i = 0; i < 8; i++) A.at(g, 0, 0, 1, i * A.TAU / 8 + L.t, () => A.poly(g, '#ffd25e', -9, -68, 9, -68, 0, 0)); g.globalAlpha = 1; }
      if (c.has === all) return A.cupcake(g, L.r);
      const has = i => c.has >> L.need.indexOf(i) & 1; A.cupcake(g, L.r, 1 | (has('batter') ? 2 : 0) | (has(f) ? 4 : 0)); const top = has(f) ? -30 : has('batter') ? -10 : 4; let n = 0;
      L.need.forEach(i => { if (i !== 'batter' && i !== f && has(i)) A.at(g, [0, -20, 20][n], top + (n ? 12 : 0), .36, 0, () => A.DRAW[i](g)), n++; });
      // what is still missing shows as empty dots above
      L.need.forEach((i, k) => A.el(g, c.has >> k & 1 ? '#7cc6a4' : '#ffffff66', (k - (L.n - 1) / 2) * 15, 62, 5));
    });
  }
  function draw(t, dt) {
    const G = gap(), by = beltY(), s = Math.min(G / 118, H / 520, 1.250);
    g.fillStyle = '#f6b8a0'; g.fillRect(0, 0, W, H); g.fillStyle = '#f9c9b3'; const ts = 54; for (let y = 0; y < by; y += ts) for (let x = (y / ts % 2) * ts; x < W; x += ts * 2) g.fillRect(x, y, ts, ts);
    A.rr(g, '#a3245c', 0, 0, W, H * .1); for (let i = 0; i < W / 46 + 1; i++) A.el(g, i % 2 ? '#a3245c' : '#d6275b', i * 46, H * .1, 23, 15);
    // pipes, hoppers and the pads they aim at
    for (let k = 0; k < L.n; k++) {
      const x = X(k + 1), top = H * .1, hy = by - 196 * s, j = (jolt[k] || 0) * 9 * s, ready = L.items.some(c => c.kind !== 'mouse' && !(c.has >> k & 1) && Math.abs(c.x + Sim.lineSpeed(L) * Sim.LINE.fall - k - 1) < Sim.LINE.ok * .8);
      A.rr(g, '#7d4560', x - 9 * s, 0, 18 * s, hy); A.rr(g, '#5a2f4b', x + 2 * s, 0, 7 * s, hy); const u = 1 + 0 * top;
      A.at(g, x, hy + j, s * u, 0, () => { A.poly(g, '#2f9fb0', -46, -76, 46, -76, 46, -6, 15, 26, -15, 26, -46, -6); A.poly(g, '#1f7f8f', 14, -76, 46, -76, 46, -6, 15, 26, 8, 26); A.rr(g, '#f4b740', -50, -82, 100, 12, 4); A.rr(g, '#f4b740', -15, 24, 30, 10, 3); A.el(g, '#fff8ec', 0, -34, 31); A.at(g, 0, -34, .52, 0, () => A.DRAW[L.need[k]](g)); });
      g.globalAlpha = ready ? .5 : .16; A.poly(g, '#fff8d0', x - 12 * s, hy + 34 * s, x + 12 * s, hy + 34 * s, x + G * Sim.LINE.ok, by, x - G * Sim.LINE.ok, by); g.globalAlpha = 1;
      A.rr(g, ready ? '#ffd25e' : '#c98aa0', x - G * Sim.LINE.ok, by + 2, G * Sim.LINE.ok * 2, 7, 3);
    }
    A.rr(g, '#3b1633', -10, by + 8, W + 20, 26 * s + 8, 0); A.rr(g, '#6b2d5a', 0, by + 8, W, 6); const roll = L.items.length ? L.items[0].x : 0; for (let i = -1; i < W / 40 + 1; i++) { const x = i * 40 + ((roll * G) % 40 + 40) % 40; A.el(g, '#8a5a7a', x, by + 24 * s, 8 * s); A.el(g, '#3b1633', x + Math.cos(roll * 9) * 4 * s, by + 24 * s + Math.sin(roll * 9) * 4 * s, 2.5 * s); }
    g.fillStyle = '#c96f5c'; g.fillRect(0, by + 34 * s + 16, W, H);
    for (const c of L.items) { g.save(); g.translate(X(c.x), by + 2); cake(c, s * .98); g.restore(); }
    for (const d of L.drops) { const x = X(d.k + 1), q = 1 - d.t / Sim.LINE.fall; A.at(g, x, by - 160 * s + q * 110 * s, .42 * s, 0, () => A.DRAW[L.need[d.k]](g)); }
    const mx = X(.1), cx = Math.min(X(L.end) - 30 * s, W - 104 * s);
    if (off() > 20) { A.rr(g, '#2f9fb0', mx - 130, by - 150 * s, 130, 150 * s + 60, 12); A.rr(g, '#1f7f8f', mx - 40, by - 150 * s, 40, 150 * s + 60, 12); A.rr(g, '#f4b740', mx - 138, by - 160 * s, 146, 16, 5); A.el(g, '#fff8ec', mx - 82, by - 84 * s, 34 * s); A.at(g, mx - 82, by - 88 * s, .5 * s, 0, () => A.cupcake(g, L.r, 1)); A.rr(g, '#c98a4e', X(L.end) + 20 * s, by - 20, 150, 90, 8); A.rr(g, '#a5703d', X(L.end) + 20 * s, by + 6, 150, 8); }
    A.at(g, cx, by - 152 * s, s * .78, 0, () => A.cat(g, mouth > .1 ? .5 + .5 * Math.abs(Math.sin(t * 18)) : 0));
    bits = bits.filter(b => (b.t += dt) < .6); for (const b of bits) { b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; A.el(g, b.c, b.x, b.y, b.r * (1 - b.t)); }
    pops = pops.filter(p => (p.t += dt) < .7); g.textAlign = 'center'; g.font = `800 ${Math.max(19, 24 * s)}px Jost, sans-serif`; for (const p of pops) { g.globalAlpha = Math.min(1, (0.7 - p.t) * 4); const x = Math.max(46, Math.min(W - 46, p.x)); g.fillStyle = A.INK; g.fillText(p.s, x, p.y - p.t * 34); } g.globalAlpha = 1;
  }
  function stop(fin) { if (!L) return; cancelAnimationFrame(raf); const l = L; L = null; Snd.fast(false); $('#line').hidden = true; done(fin ? l : null); }
  document.addEventListener('pointerdown', e => { const b = e.target.closest('#keys button'); if (b) { e.preventDefault(); press(+b.dataset.k); } });
  document.addEventListener('click', e => { const b = e.target.closest('#keys button'); if (b && e.detail === 0) press(+b.dataset.k); });
  return { start, stop, press, size: () => L && size(), get on() { return !!L; }, hold(v) { held = v; last = performance.now(); }, get state() { return L; } };
})();
