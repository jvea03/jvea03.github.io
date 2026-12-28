// Holdout Highway: the rules. No drawing here, so tests can play whole stages without a screen.
// The squad stands at d = 0 and everything else comes down the road towards it. x is left to right, d is distance ahead.
const HH = {};
{
  const ROAD = 4.5, RANGE = 28, SHOWN = 70, STAGES = 30;
  const GUNS = [
    { n: 'Pistol', dmg: 1, rate: 2.6 }, { n: 'SMG', dmg: .8, rate: 5 }, { n: 'Rifle', dmg: 1.7, rate: 3.5 },
    { n: 'Scattergun', dmg: 1.1, rate: 2.5, fan: 3 }, { n: 'Minigun', dmg: 1.15, rate: 9 }, { n: 'Rockets', dmg: 5.2, rate: 2.4, boom: 1.7 },
  ];
  const dps = t => GUNS[t].dmg * GUNS[t].rate * (GUNS[t].fan || 1);
  const KINDS = {
    walker: { hp: 1, sp: 1.6, bite: 1, r: .42 }, runner: { hp: .6, sp: 4.2, bite: 1, r: .4 }, brute: { hp: 9, sp: .9, bite: 6, r: .95 },
    spitter: { hp: 2, sp: .3, bite: 1, r: .45 }, bloater: { hp: 3, sp: 1.3, bite: 4, r: .7 },
  };
  const ZONES = ['Maple Street', 'Longspan Bridge', 'Dustbowl Road', 'Whiteout Pass', 'Rustworks', 'Neon Harbor'];
  const BOSSES = [
    { n: 'Big Gus', d: 'Fell asleep in a road works. Woke up like this.', a: ['slam', 'call', 'slam'] },
    { n: 'The Toll Keeper', d: 'Exact change only.', a: ['half', 'call', 'half', 'charge'] },
    { n: 'Sheriff Rattlebones', d: 'The last law in Dustbowl.', a: ['spit', 'charge', 'spit', 'call'] },
    { n: 'Old Frostbite', d: 'He was only going out for firewood.', a: ['slam', 'half', 'spit', 'call'] },
    { n: 'Foreman Crunch', d: 'Night shift. Every night.', a: ['charge', 'slam', 'half', 'call'] },
    { n: 'Captain Undertow', d: 'He went down with the ship. The ship stayed down.', a: ['half', 'spit', 'charge', 'slam', 'call'] },
  ];
  const HEROES = {
    mags: { n: 'Mags Calloway', job: 'Pilot', skill: 'Air drop', d: 'Calls in bombs along the whole road.', at: 0, cd: 20 },
    bruno: { n: 'Bruno Bell', job: 'Riot guard', skill: 'Shield wall', d: 'Nobody in the squad can fall while it holds.', at: 2, cd: 24 },
    rosa: { n: 'Rosa Reyes', job: 'Recruiter', skill: 'Rally', d: 'New soldiers join the squad on the spot.', at: 5, cd: 26 },
    fizz: { n: 'Professor Fizz', job: 'Chemist', skill: 'Deep freeze', d: 'Freezes every enemy on the road, bosses too.', at: 9, cd: 24 },
    volt: { n: 'Granny Volt', job: 'Electrician', skill: 'Chain lightning', d: 'Strikes the toughest enemies first.', at: 14, cd: 18 },
    otis: { n: 'Otis and the goats', job: 'Goat herder', skill: 'Stampede', d: 'A herd of goats clears the road. They enjoy it.', at: 19, cd: 24 },
  };
  const BUILDINGS = {
    hq: { n: 'Command post', d: 'Sets how far every other building can be upgraded.', f: l => `Other buildings up to level ${l}` },
    barracks: { n: 'Barracks', d: 'More soldiers at the start of every mission.', f: l => `Start with ${2 + l} soldiers` },
    armory: { n: 'Armory', d: 'Every shot hits harder.', f: l => `+${(l - 1) * 10}% damage` },
    range: { n: 'Shooting range', d: 'The whole squad fires faster.', f: l => `+${(l - 1) * 4}% fire rate` },
    clinic: { n: 'Clinic', d: 'Some fallen soldiers get straight back up.', f: l => `${(l - 1) * 2}% of losses saved` },
    yard: { n: 'Scrapyard', d: 'Makes scrap while you are away, for up to 8 hours.', f: l => `${yardRate(l)} scrap a minute` },
  };
  const MAXLV = 20;
  const yardRate = l => Math.round(4 * 1.22 ** (l - 1));
  const price = (id, l) => Math.round((id === 'hq' ? 130 : 60) * 1.27 ** (l - 1) / 5) * 5;
  const heroPrice = l => Math.round(90 * 1.3 ** (l - 1) / 5) * 5;
  const reward = i => Math.round(170 * 1.19 ** i / 5) * 5;
  // What a stage expects the player to have built by the time they reach it.
  const wanted = i => 1 + i * .58;
  const power = b => (1 + (b.armory - 1) * .1) * (1 + (b.range - 1) * .04);
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const slot = k => { const r = .34 * Math.sqrt(k), a = k * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const SLOTS = [...Array(SHOWN)].map((_, k) => slot(k));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class Run {
    // o: stage (0 to 29), endless, b (building levels), team ([{ id, lv }]), seed
    constructor(o) {
      const b = o.b; this.o = o; this.i = o.stage; this.rnd = rng(o.seed ?? 77 + this.i * 991); this.fx = o.fx || Math.random;
      this.up = power(b); this.saveRate = (b.clinic - 1) * .02; this.team = o.team.map(h => ({ ...h, t: HEROES[h.id].cd * .5 }));
      this.n = 2 + b.barracks; this.x = this.tx = 0; this.tier = 0; this.dist = 0; this.speed = 5.5; this.t = 0; this.fire = 0; this.halt = false;
      this.foes = []; this.gates = []; this.crates = []; this.shots = []; this.zones = []; this.bombs = []; this.goats = []; this.ev = []; this.boss = null;
      this.state = 'run'; this.coins = 0; this.kills = 0; this.shield = 0; this.frozen = 0; this.owed = 0; this.most = this.n; this.seg = 0;
      const L = wanted(this.i);
      // The generator follows an imagined average squad down the road and sizes every fight to it.
      this.e = o.endless ? { n: this.n, t: 0, u: this.up, h: this.heroGuns() } : { n: 2 + L, t: 0, u: (1 + (L - 1) * .1) * (1 + (L - 1) * .04), h: this.i ? 5 + L * .5 : 3 };
      this.plan = []; this.at = 26; this.long = 8 + Math.floor(this.i / 5);
      if (!o.endless) { for (let k = 0; k < this.long; k++) this.make(k, k / this.long); this.plan.push({ at: this.at + 10, k: 'boss' }); this.end = this.at + 10; }
    }
    heroGuns() { return this.team.reduce((a, h) => a + 2 + h.lv, 0); }
    edps() { return (this.e.n + this.e.h) * dps(this.e.t) * this.e.u; }
    dps() { return (this.n + this.heroGuns()) * dps(this.tier) * this.up; }
    hard(p) { return this.o.endless ? 1.1 + this.seg * .03 : HH.A + this.i / 29 * HH.B + p * .3; }
    get R() { return .34 * Math.sqrt(Math.min(this.n, SHOWN)) + .2; }

    make(k, p) {
      const r = this.rnd, e = this.e, i = this.o.endless ? 10 + this.seg : this.i, at = this.at, add = o => this.plan.push({ at, ...o });
      const cap = 60 + i * 7, side = r() < .5 ? -1 : 1, D = this.edps();
      if (k % 2 === 0) {                                                  // a choice between two gates
        const room = clamp(1.15 - e.n / cap, .3, 1), grow = Math.max(4, Math.round(e.n * (.3 + r() * .2) * room)), hp = D * 2.4 / Math.max(5, e.n * .4), pick = r();
        let a, b, got;
        if (k && pick < .4 && e.n < cap / 2) { a = { op: 'x', v: 2 }; b = { op: '+', v: Math.round(e.n * (.5 + r() * .6)), hp }; got = e.n; }
        else if (pick < .72) { const m = Math.round(e.n * .15) + 1; a = { op: '+', v: grow, hp }; b = { op: '+', v: -m, hp: hp * .62, lure: 1 }; got = grow + e.n * .4 * room; }
        else { a = { op: '+', v: grow, hp }; b = { op: '/', v: 2 }; got = grow + e.n * .4 * room; }
        for (const g of [a, b]) if (g.op === '+') g.top = Math.round(Math.max(9, e.n * .55 * room) + Math.max(0, g.v));
        e.n += got * .85;
        add({ k: 'gates', l: side < 0 ? a : b, r: side < 0 ? b : a }); this.at += 17;
      } else {
        const gun = e.t < 5 && (k % 4 === 1 ? r() < .95 : r() < .3) && e.t < 1 + i / 4, h = this.hard(p), both = k > 1 && r() < .45;
        if (gun || both) {
          const what = gun ? 'gun' : r() < .6 ? 'men' : 'coin';
          add({ k: 'crate', x: side * 2.3, hp: D * (both ? 1.5 : 2.1), what, v: what === 'men' ? Math.round(e.n * .4) + 2 : what === 'coin' ? Math.round(reward(i) * .15) : 0 });
        }
        if (!gun || both) { this.horde(at + (both ? 4 : 0), D * 4.2 * h * (both ? .6 : 1), i, both ? -side : 0); this.at += 8; }
        else if (i > 0) this.horde(at + 9, D * 1.6 * h, i, 0);
        if (gun) e.t++;
        e.n *= .94; this.at += 20;
      }
    }
    horde(at, hp, i, side) {
      const r = this.rnd, list = [], n = Math.min(56, 12 + Math.round(i * 1.3) + Math.floor(r() * 6)), pool = ['walker'];
      if (i > 1) pool.push('runner'); if (i > 5) pool.push('bloater'); if (i > 8) pool.push('runner');
      let sum = 0;
      for (let k = 0; k < n; k++) {
        const kind = r() < .62 ? 'walker' : pool[Math.floor(r() * pool.length)];
        list.push({ kind, x: side ? side * (.6 + r() * 3.5) : (r() * 2 - 1) * 4, d: r() * 13 + (kind === 'runner' ? 9 : 0) }); sum += KINDS[kind].hp;
      }
      for (let k = 0; k < (i > 2 ? 1 + Math.floor(i / 11) : 0); k++) { list.push({ kind: 'brute', x: (r() * 2 - 1) * 3, d: 6 + k * 3 }); sum += 9; }
      if (i > 9) for (let k = 0; k < 1 + Math.floor(i / 14); k++) { list.push({ kind: 'spitter', x: (r() * 2 - 1) * 3.6, d: 13 }); sum += 2; }
      this.plan.push({ at, k: 'horde', list, u: hp / sum });
    }
    foe(kind, x, d, u) {
      const K = KINDS[kind];
      this.foes.push({ kind, x, d, hp: K.hp * u, max: K.hp * u, sp: K.sp * (.85 + this.rnd() * .3), r: K.r, off: this.rnd() * 2 - 1, ph: this.rnd() * 6, spit: 1 + this.rnd() * 2, id: Run.id++ });
    }
    emit(k, o) { this.ev.push({ k, ...o }); }

    lose(k, x, d) {
      if (this.shield > 0) return this.emit('block', { x, d });
      this.owed += k * (1 - this.saveRate); const c = Math.min(this.n, Math.floor(this.owed)); if (!c) return;
      this.owed -= c; this.n -= c; this.emit('fall', { c, x, d });
      if (this.n <= 0) { this.state = 'lost'; this.emit('lost'); }
    }
    gain(c) { this.n = Math.min(999, this.n + c); this.most = Math.max(this.most, this.n); }
    kill(f) {
      if (f.dead) return; f.dead = true; this.kills++; this.emit('pop', { x: f.x, d: f.d, kind: f.kind, f });
      for (const h of this.team) h.t = Math.max(0, h.t - .06);
      if (f.kind === 'bloater') { this.emit('boom', { x: f.x, d: f.d, r: 2, goo: 1 }); for (const g of this.foes) if (!g.dead && Math.hypot(g.x - f.x, g.d - f.d) < 2) this.hit(g, f.max * .7); }
    }
    hit(f, dmg) { f.hp -= dmg; f.hurt = .12; if (f.hp <= 0) this.kill(f); }
    hitBoss(dmg) {
      const b = this.boss; if (!b || b.dead) return; b.hp -= dmg; b.hurt = .1;
      if (b.hp > 0) return;
      b.dead = true; this.kills++; this.emit('bossDown', { x: b.x, d: b.d }); this.zones = []; for (const f of this.foes) if (!f.dead) this.kill(f);
      if (this.o.endless) { this.boss = null; this.halt = false; } else { this.state = 'won'; this.emit('won'); }
    }
    crack(c, dmg) {
      c.hp -= dmg; c.hurt = .1; if (c.hp > 0 || c.dead) return; c.dead = true;
      if (c.what === 'gun') { if (this.tier < 5) this.tier++; } else if (c.what === 'men') this.gain(c.v); else this.coins += c.v;
      this.emit('crack', { x: c.x, d: c.d, what: c.what, v: c.v });
    }

    skill(j) {
      const h = this.team[j]; if (!h || h.t > 0 || this.state !== 'run') return false;
      const p = 1 + h.lv * .09, D = this.dps(); h.t = HEROES[h.id].cd; this.emit('skill', { id: h.id });
      if (h.id === 'mags') for (let k = 0; k < 7; k++) this.bombs.push({ t: .5 + k * .16, x: (this.fx() * 2 - 1) * 2.6, d: 6 + k * 3, dmg: D * .9 * p });
      if (h.id === 'bruno') this.shield = 4 + h.lv * .2;
      if (h.id === 'rosa') { const c = Math.round(3 + h.lv * 2 + this.n * .12); this.gain(c); this.emit('gain', { c }); }
      if (h.id === 'fizz') this.frozen = 3 + h.lv * .15;
      if (h.id === 'volt') {
        const t = this.foes.filter(f => !f.dead && f.d < 30).sort((a, b) => b.hp - a.hp).slice(0, 8 + h.lv); this.emit('bolt', { to: [...t, ...(this.boss ? [this.boss] : [])].map(f => ({ x: f.x, d: f.d })) });
        for (const f of t) this.hit(f, D * .8 * p); this.hitBoss(D * 2.6 * p);
      }
      if (h.id === 'otis') for (let k = 0; k < 12; k++) this.goats.push({ x: -3.9 + k * .71, d: -4 - this.fx() * 5, dmg: D * .5 * p, hits: new Set() });
      return true;
    }

    step(dt) {
      this.t += dt; const R = this.R, lim = ROAD - Math.min(R, 2.4) - .05;
      this.tx = clamp(this.tx, -lim, lim); this.x += clamp(this.tx - this.x, -16 * dt, 16 * dt);
      if (this.state !== 'run') { this.drift(dt); return; }
      const go = this.halt ? 0 : this.speed; this.dist += go * dt; this.go = go;
      for (const h of this.team) h.t = Math.max(0, h.t - dt);
      this.shield = Math.max(0, this.shield - dt); this.frozen = Math.max(0, this.frozen - dt); const cold = this.frozen > 0;

      if (this.o.endless && this.plan.length < 4 && !this.halt) {
        const k = this.seg++; this.make(k, 0); if (k % 10 === 9) { this.plan.push({ at: this.at + 6, k: 'boss' }); this.at += 34; }
        this.plan.sort((a, b) => a.at - b.at);
      }
      while (this.plan.length && this.plan[0].at < this.dist + 46) {
        const p = this.plan.shift(), d = p.at - this.dist;
        if (p.k === 'gates') this.gates.push({ d, l: { ...p.l, bank: 0 }, r: { ...p.r, bank: 0 } });
        if (p.k === 'crate') this.crates.push({ d, x: p.x, hp: p.hp, max: p.hp, what: p.what, v: p.v });
        if (p.k === 'horde') for (const f of p.list) this.foe(f.kind, f.x, d + f.d, p.u);
        if (p.k === 'boss') this.arrive(d);
      }

      // shooting
      const G = GUNS[this.tier]; this.fire += dt * G.rate * (this.o.b ? 1 : 1);
      while (this.fire >= 1) {
        this.fire--; const heads = Math.min(this.n, 14), dmg = G.dmg * this.up * (this.n + this.heroGuns()) / heads, shown = Math.min(this.n, SHOWN);
        for (let k = 0; k < heads; k++) {
          const s = SLOTS[Math.floor(this.fx() * shown)];
          for (let q = 0; q < (G.fan || 1); q++) this.shots.push({ x: this.x + s[0], d: s[1] + .4 - this.fx() * .7, vx: G.fan ? (q - 1) * 2.2 : 0, dmg, life: RANGE, boom: G.boom });
        }
        this.emit('fire', { tier: this.tier });
      }
      const live = this.foes, B = this.boss;
      for (const s of this.shots) {
        const v = (s.boom ? 30 : 44) * dt; s.d += v; s.x += s.vx * dt; s.life -= v; if (s.life <= 0) { s.dead = 1; continue; }
        const near = (o, w, y) => Math.abs(o.x - s.x) < w && s.d >= o.d - y && s.d - v <= o.d + y;
        for (const c of this.crates) if (!c.dead && near(c, 1.75, .7)) { this.crack(c, s.dmg); this.emit('tick', { x: s.x, d: c.d - .8 }); s.dead = 1; break; }
        if (!s.dead) for (const g of this.gates) if (s.d >= g.d && s.d - v <= g.d + .3 && !g.used) {
          const q = s.x < 0 ? g.l : g.r; if (q.op !== '+' || q.v >= q.top) continue;
          q.bank += s.dmg; const up = Math.floor(q.bank / q.hp); if (up) { q.bank -= up * q.hp; q.v = Math.min(q.top, q.v + up); q.bump = .15; } s.dead = 1; break;
        }
        if (!s.dead && B && !B.dead && near(B, B.r, B.r)) { this.hitBoss(s.dmg); this.emit('tick', { x: s.x, d: B.d - B.r }); s.dead = 1; if (s.boom) this.emit('boom', { x: s.x, d: s.d, r: .9 }); }
        if (!s.dead) for (const f of live) if (!f.dead && near(f, f.r + .12, f.r)) {
          if (s.boom) { this.emit('boom', { x: f.x, d: f.d, r: 1 }); for (const g of live) if (g !== f && !g.dead && Math.hypot(g.x - f.x, g.d - f.d) < s.boom) this.hit(g, s.dmg * .35); }
          const had = f.hp; this.hit(f, s.dmg); s.dmg -= had; if (s.dmg <= 0) { s.dead = 1; break; }   // a strong shot carries on through
        }
        if (this.state !== 'run') return;
      }
      this.shots = this.shots.filter(s => !s.dead);

      for (const g of this.gates) {
        g.d -= go * dt; g.l.bump = Math.max(0, (g.l.bump || 0) - dt); g.r.bump = Math.max(0, (g.r.bump || 0) - dt);
        if (g.d <= 0 && !g.used) {
          g.used = this.x < 0 ? 'l' : 'r'; const q = g[g.used], had = this.n;
          if (q.op === 'x') this.gain(this.n * (q.v - 1)); else if (q.op === '/') this.n = Math.ceil(this.n / q.v); else if (q.v >= 0) this.gain(q.v); else this.n = Math.max(1, this.n + q.v);
          this.emit('gate', { by: this.n - had, x: this.x < 0 ? -2.25 : 2.25 });
        }
      }
      this.gates = this.gates.filter(g => g.d > -9);
      for (const c of this.crates) {
        c.d -= go * dt; c.hurt = Math.max(0, (c.hurt || 0) - dt);
        if (!c.dead && c.d < R * .7 && c.d > -1 && Math.abs(this.x - c.x) < 1.5 + R * .5) { c.dead = 1; this.lose(Math.max(1, this.n * .25), c.x, c.d); this.emit('crash', { x: c.x, d: c.d }); }
      }
      this.crates = this.crates.filter(c => !c.dead && c.d > -9);

      const bite = Math.max(1, this.n * .013);
      for (const f of live) {
        f.hurt = Math.max(0, (f.hurt || 0) - dt); if (f.dead) continue;
        const walk = cold ? 0 : f.kind === 'spitter' && f.d < 19 && !this.halt ? -go * .75 : f.sp; f.d -= (go + walk) * dt; if (!cold) f.ph += dt * (2 + f.sp * 2);
        if (f.d < 15 && f.d > 0 && !cold) { const to = this.x + f.off * R, m = (f.kind === 'runner' ? 4 : 2.3) * dt; f.x += clamp(to - f.x, -m, m); }
        if (f.kind === 'spitter' && !cold && f.d < 24 && f.d > 5 && (f.spit -= dt) < 0) { f.spit = 3; this.zone({ x: clamp(this.x, -3.6, 3.6), d: 0, r: 1.25, t: 1.4, hurt: .3, from: f, glob: 1 }); }
        if (Math.hypot(f.x - this.x, f.d) < R + f.r) { f.dead = true; this.emit('bite', { x: f.x, d: f.d, kind: f.kind, f }); this.lose(KINDS[f.kind].bite * bite, f.x, f.d); if (this.state !== 'run') return; }
      }
      this.foes = live.filter(f => !f.dead && f.d > -7);
      if (B && !B.dead) this.bossStep(B, dt, cold);
      for (const z of this.zones) {
        if (cold && !z.glob) continue; z.t -= dt; if (z.t > 0) continue; z.dead = 1; this.emit('land', z);
        const shown = Math.min(this.n, SHOWN); let c = 0;
        for (let k = 0; k < shown; k++) { const x = this.x + SLOTS[k][0], d = SLOTS[k][1]; if (z.w ? Math.abs(x - z.x) < z.w / 2 : Math.hypot(x - z.x, d - z.d) < z.r) c++; }
        if (c) this.lose(this.n * c / shown * z.hurt, z.x, 0); if (this.state !== 'run') return;
      }
      this.zones = this.zones.filter(z => !z.dead);
      this.drift(dt);
    }
    drift(dt) {
      for (const b of this.bombs) if ((b.t -= dt) <= 0) {
        b.dead = 1; this.emit('boom', { x: b.x, d: b.d, r: 2.8, big: 1 }); for (const f of this.foes) if (!f.dead && Math.hypot(f.x - b.x, f.d - b.d) < 3) this.hit(f, b.dmg);
        if (this.boss && Math.abs(this.boss.d - b.d) < 5) this.hitBoss(b.dmg); for (const c of this.crates) if (Math.hypot(c.x - b.x, c.d - b.d) < 3) this.crack(c, b.dmg);
      }
      this.bombs = this.bombs.filter(b => !b.dead);
      for (const g of this.goats) {
        g.d += 15 * dt; for (const f of this.foes) if (!f.dead && !g.hits.has(f.id) && Math.hypot(f.x - g.x, f.d - g.d) < f.r + .6) { g.hits.add(f.id); this.hit(f, g.dmg); }
        if (this.boss && !g.hits.has(0) && Math.abs(this.boss.x - g.x) < this.boss.r + .4 && Math.abs(this.boss.d - g.d) < 1.2) { g.hits.add(0); this.hitBoss(g.dmg); }
      }
      this.goats = this.goats.filter(g => g.d < 42);
    }
    zone(z) { this.zones.push({ all: z.t, ...z }); this.emit('warn', z); }

    arrive(d) {
      const i = this.o.endless ? Math.floor(this.seg / 10) * 5 - 1 : this.i, big = i % 5 === 4, z = Math.floor(i / 5) % 6, B = BOSSES[z];
      const hp = this.edps() * (big ? 17 : 9) * (this.hard(1) + .1);
      this.boss = { big, z, name: big ? B.n : 'Road captain', say: big ? B.d : '', acts: big ? B.a : i > 7 ? ['slam', 'call', 'charge'] : ['slam', 'call'], k: 0, wait: 2.2, hp, max: hp, x: 0, d, home: 0, r: big ? 1.7 : 1.15, pose: '', pt: 0, u: this.edps() * .16, hurt: 0, hard: Math.min(1, .35 + i * .025) };
      this.emit('boss', { big });
    }
    bossStep(b, dt, cold) {
      b.hurt = Math.max(0, b.hurt - dt); if (!this.halt) { b.d -= this.go * dt; if (b.d < 17) { this.halt = true; b.t0 = this.t; } return; }
      if (cold) return;
      const R = this.R; b.pt = Math.max(0, b.pt - dt);
      const rest = Math.max(2.5, 17 - Math.max(0, this.t - b.t0 - 12) * .4);                    // it closes in if the fight drags on
      if (b.pose !== 'charge') b.d += clamp(rest - b.d, -6 * dt, 6 * dt);
      else { b.d -= 26 * dt * (b.back ? -.7 : b.pt < .9 ? 1 : 0); if (b.d < -1) b.back = 1; if (b.back && b.d >= rest) { b.pose = ''; b.back = 0; } }
      if (b.pose !== 'charge') b.x += clamp((b.pose ? b.x : Math.sin(this.t * .7) * 1.6) - b.x, -2 * dt, 2 * dt);
      if (Math.hypot(b.x - this.x, b.d) < R + b.r && b.pose !== 'charge') this.lose(this.n * .5 * dt + dt, b.x, b.d);
      if (!b.pt && b.pose !== 'charge') b.pose = '';
      if ((b.wait -= dt) > 0) return;
      const a = b.acts[b.k++ % b.acts.length], t = 1.7 - b.hard * .5, hurt = .25 + b.hard * .25, X = clamp(this.x, -3.2, 3.2); b.wait = 3.5 - b.hard * .7; b.pose = a; b.pt = t;
      if (a === 'slam') { this.zone({ x: X, d: 0, r: 1.9, t, hurt }); if (b.hard > .6) this.zone({ x: X > 0 ? X - 4 : X + 4, d: 0, r: 1.5, t: t + .5, hurt }); }
      if (a === 'half') this.zone({ x: X < 0 ? -2.25 : 2.25, d: 0, w: 4.5, t: t + .15, hurt });
      if (a === 'charge') { b.x = clamp(X, -2.9, 2.9); b.pt = t + .4; b.back = 0; this.zone({ x: b.x, d: 0, w: 3, t: t + .15, hurt: hurt + .1 }); }
      if (a === 'spit') for (let k = 0; k < 3; k++) this.zone({ x: clamp(X + [0, -2.6, 2.6][k], -4, 4), d: 0, r: 1.2, t: t + k * .45, hurt, from: b, glob: 1 });
      if (a === 'call') { const c = 6 + Math.round(b.hard * 8); for (let k = 0; k < c; k++) this.foe(k % 3 ? 'walker' : 'runner', (this.rnd() * 2 - 1) * 4, b.d + 3 + this.rnd() * 6, b.u); this.emit('call'); }
    }
  }
  Run.id = 1;
  Object.assign(HH, { A: 1.25, B: .75, Run, GUNS, KINDS, ZONES, BOSSES, HEROES, BUILDINGS, MAXLV, STAGES, SLOTS, SHOWN, ROAD, price, heroPrice, reward, yardRate });
}
if (typeof module !== 'undefined') module.exports = HH;
