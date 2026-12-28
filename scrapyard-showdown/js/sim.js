/* The match itself: driving, jumping, collisions, damage, weapons, pickups and rules.
   No graphics or sound in here. It records what happened in sim.events and the view and audio
   react, which also lets the whole match run in Node for testing (tools/simtest.js). */
(function (root) {
  const SS = root.SS;
  const { clamp, damp, wrap, dist, hyp } = SS;
  const G = 24;

  const PROP = {
    barrel: { r: 0.8, h: 1.6, mass: 70, scrap: 0.45 }, crate: { r: 0.9, h: 1.5, mass: 60, scrap: 0.55 },
    tires: { r: 0.95, h: 1.4, mass: 90, scrap: 0.25 }, cone: { r: 0.45, h: 1, mass: 10, scrap: 0.08 },
    potty: { r: 1.2, h: 3, mass: 240, scrap: 1 }, fence: { r: 1, h: 1.2, mass: 30, scrap: 0.1 },
    duck: { r: 1.3, h: 2.4, mass: 50, scrap: 1 }, snowman: { r: 1.1, h: 2.8, mass: 90, scrap: 0.6 },
    teddy: { r: 1.1, h: 2.4, mass: 30, scrap: 0.8 }, popcorn: { r: 1.2, h: 2.6, mass: 120, scrap: 0.8 }, fridge: { r: 0.95, h: 2.4, mass: 180, scrap: 0.8 },
  };
  SS.PROP = PROP;

  function terrain(arena) {
    const ramps = arena.ramps.map(r => ({ ...r, sx: Math.sin(r.rot), cz: Math.cos(r.rot) }));
    return (x, z) => {
      let h = 0;
      for (const m of arena.mounds) {
        if (x - m.x > m.r || m.x - x > m.r) continue;
        const d = hyp(x - m.x, z - m.z);
        if (d < m.r) h = Math.max(h, m.h * 0.5 * (1 + Math.cos(Math.PI * d / m.r)));
      }
      for (const r of ramps) {
        const dx = x - r.x, dz = z - r.z, u = dx * r.sx + dz * r.cz, v = dx * r.cz - dz * r.sx;
        if (Math.abs(u) <= r.len / 2 && Math.abs(v) <= r.wid / 2) h = Math.max(h, r.h * (u / r.len + 0.5));
      }
      return h;
    };
  }
  SS.terrain = terrain;

  /* Count timers down. Written out by name because this runs for every vehicle, every step.
     flip and air are handled where they are used. */
  function tick(t, dt) {
    if (t.boost > 0) t.boost = Math.max(0, t.boost - dt);
    if (t.super > 0) t.super = Math.max(0, t.super - dt);
    if (t.power > 0) t.power = Math.max(0, t.power - dt);
    if (t.shield > 0) t.shield = Math.max(0, t.shield - dt);
    if (t.spinF > 0) t.spinF = Math.max(0, t.spinF - dt);
    if (t.spinR > 0) t.spinR = Math.max(0, t.spinR - dt);
    if (t.magnet > 0) t.magnet = Math.max(0, t.magnet - dt);
    if (t.zap > 0) t.zap = Math.max(0, t.zap - dt);
    if (t.oil > 0) t.oil = Math.max(0, t.oil - dt);
    if (t.stomp > 0) t.stomp = Math.max(0, t.stomp - dt);
    if (t.glove > 0) t.glove = Math.max(0, t.glove - dt);
    if (t.gloveR > 0) t.gloveR = Math.max(0, t.gloveR - dt);
  }
  function cool(c, dt) {
    if (c.front > 0) c.front = Math.max(0, c.front - dt);
    if (c.rear > 0) c.rear = Math.max(0, c.rear - dt);
    if (c.ability > 0) c.ability = Math.max(0, c.ability - dt);
  }

  SS.createSim = opts => {
    const mode = SS.MODES[opts.mode || 'derby'];
    const bossId = mode.boss && (SS.BOSSES[opts.boss] ? opts.boss : mode.boss);
    const arenaId = SS.ARENAS[opts.arena] ? opts.arena : bossId ? SS.BOSSES[bossId].arena : 'rusty', arena = SS.ARENAS[arenaId];
    const diff = SS.DIFFICULTY[opts.difficulty || 'regular'];
    const rand = SS.rng(opts.seed || (Math.random() * 1e9) | 0);
    const height = terrain(arena);
    const rules = mode.rules ? SS.rules[mode.rules] : null;
    const sim = {
      rules, arena, arenaId, mode, diff, rand, height, time: 0, vehicles: [], props: [], pickups: [], balls: [], slicks: [], events: [],
      sweepers: arena.sweepers.map(s => ({ ...s, a: rand() * 6, px: 0, pz: 0 })), storm: null, over: false, player: null,
      pickupTimer: 3, nextId: 1, boss: null, bossId, waves: [], tires: [], marks: [], mines: [], bees: [], zone: null,
    };
    const emit = (type, data) => sim.events.push(Object.assign({ type }, data));

    sim.emit = emit;

    /* ---------- setup ---------- */
    function addVehicle(name, load, extra) {
      const loadout = SS.cleanLoadout(load), stats = SS.computeStats(loadout);
      const r = stats.wid / 2;
      const v = Object.assign({
        id: sim.vehicles.length, name, loadout, stats, x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, w: 0,
        pitch: 0, roll: 0, pv: 0, rv: 0, speed: 0, vf: 0, grounded: true, alive: true, hp: stats.hp, maxHp: stats.hp,
        r, offs: [stats.len / 2 - r * 0.85, 0, -(stats.len / 2 - r * 0.85)],
        input: { steer: 0, throttle: 0, brake: false, fire: false, fireRear: false, ability: false },
        cd: { front: 0, rear: 0, ability: 0 }, cdMax: { front: 1, rear: 1, ability: 1 },
        t: { burn: 0, zap: 0, flame: 0, vac: 0, dig: 0, boost: 0, super: 0, power: 0, shield: 0, spinF: 0, spinR: 0, magnet: 0, oil: 0, flip: 0, air: 0, stomp: 0, glove: 0, gloveR: 0 },
        score: { dealt: 0, kos: 0, bigHit: 0, airMax: 0, props: 0, scrap: 0, pickups: 0, points: 0 }, lastBy: null, lastT: -99, hitLock: {},
        isPlayer: false, ai: null, diedAt: 0,
      }, extra);
      sim.vehicles.push(v);
      return v;
    }

    const playerLoad = opts.loadout || SS.STARTER;
    const rivals = [];
    // A random bunch each time, leaving out whoever you are playing as.
    const cast = SS.DRIVERS.filter(d => opts.rivals ? opts.rivals.includes(d.id) : d.id !== playerLoad.driver);
    if (opts.rivals) rivals.push(...cast);
    else for (let i = 0; i < mode.rivals; i++) rivals.push(cast.splice((rand() * cast.length) | 0, 1)[0]);
    if (opts.player !== false) {
      const me = addVehicle(opts.name || 'You', playerLoad, { isPlayer: true });
      sim.player = me;
    } else {
      addVehicle('Spare', playerLoad, { ai: { style: 'rammer' } });
    }
    for (const d of rivals) {
      const load = { ...SS.STARTER, front: 'none', chassis: d.load.chassis, paint: d.load.paint, driver: d.id };
      for (const slot of diff.keep) if (d.load[slot]) load[slot] = d.load[slot];
      addVehicle(d.name, load, { who: d.id, ai: { style: mode.dummies ? 'dummy' : d.style } });
    }
    const start = rand() * Math.PI * 2;
    sim.vehicles.forEach((v, i) => {
      const a = start + i / sim.vehicles.length * Math.PI * 2;
      // Line up in a ring, shuffling in or out if there is scenery on the spot.
      const R = [40, 36, 44, 32, 28].find(d => !SS.blocked(sim, { r: 2.6, y: 0 }, Math.sin(a) * d, Math.cos(a) * d)) || 40;
      v.x = Math.sin(a) * R; v.z = Math.cos(a) * R; v.h = a + Math.PI; v.y = height(v.x, v.z);
      if (mode.dummies && !v.isPlayer) { v.x = -8 + i * 8; v.z = 14; }
    });
    if (mode.dummies && sim.player) { sim.player.x = 0; sim.player.z = -16; sim.player.h = 0; sim.player.y = height(0, -16); }

    if (mode.boss) {
      const B = SS.BOSSES[sim.bossId], v = sim.boss = addVehicle(B.name, B.load, { boss: true, team: 'boss', bossId: sim.bossId, ai: { style: 'boss' }, brain: SS.newBrain() });
      Object.assign(v.stats, { soft: 0, tippy: 0, softLanding: true });
      const [bx, bz, bh] = B.start, [mx, mz, mh] = B.you;
      Object.assign(v, { x: bx, z: bz, y: height(bx, bz), h: bh });
      if (sim.player) Object.assign(sim.player, { x: mx, z: mz, h: mh, y: height(mx, mz) });
    }

    /* A boss's helper: weaker than a real rival, and the same two come back each time. */
    sim.addMinion = (i, boss) => {
      let v = sim.vehicles.find(o => o.minion === i + 1);
      if (!v) {
        v = addVehicle(['Sir Dent', 'Lady Rust'][i], { chassis: ['cart', 'pickup'][i], front: ['glove', 'cannon'][i], driver: ['gary', 'mo'][i], paint: 'gold', ability: 'turbo' }, { minion: i + 1, team: 'boss', ai: { style: 'rammer' } });
        v.maxHp *= 0.35; v.stats.ram *= 0.5;
      } else for (const k in v.t) v.t[k] = 0;
      const a = boss.h + (i ? 1.8 : -1.8), lim = arena.half - 4;
      const x = clamp(boss.x + Math.sin(a) * 9, -lim, lim), z = clamp(boss.z + Math.cos(a) * 9, -lim, lim);
      Object.assign(v, { alive: true, hp: v.maxHp, x, z, y: height(x, z) + 6, h: boss.h, vx: 0, vy: 0, vz: 0, w: 0, roll: 0, pitch: 0, rv: 0, pv: 0, grounded: false });
      emit('revive', { id: v.id, x, y: v.y, z });
    };

    for (const [kind, x, z, n, spread] of arena.props) {
      for (let i = 0; i < n; i++) {
        const fence = kind === 'fence';
        const px = x + (fence ? (i - n / 2) * 2.1 : (rand() - 0.5) * 2 * spread);
        const pz = z + (fence ? 0 : (rand() - 0.5) * 2 * spread);
        sim.props.push({ id: sim.props.length, kind, x: px, z: pz, y: height(px, pz), rot: fence ? 0 : rand() * 6, gone: 0, ...PROP[kind] });
      }
    }

    /* ---------- damage ---------- */
    function damage(v, amount, by, how) {
      if (!v.alive || v.buried || amount <= 0 || (by && by !== v && by.team && by.team === v.team)) return 0;
      if (by && by !== v) {
        amount *= v.isPlayer ? diff.dealt : by.isPlayer ? diff.taken : 1;
        if (by.t.power > 0) amount *= 1.6;
      }
      let weak = false;
      if (v.boss) { const a = SS.bossArmor(sim, v, by, how); amount *= a[0]; weak = a[1]; if (!amount) return 0; }
      amount *= v.stats.def * (v.t.shield > 0 ? 0.35 : 1);
      const real = Math.min(v.hp, amount);
      v.hp -= amount;
      if (by && by !== v) { by.score.dealt += real; v.lastBy = by.id; v.lastT = sim.time; }
      emit('damage', { id: v.id, by: by ? by.id : -1, amount: real, how, weak, x: v.x, y: v.y + 1.4, z: v.z });
      if (v.hp <= 0) {
        v.hp = 0; v.alive = false; v.diedAt = sim.time;
        const killer = by && by !== v ? by : sim.time - v.lastT < 6 ? sim.vehicles[v.lastBy] : null;
        if (killer) { killer.score.kos++; }
        if (rules && rules.ko) rules.ko(sim, v);
        v.vy = 7; v.grounded = false; v.rv = (rand() - 0.5) * 5;
        emit('ko', { id: v.id, by: killer ? killer.id : -1, x: v.x, y: v.y, z: v.z });
      }
      return real;
    }
    sim.damage = damage;

    function launch(v, up, spin) {
      if (v.boss || v.buried) return;
      if (v.stats.noDrift) up *= 0.5;
      v.vy = Math.max(v.vy, up); v.grounded = false;
      v.rv += spin * v.stats.tippy; v.pv += (rand() - 0.5) * spin * 0.5 * v.stats.tippy;
    }

    sim.launch = launch;

    /* Shove a vehicle: impulse is divided by its mass, so heavy ones barely budge. */
    function shove(v, dx, dz, impulse, up) {
      if (v.buried) return;
      const dv = impulse / v.stats.mass;
      v.vx += dx * dv; v.vz += dz * dv;
      if (up) launch(v, up * clamp(1400 / v.stats.mass, 0.4, 1.4), 0);
    }

    /* ---------- weapons and abilities ---------- */
    const fwd = v => [Math.sin(v.h), Math.cos(v.h)];

    function useWeapon(v, slot) {
      const part = SS.PARTS[slot === 'front' ? 'front' : 'rear'][v.loadout[slot]];
      if (!part.weapon || v.cd[slot] > 0 || v.buried) return false;
      const [fx, fz] = fwd(v), dir = slot === 'front' ? 1 : -1;
      const dx = fx * dir, dz = fz * dir, nose = v.stats.len / 2 + 0.4;
      v.cd[slot] = v.cdMax[slot] = part.cd * v.stats.cool;
      if (part.weapon === 'cannon') {
        let aim = Math.atan2(dx, dz), best = 0.45;
        for (const o of sim.vehicles) {
          if (o === v || !o.alive || dist(v.x, v.z, o.x, o.z) > 32) continue;
          const lead = dist(v.x, v.z, o.x, o.z) / 48;
          const a = Math.atan2(o.x + o.vx * lead - v.x, o.z + o.vz * lead - v.z);
          const off = Math.abs(wrap(a - Math.atan2(dx, dz)));
          if (off < best) { best = off; aim = a; }
        }
        if (v.ai) aim += (rand() - 0.5) * diff.aim * 2;
        for (let i = 0; i < 3; i++) {
          const a = aim + (i - 1) * 0.045;
          sim.balls.push({ id: sim.nextId++, kind: 'ball', owner: v.id, x: v.x + dx * nose, y: v.y + 1.5, z: v.z + dz * nose,
            vx: Math.sin(a) * (48 - i * 2) + v.vx * 0.3, vy: 3.2, vz: Math.cos(a) * (48 - i * 2) + v.vz * 0.3, life: 1.3 });
        }
      } else if (part.weapon === 'glove') {
        v.t[slot === 'front' ? 'glove' : 'gloveR'] = 0.45;
        for (const o of sim.vehicles) {
          if (o === v || Math.abs(o.y - v.y) > 2.5) continue;
          const ox = o.x - v.x, oz = o.z - v.z, along = ox * dx + oz * dz, side = Math.abs(ox * dz - oz * dx);
          if (along > 0 && along < nose + 6.5 && side < o.r + 1.3) {
            shove(o, dx, dz, 26000, 7.5); o.w += (rand() - 0.5) * 3;
            damage(o, 20 * v.stats.arm, v, 'glove');
            emit('punch', { x: o.x, y: o.y + 1.2, z: o.z, power: 1, id: o.id, by: v.id });
          }
        }
      } else if (part.weapon === 'spinner') {
        v.t[slot === 'front' ? 'spinF' : 'spinR'] = 3.2;
      } else if (part.weapon === 'magnet') {
        v.t.magnet = 1.8;
      } else if (part.weapon === 'oil') {
        const x = v.x - fx * (nose + 0.6), z = v.z - fz * (nose + 0.6);
        sim.slicks.push({ id: sim.nextId++, owner: v.id, x, z, y: height(x, z), r: 3.4, life: 14, born: sim.time });
      } else SS.arsenal.FIRE[part.weapon](sim, v, dx, dz, nose);
      emit('weapon', { id: v.id, weapon: part.weapon, slot, x: v.x, y: v.y + 1, z: v.z });
      return true;
    }

    function useAbility(v) {
      if (v.cd.ability > 0 || v.t.flip > 0 || v.buried) return false;
      const key = v.loadout.ability;
      const jump = key === 'hop' || key === 'quake';
      if ((jump || key === 'dig') && !v.grounded) return false;
      v.cd.ability = v.cdMax.ability = SS.PARTS.ability[key].cd * v.stats.acool;
      const [fx, fz] = fwd(v);
      if (key === 'turbo') { v.t.boost = 1.8; v.vx += fx * 5; v.vz += fz * 5; }
      else if (jump) { v.vy = 11.5 * v.stats.bounce; v.grounded = false; v.t.stomp = 2; }
      else if (key === 'shield') v.t.shield = 3.2;
      else if (key === 'horn') {
        for (const o of sim.vehicles) {
          if (o === v) continue;
          const d = dist(v.x, v.z, o.x, o.z);
          if (d < 13) {
            const k = 1 - d / 18;
            shove(o, (o.x - v.x) / (d || 1), (o.z - v.z) / (d || 1), 30000 * k, 6 * k);
            damage(o, 9 * k, v, 'horn');
          }
        }
        for (const p of sim.props) if (!p.gone && dist(v.x, v.z, p.x, p.z) < 11) smash(p, v, (p.x - v.x) * 2, (p.z - v.z) * 2);
      } else SS.arsenal.ABILITY[key](sim, v);
      emit('ability', { id: v.id, ability: key, x: v.x, y: v.y + 1, z: v.z });
      return true;
    }

    /* ---------- driving ---------- */
    function drive(v, dt) {
      const s = v.stats, inp = v.alive ? v.input : { steer: 0, throttle: 0, brake: false };
      const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
      let vf = v.vx * fx + v.vz * fz, vl = v.vx * rx + v.vz * rz;
      const flipped = v.t.flip > 0;
      const boost = v.t.boost > 0 ? 1 : 0, nitro = v.t.super > 0 ? 1 : 0;
      const top = s.top * (1 + 0.4 * boost + 0.18 * nitro) * (v.hp < v.maxHp * 0.25 ? 0.88 : 1);
      const ice = arena.grip && !s.noDrift ? arena.grip : 1;   // tank tracks bite through ice
      const accel = s.accel * (1 + 1.1 * boost + 0.5 * nitro) * (v.t.zap > 0 ? 0.25 : 1) * (0.6 + 0.4 * ice);
      if (v.grounded && !flipped) {
        const slick = v.t.oil > 0 && !s.oilProof;
        const th = clamp(inp.throttle, -1, 1);
        if (th > 0) {
          if (vf < -1) vf += 30 * th * dt;
          else if (vf < top) vf += accel * th * (1 - 0.65 * Math.pow(clamp(vf / top, 0, 1), 2)) * dt * (slick ? 0.4 : 1);
        } else if (th < 0) {
          if (vf > 1) vf += 30 * th * dt * (slick ? 0.25 : 1);
          else if (vf > -top * 0.45) vf += accel * 0.8 * th * dt;
        }
        if (vf > top) vf = damp(vf, top, 1.5, dt);
        vf = damp(vf, 0, th === 0 ? 0.7 : 0.08, dt);
        if (!v.alive) { vf = damp(vf, 0, 4, dt); vl = damp(vl, 0, 4, dt); }
        const drifting = inp.brake && !s.noDrift;
        if (inp.brake) vf = damp(vf, 0, s.noDrift ? 2.6 : 0.75, dt);
        let grip = s.grip * (drifting ? 0.16 : 1) * (slick ? 0.07 : 1) * ice;
        vl = damp(vl, 0, grip, dt);
        const speedF = clamp(Math.abs(vf) / 7, 0, 1) * (1 - 0.25 * clamp(Math.abs(vf) / 34, 0, 1));
        const target = -inp.steer * s.turn * speedF * (vf < -0.5 ? -1 : 1) * (drifting ? 1.45 : 1);
        v.w = damp(v.w, target, slick ? 0.6 : drifting ? 5 : 9, dt);
        v.drifting = Math.abs(vl) > 4 && Math.abs(vf) > 5;
      } else {
        v.drifting = false;
        v.w = damp(v.w, v.grounded ? 0 : -inp.steer * 1.2, v.grounded ? 5 : 1.5, dt);
        if (flipped && v.grounded) { vf = damp(vf, 0, 2.5, dt); vl = damp(vl, 0, 2.5, dt); }
      }
      v.vx = fx * vf + rx * vl; v.vz = fz * vf + rz * vl;
      v.h = wrap(v.h + v.w * dt);
      v.speed = hyp(v.vx, v.vz);
      v.vf = vf;
    }

    function vertical(v, px, pz, dt) {
      let gh = height(v.x, v.z);
      // Ramp sides and backs are walls, not steps you teleport up.
      if (gh - v.y > 0.9) {
        v.x = px; v.z = pz; v.vx *= -0.35; v.vz *= -0.35; gh = height(v.x, v.z);
      }
      const predicted = v.y + v.vy * dt - 0.5 * G * dt * dt;
      const wasAir = !v.grounded;
      if (gh >= predicted - 0.015) {
        const impact = -v.vy;
        v.vy = v.grounded ? clamp((gh - v.y) / dt, -14, 14) : 0;
        v.y = gh; v.grounded = true;
        if (wasAir && v.t.air > 0.25) land(v, impact);
        v.t.air = 0;
      } else {
        v.y = predicted; v.vy -= G * dt; v.grounded = false;
        v.t.air += dt;
        if (v.alive && v.t.flip <= 0) v.score.airMax = Math.max(v.score.airMax, v.t.air);
      }

      const L = v.stats.len / 2, W = v.stats.wid / 2, fx = Math.sin(v.h), fz = Math.cos(v.h);
      if (v.t.flip > 0) {
        v.roll = damp(v.roll, v.flipSide * Math.PI, 10, dt); v.pitch = damp(v.pitch, 0, 8, dt);
        if (v.grounded && v.alive) {
          v.t.flip -= dt;
          if (v.t.flip <= 0) {
            v.t.flip = 0; v.vy = 8.5; v.grounded = false; v.y += 0.05; v.rv = 0; v.pv = 0; v.righting = 1;
            emit('righted', { id: v.id, x: v.x, y: v.y, z: v.z });
          }
        }
      } else if (v.grounded) {
        const hf = height(v.x + fx * L, v.z + fz * L), hb = height(v.x - fx * L, v.z - fz * L);
        const hl = height(v.x + fz * W, v.z - fx * W), hr = height(v.x - fz * W, v.z + fx * W);
        const tp = -Math.atan2(clamp(hf - hb, -1.4, 1.4), v.stats.len), tr = Math.atan2(clamp(hl - hr, -1, 1), v.stats.wid);
        v.pitch = damp(v.pitch, tp, 12, dt); v.roll = damp(v.roll, v.alive ? tr : tr + 0.12, 12, dt);
        v.pv = 0; v.rv = 0; v.righting = 0;
      } else {
        v.pitch = wrap(v.pitch + v.pv * dt); v.roll = wrap(v.roll + v.rv * dt);
        const settle = v.righting ? 9 : Math.abs(wrap(v.roll)) > 1.4 ? 0.2 : Math.abs(v.rv) + Math.abs(v.pv) < 1.6 ? 2.2 : 0.3;
        v.roll = damp(v.roll, 0, settle, dt); v.pitch = damp(v.pitch, 0, settle, dt);
      }
    }

    function land(v, impact) {
      const upset = Math.max(Math.abs(wrap(v.roll)), Math.abs(wrap(v.pitch)));
      if (upset > 1.15 && v.alive && !v.righting) {
        v.t.flip = 1.7 * Math.sqrt(v.stats.mass / 1400); v.flipSide = wrap(v.roll) < 0 ? -1 : 1; v.rv = 0; v.pv = 0;
        damage(v, 8, sim.time - v.lastT < 4 ? sim.vehicles[v.lastBy] : null, 'flip');
        emit('flip', { id: v.id, x: v.x, y: v.y, z: v.z });
      }
      if (impact > 6) emit('land', { id: v.id, x: v.x, y: v.y, z: v.z, power: clamp(impact / 20, 0, 1) });
      if (impact > 17 && !v.stats.softLanding && v.t.stomp <= 0) damage(v, (impact - 17) * 1.5, null, 'landing');
      if (impact > 8 && v.stats.bounce > 1 && v.t.flip <= 0) { v.vy = impact * 0.3; v.grounded = false; v.y += 0.03; }
      if (v.t.stomp > 0) {
        v.t.stomp = 0;
        const quake = v.loadout.ability === 'quake', reach = quake ? 11 : 7;
        emit('shock', { x: v.x, y: v.y, z: v.z, size: reach });
        for (const o of sim.vehicles) {
          if (o === v) continue;
          const d = Math.max(0.1, dist(v.x, v.z, o.x, o.z) - (o.boss ? 3.5 : 0));
          if (d < reach) {
            shove(o, (o.x - v.x) / (d || 1), (o.z - v.z) / (d || 1), 12000 * (1 - d / (reach + 2)), 5);
            damage(o, ((quake ? 32 : 26) * Math.sqrt(v.stats.mass / 1400)) * (1 - d / (reach + 2)), v, 'stomp');
          }
        }
      }
    }

    /* ---------- collisions ---------- */
    function smash(p, v, dx, dz) {
      if (p.gone) return;
      p.gone = sim.time;
      v.score.props++;
      emit('prop', { id: p.id, kind: p.kind, x: p.x, y: p.y, z: p.z, vx: dx, vz: dz, by: v.id });
      if (rand() < p.scrap) addPickup('scrap', p.x + (rand() - 0.5) * 2, p.z + (rand() - 0.5) * 2);
    }

    function addPickup(kind, x, z) {
      sim.pickups.push({ id: sim.nextId++, kind, x, z, y: height(x, z), born: sim.time });
    }

    sim.shove = shove; sim.smash = smash; sim.addPickup = addPickup;

    function circlesOf(v) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      return v.offs.map(o => [v.x + fx * o, v.z + fz * o]);
    }

    sim.circlesOf = circlesOf;

    function wallHit(v, nx, nz, depth, cx, cz, mover) {
      v.x += nx * depth; v.z += nz * depth;
      const into = -(v.vx * nx + v.vz * nz) + (mover || 0);
      if (into > 0) {
        const tx = -nz, tz = nx, vt = v.vx * tx + v.vz * tz;
        const vn = (v.vx * nx + v.vz * nz) + into * 1.35;
        v.vx = nx * vn + tx * vt * 0.97; v.vz = nz * vn + tz * vt * 0.97;
        v.w += ((cx - v.x) * nz - (cz - v.z) * nx) * into * 0.012;
        if (into > 7) {
          emit('bump', { id: v.id, x: cx - nx * v.r, y: v.y + 0.8, z: cz - nz * v.r, power: clamp(into / 24, 0, 1) });
          if (into > 16) damage(v, (into - 16) * 0.8, sim.time - v.lastT < 3 ? sim.vehicles[v.lastBy] : null, 'wall');
        }
      }
    }

    function statics(v) {
      const half = arena.half;
      // Only look closely at scenery within reach.
      const circles = arena.circles.filter(c => Math.abs(c.x - v.x) < c.r + 5 && Math.abs(c.z - v.z) < c.r + 5);
      const boxes = arena.boxes.filter(b => Math.abs(b.x - v.x) < b.hx + b.hz + 5 && Math.abs(b.z - v.z) < b.hx + b.hz + 5);
      for (const [cx, cz] of circlesOf(v)) {
        if (cx + v.r > half) wallHit(v, -1, 0, cx + v.r - half, cx, cz);
        if (cx - v.r < -half) wallHit(v, 1, 0, -half - (cx - v.r), cx, cz);
        if (cz + v.r > half) wallHit(v, 0, -1, cz + v.r - half, cx, cz);
        if (cz - v.r < -half) wallHit(v, 0, 1, -half - (cz - v.r), cx, cz);
        for (const c of circles) {
          if (v.y > c.h) continue;
          const dx = cx - c.x, dz = cz - c.z, d = hyp(dx, dz), min = c.r + v.r;
          if (d >= min || d < 0.001) continue;
          wallHit(v, dx / d, dz / d, min - d, cx, cz);
          // Carnival bumpers fling you back the way you came.
          if (c.kind === 'bumper' && !v.boss && sim.time - (v.hitLock.bumper || -9) > 0.3) {
            v.hitLock.bumper = sim.time;
            const out = v.vx * dx / d + v.vz * dz / d, kick = Math.max(0, 19 - out);
            v.vx += dx / d * kick; v.vz += dz / d * kick; launch(v, 4, 0);
            emit('boing', { id: v.id, x: c.x, y: 1.5, z: c.z });
          }
        }
        for (const b of boxes) {
          if (v.y > b.h) continue;
          const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = cx - b.x, dz = cz - b.z;
          const lx = dx * c - dz * s, lz = dx * s + dz * c;
          let qx = clamp(lx, -b.hx, b.hx), qz = clamp(lz, -b.hz, b.hz), ex = lx - qx, ez = lz - qz, d = hyp(ex, ez), depth;
          if (d >= v.r) continue;
          if (d > 0.001) { ex /= d; ez /= d; depth = v.r - d; }
          else if (b.hx - Math.abs(lx) < b.hz - Math.abs(lz)) { ex = Math.sign(lx) || 1; ez = 0; depth = b.hx - Math.abs(lx) + v.r; }
          else { ex = 0; ez = Math.sign(lz) || 1; depth = b.hz - Math.abs(lz) + v.r; }
          wallHit(v, ex * c + ez * s, -ex * s + ez * c, depth, cx, cz);
        }
      }
      for (const p of sim.props) {
        if (p.gone || v.buried || p.x - v.x > 6 || v.x - p.x > 6 || p.z - v.z > 6 || v.z - p.z > 6 || v.y > p.y + p.h || v.speed < 1.5) continue;
        if (dist(v.x, v.z, p.x, p.z) > v.stats.len / 2 + p.r) continue;
        for (const [cx, cz] of circlesOf(v)) {
          if (dist(cx, cz, p.x, p.z) < v.r + p.r) {
            const slow = clamp(1 - p.mass / (v.stats.mass + p.mass), 0.7, 1);
            smash(p, v, v.vx * 1.1, v.vz * 1.1);
            v.vx *= slow; v.vz *= slow;
            break;
          }
        }
      }
    }

    function collide(a, b) {
      if (a.buried || b.buried) return;
      // A boss is tall: you cannot sail through the middle of one.
      if (Math.abs(a.y - b.y) > ((a.boss && b.y > a.y) || (b.boss && a.y > b.y) ? 6 : 2.4)) return;
      const reach = a.stats.len / 2 + b.stats.len / 2 + 1;
      if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return;
      let best = 0, nx = 0, nz = 0, px = 0, pz = 0;
      for (const [ax, az] of circlesOf(a)) for (const [bx, bz] of circlesOf(b)) {
        const dx = bx - ax, dz = bz - az, d = hyp(dx, dz), pen = a.r + b.r - d;
        if (pen > best && d > 0.001) { best = pen; nx = dx / d; nz = dz / d; px = ax + nx * a.r; pz = az + nz * a.r; }
      }
      if (best <= 0) return;
      const ia = 1 / a.stats.mass, ib = 1 / (b.stats.mass * (b.alive ? 1 : 1.3));
      a.x -= nx * best * ia / (ia + ib); a.z -= nz * best * ia / (ia + ib);
      b.x += nx * best * ib / (ia + ib); b.z += nz * best * ib / (ia + ib);
      const van = a.vx * nx + a.vz * nz, vbn = b.vx * nx + b.vz * nz, closing = van - vbn;
      if (closing <= 0) return;
      const j = 1.32 * closing / (ia + ib);
      a.vx -= nx * j * ia; a.vz -= nz * j * ia; b.vx += nx * j * ib; b.vz += nz * j * ib;
      // Off-centre hits spin the victim.
      a.w += clamp(((px - a.x) * -nz - (pz - a.z) * -nx) * j * ia * -0.05, -2.5, 2.5);
      b.w += clamp(((px - b.x) * nz - (pz - b.z) * nx) * j * ib * -0.05, -2.5, 2.5);
      if (closing < 5) return;
      if (sim.time - (a.hitLock[b.id] || -9) < 0.45) return;
      a.hitLock[b.id] = sim.time;

      const power = clamp((closing - 5) / 30, 0, 1);
      emit('crash', { a: a.id, b: b.id, x: px, y: (a.y + b.y) / 2 + 1, z: pz, power });
      const base = Math.pow(closing - 5, 1.15) * 1.2;
      const atkA = Math.max(0, van) + closing * 0.2, atkB = Math.max(0, -vbn) + closing * 0.2;
      // Which side of the victim was struck: nose 0.6, flank 1.4, tail 1.1.
      const facing = (v, dx, dz) => {
        const d = Math.sin(v.h) * dx + Math.cos(v.h) * dz;
        return d > 0.72 ? 0.6 : d < -0.72 ? 1.1 : 1.4;
      };
      const hit = (from, to, share, side, ramming) => {
        const massF = Math.pow(2 * from.stats.mass / (from.stats.mass + to.stats.mass), 0.75);
        // Heavy builds have big soft flanks and tails: get round the side of them.
        const flank = side > 0.7 ? 1 + to.stats.soft : 1;
        let dmg = base * share * 2 * massF * side * flank * from.stats.ram;
        if (!ramming) dmg *= 0.6;
        if (!from.alive) dmg *= 0.2;
        if (from.boss) dmg = Math.min(dmg, from.brain.state === 'charge' ? 66 : 8);
        const real = damage(to, dmg, from, 'ram');
        from.score.bigHit = Math.max(from.score.bigHit, real);
        if (closing > 13 && massF > 0.8 && side > 0.7) {
          launch(to, clamp((closing - 9) * 0.45 * massF, 0, 10), (rand() < 0.5 ? -1 : 1) * clamp((closing - 13) * 0.28 * massF, 0, 6));
        }
      };
      const share = atkA / (atkA + atkB);
      const aNose = facing(a, nx, nz) === 0.6, bNose = facing(b, -nx, -nz) === 0.6;
      hit(a, b, share, facing(b, -nx, -nz), aNose);
      hit(b, a, 1 - share, facing(a, nx, nz), bNose);
    }

    function spinners(v) {
      for (const [slot, part, timer, dir] of [['front', SS.PARTS.front[v.loadout.front], 'spinF', 1], ['rear', SS.PARTS.rear[v.loadout.rear], 'spinR', -1]]) {
        if (part.weapon !== 'spinner') continue;
        const hot = v.t[timer] > 0, reach = v.stats.len / 2 + 0.5;
        const sx = v.x + Math.sin(v.h) * reach * dir, sz = v.z + Math.cos(v.h) * reach * dir;
        for (const o of sim.vehicles) {
          if (o === v || o.buried || Math.abs(o.y - v.y) > 2) continue;
          if (!circlesOf(o).some(([cx, cz]) => dist(cx, cz, sx, sz) < o.r + (hot ? 1.5 : 1))) continue;
          const key = 's' + slot + o.id;
          if (sim.time - (v.hitLock[key] || -9) < (hot ? 0.45 : 0.9)) continue;
          v.hitLock[key] = sim.time;
          const d = dist(v.x, v.z, o.x, o.z) || 1;
          shove(o, (o.x - v.x) / d, (o.z - v.z) / d, hot ? 14000 : 7000, hot ? 4 : 0);
          damage(o, (hot ? 15 : 7) * v.stats.arm, v, 'spinner');
          emit('grind', { x: sx, y: v.y + 0.9, z: sz, id: o.id, by: v.id });
        }
      }
    }

    function projectiles(dt) {
      for (let i = sim.balls.length - 1; i >= 0; i--) {
        const b = sim.balls[i];
        if (b.kind !== 'ball') { if (SS.arsenal.stepBall(sim, b, dt)) sim.balls.splice(i, 1); continue; }
        b.life -= dt; b.vy -= G * 0.25 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const gh = height(b.x, b.z);
        if (b.y < gh + 0.25) { b.y = gh + 0.25; b.vy = Math.abs(b.vy) * 0.6; }
        let dead = b.life <= 0 || Math.abs(b.x) > arena.half || Math.abs(b.z) > arena.half ||
          arena.circles.some(c => b.y < c.h && dist(b.x, b.z, c.x, c.z) < c.r);
        if (!dead) for (const o of sim.vehicles) {
          if (o.id === b.owner || o.buried || b.y > o.y + 3 || b.y < o.y - 0.5) continue;
          if (circlesOf(o).some(([cx, cz]) => dist(cx, cz, b.x, b.z) < o.r + 0.35)) {
            const n = hyp(b.vx, b.vz) || 1;
            shove(o, b.vx / n, b.vz / n, 2200, 0);
            damage(o, 5 * sim.vehicles[b.owner].stats.arm, sim.vehicles[b.owner], 'ball');
            emit('ballhit', { x: b.x, y: b.y, z: b.z });
            dead = true; break;
          }
        }
        if (!dead) for (const p of sim.props) {
          if (!p.gone && b.y < p.y + p.h && dist(b.x, b.z, p.x, p.z) < p.r + 0.3) {
            smash(p, sim.vehicles[b.owner], b.vx * 0.3, b.vz * 0.3); dead = true; break;
          }
        }
        if (dead) sim.balls.splice(i, 1);
      }
    }

    const PICK_KINDS = ['repair', 'repair', 'nitro', 'power', 'shield', 'scrap', 'scrap'];
    function pickups(dt) {
      sim.pickupTimer -= dt;
      if (sim.pickupTimer <= 0) {
        sim.pickupTimer = 3.2;
        const free = arena.pickups.filter(([x, z]) => !sim.pickups.some(p => dist(p.x, p.z, x, z) < 3));
        if (free.length && sim.pickups.filter(p => p.kind !== 'scrap').length < 5) {
          const [x, z] = free[(rand() * free.length) | 0];
          addPickup(PICK_KINDS[(rand() * PICK_KINDS.length) | 0], x, z);
        }
      }
      for (let i = sim.pickups.length - 1; i >= 0; i--) {
        const p = sim.pickups[i];
        for (const v of sim.vehicles) {
          if (!v.alive || v.boss) continue;
          const d = dist(v.x, v.z, p.x, p.z);
          if (v.t.magnet > 0 && d < 16) { p.x += (v.x - p.x) * dt * 3; p.z += (v.z - p.z) * dt * 3; p.y = height(p.x, p.z); }
          if (d > v.r + 1.5 || Math.abs(v.y - p.y) > 2.5) continue;
          if (p.kind === 'repair') v.hp = Math.min(v.maxHp, v.hp + v.maxHp * 0.3);
          else if (p.kind === 'nitro') v.t.super = 7;
          else if (p.kind === 'power') v.t.power = 8;
          else if (p.kind === 'shield') v.t.shield = 6;
          else { v.score.scrap += Math.round((mode.rules === 'rush' ? 4 : 8) * v.stats.loot); if (mode.rules === 'rush') v.score.points++; }
          v.score.pickups++;
          emit('pickup', { id: v.id, kind: p.kind, x: p.x, y: p.y + 1, z: p.z });
          sim.pickups.splice(i, 1);
          break;
        }
      }
    }

    function hazards(dt) {
      for (const s of sim.sweepers) {
        s.a += s.speed * dt;
        s.px = s.x + Math.sin(s.a) * s.len; s.pz = s.z + Math.cos(s.a) * s.len;
        const tx = Math.cos(s.a), tz = -Math.sin(s.a), tip = s.speed * s.len;
        for (const v of sim.vehicles) {
          if (v.buried || v.y > height(s.px, s.pz) + 2.6 || sim.time - (v.hitLock.sweep || -9) < 1) continue;
          if (!circlesOf(v).some(([cx, cz]) => dist(cx, cz, s.px, s.pz) < v.r + s.r)) continue;
          v.hitLock.sweep = sim.time;
          shove(v, tx, tz, 1400 * tip * 1.2, 6);
          damage(v, 16, sim.time - v.lastT < 4 ? sim.vehicles[v.lastBy] : null, 'wrecker');
          emit('crash', { a: v.id, b: -1, x: s.px, y: 1.4, z: s.pz, power: 0.6 });
        }
        for (const p of sim.props) if (!p.gone && dist(p.x, p.z, s.px, s.pz) < p.r + s.r) smash(p, sim.vehicles[0], tx * tip, tz * tip);
      }
      for (let i = sim.slicks.length - 1; i >= 0; i--) {
        const o = sim.slicks[i];
        o.life -= dt;
        if (o.life <= 0) { sim.slicks.splice(i, 1); continue; }
        for (const v of sim.vehicles) {
          if (!v.grounded || (v.id === o.owner && sim.time - o.born < 2.5) || dist(v.x, v.z, o.x, o.z) > o.r) continue;
          if (v.stats.oilProof) continue;
          if (v.t.oil <= 0) { v.w += (rand() < 0.5 ? -1 : 1) * 3.5; emit('slip', { id: v.id, x: v.x, y: v.y, z: v.z }); }
          v.t.oil = 1.3;
        }
      }
      const st = mode.storm;
      if (st && sim.time > st.after) {
        if (!sim.storm) { sim.storm = { r: st.from }; emit('storm', {}); }
        sim.storm.r = SS.lerp(st.from, st.to, clamp((sim.time - st.after) / st.over, 0, 1));
        const late = 1 + Math.max(0, sim.time - st.after - st.over) / 15;
        for (const v of sim.vehicles) {
          if (v.alive && hyp(v.x, v.z) > sim.storm.r) {
            v.hp -= st.dps * late * dt;
            if (v.hp <= 0) { v.hp = 0.001; damage(v, 1000, sim.time - v.lastT < 6 ? sim.vehicles[v.lastBy] : null, 'storm'); }
          } else if (v.alive && late > 2) {
            v.hp -= (late - 2) * 3 * dt;
            if (v.hp <= 0) { v.hp = 0.001; damage(v, 1000, sim.time - v.lastT < 6 ? sim.vehicles[v.lastBy] : null, 'storm'); }
          }
        }
      }
    }

    /* ---------- the step ---------- */
    sim.step = dt => {
      sim.time += dt;
      for (const v of sim.vehicles) {
        tick(v.t, dt); cool(v.cd, dt);
        if (v.boss) { if (v.alive) SS.thinkBoss(sim, v, dt); } else if (v.ai && v.alive) SS.think(sim, v, dt);
        if (v.alive && v.t.flip <= 0) {
          // With no front weapon fitted, the main button works the rear one.
          if (v.input.fire) useWeapon(v, SS.PARTS.front[v.loadout.front].weapon ? 'front' : 'rear');
          if (v.input.fireRear) useWeapon(v, 'rear');
          if (v.input.ability) useAbility(v);
        }
        drive(v, dt);
        const px = v.x, pz = v.z;
        v.x += v.vx * dt; v.z += v.vz * dt;
        statics(v);
        vertical(v, px, pz, dt);
        if (v.t.magnet > 0 && v.alive) {
          const nx = v.x + Math.sin(v.h) * v.stats.len / 2, nz = v.z + Math.cos(v.h) * v.stats.len / 2;
          for (const o of sim.vehicles) {
            if (o === v) continue;
            const d = dist(o.x, o.z, nx, nz);
            if (d < 17 && d > 3) shove(o, (nx - o.x) / d, (nz - o.z) / d, 26000 * dt, 0);
          }
        }
      }
      const vs = sim.vehicles;
      for (let i = 0; i < vs.length; i++) for (let k = i + 1; k < vs.length; k++) collide(vs[i], vs[k]);
      for (const v of vs) if (v.alive) spinners(v);
      projectiles(dt);
      pickups(dt);
      hazards(dt);
      SS.arsenal.step(sim, dt);
      if (arena.pads || arena.stampers) SS.stepGadgets(sim, dt);
      if (rules) rules.step(sim, dt);
      if (sim.boss) SS.stepBoss(sim, dt);
      if (mode.dummies) {
        for (const p of sim.props) if (p.gone && sim.time - p.gone > 12 && vs.every(v => dist(v.x, v.z, p.x, p.z) > 6)) { p.gone = 0; emit('respawnProp', { id: p.id }); }
        for (const v of vs) if (v.ai && !v.alive && sim.time - v.diedAt > 4) { v.alive = true; v.hp = v.maxHp; v.t.flip = 0; v.roll = 0; emit('revive', { id: v.id }); }
        const me = sim.player;
        if (me && !me.alive && sim.time - me.diedAt > 3) { me.alive = true; me.hp = me.maxHp; me.t.flip = 0; emit('revive', { id: me.id }); }
      }
      if (!sim.over && mode.over(sim)) { sim.over = true; emit('over', {}); }
    };

    /* Put a stuck vehicle back on open ground. */
    sim.reset = v => {
      const [x, z] = arena.pickups.reduce((best, p) => (dist(v.x, v.z, p[0], p[1]) < dist(v.x, v.z, best[0], best[1]) ? p : best));
      v.x = x; v.z = z; v.y = height(x, z) + 1; v.vx = v.vz = v.vy = v.w = 0; v.roll = v.pitch = 0; v.t.flip = 0; v.grounded = false;
    };

    sim.place = v => mode.timed ? 1 + sim.vehicles.filter(o => o !== v && o.score.points > v.score.points).length : 1 + sim.vehicles.filter(o => o !== v && (o.alive ? (v.alive ? o.hp / o.maxHp > v.hp / v.maxHp : true) : !v.alive && o.diedAt > v.diedAt)).length;

    sim.won = v => sim.boss ? v.alive && !sim.boss.alive : mode.timed ? sim.over && sim.place(v) === 1 : v.alive && sim.vehicles.every(o => o === v || !o.alive);

    sim.arsenal = { mark: m => SS.arsenal.mark(sim, m) };
    return sim;
  };
})(typeof window !== 'undefined' ? window : globalThis);
