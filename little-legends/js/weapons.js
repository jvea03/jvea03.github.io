/*
 * Each legend's signature attack. fire(g, w) is called when its cooldown ends:
 *   g = game, w = { lvl, evo, power, elems, x, y }   (x, y: where the attack starts)
 * elems are the extra elements the hit carries (more than one while fused).
 * The same functions drive your hero, fused legends and rescued helpers.
 */
(function () {
  const TAU = LL.TAU;

  const WEAPONS = {
    bonk: {
      cooldown: 1.05,
      fire(g, w) {
        const s = g.p.stats, reach = (w.evo ? 66 : 44 + w.lvl * 3) * s.area;
        const t = g.nearest(w.x, w.y, reach + 40);
        const aim = t ? Math.atan2(t.y - w.y, t.x - w.x) : Math.atan2(g.p.fy, g.p.fx);
        const swings = w.evo ? 1 : 1 + Math.min(3, s.extra + (w.lvl >= 3 ? 1 : 0));
        const half = w.evo ? Math.PI : 1.15;
        const dmg = (16 + w.lvl * 5) * (w.evo ? 1.5 : 1) * w.power;
        for (let k = 0; k < swings; k++) {
          // extra swings cover behind you, then the sides
          const a = aim + [0, Math.PI, Math.PI / 2, -Math.PI / 2][k];
          g.later(k * 0.11, () => {
            const x = g.p.x, y = g.p.y;
            LL.fx.shape({ kind: 'arc', follow: g.p, a, half, r: reach, color: w.elems.includes('burn') ? '#ff8a2a' : w.elems.includes('freeze') ? '#bdeaff' : w.elems.includes('shock') ? '#7ef4ff' : w.elems.includes('poison') ? '#b77bff' : '#fff4b0', life: 0.2 });
            g.eachNear(x, y, reach, e => {
              const da = Math.atan2(e.y - y, e.x - x) - a;
              if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) <= half) g.hit(e, dmg, { elems: w.elems, push: 90, from: g.p });
            });
            if (w.elems.includes('burn')) for (let i = -1; i <= 1; i++) g.zone({ kind: 'flame', x: x + Math.cos(a + i * 0.6) * reach * 0.75, y: y + Math.sin(a + i * 0.6) * reach * 0.75, r: 9, life: 1.6, dps: dmg * 0.5 });
            LL.audio.play('swing');
          });
        }
        if (w.evo) {
          for (let i = 0; i < 8; i++) {
            const a = aim + i * TAU / 8;
            g.shot({ x: w.x, y: w.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 7, dmg: dmg * 0.5, life: 0.55, pierce: 99, kind: 'wave', elems: w.elems });
          }
        }
      },
    },

    sparky: {
      cooldown: 0.9,
      fire(g, w) {
        const s = g.p.stats, range = 115 * Math.sqrt(s.area);
        const forks = (w.evo ? 3 : 1) + s.extra;
        const jumps = 2 + Math.floor(w.lvl / 2) + (w.evo ? 4 : 0);
        const dmg = (13 + w.lvl * 4) * (w.evo ? 1.3 : 1) * w.power;
        const used = new Set();
        let fired = false;
        for (let f = 0; f < forks; f++) {
          let from = w, e = g.nearest(w.x, w.y, range, used), power = dmg;
          for (let j = 0; e && j <= jumps; j++) {
            used.add(e);
            LL.fx.bolt(from.x, from.y - 4, e.x, e.y - 4, w.elems.includes('freeze') ? '#dff6ff' : '#7ef4ff');
            g.hit(e, power, { elems: w.elems, from });
            fired = true; from = { x: e.x, y: e.y }; power *= 0.88;
            e = g.nearest(from.x, from.y, 62 * s.area, used);
          }
        }
        if (fired) LL.audio.play('zap'); else return 0.15;
      },
    },

    ember: {
      cooldown: 1.25,
      fire(g, w) {
        const s = g.p.stats, reach = (w.evo ? 92 : 52 + w.lvl * 6) * s.area;
        const t = g.nearest(w.x, w.y, reach + 30);
        if (!t) return 0.15;
        const aim = Math.atan2(t.y - w.y, t.x - w.x), half = 0.42 + w.lvl * 0.03 + s.extra * 0.14;
        const dmg = (5 + w.lvl * 1.7) * (w.evo ? 1.4 : 1) * w.power;
        const dirs = w.evo ? [aim, aim + Math.PI] : [aim];
        for (let tick = 0; tick < 4; tick++) g.later(tick * 0.1, () => {
          const x = g.p.x, y = g.p.y;
          for (const a of dirs) {
            for (let i = 0; i < 9; i++) {
              const q = a + LL.rand(-half, half), v = reach * LL.rand(2.2, 3.4);
              LL.fx.spark(x + Math.cos(a) * 7, y + Math.sin(a) * 7 - 3, Math.cos(q) * v, Math.sin(q) * v, LL.pick(['#ffe45c', '#ff9a2a', '#ff5a2a']), 0.34, LL.pick([2, 3, 4]));
            }
            g.eachNear(x, y, reach, e => {
              const da = Math.atan2(e.y - y, e.x - x) - a;
              if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) <= half) g.hit(e, dmg, { elems: w.elems, from: g.p, quiet: tick % 2 === 1 });
            });
            if (w.evo && tick === 3) g.zone({ kind: 'flame', x: x + Math.cos(a) * reach * 0.7, y: y + Math.sin(a) * reach * 0.7, r: 18 * s.area, life: 2.5, dps: dmg * 2 });
          }
        });
        LL.audio.play('fire');
      },
    },

    spore: {
      cooldown: 1.5,
      fire(g, w) {
        const s = g.p.stats, clouds = 1 + s.extra + (w.lvl >= 3 ? 1 : 0) + (w.evo ? 1 : 0);
        const r = (w.evo ? 40 : 25 + w.lvl * 2) * s.area;
        const dps = (19 + w.lvl * 6) * (w.evo ? 1.4 : 1) * w.power;
        const used = new Set();
        for (let i = 0; i < clouds; i++) {
          const e = (i === 0 && g.nearest(w.x, w.y, 130, used)) || g.random(w.x, w.y, 100, used);
          if (e) used.add(e);
          const x = e ? e.x : w.x + LL.rand(-40, 40), y = e ? e.y : w.y + LL.rand(-40, 40);
          g.zone({ kind: 'cloud', x, y, r, life: 3 + w.lvl * 0.2, dps, elems: w.elems, drift: w.evo ? 26 : 0 });
        }
        LL.audio.play('cloud');
      },
    },

    quack: {
      cooldown: 1.1,
      fire(g, w) {
        const s = g.p.stats;
        const dmg = (17 + w.lvl * 6) * w.power, boom = (24 + w.lvl * 2.5) * s.area;
        const t = g.nearest(w.x, w.y, 160);
        if (!t && !w.evo) return 0.15;
        const aim = t ? Math.atan2(t.y - w.y, t.x - w.x) : 0;
        const n = w.evo ? 8 + s.extra * 2 : 1 + s.extra + (w.lvl >= 3 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const a = w.evo ? aim + i * TAU / n : aim + (i - (n - 1) / 2) * 0.24;
          g.shot({ x: w.x, y: w.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 4, dmg, life: 1.1, pierce: 0, kind: 'ball', boom, elems: w.elems });
        }
        LL.audio.play('cannon');
      },
    },

    frosty: {
      cooldown: 0.72,
      fire(g, w) {
        const s = g.p.stats;
        const dmg = (13 + w.lvl * 4) * (w.evo ? 1.5 : 1) * w.power;
        const t = g.nearest(w.x, w.y, 160);
        if (!t) return 0.15;
        const aim = Math.atan2(t.y - w.y, t.x - w.x);
        const n = 1 + s.extra + Math.floor(w.lvl / 2) + (w.evo ? 2 : 0);
        const elems = w.elems.includes('freeze') ? w.elems : w.elems.concat('freeze');
        for (let i = 0; i < n; i++) {
          const a = aim + (i - (n - 1) / 2) * 0.19;
          g.shot({ x: w.x, y: w.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: (w.evo ? 6 : 4) * Math.sqrt(s.area), dmg, life: 0.95, pierce: w.evo ? 5 : 1, kind: 'snow', elems, boom: w.evo ? 16 * s.area : 0 });
        }
        LL.audio.play('frost');
      },
    },

    nutmeg: {
      cooldown: 1.15,
      fire(g, w) {
        const s = g.p.stats;
        const t = g.nearest(w.x, w.y, 150);
        if (!t && !w.evo) return 0.15;
        const aim = t ? Math.atan2(t.y - w.y, t.x - w.x) : 0;
        const n = w.evo ? 8 + s.extra : 2 + s.extra + (w.lvl >= 3 ? 1 : 0);
        const dmg = (15 + w.lvl * 5) * (w.evo ? 1.2 : 1) * w.power;
        for (let i = 0; i < n; i++) {
          const a = w.evo ? aim + i * TAU / n : aim + (i - (n - 1) / 2) * 0.42;
          g.shot({ x: w.x, y: w.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: (w.evo ? 8 : 5) * Math.sqrt(s.area), dmg, life: 2.4, pierce: 99, kind: 'acorn', back: 0.42 * Math.sqrt(s.area), age: 0, elems: w.elems });
        }
        LL.audio.play('swing');
      },
    },

    ribbit: {
      cooldown: 0.85,
      fire(g, w) {
        const s = g.p.stats;
        if (!g.nearest(w.x, w.y, 170)) return 0.15;
        const n = 2 + s.extra + Math.floor(w.lvl / 2) + (w.evo ? 4 : 0);
        const dmg = (11 + w.lvl * 3.4) * (w.evo ? 1.3 : 1) * w.power;
        const start = Math.random() * TAU;
        for (let i = 0; i < n; i++) {
          const a = start + i * TAU / n;
          g.shot({ x: w.x, y: w.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, r: 5 * Math.sqrt(s.area), dmg, life: 1.7, pierce: w.evo ? 2 : 0, kind: 'bubble', home: 9, elems: w.elems, boom: w.evo ? 18 * s.area : 0 });
        }
        LL.audio.play('frost');
      },
    },

    digby: {
      cooldown: 1.05,
      fire(g, w) {
        const s = g.p.stats, n = 2 + s.extra + (w.lvl >= 3 ? 1 : 0) + (w.evo ? 2 : 0);
        const dmg = (24 + w.lvl * 9) * (w.evo ? 1.4 : 1) * w.power, boom = (30 + w.lvl * 3) * s.area * (w.evo ? 1.3 : 1);
        const used = new Set();
        for (let i = 0; i < n; i++) {
          const e = g.random(w.x, w.y, 120, used);
          if (e) used.add(e);
          // lands on an enemy when there is one, otherwise waits underfoot
          const x = e ? e.x : w.x + LL.rand(-30, 30), y = e ? e.y : w.y + LL.rand(-30, 30);
          g.zone({ kind: 'mine', x, y, r: 10, life: 5, dmg, boom, elems: w.elems });
        }
        LL.audio.play('click');
      },
    },

    sunny: {
      cooldown: 1.0,
      fire(g, w) {
        const s = g.p.stats, len = (w.evo ? 170 : 100 + w.lvl * 10) * Math.sqrt(s.area), width = (14 + w.lvl * 2) * s.area;
        const t = g.nearest(w.x, w.y, len);
        if (!t) return 0.15;
        const aim = Math.atan2(t.y - w.y, t.x - w.x), n = (w.evo ? 3 : 1) + s.extra;
        const dmg = (22 + w.lvl * 7) * (w.evo ? 1.2 : 1) * w.power;
        for (let i = 0; i < n; i++) g.beam(w.x, w.y - 3, aim + i * TAU / n, len, width, dmg, w.elems, '#ffd23c');
        LL.audio.play('zap');
      },
    },
  };

  /* Abilities picked up from level-up cards. state persists between frames. */
  const ABILITIES = {
    orbit(g, dt, lvl, evo, st) {
      const s = g.p.stats, n = 1 + Math.ceil(lvl / 2) + s.extra + (evo ? 4 : 0);
      st.a = (st.a || 0) + dt * (2.6 + lvl * 0.2) * Math.sqrt(s.haste);
      st.stars = st.stars || [];
      st.stars.length = 0;
      for (let i = 0; i < n; i++) {
        const outer = evo && i % 2, r = (outer ? 58 : 34) * Math.sqrt(s.area), a = st.a * (outer ? -0.8 : 1) + i * TAU / n;
        const x = g.p.x + Math.cos(a) * r, y = g.p.y + Math.sin(a) * r;
        st.stars.push(x, y);
        g.eachNear(x, y, evo ? 10 : 7, e => {
          if (g.t - (e.orbitAt || 0) < 0.4) return;
          e.orbitAt = g.t;
          g.hit(e, (9 + lvl * 4) * (evo ? 1.8 : 1), { push: 60, from: g.p, elems: [] });
        });
      }
    },
    skyzap(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 1 : st.cd) - dt * g.p.stats.haste;
      if (st.cd > 0) return;
      st.cd = 2.6 - lvl * 0.25;
      const n = Math.ceil(lvl / 2) * (evo ? 2 : 1) + g.p.stats.extra, used = new Set();
      for (let i = 0; i < n; i++) {
        const e = g.random(g.p.x, g.p.y, 150, used);
        if (!e) break;
        used.add(e);
        LL.fx.bolt(e.x + LL.rand(-20, 20), e.y - 100, e.x, e.y, '#ffe45c');
        LL.fx.ring(e.x, e.y, 14, '#ffe45c', 0.2);
        g.hit(e, 24 + lvl * 9, { from: g.p, elems: [] });
        if (evo) g.explode(e.x, e.y, 30 * g.p.stats.area, 40, '#ffe45c');
        LL.audio.play('zap');
      }
    },
    trail(g, dt, lvl, evo, st) {
      st.cd = (st.cd || 0) - dt;
      if (st.cd > 0 || !g.p.moving) return;
      st.cd = 0.14;
      g.zone({ kind: 'flame', x: g.p.x, y: g.p.y + 5, r: (evo ? 17 : 6 + lvl) * g.p.stats.area, life: 1.2 + lvl * 0.25 + (evo ? 1 : 0), dps: (10 + lvl * 6) * (evo ? 2 : 1) });
    },
    nova(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 2 : st.cd) - dt * g.p.stats.haste;
      if (st.cd > 0) return;
      st.cd = (5.2 - lvl * 0.4) * (evo ? 0.55 : 1);
      const r = (40 + lvl * 9) * g.p.stats.area * (evo ? 1.5 : 1);
      LL.fx.ring(g.p.x, g.p.y, r, '#bdeaff', 0.45);
      g.eachNear(g.p.x, g.p.y, r, e => g.hit(e, 9 + lvl * 6, { elems: ['freeze'], sure: true, push: 70, from: g.p }));
      LL.audio.play('frost');
    },
    disc(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 0.5 : st.cd) - dt * g.p.stats.haste;
      if (st.cd > 0) return;
      st.cd = 3.4 - lvl * 0.25;
      const s = g.p.stats, n = Math.ceil(lvl / 2) + (evo ? 3 : 0);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        g.shot({ x: g.p.x, y: g.p.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: (evo ? 9 : 6) * Math.sqrt(s.area), dmg: (8 + lvl * 4) * (evo ? 1.6 : 1), life: 2.6 + (evo ? 1 : 0), pierce: 999, kind: 'saucer', bounce: true, again: 0, elems: [] });
      }
      LL.audio.play('swing');
    },
    hive(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 0.5 : st.cd) - dt * g.p.stats.haste;
      if (st.cd > 0 || !g.nearest(g.p.x, g.p.y, 160)) return;
      st.cd = 1.7 - lvl * 0.1;
      const n = 1 + Math.floor(lvl / 2) + (evo ? 4 : 0) + g.p.stats.extra;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        g.shot({ x: g.p.x, y: g.p.y - 6, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 4, dmg: (8 + lvl * 3.5) * (evo ? 1.5 : 1), life: 2, pierce: evo ? 1 : 0, kind: 'bee', home: 10, elems: [] });
      }
    },
    meteor(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 1.5 : st.cd) - dt * g.p.stats.haste;
      if (st.cd > 0) return;
      st.cd = 3.6 - lvl * 0.3;
      const n = Math.ceil(lvl / 2) + g.p.stats.extra + (evo ? 3 : 0), r = (26 + lvl * 3) * g.p.stats.area * (evo ? 1.3 : 1), used = new Set();
      for (let i = 0; i < n; i++) {
        const e = g.random(g.p.x, g.p.y, 150, used);
        if (!e) break;
        used.add(e);
        const x = e.x, y = e.y;
        LL.fx.ring(x, y, r, '#ff9a2a', 0.45);
        g.later(0.45 + i * 0.08, () => {
          for (let k = 0; k < 8; k++) LL.fx.spark(x + 40 - k * 5, y - 80 + k * 10, -60, 120, k % 2 ? '#ffd23c' : '#ff7a2a', 0.2, 3);
          g.explode(x, y, r, (30 + lvl * 12) * (evo ? 1.5 : 1) * g.p.stats.damage, '#ff9a2a');
          if (evo) g.zone({ kind: 'flame', x, y, r: r * 0.6, life: 1.8, dps: 30 });
        });
      }
    },
    beam(g, dt, lvl, evo, st) {
      st.cd = (st.cd == null ? 1 : st.cd) - dt * g.p.stats.haste;
      st.a = (st.a || 0) + 0.9; // turns a little every frame so each shot sweeps somewhere new
      if (st.cd > 0) return;
      st.cd = 2.8 - lvl * 0.2;
      const n = evo ? 6 : lvl >= 3 ? 2 : 1, len = (90 + lvl * 14) * Math.sqrt(g.p.stats.area);
      const colors = ['#ff5a8a', '#ffd23c', '#59e1ff', '#7dff8f', '#c99bff', '#ff9a2a'];
      for (let i = 0; i < n; i++) g.beam(g.p.x, g.p.y - 3, st.a * 0.05 + i * TAU / n, len, (7 + lvl) * g.p.stats.area, (16 + lvl * 8) * (evo ? 1.5 : 1), [], colors[i % colors.length]);
      LL.audio.play('zap');
    },
  };
  const EVOLVED = { orbit: 'galaxy', skyzap: 'stormcrown', trail: 'comet', nova: 'winter', disc: 'dinner', hive: 'royal', meteor: 'doomsnack', beam: 'prism' };

  LL.WEAPONS = WEAPONS;
  LL.ABILITIES = ABILITIES;
  LL.EVOLVED = EVOLVED;
})();
