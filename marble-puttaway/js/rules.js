/* Stroke play: the rules of Marble Puttaway on top of the physics.
   The battle mode in duel.js is another class like this one: its own marbles in a World, listening to the same events. */
(function (root) {
  const MP = root.MP = root.MP || {};

  // The marble bag: pick one before each shot, like picking a golf club. after: courses finished before it unlocks.
  MP.TYPES = [
    { id: 'regular', name: 'Regular', after: 0, note: 'Good at everything', r: 22, mass: 1, top: 1, patch: 1, tilt: 1 },
    { id: 'peewee', name: 'Peewee', after: 4, note: 'Tiny and quick. Soft touch, fits tight gaps', r: 14, mass: .36, top: 1.15, patch: 1.15, tilt: 1 },
    { id: 'steely', name: 'Steely', after: 9, note: 'Solid metal. Ploughs through sand and weeds', r: 20, mass: 1.65, top: .92, patch: .25, tilt: .8 },
    { id: 'boulder', name: 'Boulder', after: 15, note: 'Big and heavy. Hard to miss, ignores slopes', r: 31, mass: 2.5, top: .78, patch: .8, tilt: .3 }
  ];
  const typeOf = id => MP.TYPES.find(t => t.id === id) || MP.TYPES[0];
  // Swap a resting marble for another type. It goes back to where the first one lay, nudged over if it needs more room.
  MP.setType = (world, m, id) => {
    const { r, mass, top, patch, tilt } = typeOf(id); if (!m.lie || m.x !== m.lie[2] || m.y !== m.lie[3]) m.lie = [m.x, m.y, 0, 0];
    Object.assign(m, { type: id, r, mass, top, patch, tilt }); const [x, y] = m.lie; if (world.isFree(x, y, r, m)) { m.x = x; m.y = y; } else world.place(m, x, y); m.lie = [x, y, m.x, m.y];
  };

  class StrokePlay {
    constructor(course) {
      this.course = course; this.world = new MP.World(course);
      this.shooter = this.world.add({ kind: 'shooter', owner: 1, x: course.shooter[0], y: course.shooter[1] });
      this.target = this.world.add({ kind: 'target', owner: 0, x: course.target[0], y: course.target[1] });
      this.strokes = 0; this.penalties = 0; this.state = 'aim'; this.shotAt = 0; this.listener = null;
      this.remember(); this.listen();
    }
    listen() {
      this.world.onEvent = (type, d) => {
        if (type === 'sink' && d.m === this.target) this.state = 'won';
        // Losing either marble costs one stroke
        if ((type === 'out' || (type === 'sink' && d.m === this.shooter)) && this.state !== 'won') { this.strokes++; this.penalties++; if (this.listener) this.listener('penalty', { m: d.m, how: d.how || 'hole' }); }
        if (this.listener) this.listener(type, d);
      };
    }
    remember() { this.safe = [this.shooter, this.target].map(m => [m.x, m.y]); }
    shoot(angle, power) {
      if (this.state !== 'aim') return false;
      this.remember(); this.strokes++; this.state = 'roll'; this.shotAt = this.world.t; this.world.shoot(this.shooter, angle, power); return true;
    }
    useType(id) { if (this.state !== 'aim') return false; MP.setType(this.world, this.shooter, id); return true; }
    // Both marbles back to the start for one stroke, so nobody can ever be stuck
    rerack() {
      if (this.state !== 'aim') return false;
      this.strokes++; this.penalties++; this.world.place(this.shooter, ...this.course.shooter); this.world.place(this.target, ...this.course.target); this.remember(); return true;
    }
    step(dt) {
      const w = this.world; w.step(dt);
      if (this.state !== 'roll') return;
      const lost = m => m.state === 'out' || m.state === 'sunk', busy = w.marbles.some(m => w.moving_(m) || (lost(m) && w.t - m.at < .7));
      if (busy && !(w.t - this.shotAt > 16 && !w.moving_(this.shooter) && !w.marbles.some(m => m.state === 'tube'))) return;
      [this.target, this.shooter].forEach(m => { if (lost(m)) { w.place(m, ...this.safe[m === this.shooter ? 0 : 1]); if (this.listener) this.listener('back', { m }); } });
      this.state = 'aim'; if (this.listener) this.listener('ready', {});
    }
    fork() {
      const f = Object.create(StrokePlay.prototype); Object.assign(f, this); f.world = this.world.fork(); f.listener = null;
      [f.shooter, f.target] = f.world.marbles; f.safe = this.safe.map(p => p.slice()); f.listen(); return f;
    }
    preview(angle, power, reach) { return MP.preview(this.world, 0, angle, power, reach); }
  }

  // Where marble number i will roll, up to `reach` or the first marble it hits, and which way that one goes
  MP.preview = (world, i, angle, power, reach) => {
    const w = world.fork(), s = w.marbles[i], pts = [[s.x, s.y]]; let left = reach, struck = null, stop = false;
    w.onEvent = (type, d) => { if (type === 'knock') { if (!struck) struck = d.a === s ? d.b : d.a; } else if (type !== 'wall') stop = true; };
    w.shoot(s, angle, power);
    for (let n = 0; n < 700 && left > 0 && !struck && !stop; n++) {
      const x = s.x, y = s.y; w.step(); left -= Math.hypot(s.x - x, s.y - y); if (n % 4 === 3) pts.push([s.x, s.y]);
      if (!w.moving_(s)) break;
    }
    if (!stop) pts.push([s.x, s.y]);
    let push = null; if (struck) { const v = Math.hypot(struck.vx, struck.vy); if (v > 1) push = { x: struck.x, y: struck.y, dx: struck.vx / v, dy: struck.vy / v, v }; }
    return { pts, push };
  };

  // Three stars at par or better, two within two strokes of it, one for finishing
  MP.starsFor = (strokes, par) => strokes <= par ? 3 : strokes <= par + 2 ? 2 : 1;
  MP.StrokePlay = StrokePlay;
})(typeof window === 'undefined' ? globalThis : window);
