/* The fancier weapons and specials: saw blades, rockets, flames, mines, bees, jumper cables and
   the pocket compactor. sim.js calls fire() when one goes off and step() every tick.
   No graphics in here; the view draws sim.balls, sim.mines and sim.bees. */
(function (root) {
  const SS = root.SS;
  const { clamp, wrap, dist, hyp } = SS;

  const foes = (sim, v) => sim.vehicles.filter(o => o !== v && o.alive && !o.buried && !(v.team && v.team === o.team));
  const gap = (v, o) => Math.max(0.1, dist(v.x, v.z, o.x, o.z) - (o.boss ? 3 : 0));
  const nearest = (sim, v, x, z, reach) => {
    let best = null, d = reach;
    for (const o of foes(sim, v)) { const k = dist(x, z, o.x, o.z); if (k < d) { d = k; best = o; } }
    return best;
  };

  function blast(sim, by, x, y, z, reach, dmg, up, how) {
    sim.emit('boom', { x, y, z, size: reach, by: by ? by.id : -1, how });
    let hits = 0;
    for (const o of sim.vehicles) {
      if (o === by || o.buried || (by && by.team && by.team === o.team)) continue;
      const d = Math.max(0.1, dist(x, z, o.x, o.z) - (o.boss ? 3.5 : 0));
      if (d > reach || Math.abs(o.y - y) > 5) continue;
      const k = 1 - d / (reach * 1.5);
      sim.shove(o, (o.x - x) / (d || 1), (o.z - z) / (d || 1), 13000 * k, up * k);
      if (sim.damage(o, dmg * k * (by ? by.stats.arm : 1), by, how)) hits++;
    }
    for (const p of sim.props) if (!p.gone && dist(x, z, p.x, p.z) < reach) sim.smash(p, by || sim.vehicles[0], (p.x - x) * 3, (p.z - z) * 3);
    return hits;
  }

  /* A marked spot on the ground that something lands on after `life` seconds. by may be null
     (arena machinery). flat marks can be jumped over. done(hits) runs when it goes off. */
  const mark = (sim, m) => { sim.marks.push(Object.assign({ id: sim.nextId++, y: sim.height(m.x, m.z), max: m.life }, m)); };

  const FIRE = {
    saw(sim, v, dx, dz, nose) {
      let a = Math.atan2(dx, dz);
      const o = nearest(sim, v, v.x, v.z, 30);
      if (o) { const off = wrap(Math.atan2(o.x - v.x, o.z - v.z) - a); if (Math.abs(off) < 0.4) a += off; }
      if (v.ai) a += (sim.rand() - 0.5) * sim.diff.aim * 2;
      sim.balls.push({ id: sim.nextId++, kind: 'saw', owner: v.id, x: v.x + dx * nose, y: v.y + 0.8, z: v.z + dz * nose, vx: Math.sin(a) * 36, vy: 0, vz: Math.cos(a) * 36, life: 3, hits: 0, last: -1 });
    },
    rocket(sim, v, dx, dz, nose) {
      let mark = null, best = 0.7;
      const a = Math.atan2(dx, dz);
      for (const o of foes(sim, v)) {
        const off = Math.abs(wrap(Math.atan2(o.x - v.x, o.z - v.z) - a));
        if (off < best && dist(v.x, v.z, o.x, o.z) < 45) { best = off; mark = o.id; }
      }
      sim.balls.push({ id: sim.nextId++, kind: 'rocket', owner: v.id, mark, x: v.x + dx * nose, y: v.y + 1.8, z: v.z + dz * nose, vx: dx * 26, vy: 0, vz: dz * 26, life: 2.4 });
    },
    flame(sim, v) { v.t.flame = 1.5; },
    mine(sim, v, dx, dz, nose) {
      const x = v.x + dx * (nose + 0.7), z = v.z + dz * (nose + 0.7);
      sim.mines.push({ id: sim.nextId++, owner: v.id, x, z, y: sim.height(x, z), born: sim.time, life: 25 });
    },
    bees(sim, v, dx, dz, nose) {
      sim.bees.push({ id: sim.nextId++, owner: v.id, x: v.x + dx * nose, y: v.y + 2, z: v.z + dz * nose, life: 5.5, sting: 0 });
    },
  };

  const ABILITY = {
    /* Lightning that hops between up to three rivals and stalls their engines. */
    zap(sim, v) {
      let from = v;
      const hit = new Set([v.id]), path = [[v.x, v.y + 1.5, v.z]];
      for (let i = 0; i < 3; i++) {
        let best = null, d = i ? 12 : 16;
        for (const o of sim.vehicles) { if (!o.alive || hit.has(o.id)) continue; const k = gap(from, o); if (k < d) { d = k; best = o; } }
        if (!best) break;
        hit.add(best.id); path.push([best.x, best.y + 1.5, best.z]);
        if (!best.boss) best.t.zap = 1.6;
        sim.damage(best, (18 - i * 4) * v.stats.arm, v, 'zap');
        from = best;
      }
      sim.emit('zap', { id: v.id, x: v.x, y: v.y + 1, z: v.z, path });
    },
    /* Pull everyone in, then blow them all away again. */
    vac(sim, v) { v.t.vac = 1.1; },
    dig(sim, v) { v.t.dig = 1.6; v.buried = true; },
    decree(sim, v) {
      const near = foes(sim, v).map(o => [gap(v, o), o]).filter(a => a[0] < 45).sort((a, b) => a[0] - b[0]).slice(0, 3);
      // With one target left, all three land around it.
      for (let i = 0; near.length && i < 3; i++) {
        const o = near[i % near.length][1], off = i >= near.length ? 5 : 0;
        mark(sim, { x: o.x + o.vx * 0.7 + (sim.rand() - 0.5) * off, z: o.z + o.vz * 0.7 + (sim.rand() - 0.5) * off, r: 4.6, life: 0.95, dmg: 28, up: 8, by: v, kind: 'junk' });
      }
    },
  };

  function stepBall(sim, b, dt) {
    const by = sim.vehicles[b.owner], arena = sim.arena;
    b.life -= dt;
    if (b.kind === 'rocket') {
      const o = b.mark !== null ? sim.vehicles[b.mark] : null, speed = Math.min(42, hyp(b.vx, b.vz) + 14 * dt);
      let a = Math.atan2(b.vx, b.vz);
      if (o && o.alive) a += clamp(wrap(Math.atan2(o.x - b.x, o.z - b.z) - a), -2.3 * dt, 2.3 * dt);
      b.vx = Math.sin(a) * speed; b.vz = Math.cos(a) * speed;
      b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(b.y, sim.height(b.x, b.z) + 0.8);
      const wall = Math.abs(b.x) > arena.half || Math.abs(b.z) > arena.half || solid(sim, b.x, b.z, b.y);
      const hit = sim.vehicles.some(v => v !== by && Math.abs(v.y + 1.2 - b.y) < 3 && sim.circlesOf(v).some(([x, z]) => dist(x, z, b.x, b.z) < v.r + 0.4));
      if (hit || wall || b.life <= 0) { blast(sim, by, b.x, b.y - 0.8, b.z, 5.5, 30, 6, 'rocket'); return true; }
      return false;
    }
    // Saw blades skim the ground, slice up to three things and bounce off walls.
    const px = b.x, pz = b.z;
    b.x += b.vx * dt; b.z += b.vz * dt; b.y = sim.height(b.x, b.z) + 0.8;
    let bounced = false;
    if (Math.abs(b.x) > arena.half - 0.6) { b.vx = -b.vx; bounced = true; }
    if (Math.abs(b.z) > arena.half - 0.6) { b.vz = -b.vz; bounced = true; }
    if (!bounced && solid(sim, b.x, b.z, b.y)) {
      if (!solid(sim, px, b.z, b.y)) b.vx = -b.vx; else if (!solid(sim, b.x, pz, b.y)) b.vz = -b.vz; else { b.vx = -b.vx; b.vz = -b.vz; }
      bounced = true;
    }
    if (bounced) { b.x = px; b.z = pz; b.hits += 0.5; b.last = -1; sim.emit('ping', { x: b.x, y: b.y, z: b.z }); }
    for (const o of sim.vehicles) {
      if (o === by || o.id === b.last || Math.abs(o.y - b.y + 0.8) > 2) continue;
      if (!sim.circlesOf(o).some(([x, z]) => dist(x, z, b.x, b.z) < o.r + 0.7)) continue;
      const n = hyp(b.vx, b.vz) || 1;
      b.last = o.id; b.hits++;
      sim.shove(o, b.vx / n, b.vz / n, 5000, 0);
      sim.damage(o, 20 * by.stats.arm, by, 'saw');
      sim.emit('grind', { x: b.x, y: b.y, z: b.z, id: o.id, by: by.id });
    }
    for (const p of sim.props) if (!p.gone && dist(b.x, b.z, p.x, p.z) < p.r + 0.6) sim.smash(p, by, b.vx * 0.3, b.vz * 0.3);
    return b.life <= 0 || b.hits >= 3;
  }

  function solid(sim, x, z, y) {
    if (sim.arena.circles.some(c => y < c.h && dist(x, z, c.x, c.z) < c.r)) return true;
    return sim.arena.boxes.some(b => {
      if (y > b.h) return false;
      const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z;
      return Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz;
    });
  }

  function step(sim, dt) {
    for (const v of sim.vehicles) {
      if (v.t.burn > 0 && v.alive) {
        v.t.burn = Math.max(0, v.t.burn - dt); v.burnClock = (v.burnClock || 0) + dt;
        if (v.burnClock > 0.5) { v.burnClock = 0; sim.damage(v, 3, sim.vehicles[v.burnBy], 'burn'); }
      }
      if (v.t.flame > 0) {
        v.t.flame = Math.max(0, v.t.flame - dt); v.flameClock = (v.flameClock || 0) + dt;
        if (v.alive && v.t.flip <= 0 && v.flameClock > 0.2) {
          v.flameClock = 0;
          const x = v.x + Math.sin(v.h) * v.stats.len / 2, z = v.z + Math.cos(v.h) * v.stats.len / 2;
          for (const o of foes(sim, v)) {
            if (gap({ x, z }, o) > 10.5 || Math.abs(o.y - v.y) > 3 || Math.abs(wrap(Math.atan2(o.x - x, o.z - z) - v.h)) > 0.55) continue;
            sim.damage(o, 5 * v.stats.arm, v, 'flame');
            o.t.burn = 2; o.burnBy = v.id;
          }
          for (const p of sim.props) if (!p.gone && dist(x, z, p.x, p.z) < 7 && Math.abs(wrap(Math.atan2(p.x - x, p.z - z) - v.h)) < 0.45) sim.smash(p, v, Math.sin(v.h) * 6, Math.cos(v.h) * 6);
        }
      }
      if (v.t.dig > 0) {
        v.t.dig -= dt;
        if (v.t.dig <= 0 || !v.alive) {
          v.t.dig = 0; v.buried = false;
          if (v.alive) { v.vy = 9; v.grounded = false; v.y += 0.1; blast(sim, v, v.x, v.y, v.z, 8, 36, 9, 'dig'); }
        }
      }
      if (v.t.vac > 0) {
        v.t.vac -= dt;
        for (const o of foes(sim, v)) {
          const d = gap(v, o);
          if (d < 16 && d > 3) sim.shove(o, (v.x - o.x) / d, (v.z - o.z) / d, 42000 * dt, 0);
        }
        if (v.t.vac <= 0) { v.t.vac = 0; if (v.alive) blast(sim, v, v.x, v.y, v.z, 9, 34, 8, 'vac'); }
      }
    }
    for (let i = sim.mines.length - 1; i >= 0; i--) {
      const m = sim.mines[i], age = sim.time - m.born;
      m.life -= dt;
      const hit = age > 0.8 && sim.vehicles.some(v => (v.id !== m.owner) && v.alive && v.y - m.y < 1.5 && sim.circlesOf(v).some(([x, z]) => dist(x, z, m.x, m.z) < v.r + 0.7));
      if (hit) blast(sim, sim.vehicles[m.owner], m.x, m.y, m.z, 5, 30, 10, 'mine');
      if (hit || m.life <= 0) sim.mines.splice(i, 1);
    }
    for (let i = sim.marks.length - 1; i >= 0; i--) {
      const m = sim.marks[i];
      if ((m.life -= dt) > 0) continue;
      sim.marks.splice(i, 1);
      const hits = blast(sim, m.by, m.x, m.y, m.z, m.r, m.dmg * 1.35, m.up, m.kind);
      if (m.done) m.done(hits);
    }
    for (let i = sim.bees.length - 1; i >= 0; i--) {
      const b = sim.bees[i], by = sim.vehicles[b.owner];
      b.life -= dt; b.sting -= dt;
      const o = nearest(sim, by, b.x, b.z, 40);
      if (o) {
        const d = dist(b.x, b.z, o.x, o.z) || 1, step = Math.min(d, 21 * dt);
        b.x += (o.x - b.x) / d * step; b.z += (o.z - b.z) / d * step; b.y += (o.y + 2 - b.y) * Math.min(1, dt * 5);
        if (d < o.r + 2 && b.sting <= 0) { b.sting = 0.5; sim.damage(o, 3.7 * by.stats.arm, by, 'bees'); }
      }
      if (b.life <= 0) sim.bees.splice(i, 1);
    }
  }

  SS.arsenal = { FIRE, ABILITY, step, stepBall, mark };
})(typeof window !== 'undefined' ? window : globalThis);
