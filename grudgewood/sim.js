// Grudgewood: the rules. Trail, traps and hiker movement, with no graphics, so tools/check.js can play it too.
// x is right, y is up, f is forward along the trail. Every trap keeps plain numbers in `s`, so a run can be copied and replayed.
(root => {
const { min, max, abs, hypot, floor, sin, cos, tan, PI } = Math, clamp = (x, a, b) => max(a, min(b, x));
const RUN = 6.4, JUMP = 8.8, GRAV = 24, HALF = .34, TALL = 1.55, STEP = 1 / 120, EDGE = 5.6;
const FALL = .7, UP = .1; // seconds for a tree to come down, for roots to come up

// ---------- traps ----------
const cross = (a, b, at) => a < at && b >= at;
const near = (p, x, f, r) => hypot(p.x - x, p.f - f) < r;
function sprung(w, c) {
  const p = w.p; if (c.at === undefined) return true;
  if (c.air && p.on) return false;
  if (typeof c.at === 'number') return p.f >= c.at && (c.x0 === undefined || (p.x > c.x0 && p.x < c.x1));
  return near(p, c.at.x, c.at.f, c.at.r) && p.y < (c.at.y || 0) + 1.6;
}
// Time inside the current cycle: once for sprung traps, round and round for ones with `per`.
const beat = (c, t) => { const u = t - (c.delay || 0); return c.per && u > 0 ? u % c.per : u; };
const KIND = {
  fall: { // a tree comes down along (dx, df), then stays as a log
    ang: t => t.s.on ? min(1, max(0, (t.s.t - (t.c.delay || 0)) / FALL) ** 2) * PI / 2 : 0,
    step(w, t, a, b) {
      const c = t.c, p = w.p, d0 = c.delay || 0; if (cross(a, b, d0)) w.say('creak', c.x, 2, c.f); if (cross(a, b, d0 + FALL)) w.say('thud', c.x + c.dx * 5, 0, c.f + c.df * 5);
      const an = KIND.fall.ang(t); if (an < .5 || b > d0 + FALL + .06) return;
      const d = (p.x - c.x) * c.dx + (p.f - c.f) * c.df, side = abs((p.x - c.x) * c.df + (p.f - c.f) * c.dx);
      if (d > 0 && d < c.len && side < .85) { const y = d / tan(min(an, 1.5707)); if (y > p.y - .3 && y < p.y + TALL + .5) w.kill('fall', t, c.dx * 5, 3, c.df * 5); }
    },
    box(t) { const c = t.c; if (!t.s.on || t.s.t < (c.delay || 0) + FALL + .06) return null; const x = c.x + c.dx * c.len, f = c.f + c.df * c.len, r = .5; return { x0: min(c.x, x) - (c.df ? r : 0), x1: max(c.x, x) + (c.df ? r : 0), f0: min(c.f, f) - (c.dx ? r : 0), f1: max(c.f, f) + (c.dx ? r : 0), y0: 0, y1: .85 }; },
  },
  swat: { // a branch arm shoots across the trail from x, reaching `len`
    out: t => { const u = beat(t.c, t.s.t); return !t.s.on || u < 0 ? 0 : u < .14 ? u / .14 : u < .14 + (t.c.hold || .3) ? 1 : max(0, 1 - (u - .14 - (t.c.hold || .3)) / .45); },
    step(w, t, a, b) {
      const c = t.c, p = w.p, o = KIND.swat.out(t), u = beat(c, b), dir = -Math.sign(c.x); if (u >= 0 && beat(c, a) < 0 || c.per && beat(c, a) > u) w.say('whoosh', c.x, 1, c.f);
      if (o < .15 || u > .14 + (c.hold || .3)) return; const tip = c.x + dir * c.len * o, y0 = c.low ? 0 : .3, y1 = c.low ? .65 : 2.4;
      if (abs(p.f - c.f) < .55 + HALF && (dir > 0 ? p.x < tip + .5 : p.x > tip - .5) && p.y < y1 && p.y + TALL > y0) w.kill('swat', t, dir * 15, 7, -2);
    },
  },
  drop: { // something heavy lands on (x, f)
    y: t => { const u = beat(t.c, t.s.t); return !t.s.on || u < 0 ? 13 : max(0, 13 * (1 - (u / .55) ** 2)); },
    step(w, t, a, b) {
      const c = t.c, p = w.p, u = beat(c, b), v = beat(c, a), y = KIND.drop.y(t); if (u >= .55 && (v < .55 && v <= u)) w.say(c.what === 'piano' ? 'piano' : 'thud', c.x, 0, c.f);
      if (u > 0 && u < .62 && y < p.y + TALL && y + c.r * 1.4 > p.y && near(p, c.x, c.f, c.r + .25)) w.kill('drop', t, (p.x - c.x) * 3, 5, (p.f - c.f) * 3);
    },
  },
  spike: { // roots burst out of the ground
    up: t => { const u = beat(t.c, t.s.t), h = t.c.hold || .6; return !t.s.on || u < 0 ? 0 : u < UP ? u / UP : u < UP + h ? 1 : max(0, 1 - (u - UP - h) / .3); },
    step(w, t, a, b) {
      const c = t.c, p = w.p, k = KIND.spike.up(t), u = beat(c, b), v = beat(c, a); if (u >= 0 && (v < 0 || v > u)) w.say('burst', c.x, 0, c.f);
      if (k > .3 && u < UP + (c.hold || .6) && p.y < (c.y || 0) + 1.7 * k && p.y > (c.y || 0) - 1 && abs(p.x - c.x) < c.r + .15 && abs(p.f - c.f) < (c.rf || c.r) + .15) w.kill('spike', t, (p.x - c.x) * 2, 14, -1);
    },
  },
  pit: { // ground that is not really ground
    step(w, t, a, b) { if (cross(a, b, .1)) w.say('crack', (t.c.x0 + t.c.x1) / 2, 0, (t.c.f0 + t.c.f1) / 2); },
    set(w, t) { return w.p.on && w.p.x > t.c.x0 - .1 && w.p.x < t.c.x1 + .1 && w.p.f > t.c.f0 + .15 && w.p.f < t.c.f1 + .1; },
    sink: t => t.s.on ? 12 * max(0, t.s.t - .1) ** 2 : 0,
    box(t) { const c = t.c, d = KIND.pit.sink(t); return d > .05 ? null : { x0: c.x0, x1: c.x1, f0: c.f0, f1: c.f1, y0: -1, y1: 0 }; },
  },
  shoot: { // a tree spits pinecones along (dx, df)
    each(t, fn) { const c = t.c; if (!t.s.on) return; const now = t.s.t - (c.delay || 0); for (let k = max(0, floor((now - c.len / c.v) / c.per)); k * c.per <= now; k++) { const d = (now - k * c.per) * c.v; if (d <= c.len && !(c.n && k >= c.n)) fn(c.x + c.dx * d, c.f + c.df * d, k); } },
    step(w, t, a, b) { const c = t.c, p = w.p, d0 = c.delay || 0; if (b > d0 && floor((a - d0) / c.per) !== floor((b - d0) / c.per)) w.say('spit', c.x, 1, c.f); KIND.shoot.each(t, (x, f) => { if (near(p, x, f, .68) && p.y < 1.35 && p.y + TALL > .55) w.kill('shoot', t, c.dx * 9, 6, c.df * 9); }); },
  },
  roll: { // a boulder of bark, `dir` 1 chases, -1 comes at you
    pos: t => t.c.f + t.c.dir * t.c.v * max(0, t.s.t - (t.c.delay || 0)),
    gone: t => t.s.on && (t.c.dir > 0 ? KIND.roll.pos(t) > t.c.end : KIND.roll.pos(t) < t.c.end),
    step(w, t, a, b) { const c = t.c, p = w.p, d0 = c.delay || 0; if (cross(a, b, d0)) w.say('rumble', c.x, 1, c.f); if (b < d0 || KIND.roll.gone(t)) return; const f = KIND.roll.pos(t); if (abs(p.f - f) < c.r * .85 + HALF && abs(p.x - c.x) < c.r * .9 + HALF && p.y < c.r * 1.7) w.kill('roll', t, 0, 6, c.dir * 8); },
  },
  chase: { // it has legs
    init: t => { t.s.x = t.c.x; t.s.f = t.c.f; t.s.down = 0; },
    step(w, t, a, b, dt) {
      const c = t.c, s = t.s, p = w.p, d0 = c.delay || 0; if (cross(a, b, d0)) w.say('roar', c.x, 2, c.f); if (b < d0) return;
      if (s.down) { s.down += dt; return; } if (s.f >= c.end) { s.down = dt; w.say('thud', s.x, 0, s.f); return; }
      s.x += clamp(p.x - s.x, -1, 1) * 3.4 * dt; s.f += c.v * dt * (abs(s.f - p.f) < .4 ? .2 : 1) * (p.f < s.f - .4 ? -1 : 1);
      if (near(p, s.x, s.f, 1.15) && p.y < 3) w.kill('chase', t, (p.x - s.x) * 4, 9, 9);
    },
  },
  clap: { // two trees slam together over the trail
    shut: t => { const u = t.s.on ? beat(t.c, t.s.t) : -1, c = t.c.per; if (u < 0) return 0; return u < .16 ? (u / .16) ** 2 : u < .6 ? 1 : max(0, 1 - (u - .6) / (c * .4)); },
    step(w, t, a, b) { const c = t.c, p = w.p, k = KIND.clap.shut(t), u = beat(c, b), v = beat(c, a); if (u >= .16 && v < .16 || (v > u && u >= .16)) w.say('clap', 0, 2, c.f); if (k > .5 && abs(p.f - c.f) < .8 + HALF && abs(p.x) > 6.2 * (1 - k) - .6 && p.y < 5) w.kill('clap', t, 0, 11, -5); },
  },
  swing: { // a log on a vine
    pos(t) { const c = t.c, a = 1.05 * sin((t.s.t + (c.off || 0)) / c.per * 2 * PI); return { a, x: (c.x || 0) + 8 * sin(a), y: 9.2 - 8 * cos(a) }; },
    step(w, t, a, b) { const q = KIND.swing.pos(t), p = w.p; if (floor((a + (t.c.off || 0)) / t.c.per * 2) !== floor((b + (t.c.off || 0)) / t.c.per * 2)) w.say('whoosh', 0, 1, t.c.f); if (abs(p.f - t.c.f) < .75 + HALF && abs(p.x - q.x) < .75 + HALF && q.y - .8 < p.y + TALL && q.y + .8 > p.y) w.kill('swing', t, cos(q.a) * 9 * Math.sign(cos((t.s.t + (t.c.off || 0)) / t.c.per * 2 * PI)), 7, 1); },
  },
  plat: { // floating thing: slides with dx/df/per, or sinks while stood on
    init: t => { t.s.y = 0; },
    at(t) { const c = t.c, k = c.per ? sin((t.s.t / c.per + (c.off || 0)) * 2 * PI) : 0; return { x: c.x + (c.dx || 0) * k, y: (c.y || 0) + t.s.y, f: c.f + (c.df || 0) * k }; },
    step(w, t, a, b, dt) { if (!t.c.sink) return; const on = w.p.on === t.id + 1; t.s.y = clamp(t.s.y + (on ? -t.c.sink : 1.2) * dt, -2.5, 0); },
    box(t) { const q = KIND.plat.at(t), c = t.c; return { x0: q.x - c.w, x1: q.x + c.w, f0: q.f - c.d, f1: q.f + c.d, y0: q.y - .35, y1: q.y, move: 1 }; },
  },
  shy: { // steps aside when you jump for it, then sulks back
    at(t) { const c = t.c, u = t.s.on ? t.s.t : 0, k = !t.s.on ? 0 : u < .22 ? u / .22 : u < 1 ? 1 : max(0, 1 - (u - 1) / .8); return { x: c.x + (c.dx || 0) * k, y: c.y || 0, f: c.f + (c.df || 0) * k }; },
    step(w, t, a, b) { if (cross(a, b, .01)) w.say('squeak', t.c.x, 0, t.c.f); },
    box(t) { const q = KIND.shy.at(t), c = t.c; return { x0: q.x - c.w, x1: q.x + c.w, f0: q.f - c.d, f1: q.f + c.d, y0: q.y - .35, y1: q.y, move: 1 }; },
  },
  spring: { // a mushroom that throws you: kindly, or into orbit
    step(w, t, a, b, dt) { const c = t.c, p = w.p; if (near(p, c.x, c.f, c.r) && p.y < (c.y || 0) + .5 && p.y > (c.y || 0) - .3 && p.vy <= .1) { p.vy = c.vy; p.on = 0; p.coy = 0; if (c.vf) p.vf = c.vf; t.s.hit = .4; w.say('boing', c.x, 0, c.f); if (c.vy > 25) w.kill('orbit', t, 0, c.vy, 2); } t.s.hit = max(0, (t.s.hit || 0) - dt); },
  },
  wind: { // the trees blow, together
    force: t => { const u = t.s.t % t.c.per; return u > t.c.per * .45 ? t.c.ax * min(1, (u - t.c.per * .45) * 3) : 0; },
    step(w, t, a, b, dt) { const c = t.c, p = w.p; if (a % c.per < c.per * .45 && b % c.per >= c.per * .45 && p.f > c.f0 - 12 && p.f < c.f1) w.say('gust', 0, 1, p.f); if (p.f > c.f0 && p.f < c.f1) p.x += KIND.wind.force(t) * dt; },
  },
  stare: { // it only sees you when you move. Eyes: 0 shut, up to 1 wide open
    open: t => { const c = t.c, u = (t.s.t + (c.off || 0)) % c.per, on = c.per * (c.nap || .55); return u < on - .5 ? 0 : u < on ? .35 * (u - on + .5) / .5 : u < on + .12 ? .35 + .65 * (u - on) / .12 : u < c.per - .15 ? 1 : (c.per - u) / .15; },
    step(w, t, a, b) {
      const c = t.c, p = w.p, u = (b + (c.off || 0)) % c.per, v = (a + (c.off || 0)) % c.per, on = c.per * (c.nap || .55), here = p.f > c.f0 && p.f < c.f1; if (p.f > c.f0 - 10 && p.f < c.f1) { if (cross(v, u, on - .5)) w.say('stir', c.x, 3, c.f); if (cross(v, u, on)) w.say('gasp', c.x, 3, c.f); }
      if (here && u > on + .28 && u < c.per - .15 && (hypot(p.vx, p.vf) > .7 || !p.on)) w.kill('stare', t, 0, 8, -9);
    },
  },
  lift: { // warm breath from below: floats you up to `top` while you are over it
    blow: t => !t.c.per || (t.s.t + (t.c.off || 0)) % t.c.per < t.c.per * .62,
    step(w, t, a, b, dt) { const c = t.c, p = w.p; if (!KIND.lift.blow(t) || abs(p.x - c.x) > c.w || abs(p.f - c.f) > c.d || p.y > c.top || p.y < -5) return; if (p.vy < 5.5) p.vy = min(5.5, p.vy + (GRAV + 34) * dt); if (p.on) { p.on = 0; w.say('gust', c.x, 0, c.f); } p.coy = 0; },
  },
  blink: { // now you see it. `hold` is how much of each `per` it is there
    left: t => { const c = t.c, u = (t.s.t + (c.off || 0)) % c.per, h = c.per * (c.hold || .6); return u < h ? min(1, (h - u) / .45) : 0; }, // 1 solid, falling to 0 as it is about to go
    step() {},
    box(t) { const c = t.c; return KIND.blink.left(t) > 0 ? { x0: c.x - c.w, x1: c.x + c.w, f0: c.f - c.d, f1: c.f + c.d, y0: -.35, y1: 0 } : null; },
  },
  boss: { // Old Grudge (and later someone smaller): five letterboxes, one very bad mood
    init: t => { t.s.got = [0, 0, 0, 0, 0]; t.s.n = 0; t.s.next = 1.6; t.s.q = []; },
    step(w, t, a, b, dt) {
      const c = t.c, s = t.s, p = w.p, done = s.got.reduce((x, y) => x + y, 0); if (cross(a, b, .01)) w.say(c.small ? 'squeak' : 'roar', 0, 4, c.f);
      c.box.forEach(([x, f], i) => { if (!s.got[i] && near(p, x, f, 1.35)) { s.got[i] = 1; w.say('post', x, 1, f); if (done === c.box.length - 1) { w.won = true; w.say('win', 0, 2, f); } } });
      if (w.won) { s.q = []; return; }
      s.next -= dt; if (s.next <= 0) {
        const n = s.n++, add = (k, x, f, r, d) => s.q.push({ k, x: clamp(x, -5, 5), f, r, t: -d }); s.next = (c.small ? [1.7, 1.6, 1.5, 1.45, 1.4, 1.3] : [1.6, 1.5, 1.4, 1.25, 1.1])[done];
        if (c.small && n % 3 === 2) { const gap = (n * 5 % 5) - 2; for (let k = 0; k < 3; k++) for (let i = -2; i <= 2; i++) if (i !== clamp(gap + k * (n % 2 ? 1 : -1), -2, 2)) add('spike', i * 2.2, c.f - 9 - k * 4.5, .95, .9 + k * .45); } // three rows march at you, with a gap that moves
        else if (n % 4 === 0) { add('spike', p.x + p.vx * .75, p.f + p.vf * .75, 1.2, .75); add('spike', p.x, p.f, 1, .75); }
        else if (n % 4 === 1) { const gap = (n * 7 % 5) - 2; for (let i = -2; i <= 2; i++) if (i !== gap) add('spike', i * 2.2, p.f + 1.5, .95, .95); }
        else if (n % 4 === 2) for (const [x, f] of [[0, 0], [2.4, 1.6], [-2.4, 1.6]]) add('drop', p.x + x, p.f + f, .9, .3);
        else { add('spike', p.x + p.vx * .8, p.f + p.vf * .8, 1.2, .8); add('spike', p.x + p.vx * 1.1, p.f + p.vf * 1.1, 1.1, 1.1); }
        w.say(c.small ? 'squeak' : 'grunt', 0, 4, c.f);
      }
      for (const q of s.q) {
        const o = q.t; q.t += dt; if (cross(o, q.t, q.k === 'drop' ? .55 : 0)) w.say(q.k === 'drop' ? 'thud' : 'burst', q.x, 0, q.f); if (q.t < 0) continue;
        if (q.k === 'spike' ? q.t > .04 && q.t < .5 && p.y < 1.6 && near(p, q.x, q.f, q.r) : q.t > .4 && q.t < .62 && near(p, q.x, q.f, q.r)) w.kill('boss', t, (p.x - q.x) * 3, 12, -5);
      }
      s.q = s.q.filter(q => q.t < 1);
    },
  },
};

// ---------- the trail ----------
const ACTS = ['Sunny Trail', 'The Soggy Bit', 'Rustleaf Ridge', 'Frostpine Pass', 'Grudge Hollow', 'The Night Shift', 'Cloudtop'];
const SEC = []; let L;
const R = 1, l = -1;
function part(act, name, len, build) { const o = { act, name, len, ground: [], traps: [], props: [], acorn: null }; L = o; build(); SEC.push(o); }
const G = (f0, f1, x0 = -6, x1 = 6, kind = '') => L.ground.push({ x0, x1, f0, f1, y0: -2, y1: 0, kind });
const X = (k, c) => { L.traps.push({ k, c }); return c; };
const P = (k, x, f, o = {}) => L.props.push({ k, x, f, ...o });
const sign = (x, f, text) => P('sign', x, f, { text });
const acorn = (x, y, f) => { L.acorn = { x, y, f }; };
// Trees that fall across from the left (l) or right (R). `lead` is how early the trigger sits, 4.2 catches a sprint.
const fall = (side, f, o = {}) => X('fall', { x: side * 6.6, f, dx: -side, df: 0, len: 12, at: f - 4.2, ...o });
const swat = (side, f, o = {}) => X('swat', { x: side * 6.4, f, len: 11.4, at: f - 2.1, ...o });
const drop = (x, f, o = {}) => X('drop', { x, f, r: 1, at: f - 3.6, what: 'acorn', ...o });
const spike = (x, f, o = {}) => X('spike', { x, f, r: 1.1, at: f - 1.7, ...o });
const hole = (f0, f1, x0 = -6, x1 = 6) => { if (x0 > -6) G(f0, f1, -6, x0); if (x1 < 6) G(f0, f1, x1, 6); X('pit', { x0, x1, f0, f1 }); };
const plat = (x, f, w, d, o = {}) => X('plat', { x, f, w, d, ...o });

// Act 1
part(0, 'A Nice Walk', 46, () => {
  G(0, 46); sign(-2.6, 7, 'Welcome!\nThe trees\nare friendly.'); fall(R, 17); sign(3, 23.5, 'That one\nwas an\naccident.'); fall(l, 29, { at: 23.4, delay: .12 }); swat(R, 38);
});
part(0, 'Fresh Fruit', 50, () => {
  G(0, 27); sign(2.6, 6, 'Free apples'); P('basket', 0, 12); drop(0, 12, { what: 'apple', at: { x: 0, f: 12, r: 2.6 }, r: 1.3 }); drop(-2, 18, { what: 'apple' }); drop(2, 18, { what: 'apple' }); drop(0, 21.5, { what: 'apple', at: 17.6 });
  G(30, 50); fall(l, 32.4, { at: 28, air: 1, delay: .1 }); hole(38, 41, -2, 2); L.ground = L.ground.filter(g => !(g.f0 === 30)); G(30, 38); G(41, 50); acorn(4.6, .9, 25); drop(4.6, 25, { what: 'apple', at: { x: 4.6, f: 25, r: 1.4 }, r: 1.6, delay: .5 });
});
part(0, 'Mind the Step', 52, () => {
  G(0, 15); sign(-2.8, 6, 'Jump over\nthe gap'); G(18, 26); spike(0, 19.4, { at: 16, air: 1, r: 3.4, rf: 1.2, hold: .9 }); G(29, 40); swat(l, 27.6, { at: 26.2, air: 1, delay: 0, hold: .5 }); G(42.6, 52); hole(40, 42.6, -6, 6); fall(R, 47);
});
part(0, 'The Shortcut', 54, () => {
  G(0, 54); sign(-3.4, 8, 'Long way\n<'); sign(3.2, 8, 'Safe\nshortcut\n>'); P('rocks', 0, 16); P('rocks', 0, 22);
  X('spike', { x: 3.2, f: 15, r: 2.4, rf: 1.3, at: 13, x0: .6, x1: 6 }); X('swat', { x: 6.4, f: 21, len: 5.4, at: 18.9, x0: .6, x1: 6 }); X('spike', { x: -3.4, f: 24, r: 2.2, rf: .8, at: 21.9, x0: -6, x1: -.6 });
  X('roll', { x: 0, f: 50, r: 2.2, v: 8, dir: -1, end: 27, at: 29 }); X('fall', { x: 0, f: 45.6, dx: 0, df: -1, len: 8, at: 39.4, delay: .05 }); acorn(5, .9, 27); spike(5, 27, { at: { x: 5, f: 27, r: 1.1 }, delay: .55 });
});
// Act 2
part(1, 'Wet Feet', 50, () => {
  G(0, 11); sign(2.8, 6, 'Lily pads\nhold most\npeople'); plat(0, 13.6, 1.4, 1.2, { sink: .9 }); plat(-1.6, 17.6, 1.3, 1.2, { sink: 1.6 }); plat(1, 21.4, 1.3, 1.2, { sink: .9 }); G(24, 33); spike(0, 26.4, { r: 3, rf: 1, at: 22.6, delay: .35 }); swat(R, 31); plat(0, 35.6, 1.4, 1.2, { sink: 2.6 }); plat(0, 39.4, 1.4, 1.2, { sink: .9 }); G(42, 50);
});
part(1, 'Shy Lily', 48, () => {
  G(0, 14); sign(-2.8, 7, 'This one\nis shy'); X('shy', { x: 0, f: 16.8, w: 1.4, d: 1.3, dx: 4.4, at: 11, air: 1 }); G(20, 29); fall(l, 24); X('shy', { x: 0, f: 32, w: 1.4, d: 1.3, df: 2.6, at: 25.8, air: 1 }); G(35.4, 48); drop(0, 37, { at: 33.4, r: 1.5 }); acorn(-4.8, .9, 42); swat(l, 42, { at: { x: -4.8, f: 42, r: 1.3 }, delay: .5, len: 6 });
});
part(1, 'Log Flume', 54, () => {
  G(0, 10); plat(0, 14, 1.5, 1.3, { dx: 3, per: 4 }); plat(0, 19, 1.5, 1.3, { dx: -3, per: 3.4 }); G(22, 28); X('shoot', { x: -7, f: 25, dx: 1, df: 0, v: 9, per: 1.15, len: 14, at: 16 }); plat(0, 32, 1.6, 1.5, { df: 1.8, per: 3.6 }); G(36, 54); X('swing', { f: 39.5, per: 2.8 }); X('swing', { f: 43.5, per: 2.3, off: .6 }); spike(0, 48.5, { r: 5.8, rf: .7, delay: 0, hold: .8, at: 46.6 });
});
part(1, 'Do Not Bounce', 52, () => {
  G(0, 16); sign(-2.4, 7, 'Bounce\nthe blue one'); sign(2.8, 7, 'Not\nthe red one'); X('spring', { x: -2.6, f: 14.4, r: 1.1, vy: 13, vf: 7 }); X('spring', { x: 2.6, f: 14.4, r: 1.1, vy: 34, bad: 1 }); G(22.5, 34); drop(-2.6, 25.5, { at: 20, air: 1, delay: .05, r: 1.3 });
  X('spring', { x: 2.6, f: 32.4, r: 1.1, vy: 13, vf: 7 }); X('spring', { x: -2.6, f: 32.4, r: 1.1, vy: 34, bad: 1, shade: 1 }); sign(0, 27.5, 'Same again.\nWould we lie?'); G(40.5, 52); fall(R, 45.6); acorn(2.6, 4.2, 35.4);
});
// Act 3
part(2, 'Crunchy Leaves', 52, () => {
  G(0, 12); sign(2.8, 5, 'Leaves are\nfun to\nstand on'); hole(12, 16, -6, 1.2); G(16, 20); hole(20, 24, -1.2, 6); G(24, 28); hole(28, 31, -6, -1.6); X('pit', { x0: 1.6, x1: 6, f0: 28, f1: 31 }); L.ground.pop(); G(28, 31, -1.6, 1.6); swat(l, 29.5, { at: 27.2, hold: .35 }); G(31, 52); X('roll', { x: 0, f: 29, r: 2.6, v: 7.2, dir: 1, end: 50, at: 35.5 }); fall(R, 44, { at: 39 });
});
part(2, 'Windy Ledge', 56, () => {
  G(0, 10); sign(-3, 5, 'Hold on to\nyour hat'); G(10, 26, -1.7, 1.7); X('wind', { f0: 10, f1: 26, ax: 3.6, per: 3.6 }); G(26, 32); drop(0, 29); G(32, 38, -1.4, 1.4); G(40.6, 47, -1.4, 1.4); X('wind', { f0: 32, f1: 47, ax: -3.4, per: 3 }); G(47, 56); fall(l, 50.6, { at: 46.6 }); acorn(-4.6, .9, 30); drop(-4.6, 30, { at: { x: -4.6, f: 30, r: 1.2 }, delay: .4, r: 1.4 });
});
part(2, 'Slow Clap', 52, () => {
  G(0, 52); sign(-2.8, 6, 'They love\nyou here'); X('clap', { f: 13, per: 2.2 }); X('clap', { f: 19, per: 1.9, delay: .5 }); X('clap', { f: 25, per: 1.7, delay: .2 }); spike(0, 22, { r: 1.6, rf: .8 }); P('axe', 0, 34); sign(3.2, 31.5, 'Free axe');
  for (const [s, f] of [[l, 34], [R, 33], [R, 35.4]]) fall(s, f, { at: { x: 0, f: 34, r: 1.5 }, delay: .55, quip: 'Every single tree saw you pick up that axe.' }); X('shoot', { x: 0, f: 50, dx: 0, df: -1, v: 10, per: 1.3, len: 12, at: 36 }); swat(R, 43.5, { at: 41.3 });
});
part(2, 'Rock Bottom', 58, () => {
  G(0, 12); G(14.8, 20, -3, 3); X('shy', { x: 0, f: 23, w: 1.5, d: 1.4, dx: -4, at: 17.4, air: 1 }); G(26, 32, -3, 3); spike(0, 27.5, { r: 2, rf: 1, at: 23, air: 1, delay: .5 }); plat(0, 35.5, 1.6, 1.3, { dx: 2.6, per: 3.2 }); G(38.6, 44, -3, 3); X('swing', { f: 41.4, per: 2.4 }); G(46.8, 58); X('chase', { x: -5, f: 44.6, v: 5.7, end: 56.5, at: 48, delay: .2 }); acorn(-2.4, .9, 31); spike(-2.4, 31, { r: .9, at: { x: -2.4, f: 31, r: 1 }, delay: .5 });
});
// Act 4
part(3, 'Slippery When Wet', 52, () => {
  G(0, 10); sign(2.8, 5, 'Ice is\njust shy\nwater'); G(10, 26, -4.5, 4.5, 'ice'); swat(R, 16, { len: 8, at: 13.4 }); swat(l, 21.5, { len: 8, at: 18.6 }); G(26, 30); G(32.8, 44, -2.6, 2.6, 'ice'); drop(0, 36, { at: 32.2, r: 1.2 }); X('shoot', { x: 7, f: 40, dx: -1, df: 0, v: 8, per: 1.5, len: 14, at: 34 }); G(44, 52); spike(0, 45.4, { r: 3, rf: .8, delay: .1 });
});
part(3, 'Snowball Season', 56, () => {
  G(0, 56); sign(-2.8, 6, 'Children\nat play'); X('roll', { x: -3, f: 34, r: 1.7, v: 9, dir: -1, end: 4, at: 11 }); X('roll', { x: 3, f: 42, r: 1.7, v: 9, dir: -1, end: 4, at: 14 }); X('roll', { x: 0, f: 48, r: 1.7, v: 9, dir: -1, end: 4, at: 20 }); fall(l, 30, { at: 25.6 });
  X('roll', { x: 0, f: 26, r: 3.4, v: 6.9, dir: 1, end: 54, at: 34 }); swat(R, 42, { low: 1, at: 39.6, hold: 1.4 }); swat(l, 47, { low: 1, at: 44.6, hold: 1.4 }); acorn(4.8, .9, 21); X('spike', { x: 4.8, f: 21, r: 1, at: { x: 4.8, f: 21, r: 1.1 }, delay: .5 });
});
part(3, 'Thin Ice', 54, () => {
  G(0, 9); G(9, 13, -6, 6, 'ice'); hole(13, 16, -2, 6); hole(16, 19, -6, 2); G(19, 23, -6, 6, 'ice'); X('clap', { f: 21, per: 2.4 }); plat(0, 25.6, 1.5, 1.2, { dx: 2.8, per: 3.4 }); plat(0, 29.4, 1.5, 1.2, { dx: 2.8, per: 3.4, off: .5 }); G(32, 38); drop(0, 33.6, { at: 29.8, air: 1, r: 1.5 }); X('shy', { x: 0, f: 40.8, w: 1.5, d: 1.3, dx: 4.4, at: 35, air: 1 }); G(43.8, 54); swat(l, 48); swat(R, 49.4, { at: 46.5, low: 1 });
});
part(3, 'Trust the Flag', 56, () => {
  G(0, 20); P('flag', 0, 13); spike(0, 13, { at: { x: 0, f: 13, r: 1.7 }, r: 2, quip: 'That was not a real flag.' }); G(22.8, 34); X('swing', { f: 27, per: 2.2 }); P('flag', 0, 31); sign(2.6, 29.4, 'Real flag'); spike(0, 31, { at: { x: 0, f: 31, r: 1.7 }, r: 2, quip: 'Fooled twice. The trees are thrilled.' });
  G(34, 42, -1.5, 1.5, 'ice'); X('wind', { f0: 34, f1: 42, ax: 2.6, per: 3.2 }); G(42, 56); X('chase', { x: 0, f: 38.5, v: 5.6, end: 55, at: 45.5 }); fall(R, 51.5, { at: 46.9 }); acorn(-4.8, .9, 32); swat(l, 32, { at: { x: -4.8, f: 32, r: 1.2 }, delay: .45, len: 5 });
});
// Act 5
part(4, 'They Have Legs', 58, () => {
  G(0, 24); sign(-2.8, 5, 'Running is\nnot allowed'); X('chase', { x: 0, f: 2, v: 5.5, end: 40, at: 10 }); swat(R, 17, { low: 1, hold: 1 }); G(26.6, 42); fall(l, 31, { at: 26.8 }); spike(0, 36, { r: 1.8, at: 34.2 }); G(44.6, 58); X('chase', { x: 0, f: 55, v: 4.4, end: 57, at: 45.5, delay: .1 });
});
part(4, 'Firing Range', 56, () => {
  G(0, 56); sign(2.8, 5, 'Keep left.\nNo, right.'); for (const [f, s, v] of [[12, 1, 8], [16, -1, 9], [20, 1, 10], [24, -1, 11]]) X('shoot', { x: s * 7, f, dx: -s, df: 0, v, per: 1.2, len: 14, at: 6 }); for (const x of [-4, -1.4, 1.4, 4]) X('shoot', { x, f: 52, dx: 0, df: -1, v: 9, per: 2, delay: (x + 4) * .24, len: 22, at: 27 }); spike(0, 40, { r: 1.4 }); P('rocks', 0, 32); acorn(0, .9, 46); drop(0, 46, { r: 2, at: { x: 0, f: 46, r: 1.6 }, delay: .4 });
});
part(4, 'The Greatest Hits', 66, () => {
  G(0, 12); drop(0, 10, { r: 1.6, what: 'piano', at: 6.6, quip: 'Nobody knows where they got the piano.' }); hole(12, 15, -6, 6); G(15, 20); X('swing', { f: 18, per: 2.2 }); X('shy', { x: 0, f: 22.8, w: 1.5, d: 1.3, dx: 4.4, at: 17.5, air: 1 }); G(26, 38); X('clap', { f: 29, per: 1.9 }); X('clap', { f: 33.5, per: 1.6 }); G(38, 46, -1.6, 1.6); X('wind', { f0: 38, f1: 46, ax: 3.4, per: 3 }); X('spring', { x: 0, f: 45, r: 1.2, vy: 13, vf: 7 }); G(51.5, 66); fall(R, 56, { at: 52 }); X('spike', { x: 0, f: 61, r: 5.8, rf: .8, at: 58.8, delay: 0, hold: .9 });
});
part(4, 'Old Grudge', 50, () => {
  G(0, 50); sign(-2.8, 5, 'Post five\napologies'); P('oak', 0, 43); X('boss', { f: 43, at: 12, box: [[-4, 18], [4, 23], [-4, 29], [4.2, 34], [0, 37.5]] }); acorn(-5, .9, 32);
});

// Act 6. Old Grudge forgave you. The evening staff did not get the memo.
const stare = (f0, f1, o = {}) => X('stare', { x: 0, f: f1 + 3.5, f0, f1, per: 3.6, ...o });
const lift = (f, o = {}) => X('lift', { x: 0, f, w: 1.9, d: 1.5, top: 2.4, ...o });
const blink = (x, f, off, o = {}) => X('blink', { x, f, w: 1.5, d: 1.3, per: 2.6, off, ...o });
part(5, 'All Forgiven', 54, () => {
  G(0, 24); sign(-2.8, 5, 'All forgiven!\nHome is\nthis way'); sign(2.8, 11, 'Honest'); fall(l, 18, { at: 13.6 }); swat(R, 21.4, { at: 18.2, air: 1, delay: .1, hold: .5 }); G(26.8, 54); drop(0, 28.4, { at: 24.4, r: 1.5, what: 'apple' }); X('fall', { x: 0, f: 42, dx: 0, df: -1, len: 9, at: 33.5, delay: .1 }); spike(-3.4, 38.6, { r: 2.2, rf: .8, at: 36.8, x0: -6, x1: -.6 }); fall(R, 48, { at: 43.6 });
});
part(5, 'Only When You Move', 58, () => {
  G(0, 58); sign(-2.8, 6, 'It only sees\nyou move'); stare(11, 30, { x: 5, f: 32 }); P('rocks', 0, 20); swat(l, 34.6); stare(38, 51, { x: -5, f: 53, per: 3, off: 1 }); drop(0, 44, { r: 1.2, at: 40.6, delay: .3 }); acorn(4.8, .9, 26); X('spike', { x: 4.8, f: 26, r: 1, at: { x: 4.8, f: 26, r: 1 }, delay: .75 });
});
part(5, 'Now You See It', 54, () => {
  G(0, 11); sign(2.8, 6, 'Bridge open\nsometimes'); blink(0, 13.6, 0); blink(-1.4, 17.4, .8); blink(1.2, 21.2, 1.6); G(23.8, 32); spike(0, 25.4, { r: 2.4, rf: .9, at: 21, air: 1, delay: .45 }); swat(R, 29.6); blink(0, 34.4, .4, { per: 2.1 }); plat(0, 38.2, 1.5, 1.2, { dx: 2.4, per: 3 }); blink(0, 42, 1.2, { per: 2.1 }); G(44.6, 54); fall(l, 49);
});
part(5, 'Do Not Wake Grandpa', 60, () => {
  G(0, 27); sign(-2.8, 5, 'Shhh'); stare(9, 26, { x: -5, f: 28, per: 4.2, nap: .5 }); X('clap', { f: 15, per: 2.1 }); X('swing', { f: 21, per: 2.8 }); G(29.8, 60); X('stare', { x: 5, f: 50, f0: 32, f1: 47, per: 3.4, off: .6, nap: .6 }); for (const f of [36, 41]) X('shoot', { x: f === 36 ? 7 : -7, f, dx: f === 36 ? -1 : 1, df: 0, v: 8, per: 1.7, len: 14, at: 29.8 }); X('chase', { x: 0, f: 41, v: 5.6, end: 59, at: 50.5, delay: .15 }); acorn(-4.8, .9, 45); swat(l, 45, { at: { x: -4.8, f: 45, r: 1.2 }, delay: .7, len: 5 });
});
part(5, 'Clocking Off', 60, () => {
  G(0, 20); X('chase', { x: 0, f: 1, v: 5.4, end: 36, at: 9 }); swat(R, 14, { low: 1, hold: .8 }); blink(0, 22.6, .5, { per: 1.9, hold: .7 }); G(25, 38); swat(l, 30, { low: 1, hold: .8 }); X('clap', { f: 34.5, per: 1.7 }); hole(38, 41.4, -6, 1); G(41.4, 60); stare(43, 53, { x: 0, f: 57.5, per: 2.8, nap: .6 }); spike(0, 48, { r: 2, rf: .9, at: 45.8, delay: .25 });
});
// Act 7
part(6, 'Warm Air', 56, () => {
  G(0, 11); sign(-2.8, 5, 'The clouds\nbreathe out'); lift(14); lift(18.4); G(21.6, 30); drop(0, 23.4, { r: 1.5, at: 19.8, delay: .1 }); G(30, 33, -2, 2); lift(36, { per: 3 }); lift(40.4, { per: 3, off: 1.5 }); G(43.6, 56); X('swing', { f: 46.5, per: 2.3 }); fall(R, 51.6); acorn(1.4, 3.4, 18.4);
});
part(6, 'Head in the Clouds', 58, () => {
  G(0, 10); blink(0, 12.8, 0, { per: 2.4 }); lift(16.8, { x: 1.6 }); blink(1.4, 20.8, 1, { per: 2.4 }); G(23.6, 31, -2.4, 2.4); X('wind', { f0: 23.6, f1: 31, ax: 3.4, per: 2.8 }); spike(0, 28, { r: 1.3 }); X('shy', { x: 0, f: 33.8, w: 1.5, d: 1.3, dx: 4.4, at: 28.8, air: 1 }); G(37, 58); stare(39, 50, { x: 4.6, f: 53, per: 3 }); X('roll', { x: -3, f: 56, r: 1.8, v: 8, dir: -1, end: 36, at: 42 }); swat(R, 54);
});
part(6, 'Tightrope', 58, () => {
  G(0, 9); sign(2.8, 5, 'One at\na time'); G(9, 25, -.9, .9); X('swing', { f: 14, per: 2.6 }); X('swing', { f: 19.5, per: 2.2, off: .8 }); G(25, 31); X('shoot', { x: 0, f: 48.6, dx: 0, df: -1, v: 9, per: 2, len: 22, at: 26 }); G(31, 41, -1, 1); X('wind', { f0: 33, f1: 41, ax: -2.6, per: 3.4 }); G(43.6, 58); swat(l, 45, { at: 41.6, air: 1, delay: .5 }); fall(R, 53); acorn(-4.8, .9, 28); drop(-4.8, 28, { at: { x: -4.8, f: 28, r: 1.2 }, r: 1.6, delay: .45 });
});
part(6, 'Everything at Once', 70, () => {
  G(0, 12); drop(0, 9, { r: 1.6, what: 'piano', at: 5.6, quip: 'They saved up for a second piano.' }); X('spring', { x: 0, f: 11, r: 1.1, vy: 13, vf: 7 }); G(17.6, 26); X('clap', { f: 21, per: 1.8 }); blink(0, 28.6, .3, { per: 2.2 }); lift(32.6); blink(0, 36.6, 1.1, { per: 2.2 }); G(39.2, 53); stare(40.4, 50, { x: -4.8, f: 54, per: 2.9 }); hole(50.4, 53, -1.6, 6); L.ground = L.ground.filter(g => g.f0 !== 39.2); G(39.2, 50.4); G(53, 70); X('roll', { x: 0, f: 49, r: 2.6, v: 7, dir: 1, end: 69, at: 55 }); swat(R, 60, { low: 1, hold: 1.2 }); fall(l, 65, { at: 60 });
});
part(6, 'The Smallest Grudge', 50, () => {
  G(0, 50); sign(-2.8, 5, 'You carved\nyour name in\nmy mum'); P('oak', 0, 43); X('boss', { f: 43, at: 12, small: 1, box: [[4, 17], [-4.2, 21], [4.2, 26], [-4, 31], [4, 35], [0, 38]] }); acorn(5, .9, 38);
});

let off = 0; const TRAPS = [], GROUND = []; let nut = 0;
SEC.forEach((o, i) => {
  o.i = i; o.f0 = off; o.f1 = off + o.len; o.wet = ![2, 4, 6].includes(o.act); o.boss = o.traps.find(t => t.k === 'boss');
  for (const g of o.ground) { g.f0 += off; g.f1 += off; g.sec = i; GROUND.push(g); }
  for (const p of o.props) p.f += off;
  if (o.acorn) { o.acorn.f += off; o.acorn.id = nut++; }
  for (const t of o.traps) { const c = t.c; for (const k of ['f', 'f0', 'f1', 'end']) if (c[k] !== undefined) c[k] += off; if (typeof c.at === 'number') c.at += off; else if (c.at) c.at.f += off; if (c.box) c.box.forEach(b => { b[1] += off; }); t.sec = i; t.id = TRAPS.length; TRAPS.push(t); }
  for (const p of o.props) if (p.k === 'rocks') { const g = { x0: p.x - .7, x1: p.x + .7, f0: p.f - 1.6, f1: p.f + 1.6, y0: 0, y1: 2.6, kind: 'rock', sec: i }; GROUND.push(g); }
  for (const p of o.props) if (p.k === 'oak') GROUND.push({ x0: -7, x1: 7, f0: p.f - 1.5, f1: p.f + 7, y0: 0, y1: 20, kind: 'rock', sec: i });
  for (const { k, c } of o.traps) if (k === 'shoot' && c.df) GROUND.push({ x0: c.x - .45, x1: c.x + .45, f0: c.f + .1, f1: c.f + .9, y0: 0, y1: 1.5, kind: 'rock', sec: i });
  off += o.len;
});

// ---------- a run ----------
function World(sec = 0) {
  const w = { ev: [], t: 0, sec, won: false, got: null, p: null, traps: TRAPS.map(t => ({ ...t, s: {} })) };
  w.say = (n, x, y, f) => { if (w.ev.length < 60) w.ev.push([n, x, y, f]); };
  w.kill = (why, t, vx, vy, vf) => { const p = w.p; if (p.dead || w.won) return; p.dead = why; p.by = t; p.on = 0; p.vx = vx; p.vy = vy; p.vf = vf; w.say('die', p.x, p.y, p.f); };
  w.spawn = s => {
    w.sec = s; w.t = 0; w.won = false; w.got = null; w.ev.length = 0; w.p = { x: 0, y: 0, f: SEC[s].f0 + 2, vx: 0, vy: 0, vf: 0, on: -1, coy: 0, buf: 0, dead: '', by: null, face: 0 };
    w.near(); for (const t of w.traps) { t.s = { on: false, t: 0 }; if (KIND[t.k].init) KIND[t.k].init(t); }
  };
  w.near = () => { w.live = w.traps.filter(t => abs(t.sec - w.sec) <= 1); w.floor = GROUND.filter(g => abs(g.sec - w.sec) <= 1); };
  w.boxes = () => { const a = []; for (const t of w.live) if (KIND[t.k].box) { const b = KIND[t.k].box(t); if (b) { b.id = t.id + 1; a.push(b); } } return a; };
  // go: { x, f } from -1 to 1, jump: pressed this step, held: still down
  w.step = (go, jump, held) => {
    const p = w.p, dt = STEP; w.t += dt; if (p.dead) { p.vy -= GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.f += p.vf * dt; if (p.y < 0 && p.y > -.6 && p.vy < 0 && p.dead !== 'water' && p.dead !== 'cliff' && w.floor.some(g => g.y1 === 0 && p.x > g.x0 && p.x < g.x1 && p.f > g.f0 && p.f < g.f1)) { p.y = 0; p.vy *= -.35; p.vx *= .5; p.vf *= .5; } }
    const old = w.boxes();
    for (const t of w.live) { const s = t.s, k = KIND[t.k], a = s.t; if (!s.on && !p.dead && (t.sec >= w.sec || t.c.at === undefined) && (k.set ? k.set(w, t) : sprung(w, t.c))) s.on = true; if (s.on) { s.t += dt; k.step(w, t, a, s.t, dt); } }
    if (p.dead || w.won) return;
    const now = w.boxes(), all = w.floor.concat(now);
    if (p.on > 0) { const a = old.find(b => b.id === p.on), b = now.find(b => b.id === p.on); if (a && b && b.move) { p.x += b.x0 - a.x0; p.f += b.f0 - a.f0; p.y = b.y1; } }
    let ice = false; if (p.on) for (const g of w.floor) if (g.kind === 'ice' && p.x > g.x0 && p.x < g.x1 && p.f > g.f0 && p.f < g.f1) ice = true;
    const n = max(1, hypot(go.x, go.f)), acc = (p.on ? ice ? 9 : 60 : 30) * dt, tx = go.x / n * RUN, tf = go.f / n * RUN;
    p.vx += clamp(tx - p.vx, -acc, acc); p.vf += clamp(tf - p.vf, -acc, acc); if (hypot(go.x, go.f) > .1) p.face = Math.atan2(go.x, go.f);
    if (jump) p.buf = .13; else p.buf -= dt; p.coy = p.on ? .1 : p.coy - dt;
    if (p.buf > 0 && p.coy > 0) { p.vy = JUMP; p.on = 0; p.coy = p.buf = 0; w.say('jump', p.x, p.y, p.f); }
    p.vy -= GRAV * dt * (p.vy > 0 && !held && p.vy < JUMP ? 1.7 : 1);
    const hits = b => p.x + HALF > b.x0 && p.x - HALF < b.x1 && p.f + HALF > b.f0 && p.f - HALF < b.f1 && p.y + TALL > b.y0 && p.y < b.y1 - .02;
    for (const [q, v] of [['x', 'vx'], ['f', 'vf']]) {
      p[q] += p[v] * dt; if (q === 'x') p.x = clamp(p.x, -EDGE, EDGE);
      for (const b of all) if (hits(b)) { if (b.y1 - p.y < .32) { p.y = b.y1; p.vy = max(0, p.vy); continue; } const lo = b[q + '0'] - HALF, hi = b[q + '1'] + HALF; p[q] = abs(p[q] - lo) < abs(p[q] - hi) ? lo - .001 : hi + .001; p[v] = 0; }
    }
    const was = p.on, fell = p.vy; p.y += p.vy * dt; p.on = 0;
    for (const b of all) if (p.vy <= 0 && p.x + HALF * .7 > b.x0 && p.x - HALF * .7 < b.x1 && p.f + HALF * .7 > b.f0 && p.f - HALF * .7 < b.f1 && p.y <= b.y1 + .001 && p.y > b.y1 - .45) { p.y = b.y1; p.vy = 0; p.on = b.id || -1; }
    if (p.on && !was && fell < -4) w.say('land', p.x, p.y, p.f);
    p.f = max(p.f, SEC[w.sec].f0 + .5); const o = SEC[w.sec], wet = o.wet;
    if (p.y < (wet ? -1.3 : -6)) { w.say(wet ? 'splash' : 'whistle', p.x, p.y, p.f); w.kill(wet ? 'water' : 'cliff', null, p.vx * .3, wet ? 5 : p.vy, p.vf * .3); }
    if (o.acorn && w.got === null && hypot(p.x - o.acorn.x, p.f - o.acorn.f) < .95 && abs(p.y + .7 - o.acorn.y) < 1.3) { w.got = o.acorn.id; w.say('nut', p.x, 1, p.f); }
    if (p.f > o.f1 + 1.4 && w.sec < SEC.length - 1 && p.on) { w.sec++; w.near(); w.flag = true; w.say('flag', 0, 1, o.f1 + 2); }
  };
  w.save = () => JSON.stringify({ p: { ...w.p, by: null }, t: w.t, sec: w.sec, won: w.won, got: w.got, s: w.live.map(t => t.s) });
  w.load = j => { const o = JSON.parse(j); w.p = o.p; w.t = o.t; if (w.sec !== o.sec) { w.sec = o.sec; w.near(); } w.won = o.won; w.got = o.got; w.live.forEach((t, i) => { t.s = o.s[i]; }); w.ev.length = 0; };
  w.spawn(sec); return w;
}
root.Grudge = { World, SEC, ACTS, KIND, GROUND, TRAPS, STEP, FALL, TALL, beat, NUTS: nut, LENGTH: off };
if (typeof module !== 'undefined') module.exports = root.Grudge;
})(typeof window !== 'undefined' ? window : globalThis);
