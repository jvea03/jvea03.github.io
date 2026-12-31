// The fight itself. No drawing and no browser code, so tools/simtest.js can run it in Node.
// Call match.step([input, input]) 60 times a second. Read match.events for sounds and effects.
(function (root) {
  const B = root.FTB = root.FTB || {};
  const GRAV = 1.05, LEFT = 150, RIGHT = 1450, BUFFER = 9, ROUND = 60 * 60;
  const BUTTONS = ['light', 'heavy', 'special', 'grab', 'block', 'ult'];
  const SCALE = [1, .86, .74, .64, .55, .47, .4, .34];     // each extra hit in a combo hurts less
  const STALE = .72;                                       // and so does repeating a move inside one combo
  const MAX_COMBO = 8;                                     // then the target is knocked down and can't be hit until up
  const WALL = { half: 50 * .87, tall: 252 * .87 };         // a built wall: half its width, and its height
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  B.blank = () => ({ l: 0, r: 0, u: 0, d: 0, light: 0, heavy: 0, special: 0, grab: 0, block: 0, ult: 0 });

  const PLAIN = { walk: 1, take: 1, quick: 0 };
  class Fighter {
    constructor(def, side) { this.def = def; this.side = side; this.wins = 0; this.meter = 0; this.reset(); }
    reset() {
      Object.assign(this, { x: this.side ? 1050 : 550, y: 0, vx: 0, vy: 0, face: this.side ? -1 : 1, hp: this.def.hp, ghost: this.def.hp, guard: 100,
        state: 'idle', t: 0, move: '', mv: null, hitAt: 0, contact: '', stun: 0, combo: 0, seen: {}, react: '', fall: 'back', inv: 0, stepCd: 0, dir: 0, tapDir: 0, tapAge: 99, spin: 0, spinV: 0, victim: null, toss: null, hard: 0, flash: 0, airUsed: 0, ghostWait: 0, uid: 0, tier: 0, soaked: 0, pinned: false, perch: null, climbed: 0, flat: 0, dash: 0, vault: 0, poison: 0, odd: 0, chant: 0, heat: 0, cling: 0, form: 0, stone: 0, verse: 0, beat: 0, tapped: 0, trick: {} });
      this.buf = {}; this.prev = B.blank();
    }
    get stage() { return this.def.stages ? this.def.stages[this.tier] : this.def.forms ? this.def.forms[this.form] : PLAIN; }      // some fighters change as they get hurt
    get dims() { return this.stage.dims || this.def; }                                // and some of those are a different size
    get grounded() { return this.y >= 0; }
    get free() { return this.state === 'idle' || this.state === 'walk' || this.state === 'crouch' || this.state === 'block'; }
    get helpless() { return this.state === 'hurt' || this.state === 'fly' || this.state === 'dizzy' || this.state === 'held' || this.state === 'thrown'; }
    set(state, t) { this.state = state; this.t = t || 0; if (state !== 'attack') { this.mv = null; this.move = ''; } }
    get isLow() { return this.state === 'crouch' || this.state === 'down' || this.state === 'getup' || !!(this.mv && this.mv.low); }
    // startup, active or recovery: what an attack is doing right now
    get phase() { const m = this.mv; return !m ? '' : this.t < m.s ? 'startup' : this.t < m.s + m.a ? 'active' : 'recovery'; }
    place(b) { const a = this.x + b[0] * this.face, c = this.x + b[1] * this.face; return [Math.min(a, c), Math.max(a, c), this.y + b[2], this.y + b[3]]; }
    get tall() { return this.odd ? B.ODD.tall : this.isLow ? this.dims.low : this.dims.tall; }
    get push() { if (this.odd) return B.ODD.push; const m = this.mv, p = this.dims.push; return m && m.slim || (this.y < 0 && this.state !== 'fly' ? p.air || (p.air = [p[0], p[1] * .82]) : this.state === 'crouch' || m && m.low ? p.low || (p.low = [p[0], p[2] || p[1]]) : p); }      // feet tucked up in the air, wide when crouching
    pushBox() { const p = this.push; return this.place([-p[0], p[1], -this.tall * .75, 0]); }
    hurtBoxes() { const w = this.mv && this.mv.sprawl; if (w && this.t >= w[0] && this.t < w[1]) return w[2].map(b => this.place(b)); return this.odd ? B.ODD.hurt.map(b => this.place(b)) : this.dims.hurt[this.isLow ? 'low' : 'stand'].map(b => this.place(b)); }
    get blow() { const m = this.mv, r = m && m.rapid; return r && this.beat && r.then && r.then[this.beat - 1] || m; }      // which hit of a rapid move this is
    hitBox() { return this.phase === 'active' && this.mv.box ? this.place(this.blow.box || this.mv.box) : null; }
    grabBox() { return this.phase === 'active' && this.mv.grab ? this.place(this.mv.grab) : null; }
  }
  const touch = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const shotBox = s => [s.x - s.r, s.x + s.r, s.y - s.ry, s.y + s.ry];

  class Match {
    // opts: { rounds: wins needed, training: true, skipIntro: true }
    constructor(a, b, opts) {
      this.o = Object.assign({ rounds: 2 }, opts); this.seed = this.o.seed || 7;
      this.f = [new Fighter(B.FIGHTERS[a], 0), new Fighter(B.FIGHTERS[b], 1)];
      this.events = []; this.round = 0; this.winner = -1; this.uid = 1; this.newRound();
    }
    // Dice for the fighters who can't make up their minds. Never the same thing twice running.
    luck(f, list) { this.seed = (this.seed * 1103515245 + 12345 + this.clock) % 2147483648; const id = list[0], l = list.filter(k => k !== f.trick[id]); return f.trick[id] = l[(this.seed >> 8) % l.length]; }
    emit(type, data) { this.events.push(Object.assign({ type }, data)); }
    newRound() {
      this.round++; this.f.forEach(f => f.reset()); this.shots = []; this.walls = []; this.slicks = []; this.traps = []; this.beans = []; this.freeze = 0; this.time = ROUND; this.clock = 0; this.roundWinner = -2; this.firstHit = false; this.book = { t: 0, n: 0, now: null }; this.light = 0;
      this.phase = this.o.training || this.o.skipIntro ? 'fight' : 'intro';
      this.emit('round', { n: this.round });
    }
    step(inputs) {
      const [p, q] = this.f; this.clock++;
      if (this.freeze > 0) { this.freeze--; this.f.forEach((f, i) => { if (f.flash) f.flash--; this.buffer(f, this.phase === 'fight' ? inputs[i] : B.blank()); }); return; }
      if (this.phase === 'intro') { if (this.clock === 78) this.emit('fight'); if (this.clock >= 105) { this.phase = 'fight'; this.clock = 0; } }
      const live = this.phase === 'fight'; if (live && this.o.book) this.turnPage(this.o.book);
      this.f.forEach((f, i) => { this.buffer(f, live ? inputs[i] : B.blank()); });
      this.think(p, q, live); this.think(q, p, live);
      this.move(p, q); this.move(q, p); this.separate(p, q); this.masonry();
      this.flyShots(); this.hits(p, q);
      this.f.forEach(f => {
        if (f.flash) f.flash--; this.curses(f, live); this.shake(f);
        if (f.stone > 0 && f.state !== 'dizzy') f.stone = 0; else if (f.stone > 0) { f.stone--; if (BUTTONS.some(k => f.buf[k] === BUFFER)) f.stun -= 5; }      // stone cracks faster if you struggle
        if (f.def.stages) { const st = f.def.stages; let n = 0; while (n < st.length - 1 && f.hp / f.def.hp <= st[n + 1].at) n++; if (n > f.tier && f.hp > 0) this.emit('stage', { side: f.side, n, name: st[n].name, x: f.x, y: f.y - f.def.tall * .7 }); if (n > f.tier && st[n].bloom && f.hp > 0) this.bloom(f); f.tier = n; }
        if (!f.helpless && f.state !== 'down' && f.guard < 100 && f.state !== 'guard' && f.state !== 'block') f.guard = Math.min(100, f.guard + .35);
        if (f.ghostWait > 0) f.ghostWait--; else if (f.ghost > f.hp) f.ghost = Math.max(f.hp, f.ghost - f.def.hp * .012);
      });
      // A combo only lasts while they can't act. The moment they can move, block or lie safe on the floor, it is over.
      for (const f of this.f) if (f.combo && !f.helpless) { this.emit('comboEnd', { side: f.side, n: f.combo }); f.combo = 0; f.seen = {}; }
      if (live && !this.o.training) {
        this.time--;
        if (this.time === 600) this.emit('hurry');
        const dead = this.f.map(f => f.hp <= 0);
        if (dead[0] || dead[1]) this.finish(dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0, 'ko');
        else if (this.time <= 0) { const h = this.f.map(f => f.hp / f.def.hp); this.finish(Math.abs(h[0] - h[1]) < .001 ? -1 : h[0] > h[1] ? 0 : 1, 'time'); }
      }
      if (this.phase === 'ko') {
        // The winner poses once both have settled, then the next page turns.
        if (this.clock > 50 && this.roundWinner >= 0) { const w = this.f[this.roundWinner]; if (w.free && w.state !== 'win') w.set('win'); }
        if (this.clock > 50 && this.how === 'time') this.f.forEach((f, i) => { if (f.free && i !== this.roundWinner) f.set('lose'); });
        if (this.clock >= 190) {
          if (this.winner >= 0) { this.phase = 'over'; this.emit('over', { winner: this.winner }); } else { this.phase = 'next'; this.emit('next'); this.newRound(); }
        }
      }
    }
    finish(w, how) {
      if (w < 0 && this.round >= 5) w = this.f[0].hp >= this.f[1].hp ? 0 : 1;   // two draws in a row is plenty
      this.phase = 'ko'; this.how = how; this.clock = 0; this.roundWinner = w; this.shots = []; this.f.forEach(f => { f.poison = f.odd = f.cling = 0; }); this.traps = this.traps.filter(q => !q.hit);
      if (w >= 0 && ++this.f[w].wins >= this.o.rounds) this.winner = w;
      this.emit('ko', { winner: w, how, perfect: w >= 0 && this.f[w].hp === this.f[w].def.hp });
      if (how === 'ko') this.freeze = 5;
    }
    buffer(f, inp) {
      for (const k of BUTTONS) { if (inp[k] && !f.prev[k]) f.buf[k] = BUFFER; else if (f.buf[k]) f.buf[k]--; }
      if (inp.u && !f.prev.u) f.buf.u = 6; else if (f.buf.u) f.buf.u--;
      // Tapping the same way twice is a quick step.
      f.tapAge++; for (const [k, dir] of [['l', -1], ['r', 1]]) if (inp[k] && !f.prev[k]) { if (f.tapDir === dir && f.tapAge < 15) { f.buf.step = 7; f.stepDir = dir; f.tapDir = 0; } else { f.tapDir = dir; f.tapAge = 0; } }
      if (f.buf.step) f.buf.step--;
      f.prev = Object.assign({}, inp); f.inp = f.prev;
    }
    start(f, name) {
      const mv = name === 'bump' ? B.ODD.bump : f.def.moves[name]; f.set('attack'); f.move = name; f.mv = mv; f.contact = ''; f.hitAt = -99; f.fromX = f.x; if (mv.charge) f.heat = 0; f.uid = this.uid++; f.beat = f.tapped = 0; f.soaked = 0; f.climbed = 0;
      this.emit('move', { side: f.side, move: name, snd: mv.snd });
      if (mv.ult) { f.meter = 0; f.inv = Math.max(f.inv, 14); this.freeze = 46; this.emit('ult', { side: f.side, name: mv.name }); }
    }
    // Picks a button from the buffer. `allow` limits it to moves that can follow the current one.
    // `o` is the rival being comboed: a move that already landed in this combo can't be chained into again, so no loops.
    pick(f, allow, o) {
      if (f.odd) { const b = f.buf, go = !allow && (b.light || b.heavy); if (go) b.light = b.heavy = 0; return go ? 'bump' : ''; }
      const used = k => !!(o && o.combo && o.seen[k]), fwd = f.face > 0 ? f.inp.r : f.inp.l, can = k => !allow || allow.includes(k), as = k => f.stage.use && f.stage.use[k] || k, use = k => { f.buf[k] = 0; };
      if (f.buf.ult && f.meter >= 100 && can('ult')) { use('ult'); return 'ult'; }
      let sp = as(fwd ? 'spF' : 'spN'); if (f.def.moves[sp].again && this.wallOf(f)) sp = f.def.moves[sp].again;
      if (f.buf.special && can('sp') && !used(sp) && !(f.def.moves[sp].solo && (this.shots.some(s => s.side === f.side) || this.f[1 - f.side].cling > 0 && f.def.moves[sp].shots?.[0].hit.cling))) { use('special'); return sp; }
      if (f.buf.grab && !allow) { use('grab'); return 'grab'; }
      if (f.buf.heavy) { const k = f.inp.d ? 'cH' : 'H', z = k === 'H' && f.stage.H || as(k); if (can(k) && !used(z)) { use('heavy'); return z; } }
      if (f.buf.light) { const k = allow ? (can('L2') && !used(as('L2')) ? 'L2' : '') : f.inp.d ? 'cL' : 'L1'; if (k) { use('light'); return as(k); } }
      return '';
    }
    think(f, o, live) {
      const d = f.def, i = f.inp, ahead = o.x === f.x ? f.face : Math.sign(o.x - f.x);
      f.t++; if (f.inv > 0) f.inv--; if (f.stepCd > 0) f.stepCd--;
      if (f.free) {
        f.face = ahead; f.vx = 0;
        const k = this.pick(f); if (k) { this.start(f, k); return; }
        if (f.cling) f.buf.step = f.buf.u = 0;                   // hard to hop with a bear on your leg
        if (f.buf.step && !f.stepCd) { f.buf.step = 0; f.dir = f.stepDir; f.set('step'); f.stepCd = 22; this.emit('step', { side: f.side }); return; }
        if (i.block && !f.odd) { if (f.state !== 'block') f.set('block'); return; }
        if (f.buf.u) { f.buf.u = 0; f.dir = (i.r ? 1 : 0) - (i.l ? 1 : 0); f.set('squat'); return; }
        if (i.d) { if (f.state !== 'crouch') f.set('crouch'); return; }
        const w = (i.r ? 1 : 0) - (i.l ? 1 : 0);
        if (w) { if (f.state !== 'walk') f.set('walk'); f.vx = (w === f.face ? w * d.walk : w * d.back) * f.stage.walk * this.tread(f) * (f.odd ? B.ODD.walk : 1); f.dir = w; } else if (f.state !== 'idle') f.set('idle');
        return;
      }
      switch (f.state) {
        case 'squat': if (f.t >= 4) { f.vy = -d.jump; f.vx = f.dir * d.air; f.y = -.01; f.airUsed = 0; f.set('jump'); this.emit('jump', { side: f.side }); } break;
        case 'jump':
          if (!f.airUsed && !f.odd && (f.buf.light || f.buf.heavy)) { const k = f.buf.heavy ? 'aH' : 'aL'; f.buf.light = f.buf.heavy = 0; f.airUsed = 1; f.face = ahead; this.start(f, k); }
          break;
        case 'land': if (f.t >= 4) f.set('idle'); break;
        case 'step': {                                       // short hop along the floor; stepping back is briefly safe
          const away = f.dir !== f.face; if (away && f.t === 1) f.inv = Math.max(f.inv, 8);
          const goo = f.t === 3 && this.puddle(f); if (goo && goo.side !== f.side) { this.slip(f, goo); break; }
          f.vx = f.dir * d.step * f.stage.walk * this.tread(f) * (f.t < 9 ? 1 : .35); const k = f.t > 6 && this.pick(f); if (k) { f.face = ahead; this.start(f, k); } else if (f.t >= 14) f.set('idle'); break;
        }
        case 'held':
          f.vx = 0; if (o.victim !== f || !o.mv || !o.mv.hold) { f.set('fly'); f.vy = -6; f.y = Math.min(f.y, -.01); break; }   // never left hanging
          if (f.buf.grab && f.t <= (o.mv.tech || 0)) { f.buf.grab = 0; this.breakFree(f, o); } break;
        case 'attack': {
          const m = f.mv;
          if (m.go && f.t >= m.go[0] && f.t < m.go[1] && !f.contact) f.vx = f.face * m.go[2] * Math.min(1, this.tread(f)); else if (!m.air) f.vx *= .8;
          if (m.charge && f.t >= m.charge.from) { this.stir(f, o, m.charge); if (f.mv !== m) break; }
          if (m.swap && f.t === m.swap) { f.form = (f.form + 1) % d.forms.length; this.emit('swap', { side: f.side, n: f.form, name: f.stage.name, x: f.x }); }
          if (m.past) this.runPast(f, o, m.past);
          if (m.vanish) this.vanish(f, o, m.vanish);
          if (m.lucky && f.t === m.lucky.t) { const k = this.luck(f, m.lucky.to); this.start(f, k); this.emit('lucky', { side: f.side, move: k, x: f.x }); break; }
          if (m.verse && f.t === m.verse.t) { const v = m.verse.sets[f.verse]; this.emit('verse', { side: f.side, n: f.verse, text: v.text, x: f.x }); for (const s of v.shots) this.launch(f, o, s); f.verse = (f.verse + 1) % m.verse.sets.length; }
          if (m.rapid) this.flurry(f, m, m.rapid);
          if (m.gift && f.t === m.s) { f.meter = Math.min(100, f.meter + m.gift); this.emit('gift', { side: f.side, x: f.x }); }
          if (m.slick && f.t === m.slick.t) this.spill(f, m.slick);
          if (m.trap && f.t === m.trap.t) this.plant(f, m.trap);
          if (m.bean && f.t === m.bean.t) this.sow(f, m.bean);
          if (m.chant && f.t === m.chant.t) this.stomp(f, m.chant);
          if (m.leap && f.t === m.leap[0]) { f.vy = -m.leap[1]; f.y = -.01; f.vx = f.face * clamp((o.x - f.x) * f.face, 60, m.leap[2]) / (m.leap[1] * 2 / GRAV); this.emit('jump', { side: f.side }); }
          if (m.hold) { this.carry(f, m); if (f.mv !== m) break; }
          if (m.dive && f.t === m.s && !f.grounded) { f.vy = Math.max(f.vy, m.dive); f.vx *= .5; }
          if (m.wall && f.t === m.wall.t) this.build(f, m.wall);
          if (m.topple && f.t === m.s) this.topple(f, m.topple);
          if (m.shots) for (const s of m.shots) if (s.t === f.t) this.launch(f, o, s);
          if (f.contact && m.next && f.t >= Math.min(m.s + 2, f.hitAt + 2)) { const k = this.pick(f, m.next, o); if (k) { f.face = ahead; this.start(f, k); break; } }
          // Missing costs extra: big swings most of all.
          const late = f.contact || m.hold || m.shots || m.air ? 0 : m.whiff || (m.big || m.grab ? 7 : 3);
          if (f.t >= m.s + m.a + m.r + late - f.stage.quick) { if (m.air && !f.grounded) f.set('jump'); else { if (m.leap) f.face = ahead; f.set('idle'); } }
          break;
        }
        case 'thrown': f.inv = 2; f.spin += f.spinV; break;
        case 'guard': f.vx *= .84; if (f.t >= f.stun) f.set(i.block ? 'block' : 'idle'); break;
        case 'hurt': f.vx *= .86; if (f.t >= f.stun) f.set('idle'); break;
        case 'dizzy': f.vx *= .8; if (f.t >= f.stun) { f.set('idle'); f.guard = 100; } break;
        case 'down': f.vx *= .8; f.inv = 2; if (f.t >= 26 && f.hp > 0) f.set('getup'); break;
        case 'getup': f.inv = 2; f.vx = 0; if (f.t >= 8) f.flat = 0; if (f.t >= 24) { f.set('idle'); f.inv = 20; } break;
        case 'win': case 'lose': f.vx = 0; break;
      }
    }
    // ----- the book joins in: arena hazards (they don't care who they hit) and the narrator's page tricks (she does). Always announced first.
    // book: { every, first, list: [trick, ...], boss: side }.   trick: { id, text, warn, len, drop: {k, n, gap, r, hit}, roll: {k, n, gap, vx, r, hit}, light: frames }
    turnPage(b) {
      const q = this.book, dice = n => { this.seed = (this.seed * 1103515245 + 12345 + this.clock) % 2147483648; return (this.seed >> 8) % n; }; if (this.light > 0) this.light--; q.t++;
      if (!q.now) { if (q.t < (q.n ? b.every : b.first || b.every)) return; const list = b.list.filter(k => !(k.from > this.round)); q.now = list[q.n++ % list.length]; q.t = 0; q.dir = dice(2) ? 1 : -1; this.emit('book', { id: q.now.id, text: q.now.text, dir: q.dir }); return; }
      const k = q.now, t = q.t - k.warn, d = k.drop || k.roll; if (t < 0) return; if (k.light && !t) { this.light = k.light; this.emit('light', {}); }
      if (d && t % d.gap === 0 && t / d.gap < d.n) {
        const i = t / d.gap, boss = b.boss >= 0, aim = this.f[boss ? 1 - b.boss : dice(2)], x = k.drop ? clamp(i % 3 === 0 ? aim.x + (boss ? aim.vx * 10 : 0) : LEFT + dice(RIGHT - LEFT), LEFT, RIGHT) : q.dir > 0 ? -110 : 1710;
        for (const side of boss ? [b.boss] : [0, 1]) this.shots.push({ k: d.k, x, y: k.drop ? -960 : -d.r, vx: k.roll ? d.vx * q.dir : 0, vy: k.drop ? 4 : 0, g: k.drop ? .2 : 0, r: d.r, ry: d.r, full: [d.r, d.r], to: 0, pw: 2, life: 260, side, hit: d.hit, over: k.drop ? 1 : 0, root: 1, bounce: 0, t: 0, wait: 0, back: 0, blot: d.blot || 0, book: boss ? 2 : 1, ghost: !boss && side ? 1 : 0, uid: this.uid++ });
        this.emit('shot', { side: boss ? b.boss : 0, kind: d.k, x, book: 1 });
      }
      if (t >= k.len) { q.now = null; q.t = 0; }
    }
    // wait: hangs in the air (or lurks) that long first, as a warning.   back: turns round after that many frames.   hunt: every bounce aims at the rival.
    launch(f, o, s) {
      this.shots.push({ k: s.k, x: s.over || s.at || s.seek && o.helpless ? o.x + (s.at && s.x || 0) * f.face : s.edge ? f.face > 0 ? -120 : 1720 : f.x + s.x * f.face, y: s.over ? s.y - Math.max(0, o.def.tall - 320) : s.y, vx: s.vx * f.face, vy: s.vy || 0, g: s.g || 0, r: s.r, ry: s.ry || s.r, full: [s.r, s.ry || s.r], from: s.from, to: s.y, pw: s.pw || 1, life: s.life, side: f.side, hit: s.hit, over: s.over, root: s.root, bounce: s.bounce || 0, t: 0, wait: s.wait || 0, back: s.back || 0, hunt: s.hunt || 0, hop: s.vy || 0, uid: this.uid++ });
      this.emit('shot', { side: f.side, kind: s.k, x: this.shots[this.shots.length - 1].x, r: s.r, ry: s.ry });
    }
    // Gone in a puff of straw, back again behind the rival. Holding away from them: back again in the same place.
    vanish(f, o, v) {
      if (f.t === v.from) this.emit('vanish', { side: f.side, x: f.x }); if (f.t >= v.from && f.t < v.to) { f.vx = 0; f.inv = 2; }
      if (f.t !== v.to) return; if (!(f.face > 0 ? f.inp.l : f.inp.r)) { const dir = Math.sign(o.x - f.x) || f.face, back = o.x + dir * v.land; f.x = clamp(back > LEFT && back < RIGHT ? back : o.x - dir * v.land, LEFT, RIGHT); } if (o.x !== f.x) f.face = Math.sign(o.x - f.x); this.emit('appear', { side: f.side, x: f.x });
    }
    // Several hits in one move. base of them always come out; pressing special again and again adds more, up to max.
    flurry(f, m, r) {
      if (f.buf.special === BUFFER && f.t > 1) f.tapped = 1; const n = (f.t - m.s) / r.every; if (n < 1 || n % 1 || f.phase !== 'active') return;
      if (n < r.base || n < r.max && f.tapped) { f.tapped = 0; f.beat = n; f.contact = ''; f.uid = this.uid++; f.buf.special = 0; this.emit('again', { side: f.side, n }); } else f.t = m.s + m.a;
    }
    // Something beautiful happens, and it shoves everybody back.
    bloom(f) { const o = this.f[1 - f.side]; f.inv = Math.max(f.inv, 44); if (f.grounded && f.state !== 'held' && f.state !== 'attack') f.set('idle'); if (o.victim !== f && f.victim !== o && !o.helpless && Math.abs(o.x - f.x) < 330) { const dir = Math.sign(o.x - f.x) || -f.face; if (o.grounded) { o.set('guard'); o.stun = 22; } o.vx = dir * 17; } this.freeze = Math.max(this.freeze, 12); }
    move(f, o) {
      f.x += f.vx;
      if (f.state !== 'held' && (f.y < 0 || f.vy < 0)) {
        f.vy += this.light && (f.state === 'jump' || f.mv && f.mv.air) ? GRAV * .55 : GRAV; f.y += f.vy;
        if (f.y >= 0) {
          f.y = 0; f.vy = 0;
          if (f.state === 'thrown') this.crash(f, o);
          else if (f.state === 'fly') { f.set('down'); f.vx *= .5; this.emit('thud', { side: f.side, x: f.x }); }
          else if (f.mv && f.mv.leap) { f.vx = 0; f.t = f.mv.s + f.mv.a - 2; this.emit('thud', { side: f.side, x: f.x }); }      // sits down hard, and has to get up again
          else if (f.state === 'jump' || (f.mv && f.mv.air)) { f.set('land'); f.vx = 0; if (o.x !== f.x) f.face = Math.sign(o.x - f.x); this.emit('land', { side: f.side }); }
        }
      }
      f.x = clamp(f.x, LEFT, RIGHT);
    }
    // Keeps the two bodies apart. Small overlaps are fixed at once, so nobody can walk or dash through anybody;
    // big ones (landing on someone's head) slide apart over a few frames instead of teleporting.
    separate(a, b) {
      // Jumps pass overhead. Someone knocked into the air stays solid, so a lunge can't slip underneath and swap sides.
      const loose = f => f.state === 'held' || f.state === 'thrown' || f.mv && f.mv.past && f.t >= f.mv.past.from && f.t <= f.mv.past.to || f.mv && f.mv.vanish && f.t >= f.mv.vanish.from && f.t < f.mv.vanish.to || f.state !== 'fly' && f.y < (f.vy < 0 ? -30 : -70);
      if (loose(a) || loose(b)) return;
      let l = a, r = b; if (a.x > b.x) { l = b; r = a; } else if (a.x === b.x) { const top = b.y < 0 || b.state === 'land' ? b : a; l = a.x > 800 ? top : top === a ? b : a; r = l === a ? b : a; }
      const side = (f, dir) => f.push[f.face === dir ? 1 : 0], over = side(l, 1) + side(r, -1) - (r.x - l.x); if (over <= 0) return;
      const up = l.y < 0 !== r.y < 0, fix = up ? Math.min(over, 18) : over < 46 ? over : 20, k = up ? (l.y < 0 ? 1 : 0) : .5;      // someone landing slides off; the one standing stays put
      l.x -= fix * k; r.x += fix * (1 - k);
      if (l.x < LEFT) { r.x += LEFT - l.x; l.x = LEFT; } if (r.x > RIGHT) { l.x = Math.max(LEFT, l.x - (r.x - RIGHT)); r.x = RIGHT; }
    }
    // ----- walls: solid to the rival, open to whoever built them. Shots and blows wear them down; bodies thrown into them smash them.
    wallOf(f) { return this.walls.find(w => w.side === f.side); }
    wallBox(w) { return [w.x - WALL.half, w.x + WALL.half, -WALL.tall, 0]; }
    build(f, d) { const old = this.wallOf(f); if (old) this.smash(old); this.walls.push({ side: f.side, x: clamp(f.x + d.x * f.face, LEFT - 60, RIGHT + 60), hp: d.hp, t: 0, life: d.life, uid: this.uid++, struck: {} }); this.emit('build', { side: f.side, x: f.x + d.x * f.face }); }
    smash(w) { if (w.gone) return; w.gone = 1; this.walls = this.walls.filter(q => q !== w); this.emit('smash', { side: w.side, x: w.x }); }
    wear(w, n, x, y) { w.hp -= n; w.shake = 8; if (w.hp <= 0) this.smash(w); else this.emit('chipwall', { side: w.side, x, y }); }
    topple(f, d) { const w = this.wallOf(f); if (!w) return; const o = this.f[1 - f.side], dir = Math.sign(o.x - w.x) || f.face; this.smash(w); this.shots.push({ k: d.k, x: w.x, y: d.y, vx: d.vx * dir, vy: 0, g: 0, r: d.r, ry: d.ry, full: [d.r, d.ry], to: d.y, pw: d.pw, life: d.life, side: f.side, hit: d.hit, t: 0, uid: this.uid++ }); this.emit('shot', { side: f.side, kind: d.k }); }
    // The rival's wall, if it stands between these two (so grabs and blows can't reach through).
    shield(f, o) { const w = this.wallOf(o); return w && f.y > -WALL.tall * .6 && (w.x - f.x) * (o.x - w.x) > 0 ? w : null; }
    // ----- icing: slows the rival down, speeds up whoever squirted it. A quick step onto it is a slip.
    puddle(f) { return f.grounded && this.slicks.find(s => s.side !== f.side && Math.abs(f.x - s.x) < s.half) || this.slicks.find(s => f.grounded && Math.abs(f.x - s.x) < s.half); }
    tread(f) { const s = this.slicks.length && this.puddle(f); return (!s ? 1 : s.side === f.side ? 1.2 : .5) * (f.cling ? .5 : 1); }
    spill(f, d) { this.slicks = this.slicks.filter(s => s.side !== f.side); const x = clamp(f.x + d.x * f.face, LEFT, RIGHT); this.slicks.push({ side: f.side, x, half: d.half, life: d.life, t: 0, uid: this.uid++ }); this.emit('spill', { side: f.side, x }); }
    slip(f, s) { this.slicks = this.slicks.filter(q => q !== s); const dir = f.dir; f.set('fly'); f.react = 'trip'; f.fall = 'front'; f.hard = 0; f.vx = dir * 7; f.vy = -9; f.y = -.01; f.face = dir; f.inv = 90; this.emit('slip', { side: f.side, x: f.x }); }      // only pride is hurt
    // ----- poison apples: they wait on the floor for the rival. A low kick squashes one safely; touching it stings for a while.
    // n/gap: several in a row.   hit: what happens instead of poison.   wind/bites: it rears up first (that is the warning), and can strike more than once.
    plant(f, d) { this.traps = this.traps.filter(q => q.side !== f.side); for (let i = 0; i < (d.n || 1); i++) { const x = clamp(f.x + (d.x + i * (d.gap || 0)) * f.face, LEFT, RIGHT); this.traps.push({ side: f.side, k: d.k || 'apple', x, face: f.face, from: f.x, r: d.r, life: d.life, poison: d.poison, hit: d.hit, wind: d.wind, bites: d.bites || 1, up: 0, t: 0, uid: this.uid++ }); this.emit('plant', { side: f.side, x, k: d.k }); } }
    orchard() {
      for (const q of this.traps) {
        q.t++; const o = this.f[1 - q.side], hb = o.hitBox(); if (q.t < 16 || q.gone) continue;
        if (hb && !o.contact && touch(hb, [q.x - 24, q.x + 24, -40, 0])) { q.gone = 1; this.emit('squish', { side: q.side, x: q.x, k: q.k }); }
        else if (q.wind) this.lurk(q, o);
        else if (o.grounded && !o.inv && !['down', 'getup', 'held', 'thrown'].includes(o.state) && Math.abs(o.x - q.x) < q.r) { q.gone = 1; if (!q.hit) { o.poison = q.poison; this.emit('poisoned', { side: o.side, x: q.x }); continue; } for (const p of this.traps) if (p.side === q.side) p.gone = 1; this.emit('sprung', { side: o.side, x: q.x, k: q.k }); this.apply(this.f[q.side], o, q.hit, q.x, -90, Math.sign(o.x - q.x) || -o.face, 1); }
      }
      this.traps = this.traps.filter(q => !q.gone && q.t < q.life);
    }
    lurk(q, o) {
      const near = o.y > -70 && Math.abs(o.x - q.x) < q.r && !['held', 'thrown', 'down', 'getup'].includes(o.state); if (q.up < 0) { q.up++; return; } if (!q.up) { if (near) { q.up = 1; q.face = Math.sign(o.x - q.x) || 1; this.emit('rear', { side: q.side, x: q.x }); } return; }
      if (++q.up < q.wind) return; q.up = -46; this.emit('strike', { side: q.side, x: q.x }); if (!--q.bites) q.gone = 1; if (!o.inv && o.y > -120 && Math.abs(o.x - q.x) < q.r * 1.12 && (o.x - q.x) * q.face > -40) this.apply(this.f[q.side], o, q.hit, o.x - q.face * 30, -110, q.face, 1);
    }
    // ----- magic beans: a moment after one is planted, a beanstalk shoots up. Rivals go flying; Jack rides it. A low kick digs it up first.
    sow(f, d) { this.beans = this.beans.filter(q => q.side !== f.side); const x = clamp(f.x + d.x * f.face, LEFT, RIGHT); this.beans.push({ side: f.side, x, from: f.x, r: d.r, fuse: d.fuse, hit: d.hit, t: 0, uid: this.uid++ }); this.emit('sow', { side: f.side, x }); }
    garden() {
      for (const q of this.beans) {
        q.t++; const f = this.f[q.side], o = this.f[1 - q.side], hb = o.hitBox();
        if (hb && q.t > 14 && !o.contact && touch(hb, [q.x - 24, q.x + 24, -40, 0])) { q.gone = 1; this.emit('dug', { side: q.side, x: q.x }); continue; }
        if (q.t < q.fuse) continue; q.gone = 1; const h = 160 * B.SIZE; this.shots.push({ k: 'stalk', root: 1, x: q.x, y: -h, vx: 0, vy: 0, g: 0, r: q.r, ry: h, full: [q.r, h], to: -h, pw: 2, life: 8, side: q.side, hit: q.hit, bounce: 0, t: 0, uid: this.uid++ }); this.emit('shot', { side: q.side, kind: 'stalk', x: q.x, r: q.r, ry: h });
        if (f.grounded && f.free && !f.odd && Math.abs(f.x - q.x) < q.r * 1.3) { f.vy = -29; f.y = -.01; f.vx = ((f.inp.r ? 1 : 0) - (f.inp.l ? 1 : 0)) * f.def.air; f.airUsed = 0; f.set('jump'); this.emit('ride', { side: f.side, x: q.x }); }
      }
      this.beans = this.beans.filter(q => !q.gone);
    }
    // ----- Fee, Fi, Fo, Fum: every stomp runs further along the floor than the last. Jump it.
    stomp(f, d) { const n = f.chant, w = d.waves[n], last = n === d.waves.length - 1; f.chant = last ? 0 : n + 1; this.shots.push({ k: 'quake', x: f.x + 70 * f.face, y: -w.ry, vx: 17 * f.face, vy: 0, g: 0, r: w.r, ry: w.ry, full: [w.r, w.ry], to: -w.ry, pw: last ? 3 : 1, life: w.life, side: f.side, hit: w.hit, bounce: 0, t: 0, uid: this.uid++ }); this.emit('stomp', { side: f.side, n, word: w.word, x: f.x + 60 * f.face }); }
    // ----- porridge: warms up for as long as the button is held. Let go too soon or too late and it comes out wrong.
    stir(f, o, c) {
      if (f.inp.special && f.heat < c.max) { f.heat++; f.t = c.from; if (o.x !== f.x) f.face = Math.sign(o.x - f.x); f.vx = ((f.inp.r ? 1 : 0) - (f.inp.l ? 1 : 0)) * f.def.walk * c.walk * this.tread(f); if (c.at.includes(f.heat)) this.emit('heat', { side: f.side, n: c.at.indexOf(f.heat) }); return; }
      const n = f.heat < c.at[0] ? 0 : f.heat < c.at[1] ? 1 : 2; this.start(f, c.to[n]); this.emit('serve', { side: f.side, n, x: f.x });
    }
    // ----- Baby Bear on your leg: every fresh button press loosens him, and so does being knocked flying.
    shake(f) {
      if (!f.cling) return; const press = BUTTONS.some(k => f.buf[k] === BUFFER); f.cling = Math.max(0, f.cling - 1 - (press ? 13 : 0));
      if (['fly', 'thrown', 'held', 'down'].includes(f.state)) f.cling = 0; if (!f.cling) this.emit('shaken', { side: f.side, x: f.x });
    }
    // A low kick, or any good swing, sends him home before he gets there.
    shoo() { for (const s of this.shots) if (s.hit && s.hit.cling && !s.gone) { const o = this.f[1 - s.side], hb = o.hitBox(); if (hb && !o.contact && touch(hb, shotBox(s))) { s.life = 0; this.emit('shaken', { side: o.side, x: s.x }); } } }
    // Poison stings but never finishes anybody off. Makeovers end at the twelfth stroke, with a bang.
    curses(f, live) {
      if (!live) return; const o = this.f[1 - f.side];
      if (f.poison > 0 && f.poison-- % 20 === 0) { f.hp = Math.max(1, f.hp - 5); f.ghostWait = Math.max(f.ghostWait, 20); this.emit('sting', { side: f.side, x: f.x, y: f.y - f.tall }); }
      if (f.odd > 0) { if (--f.odd > 0) { if (f.odd < 150 && f.odd % 30 === 0) this.emit('tock', { side: f.side }); return; } if (f.inv || ['held', 'thrown', 'down', 'getup'].includes(f.state)) { f.odd = 1; return; } this.emit('twelve', { side: f.side, x: f.x, y: f.y - 120 }); this.apply(o, f, B.ODD.end, f.x, f.y - 100, Math.sign(f.x - o.x) || 1, 1); }
    }
    // ----- mirrors: a blow or a shot from the front goes straight back where it came from.
    glass(o, x) { const m = o.mv && o.mv.mirror; return !!m && o.t >= m[0] && o.t < m[1] && (x - o.x) * o.face > -10; }
    sendBack(o, f, x, y) {
      const m = f.mv; f.contact = 'block'; f.hitAt = f.t; this.reflected(o, x, y);
      this.apply(o, f, { dmg: Math.min(120, m.into ? 110 : m.dmg * 1.1 + 12), stun: 32, push: 15, up: m.big ? 9 : 0, big: 1, word: 'NO, YOU!' }, x, y, o.face, 1);
    }
    reflected(o, x, y) { o.contact = 'hit'; o.hitAt = o.t; this.freeze = Math.max(this.freeze, 8); this.emit('mirror', { side: o.side, x, y }); }
    runPast(f, o, p) {
      if (f.t === p.from) { const d = (o.x - f.x) * f.face, w = this.shield(f, o), back = o.x + f.face * p.land; const near = d > 0 && d < p.reach; let to = f.x + f.face * p.reach * .7; f.vault = w && near ? 1 : 0; if (w && !near && (to - w.x) * f.face > -WALL.half - f.push[1]) to = w.x - f.face * (WALL.half + f.push[1] + 4); if (near) to = back > LEFT && back < RIGHT ? back : o.x - f.face * p.land; f.dash = clamp(to, LEFT, RIGHT); }      // cornered rivals have no "behind"
      if (f.t >= p.from && f.t < p.to) { f.vx = (f.dash - f.x) / (p.to - f.t); f.inv = 2; }
      if (f.t === p.to) { f.vx = 0; if (o.x !== f.x) f.face = Math.sign(o.x - f.x); }
    }
    masonry() {
      if (this.traps.length) this.orchard(); if (this.beans.length) this.garden();
      if (this.slicks.length) { for (const s of this.slicks) s.t++; this.slicks = this.slicks.filter(s => s.t < s.life); }
      for (const w of this.walls.slice()) {
        w.t++; if (w.shake) w.shake--; const o = this.f[1 - w.side], own = this.f[w.side], b = this.wallBox(w), p = o.pushBox();
        if (w.t > w.life || own.mv && own.mv.ult) { this.smash(w); continue; }
        if (o.state === 'held' || o.mv && o.mv.past && o.t >= o.mv.past.from && o.t <= o.mv.past.to || p[0] >= b[1] || p[1] <= b[0] || o.y <= -WALL.tall) { w.on = o.x < w.x ? -1 : 1; continue; }
        // Walking, dashing and lunging stop at the bricks. Falling on them, or being knocked into them, brings the lot down.
        if (!o.grounded || o.helpless || o.state === 'guard' || o.state === 'down' || o.state === 'getup' || w.t < 2) { this.smash(w); continue; }
        const s = w.on || (o.x < w.x ? -1 : 1), was = o.x; o.x += s < 0 ? b[0] - p[1] : b[1] - p[0]; o.vx = 0;
        const q = o.pushBox(), z = own.pushBox(); if (o.x < LEFT || o.x > RIGHT || (own.grounded && q[0] < z[1] - 2 && q[1] > z[0] + 2)) { o.x = was; this.smash(w); }      // no room: something has to give
      }
    }
    flyShots() {
      for (const s of this.shots) {
        if (s.wait > 0) { s.wait--; if (!s.wait) this.emit('go', { kind: s.k, x: s.x, side: s.side }); continue; }
        if (s.back && s.t >= s.back) { const f = this.f[s.side]; if (s.t === s.back) { s.uid = this.uid++; s.vx = -s.vx; } s.vy += clamp((-150 - s.y) * .01, -.4, .4); if (Math.abs(f.x - s.x) < 46 && s.t > s.back + 4) { s.life = 0; this.emit('catch', { side: s.side, x: s.x }); } }
        s.t++; s.vy += s.g; s.x += s.vx; s.y += s.vy;
        if (s.from && s.t <= 10) { const q = s.t / 10, k = .4 + .6 * q; s.y = s.from + (s.to - s.from) * q * q * (3 - 2 * q); s.r = s.full[0] * k; s.ry = s.full[1] * k; }      // out of the mouth, growing
        if (s.bounce && s.y > -s.ry && s.vy > 0) { s.y = -s.ry; s.vy *= -.86; s.bounce--; if (s.hunt) { const d = this.f[1 - s.side].x - s.x; s.vy = s.hop; s.vx = Math.sign(d || 1) * clamp(Math.abs(d) / (2 * -s.hop / s.g), 3, 14); } this.emit('bounce', { x: s.x }); }
        if (s.y > -s.r * .5 && s.vy > 0) { s.life = 0; if (!s.ghost) this.emit('poof', { x: s.x, y: -8, kind: s.k }); if (s.blot && !s.ghost) this.slicks = this.slicks.filter(q => q.side >= 0 || q.t < 200).concat({ side: s.book > 1 ? s.side : -1, ink: 1, x: s.x, half: 92, life: 300, t: 0, uid: this.uid++ }); } }
      for (const p of this.shots) for (const q of this.shots) if (p.side < q.side && p.life && q.life && !p.book && !q.book && !p.wait && !q.wait && touch(shotBox(p), shotBox(q))) {      // wind meets wind
        if (p.pw <= q.pw) p.life = 0; if (q.pw <= p.pw || !p.life && q.pw === p.pw) q.life = 0; this.emit('clash', { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      }
      for (const s of this.shots) for (const w of this.walls.slice()) if (w.side !== s.side && s.life && !s.wait && touch(shotBox(s), this.wallBox(w))) { this.wear(w, s.pw, s.x, s.y); this.emit('clash', { x: s.x, y: s.y }); if (s.pw < 3) s.life = 0; }
      this.shoo(); this.shots = this.shots.filter(s => s.t < s.life && s.x > -140 && s.x < 1740);
    }
    hits(a, b) {
      const list = [];
      for (const [f, o] of [[a, b], [b, a]]) {
        let hb = f.contact ? null : f.hitBox(); const body = o.hurtBoxes(), w = hb && this.wallOf(o);
        if (w && !w.struck[f.uid] && touch(hb, this.wallBox(w))) { const through = !this.shield(f, o); w.struck[f.uid] = 1; this.wear(w, f.mv.big ? 2 : 1, clamp(w.x, hb[0], hb[1]), (hb[2] + hb[3]) / 2); if (!through) { hb = null; f.contact = 'block'; f.hitAt = f.t; this.freeze = Math.max(this.freeze, 4); } }
        let box = hb && body.find(b => touch(hb, b)); if (box && f.mv.gaze && o.isLow) box = null;      // don't look

        if (box && !o.inv && this.glass(o, f.x)) { this.sendBack(o, f, o.x + o.face * 90 * B.SIZE, -200); continue; }
        if (box && !o.inv && o.state !== 'down') list.push([f, o, f.blow, clamp((Math.max(hb[0], box[0]) + Math.min(hb[1], box[1])) / 2, 0, 1600), (Math.max(hb[2], box[2]) + Math.min(hb[3], box[3])) / 2, f.face, 0]);
        for (const s of this.shots) if (s.side === f.side && !s.gone && !s.wait && !o.victim && !o.inv && o.state !== 'down' && !(o.mv && o.mv.slip) && body.some(b => touch(shotBox(s), b))) { if (!s.root && this.glass(o, s.over ? o.x : s.x)) { s.side = o.side; s.uid = this.uid++; s.t = 10; s.vx = o.face * Math.max(13, Math.abs(s.vx)); if (s.g) s.vy = -10; if (s.over) s.y = Math.min(s.y, -260); s.over = 0; this.reflected(o, s.x, s.y); continue; } s.gone = 1; list.push([f, o, s.hit, s.x + Math.sign(s.vx) * s.r * .6, s.y, Math.sign(s.vx) || f.face, 1]); }
      }
      for (const h of list) this.apply(...h);
      if (list.length) { const hit = this.shots.filter(s => s.gone && s.book === 1).map(s => s.x + '/' + s.k); this.shots = this.shots.filter(s => !s.gone && !(s.book === 1 && hit.includes(s.x + '/' + s.k))); }
      // Grabs come last, so any hit that lands on the same frame beats them.
      if (this.phase === 'fight') for (const [f, o] of [[a, b], [b, a]]) if (this.catches(f, o)) { if (this.catches(o, f)) this.breakFree(f, o); else this.hold(f, o, 'slam'); break; }
    }
    catches(f, o) {
      const m = f.mv; if (!m || !m.grab || f.t < m.s || f.t >= m.s + m.a || !o.grounded || o.inv || o.helpless || ['guard', 'down', 'getup', 'squat'].includes(o.state) || this.shield(f, o)) return false;
      return (o.x - f.x) * f.face > 0 && o.hurtBoxes().some(b => touch(f.grabBox(), b));
    }
    hold(f, o, name) { if (name === 'slam') { o.combo = 0; o.seen = {}; } o.set('held'); o.vx = 0; o.spin = 0; o.face = -f.face; this.start(f, name); f.victim = o; f.from = Math.abs(o.x - f.x); this.freeze = 4; this.emit('grab', { side: f.side, x: (f.x + o.x) / 2, y: -200, slam: name === 'slam' }); }
    breakFree(f, o) { for (const [p, q] of [[f, o], [o, f]]) { const dir = p.x < q.x ? -1 : 1; p.set('guard'); p.stun = 18; p.vx = dir * 13; p.y = p.vy = 0; p.victim = null; } this.freeze = 6; this.emit('free', { x: (f.x + o.x) / 2, y: -220, side: f.side }); }
    carry(f, m) {                                            // moves the caught rival along the slam's path
      const o = f.victim; if (!o || o.state !== 'held') return; f.inv = o.inv = 2;
      const h = m.hold; let i = 0; while (i < h.length - 2 && f.t > h[i + 1][0]) i++; const p = h[i], q = h[i + 1], k = clamp((f.t - p[0]) / (q[0] - p[0]), 0, 1), at = n => p[n] + (q[n] - p[n]) * k; if (m.glass === f.t) this.emit('frame', { side: f.side, x: o.x }); if (m.glass && (f.t === 44 || f.t === 53)) this.emit('tap', { side: f.side, x: o.x });
      if (m.climb) {                                         // the attacker goes up in the world, briefly; the rival stays where they are
        const c = m.climb; let j = 0; while (j < c.length - 2 && f.t > c[j + 1][0]) j++; const u = c[j], v = c[j + 1], z = clamp((f.t - u[0]) / (v[0] - u[0]), 0, 1), fall = v[1] > u[1] ? z * z : z * (2 - z), go = u[2] + (v[2] - u[2]) * z;
        f.x += (go - f.climbed) * f.face; f.climbed = go; f.y = Math.min(0, u[1] + (v[1] - u[1]) * fall); f.vy = f.y < 0 ? -GRAV : 0;
      }
      const ease = Math.min(1, f.t / 9), ahead = m.stay ? f.from : f.from + (at(1) - f.from) * ease, want = f.x + ahead * f.face; o.x = clamp(want, LEFT, RIGHT); f.x = clamp(f.x + o.x - want, LEFT, RIGHT); o.y = Math.min(0, at(2)); o.spin = at(3);
      o.pinned = !!m.pin && f.t >= m.pin; if (m.pin === f.t) this.emit('thud', { side: o.side, x: o.x });
      if (m.perch) f.perch = f.t >= m.s ? null : { x: f.x - f.climbed * f.face, h: f.t < m.climb[3][0] ? -f.y : -m.climb[3][1] };
      if (m.flat === f.t) { o.flat = 1; this.emit('flat', { side: o.side, x: o.x }); }
      if (m.ticks && m.ticks.includes(f.t)) { o.hp = Math.max(1, o.hp - m.tick); o.combo++; o.flash = 4; o.ghostWait = 40; this.freeze = 1; this.emit('hit', { side: o.side, by: f.side, x: o.x - f.face * 40, y: -130 - (f.t * 37 % 150), dmg: m.tick, big: 0, combo: o.combo, word: '' }); }
      if (f.t >= m.s && m.toss) {                            // let go: they fly, and are only hurt when they land
        f.victim = null; o.set('thrown'); o.vx = m.toss.vx * f.face; o.vy = m.toss.vy; o.y = Math.min(o.y, -.01); o.toss = m.final;
        let n = 0; for (let y = o.y, v = o.vy; y < 0 && n < 200; n++) { v += GRAV; y += v; } o.spinV = (m.toss.land - o.spin) / Math.max(1, n);      // always comes down on their back
        this.emit('toss', { side: f.side, x: o.x, y: o.y - 100 }); return;
      }
      if (f.t >= m.s) { const b = m.final; f.victim = null; o.inv = 0; o.spin = 0; o.pinned = false; f.perch = null; if (m.climb) { f.y = f.vy = 0; f.contact = 'hit'; } if (this.phase === 'fight') this.apply(f, o, b, o.x, o.y - 90, b.push < 0 ? -f.face : f.face, 0); else { o.set('fly'); o.vy = -8; o.y = Math.min(o.y, -.01); } }
    }
    crash(o, f) {                                            // a thrown fighter hits the ground, once
      const h = o.toss; o.toss = null; o.inv = 0; this.emit('thud', { side: o.side, x: o.x }); if (!h || this.phase !== 'fight') { o.set('down'); return; }
      this.apply(f, o, h, o.x, -60, Math.sign(o.vx) || f.face, 1); o.inv = 90;
    }
    apply(f, o, h, x, y, dir, shot) {
      if (this.phase !== 'fight') return;
      if (!shot) { f.contact = 'hit'; f.hitAt = f.t; }
      o.hard = h.big || 0; o.flat = h.flat || 0;
      const guarding = o.grounded && (o.state === 'block' || o.state === 'guard');
      if (guarding) {
        if (!shot) f.contact = 'block';
        o.guard -= h.dmg * .15 + (h.big ? 5 : 3); f.meter = Math.min(100, f.meter + 2.5); o.meter = Math.min(100, o.meter + 1.5);
        if (h.chip) o.hp = Math.max(1, o.hp - h.chip);
        if (o.guard <= 0) { o.guard = 0; o.set('dizzy'); o.stun = 72; o.vx = dir * 7; o.combo = 0; this.freeze = 14; this.emit('break', { side: o.side, x, y }); }
        else { o.set('guard'); o.stun = Math.round(h.stun * .62); this.shove(f, o, dir * Math.max(h.push, h.big ? 12 : 0, h.reel ? 3 : 0) * 1.1, shot); this.freeze = h.multi ? 1 : h.big ? 6 : 3; this.emit('block', { side: o.side, x, y, big: h.big || 0 }); }
        return;
      }
      if (o.mv && o.mv.tough && o.t >= o.mv.tough && o.t < (o.mv.toughTo || o.mv.s) && !h.into && !(o.mv.soak && o.soaked >= o.mv.soak)) { o.soaked++; const n = Math.round(h.dmg / 2); if (o.hp > n) { o.hp -= n; o.flash = 5; o.ghostWait = 40; this.freeze = 4; this.emit('hit', { side: o.side, by: f.side, x, y, dmg: n, big: 0, combo: 1, word: '' }); return; } }
      if (o.stone) { o.stone = 0; this.emit('crumble', { side: o.side, x: o.x }); }
      if (!o.helpless) { o.combo = 0; o.seen = {}; }           // they had control, so this starts a new combo
      // Good timing pays: hitting someone during their own attack, or while they recover from one, hurts more.
      const caught = !shot && !h.multi && !h.into && o.state === 'attack' ? o.phase === 'recovery' ? 'PUNISH!' : 'COUNTER!' : '';
      const key = shot ? 'shot' : f.move, again = h.multi ? 0 : o.seen[key] || 0; o.seen[key] = again + 1;
      if (h.into && o.grounded && (!shot || f.def.moves[h.into] && (f.free || f.mv && f.mv.ult))) { o.hp = Math.max(1, o.hp - h.dmg); o.combo++; o.flash = 5; this.emit('hit', { side: o.side, by: f.side, x, y, dmg: h.dmg, big: 1, combo: o.combo, word: '' }); this.hold(f, o, h.into); return; }
      if (h.reel) h = Object.assign({}, h, { push: Math.abs(o.x - f.x) > h.reel ? (h.reel - Math.abs(o.x - f.x)) * .155 : 1.5 });      // just far enough to be in trouble
      const wasUp = !o.grounded && o.state !== 'held' && o.state !== 'thrown', n = o.combo, dmg = Math.max(1, Math.round(h.dmg * Math.max(SCALE[Math.min(n, 7)], h.multi ? .6 : 0) * Math.pow(STALE, again) * (caught ? 1.2 : 1) * o.stage.take * (o.odd ? B.ODD.take : 1)));
      if (o.hp === o.ghost) o.ghostWait = 40; else o.ghostWait = Math.max(o.ghostWait, 30);
      o.hp = Math.max(0, o.hp - dmg); o.combo = n + 1; o.flash = 5; o.airUsed = 1;
      if (!(f.mv && f.mv.ult) && !h.multi) f.meter = Math.min(100, f.meter + dmg * .12); o.meter = Math.min(100, o.meter + dmg * .075);
      const last = o.combo >= MAX_COMBO && !h.multi, dead = o.hp <= 0 && !this.o.training;
      if (this.o.training && o.hp <= 0) o.hp = 1;
      if (h.up || wasUp || last || dead) {
        o.set('fly'); o.fall = (h.react === 'trip' || h.react === 'squash') && !dead ? 'front' : 'back'; o.react = h.react || (h.up >= 15 ? 'launch' : wasUp && !h.big ? 'light' : 'blast'); o.vy = -(h.up ? h.up * Math.max(.6, 1 - n * .08) : h.multi ? 6 : 9); if (dead) o.vy = -13; o.y = Math.min(o.y, -.01);
        this.shove(f, o, dir * Math.abs(h.push) * (dead ? 1.1 : .8), shot);
        // A third hit in the air, or a very long combo, ends it: no juggling forever.
        o.juggle = wasUp ? (o.juggle || 0) + 1 : 0; if ((o.juggle >= 2 && !h.multi) || last) o.inv = 90;
      } else { o.set('hurt'); o.react = h.big ? 'heavy' : 'light'; o.stun = Math.round(h.stun * Math.max(.5, 1 - n * .06) * Math.pow(.85, again)) + (caught ? 5 : 0); this.shove(f, o, dir * h.push * (1 + n * .08), shot); }
      if (f.mv && f.mv.leap && !f.grounded) f.vy = Math.max(f.vy, 26);      // all the way down
      if (h.steal) { const n = Math.min(o.meter, h.steal); o.meter -= n; f.meter = Math.min(100, f.meter + n + 4); this.emit('steal', { side: f.side, x, y, n }); }
      if (h.cling && !dead && o.grounded && o.state === 'hurt') { o.cling = h.cling; this.emit('cling', { side: o.side, x: o.x }); }
      if (h.odd && !dead) { o.odd = h.odd; o.set('hurt'); o.stun = 40; o.vx = dir * 6; this.emit('odd', { side: o.side, x: o.x, y: o.y - 110 }); }
      if (h.stone && !dead && o.grounded && !n) { o.set('dizzy'); o.stun = o.stone = h.stone; o.vx = 0; this.emit('stone', { side: o.side, x: o.x }); }
      o.face = -dir; o.swing = o.combo % 2; o.low = y > o.y - o.tall * .45;
      this.freeze = dead ? 0 : h.multi && h.big < 2 || h.multi && !h.big ? 1 : h.big === 2 ? 9 : h.big ? 7 : 4;
      this.emit('hit', { side: o.side, by: f.side, x, y, dmg, big: h.big || 0, combo: o.combo, word: h.word || (h.big ? f.def.word : ''), first: !this.firstHit, multi: h.multi, caught }); this.firstHit = true;
    }
    // Knock back. Against a wall the attacker slides away instead, so nobody gets stuck in the corner.
    shove(f, o, v, shot) { o.vx = v; const wall = v > 0 ? o.x > RIGHT - 30 : o.x < LEFT + 30; if (wall && !shot) f.vx = -v * .95; }
  }
  Object.assign(B, { Match, Fighter, shotBox, WALL, LEFT, RIGHT, ROUND, BUTTONS });
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
