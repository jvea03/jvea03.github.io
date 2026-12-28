// Lantern Legends: battle rules, drawing, sound, menus and saving.
const $ = s => document.querySelector(s), KEY = 'lantern-legends-1';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.random() * a.length | 0], fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'm' : n >= 1e4 ? (n / 1e3 | 0) + 'k' : String(Math.round(n));

/* ---------- save ---------- */
let S = { gems: 0, embers: 150, seals: 2, lv: 1, heroes: {}, squad: [], st: [], best: 0, pity: 0, seen: {}, auto: false, fast: false, mute: false, t: Date.now() };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
let wiped = false; const save = () => { if (wiped) return; S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const cleared = () => { let n = 0; while (S.st[n]) n++; return n; };
const MAXLV = 50, MAXRANK = 5;
const lvCost = l => Math.round(80 * 1.115 ** (l - 1)), pullCost = n => n === 10 ? 900 : 100;
const BAL = { g: 1.12, hp: 800, atk: 150, bhp: 13000, batk: 260 };
const stageM = i => BAL.g ** i, waveM = w => 1.085 ** (w - 1);

/* ---------- battle ---------- */
function heroUnit(id, sv = S.heroes[id] || { r: 0 }, lv = S.lv) {
  const h = HERO[id], R = ROLES[h.role], k = RAR[h.r].k * 1.05 ** (lv - 1) * (1 + .12 * sv.r) * (sv.aw ? 1.25 : 1), c = { atk: 1, hp: 1, spd: 1, en: 1, crit: .08 };
  if (sv.c) c[CRESTS[sv.c[0]][1]] += CREST_T[sv.c[1]][1];
  const hp = R.hp * k * c.hp;
  return { hero: 1, id, h, aw: sv.aw, el: h.el, role: h.role, far: h.far || R.far, u: h.u, ub: sv.aw ? 1.3 : 1, hp, max: hp, atk: R.atk * k * c.atk, int: R.int / c.spd, en: c.en, crit: c.crit, energy: 25 };
}
const power = id => { const u = heroUnit(id); return Math.round(u.max / 14 + u.atk * 1.2 / u.int + u.atk * u.en * .3); };
function mobUnit(m, M, el) { const hp = BAL.hp * M * rnd(1.1, .9); return { mob: m, el, hp, max: hp, atk: BAL.atk * M, int: rnd(2, 1.6), far: m[0] === 'wisp' || m[0] === 'moth', crit: .04 }; }
function bossUnit(b, M) { const hp = BAL.bhp * M; return { boss: b, el: b[2], hp, max: hp, atk: BAL.batk * M, int: 1.7, crit: .05, next: 9 }; }
function stageWaves(i) {
  const R = REALMS[i / 5 | 0], k = i % 5, M = stageM(i), w = [];
  for (let n = 0; n < 3; n++) { const c = Math.min(4, 2 + (k + n >> 1)); w.push(Array.from({ length: c }, () => mobUnit(pick(R.mobs), M * (.85 + n * .1), R.el))); }
  if (k === 4) w[2] = [bossUnit(R.boss, M)]; return w;
}
function endlessWave(w) { const R = REALMS[((w - 1) / 5 | 0) % 6], M = waveM(w); return w % 5 === 0 ? [bossUnit(R.boss, M * .75)] : Array.from({ length: Math.min(4, 2 + (w % 5)) }, () => mobUnit(pick(R.mobs), M, R.el)); }

class Battle {
  constructor(ids, next, hook = {}) {
    this.team = ids.map((id, i) => Object.assign(heroUnit(id), { slot: i })); this.next = next; this.hook = hook; this.w = 0; this.t = 0; this.q = []; this.foes = []; this.chain = 0; this.chainT = 0; this.over = 0; this.auto = false; this.autoT = 0;
    for (const u of this.team) Object.assign(u, { cd: rnd(1, .4), stun: 0, haste: 0, might: 0, burn: 0, shield: 0 });
    this.wave();
  }
  fire(n, ...a) { this.hook[n] && this.hook[n](...a); }
  after(t, f) { this.q.push([this.t + t, f]); }
  wave() {
    const f = this.next(this.w + 1); if (!f) { this.over = 1; return this.fire('end', true); }
    this.w++; this.gap = 0; this.foes = f; f.forEach((u, i) => Object.assign(u, { slot: i, born: this.t, cd: rnd(2.2, 1.2), stun: 0, haste: 0, might: 0, burn: 0, shield: 0 }));
    if (this.w > 1) for (const u of this.team) if (u.hp > 0) this.heal(u, u.max * .12, 1);
    this.fire('wave', this.w, f);
  }
  up(l) { return l.filter(u => u.hp > 0); }
  target(u) {
    const l = this.up(u.hero ? this.foes : this.team); if (!l.length) return null;
    if (u.hero) return l.reduce((a, b) => (b.hp / b.max < a.hp / a.max - .05 ? b : a));
    const w = l.map(x => x.role === 'guard' ? 5 : x.role === 'striker' ? 1.6 : 1); let r = rnd(w.reduce((a, b) => a + b)); return l.find((x, i) => (r -= w[i]) <= 0) || l[0];
  }
  hurt(a, b, m, big) {
    if (!b || b.hp <= 0) return 0;
    let d = a.atk * a_m(a) * m * rnd(1.1, .9), adv = BEATS[a.el] === b.el ? 1 : BEATS[b.el] === a.el ? -1 : 0; if (adv > 0) d *= 1.3; if (adv < 0) d *= .8;
    const crit = Math.random() < a.crit; if (crit) d *= 1.7; if (b.down > 0) d *= 1.5; d = Math.max(1, Math.round(d)); const full = d;
    if (b.shield > 0) { const s = Math.min(b.shield, d); b.shield -= s; d -= s; }
    b.hp -= d; b.flash = .09; if (b.hero) b.energy = Math.min(100, b.energy + 4 * b.en);
    this.fire('hit', a, b, full, crit, big, adv); if (b.hp <= 0) { b.hp = 0; b.dead = this.t; b.charge = 0; this.fire('die', b); } return full;
  }
  heal(u, n, quiet) { if (u.hp <= 0) return; const g = Math.min(u.max - u.hp, n); u.hp += g; if (g > 1 && !quiet) this.fire('heal', u, g); }
  attack(u) {
    const t = this.target(u); if (!t) return; u.act = { t: this.t, to: t };
    this.after(u.far ? .42 : .3, () => { if (u.hp <= 0 || u.stun > 0) return; this.hurt(u, t, 1); if (u.hero) { u.energy = Math.min(100, u.energy + 9 * u.en); if (u.role === 'healer') { const l = this.up(this.team).reduce((a, b) => b.hp / b.max < a.hp / a.max ? b : a); this.heal(l, u.atk * 1.1); } } });
    if (u.far) this.after(.16, () => u.hp > 0 && this.fire('shot', u, t));
  }
  ready(u) { return !this.over && u.hp > 0 && u.energy >= 100 && u.stun <= 0 && this.up(this.foes).length > 0; }
  ult(u) {
    if (!this.ready(u)) return false; const U = u.u; u.energy = 0; this.chain = this.chainT > 0 ? Math.min(4, this.chain + 1) : 1; this.chainT = 3.2; const m = u.ub * [1, 1.2, 1.4, 1.7][this.chain - 1]; u.cast = this.t; u.act = null; u.cd = 1;
    this.fire('ult', u, this.chain);
    this.after(.28, () => {
      const f = this.up(this.foes), list = U.hit === 'all' ? f : U.hit ? [f.reduce((a, b) => b.boss || b.hp > a.hp ? b : a, f[0])].filter(Boolean) : [];
      this.fire('blast', u, list);
      list.forEach((t, i) => { for (let k = 0; k < 3; k++) this.after(.1 + k * .11 + i * .03, () => this.hurt(u, t, U.m * m / 3, 1)); if (U.stun && !t.boss) t.stun = Math.max(t.stun, U.stun); if (U.burn) { t.burn = U.burn; t.burnBy = u; } });
      const b = f.find(x => x.charge > 0); if (b) { b.brk -= u.role === 'guard' ? 2 : 1; if (b.brk <= 0) { b.charge = 0; b.stun = 4.5; b.down = 4.5; b.next = 11; this.fire('broke', b); } }
      if (U.revive) for (const t of this.team) if (t.hp <= 0) { t.hp = 1; t.dead = 0; t.cd = 1; this.fire('revive', t); }
      for (const t of this.up(this.team)) { if (U.heal) this.heal(t, t.max * U.heal * m); if (U.shield) t.shield = Math.max(t.shield, u.max * U.shield * .55 * m); if (U.might) t.might = U.might; if (U.haste) t.haste = U.haste; }
    });
    return true;
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.chainT -= dt; this.autoT -= dt;
    for (let i = 0; i < this.q.length; i++) if (this.q[i][0] <= this.t) { this.q.splice(i--, 1)[0][1](); if (this.over) return; }
    for (const u of [...this.team, ...this.foes]) {
      if (u.hp <= 0) continue; for (const k of ['stun', 'haste', 'might', 'down', 'flash']) if (u[k] > 0) u[k] -= dt;
      if (u.burn > 0) { const o = u.burn; u.burn -= dt; if (Math.ceil(o) !== Math.ceil(u.burn)) this.hurt(u.burnBy, u, .35); if (u.hp <= 0) continue; }
      if (u.stun > 0) continue; if (u.hero) u.energy = Math.min(100, u.energy + 3 * dt * u.en);
      if (u.boss) {
        if (u.charge > 0) { u.charge -= dt; if (u.charge <= 0) { u.next = 10; u.act = { t: this.t, to: this.target(u) }; this.fire('slam', u); for (const t of this.up(this.team)) this.hurt(u, t, 4.2, 1); } continue; }
        u.next -= dt; if (u.next <= 0) { u.charge = u.full = 5.5; u.brk = 2; this.fire('charge', u); continue; }
      }
      u.cd -= dt * (u.haste > 0 ? 1.5 : 1); if (u.cd <= 0 && !(u.cast > this.t - .7)) { u.cd = u.int * rnd(1.08, .92); this.attack(u); }
    }
    if (this.auto && this.autoT <= 0) { const hurtOne = this.team.some(t => t.hp < t.max * .72), u = this.team.find(x => this.ready(x) && (!x.u.heal || x.u.might || hurtOne)); if (u) { this.ult(u); this.autoT = 1.1; } }
    if (!this.up(this.team).length) { this.over = 1; return this.fire('end', false); }
    if (!this.up(this.foes).length) { this.gap += dt; if (this.gap > 1) this.wave(); }
  }
}
const a_m = a => a.might > 0 ? 1.35 : 1;

/* ---------- sound ---------- */
let AC, out, musT = 0, musI = 0;
function wake() { if (S.mute) return; if (!AC) { try { AC = new AudioContext(); out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination); } catch { return; } } if (AC.state === 'suspended') AC.resume(); }
function tone(f, d, o = {}) { if (!AC || S.mute || AC.state !== 'running') return; const t = AC.currentTime + (o.at || 0), a = AC.createOscillator(), g = AC.createGain(); a.type = o.w || 'square'; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(o.v || .06, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); a.connect(g).connect(out); a.start(t); a.stop(t + d); }
function noise(d, v = .1, fq = 1800) { if (!AC || S.mute || AC.state !== 'running') return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start(); }
const SFX = { hit: () => { noise(.07, .1, 2400); tone(190, .06, { to: 90, v: .04 }); }, crit: () => { noise(.12, .16, 3400); tone(420, .1, { to: 120, v: .06 }); }, shot: () => tone(880, .08, { to: 520, v: .025, w: 'triangle' }), heal: () => [660, 880].forEach((f, i) => tone(f, .16, { at: i * .06, v: .04, w: 'triangle' })), ult: () => { [392, 587, 784, 1175].forEach((f, i) => tone(f, .2, { at: i * .05, v: .06 })); noise(.4, .08, 900); }, boom: () => { noise(.5, .25, 700); tone(130, .4, { to: 40, v: .14, w: 'triangle' }); }, warn: () => [220, 233, 220, 233].forEach((f, i) => tone(f, .16, { at: i * .17, v: .07, w: 'sawtooth' })), tap: () => tone(620, .05, { v: .03, w: 'triangle' }), lit: r => [523, 659, 784, 1047, 1319].slice(0, 2 + r).forEach((f, i) => tone(f, .25, { at: i * .08, v: .06, w: 'triangle' })), win: () => [523, 587, 784, 1047, 1175, 1568].forEach((f, i) => tone(f, .3, { at: i * .1, v: .06 })), lose: () => [440, 392, 330, 262].forEach((f, i) => tone(f, .35, { at: i * .16, v: .05, w: 'triangle' })) };
const TUNE = [0, 2, 4, 3, 2, 0, -1, 0, 2, 4, 5, 4, 3, 2, 3, -1, 5, 4, 5, 6, 4, 3, 2, 3, 4, 2, 0, 2, 3, 2, 0, -1], SCALE = [293.7, 329.6, 440, 493.9, 587.3, 659.3, 880];
function music(dt) { if (!AC || S.mute || document.hidden) return; musT -= dt; if (musT > 0) return; const fast = B && !B.over; musT = fast ? .2 : .3; const n = TUNE[musI % 32]; if (n >= 0) tone(SCALE[n], .32, { v: .016, w: 'triangle' }); if (musI % 4 === 0) tone([73.4, 98, 110, 82.4][(musI >> 3) % 4], .5, { v: .05, w: 'triangle' }); if (fast && musI % 2 === 0) noise(.03, .02, 5000); musI++; }

/* ---------- drawing ---------- */
const cv = $('#view'), g = cv.getContext('2d');
let W, H, sc, gy, tall, bg, bgN = -1, B = null, fx = [], parts = [], shake = 0, stop = 0, cut = null, clock = 0, endless = false, stage = 0, paused = false;
const cache = {};
function spr(u, f) {
  const k = (u.hero ? u.id + (u.aw ? '*' : '') : (u.boss || u.mob).join()) + f;
  return cache[k] || (cache[k] = (u.hero ? Art.hero(u.h, f, u.aw) : u.boss ? Art.boss(u.boss[0], f) : Art.mob(...u.mob, f)).canvas(u.aw ? '#ffe27a' : null));
}
function white(c) { if (!c.w) { c.w = document.createElement('canvas'); c.w.width = c.width; c.w.height = c.height; const x = c.w.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } return c.w; }
function size() {
  const w = innerWidth, h = innerHeight; sc = Math.max(1, Math.round(Math.min(w / 200, h / 185))); W = cv.width = Math.ceil(w / sc); H = cv.height = Math.ceil(h / sc); tall = H > W * 1.1;
  gy = Math.round(tall ? H * .46 : B ? H - (h < 461 ? 90 : 128) / sc - Math.max(43, H * .2) : H * (h < 461 ? .5 : .62)); g.imageSmoothingEnabled = false; bgN = -1;
}
const setBg = n => { if (n !== bgN) { bgN = n; bg = Art.scene(W, H, gy, n); } };
const feet = u => { if (!B) { const n = S.squad.length, i = [1, 2, 0, 3][u.slot]; return [W * (n < 4 ? (u.slot + 1) / (n + 1) : .17 + i * .215), gy + (tall ? 24 : 9) + (i & 1) * 7]; }
   const s = tall ? 44 : Math.min(28, (H - gy) * .42), b = u.slot & 1, back = u.slot > 1; const y = gy + 6 + b * s + (back ? s * .3 : 0), st = tall ? .04 : .1, sx = u.hero ? (back ? .12 : .34) + b * st : u.boss ? (tall ? .74 : .77) : (back ? .91 : .72) - b * st; return [W * sx, u.boss ? gy + s * .95 : y]; };
const mid = u => { const [x, y] = feet(u); return [x, y - (u.boss ? 36 : 18)]; };
const FONT = { 0: 'f999f', 1: '26227', 2: 'f1f8f', 3: 'f171f', 4: '99f11', 5: 'f8f1f', 6: 'f8f9f', 7: 'f1244', 8: 'f9f9f', 9: 'f9f1f', '+': '04e40', k: '8aca9', m: '0f999', '.': '00006' };
function num(s, x, y, c, k = 1) { x = Math.round(x - s.length * 2.5 * k); y = Math.round(y); for (const pass of [1, 0]) for (let i = 0; i < s.length; i++) { const f = FONT[s[i]]; if (!f) continue; for (let r = 0; r < 5; r++) for (let b = 0; b < 4; b++) if (parseInt(f[r], 16) >> (3 - b) & 1) { const px = x + (i * 5 + b) * k, py = y + r * k; if (pass) { g.fillStyle = '#21163a'; g.fillRect(px - 1, py - 1, k + 2, k + 2); } else { g.fillStyle = c; g.fillRect(px, py, k, k); } } } }
const spark = (x, y, c, n, v = 60, o = {}) => { for (let i = 0; i < n && parts.length < 500; i++) { const a = rnd(6.28), s = rnd(v, v * .2); parts.push({ x, y, vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s + (o.vy || 0), g: o.g ?? 90, l: rnd(.7, .3), c: Array.isArray(c) ? pick(c) : c, s: rnd() < .4 ? 3 : 2 }); } };
const VC = { fire: ['#ff6b35', '#ffb52e', '#fff0a0'], water: ['#2f9df0', '#8fe8ff', '#ffffff'], leaf: ['#4fb83d', '#a8e860', '#f0ffb0'], light: ['#ffd23e', '#fff3b0', '#ffffff'], dark: ['#9254dc', '#e08aff', '#3b1f6a'] };
const addFx = (l, d) => fx.push({ t: 0, l, d });
function blastFx(u, list) {
  const c = VC[u.el]; SFX.boom(); shake = calm ? 0 : 7;
  for (const t of list) {
    const [x, y] = feet(t), big = t.boss ? 1.6 : 1, w = 15 * big;
    if (u.el === 'fire') addFx(.7, k => { for (let i = 0; i < 9; i++) { const h = (1 - k) * 74 * big * (1 - Math.abs(i - 4) / 6) * (.8 + .2 * Math.sin(k * 40 + i)); g.fillStyle = c[Math.min(2, 2 - Math.abs(i - 4) / 1.6 | 0)]; g.fillRect(x - w + i * w / 4.5, y - h, w / 4 + 1, h); } if (Math.random() < .6) spark(x + rnd(w, -w), y - 20, c, 2, 30, { g: -120 }); });
    if (u.el === 'light') addFx(.6, k => { const q = w * (1 - k) * 1.1; for (const [i, m] of [[0, 1], [1, .65], [2, .3]]) { g.fillStyle = c[i]; g.fillRect(x - q * m, 0, q * m * 2, y); } if (Math.random() < .5) spark(x, y, c, 3, 70, { vy: -60 }); });
    if (u.el === 'leaf') addFx(.7, k => { for (let i = 0; i < 5; i++) { const h = Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * (k > .7 ? (1 - k) / .3 : 1) * (26 + (i % 2) * 16) * big, px = x - w + i * w / 2; g.fillStyle = c[i % 2]; for (let j = 0; j < h; j++) g.fillRect(px - (h - j) / 9 + Math.sin(j / 6) * 2, y - j, (h - j) / 4 + 1, 1); } if (Math.random() < .6) spark(x, y - 24, c, 2, 90, { g: 20 }); });
    if (u.el === 'dark') addFx(.6, k => { for (let i = 0; i < 3; i++) { const p = k * 3 - i * .7; if (p < 0 || p > 1.2) continue; const a = -.9 + i * .9, r = 30 * big; for (let j = -r; j < r; j += 1) { const q = 1 - (j / r) ** 2, th = q * 6 * (1.2 - p); g.fillStyle = th > 3 ? c[1] : c[0]; g.fillRect(x + Math.cos(a) * j - Math.sin(a) * q * 9, y - 22 * big + Math.sin(a) * j + Math.cos(a) * q * 9, th, th); } } });
    if (u.el !== 'water') spark(x, y - 18, c, 14, 110);
  }
  if (u.el === 'water' && list.length) addFx(.8, k => { const cx = W * .3 + k * W * .85, top = 58 * Math.sin(Math.min(1, k * 1.5) * Math.PI * .75); for (let i = -34; i < 26; i++) { const h = top * Math.exp(-((i / 20) ** 2)) + 4, x = cx + i; g.fillStyle = c[0]; g.fillRect(x, gy + 26 - h, 1, h + 8); g.fillStyle = i > 4 ? c[2] : c[1]; g.fillRect(x, gy + 26 - h, 1, 4 + h / 9); } if (Math.random() < .8) spark(cx + 6, gy + 20 - top, c, 3, 60, { vx: 60 }); });
  const U = u.u; if (U.heal || U.shield || U.might || U.haste) for (const t of B.up(B.team)) { const [x, y] = feet(t), col = U.heal ? ['#7ff0a0', '#ffffff'] : U.shield ? ['#8fd8ff', '#ffffff'] : c; addFx(.6, k => { g.fillStyle = col[0]; for (let i = 0; i < 5; i++) { const yy = y - k * 44 - (i * 7 % 13), xx = x - 13 + i * 6.5; g.fillRect(xx, yy, 1, 5); g.fillRect(xx - 2, yy + 2, 5, 1); } }); }
}
function bar(x, y, w, k, c, sh) { g.fillStyle = '#21163a'; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = '#6b5a80'; g.fillRect(x, y, w, 2); g.fillStyle = c; g.fillRect(x, y, Math.ceil(w * Math.max(0, k)), 2); if (sh > 0) { g.fillStyle = '#bfeeff'; g.fillRect(x, y, Math.ceil(w * Math.min(1, sh)), 1); } }
function unit(u, t) {
  let [x, y] = feet(u), f = Math.floor(t * 2.4 + u.slot * .7) % 2, a = 1;
  if (!u.hero) { const k = Math.min(1, (t - u.born) / .7); x += (1 - k) ** 2 * W * .5; if (u.mob && 'wisp moth mask'.includes(u.mob[0])) y -= 5 + Math.round(Math.sin(t * 3 + u.slot) * 2); }
  if (u.hp <= 0) { const k = t - u.dead; if (!u.hero) { if (k > .5) return; a = 1 - k * 2; x += k * 30; } else { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(-Math.PI / 2 * Math.min(1, k * 4)); g.globalAlpha = .55; g.drawImage(spr(u, 0), -36, -50); g.restore(); return; } }
  if (u.act) { const k = t - u.act.t; if (k > .6) u.act = null; else if (u.far) { f = k < .15 ? 2 : k < .45 ? 3 : 0; if (!u.hero) f = f === 3 ? 3 : 0; } else { const [tx] = u.act.to ? feet(u.act.to) : [x], ty = u.act.to ? feet(u.act.to)[1] : y, d = u.hero ? tx - 26 - (u.act.to.boss ? 16 : 0) - x : tx + (u.boss ? 44 : 24) - x, e = k < .1 ? 0 : k < .26 ? (k - .1) / .16 : k < .42 ? 1 : 1 - (k - .42) / .18; x += d * e; y += (ty - y) * e * (u.boss ? 0 : 1) - Math.sin(e * Math.PI) * 8; f = u.hero ? (k < .26 ? 2 : k < .45 ? 3 : 0) : k > .2 && k < .45 ? 3 : 0; } }
  if (u.cast > t - .75) { f = u.hero ? t - u.cast < .3 ? 4 : 3 : f; }
  const s = spr(u, f), [ax, ay] = u.hero ? [36, 55] : u.boss ? [56, 93] : [27, 52]; let ox = 0;
  if (u.flash > 0 && !calm) ox = u.hero ? -2 : 2; if (u.charge > 0) ox += Math.floor(t * 24) % 2;
  g.globalAlpha = a * .3; g.fillStyle = '#21163a'; const sw = u.boss ? 34 : 13, fy = feet(u)[1]; for (let i = -3; i <= 3; i++) { const q = sw * Math.sqrt(1 - (i / 4) ** 2); g.fillRect(Math.round(x - q), Math.round(Math.max(fy, y) + i), Math.round(q * 2), 1); } g.globalAlpha = a;
  const dx = Math.round(x - ax + ox), dy = Math.round(y - ay + (u.down > 0 ? 6 : 0));
  if (u.charge > 0) { const p = 1 + (u.full - u.charge) / u.full * 3 | 0; for (const [i, j] of [[-p, 0], [p, 0], [0, -p], [0, p]]) { g.globalAlpha = .5; g.drawImage(white(s), dx + i, dy + j); } g.globalAlpha = a; if (rnd() < .5) { const an = rnd(6.28); parts.push({ x: x + Math.cos(an) * 60, y: y - 36 + Math.sin(an) * 50, vx: -Math.cos(an) * 110, vy: -Math.sin(an) * 90, g: 0, l: .45, c: '#ffd23e', s: 2 }); } }
  g.drawImage(u.flash > .04 && !calm ? white(s) : s, dx, dy);
  if (u.haste > 0 && rnd() < .25) parts.push({ x: x + rnd(10, -10), y: y - 4, vx: -40, vy: 0, g: 0, l: .25, c: '#ffffff', s: 2 }); if (u.might > 0 && rnd() < .3) parts.push({ x: x + rnd(11, -11), y, vx: 0, vy: -50, g: 0, l: .4, c: '#ff9a3a', s: 2 }); if (u.burn > 0 && rnd() < .3) parts.push({ x: x + rnd(12, -12), y: y - 10, vx: 0, vy: -40, g: 0, l: .4, c: pick(VC.fire), s: 2 });
  if (u.stun > 0) for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1, r = u.boss ? 24 : 12; g.fillStyle = '#ffe27a'; const sx = Math.round(x - (u.boss ? 8 : 0) + Math.cos(an) * r), sy = Math.round(y - (u.boss ? 84 : 44) + Math.sin(an) * 3); g.fillRect(sx - 1, sy, 3, 1); g.fillRect(sx, sy - 1, 1, 3); }
  if (B && !u.boss && a === 1) bar(Math.round(x - 11), Math.round(y - (u.hero ? 49 : 47)), 22, u.hp / u.max, u.hero ? '#6fe07a' : '#ff5a5a', u.shield / u.max);
  g.globalAlpha = 1;
}
const AMB = [['#ffd98f', -8, -14], ['#c8f4ff', -30, 210], ['#7ff0d8', 4, -10], ['#ffffff', -14, 26], ['#ffffff', -26, 2], ['#e8b0ff', 6, -9]]; const amb = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), k: rnd(1, .5) }));
function draw(dt) {
  const t = B ? B.t : clock; setBg(B ? endless ? ((B.w - 1) / 5 | 0) % 6 : stage / 5 | 0 : Math.min(5, cleared() / 5 | 0));
  g.setTransform(1, 0, 0, 1, 0, 0); if (shake > 0) { shake -= dt * 20; g.translate(Math.round(rnd(shake, -shake) * .5), Math.round(rnd(shake, -shake) * .5)); }
  g.drawImage(bg, 0, 0); const A = AMB[bgN], n = bgN === 1 ? 46 : 26;
  g.fillStyle = A[0]; for (let i = 0; i < n; i++) { const p = amb[i]; p.x += A[1] * p.k * dt / W + (bgN === 1 ? 0 : Math.sin(clock + i) * dt * .01); p.y += A[2] * p.k * dt / H; p.x = (p.x + 1) % 1; p.y = (p.y + 1) % 1; g.fillRect(p.x * W | 0, p.y * H | 0, bgN === 1 ? 1 : p.k > .75 ? 2 : 1, bgN === 1 ? 6 : p.k > .75 ? 2 : 1); }
  if (cut) { g.globalAlpha = .55; g.fillStyle = '#21163a'; g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = 1; }
  const l = B ? [...B.team, ...B.foes] : homeTeam(); l.sort((a, b) => feet(a)[1] - feet(b)[1]); for (const u of l) if (!cut || cut.u === u || !B) unit(u, t);
  if (cut) return cutIn(); 
  fx = fx.filter(f => (f.t += dt) < f.l); for (const f of fx) f.d(f.t / f.l);
  parts = parts.filter(p => (p.l -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; g.fillStyle = p.c; const s = p.l < .15 ? 1 : p.s; g.fillRect(p.x | 0, p.y | 0, s, s); }
}
function cutIn() {
  const k = 1 - cut.t / cut.l, c = VC[cut.u.el], h = Math.min(84, H * .36) * Math.min(1, k * 8, (1 - k) * 8), y0 = gy * .62, sl = .12;
  for (let x = 0; x < W; x++) { const y = y0 - (x - W / 2) * sl; g.fillStyle = '#ffffff'; g.fillRect(x, Math.round(y - h / 2 - 2), 1, Math.round(h + 4)); g.fillStyle = c[0]; g.fillRect(x, Math.round(y - h / 2), 1, Math.round(h)); }
  const R = Art.rng(9 + cut.n * 13); for (let i = 0; i < 22; i++) { const x = ((R() * W * 2 - clock * (400 + R() * 500)) % (W * 1.5) + W * 1.5) % (W * 1.5) - W * .25, o = (R() - .5) * h * .9, w = 20 + R() * 50; g.fillStyle = c[1 + (i & 1)]; for (let j = 0; j < w; j++) { const xx = x + j; g.fillRect(xx | 0, Math.round(y0 - (xx - W / 2) * sl + o), 1, 1); } }
  if (h > 20) { const s = spr(cut.u, 4), z = Math.max(2, Math.round(h / 26)), x = Math.round(W * .3 - 34 * z + (k - .5) * 16); g.save(); g.beginPath(); g.moveTo(0, y0 + W / 2 * sl - h / 2 - 30); g.lineTo(W, y0 - W / 2 * sl - h / 2 - 30); g.lineTo(W, y0 - W / 2 * sl + h / 2); g.lineTo(0, y0 + W / 2 * sl + h / 2); g.clip(); g.drawImage(s, x, Math.round(y0 + W * .2 * sl - 28 * z), s.width * z, s.height * z); g.restore(); }
}
let homeK = '', homeL = []; function homeTeam() { const k = S.squad.join() + S.squad.map(i => S.heroes[i]?.aw); if (k !== homeK) { homeK = k; homeL = S.squad.map((id, i) => Object.assign(heroUnit(id), { slot: i })); } return S.squad.length ? homeL : []; }

/* ---------- running a battle ---------- */
const hook = {
  hit(a, b, d, crit, big, adv) { const [x, y] = mid(b); spark(x, y, VC[a.el], crit ? 9 : 4, 80); crit ? SFX.crit() : SFX.hit(); if (crit && !calm) stop = .04; const dx = ((b.nn = (b.nn || 0) + 1) % 3 - 1) * 13, dy = b.nn % 2 * 9; addFx(.7, k => num(fmt(d), x + dx, y - 12 - dy - Math.sin(Math.min(1, k * 1.6) * 1.57) * 16, b.hero ? '#ff9a9a' : adv > 0 ? '#ffb52e' : crit ? '#fff27a' : '#ffffff', crit || big ? 2 : 1)); },
  heal(u, n) { const [x, y] = mid(u); addFx(.7, k => num('+' + fmt(n), x, y - 18 - k * 12, '#8ff5a0')); SFX.heal(); },
  shot(u, t) { SFX.shot(); const [x, y] = mid(u), [a, b] = mid(t), c = VC[u.el]; addFx(.26, k => { const px = x + (a - x) * k, py = y + (b - y) * k - Math.sin(k * Math.PI) * 9; g.fillStyle = c[0]; g.fillRect(px - 3 | 0, py - 2 | 0, 6, 5); g.fillStyle = c[2]; g.fillRect(px - 1 | 0, py - 1 | 0, 3, 3); parts.push({ x: px, y: py, vx: 0, vy: 0, g: 0, l: .2, c: c[1], s: 2 }); }); },
  ult(u, n) { const l = B.auto ? .55 : .8; cut = { u, n, t: l, l }; SFX.ult(); const e = $('#cut'); e.innerHTML = `<b>${u.u.n}</b>${n > 1 ? `<i>Chain x${n}</i>` : ''}`; e.style.setProperty('--c', ELS[u.el][1]); e.hidden = false; },
  blast: blastFx,
  die(u) { const [x, y] = mid(u); spark(x, y, u.hero ? ['#ffffff', '#8a7aa8'] : ['#ffd98a', '#ff9a3a', '#ffffff'], u.boss ? 60 : 16, u.boss ? 150 : 90); if (u.boss) { SFX.boom(); shake = calm ? 0 : 10; } },
  revive(u) { const [x, y] = mid(u); spark(x, y, VC.fire, 30, 100, { g: -60 }); },
  charge(u) { SFX.warn(); }, slam(u) { SFX.boom(); shake = calm ? 0 : 12; if (!calm) addFx(.25, k => { g.globalAlpha = 1 - k; g.fillStyle = '#fff3b0'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }); },
  broke(u) { const [x, y] = mid(u); spark(x, y, ['#ffd23e', '#ffffff'], 50, 160); shake = calm ? 0 : 8; SFX.crit(); },
  wave() { hud(true); }, end(w) { setTimeout(() => finish(w), w ? 900 : 700); }
};
function start(i, end) {
  if (S.squad.length < 1) return go('heroes'); endless = !!end; stage = i;
  const w = end ? null : stageWaves(i); B = new Battle(S.squad, end ? endlessWave : n => w[n - 1], hook); B.auto = S.auto; fx = []; parts = []; cut = null; paused = false; $('#cut').hidden = true; size(); view(null); $('#home').hidden = true; $('#hud').hidden = false;
  $('#cards').innerHTML = B.team.map((u, k) => `<button class="card" data-u="${k}" style="--c:${ELS[u.el][1]}" aria-label="${u.h.n}: ${u.u.n}"><span class="pic"></span><span class="nm">${u.h.n}</span><span class="hp"><i></i></span><span class="en"><i></i></span></button>`).join('');
  document.querySelectorAll('#cards .pic').forEach((e, k) => e.append(face(B.team[k].id, 2))); hud(true); toggles();
}
function hud(full) {
  if (!B) return; if (full) { $('#where').textContent = endless ? `Wave ${B.w}` : `${stage / 5 + 1 | 0}-${stage % 5 + 1} ${REALMS[stage / 5 | 0].n}`; $('#pips').innerHTML = endless ? '' : [1, 2, 3].map(n => `<i class="${n < B.w ? 'done' : n === B.w ? 'on' : ''}"></i>`).join(''); }
  document.querySelectorAll('.card').forEach((e, k) => { const u = B.team[k]; e.querySelector('.hp i').style.width = u.hp / u.max * 100 + '%'; e.querySelector('.en i').style.width = u.energy + '%'; e.classList.toggle('ready', B.ready(u)); e.classList.toggle('out', u.hp <= 0); });
  const b = B.foes.find(u => u.boss && u.hp > 0), e = $('#boss'); e.hidden = !b; if (b) { $('#bossn').textContent = b.boss[1]; $('#bossh').style.width = b.hp / b.max * 100 + '%'; const c = $('#bossc'); c.hidden = !(b.charge > 0); if (b.charge > 0) { $('#bosst').style.width = (1 - b.charge / b.full) * 100 + '%'; $('#bossk').innerHTML = [0, 1].map(i => `<i class="${i < 2 - b.brk ? 'hit' : ''}"></i>`).join(''); } }
}
function finish(win) {
  if (!B) return; const w = B.w, R = []; let title, sub, next = '';
  if (endless) { const best = w - 1, old = S.best; let gems = 0; for (let k = old + 1; k <= best; k++) gems += k % 5 === 0 ? 100 : 12; const em = Math.round(best * 30 * 1.045 ** best); S.gems += gems; S.embers += em; S.seals += best / 5 | 0; S.best = Math.max(old, best); title = best > old ? 'New best' : 'The night wins'; sub = `You cleared ${best} wave${best === 1 ? '' : 's'}. Best: ${S.best}.`; R.push(['embers', em], ['gems', gems], ['seals', best / 5 | 0]); }
  else if (win) { const first = !S.st[stage], bs = stage % 5 === 4, em = Math.round(130 * 1.095 ** stage * (first ? 1 : .7)), gm = first ? bs ? 400 : 150 : 15, se = first ? bs ? 6 : 2 : 1; S.st[stage] = 1; S.embers += em; S.gems += gm; S.seals += se; R.push(['embers', em], ['gems', gm], ['seals', se]); title = 'Lanterns lit'; sub = first ? stage === 29 ? 'Every lantern is burning again. Endless Night is still out there.' : bs ? `${REALMS[stage / 5 | 0].boss[1]} is beaten. ${REALMS[stage / 5 + 1 | 0].n} is open.` : 'One more arcade star.' : 'Cleared again.'; if (stage < 29) next = `<button class="cta" data-a="stage" data-v="${stage + 1}">Next stage</button>`; }
  else { const em = Math.round(40 * 1.095 ** stage); S.embers += em; R.push(['embers', em]); title = 'Lights out'; sub = S.embers >= lvCost(S.lv) ? 'Level up your lantern and try again.' : S.gems >= 100 ? 'You have gems to spend. Summon some help.' : 'Try a hero whose element beats this realm.'; }
  win || endless && title === 'New best' ? SFX.win() : SFX.lose(); save();
  sheet(`<h2>${title}</h2><p>${sub}</p><div class="loot">${R.filter(r => r[1]).map(r => `<span>${icon(r[0])}<b>+${fmt(r[1])}</b></span>`).join('')}</div>${S.embers >= lvCost(S.lv) && S.lv < MAXLV ? '<button class="alt" data-a="lvup">' + lvText() + '</button>' : ''}${next || `<button class="cta" data-a="${endless ? 'endless' : 'stage'}" data-v="${stage}">${win ? "Play again" : "Try again"}</button>`}<button class="alt" data-a="leave">Back to the street</button>`, 1);
}
function leave() { B = null; cut = null; fx = []; parts = []; $('#hud').hidden = true; $('#home').hidden = false; $('#cut').hidden = true; size(); closeSheet(); home(); }
const speed = () => S.fast ? 1.9 : 1;
let last = 0, acc = 0, hudT = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; music(dt);
  if (B && !paused) { if (cut) { cut.t -= dt * speed(); if (cut.t <= 0) { cut = null; $('#cut').hidden = true; } } else if (stop > 0) stop -= dt; else { acc += dt * speed(); while (acc > 1 / 60) { acc -= 1 / 60; B.step(1 / 60); if (cut) { acc = 0; break; } } } hudT -= dt; if (hudT < 0) { hudT = .08; hud(); } }
  draw(paused ? 0 : dt * (B ? speed() : 1));
}

/* ---------- menus ---------- */
const ICON = { gems: '<path fill="#1fb8a6" d="M3 1h6v1h1v1h1v2h-1v2H9v1H8v2H7v1H5v-1H4V8H3V7H2V5H1V3h1V2h1z"/><path fill="#b8fff0" d="M4 2h3v2H4z"/>', embers: '<path fill="#f07a10" d="M5 0h2v2h1v1h1v2h1v5H9v1H8v1H4v-1H3v-1H2V6h1V4h1V2h1z"/><path fill="#ffe27a" d="M5 6h2v2h1v2H4V8h1z"/>', seals: '<path fill="#2f56b8" d="M2 1h8v8H9v1H8v1H4v-1H3V9H2z"/><path fill="#fff" d="M5 3h2v2h2v1H7v2H5V6H3V5h2z"/>' };
const icon = k => `<svg class="ic" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-label="${{ gems: 'Gems', embers: 'Embers', seals: 'Seals' }[k]}" role="img">${ICON[k]}</svg>`;
function face(id, z = 2, dim) { const c = document.createElement('canvas'), s = spr({ hero: 1, id, h: HERO[id], aw: S.heroes[id]?.aw }, 0); c.width = 36; c.height = 34; c.style.width = 36 * z + 'px'; c.className = dim ? 'px dim' : 'px'; c.getContext('2d').drawImage(s, -18, -7); return c; }
function full(id, z = 3, f = 0) { const c = document.createElement('canvas'), s = spr({ hero: 1, id, h: HERO[id], aw: S.heroes[id]?.aw }, f); c.width = 78; c.height = 62; c.style.width = 78 * z + 'px'; c.className = 'px'; c.getContext('2d').drawImage(s, 0, 0); return c; }
const lvText = () => S.lv >= MAXLV ? 'Lantern at full level' : `Lantern to level ${S.lv + 1} ${icon('embers')}${fmt(lvCost(S.lv))}`;
const el = e => `<span class="el" style="--c:${ELS[e][1]}">${ELS[e][0]}</span>`;
function say(u) { const p = [], P = x => Math.round(x * 100) + '%'; if (u.hit) p.push(`Hits ${u.hit === 'all' ? 'every enemy' : 'one enemy'} for ${P(u.m)} attack`); if (u.stun) p.push(`stuns for ${u.stun} seconds`); if (u.burn) p.push(`burns for ${u.burn} seconds`); if (u.revive) p.push('brings back fallen heroes'); if (u.heal) p.push(`heals the squad for ${P(u.heal)}`); if (u.shield) p.push('shields the squad'); if (u.might) p.push(`raises squad attack for ${u.might} seconds`); if (u.haste) p.push(`speeds the squad up for ${u.haste} seconds`); const s = p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0]; return s[0].toUpperCase() + s.slice(1) + '.'; }
function money() { $('#money').innerHTML = ['gems', 'embers', 'seals'].map(k => `<span>${icon(k)}${fmt(S[k])}</span>`).join(''); }
let page = null, slotSel = -1;
function view(p) { page = p; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === p ? 'page' : 'false')); const e = $('#panel'); e.hidden = !p; $('#front').hidden = !!p; if (p) { e.innerHTML = ''; PAGES[p](e); } money(); }
const go = p => { view(p); $('#panel').scrollTop = 0; };
function home() {
  const n = cleared(), i = Math.min(29, n), some = S.squad.length; view(null);
  $('#go').innerHTML = !some ? `<button class="cta" data-a="first">Light your first lanterns</button>` : `<button class="cta" data-a="stage" data-v="${i}">${n > 29 ? 'Play' : 'Fight'} ${(i / 5 | 0) + 1}-${i % 5 + 1}<small>${REALMS[i / 5 | 0].n}</small></button>`; $('nav').hidden = !some;
}
const PAGES = {
  story(e) {
    const n = cleared(); e.innerHTML = `<h2>Story</h2>` + REALMS.map((r, k) => `<section class="realm ${n < k * 5 ? 'shut' : ''}"><div class="art"></div><div><h3>${k + 1}. ${r.n}</h3><p>${n < k * 5 ? `Beat ${REALMS[k - 1].boss[1]} to get here.` : r.say}</p><div class="nodes">${[0, 1, 2, 3, 4].map(j => { const i = k * 5 + j; return `<button data-a="stage" data-v="${i}" ${i > n ? 'disabled' : ''} class="${S.st[i] ? 'done' : i === n ? 'now' : ''}" aria-label="Stage ${k + 1}-${j + 1}${S.st[i] ? ', cleared' : ''}">${j === 4 ? 'Boss' : `${k + 1}-${j + 1}`}</button>`; }).join('')}</div></div></section>`).join('');
    e.querySelectorAll('.art').forEach((a, k) => { const c = Art.scene(110, 74, 56, k); c.className = 'px'; const b = Art.boss(REALMS[k].boss[0]).canvas(); if (n >= k * 5) c.getContext('2d').drawImage(b, 14, -20); a.append(c); }); const now = e.querySelector('.now'); if (now) setTimeout(() => now.scrollIntoView({ block: 'center' }), 0);
  },
  heroes(e) {
    e.innerHTML = `<h2>Heroes</h2><div class="lamp"><p><b>Lantern level ${S.lv}</b> Every hero fights at this level.</p><button class="alt" data-a="lvup" ${S.lv >= MAXLV || S.embers < lvCost(S.lv) ? 'disabled' : ''}>${lvText()}</button></div><div class="squad">${[0, 1, 2, 3].map(i => `<button data-a="${S.squad[i] ? 'hero' : ''}" data-v="${S.squad[i] || ''}" class="${S.squad[i] ? '' : 'empty'}"><span class="pic"></span>${S.squad[i] ? HERO[S.squad[i]].n : 'Empty'}</button>`).join('')}<button class="alt" data-a="best">Pick best four</button></div><div class="grid">${sorted().map(h => { const o = S.heroes[h.id]; return `<button data-a="hero" data-v="${h.id}" class="tile ${o ? '' : 'no'} ${S.squad.includes(h.id) ? 'in' : ''}" style="--r:${RAR[h.r].c};--c:${ELS[h.el][1]}"><span class="pic"></span><b>${o ? h.n : 'Not met'}</b><small>${o ? 'Power ' + fmt(power(h.id)) : RAR[h.r].n}</small></button>`; }).join('')}</div>`;
    e.querySelectorAll('.squad .pic').forEach((p, i) => S.squad[i] && p.append(face(S.squad[i], 2))); const l = sorted(); e.querySelectorAll('.grid .pic').forEach((p, i) => p.append(face(l[i].id, 2, !S.heroes[l[i].id])));
  },
  summon(e) {
    e.innerHTML = `<h2>Summon</h2><div class="banner"></div><p>Light a lantern and a hero finds their way to you. Meeting a hero again raises their rank.</p><div class="pulls"><button class="cta" data-a="pull" data-v="1" ${S.gems < 100 ? 'disabled' : ''}>1 lantern<small>${icon('gems')}100</small></button><button class="cta" data-a="pull" data-v="10" ${S.gems < 900 ? 'disabled' : ''}>10 lanterns<small>${icon('gems')}900</small></button></div><p>Ten lanterns always include an Epic or better. A Legendary or better is certain within ${30 - S.pity} more.</p><div class="odds">${RAR.map(r => `<span style="--r:${r.c}">${r.n} ${Math.round(r.p * 100)}%</span>`).join('')}</div><p>Gems only come from playing. Nothing here costs money.</p>`;
    for (const id of ['ryo', 'aurora', 'eclipse', 'ayame', 'oak']) e.querySelector('.banner').append(full(id, 2, 4));
  },
  endless(e) { e.innerHTML = `<h2>Endless Night</h2><div class="banner"></div><p>Waves keep coming and keep getting stronger. A boss turns up every fifth wave.</p><p class="big">Best: ${S.best} waves</p><p>New bests pay gems. Every run pays embers.</p><button class="cta" data-a="endless" ${cleared() < 3 ? 'disabled' : ''}>${cleared() < 3 ? 'Clear stage 1-3 first' : 'Start'}</button>`; for (const m of [['moth', '#9a4ac8'], ['mask', '#e5412d'], ['crow', '#4a3f8a']]) { const c = Art.mob(...m).canvas(); c.className = 'px'; c.style.width = c.width * 2 + 'px'; e.querySelector('.banner').append(c); } }
};
const sorted = () => HEROES.slice().sort((a, b) => !!S.heroes[b.id] - !!S.heroes[a.id] || (S.heroes[a.id] ? power(b.id) - power(a.id) : b.r - a.r));
function bestFour() { const own = Object.keys(S.heroes).sort((a, b) => power(b) - power(a)), out = []; for (const role of ['guard', 'healer']) { const x = own.find(i => HERO[i].role === role); if (x) out.push(x); } for (const i of own) if (out.length < 4 && !out.includes(i) && HERO[i].role !== 'healer') out.push(i); for (const i of own) if (out.length < 4 && !out.includes(i)) out.push(i); const o = { guard: 0, striker: 1, caster: 2, healer: 3 }; S.squad = out.sort((a, b) => o[HERO[a].role] - o[HERO[b].role]); }
let sheetLock = 0; function sheet(h, lock) { sheetLock = lock; $('#sheet').hidden = false; $('#card').innerHTML = h + (lock ? '' : '<button class="x" data-a="close" aria-label="Close">Close</button>'); $('#card').scrollTop = 0; ($('#card .cta') || $('#card button'))?.focus({ preventScroll: true }); }
function closeSheet() { $('#sheet').hidden = true; }
function heroSheet(id) {
  const h = HERO[id], o = S.heroes[id], u = heroUnit(id), inS = S.squad.includes(id);
  sheet(`<div class="hero" style="--r:${RAR[h.r].c}"><div class="stand"></div><div><h2>${h.n}</h2><p>${h.t}</p><p>${el(h.el)} <span class="rar">${RAR[h.r].n}</span> ${ROLES[h.role].n}</p><p>Health ${fmt(u.max)}, attack ${fmt(u.atk)}</p></div></div>
  <p><b>${h.u.n}</b><br>${say(h.u)}</p><p>${ELS[h.el][0]} hits ${ELS[BEATS[h.el]][0]} for 30% more.</p>${o ? `
  <div class="line"><p><b>Rank ${o.r} of ${MAXRANK}</b><br>${o.r < MAXRANK ? 'Summon again to raise it.' : 'As high as it goes.'}</p>${o.aw ? '<p><b>Awakened</b></p>' : `<button class="alt" data-a="awake" data-v="${id}" ${o.r < 3 || S.seals < 10 ? 'disabled' : ''}>${o.r < 3 ? 'Awakens at rank 3' : 'Awaken ' + icon('seals') + '10'}</button>`}</div>
  <div class="line"><p>${o.c ? `<b style="color:color-mix(in srgb,${CREST_T[o.c[1]][2]},#1d2f7a 35%)">${CREST_T[o.c[1]][0]} ${CRESTS[o.c[0]][0]} crest</b><br>+${CREST_T[o.c[1]][1] * 100 | 0}% ${CRESTS[o.c[0]][2]}. A reroll never drops the metal.` : '<b>No crest yet</b><br>A crest adds one bonus.'}</p><button class="alt" data-a="crest" data-v="${id}" ${S.seals < 1 ? 'disabled' : ''}>${o.c ? 'Reroll' : 'Roll'} ${icon('seals')}1</button></div>
  ${inS ? `<button class="alt" data-a="out" data-v="${id}" ${S.squad.length < 2 ? 'disabled' : ''}>Take out of squad</button>` : S.squad.length < 4 ? `<button class="cta" data-a="in" data-v="${id}">Add to squad</button>` : `<p><b>Swap in for</b></p><div class="swap">${S.squad.map((x, i) => `<button data-a="swap" data-v="${id}" data-i="${i}"><span class="pic"></span>${HERO[x].n}</button>`).join('')}</div>`}` : '<p><b>Not met yet.</b> Summon to find them.</p>'}`);
  $('.stand').append(full(id, 2, o?.aw ? 4 : 0)); document.querySelectorAll('.swap .pic').forEach((p, i) => p.append(face(S.squad[i], 1)));
}
function roll(n, first) {
  const out = []; for (let i = 0; i < n; i++) { S.pity++; let r = 0, x = Math.random(); if (x < RAR[3].p) r = 3; else if (x < RAR[3].p + RAR[2].p) r = 2; else if (x < .4) r = 1; if (S.pity >= 30 && r < 2) r = 2; if (n === 10 && i === 9 && !out.some(h => h.r) && !r) r = 1; if (first && i === 9 && !out.some(h => h.r > 1)) r = Math.max(r, 2); if (r > 1) S.pity = 0; out.push(pick(HEROES.filter(h => h.r === r))); }
  if (first) { out[0] = HERO.taro; out[1] = HERO.suzu; } if (n > 1) out.sort(() => rnd() - .5);
  return out.map(h => { const o = S.heroes[h.id]; let note = 'New'; if (!o) S.heroes[h.id] = { r: 0 }; else if (o.r < MAXRANK) note = 'Rank ' + ++o.r; else { S.seals += 3; note = '+3 seals'; } return { h, note }; });
}
function pull(n, first) {
  if (!first) { if (S.gems < pullCost(n)) return; S.gems -= pullCost(n); } const l = roll(n, first); if (first) bestFour(); save(); money();
  const e = $('#pull'); e.hidden = false; e.classList.toggle('one', n === 1); e.querySelector('.lamps').innerHTML = l.map((x, i) => `<button data-l="${i}" style="--r:${RAR[x.h.r].c};--d:${(i * 37 % 10) / 10}s" aria-label="Light lantern ${i + 1}"></button>`).join(''); e.querySelectorAll('.lamps button').forEach(b => { const c = Art.lantern('#b8404a').canvas(); c.className = 'px'; b.append(c); }); $('#done').hidden = true; $('#all').hidden = n === 1; e.l = l; e.left = l.length; e.first = first;
}
function light(b) {
  const e = $('#pull'), x = e.l[b.dataset.l]; if (b.classList.contains('lit')) return; b.classList.add('lit', 'r' + x.h.r); SFX.lit(x.h.r); const c = Art.lantern(RAR[x.h.r].c, 1).canvas(); c.className = 'px'; b.replaceChildren(c);
  setTimeout(() => { const s = document.createElement('span'); s.className = 'who'; s.append(face(x.h.id, 2)); b.replaceChildren(s); b.insertAdjacentHTML('beforeend', `<b>${x.h.n}</b><small>${RAR[x.h.r].n}</small><small>${x.note}</small>`); b.setAttribute('aria-label', `${x.h.n}, ${RAR[x.h.r].n}, ${x.note}`); if (!--e.left) { $('#done').hidden = false; $('#all').hidden = true; $('#done').focus(); } }, calm ? 60 : 420 + x.h.r * 130);
}
function help() { sheet(`<h2>How to play</h2><p>Your squad of four fights on its own. When a hero's card jumps, tap it to use their ultimate. On a keyboard, press 1 to 4.</p><p>Ultimates used close together build a chain, and each one hits harder.</p><p>When a boss glows, two ultimates knock it down before its big hit. A Guard's ultimate does it alone, so it can pay to wait.</p><p>Fire beats Leaf, Leaf beats Water and Water beats Fire. Light and Dark beat each other.</p><button class="alt" data-a="mute">${S.mute ? 'Turn sound on' : 'Turn sound off'}</button><button class="alt" data-a="wipe">Start over</button>`); }
function toggles() { $('#auto').setAttribute('aria-pressed', S.auto); $('#fast').setAttribute('aria-pressed', S.fast); }
function lvup() { if (S.lv < MAXLV && S.embers >= lvCost(S.lv)) { S.embers -= lvCost(S.lv); S.lv++; homeK = ''; SFX.lit(2); save(); return true; } }
const ACT = {
  first: () => pull(10, true), close: () => { closeSheet(); if (page) view(page); }, leave, home,
  stage(v) { v = +v; closeSheet(); if (v % 5 === 4 && !S.seen.boss) { S.seen.boss = 1; if (B) leave(); return sheet(`<h2>${REALMS[v / 5 | 0].boss[1]}</h2><p>Bosses save up one big hit. When this one starts to glow, use two ultimates to knock it down first. A Guard's ultimate does it alone.</p><button class="cta" data-a="stage" data-v="${v}">Fight</button>`); } start(v); },
  endless() { closeSheet(); start(0, true); }, go,
  lvup() { if (lvup()) { if (B) { const b = $('#card [data-a=lvup]'); b.innerHTML = lvText(); b.disabled = S.embers < lvCost(S.lv) || S.lv >= MAXLV; } else view(page); } },
  best() { bestFour(); save(); view('heroes'); }, hero: heroSheet, pull: v => pull(+v),
  in(v) { S.squad.push(v); save(); ACT.close(); }, out(v) { S.squad = S.squad.filter(x => x !== v); save(); ACT.close(); }, swap(v, b) { S.squad[+b.dataset.i] = v; save(); ACT.close(); },
  crest(v) { if (S.seals < 1) return; S.seals--; let x = Math.random(), t = 0; while (t < 2 && x > CREST_T[t][3]) x -= CREST_T[t++][3]; const had = S.heroes[v].c; S.heroes[v].c = [Math.random() * 5 | 0, had ? Math.max(t, had[1]) : t]; SFX.lit(t + 1); homeK = ''; save(); money(); heroSheet(v); },
  awake(v) { const o = S.heroes[v]; if (o.r < 3 || S.seals < 10 || o.aw) return; S.seals -= 10; o.aw = 1; homeK = ''; SFX.win(); save(); money(); heroSheet(v); },
  mute() { S.mute = !S.mute; save(); wake(); help(); }, help, wipe: () => sheet(`<h2>Start over?</h2><p>This erases your heroes, stages and stars in this game. It cannot be undone.</p><button class="cta" data-a="wipe2">Erase everything</button>`), wipe2() { wiped = true; localStorage.removeItem(KEY); location.reload(); },
  pause() { if (!B || B.over) return; paused = true; sheet(`<h2>Paused</h2><button class="cta" data-a="resume">Keep fighting</button><button class="alt" data-a="leave">Give up</button>`, 1); }, resume() { paused = false; closeSheet(); }
};
addEventListener('pointerdown', wake);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'sheet' && !sheetLock) ACT.close(); return; }
  if (b.dataset.u) { if (B && !cut && !paused) B.ult(B.team[+b.dataset.u]); return; }
  if (b.dataset.l) return light(b);
  SFX.tap();
  if (b.id === 'all') return [...document.querySelectorAll('.lamps button:not(.lit)')].forEach((x, i) => setTimeout(() => light(x), i * 130));
  if (b.id === 'done') { const p = $('#pull'); p.hidden = true; homeK = ''; return p.first ? home() : view(page); }
  if (b.id === 'auto') { S.auto = !S.auto; if (B) B.auto = S.auto; save(); return toggles(); } if (b.id === 'fast') { S.fast = !S.fast; save(); return toggles(); }
  const a = b.dataset.a; if (a && ACT[a]) ACT[a](b.dataset.v, b);
});
addEventListener('keydown', e => {
  wake(); if (e.repeat) return; const k = e.key; if (k === 'Escape') { if (!$('#sheet').hidden) { if (!sheetLock) ACT.close(); else if (paused) ACT.resume(); } else if (B) ACT.pause(); else if (page) home(); return; }
  if (!B || paused || !$('#sheet').hidden) return; if (k >= '1' && k <= '4' && B.team[k - 1] && !cut) B.ult(B.team[k - 1]); if (k === 'a' || k === 'A') $('#auto').click(); if (k === 'f' || k === 'F') $('#fast').click(); if (k === 'p' || k === 'P') ACT.pause();
});
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (B && !B.over && !paused) ACT.pause(); } }); addEventListener('pagehide', save);
const away = Math.min(480, (Date.now() - S.t) / 6e4);
size(); home(); money(); requestAnimationFrame(loop);
if (S.squad.length && away > 10) { const em = Math.round(away * .6 * 1.09 ** cleared()), gm = Math.round(away / 6); S.embers += em; S.gems += gm; save(); money(); sheet(`<h2>While you were away</h2><p>Your squad kept the street lit.</p><div class="loot"><span>${icon('embers')}<b>+${fmt(em)}</b></span><span>${icon('gems')}<b>+${gm}</b></span></div><button class="cta" data-a="close">Collect</button>`, 1); }
