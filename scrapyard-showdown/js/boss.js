/* Boss fights. No graphics in here, like sim.js. A boss is a vehicle with v.boss set and a brain
   that moves between states; the view reads brain.state to draw warnings.

   Every boss trundles after you (stalk), picks one of its moves, then rests. moves() lists what it
   may pick; repeat an entry to make it likelier. The shared states:

     wind -> charge     a straight rush. Swerve late; if it hits something solid it is dazed
     crouch -> leap     lands on the marked spot and sends out a shockwave you can jump
     spit               tossed tires
     suck -> chomp      drags you in. Get clear and it chokes, which dazes it
     dig -> erupt       tunnels after you and bursts out of the marked spot. Dazed if it misses
     rain               junk falls on marked spots
     spin               hammers everything close by
     call               brings in two henchmen, who shield their boss until they are wrecked

   Weak spot: always the tail. Dazed bosses take extra. To add a boss: an entry here, a hidden
   chassis in data/parts.js, a model in models.js, and a prize part. */
(function (root) {
  const SS = root.SS;
  const { clamp, wrap, dist, damp } = SS;

  SS.BOSSES = {
    // Arrays hold one value per phase. armor is [tail, nose, side, multiplier while dazed].
    betty: {
      name: 'Big Betty', title: 'Monster truck with a temper', level: 1, part: 'quake', arena: 'rusty', start: [8, 24, Math.PI], you: [-14, -14, 0.5],
      load: { chassis: 'betty', front: 'none', engine: 'bigblock', paint: 'pink' }, armor: [3.2, 0.25, 0.7, 1.6],
      text: 'Charges, leaps and lobs tires. Bait her into a wall.', hint: 'Bait her into a wall, then hit the glowing tank on her tail!',
      spot: 'tank', cry: ['Betty is getting cross!', 'Betty is FURIOUS!'], dazed: 'DAZED! Hit the tank!', busted: 'Betty is busted!', lost: 'Flattened by Betty!',
      tip: 'Watch for the red warnings, then go for the tank on her tail.',
      stalk: [2.6, 1.9, 1.3], wind: [1.25, 1.05, 0.85], speed: [30, 33, 36], crouch: [0.95, 0.85, 0.7], tires: [0, 4, 6], daze: [4.2, 3.8, 3.4], rest: [1.3, 1.3, 0.8],
      unstick: 'crouch', roar: 'crouch',
      moves: (b, d) => ['wind', 'wind', 'crouch', ...(d < 14 ? ['crouch', 'crouch'] : []), ...(b.phase > 1 && d > 10 ? ['spit', 'spit'] : [])],
    },
    compactor: {
      name: 'The Compactor', title: 'Eats cars. Burps cubes', level: 2, part: 'vac', arena: 'works', start: [30, 30, -2.4], you: [-30, -34, 0.7],
      load: { chassis: 'compactor', front: 'none', wheels: 'tracks', paint: 'yellow' }, armor: [2.7, 0.25, 0.65, 2.6],
      text: 'Slow and nearly armoured shut. Escape its suction and it chokes.', hint: 'Drive out of the suction and it chokes. Then hit the furnace on its back!',
      spot: 'furnace', cry: ['The Compactor is still hungry!', 'The Compactor wants SECONDS!'], dazed: 'CHOKING! Hit the furnace!', busted: 'The Compactor is crushed!', lost: 'You are now a cube!',
      tip: 'Floor it away when it starts to suck, then race round to the furnace.',
      stalk: [2.2, 1.7, 1.2], suck: [2.1, 2.3, 2.5], pull: [6.5, 8, 9.5], tires: [2, 4, 5], drops: [3, 4, 6], daze: [5.2, 4.8, 4.4], rest: [1.4, 1.1, 0.9],
      unstick: 'back', roar: 'rain',
      moves: (b, d) => [...(d < 27 ? ['suck', 'suck', 'suck'] : ['spit']), 'spit', 'rain'],
    },
    sergeant: {
      name: 'Drill Sergeant', title: 'Tunnels first, shouts later', level: 3, part: 'dig', arena: 'frost', start: [36, -2, -Math.PI / 2], you: [-24, 4, Math.PI / 2],
      load: { chassis: 'sergeant', front: 'none', wheels: 'tracks', paint: 'green' }, armor: [2.9, 0.2, 0.65, 1.7],
      text: 'Burrows under the ice and bursts out beneath you.', hint: 'Keep moving when it digs. If it bursts out and misses, hit the exhaust!',
      spot: 'exhaust', cry: ['Drop and give me TWENTY!', 'That is an ORDER!'], dazed: 'STUCK! Hit the exhaust!', busted: 'Dismissed, Sergeant!', lost: 'Drilled into the ground!',
      tip: 'Never stop while it is underground. Leave the red circle, then turn back and strike.',
      stalk: [2.2, 1.6, 1.1], wind: [1.2, 1, 0.8], speed: [29, 32, 35], under: [2.4, 2.1, 1.8], drops: [3, 5, 7], daze: [3.8, 3.4, 3], rest: [1.3, 1.1, 0.8],
      unstick: 'dig', roar: 'dig',
      moves: (b, d) => ['dig', 'dig', 'wind', 'rain'],
    },
    junkking: {
      name: 'The Junk King', title: 'Ruler of everything you threw away', level: 4, part: 'decree', arena: 'neon', start: [0, 25, Math.PI], you: [0, -26, 0],
      load: { chassis: 'junkking', front: 'none', wheels: 'giant', paint: 'purple' }, armor: [2.8, 0.35, 0.8, 1.6],
      text: 'Rains junk, swings a hammer and hides behind henchmen.', hint: 'Dodge the falling junk, and wreck his henchmen to drop his shield!',
      spot: 'throne', cry: ['Guards! SEIZE that jalopy!', 'Off with your bumpers!'], dazed: 'DAZED! Hit the throne!', busted: 'The King is scrapped!', lost: 'Banished by the King!',
      tip: 'His shield only holds while a henchman is rolling. Wreck them first.',
      stalk: [2.4, 1.9, 1.4], wind: [1.3, 1.15, 0.95], speed: [28, 30, 33], crouch: [1, 0.9, 0.75], drops: [4, 6, 8], daze: [4, 3.7, 3.4], rest: [1.3, 1.1, 0.8], men: [0, 1, 2],
      unstick: 'crouch', roar: 'call',
      moves: (b, d) => [...(d < 14 ? ['spin', 'spin'] : ['rain', 'rain']), 'wind', ...(b.phase === 3 ? ['crouch'] : [])],
    },
  };

  /* Henchmen still rolling, who keep their boss shielded. */
  SS.henchmen = sim => sim.vehicles.filter(v => v.minion && v.alive).length;

  /* How much of a hit gets through, by direction. Returns [multiplier, was it the weak spot]. */
  SS.bossArmor = (sim, v, by, how) => {
    if (how === 'wall' || how === 'landing' || how === 'flip') return [0, false];
    if (how === 'bonk' || !by) return [1, false];
    const [tail, nose, side, open] = SS.BOSSES[v.bossId].armor;
    const facing = Math.cos(wrap(Math.atan2(by.x - v.x, by.z - v.z) - v.h));
    const weak = facing < -0.55, dazed = v.brain.state === 'daze';
    return [(weak ? tail : facing > 0.6 ? nose : side) * (dazed ? open : 1) * (how === 'ram' ? 1.9 : 1) * (SS.henchmen(sim) ? 0.25 : 1), weak];
  };

  SS.newBrain = () => ({ state: 'stalk', t: 0, phase: 1, last: '', stuck: 0, chain: 0, dir: 0, tx: 0, tz: 0, shots: 0, late: null });

  SS.thinkBoss = (sim, v, dt) => {
    const b = v.brain, B = SS.BOSSES[v.bossId], me = sim.player, p = b.phase - 1, inp = v.input;
    const lim = sim.arena.half - 6;
    const go = state => { b.state = state; b.t = 0; b.shots = 0; sim.emit('boss', { id: v.id, state, x: v.x, y: v.y, z: v.z }); };
    const stop = rate => { v.vx = damp(v.vx, 0, rate, dt); v.vz = damp(v.vz, 0, rate, dt); };
    const face = (x, z, rate) => { v.h = wrap(v.h + clamp(wrap(Math.atan2(x - v.x, z - v.z) - v.h), -rate * dt, rate * dt)); v.w = 0; };
    const wave = () => {
      sim.waves.push({ id: sim.nextId++, x: v.x, z: v.z, y: v.y, r: 3, max: 17, hit: false });
      sim.emit('slam', { id: v.id, x: v.x, y: v.y, z: v.z });
    };
    inp.steer = inp.throttle = 0; inp.brake = false;
    b.t += dt;
    if (!me.alive) { v.buried = false; stop(2); if (b.state !== 'gloat') go('gloat'); v.h = wrap(v.h + dt * 1.5); return; }

    const phase = v.hp > v.maxHp * 0.66 ? 1 : v.hp > v.maxHp * 0.33 ? 2 : 3;
    if (phase > b.phase && !['leap', 'charge', 'dig', 'erupt'].includes(b.state)) { b.phase = phase; go('roar'); return; }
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
        if (b.stuck > 1.3) { b.stuck = 0; b.last = B.unstick; go(B.unstick); break; }
        if (b.t > B.stalk[p]) {
          const list = B.moves(b, d), fresh = list.filter(a => a !== b.last), from = fresh.length ? fresh : list;
          b.last = from[(sim.rand() * from.length) | 0]; b.chain = b.phase === 3 ? 1 : 0;
          go(b.last);
        }
        break;
      }
      case 'back': inp.throttle = -1; inp.steer = 0.8; if (b.t > 1.3) go('stalk'); break;
      case 'wind': {
        stop(6);
        const time = b.chainNow ? 0.6 : B.wind[p];
        // Aims while revving, then locks on just before the rush: that is the moment to swerve.
        if (b.t < time - 0.38) face(me.x + me.vx * 0.35, me.z + me.vz * 0.35, 3.2);
        b.dir = v.h;
        if (b.t > time) { b.chainNow = false; go('charge'); }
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
          wave();
          if (b.phase === 3) b.late = 0.5;
          if (d < v.r + 3 && me.y - sim.height(me.x, me.z) < 2) { sim.damage(me, 45, v, 'slam'); sim.launch(me, 8, 4); }
          go('rest');
        }
        break;
      case 'spit':
        stop(5);
        face(me.x, me.z, 2.4);
        if (b.t > 0.6 + b.shots * 0.2 && b.shots < B.tires[p]) {
          const T = clamp(d / 24, 0.7, 1.6), side = b.shots % 2 ? 1 : -1;
          // Odd shots lead the player, even ones land where they are now.
          const lead = b.shots % 2 ? T * 0.8 : 0, sx = v.x + Math.cos(v.h) * 2 * side, sz = v.z - Math.sin(v.h) * 2 * side, sy = v.y + 6;
          const aim = (sim.rand() - 0.5) * 4;
          sim.tires.push({ id: sim.nextId++, x: sx, y: sy, z: sz, vx: (me.x + me.vx * lead + aim - sx) / T, vz: (me.z + me.vz * lead - aim - sz) / T, vy: (0.8 - sy + 12 * T * T) / T, life: 4 });
          b.shots++;
          sim.emit('spit', { id: v.id, x: sx, y: sy, z: sz });
        }
        if (b.t > 0.9 + B.tires[p] * 0.2) go('stalk');
        break;
      case 'suck': {
        stop(6);
        face(me.x, me.z, b.t < 0.6 ? 2.6 : 1.1);
        const mx = v.x + Math.sin(v.h) * 5, mz = v.z + Math.cos(v.h) * 5, md = dist(mx, mz, me.x, me.z) || 1;
        if (b.t > 0.9 && md < 30) { me.vx += (mx - me.x) / md * B.pull[p] * dt; me.vz += (mz - me.z) / md * B.pull[p] * dt; }
        if (b.t > 0.6 + B.suck[p] || (b.t > 1.7 && md < 4.5)) {
          const caught = md < 6.5 && Math.abs(me.y - v.y) < 3;
          sim.emit('chomp', { id: v.id, x: mx, y: v.y + 1.5, z: mz, hit: caught });
          if (caught) {
            sim.damage(me, 34, v, 'chomp');
            me.vx = Math.sin(v.h) * 20; me.vz = Math.cos(v.h) * 20; sim.launch(me, 8, 3);
            go('rest');
          } else { go('daze'); sim.emit('bonk', { id: v.id, how: 'choke', x: mx, y: v.y + 2, z: mz }); }
        }
        break;
      }
      case 'dig': {
        if (b.t < 0.7) { stop(6); v.h = wrap(v.h + dt * 9); break; }
        v.buried = true;
        const run = 11 + b.phase * 2;
        v.h = Math.atan2(me.x - v.x, me.z - v.z); v.w = 0;
        v.vx = Math.sin(v.h) * run; v.vz = Math.cos(v.h) * run;
        if (b.t > 0.7 + B.under[p] || (b.t > 1.4 && d < 4)) {
          b.tx = clamp(me.x + me.vx * 0.3, -lim, lim); b.tz = clamp(me.z + me.vz * 0.3, -lim, lim);
          go('erupt');
          sim.arsenal.mark({ x: b.tx, z: b.tz, r: 6.5, life: 0.95, dmg: 36, up: 9, by: v, kind: 'burst', done: hit => { b.hit = hit; } });
        }
        break;
      }
      case 'erupt': {
        const left = Math.max(dt, 0.95 - b.t);
        v.vx = (b.tx - v.x) / left; v.vz = (b.tz - v.z) / left;
        if (b.t > 0.95) {
          v.buried = false; v.vx = v.vz = 0; v.vy = 8; v.grounded = false; v.y += 0.1;
          v.h = Math.atan2(me.x - v.x, me.z - v.z);
          sim.emit('slam', { id: v.id, x: v.x, y: v.y, z: v.z });
          if (b.hit) go('rest'); else { go('daze'); sim.emit('bonk', { id: v.id, how: 'stuck', x: v.x, y: v.y + 2, z: v.z }); }
        }
        break;
      }
      case 'rain':
        stop(5);
        face(me.x, me.z, 2);
        if (b.t > 0.4 + b.shots * 0.22 && b.shots < B.drops[p]) {
          // The first lands where you are heading; the rest close off the ways round it.
          const lead = b.shots === 0 ? 1.1 : 0.4 + sim.rand() * 1.2, wide = b.shots === 0 ? 0 : 9;
          sim.arsenal.mark({ x: clamp(me.x + me.vx * lead + (sim.rand() - 0.5) * 2 * wide, -lim, lim), z: clamp(me.z + me.vz * lead + (sim.rand() - 0.5) * 2 * wide, -lim, lim),
            r: 4.2, life: 1.25, dmg: 24, up: 6, by: v, kind: 'junk' });
          b.shots++;
          sim.emit('lob', { id: v.id, x: v.x, y: v.y + 6, z: v.z });
        }
        if (b.t > 0.7 + B.drops[p] * 0.22) go('stalk');
        break;
      case 'spin':
        stop(5);
        if (!b.shots) { b.shots = 1; sim.arsenal.mark({ x: v.x, z: v.z, r: 12, life: 0.95, dmg: 40, up: 8, by: v, kind: 'spin', flat: true }); }
        if (b.t > 0.6) v.h = wrap(v.h + dt * 11);
        if (b.t > 1.25) go('rest');
        break;
      case 'call':
        stop(5);
        if (b.t > 0.7 && !b.shots) { b.shots = 1; for (let i = 0; i < B.men[p]; i++) sim.addMinion(i, v); }
        if (b.t > 1.4) go('stalk');
        break;
      case 'rest': stop(4); if (b.t > B.rest[p]) go('stalk'); break;
      case 'daze': stop(3); if (b.t > B.daze[p]) go('stalk'); break;
      case 'roar': stop(5); if (b.t > 1.2) { b.last = B.roar; go(B.roar); } break;
      default: go('stalk');
    }
    if (b.late !== null && (b.late -= dt) <= 0) { b.late = null; wave(); }
  };

  /* Shockwaves and tossed tires. */
  SS.stepBoss = (sim, dt) => {
    const me = sim.player, v = sim.boss;
    for (let i = sim.waves.length - 1; i >= 0; i--) {
      const w = sim.waves[i], before = w.r;
      w.r += 21 * dt;
      const d = dist(me.x, me.z, w.x, w.z);
      if (!w.hit && me.alive && !me.buried && d > before - 1.2 && d < w.r + 0.6) {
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
      if (!gone && me.alive && !me.buried && Math.abs(t.y - me.y - 1) < 2.2 && dist(t.x, t.z, me.x, me.z) < me.r + 1.5) {
        sim.damage(me, 17, v, 'tire');
        me.vx += t.vx * 0.3; me.vz += t.vz * 0.3;
        sim.emit('punch', { x: t.x, y: t.y, z: t.z, power: 0.6, id: me.id, by: v.id });
        gone = true;
      }
      if (gone) sim.tires.splice(i, 1);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
