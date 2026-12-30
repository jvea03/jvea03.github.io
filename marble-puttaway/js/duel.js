/* Marble Duel: the battle mode. One marble each, one hole. Hit the other marble and you shoot again, once.
   Knock it down the hole for a point; fall in yourself and the point is theirs. First to three wins.
   Uses the same World as the courses, so a shot here behaves exactly like a shot there. */
(function (root) {
  const MP = root.MP = root.MP || {}, STEP = MP.STEP, GOAL = 3;
  const SHOTS = 2;    // most shots in one turn, then it changes over, so nobody can run the whole game
  const STALE = 16;   // shots without a point before a showdown: both marbles start again, closer to the hole each time

  /* Arenas are much bigger than the courses: 1800 x 1010, about twice the floor, with a wider hole (holeR). Each is a mirror image of itself, so neither side has the better start.
     starts: where the two marbles begin, always with something in between, so the first shot has to be earned. Everything else is laid out like a course. */
  const size = { w: 1800, h: 1010 }, box = [[60, 240], [240, 60], [1560, 60], [1740, 240], [1740, 770], [1560, 950], [240, 950], [60, 770]];
  MP.ARENAS = [
    { env: 'dirt', name: 'The Big Dirt', outline: box, starts: [[270, 330], [1530, 330]], hole: { x: 900, y: 560 },
      zones: [{ k: 'mound', x: 430, y: 690, r: 100, f: 240 }, { k: 'mound', x: 1370, y: 690, r: 100, f: 240 }],
      solids: [{ x: 900, y: 320, r: 58, mat: 'rock' }, { x: 640, y: 700, r: 38, mat: 'rock' }, { x: 1160, y: 700, r: 38, mat: 'rock' }, { x: 610, y: 200, r: 34, mat: 'rock' }, { x: 1190, y: 200, r: 34, mat: 'rock' }, { x: 900, y: 820, r: 44, mat: 'rock' }] },
    { env: 'sand', name: 'Castle Siege', outline: box, starts: [[250, 700], [1550, 700]], hole: { x: 900, y: 330 },
      zones: [{ k: 'sand', x: 600, y: 330, rx: 140, ry: 95 }, { k: 'sand', x: 1200, y: 330, rx: 140, ry: 95 }, { k: 'mound', x: 900, y: 700, r: 145, f: 240 }],
      solids: [{ x: 900, y: 700, r: 48, mat: 'sandcastle' }, { x: 710, y: 520, r: 38, mat: 'sandcastle' }, { x: 1090, y: 520, r: 38, mat: 'sandcastle' }, { x: 330, y: 400, r: 42, mat: 'sandcastle' }, { x: 1470, y: 400, r: 42, mat: 'sandcastle' }, { x: 560, y: 840, x2: 560, y2: 950, r: 14, mat: 'wood' }, { x: 1240, y: 840, x2: 1240, y2: 950, r: 14, mat: 'wood' }] },
    { env: 'yard', name: 'Toadstool Tilt', outline: [[60, 60], [1560, 60], [1740, 240], [1740, 770], [1560, 950], [60, 950]], starts: [[430, 300], [430, 710]], hole: { x: 1210, y: 505 },
      zones: [{ k: 'slope', x: 560, y: 60, w: 320, h: 890, ax: 100, ay: 0 }, { k: 'weeds', x: 1500, y: 230, rx: 100, ry: 65 }, { k: 'weeds', x: 1500, y: 780, rx: 100, ry: 65 }],
      solids: [{ x: 60, y: 505, x2: 560, y2: 505, r: 15, mat: 'stick' }, { x: 1150, y: 270, r: 34, mat: 'mushroom' }, { x: 1150, y: 740, r: 34, mat: 'mushroom' }, { x: 250, y: 330, x2: 310, y2: 220, r: 14, mat: 'stick' }, { x: 250, y: 680, x2: 310, y2: 790, r: 14, mat: 'stick' }] },
    { env: 'toys', name: 'Toy Fortress', outline: [[60, 60], [1740, 60], [1740, 950], [60, 950]], starts: [[250, 330], [1550, 330]], hole: { x: 900, y: 480 },
      zones: [{ k: 'slope', x: 622, y: 330, w: 110, h: 180, ax: 220, ay: 0 }, { k: 'slope', x: 1068, y: 330, w: 110, h: 180, ax: -220, ay: 0 }],
      solids: [{ x: 600, y: 240, w: 44, h: 180, mat: 'block' }, { x: 600, y: 625, w: 44, h: 230, mat: 'block' }, { x: 1200, y: 240, w: 44, h: 180, mat: 'block' }, { x: 1200, y: 625, w: 44, h: 230, mat: 'block' }, { x: 900, y: 270, w: 70, h: 70, a: Math.PI / 4, mat: 'block' }, { x: 400, y: 620, w: 74, h: 74, a: .4, mat: 'block' }, { x: 1400, y: 620, w: 74, h: 74, a: -.4, mat: 'block' }],
      tubes: [{ color: 'red', a: { x: 800, y: 892, dir: Math.PI }, b: { x: 1000, y: 892, dir: 0 } }] },
    { env: 'site', name: 'The Dig', outline: box, starts: [[240, 740], [1560, 740]], hole: { x: 900, y: 505 },
      zones: [{ k: 'slope', x: 760, y: 60, w: 280, h: 130, ax: 0, ay: 130 }],
      solids: [{ x: 900, y: 300, w: 260, h: 30, mat: 'steel' }, { x: 900, y: 715, w: 260, h: 30, mat: 'steel' }, { x: 430, y: 540, w: 30, h: 190, mat: 'steel' }, { x: 1370, y: 540, w: 30, h: 190, mat: 'steel' }, { x: 650, y: 505, w: 32, h: 150, mat: 'gate', move: 'slide', dx: 0, dy: 150, period: 5, phase: 0 }, { x: 1150, y: 505, w: 32, h: 150, mat: 'gate', move: 'slide', dx: 0, dy: 150, period: 5, phase: 0 }, { x: 430, y: 240, r: 36, mat: 'tire' }, { x: 1370, y: 240, r: 36, mat: 'tire' }] }
  ];
  MP.ARENAS.forEach((a, i) => Object.assign(a, { n: 31 + i, size, power: 1.15, holeR: 54, friction: MP.ENVS[a.env].friction, target: [-9e3, 0], zones: a.zones || [] }));

  /* The rivals, in the order you meet them. They play by the same rules on the same table; only the thinking differs.
     err: how shaky the hand is. tries: how many shots they picture first. steady: how often they double-check the best ones.
     hit, plan, safe: how much they care about contact, about setting up the next shot, and about not leaving you a chance.
     bank: fondness for bouncing off walls. soft: fondness for gentle shots (below zero means they like to whack it). */
  MP.RIVALS = [
    { env: 'dirt', marble: 'anthill', style: 'Hits hard. Thinks later.', err: .06, tries: 16, steady: 0, hit: 1.6, plan: .1, safe: 0, bank: 0, soft: -9 },
    { env: 'sand', marble: 'crabcake', style: 'Loves a sideways bank shot.', err: .042, tries: 40, steady: 1, hit: 1, plan: .4, safe: .3, bank: 9, soft: 0 },
    { env: 'yard', marble: 'snailmail', style: 'Careful. Hides, then waits.', err: .032, tries: 54, steady: 1, hit: 1, plan: .7, safe: .8, bank: 0, soft: 2 },
    { env: 'toys', marble: 'duckie', style: 'Goes for glory every time.', err: .02, tries: 90, steady: 2, hit: 1, plan: 1.3, safe: .3, bank: 3, soft: -2 },
    { env: 'site', marble: 'hardhat', style: 'Plans ahead. Rarely slips.', err: .006, tries: 180, steady: 5, hit: 1, plan: 1.2, safe: .8, bank: 0, soft: 1 }
  ];

  class Duel {
    // first: 0 or 1, whoever won the toss. toss: seconds to show it
    constructor(arena, first, toss) {
      this.course = arena; const w = this.world = new MP.World(arena);
      this.players = arena.starts.map(([x, y], i) => w.add({ owner: i + 1, x, y }));
      this.scores = [0, 0]; this.turn = first; this.state = toss ? 'toss' : 'aim'; this.until = toss || 0; this.shots = 0; this.dry = 0; this.streak = 0; this.shotAt = 0; this.hit = false; this.listener = null; this.listen();
    }
    listen() {
      const [a, b] = this.players;
      this.world.onEvent = (type, d) => {
        if (this.listener) this.listener(type, d);
        // However often the marbles touch in one shot, it only counts once
        if (type === 'knock' && this.state === 'roll' && !this.hit) { this.hit = true; this.tell('hit', d); }
        if (type === 'wall' && !this.hit && d.m === this.shooter) this.banks++;
        // The first marble down settles the point
        if (type === 'sink' && (this.state === 'roll' || this.state === 'aim')) {
          const to = d.m === a ? 1 : 0; this.scores[to]++; this.fell = 1 - to; this.own = d.m === this.shooter; this.state = this.scores[to] >= GOAL ? 'won' : 'point'; this.until = this.world.t + 1.9; if (this.state === 'won') this.winner = to;
          this.tell('point', { to, own: this.own, won: this.state === 'won' });
        }
      };
    }
    tell(type, d) { if (this.listener) this.listener(type, d); }
    get shooter() { return this.players[this.turn]; }
    get target() { return this.players[1 - this.turn]; }
    get ready() { return this.state === 'aim' && this.world.settled; }
    preview(angle, power, reach) { return MP.preview(this.world, this.turn, angle, power, reach); }
    shoot(angle, power) {
      if (!this.ready) return false;
      this.safe = this.players.map(m => [m.x, m.y]); this.state = 'roll'; this.hit = false; this.banks = 0; this.shots++; this.dry++; this.streak++; this.shotAt = this.world.t; this.world.shoot(this.shooter, angle, power); return true;
    }
    reset(near) {
      const h = this.course.hole, k = this.near = near ? Math.min(.6, (this.near || 0) + .3) : 0;
      this.players.forEach((m, i) => { const [x, y] = this.course.starts[i]; m.state = 'out'; this.world.place(m, x + (h.x - x) * k, y + (h.y - y) * k); });
      this.dry = 0; this.streak = 0; this.state = 'aim'; }
    step(dt) {
      const w = this.world; w.step(dt);
      if (this.state === 'toss' && w.t >= this.until) { this.state = 'aim'; this.tell('turn', { first: true }); }
      if (this.state === 'point' && w.t >= this.until) { this.reset(); this.turn = this.fell; this.tell('turn', { round: true }); }   // whoever lost the point starts
      if (this.state !== 'roll') return;
      const lost = this.players.some(m => m.state === 'out' && w.t - m.at < .6);
      if (!w.settled || lost) { if (w.t - this.shotAt < 14 || this.players.some(m => m.state === 'tube')) return; for (const m of this.players) m.vx = m.vy = 0; }   // rocking for ever: call it stopped
      this.players.forEach((m, i) => { if (m.state === 'out') { w.place(m, ...this.safe[i]); this.tell('back', { m }); } });
      if (this.dry >= STALE) { this.reset(true); this.turn = 1 - this.turn; this.tell('turn', { stale: true }); return; }
      const again = this.hit && this.streak < SHOTS, capped = this.hit && !again; if (!again) { this.turn = 1 - this.turn; this.streak = 0; }
      this.state = 'aim'; this.tell('turn', { again, capped });
    }
    fork() { const f = Object.create(Duel.prototype); Object.assign(f, this); f.world = this.world.fork(); f.players = f.world.marbles; f.scores = this.scores.slice(); f.listener = null; f.listen(); return f; }
  }

  // ---------- The computer player ----------
  const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  function clear(w, a, b, skip) { const n = dist(a, b) / 24 | 0, h = w.course.hole; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (dist({ x, y }, a) < 46 || dist({ x, y }, b) < 60) continue; if (!w.isFree(x, y, 18, skip)) return false; } return true; }
  // Roughly how good a chance `a` has of knocking `b` into the hole next, 0 to 1
  function chance(w, a, b) {
    const h = w.course.hole, d1 = dist(a, b), d2 = dist(b, h), cut = ((b.x - a.x) * (h.x - b.x) + (b.y - a.y) * (h.y - b.y)) / (d1 * d2 || 1);
    if (cut < .2) return 0; return Math.pow(cut, 1.5) * Math.exp(-d1 / 1200 - d2 / 800) * (clear(w, a, b, b) ? 1 : .15) * (clear(w, b, h, a) ? 1 : .15);
  }
  const LEAD = 1.9, shake = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  class Bot {
    constructor(game, rival) {
      this.game = game; this.rival = rival; this.done = []; this.fireAt = game.world.t + LEAD; this.shot = null;
      // Picture the table as it will be when the shot is played, so moving gates can be timed
      const now = this.now = game.fork(); if (game.world.live.length) for (let i = 0; i < LEAD / STEP; i++) now.step();
      const s = now.shooter, t = now.target, h = now.course.hole, d = dist(s, t), to = Math.atan2(t.y - s.y, t.x - s.x), wide = Math.asin(Math.min(1, 44 / Math.max(d, 45))), near = [], far = [];
      // Straight at the pocket: aim for the far side of their marble from the hole
      const q = dist(t, h) || 1, gx = t.x + (t.x - h.x) / q * 44, gy = t.y + (t.y - h.y) / q * 44, pocket = Math.atan2(gy - s.y, gx - s.x);
      for (const p of [.3, .45, .65, .9]) { near.push([pocket, p]); for (const o of [0, -.35, .35, -.7, .7]) near.push([to + wide * o, p]); }
      const turn = Math.random(); for (let i = 0; i < 60; i++) for (const p of [.18, .4, .65, 1]) far.push([(i + turn) / 60 * Math.PI * 2, p]);
      const take = (l, n) => { const o = []; while (l.length && o.length < n) o.push(l.splice(Math.random() * l.length | 0, 1)[0]); return o; };
      const n = take(near, rival.tries * (rival.bank > 5 ? .3 : .5)); this.list = n.concat(take(far, rival.tries - n.length));
    }
    // What a shot is worth to this rival, by playing it out on a copy
    value([angle, power]) {
      const f = this.now.fork(), me = f.turn, mine = f.players[me], other = f.players[1 - me], r = this.rival; f.state = 'aim'; if (!f.shoot(angle, power)) return -50;
      for (let i = 0; i < 1600 && f.state === 'roll'; i++) f.step(1 / 110);
      if (f.scores[me] > this.now.scores[me]) return 100 - power * 4;
      if (f.scores[1 - me] > this.now.scores[1 - me]) return -110;
      let v = -power * r.soft; if (f.hit) v += 12 * r.hit + (f.banks ? r.bank : 0);
      const w = f.world;
      if (f.turn === me) return v + 45 * r.plan * chance(w, mine, other);
      // Their go next: stay out of line with the hole, and away from its edge
      const edge = Math.max(0, 1 - (dist(mine, w.course.hole) - 80) / 220); return v - r.safe * (45 * chance(w, other, mine) + 12 * edge) + 8 * r.plan * chance(w, mine, other);
    }
    // Works for about `ms`, then gives the chosen shot, or null if it needs more time
    think(ms) {
      const end = Date.now() + ms, r = this.rival;
      while (this.list.length) { const s = this.list.pop(); this.done.push({ s, v: this.value(s) }); if (Date.now() >= end) return null; }
      if (!this.best) this.best = this.done.sort((a, b) => b.v - a.v).slice(0, r.steady ? 8 : 1).map(c => ({ s: c.s, sum: 0, n: 0 }));
      // Would it still work with a slightly wobbly hand?
      for (const c of this.best) while (c.n < r.steady) { c.sum += this.value([c.s[0] + shake() * r.err, c.s[1] * (1 + shake() * r.err * 2)]); c.n++; if (Date.now() >= end) return null; }
      const b = this.best.reduce((a, c) => c.sum > a.sum ? c : a).s;
      return { angle: b[0] + shake() * r.err, power: Math.max(.1, Math.min(1, b[1] * (1 + shake() * r.err * 2))) };
    }
  }
  Object.assign(MP, { Duel, Bot, DUEL_GOAL: GOAL, DUEL_SHOTS: SHOTS });
})(typeof window === 'undefined' ? globalThis : window);
