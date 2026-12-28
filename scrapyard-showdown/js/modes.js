/* Rules for the timed modes (Scrap Rush, King of the Junkyard) and arena gadgets (boost pads,
   bumpers). sim.js calls these; there are no graphics here. */
(function (root) {
  const SS = root.SS;
  const { dist } = SS;

  /* An open spot, away from scenery and (if asked) other vehicles. */
  function spot(sim, clear = 0) {
    const h = sim.arena.half - 5;
    for (let i = 0; i < 40; i++) {
      const x = (sim.rand() - 0.5) * 2 * h, z = (sim.rand() - 0.5) * 2 * h;
      if (SS.blocked(sim, { r: 2, y: 0 }, x, z)) continue;
      if (clear && sim.vehicles.some(v => v.alive && dist(v.x, v.z, x, z) < clear)) continue;
      return [x, z];
    }
    return sim.arena.pickups[0];
  }

  /* Wrecks come back a moment later, shielded so nobody can camp them. */
  function respawn(sim) {
    for (const v of sim.vehicles) {
      if (v.alive || sim.time - v.diedAt < 2.5) continue;
      const [x, z] = spot(sim, 14);
      for (const k in v.t) v.t[k] = 0;
      Object.assign(v, { alive: true, hp: v.maxHp, x, z, y: sim.height(x, z) + 1.5, vx: 0, vy: 0, vz: 0, w: 0, roll: 0, pitch: 0, rv: 0, pv: 0, grounded: false, h: Math.atan2(-x, -z), lastBy: null });
      v.t.shield = 2.5;
      sim.emit('revive', { id: v.id });
    }
  }

  SS.rules = {
    rush: {
      step(sim, dt) {
        respawn(sim);
        sim.scrapTimer = (sim.scrapTimer || 0) - dt;
        if (sim.scrapTimer <= 0 && sim.pickups.filter(p => p.kind === 'scrap').length < 16) {
          sim.scrapTimer = 0.45;
          const [x, z] = spot(sim); sim.addPickup('scrap', x, z);
        }
      },
      /* A wreck spills half of what it was carrying. */
      ko(sim, v) {
        const drop = Math.min(10, Math.floor(v.score.points / 2));
        v.score.points -= drop;
        for (let i = 0; i < Math.max(1, drop); i++) {
          const a = i / Math.max(1, drop) * 6.28, x = v.x + Math.sin(a) * 4, z = v.z + Math.cos(a) * 4;
          if (!SS.blocked(sim, { r: 0.5, y: v.y }, x, z)) sim.addPickup('scrap', x, z);
        }
      },
      goal(sim, v) {
        let best = null, d = 60;
        for (const p of sim.pickups) if (p.kind === 'scrap') { const k = dist(v.x, v.z, p.x, p.z); if (k < d) { d = k; best = p; } }
        return best;
      },
    },
    king: {
      step(sim, dt) {
        respawn(sim);
        if (!sim.zone || sim.time > sim.zone.until) {
          const old = sim.zone, list = sim.arena.crowns.filter(([x, z]) => !old || x !== old.x || z !== old.z);
          const [x, z] = list[(sim.rand() * list.length) | 0];
          sim.zone = { x, z, r: 9, until: sim.time + 22, goal: true };
          sim.emit('zone', { x, y: 0, z });
        }
        const inside = sim.vehicles.filter(v => v.alive && dist(v.x, v.z, sim.zone.x, sim.zone.z) < sim.zone.r);
        // Alone on the heap is worth double.
        for (const v of inside) v.score.points += dt * (inside.length === 1 ? 2 : 1);
        sim.zone.holders = inside.map(v => v.id);
      },
      goal: sim => sim.zone,
    },
  };

  SS.stepGadgets = (sim, dt) => {
    // Stamping presses: a warning circle, then a very heavy plate.
    for (const p of sim.arena.stampers || []) {
      const at = (sim.time + p.at) % p.every;
      if (at < dt) SS.arsenal.mark(sim, { x: p.x, z: p.z, r: p.r, life: 1.1, dmg: 30, up: 5, by: null, kind: 'stamp' });
    }
    for (const p of sim.arena.pads || []) {
      const s = Math.sin(p.rot), c = Math.cos(p.rot);
      for (const v of sim.vehicles) {
        if (!v.grounded || !v.alive || v.boss) continue;
        const dx = v.x - p.x, dz = v.z - p.z;
        if (Math.abs(dx * s + dz * c) > (p.long || 3.4) || Math.abs(dx * c - dz * s) > (p.wide || 2.6)) continue;
        if (p.belt) { v.vx += s * 16 * dt; v.vz += c * 16 * dt; continue; }
        v.vx += s * 60 * dt; v.vz += c * 60 * dt;
        v.t.boost = Math.max(v.t.boost, 0.6);
        if (sim.time - (v.hitLock.pad || -9) > 1) { v.hitLock.pad = sim.time; sim.emit('pad', { id: v.id, x: v.x, y: v.y, z: v.z }); }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
