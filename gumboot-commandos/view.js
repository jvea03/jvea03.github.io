'use strict';
// Gumboot Commandos: puts a moment of the game on the canvas, 240 pixels high, and looks after sparks, smoke and flying saucepans.
const View = (() => {
  const { put, text } = Art, { sin, cos, max, min, abs, floor, round, PI } = Math, H = 240, buf = document.createElement('canvas'), g = buf.getContext('2d', { alpha: false });
  let fx = [], shake = 0, t = 0, calm = false, flash = 0, goT = 0;
  const R = (a = 1, b = 0) => b + Math.random() * (a - b), add = o => { fx.push({ t: 0, vx: 0, vy: 0, g: 0, life: 30, ...o }); if (fx.length > 420) fx.splice(0, fx.length - 420); };
  const bits = (x, y, n, cols, sp = 2, o = {}) => { for (let i = 0; i < n; i++) { const a = R(PI * 2); add({ k: 'bit', x, y, vx: cos(a) * R(sp), vy: sin(a) * R(sp) - sp * .5, g: .14, life: R(40, 16), c: cols[floor(R(cols.length))], s: R() > .6 ? 3 : 2, ...o }); } };
  const puff = (x, y, n = 4, c = '#e8e0ee', sp = .8) => { for (let i = 0; i < n; i++) add({ k: 'puff', x: x + R(4, -4), y: y + R(2, -2), vx: R(sp, -sp), vy: R(-.1, -.7), r: R(5, 2), life: R(26, 14), c }); };
  const word = (x, y, s, c = '#ffffff', z = 1, life = 46) => add({ k: 'word', x, y, vy: -.5, s, c, z, life });
  const DUST = { beach: '#a8987a', swamp: '#6a6a4a', train: '#c8c8c8', canyon: '#b08860', docks: '#7a7068', fort: '#7a6a62' }, WATER = { beach: '#a8b8b0', swamp: '#6e7642', docks: '#8098a0', canyon: '#9a6a3c', fort: '#ffb03a', train: '#d8d8d8' };
  const NAMES = { H: ['M249!', '#9fc4e8'], S: ['M870 SHOTGUN!', '#f0c060'], R: ['RPG-7!', '#ff8a7a'], F: ['FLAMETHROWER!', '#ff9a4a'], B: ['M67 GRENADES +10', '#c8d08a'], '+': ['RATIONS!', '#a8e07a'], $: ['', ''] };
  function events(G) {
    const th = G.M.theme;
    for (const e of G.ev) {
      const { k, x, y } = e;
      if (k === 'boom') { const z = e.r > 42 ? 2 : e.r > 26 ? 1 : 0; add({ k: 'boom', x, y, z, v: floor(R(3)), life: 33 }); bits(x, y, 8 + z * 9, ['#ffc23a', '#f07a1e', '#26221f', '#4a4038'], 2.4 + z); for (let i = 0; i < 5 + z * 5; i++) add({ k: 'puff', x: x + R(14, -14) * (z + 1), y: y + R(4, -12), vx: R(.35, -.2), vy: R(-.25, -.8), r: R(9 + z * 3, 5), t: -floor(R(20, 8)), life: R(80, 45), c: ['#332f2b', '#45403a', '#26221f'][i % 3] }); shake = max(shake, 4 + z * 4); if (e.what) bits(x, y, 14, ['#8792a8', '#c2482f', '#c98a45'], 3.6, { s: 4, life: 60 }); if (z === 2) for (let i = 0; i < 3; i++) add({ k: 'boom', x: x + R(30, -30), y: y + R(20, -26), z: 1, v: i, t: -6 - i * 6, life: 33 }); }
      if (k === 'bossdown') { flash = 8; shake = 14; for (let i = 0; i < 9; i++) add({ k: 'boom', x: x + R(60, -60), y: y + R(20, -60), z: 2, v: i % 3, t: -i * 12, life: 33 }); }
      if (k === 'ko') { add({ k: 'ko', x, y: y + 12, what: e.what, vx: e.dir * (e.how === 'kick' ? 4.4 : 1.8), vy: e.how === 'kick' ? -4.4 : -3.2, g: .2, life: 70, dir: e.dir || 1 }); add({ k: 'pan', x, y: y - 14, vx: e.dir * R(1.6, .4), vy: R(-3.4, -4.6), g: .2, life: 70 }); puff(x, y, 5); if (e.how === 'boom') shake = max(shake, 3); }
      if (k === 'shot') { if (e.gun === 'S') { for (let i = 0; i < 16; i++) { const a = Math.atan2(e.dy, e.dx) + R(.32, -.32); add({ k: 'bit', x, y, vx: cos(a) * R(9, 3), vy: sin(a) * R(9, 3), life: R(14, 7), c: ['#fff3a0', '#ffd23f', '#ff8c2e'][i % 3], s: 3 }); } add({ k: 'boom', x: x + e.dx * 14, y: y + e.dy * 14, z: 0, v: 0, t: 6, life: 24 }); } if (e.gun !== 'F') add({ k: 'muzzle', x, y, life: 4, r: e.gun === 'P' ? 5 : 8 }); if (e.gun === 'R') { shake = max(shake, 4); puff(x - e.dx * 40, y - e.dy * 40, 9, '#8a8478', 1.8); } if (e.gun === 'S') shake = max(shake, 4); if (e.gun === 'H') shake = max(shake, 1.6); if (e.gun === 'H' || e.gun === 'P' || e.gun === 'S') add({ k: 'bit', x: x - e.dx * 12, y: y - e.dy * 12, vx: -e.dx * R(1.6, .6) + R(.6, -.6), vy: R(-1.6, -2.8), g: .2, life: 34, c: e.gun === 'S' ? '#b8302c' : '#d8a03a', s: 2 }); }
      if (k === 'kick') { add({ k: 'star', x, y, life: 10 }); word(x, y - 26, 'KICK!', '#ffd23f', 1, 30); shake = max(shake, 3); }
      if (k === 'spark' || k === 'tick') bits(x, y, k === 'tick' ? 1 : 3, ['#fff3a0', '#ffffff'], 1.6, { life: 12 }); if (k === 'ting') { bits(x, y, 4, ['#ffffff', '#c7d2dd'], 2, { life: 14 }); }
      if (k === 'dust') puff(x, y, 1, DUST[th], .4); if (k === 'land' || k === 'jump') puff(x, y, 3, DUST[th], .9); if (k === 'trail') puff(x, y, 1, '#d8d0e0', .2); if (k === 'puff' || k === 'back') puff(x, y, 7);
      if (k === 'crack') { const c = e.what === 'wall' ? ['#d8bd80', '#c7a96a'] : e.what === 'shield' ? ['#b4bfce', '#8792a8'] : ['#c98a45', '#a86c32']; bits(x, y, 12, c, 2.6, { s: 4, life: 40 }); }
      if (k === 'splash') { bits(x, y + 16, 16, [WATER[th], '#ffffff'], 3, { vy: undefined }); for (const f of fx.slice(-16)) if (f.vy === undefined) f.vy = -R(4, 1); }
      if (k === 'thud') { shake = max(shake, 7); puff(x - 20, y, 6, DUST[th], 1.8); puff(x + 20, y, 6, DUST[th], 1.8); } if (k === 'pop') bits(x, y, 7, ['#bfe9f5', '#ffffff'], 1.6, { g: 0, life: 14 }); if (k === 'pop1' || k === 'cannon') add({ k: 'muzzle', x, y, life: 5, r: k === 'cannon' ? 7 : 4 });
      if (k === 'pts') word(x, y, e.n, e.n >= 1000 ? '#ffd23f' : '#ffffff', e.n >= 2000 ? 2 : 1); if (k === 'huh') word(x, y - 6, '!', '#ffd23f', 2, 24); if (k === 'tell') add({ k: 'glint', x, y, life: 16 });
      if (k === 'got' && NAMES[e.item][0]) word(x, y - 16, NAMES[e.item][0], NAMES[e.item][1], 2, 60); if (k === 'thanks') word(x, y - 38, 'THANKS!', '#a8f07a', 1, 60); if (k === 'boot') { word(x, y - 24, 'GOLDEN GUMBOOT!', '#ffd23f', 2, 100); bits(x, y, 26, ['#ffd23f', '#fff3a0', '#ffffff'], 3.4, { life: 60 }); } if (k === 'dry') word(x, y, 'EMPTY', '#c7d2dd'); if (k === 'check') word(x + 40, Sim.floorAt(G, x) - 74, 'CHECKPOINT', '#a8f07a', 1, 80);
      if (k === 'ouch') { bits(x, y, 12, e.hero === 'hog' ? ['#6d4a3a', '#c9a888'] : ['#c9a03a', '#e8d8a0'], 2.4, { g: .05, life: 44 }); shake = max(shake, 5); } if (k === 'clang') { bits(x, y, 8, ['#ffffff', '#bfe9f5'], 2.6); shake = max(shake, 4); } if (k === 'go') goT = 200; if (k === 'lock' || k === 'boss') goT = 0; if (k === 'rage') shake = 12; if (k === 'door') puff(x - 10, y, 5);
    }
  }
  function tick() { t++; if (shake) shake = max(0, shake * .86 - .1); if (flash) flash--; if (goT) goT--; for (const f of fx) { f.t++; if (f.t < 0) continue; f.vy += f.g; f.x += f.vx; f.y += f.vy; } fx = fx.filter(f => f.t < f.life); }
  function sparks(top) {
    for (const f of fx) { if (f.t < 0) continue; const { k, x, y } = f, late = f.t / f.life;
      if (top !== (k === 'word' || k === 'glint' || k === 'star')) continue;
      if (k === 'bit') { if (late > .7 && f.t % 2) continue; g.fillStyle = f.c; g.fillRect(round(x), round(y), f.s, f.s); }
      if (k === 'puff') { const r = round(f.r * (1 - late * .6)); g.fillStyle = f.c; g.fillRect(round(x - r), round(y - r * .6), r * 2, round(r * 1.2)); g.fillRect(round(x - r * .6), round(y - r), round(r * 1.2), r * 2); }
      if (k === 'boom') put(g, Art.boom(f.z, f.v, min(10, floor(f.t / 3))), x, y); if (k === 'muzzle') { const r = f.r * (1 - late * .5); g.fillStyle = '#ffd23f'; g.fillRect(round(x - r), round(y - r / 2), round(r * 2), round(r)); g.fillRect(round(x - r / 2), round(y - r), round(r), round(r * 2)); g.fillStyle = '#ffffff'; g.fillRect(round(x - r / 2), round(y - r / 2), round(r), round(r)); }
      if (k === 'ko' || k === 'pan') { g.save(); g.translate(round(x), round(y - 14)); g.rotate((k === 'pan' ? f.t * .3 : min(f.t, 30) * .09) * (f.dir || 1)); if (k === 'pan') { const s = Art.spr('flypan', 30, 22, 15, 17, c => Art.pan(c)); g.drawImage(s.c, -s.ox, -s.oy + 6); } else { const s = Art.walrus({ k: f.what, vx: 0, walk: 0, st: 'alert', t: 0, armour: 0, air: 1 }, 0, { ko: 1, flash: f.t < 4 }); g.scale(-f.dir, 1); g.drawImage(s.c, -s.ox, -s.oy + 14); } g.restore(); }
      if (k === 'star' || k === 'glint') { const r = k === 'star' ? 6 + f.t : 7 * sin(late * PI); g.fillStyle = k === 'star' ? '#ffffff' : '#ff5a7a'; g.fillRect(round(x - r), round(y - 1), round(r * 2), 2); g.fillRect(round(x - 1), round(y - r), 2, round(r * 2)); g.fillStyle = '#ffffff'; g.fillRect(round(x - 1), round(y - 1), 3, 3); }
      if (k === 'word') text(g, f.s, x, y, f.c, f.z);
    }
  }
  function draw(G, vw) {
    if (buf.width !== vw || buf.height !== H) { buf.width = vw; buf.height = H; } g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0);
    const th = G.M.theme, L = G.L, s = calm ? 0 : shake, rattle = th === 'train' && !calm && t % 46 < 3 ? 1 : 0, cam = { x: max(0, round(G.cam.x + sin(t * 1.7) * s * .5)), y: round(G.cam.y + cos(t * 2.3) * s * .5 + rattle) }, near = (x, m = 60) => x > cam.x - m && x < cam.x + vw + m;
    Scenery.dress(L, th); Scenery.back(g, th, cam, vw, t); g.translate(-cam.x, -cam.y);
    for (const d of L.deco) if (near(d.x)) { put(g, Scenery.deco(d.k), d.x, d.y); if (d.k === 'wreck' && t % 9 === 0) add({ k: 'puff', x: d.x - 14 + R(4, -4), y: d.y - 24, vx: R(.4, .1), vy: R(-.5, -.9), r: R(6, 3), life: R(80, 50), c: R() > .5 ? '#26221f' : '#3a3632' }); }
    Scenery.platforms(g, L, th, cam, vw);
    for (const f of G.foes) if (f.k === 'diver' && near(f.x)) put(g, Art.walrus({ ...f, air: 1 }, t, { flash: f.flash > 2 }), f.x, f.y, f.face < 0);
    Scenery.land(g, L, th, cam, vw, t);
    for (const f of G.foes) if (f.k === 'hut' && near(f.x)) put(g, Art.hut(f, th, f.flash > 3), f.x, f.y);
    for (const o of G.props) if (near(o.x)) { if (o.fall) { put(g, brolly(), o.x, o.y - 18); } put(g, Art[o.k](o.flash > 2), o.x, o.y); }
    for (const c of G.caps) if (c.st !== 'gone' && near(c.x)) { put(g, Art.captive(c, t), c.x, c.y, c.st === 'free' && c.t > 60); if (c.st === 'tied' && t % 120 < 60) text(g, 'HELP!', c.x, c.y - 42, '#ffffff'); }
    if (L.boot && !G.boot && near(L.boot.x)) put(g, Art.golden(t), L.boot.x, L.boot.y + round(sin(t / 14) * 2) - 2);
    for (const u of G.tubs) if (near(u.x)) { put(g, Art.tub(-.35, 0, { face: u.face }), u.x, u.y); if (t % 60 < 36) text(g, 'HOP IN!', u.x, u.y - 58, '#a8f07a'); }
    for (const it of G.items) put(g, Art.item(it.k, t), it.x, it.y - (it.on ? round(1 + sin(t / 10)) : 0));
    if (G.boss && (G.boss.hp > 0 || G.won < 100)) BossArt.draw(g, G.boss, t, Sim.ground(G, L.bossX + 100));
    for (const f of G.foes) if (near(f.x) && f.k !== 'hut' && f.k !== 'diver') {
      const fl = f.flash > 2, left = f.face < 0; if (f.k === 'nest') put(g, Art.nest(f), f.x, f.y, left); else if (f.k === 'copter') put(g, Art.copter(t, f.face, fl), f.x, f.y + 10, left); else if (f.k === 'tank') put(g, Art.tank(f, fl), f.x, f.y, left);
      else { if (f.k === 'umbrella') put(g, brolly(), f.x, f.y - 24); put(g, Art.walrus(f.k === 'umbrella' ? { ...f, vx: 0, air: 1 } : f, t, { flash: fl }), f.x, f.y, left); }
    }
    for (const p of G.players) {
      if (p.out || (p.inv && !p.dead && !G.won && !G.ghost && p.inv % 8 < 3 && p.inv < 150 && !p.tub)) continue; const left = p.face < 0;
      if (p.dead) { g.save(); g.translate(round(p.x), round(p.y - 14)); g.rotate(p.dead * -.12 * p.face); const s0 = Art.hero({ ...p, on: false, aim: 'f', shot: 0, toss: 0, kick: 0 }, {}); g.drawImage(s0.c, -s0.ox, -s0.oy + 14); g.restore(); continue; }
      if (p.tub) { const u = p.tub; put(g, Art.pilot(p.hero, floor(t / 14)), p.x - p.face * 9, p.y - 37, left); put(g, Art.tub(p.ang, p.walk * p.face, { face: p.face, air: !p.on, flash: u.flash > 5 }), p.x, p.y); for (let i = 0; i < 8; i++) { g.fillStyle = Art.INK; g.fillRect(round(p.x) - 17 + i * 4, round(p.y) - 66, 5, 5); } for (let i = 0; i < 8; i++) { g.fillStyle = i < u.hp ? '#a8f07a' : '#5a4a5e'; g.fillRect(round(p.x) - 16 + i * 4, round(p.y) - 65, 3, 3); } continue; }
      put(g, Art.hero(p, { t, happy: G.won > 40 && p.on, pose: G.won > 40 && p.on ? 'idle' : null }), p.x, p.y - (G.won > 40 && p.on ? round(abs(sin(t / 8)) * 5) : 0), left);
      if (G.players.length > 1) text(g, p.i + 1, p.x, p.y - 48, p.i ? '#7fe0f0' : '#ffd23f');
    }
    for (const q of G.shots) q.k === 'rocket' ? put(g, Art.rocketArt(Math.atan2(q.vy, q.vx), 0), q.x, q.y) : q.k === 'flame' ? put(g, Art.flame(min(6, floor((34 - q.life) / 5))), q.x, q.y, q.vx < 0) : (q.k === 'slug' || q.k === 'pea') && (abs(q.vy) > 1 || q.vx < 0) ? (g.save(), g.translate(round(q.x), round(q.y)), g.rotate(Math.atan2(q.vy, q.vx)), g.drawImage(Art.shotArt[q.k]().c, q.k === 'pea' ? -7 : -9, -4), g.restore()) : put(g, Art.shotArt[q.k](), q.x, q.y);
    for (const b of G.bombs) if (b.t >= 0) put(g, Art.shotArt[b.shell ? 'shell' : 'cherry'](), b.x, b.y);
    for (const b of G.bolts) { if (b.k === 'rocket') put(g, Art.rocketArt(Math.atan2(b.vy, b.vx), 1), b.x, b.y); else if (b.k === 'barrel') put(g, Art.roll((floor(b.x / 6) % 8 + 8) % 8), b.x, b.y); else if (b.k === 'wave') { put(g, Art.wave((t >> 2) & 3), b.x, b.y + 1, b.vx < 0); if (t % 4 === 0) puff(b.x, b.y, 1, DUST[th]); } else put(g, Art.shotArt[b.k](), b.x, b.y); }
    for (const z of G.zones) zone(G, z);
    sparks(false); glow(G); g.setTransform(1, 0, 0, 1, 0, 0); weather(th, cam, vw); g.drawImage(edge(vw), 0, 0); g.translate(-cam.x, -cam.y); sparks(true); g.setTransform(1, 0, 0, 1, 0, 0);
    if (flash && !calm) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, vw, H); } if (goT && goT % 40 > 14) { text(g, 'GO', vw - 42, 92, '#ffd23f', 4); g.fillStyle = Art.INK; for (let i = 0; i < 9; i++) g.fillRect(vw - 22 + i, 93 + i, 2, 20 - i * 2); g.fillStyle = '#ffd23f'; for (let i = 0; i < 7; i++) g.fillRect(vw - 21 + i, 95 + i, 1, 16 - i * 2); }
    return buf;
  }
  // Gunfire and explosions light up whatever is around them.
  const lights = {}; function light(r) { return lights[r] ||= Art.pixel(r * 2, r * 2, c => { for (const [k, col] of [[1, '#1c0e04'], [.72, '#33190a'], [.45, '#4d2a10'], [.22, '#6b4420']]) Art.dot(c, col, r, r, r * k); }, null, false, null); }
  function glow(G) { g.globalCompositeOperation = 'lighter'; for (const f of fx) if (f.t >= 0 && (f.k === 'muzzle' || (f.k === 'boom' && f.t < 14))) { const r = f.k === 'boom' ? [44, 70, 100][f.z] : f.r * 7 | 0; g.drawImage(light(r), round(f.x - r), round(f.y - r)); } for (const q of G.shots) if (q.k === 'flame' || q.k === 'rocket') g.drawImage(light(30), round(q.x - 30), round(q.y - 30)); g.globalCompositeOperation = 'source-over'; }
  const wrap = (v, n) => ((v % n) + n) % n;
  function weather(th, cam, vw) {
    const fall = { beach: 34, swamp: 60, docks: 130 }[th];
    if (fall) { g.fillStyle = th === 'docks' ? '#9fb0b866' : '#b8c0b84d'; for (let i = 0; i < fall; i++) { const v = 6 + i % 3 * 1.5, y = wrap(i * 97 + t * v, H + 20) - 10, x = wrap(i * 61.7 - t * v * .3 - cam.x * .8, vw); for (let k = 0; k < 3; k++) g.fillRect(round(x - k), round(y + k * 3), 1, 3); } if (th === 'docks' && !calm && t % 610 < 5) { g.fillStyle = '#c8d8e850'; g.fillRect(0, 0, vw, H); } }
    if (th === 'train') { g.fillStyle = '#d8d8d8cc'; for (let i = 0; i < 90; i++) { const v = .7 + i % 4 * .4; g.fillRect(round(wrap(i * 53 - t * (3 + v * 2) - cam.x, vw)), round(wrap(i * 37 + t * v + sin(t / 20 + i) * 6, H)), i % 5 ? 1 : 2, i % 5 ? 1 : 2); } }
    if (th === 'canyon') { g.fillStyle = '#d8b07a70'; for (let i = 0; i < 60; i++) g.fillRect(round(wrap(i * 71 - t * (2 + i % 4) - cam.x, vw)), round(wrap(i * 43 + sin(t / 30 + i) * 8, H)), 3 + i % 5, 1); }
    if (th === 'fort') for (let i = 0; i < 50; i++) { g.fillStyle = i % 3 ? '#8a807a90' : (t + i * 9) % 30 < 20 ? '#ff8a2a' : '#b8401c'; g.fillRect(round(wrap(i * 59 + sin(t / 25 + i) * 12 - cam.x * .7, vw)), round(i % 3 ? wrap(i * 41 + t * .6, H) : H - wrap(i * 41 + t * (.6 + i % 4 * .25), H)), i % 7 ? 1 : 2, i % 7 ? 1 : 2); }
  }
  let rim = null; function edge(vw) {   // dark corners, in checkered pixels
    if (rim && rim.width === vw) return rim; rim = document.createElement('canvas'); rim.width = vw; rim.height = H; const q = rim.getContext('2d'), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < vw; x++) { const dx = abs(x / vw - .5) * 2, dy = abs(y / H - .5) * 2, k = max(0, (dx ** 3 + dy ** 3) * .62 - .34); if (k * 16 > B4[(y & 3) * 4 + (x & 3)]) { q.fillStyle = '#0c0a084d'; q.fillRect(x, y, 1, 1); } } return rim;
  }
  const brolly = () => Art.spr('brolly', 60, 50, 30, 46, c => { for (const x of [-22, -8, 8, 22]) Art.line(c, Art.INK, 1, x, -20, 0, 2); Art.shape(c, '#77785a', c2 => { c2.moveTo(-25, -18); c2.quadraticCurveTo(-22, -43, 0, -43); c2.quadraticCurveTo(22, -43, 25, -18); c2.quadraticCurveTo(17, -24, 9, -18); c2.quadraticCurveTo(0, -24, -9, -18); c2.quadraticCurveTo(-17, -24, -25, -18); }, { d: 2.4 }); for (const s of [-1, 1]) { c.strokeStyle = Art.INK; c.lineWidth = 1; c.beginPath(); c.moveTo(s * 9, -18); c.quadraticCurveTo(s * 9, -36, 0, -42); c.stroke(); } });   // a parachute
  function zone(G, z) {
    const [a, b, c, d] = z.b.map(round), warn = z.t <= z.tell, on = t % 8 < 5;
    if (z.k === 'mark') { if (on) { g.fillStyle = '#ff4f6a'; g.fillRect(a, d - 2, c - a, 2); g.fillRect(a, d - 6, 2, 6); g.fillRect(c - 2, d - 6, 2, 6); } text(g, '!', (a + c) / 2 + 1, d - 24, '#ff7a8a', 2); }
    if (z.k === 'tongue') { if (warn) { if (on) { g.fillStyle = '#ff7a9a'; for (let x = a; x < c; x += 10) g.fillRect(x, round((b + d) / 2), 5, 2); } } else { const k = min(1, (z.t - z.tell) / 5, (z.tell + z.len - z.t) / 6 + .1), w = round((c - a) * k), x = z.face < 0 ? c - w : a; g.fillStyle = Art.INK; g.fillRect(x - 1, b, w + 2, d - b); g.fillStyle = '#ff7a9a'; g.fillRect(x, b + 1, w, d - b - 2); g.fillStyle = '#ffb0c4'; g.fillRect(x, b + 2, w, 2); const e = z.face < 0 ? x : x + w; g.fillStyle = Art.INK; g.fillRect(e - 8, b - 4, 16, d - b + 8); g.fillStyle = '#ff7a9a'; g.fillRect(e - 7, b - 3, 14, d - b + 6); } }
    if (z.k === 'fist') { const m = (a + c) / 2, late = z.t - z.tell, up = warn ? 92 + (z.t > 40 ? sin(t) * 2 : 0) : late < 0 ? 0 : late < 14 ? 0 : (late - 14) * 5; if (warn && on) { g.fillStyle = '#ff4f6a'; g.fillRect(a, d - 2, c - a, 2); } put(g, BossArt.fist, m, d - up); }
    if (z.k === 'laser') { const B = G.boss, ex = B.x - 22, ey = B.y - 101, m = (a + c) / 2; if (warn) { if (on) { g.strokeStyle = '#ff5a7a'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex, ey); g.lineTo(G.cam.x + 8, d); g.stroke(); } text(g, '!', G.cam.x + 14, d - 26, '#ff7a8a', 2); } else { for (const [w, col] of [[9, '#ff4f6a'], [5, '#ffb0c4'], [2, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(ex, ey); g.lineTo(m, d); g.stroke(); } if (t % 2) bits(m, d, 2, ['#ffd23f', '#ff8c2e', '#ffffff'], 2.4, { life: 16 }); g.fillStyle = '#ffffff'; g.fillRect(a, d - 5, c - a, 5); } }
  }
  const reset = () => { fx = []; shake = flash = goT = 0; };
  return { events, tick, draw, reset, set calm(v) { calm = v; }, get t() { return t; } };
})();
