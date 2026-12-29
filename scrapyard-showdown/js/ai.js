/* Computer drivers. Each style picks its target differently, then they all share the same
   steering, obstacle dodging and unsticking. */
(function (root) {
  const SS = root.SS;
  const { clamp, wrap, dist, hyp } = SS;

  function blocked(sim, v, x, z) {
    const a = sim.arena, pad = v.r + 0.4;
    if (Math.abs(x) > a.half - pad || Math.abs(z) > a.half - pad) return true;
    if (a.circles.some(c => dist(x, z, c.x, c.z) < c.r + pad)) return true;
    for (const b of a.boxes) {
      const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * c - dz * s) < b.hx + pad && Math.abs(dx * s + dz * c) < b.hz + pad) return true;
    }
    return sim.height(x, z) - v.y > 1.3;
  }

  SS.blocked = blocked;

  const alive = (sim, v) => sim.vehicles.filter(o => o !== v && o.alive && !o.buried && !(v.team && v.team === o.team));
  const nearest = (v, list, weigh) => {
    let best = null, score = Infinity;
    for (const o of list) {
      const s = dist(v.x, v.z, o.x, o.z) * (weigh ? weigh(o) : 1);
      if (s < score) { score = s; best = o; }
    }
    return best;
  };

  function choose(sim, v, ai) {
    const foes = alive(sim, v), hurt = v.hp / v.maxHp;
    ai.foe = null; ai.goal = null; ai.flee = false;
    if (ai.style === 'dummy') return;
    const repair = nearest(v, sim.pickups.filter(p => p.kind === 'repair'));
    if (repair && hurt < (ai.style === 'rammer' ? 0.3 : 0.55) && dist(v.x, v.z, repair.x, repair.z) < 45) { ai.goal = repair; }
    const lastFoe = v.lastBy !== null && sim.vehicles[v.lastBy] && sim.vehicles[v.lastBy].alive ? sim.vehicles[v.lastBy] : null;
    // A small preference against everyone piling onto the player.
    const fair = o => (o.isPlayer ? (sim.diff.think > 0.4 ? 1.7 : sim.diff.think > 0.2 ? 1.4 : 1.05) : 1);
    switch (ai.style) {
      case 'rammer': ai.foe = nearest(v, foes, o => fair(o) * (1400 / o.stats.mass)); break;
      case 'hunter': ai.foe = nearest(v, foes, o => fair(o) * (0.3 + o.hp / o.maxHp)); break;
      case 'revenge': ai.foe = lastFoe || nearest(v, foes, fair); break;
      case 'sneak':
        ai.foe = nearest(v, foes, o => {
          const toMe = Math.atan2(v.x - o.x, v.z - o.z);
          return fair(o) * (0.4 + Math.abs(Math.cos(wrap(toMe - o.h))) * 0.4 + (Math.cos(wrap(toMe - o.h)) > 0.7 ? 0.8 : 0));
        });
        break;
      case 'collector': {
        const goodie = nearest(v, sim.pickups);
        if (goodie && dist(v.x, v.z, goodie.x, goodie.z) < 30) ai.goal = ai.goal || goodie;
        ai.foe = nearest(v, foes, fair);
        break;
      }
      case 'coward':
        ai.foe = nearest(v, foes, fair);
        if (ai.foe && (dist(v.x, v.z, ai.foe.x, ai.foe.z) < 9 || hurt < 0.3) && foes.length > 2) ai.flee = true;
        break;
      case 'showoff': {
        ai.foe = nearest(v, foes, fair);
        if (sim.rand() < 0.06 && !ai.stunt) {
          const r = sim.arena.ramps[(sim.rand() * sim.arena.ramps.length) | 0];
          ai.stunt = { r, stage: 0, until: sim.time + 7 };
        }
        break;
      }
      default: ai.foe = nearest(v, foes, fair);
    }
    // Timed modes: go for the prize, unless this one mostly enjoys hitting people.
    if (sim.rules && sim.rand() < (ai.style === 'rammer' || ai.style === 'revenge' ? 0.55 : 0.85)) {
      const g = sim.rules.goal(sim, v);
      if (g && !ai.goal) { ai.goal = g; ai.flee = false; }
      // Already on the heap? Fight for it.
      if (g && g.goal && dist(v.x, v.z, g.x, g.z) < g.r * 0.6) ai.goal = null;
    }
    // When only a couple are left, or the rust storm is on, stop running and fight.
    if (foes.length <= 2 && ai.style === 'coward' && hurt > 0.3) ai.flee = false;
  }

  SS.think = (sim, v, dt) => {
    const ai = v.ai, inp = v.input;
    inp.fire = false; inp.fireRear = false; inp.ability = false; inp.brake = false;
    if (ai.style === 'dummy') { inp.steer = 0; inp.throttle = 0; return; }
    ai.clock = (ai.clock || 0) - dt;
    if (ai.clock <= 0) { ai.clock = sim.diff.think + sim.rand() * 0.25; choose(sim, v, ai); }

    let tx = 0, tz = 0, throttle = 1;
    const foe = ai.foe && ai.foe.alive ? ai.foe : null;
    if (ai.stunt && sim.time < ai.stunt.until) {
      const r = ai.stunt.r, sx = Math.sin(r.rot), cz = Math.cos(r.rot);
      const lead = ai.stunt.stage ? r.len : -r.len * 1.3;
      tx = r.x + sx * lead; tz = r.z + cz * lead;
      if (dist(v.x, v.z, tx, tz) < 5) { if (ai.stunt.stage) ai.stunt = null; else ai.stunt.stage = 1; }
    } else if (ai.goal && (ai.goal === sim.zone || sim.pickups.includes(ai.goal))) {
      ai.stunt = null; tx = ai.goal.x; tz = ai.goal.z;
    } else if (foe && ai.flee) {
      const away = Math.atan2(v.x - foe.x, v.z - foe.z);
      tx = v.x + Math.sin(away) * 14; tz = v.z + Math.cos(away) * 14;
      if (Math.abs(tx) > 42 || Math.abs(tz) > 42) { tx = -v.z * 0.6; tz = v.x * 0.6; }
    } else if (foe) {
      const lead = clamp(dist(v.x, v.z, foe.x, foe.z) / Math.max(12, v.stats.top), 0, 0.9);
      tx = foe.x + foe.vx * lead; tz = foe.z + foe.vz * lead;
    } else {
      tx = Math.sin(sim.time * 0.3 + v.id) * 25; tz = Math.cos(sim.time * 0.23 + v.id * 2) * 25;
    }
    if (sim.storm && hyp(v.x, v.z) > sim.storm.r - 5) { tx = 0; tz = 14 * (v.id % 2 ? 1 : -1); }

    let want = Math.atan2(tx - v.x, tz - v.z);
    // Dodge: if the way ahead is blocked, try headings further and further either side.
    const look = 4 + v.speed * 0.45;
    const clear = a => !blocked(sim, v, v.x + Math.sin(a) * look, v.z + Math.cos(a) * look) &&
      !blocked(sim, v, v.x + Math.sin(a) * look * 0.5, v.z + Math.cos(a) * look * 0.5) &&
      !sim.marks.some(m => dist(v.x + Math.sin(a) * look * 0.7, v.z + Math.cos(a) * look * 0.7, m.x, m.z) < m.r + 1 && dist(v.x, v.z, m.x, m.z) > m.r) &&
      !sim.sweepers.some(s => dist(v.x + Math.sin(a) * look * 0.7, v.z + Math.cos(a) * look * 0.7, s.px, s.pz) < s.r + 2);
    if (!ai.stunt && !clear(want)) {
      for (let k = 1; k <= 6; k++) {
        if (clear(want + k * 0.42)) { want += k * 0.42; break; }
        if (clear(want - k * 0.42)) { want -= k * 0.42; break; }
      }
    }
    const off = wrap(want - v.h);
    let steer = clamp(-off * 2.2, -1, 1);
    if (Math.abs(off) > 1.9 && v.vf > 9) inp.brake = true;
    else if (Math.abs(off) > 2.3 && v.vf < 6) { throttle = -0.8; steer = -steer; }
    else if (Math.abs(off) > 1) throttle = 0.65;

    // Unstick: pushing but not moving means back out and turn.
    if (v.speed < 1.8 && Math.abs(throttle) > 0.3 && v.grounded) ai.stuck = (ai.stuck || 0) + dt;
    else ai.stuck = Math.max(0, (ai.stuck || 0) - dt * 2);
    if (ai.stuck > 0.8) { ai.back = 0.9; ai.stuck = 0; ai.dir = sim.rand() < 0.5 ? -1 : 1; ai.stunt = null; ai.tries = (ai.tries || 0) + 1; }
    if (ai.tries > 4) { ai.tries = 0; sim.reset(v); }
    if (v.speed > 12) ai.tries = 0;
    if (ai.back > 0) { ai.back -= dt; throttle = -1; steer = ai.dir; inp.brake = false; }

    inp.steer = steer; inp.throttle = throttle;

    if (!foe) return;
    const d = dist(v.x, v.z, foe.x, foe.z), bearing = wrap(Math.atan2(foe.x - v.x, foe.z - v.z) - v.h);
    const ahead = Math.abs(bearing) < 0.35, behind = Math.abs(bearing) > 2.6;
    const weapon = slot => SS.PARTS[slot][v.loadout[slot]].weapon;
    for (const [slot, facing] of [['front', ahead], ['rear', behind]]) {
      const w = weapon(slot);
      if ((w === 'cannon' && facing && d < 28) || (w === 'glove' && facing && d < 9) ||
          (w === 'spinner' && d < 9) || (w === 'saw' && facing && d < 26) || (w === 'rocket' && facing && d < 34 && d > 7) || (w === 'flame' && facing && d < 13) || (w === 'bees' && d < 20) || (w === 'mine' && behind && d < 14) || (w === 'magnet' && slot === 'front' && ahead && d < 15 && d > 5)) inp[slot === 'front' ? 'fire' : 'fireRear'] = true;
      if (w === 'oil' && behind && d < 16) inp.fireRear = true;
    }
    const ab = v.loadout.ability;
    if (ab === 'turbo') inp.ability = (ahead && d > 8 && d < 24 && !ai.flee) || (ai.flee && d < 10);
    else if (ab === 'hop') inp.ability = d < 8 && v.speed > 8 && sim.rand() < 0.08;
    else if (ab === 'horn') inp.ability = d < 8;
    else if (ab === 'zap') inp.ability = d < 12;
    else if (ab === 'vac') inp.ability = d < 10;
    else if (ab === 'dig') inp.ability = d < 9;
    else if (ab === 'decree') inp.ability = d < 30;
    else if (ab === 'shield') inp.ability = d < 9 && v.hp < v.maxHp * 0.7;
  };
})(typeof window !== 'undefined' ? window : globalThis);
