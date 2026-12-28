/* Boss fights. No graphics in here, like sim.js. A boss is a vehicle with v.boss set and a brain
   that moves between states; the view reads brain.state to draw warnings.

   Big Betty   stalk -> wind -> charge        dodge sideways; hitting something solid (or oil) dazes her
                     -> crouch -> leap        get off the marked spot, then jump the shockwave or outrun it
                     -> spit                  tossed tires, from phase 2
   Her nose is armoured. Her fuel tank at the back takes big damage, more while she is dazed. */
(function (root) {
  const SS = root.SS;
  const { clamp, wrap, dist, damp } = SS;

  const BETTY = {
    name: 'Big Betty', part: 'quake',
    load: { chassis: 'betty', engine: 'bigblock', paint: 'pink' },
    hint: 'Bait her into a wall, then hit the glowing tank on her tail!',
    // One value per phase.
    stalk: [2.6, 1.9, 1.3], wind: [1.25, 1.05, 0.85], speed: [30, 33, 36], crouch: [0.95, 0.85, 0.7], tires: [0, 4, 6], daze: [4.2, 3.8, 3.4],
  };
  SS.BOSSES = { betty: BETTY };

  /* How much of a hit gets through, by direction. Returns [multiplier, was it the weak spot]. */
  SS.bossArmor = (v, by, how) => {
    if (how === 'wall' || how === 'landing' || how === 'flip') return [0, false];
    if (how === 'bonk' || !by) return [1, false];
    const facing = Math.cos(wrap(Math.atan2(by.x - v.x, by.z - v.z) - v.h));
    const weak = facing < -0.55, dazed = v.brain.state === 'daze';
    return [(weak ? 3.2 : facing > 0.6 ? 0.25 : 0.7) * (dazed ? 1.6 : 1) * (how === 'ram' ? 1.9 : 1), weak];
  };

  SS.newBrain = () => ({ state: 'stalk', t: 0, phase: 1, last: '', stuck: 0, chain: 0, dir: 0, tx: 0, tz: 0, shots: 0, late: null });

  SS.thinkBoss = (sim, v, dt) => {
    const b = v.brain, B = BETTY, me = sim.player, p = b.phase - 1, inp = v.input;
    const go = state => { b.state = state; b.t = 0; sim.emit('boss', { id: v.id, state, x: v.x, y: v.y, z: v.z }); };
    const stop = rate => { v.vx = damp(v.vx, 0, rate, dt); v.vz = damp(v.vz, 0, rate, dt); };
    const face = (x, z, rate) => { v.h = wrap(v.h + clamp(wrap(Math.atan2(x - v.x, z - v.z) - v.h), -rate * dt, rate * dt)); v.w = 0; };
    inp.steer = inp.throttle = 0; inp.brake = false;
    b.t += dt;
    if (!me.alive) { stop(2); if (b.state !== 'gloat') go('gloat'); v.h = wrap(v.h + dt * 1.5); return; }

    const phase = v.hp > v.maxHp * 0.66 ? 1 : v.hp > v.maxHp * 0.33 ? 2 : 3;
    if (phase > b.phase && b.state !== 'leap' && b.state !== 'charge') { b.phase = phase; go('roar'); return; }
    const d = dist(v.x, v.z, me.x, me.z);

    switch (b.state) {
      case 'stalk': {
        // Trundle toward the player, leaning around scenery.
        let want = Math.atan2(me.x - v.x, me.z - v.z);
        const open = a => !SS.blocked(sim, v, v.x + Math.sin(a) * 9, v.z + Math.cos(a) * 9);
        for (let k = 0; k <= 6; k++) { if (open(want + k * 0.4)) { want += k * 0.4; break; } if (open(want - k * 0.4)) { want -= k * 0.4; break; } }
        const off = wrap(want - v.h);
        inp.steer = clamp(-off * 2, -1, 1);
        inp.throttle = Math.abs(off) > 1.4 ? 0.45 : 1;
        b.stuck = v.speed < 1.5 ? b.stuck + dt : 0;
        if (!v.grounded) break;
        if (b.stuck > 1.3) { b.stuck = 0; b.last = 'crouch'; go('crouch'); break; }
        if (b.t > B.stalk[p]) {
          const list = ['wind', 'wind', 'crouch'];
          if (d < 14) list.push('crouch', 'crouch');
          if (b.phase > 1 && d > 10) list.push('spit', 'spit');
          const fresh = list.filter(a => a !== b.last), next = fresh[(sim.rand() * fresh.length) | 0];
          b.last = next; b.chain = b.phase === 3 ? 1 : 0; b.shots = 0;
          go(next);
        }
        break;
      }
      case 'wind': {
        stop(6);
        const time = b.chainNow ? 0.6 : B.wind[p];
        // Aims while revving, then locks on just before she goes: that is the moment to swerve.
        if (b.t < time - 0.38) face(me.x + me.vx * 0.35, me.z + me.vz * 0.35, 3.2);
        b.dir = v.h;
        if (b.t > time) { b.chainNow = false; b.ran = 0; go('charge'); }
        break;
      }
      case 'charge': {
        const top = B.speed[p], target = Math.min(top, 12 + b.t * 60);
        if (v.t.oil > 0) { v.w = 6; go('daze'); sim.emit('bonk', { id: v.id, how: 'oil', x: v.x, y: v.y, z: v.z }); break; }
        if (b.t > 0.2 && v.vx * Math.sin(b.dir) + v.vz * Math.cos(b.dir) < target * 0.5) {
          const x = v.x + Math.sin(b.dir) * 5, z = v.z + Math.cos(b.dir) * 5;
          v.vx *= 0.2; v.vz *= 0.2;
          sim.damage(v, 45, me, 'bonk');
          go('daze'); sim.emit('bonk', { id: v.id, how: 'wall', x, y: v.y + 2, z });
          break;
        }
        v.h = b.dir; v.w = 0;
        v.vx = Math.sin(b.dir) * target; v.vz = Math.cos(b.dir) * target;
        if (b.t > 1.55) {
          if (b.chain > 0) { b.chain--; b.chainNow = true; go('wind'); } else go('rest');
        }
        break;
      }
      case 'crouch': {
        stop(6);
        const time = B.crouch[p];
        if (b.t < time - 0.25) {
          const lim = sim.arena.half - 6;
          const away = Math.min(1, 34 / (d || 1));
          b.tx = clamp(v.x + (me.x + me.vx * 0.5 - v.x) * away, -lim, lim); b.tz = clamp(v.z + (me.z + me.vz * 0.5 - v.z) * away, -lim, lim);
          face(b.tx, b.tz, 2.5);
        }
        if (b.t > time) {
          const air = 1.3;
          v.vy = 15.6; v.grounded = false; v.y += 0.1;
          v.vx = (b.tx - v.x) / air; v.vz = (b.tz - v.z) / air;
          go('leap');
        }
        break;
      }
      case 'leap':
        if (b.t > 0.4 && v.grounded) {
          v.vx *= 0.15; v.vz *= 0.15;
          sim.waves.push({ id: sim.nextId++, x: v.x, z: v.z, y: v.y, r: 3, max: 17, hit: false });
          if (b.phase === 3) b.late = 0.5;
          if (d < v.r + 3 && me.y - sim.height(me.x, me.z) < 2) { sim.damage(me, 45, v, 'slam'); sim.launch(me, 8, 4); }
          sim.emit('slam', { id: v.id, x: v.x, y: v.y, z: v.z });
          go('rest');
        }
        break;
      case 'spit':
        stop(5);
        face(me.x, me.z, 2.4);
        if (b.t > 0.6 + b.shots * 0.2 && b.shots < B.tires[p]) {
          const T = clamp(d / 24, 0.7, 1.6), side = b.shots % 2 ? 1 : -1;
          // Odd tires lead the player, even ones land where they are now.
          const lead = b.shots % 2 ? T * 0.8 : 0, sx = v.x + Math.cos(v.h) * 2 * side, sz = v.z - Math.sin(v.h) * 2 * side, sy = v.y + 6;
          const aim = (sim.rand() - 0.5) * 4;
          sim.tires.push({ id: sim.nextId++, x: sx, y: sy, z: sz, vx: (me.x + me.vx * lead + aim - sx) / T, vz: (me.z + me.vz * lead - aim - sz) / T, vy: (0.8 - sy + 12 * T * T) / T, life: 4 });
          b.shots++;
          sim.emit('spit', { id: v.id, x: sx, y: sy, z: sz });
        }
        if (b.t > 0.9 + B.tires[p] * 0.2) go('stalk');
        break;
      case 'rest': stop(4); if (b.t > (b.phase === 3 ? 0.8 : 1.3)) go('stalk'); break;
      case 'daze': stop(3); if (b.t > B.daze[p]) go('stalk'); break;
      case 'roar': stop(5); if (b.t > 1.2) { b.last = 'crouch'; go('crouch'); } break;
      default: go('stalk');
    }
    if (b.late !== null && (b.late -= dt) <= 0) {
      b.late = null;
      sim.waves.push({ id: sim.nextId++, x: v.x, z: v.z, y: v.y, r: 3, max: 17, hit: false });
      sim.emit('slam', { id: v.id, x: v.x, y: v.y, z: v.z });
    }
  };

  /* Shockwaves and tossed tires. */
  SS.stepBoss = (sim, dt) => {
    const me = sim.player, v = sim.boss;
    for (let i = sim.waves.length - 1; i >= 0; i--) {
      const w = sim.waves[i], before = w.r;
      w.r += 21 * dt;
      const d = dist(me.x, me.z, w.x, w.z);
      if (!w.hit && me.alive && d > before - 1.2 && d < w.r + 0.6) {
        // Off the ground? It rolls underneath.
        if (me.y - sim.height(me.x, me.z) < 0.6) {
          w.hit = true;
          sim.damage(me, 20, v, 'wave');
          me.vx += (me.x - w.x) / (d || 1) * 9; me.vz += (me.z - w.z) / (d || 1) * 9;
          sim.launch(me, 7, 1.5);
        }
      }
      if (w.r > w.max) sim.waves.splice(i, 1);
    }
    for (let i = sim.tires.length - 1; i >= 0; i--) {
      const t = sim.tires[i];
      t.life -= dt; t.vy -= 24 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt;
      const floor = sim.height(t.x, t.z) + 0.8;
      if (t.y < floor && t.vy < 0) { t.y = floor; t.vy = -t.vy * 0.55; t.vx *= 0.8; t.vz *= 0.8; sim.emit('land', { id: -1, x: t.x, y: t.y - 0.8, z: t.z, power: 0.3 }); }
      let gone = t.life <= 0 || Math.abs(t.x) > sim.arena.half || Math.abs(t.z) > sim.arena.half;
      if (!gone && me.alive && Math.abs(t.y - me.y - 1) < 2.2 && dist(t.x, t.z, me.x, me.z) < me.r + 1.5) {
        sim.damage(me, 17, v, 'tire');
        me.vx += t.vx * 0.3; me.vz += t.vz * 0.3;
        sim.emit('punch', { x: t.x, y: t.y, z: t.z, power: 0.6, id: me.id, by: v.id });
        gone = true;
      }
      if (gone) sim.tires.splice(i, 1);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
