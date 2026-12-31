// Computer opponents. They press the same buttons a player does and only see the fight a moment late
// (the `see` delay), so they can't read your inputs. They also get tired after attacking and leave you openings.
(function (root) {
  const B = root.FTB = root.FTB || {};
  B.LEVELS = {
    easy: { name: 'Easy', see: 26, guard: .24, act: .5, rest: [44, 92], chain: .25, punish: .15, ult: .25, slip: .18 },
    normal: { name: 'Normal', see: 16, guard: .68, act: .8, rest: [18, 46], chain: .55, punish: .6, ult: .55, slip: .15 },
    hard: { name: 'Hard', see: 12, guard: .86, act: .92, rest: [12, 38], chain: .85, punish: .92, ult: .85, slip: .06 }
  };
  // In between levels, for stories that get harder as they go: 0 is easy, 1 normal, 2 hard. Below 0 is gentler than Easy (down to -.8).
  B.skill = t => { const L = ['easy', 'normal', 'hard'], i = Math.min(1, Math.max(0, Math.floor(t))), k = Math.min(1, Math.max(-.8, t - i)), a = B.LEVELS[L[i]], b = B.LEVELS[L[i + 1]], o = { base: L[Math.max(0, Math.round(t))] }, mix = (p, q) => Math.max(.02, p + (q - p) * k); for (const n in a) o[n] = typeof a[n] === 'number' ? mix(a[n], b[n]) : Array.isArray(a[n]) ? a[n].map((v, j) => Math.round(mix(v, b[n][j]))) : a[n]; o.see = Math.round(o.see); return o; };
  const girth = f => f.odd ? 66 : Math.max(f.def.half, f.dims.hurt.stand[0][1] + 6);      // how far forward somebody's middle sticks out
  class Bot {
    constructor(level, side, rnd) { this.c = level.see ? level : B.LEVELS[level]; this.side = side; this.level = level.base || level; this.rnd = rnd || Math.random; this.hist = []; this.plan = []; this.rest = this.c.rest[1]; this.judged = 0; this.stroll = 0; this.walk = 0; this.habit = { jump: 0, block: 0, attack: 0 }; this.last = ''; this.shaken = ''; this.wary = 0; this.sniff = 0; this.dodged = 0; this.same = 0; this.seen = 0; this.fave = ''; this.wise = 0; }
    // A fighter's habits: the general ones, then this level's, then anything special against this rival.
    habits(cpu, foe) { const h = Object.assign({}, cpu, cpu[this.level]); return Object.assign(h, (h.vs || {})[foe]); }
    chance(p) { return this.rnd() < p; }
    between(a) { return Math.round(a[0] + this.rnd() * (a[1] - a[0])); }
    choose(w) { let sum = 0; for (const k in w) sum += w[k]; let r = this.rnd() * sum; for (const k in w) if ((r -= w[k]) <= 0) return k; return Object.keys(w)[0]; }
    press(name, m, me) {      // turn a move name into button presses
      const fwd = me.face > 0 ? 'r' : 'l', charge = name === 'spN' && me.def.moves.spN.charge; if (charge && charge.nose) return this.fib(m, me); if (charge) return this.cook(m, me, Math.abs(m.f[1 - this.side].x - me.x) < 250); const map = { L1: { light: 1 }, L2: { light: 1 }, H: { heavy: 1 }, cL: { d: 1, light: 1 }, cH: { d: 1, heavy: 1 }, spN: { special: 1 }, spF: { special: 1, [fwd]: 1 }, shove: { special: 1 }, grab: { grab: 1 }, ult: { ult: 1 } };
      const k = map[name], hold = {}; if (k.d) hold.d = 1; if (name === 'spF') hold[fwd] = 1;
      const mv = me.def.moves[me.stage.use && me.stage.use[name] || name], out = [{ n: 3, i: k }, { n: 2, i: hold }];
      if (mv && mv.rapid && mv.rapid.max > mv.rapid.base) for (let i = 0; i < mv.rapid.max - 1; i++) out.push({ need: i ? 0 : 1, n: 2, i: { special: 1 } }, { n: mv.rapid.every - 2, i: {} });
      if (mv && mv.vanish && this.chance(this.c.act)) out.push({ n: mv.s + mv.r - 2, i: {} }, ...this.press(this.choose({ L1: 3, grab: 1.4, cL: 1 }), m, me));      // boo
      return out;
    }
    // A fib just big enough to reach.
    fib(m, me) { const c = me.def.moves.spN.charge, d = Math.abs(m.f[1 - this.side].x - me.x) - m.f[1 - this.side].def.half * .5, k = c.to.findIndex(n => me.def.moves[n].box[1] > d), n = k < 0 ? c.max : k ? c.at[k - 1] + 3 : 4; return [{ n: 2, i: { special: 1 } }, { n: c.from - 2 + n + (this.chance(this.c.guard) ? 0 : this.between([-9, 14])), i: { special: 1 } }, { n: 2, i: {} }]; }
    // Porridge: how long to stir. Better cooks let go at the right moment more often.
    cook(m, me, near) { const c = me.def.moves.spN.charge, fwd = me.face > 0 ? 'r' : 'l', [a, b] = c.at, n = this.chance(Math.max(.5, this.c.guard * .95)) ? this.between([a + 2, b - 6]) : this.chance(.5) ? this.between([2, a - 6]) : this.between([b + 1, c.max]); return [{ n: 2, i: { special: 1 } }, { n: c.from - 2 + n, i: near ? { special: 1 } : { special: 1, [fwd]: 1 } }, { n: 2, i: {} }]; }
    hop(k) { return [{ n: 2, i: {} }, { n: 2, i: { [k]: 1 } }, { n: 2, i: {} }, { n: 3, i: { [k]: 1 } }]; }   // double tap
    // Stuck in a rival's icing, a careful bot jumps instead of stepping; a careless one slips.
    away(k, m, me) { const goo = m.slicks.length && m.puddle(me); return goo && goo.side !== this.side && this.chance(this.c.guard) ? [{ n: 6, i: { u: 1, [k]: 1 } }] : this.hop(k); }
    input(m) {
      const me = m.f[this.side], op = m.f[1 - this.side], c = this.c, cpu = this.cpu || (this.cpu = this.habits(me.def.cpu, op.def.id)), out = B.blank();
      this.hist.push({ x: op.x, y: op.y, state: op.state, t: op.t, mv: op.mv, uid: op.uid, inv: op.inv });
      if (this.hist.length > c.see) this.hist.shift();
      if (m.phase !== 'fight') { this.plan = []; return out; }
      if (me.state === 'held') { if (me.t === 1) this.wriggle = this.chance(c.guard * .45); return this.wriggle && me.t > 5 && me.t < 9 ? Object.assign(out, { grab: 1 }) : out; }
      const s = this.hist[0], dist = Math.abs(s.x - me.x), fwd = me.face > 0 ? 'r' : 'l', back = fwd === 'r' ? 'l' : 'r';
      // Slowly learn what the other side likes doing.
      if (op.state !== this.last) { for (const k in this.habit) this.habit[k] *= .94; if (op.state === 'jump') this.habit.jump++; if (op.state === 'guard') this.habit.block++; if (op.state === 'attack') this.habit.attack++; this.last = op.state; }

      // The same move over and over? After a few, start expecting it.
      if (op.state === 'attack' && op.uid !== this.seen) { this.seen = op.uid; if (op.move !== 'L2') { this.same = op.move === this.fave ? this.same + 1 : 0; this.fave = op.move; } }
      const rep = op.def.moves[this.fave], sends = rep && !rep.ult && (rep.shots ? rep.shots[0] : rep.chant ? { t: rep.chant.t, x: 70, vx: 17, r: rep.chant.waves[op.chant].r } : null), volley = this.same > 2 && sends, lazy = this.same > 2 && rep && rep.r > 18 && !volley;      // lazy: the same big slow swing every time

      // Turned into a pumpkin: scuttle away, hop over things, and bump anyone who gets too close.
      if (me.odd) { this.plan = []; if (!me.free) return out; const coming = m.shots.some(q => q.side !== this.side && Math.abs(q.x - me.x) < 260 && q.t > c.see); if (coming && this.chance(c.guard * .12)) out.u = 1; if (dist < 235 && this.chance(c.act * .07)) out.light = 1; else if (dist < 520 && (me.x > B.LEFT + 30 && me.x < B.RIGHT - 30)) out[back] = 1; else if (this.chance(.02)) out[fwd] = out.u = 1; return out; }
      // Knows the rhythm of a repeated shot by now: walk in through the gaps and jump each one as it arrives.
      if (volley && me.free && !(this.plan.length && this.plan[0].air !== undefined)) {
        const q = m.shots.find(q => q.side !== this.side && !q.over && (me.x - q.x) * q.vx > 0), z = op.state === 'attack' && op.move === this.fave && op.t < sends.t ? sends : null, now = Math.abs(op.x - me.x);
        const eta = q ? (Math.abs(q.x - me.x) - q.r - me.def.half) / Math.abs(q.vx) : z && z.vx ? z.t - op.t + (now - z.x - z.r - me.def.half) / Math.abs(z.vx) : 99, id = q ? 's' + q.uid : 'a' + op.uid;
        if (id !== this.beat) { this.beat = id; this.ready = this.chance(c.guard); }
        if (this.ready) {
          this.shaken = '';
          if (now < 240 && eta > 12 && op.state === 'attack') { this.plan = this.press(this.choose({ L1: 3, H: 1.5, grab: 1 }), m, me); this.ready = false; return Object.assign(out, this.plan[0].i); }
          if (now < 300 && eta < 14) { this.ready = false; this.judged = q ? q.uid : this.judged; this.plan = [{ n: 20, i: { block: 1 } }]; return Object.assign(out, this.plan[0].i); }      // too close to jump
          if (eta < 18 && eta > 3) { this.ready = false; this.judged = q ? q.uid : this.judged; this.plan = [{ n: 6, i: { u: 1, [fwd]: 1 } }, { air: 3, n: 40, i: { heavy: 1 }, wait: { [fwd]: 1 } }]; return Object.assign(out, this.plan[0].i); }
          if (eta >= 18 && eta < 60 || eta === 99) { this.plan = []; if (now > 225) out[fwd] = 1; else if (this.chance(.2)) this.plan = this.press('L1', m, me); return out; }
        }
      }
      // A bear on the leg: swat at it.
      if (me.cling && me.free && !this.plan.length && this.chance(c.act * .22)) { this.plan = this.press(dist < 260 ? 'L1' : this.chance(.5) ? 'cL' : 'L1', m, me); return Object.assign(out, this.plan[0].i); }
      // Someone is stirring something: interrupt it, back away, or get ready to block.
      const pan = s.state === 'attack' && s.mv && s.mv.charge && s.uid !== this.smelt; if (pan && me.free && dist < 420) { this.smelt = s.uid; if (this.chance(c.guard)) { const w = this.choose({ hit: dist < 235 ? 4 : 0, dash: dist >= 235 && !me.stepCd && !me.cling ? 2.5 : 0, block: 2 * cpu.block, back: me.x > B.LEFT + 80 && me.x < B.RIGHT - 80 ? 1.5 : 0 }); this.plan = w === 'hit' ? this.press(this.choose({ L1: 3, cL: 1, grab: 1 }), m, me) : w === 'dash' ? this.hop(fwd).concat({ n: 6, i: {} }, this.press('L1', m, me)) : w === 'block' ? [{ n: this.between([34, 60]), i: { block: 1 } }] : [{ n: this.between([20, 40]), i: { [back]: 1 } }]; this.rest = Math.min(this.rest, 8); } }
      // 1. Something is coming: block, dodge, jump or (often enough) get it wrong.
      const shot = m.shots.find(q => q.side !== this.side && !q.wait && q.t > (q.hunt ? c.see * .6 : c.see) && Math.sign(me.x - q.x) === Math.sign(q.vx) && Math.abs(q.x - me.x) < Math.abs(q.vx) * 19 + 90);
      const swing = s.state === 'attack' && s.mv && s.mv.box && s.t < s.mv.s + s.mv.a && dist < s.mv.box[1] + girth(me) + (s.mv.go ? (s.mv.go[1] - s.mv.go[0]) * s.mv.go[2] : 0) + (s.mv.past ? s.mv.past.reach * .7 : 0) + (s.mv.leap ? s.mv.leap[2] : 0) + 30;
      // Someone who can run past things runs through thrown objects and falling walls.
      const runs = me.def.moves.spF.past, timber = runs && s.state === 'attack' && s.mv && s.mv.topple && s.t < s.mv.s && dist < runs.reach;
      // Something falling from above: get out from under it, or cover up.
      const over = m.shots.find(q => q.over && q.side !== this.side && q.t > c.see && Math.abs(q.x - me.x) < q.r + me.def.half * .6 && q.y > -760);
      if (over && over.uid !== this.dodged && me.free) { this.dodged = over.uid; if (this.chance(c.guard * cpu.block)) { const k = this.chance(.6) ? back : fwd; this.plan = me.stepCd || this.chance(.45) ? [{ n: 40, i: { block: 1 } }] : this.away(k, m, me); this.rest = Math.min(this.rest, 10); } }
      // Something about to pop up right here: be somewhere else.
      const soon = m.shots.find(q => q.wait > 0 && q.root && q.side !== this.side && Math.abs(q.x - me.x) < q.r + me.def.half + 10); if (soon && soon.uid !== this.dodged && me.free) { this.dodged = soon.uid; if (this.chance(c.guard)) { const k = me.x < B.LEFT + 120 ? 'r' : me.x > B.RIGHT - 120 ? 'l' : this.chance(.6) ? back : fwd; this.plan = [{ n: Math.min(30, soon.wait), i: { [k]: 1 } }]; } }
      // A snake rearing up: back off, or cover up.
      const viper = m.traps.find(q => q.side !== this.side && q.up > c.see * .5 && Math.abs(q.x - me.x) < q.r + 20), vid = viper && viper.uid + viper.bites / 9; if (viper && vid !== this.dodged && me.free) { this.dodged = vid; if (this.chance(c.guard)) this.plan = this.chance(.55) && !me.stepCd ? this.hop(me.x < viper.x ? 'l' : 'r') : [{ n: 26, i: { block: 1 } }]; }
      // Being glared at: duck.
      if (s.state === 'attack' && s.mv && s.mv.gaze && s.t < s.mv.s + s.mv.a && s.uid !== this.glared && me.free && dist < 560) { this.glared = s.uid; if (this.chance(c.guard)) this.plan = [{ n: s.mv.s + s.mv.a - s.t + 4, i: { d: 1 } }]; }
      // Something planted underfoot: dig it up, or be somewhere else.
      const seed = m.beans.find(q => q.side !== this.side && q.t > c.see && Math.abs(q.x - me.x) < q.r + me.def.half + 20);
      if (seed && seed.uid !== this.dodged && me.free) { this.dodged = seed.uid; if (this.chance(c.guard)) { const ahead = (seed.x - me.x) * me.face > 20; this.plan = ahead && this.chance(.4) ? this.press('cL', m, me) : me.stepCd || this.chance(.2) ? [{ n: 34, i: { block: 1 } }] : this.away(ahead ? back : this.chance(.5) ? fwd : back, m, me); this.rest = Math.min(this.rest, 10); } }
      const id = shot ? shot.uid : swing || timber ? s.uid : 0;
      if (id && id !== this.judged && me.free) {
        this.judged = id;
        if (this.chance(c.guard * cpu.block * (1 + Math.min(.25, this.habit.attack * .03)))) {
          const w = this.choose({ block: volley ? .6 : 3, dodge: shot ? 0 : .3 * cpu.dodge * (me.stepCd ? 0 : 1), hop: shot && !shot.hit.multi ? cpu.jump * 2 + (volley ? 5 : 0) : 0, slip: shot && me.def.moves.spF.slip && Math.abs(shot.x - me.x) < 330 ? 1.5 : 0, run: timber || runs && shot && !shot.hit.multi && dist < runs.reach ? 5 : 0, mirror: me.def.moves.spF.mirror ? cpu.mirror * (shot ? 1.6 : 1) : 0 });
          this.plan = w === 'mirror' || w === 'slip' || w === 'run' ? this.press('spF', m, me) : w === 'block' ? [{ n: shot && shot.hit.multi ? 70 : shot ? 34 : 24, i: { block: 1 }, guard: 1 }] : w === 'dodge' ? this.away(back, m, me) : [{ n: 6, i: { u: 1, [fwd]: 1 } }];
          this.rest = Math.min(this.rest, 8);
        }
      }
      // Just been hit or just blocked: cover up, slip away, or hit back.
      if (me.state === 'hurt' || me.state === 'getup' || me.state === 'guard') { this.shaken = me.state; this.heavyBlock = me.state === 'guard' && me.stun > 13; if (me.state !== 'guard') this.plan = []; }
      else if (me.free && this.shaken) {
        const was = this.shaken; this.shaken = '';
        if (was === 'guard' && lazy && dist >= 270 && dist < 430 && !me.stepCd && this.chance(c.punish * c.punish)) this.plan = this.hop(fwd).concat({ n: 7, i: {} }, this.press(this.choose({ L1: 3, grab: 2 }), m, me), { need: 1, n: 3, i: { light: 1 } }, { n: 7, i: {} }, { need: 1, n: 3, i: { heavy: 1 } });      // they always do it again: jump on the gap
        else if (was === 'guard' && dist < 300 && this.chance(c.punish)) { this.plan = this.press(this.heavyBlock ? this.choose({ H: 1, L1: 4 }) : this.choose({ L1: 3, cL: 2 }), m, me); if (this.chance(c.chain)) this.plan.push({ need: 1, n: 3, i: { light: 1 } }, { n: 7, i: {} }, { need: 1, n: 3, i: { heavy: 1 } }); }
        else if (this.chance(c.guard * 1.25)) { const w = this.choose({ block: 4, dodge: me.stepCd ? 0 : cpu.dodge * .5, hit: 1 }); this.plan = w === 'block' ? [{ n: this.between([16, 34]), i: { block: 1 } }] : w === 'dodge' ? this.away(back, m, me) : this.press('L1', m, me); }
      }
      if (this.same > 2 && me.free && !this.plan.length && --this.wise <= 0) {
        this.wise = 8;
        if (this.chance(c.guard * c.guard)) {
          if (!volley) { if (dist < 330) this.plan = lazy && this.chance(.5) && me.x > B.LEFT + 60 && me.x < B.RIGHT - 60 ? [{ n: this.between([14, 26]), i: { [back]: 1 } }] : [{ n: this.between([16, 30]), i: { block: 1 } }]; }      // cover up, or let it swing at nothing
          else this.plan = dist < 300 ? this.press(this.choose({ H: 1, L1: 3 }), m, me) : me.stepCd ? [{ n: 8, i: { [fwd]: 1 } }] : this.hop(fwd);      // don't stand there: get in close
          this.rest = Math.min(this.rest, 6);
        }
      }
      // Standing close to someone who keeps swinging: guard up early.
      if (me.free && !this.plan.length && dist < 320 && --this.wary <= 0) { this.wary = 9; if (this.chance(c.guard * cpu.block * Math.min(1, this.habit.attack * .3))) this.plan = [{ n: this.between([14, 30]), i: { block: 1 } }]; }
      // Bricks in the way: knock them down or go over the top.
      const bricks = m.walls.find(w => w.side !== this.side && (w.x - me.x) * (s.x - w.x) > 0 && Math.abs(w.x - me.x) < 285);
      if (bricks && me.free && !this.plan.length && --this.rest <= 0) { const w = this.choose({ H: 3, L1: 2, over: 2 * cpu.jump, spF: me.def.moves.spF.past ? 6 : 0 }); this.plan = w === 'over' ? [{ n: 6, i: { u: 1, [fwd]: 1 } }, { air: 3, n: 40, i: { heavy: 1 }, wait: { [fwd]: 1 } }] : this.press(w, m, me); this.rest = Math.round(this.between(c.rest) * .6); return out; }
      // An apple on the floor ahead: kick it or hop it. Careless bots don't look down.
      const apple = m.traps.find(q => q.side !== this.side && q.t > c.see && (q.x - me.x) * me.face > 0 && q.up < 1 && Math.abs(q.x - me.x) < (q.wind ? 215 : 185));
      if (apple && me.free && !this.plan.length && --this.sniff <= 0) { this.sniff = 34; if (this.chance(c.guard + .08)) { this.plan = this.chance(.62) ? this.press('cL', m, me) : [{ n: 6, i: { u: 1, [fwd]: 1 } }, { air: 3, n: 40, i: { heavy: 1 }, wait: { [fwd]: 1 } }]; return Object.assign(out, this.plan[0].i); } }
      // 2. Carry on with the current plan.
      while (this.plan.length) {
        const p = this.plan[0];
        if (p.need && !me.contact) { if (me.state !== 'attack' || me.t > (me.mv.s + me.mv.a + 4)) { this.plan = []; break; } return Object.assign(out, p.wait || {}); }
        if (p.air) { if (me.state !== 'jump') { if (me.free && p.n < 1) { this.plan.shift(); continue; } p.n--; return Object.assign(out, p.wait || {}); } if (me.vy < p.air) return Object.assign(out, p.wait || {}); p.air = 0; p.n = 3; }
        if (p.n-- > 0) return Object.assign(out, p.i);
        this.plan.shift();
      }
      if (!me.free) return out;
      // 3. Take a breather between attacks: stroll about, leave a gap.
      const open = s.state === 'attack' && s.mv && s.t > s.mv.s + s.mv.a - 2 && dist < (lazy ? 400 : 310);
      if (open && s.uid !== this.seenOpen) { this.seenOpen = s.uid; if (this.chance(c.punish)) { this.plan = this.press(this.choose({ L1: 3, H: 1.5, cL: 1 }), m, me); if (dist >= 290 && !me.stepCd) this.plan = this.hop(fwd).concat({ n: 6, i: {} }, this.plan); if (this.chance(c.chain)) this.plan.push({ need: 1, n: 3, i: { light: 1 } }, { n: 7, i: {} }, { need: 1, n: 3, i: { heavy: 1 } }); return out; } }
      if (this.rest > 0) {
        this.rest--;
        if (--this.stroll <= 0) { this.stroll = this.between([18, 46]); const want = dist < 300 ? -.35 : dist > 520 ? .75 : (cpu.rush - .45); this.walk = this.chance(.35) ? 0 : this.chance(.5 + want * .5) ? 1 : -1; }
        const cornered = me.x < B.LEFT + 40 || me.x > B.RIGHT - 40;
        if (dist < 345 && !cornered && this.habit.attack > 1.5 && this.stroll % 9 === 0 && this.chance(c.guard)) { this.walk = -1; this.stroll = 16; }   // rest out of reach
        if (this.walk > 0 && dist > 235) out[fwd] = 1; if (this.walk < 0) out[back] = 1;
        return out;
      }
      if (s.state === 'attack' && s.mv && s.mv.mirror && s.t < s.mv.mirror[1] && dist < 380 && this.chance(c.guard)) { if (dist < 270) { this.plan = this.press('grab', m, me); this.rest = 10; } else this.rest = 5; return out; }      // never hit a mirror: grab whoever is hiding behind it
      if (s.state === 'dizzy') this.rest = Math.min(this.rest, 2);
      const lays = me.def.moves.spN.trap || me.def.moves.spN.bean || me.def.moves.spN.charge, laid = m.traps.some(q => q.side === this.side) || m.beans.some(q => q.side === this.side);
      if (s.state === 'down' && lays && dist > 170 && (!me.def.moves.spN.charge || dist < 420 && s.t > 8) && !laid && this.chance(c.act * .7)) { this.plan = this.press('spN', m, me); this.rest = 16; return out; }      // something to wake up to
      if (s.state === 'down' || s.state === 'getup') { this.rest = 14; return out; }   // let them stand up
      if (!this.chance(c.act)) { this.rest = 10; return out; }
      this.rest = this.between(c.rest); if (this.chance(cpu.rush * .35)) this.rest = Math.round(this.rest * .5);
      const reach = k => { const q = me.def.moves[k === 'H' && me.stage.H || me.stage.use && me.stage.use[k] || k]; if (q.charge) return q.charge.nose ? 640 : 330; if (q.vanish) return 760; if (q.lucky) return k === 'spF' ? 420 : 800; if (q.verse) return 1000; if (q.past) return q.past.reach; if (q.mirror) return 300; if (q.leap) return q.leap[2]; if (q.chant) return 90 + q.chant.waves[me.chant].life * 17; if (q.grab) return q.grab[1] + girth(op) + 12; return (q.box ? q.box[1] : 900) + girth(op) - 14 + (q.go ? (Math.min(q.go[1], q.s + 2) - q.go[0]) * q.go[2] : 0); };
      if (me.meter >= 100 && dist > cpu.ult[0] && dist < cpu.ult[1] && s.y > -40 && this.chance(c.ult)) { this.plan = this.press('ult', m, me); return out; }
      if (s.y < -60 && dist < 270 && this.chance(c.punish + this.habit.jump * .05)) { this.plan = this.press(this.chance(.6) ? 'cH' : 'L1', m, me); return out; }
      const near = {}; for (const k in cpu.near) if (dist < reach(k)) near[k] = cpu.near[k] / (me.def.moves[k].s > 9 ? 1 + this.habit.attack * .7 * c.punish : 1);   // quick pokes beat wild swings
      if (near.grab) near.grab *= 1 + Math.min(2.5, this.habit.block * .6);                      // blockers get grabbed
      if (this.chance(c.slip)) { this.plan = this.press(this.choose(cpu.near), m, me); return out; }     // a plain mistake: swings at nothing
      if (Object.keys(near).length) {
        const late = s.state === 'attack' && s.mv && s.t > s.mv.s + s.mv.a;
        if (late && this.chance(c.punish)) { near.H = (near.H || 0) + 5; if (!lays) near.spN = (near.spN || 0) + 3; }
        const k = this.choose(near); this.plan = this.press(k, m, me);
        if ((k === 'L1' || k === 'cL') && this.chance(c.chain)) {
          if (k === 'L1') this.plan.push({ need: 1, n: 3, i: { light: 1 } }, { n: 7, i: {} });
          if (this.chance(c.chain)) { this.plan.push({ need: 1, n: 3, i: { heavy: 1 } }, { n: 8, i: {} }); if (this.chance(c.chain * .7)) this.plan.push({ need: 1, n: 3, i: { special: 1 } }); }
        }
        return out;
      }
      const mine = m.walls.find(w => w.side === this.side), far = Object.assign({}, cpu.far); if (mine) far.spN = Math.abs(s.x - mine.x) < 330 && Math.abs(mine.x - me.x) < 420 ? 9 : 0; if (m.slicks.some(q => q.side === this.side) || laid) far.spN = 0; if (me.def.moves.spN.chant && me.chant === 3) far.spN = 9;
      const roll = mine && far.spN ? .3 : this.rnd();
      if (dist > 300 && dist < 620 && roll < .16 * cpu.jump) { this.plan = [{ n: 6, i: { u: 1, [fwd]: 1 } }, { air: 3, n: 40, i: { [this.chance(.5) ? 'heavy' : 'light']: 1 }, wait: { [fwd]: 1 } }]; return out; }
      if (dist > 300 && roll < .42 && (cpu.shoot || mine || dist < 480 || lays)) { if (Object.values(far).some(v => v > 0)) { this.plan = this.press(this.choose(far), m, me); return out; } if (this.chance(.4 * c.guard)) { this.plan = [{ n: this.between([12, 34]), i: this.chance(.4) ? { [back]: 1 } : {} }]; return out; } }
      if (dist > 330 && roll < .62) { this.plan = this.away(fwd, m, me); this.rest = this.between([2, 14]); return out; }
      this.plan = [{ n: Math.min(44, Math.max(8, Math.round((dist - 230) / me.def.walk))), i: { [fwd]: 1 } }]; this.rest = this.between([0, 10]);
      return out;
    }
  }
  B.Bot = Bot;
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
