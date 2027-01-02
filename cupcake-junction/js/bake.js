// The baking line on screen. The rules of a shift are in sim.js; this draws them and takes the taps.
const Bake = (() => {
  const A = Art, $ = s => document.querySelector(s); let L = null, raf = 0, last = 0, cv, g, W, H, z = 2, done, bits = [], pops = [], jolt = [], mouth = 0, held = false, first = false, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gap = () => Math.min(W / (L.n + 1.5), 215), off = () => (W - gap() * (L.n + 1.5)) / 2, belt = () => Math.round(H / z * .78), X = x => off() + gap() * (x - .25);
  // W and H are screen pixels, for the buttons. The picture is drawn in dots, each z pixels wide.
  function size() { W = $('#line').clientWidth; place(); const r = cv.parentElement.getBoundingClientRect(); W = r.width; H = r.height; z = Math.max(1, Math.min(4, Math.floor(Math.min(gap() / 38, H / 132) * 2) / 2)); cv.width = Math.ceil(W / z); cv.height = Math.ceil(H / z); cv.style.width = cv.width * z + 'px'; cv.style.height = cv.height * z + 'px'; place(); }
  function place() { if (!L) return; $('#keys').style.gridTemplateColumns = `repeat(${L.n}, ${gap()}px)`; $('#keys').style.paddingLeft = X(1) - gap() / 2 + 'px'; }
  function start(r, isFirst, cb) {
    cv = $('#belt'); g = cv.getContext('2d'); first = isFirst; done = cb; bits = []; pops = []; jolt = []; mouth = 0; held = false;
    L = Sim.line(r, Math.random() * 1e9, !isFirst && Sim.D.REC[r].need.length > 3); $('#line').hidden = false; $('#lname').textContent = Sim.D.REC[r].name;
    $('#keys').innerHTML = L.need.map((i, k) => `<button data-k="${k}" aria-label="${Sim.D.ING[i][0]}, key ${k + 1}">${A.img('ing', i, innerWidth / (L.n + 1.5) < 84 ? 32 : 56)}<kbd>${k + 1}</kbd></button>`).join('');
    $('#lhint').hidden = !first; $('#lhint').textContent = 'Each hopper adds one ingredient. Press it when a cake is right underneath.'; size(); Snd.fast(true); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); $('#keys button').focus({ preventScroll: true });
  }
  function press(k) { if (!L || held) return; if (Sim.drop(L, k)) { jolt[k] = 1; Snd.fx('drop'); const b = $(`#keys [data-k="${k}"]`); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); } } }
  function frame(t) {
    raf = requestAnimationFrame(frame); let dt = Math.min(.05, (t - last) / 1000); last = t; if (held) return;
    Sim.lineStep(L, dt / 2); Sim.lineStep(L, dt / 2);
    for (const e of L.ev) {
      const x = X((e.c ? e.c.x : e.at + 1)) / z, y = belt(), end = X(L.end) / z - 8;
      if (e.k === 'hit') { Snd.fx(e.p ? 'perfect' : 'hit', L.streak); if (e.p) pops.push({ x, y: y - 42, t: 0, s: 'Perfect' }); puff(x, y - 14, e.p ? 9 : 4, ['#ffd25e', '#fff', '#ff9fb8']); if (first && L.streak >= L.n) $('#lhint').textContent = 'Keep going! A run of good drops speeds up the belt. Gold cakes count as three.'; if (L.streak > L.n * 4) $('#lhint').hidden = true; }
      if (e.k === 'splat') { Snd.fx('splat'); puff(X(e.at + 1) / z, y - 3, 8, ['#f6d68a', '#fff3f6']); }
      if (e.k === 'mouse') { Snd.fx('squeak'); pops.push({ x, y: y - 42, t: 0, s: 'Squeak!' }); }
      if (e.k === 'done') { Snd.fx('done'); pops.push({ x: end, y: y - 46, t: 0, s: '+' + e.n }); }
      if (e.k === 'eaten') { Snd.fx('munch'); mouth = 1; pops.push({ x: end, y: y - 50, t: 0, s: 'Yum' }); }
    }
    L.ev.length = 0; mouth = Math.max(0, mouth - dt * 2.2); jolt = jolt.map(j => Math.max(0, (j || 0) - dt * 7)); draw(t / 1000, dt);
    $('#lmade').textContent = L.made; $('#lstreak').textContent = L.streak; $('#ltime i').style.transform = `scaleX(${Math.max(0, 1 - L.t / Sim.LINE.time)})`;
    if (L.over) stop(true);
  }
  function puff(x, y, n, c) { if (calm.matches) return; for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 70, vy: -25 - Math.random() * 55, t: 0, c: c[i % c.length], r: 1 + Math.random() * 2 }); }
  const frostOf = n => n.find(i => i === 'butter' || i === 'cheese') || n.find(i => i === 'mallow');
  function cake(c) {   // the cake so far; each stage is turned into dots once
    const n = L.need; if (c.has === (1 << n.length) - 1) return A.cake(L.r, 32); const f = frostOf(n), has = i => c.has >> n.indexOf(i) & 1;
    return A.pixelize(`part${L.r}${c.has}`, 32, 36, 30 / 92, 46 * 32 / 30, 58 * 32 / 30, q => { A.cupcake(q, L.r, 1 | (has('batter') ? 2 : 0) | (has(f) ? 4 : 0)); const top = has(f) ? -30 : has('batter') ? -10 : 4; let k = 0; n.forEach(i => { if (i !== 'batter' && i !== f && has(i)) A.at(q, [0, -20, 20][k], top + (k ? 12 : 0), .36, 0, () => A.DRAW[i](q)), k++; }); });
  }
  const hopper = i => A.pixelize('hop' + i, 36, 42, 34 / 100, 53, 88, q => { A.poly(q, '#2f9fb0', -46, -76, 46, -76, 46, -6, 15, 26, -15, 26, -46, -6); A.poly(q, '#1f7f8f', 20, -76, 46, -76, 46, -6, 15, 26, 8, 26); A.poly(q, '#6fcbd4', -46, -76, -38, -76, -38, -6, -46, -6); A.rr(q, '#f4b740', -50, -84, 100, 14, 2); A.rr(q, '#f4b740', -17, 22, 34, 12, 2); A.el(q, '#fff3dc', 0, -34, 31); });
  let wallOf = '', wall = null;
  function room(w, h, by) {   // tiles, shelf and floor, drawn once for each size
    if (wallOf === [w, h].join()) return wall; wallOf = [w, h].join(); wall = A.make(w, h); const q = wall.getContext('2d'), R = (...a) => A.R(q, ...a);
    for (let y = 0, j = 0; y < by; y += 12, j++) for (let x = 0, i = 0; x < w; x += 12, i++) { const c = (i + j) % 2 ? '#f6dcb4' : '#f0c9a0'; R(A.dark(c, .18), x, y, 12, 12); R(c, x, y, 11, 11); R(A.lite(c, .4), x, y, 11, 1); R(A.lite(c, .4), x, y, 1, 11); }
    // a tall wall gets shelves of cakes and ingredients behind the pipes
    const all = Object.keys(Sim.D.REC), ing = Object.keys(Sim.D.ING); for (let y = 66, j = 0; y < by - 106; y += 44, j++) { for (let x = 4, i = 0; x < w - 24; x += 25, i++) { const n = i * 7 + j * 5, c = (i + j) % 2 ? A.cake(all[n % all.length], 22) : A.ing(ing[n % ing.length], 22); A.stand(q, c, x + 11, y); } R('#6f3c24', 0, y, w, 6); R('#c98a4e', 0, y, w, 4); R('#e6b070', 0, y, w, 1); for (let x = 12; x < w; x += 50) R('#6f3c24', x, y + 6, 3, 4); }
    for (let y = by, j = 0; y < h; y += 7, j++) { const c = j % 2 ? '#a9693c' : '#b57444'; R(c, 0, y, w, 7); R(A.lite(c, .2), 0, y, w, 1); R(A.dark(c, .35), 0, y + 6, w, 1); for (let x = A.hash(j, 2) * 40; x < w; x += 46) R(A.dark(c, .35), x, y, 1, 7); }
    R('#6f3c24', 0, 0, w, 11); R('#a86e3e', 0, 0, w, 9); R('#d09458', 0, 8, w, 1); for (let x = 0; x < w; x += 10) { const c = x / 10 % 2 ? '#fff3dc' : '#d6405e'; R(c, x, 11, 10, 8); R(A.dark(c, .2), x, 17, 10, 2); R(c, x + 1, 19, 8, 2); R(A.dark(c, .2), x + 2, 21, 6, 1); } return wall;
  }
  function draw(t, dt) {
    const w = cv.width, h = cv.height, by = belt(), D = x => X(x) / z, R = (...a) => A.R(g, ...a), ok = gap() / z * Sim.LINE.ok, hy = Math.max(26, by - 94); g.globalAlpha = 1; g.drawImage(room(w, h, by), 0, 0);
    for (let k = 0; k < L.n; k++) {
      const x = Math.round(D(k + 1)), j = Math.round((jolt[k] || 0) * 3), ready = L.items.some(c => c.kind !== 'mouse' && !(c.has >> k & 1) && Math.abs(c.x + Sim.lineSpeed(L) * Sim.LINE.fall - k - 1) < Sim.LINE.ok * .8);
      R('#5f4a66', x - 4, 0, 8, hy + 2); R('#a08cae', x - 3, 0, 2, hy + 2); R('#7d6889', x - 1, 0, 3, hy + 2); for (let y = 6; y < hy; y += 14) { R('#5f4a66', x - 5, y, 10, 4); R('#a08cae', x - 4, y + 1, 8, 1); }
      g.fillStyle = ready ? 'rgba(255,240,150,.55)' : 'rgba(255,248,208,.2)'; for (let y = hy + 38; y < by; y++) { const q = 5 + (ok - 5) * (y - hy - 38) / (by - hy - 38); g.fillRect(Math.round(x - q), y, Math.round(q * 2), 1); }
      A.draw(g, hopper(L.need[k]), x - 18, hy + j); A.draw(g, A.ing(L.need[k], 18), x - 9, hy + 9 + j);
    }
    // the belt, and the pads the hoppers aim at
    R('#3b1a30', 0, by, w, 17); R('#8a6a86', 0, by, w, 1); R('#6a4866', 0, by + 1, w, 4); const roll = (L.items.length ? L.items[0].x : 0) * gap() / z; for (let i = -1; i < w / 8 + 1; i++) R('#4a2a46', i * 8 + (roll % 8 + 8) % 8, by + 1, 1, 4);
    for (let x = 6, i = 0; x < w; x += 16, i++) { A.disc(g, '#8f8299', x, by + 10, 4); A.disc(g, '#c9bfd2', x - 1, by + 9, 2); const a = roll / 4 + i; R('#3b1a30', x + Math.cos(a) * 2.5, by + 10 + Math.sin(a) * 2.5); } R('#241020', 0, by + 16, w, 2);
    for (let k = 0; k < L.n; k++) { const ready = L.items.some(c => c.kind !== 'mouse' && !(c.has >> k & 1) && Math.abs(c.x + Sim.lineSpeed(L) * Sim.LINE.fall - k - 1) < Sim.LINE.ok * .8); R('#3b1a30', D(k + 1) - ok - 1, by, ok * 2 + 2, 4); R(ready ? '#ffe070' : '#d98aa0', D(k + 1) - ok, by + 1, ok * 2, 2); }
    for (const c of L.items) {
      const x = Math.round(D(c.x)); if (c.kind === 'mouse') { A.stand(g, A.mouse(28), x, by + 1); continue; }
      if (c.kind === 'gold') for (let i = 0; i < 8; i++) { const a = i * A.TAU / 8 + Math.floor(t * 8) / 8, q = 19 + (i + Math.floor(t * 6)) % 2 * 3; R('#ffd24a', x + Math.cos(a) * q - 1, by - 17 + Math.sin(a) * q - 1, 3, 3); R('#fffbe0', x + Math.cos(a) * q, by - 17 + Math.sin(a) * q); }
      const q = cake(c); A.stand(g, q, x, by + 2); L.need.forEach((i, k) => { const px = x + Math.round((k - (L.n - 1) / 2) * 5) - 2; R('#3b1a30', px, by + 6, 5, 5); R(c.has >> k & 1 ? '#7be08a' : '#fff3dc', px + 1, by + 7, 3, 3); });
    }
    for (const d of L.drops) { const q = 1 - d.t / Sim.LINE.fall; A.draw(g, A.ing(L.need[d.k], 14), D(d.k + 1) - 7, hy + 34 + q * (by - hy - 62)); }
    // the tray machine on the left, the packing crate on the right, and Biscuit watching
    const m = Math.round(D(.1)), e = Math.round(D(L.end));
    if (off() / z > 8) { R('#3b1a30', m - 45, by - 56, 46, 74); R('#2f9fb0', m - 44, by - 55, 44, 72); R('#6fcbd4', m - 44, by - 55, 2, 72); R('#1f7f8f', m - 8, by - 55, 8, 72); R('#3b1a30', m - 48, by - 60, 52, 6); R('#f4b740', m - 47, by - 59, 50, 4); R('#ffe48a', m - 47, by - 59, 50, 1); A.disc(g, '#1f7f8f', m - 24, by - 31, 14); A.disc(g, '#fff3dc', m - 24, by - 31, 12); A.draw(g, A.pixelize('case' + L.r, 22, 24, 20 / 92, 50, 40, q => A.cupcake(q, L.r, 1)), m - 35, by - 42); }
    if (w - e > 20) { R('#5c3322', e + 5, by - 9, 60, 32); for (let y = 0; y < 30; y += 6) { R('#c98a4e', e + 6, by - 8 + y, 58, 5); R('#e6b070', e + 6, by - 8 + y, 58, 1); } }
    const cx = Math.min(e - 4, w - 24), cy = Math.max(44, by - 48); R('#5c3322', cx - 21, cy, 43, 5); R('#c98a4e', cx - 20, cy, 41, 3); R('#e6b070', cx - 20, cy, 41, 1); A.stand(g, A.cat(44, mouth > .1 && Math.sin(t * 18) > -.3 ? 1 : 0), cx, cy);
    bits = bits.filter(b => (b.t += dt) < .6); for (const b of bits) { b.vy += 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const q = Math.max(1, b.r * (1 - b.t) * 1.4); R(b.c, b.x, b.y, q, q); }
    pops = pops.filter(p => (p.t += dt) < .7); for (const p of pops) { const q = A.text(p.s, z < 2 ? 15 : 12, '#fff6d8', true); A.draw(g, q, Math.max(1, Math.min(w - q.width - 1, p.x - q.width / 2)), p.y - p.t * 14); }
  }
  function stop(fin) { if (!L) return; cancelAnimationFrame(raf); const l = L; L = null; Snd.fast(false); $('#line').hidden = true; done(fin ? l : null); }
  document.addEventListener('pointerdown', e => { const b = e.target.closest('#keys button'); if (b) { e.preventDefault(); press(+b.dataset.k); } });
  document.addEventListener('click', e => { const b = e.target.closest('#keys button'); if (b && e.detail === 0) press(+b.dataset.k); });
  return { start, stop, press, size: () => L && size(), get on() { return !!L; }, hold(v) { held = v; last = performance.now(); }, get state() { return L; } };
})();
