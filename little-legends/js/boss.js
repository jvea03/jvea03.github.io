/*
 * The meadow bosses. Every attack is drawn on the ground before it lands.
 * A boss is an enemy with its own update(g, e, dt), plus the settings that make it different.
 */
(function () {
  const TAU = LL.TAU;

  const ATTACKS = {
    slam(g, b, rage) {
      const r = rage ? 92 : 74;
      g.telegraph({ kind: 'circle', follow: b, x: b.x, y: b.y, r, time: 1.0, damage: 28, color: '#ff4d4d',
        done: () => { LL.fx.quake(7); LL.audio.play('boom'); LL.fx.burst(b.x, b.y + 12, '#c9a877', 40, 170, 0.5); } });
      return 1.8;
    },
    rain(g, b, rage) {
      const n = rage ? 12 : 8;
      for (let i = 0; i < n; i++) {
        const x = i < 2 ? g.p.x : g.p.x + LL.rand(-120, 120), y = i < 2 ? g.p.y : g.p.y + LL.rand(-100, 100);
        g.later(i * 0.14, () => g.telegraph({ kind: 'circle', x, y, r: 24, time: 1.1, damage: 20, color: '#d14fe0',
          done: () => { LL.fx.burst(x, y, '#e98aff', 14, 90); LL.audio.play('cloud'); } }));
      }
      return 2.6;
    },
    ring(g, b, rage) {
      const volleys = rage ? 3 : 2, n = rage ? 22 : 16;
      g.telegraph({ kind: 'warn', follow: b, x: b.x, y: b.y, r: 30, time: 0.7, color: '#ff9ae8' });
      for (let v = 0; v < volleys; v++) g.later(0.7 + v * 0.55, () => {
        for (let i = 0; i < n; i++) {
          const a = i * TAU / n + v * TAU / n / 2;
          g.enemyShot(b.x, b.y, Math.cos(a) * 68, Math.sin(a) * 68, b.boss.shotDamage, b.boss.shot, 5);
        }
        LL.audio.play('cannon');
      });
      return 1.2 + volleys * 0.55;
    },
    charge(g, b, rage) {
      const a = Math.atan2(g.p.y - b.y, g.p.x - b.x), len = 230;
      g.telegraph({ kind: 'line', follow: b, x: b.x, y: b.y, a, len, w: 40, time: 0.9, color: '#ff8a2a',
        done: () => { b.dash = { vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, t: len / 330 }; LL.audio.play('cannon'); } });
      return 2.2;
    },
    summon(g, b, rage) {
      const n = b.boss.swarm * (rage ? 5 : 3);
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n;
        g.spawn(b.boss.minions[i % b.boss.minions.length], b.x + Math.cos(a) * 50, b.y + Math.sin(a) * 50);
      }
      LL.fx.ring(b.x, b.y, 55, '#c9a877', 0.5);
      g.banner(b.boss.shout, '', 1.4);
      return 1.5;
    },
  };
  function fight(g, b, dt) {
    const rage = b.hp < b.maxHp * 0.5;
    if (rage && !b.raged) { b.raged = true; g.banner(b.boss.fury[0], b.boss.fury[1], 2); LL.fx.quake(7); LL.audio.play('warn'); b.cd = 1.5; b.step = 3; }
    if (b.dash) {
      b.x += b.dash.vx * dt; b.y += b.dash.vy * dt; b.dash.t -= dt;
      LL.fx.burst(b.x, b.y + 18, '#c9a877', 2, 40);
      if (LL.dist2(b, g.p) < (b.r + 6) ** 2) g.hurt(b.damage + 4);
      if (b.dash.t <= 0) b.dash = null;
      g.clampToWorld(b);
      return;
    }
    b.cd -= dt;
    if (b.busy > 0) b.busy -= dt;
    else {
      const dx = g.p.x - b.x, dy = g.p.y - b.y, d = Math.hypot(dx, dy) || 1;
      const v = b.speed * (rage ? 1.35 : 1) * (b.chill > 0 ? 0.7 : 1) * (d > 200 ? 2.2 : 1);
      b.x += dx / d * v * dt; b.y += dy / d * v * dt; b.face = dx < 0 ? -1 : 1;
    }
    if (b.cd <= 0) {
      const name = b.boss.order[b.step++ % b.boss.order.length];
      b.busy = ATTACKS[name](g, b, rage);
      b.cd = b.busy + (rage ? 0.7 : 1.4);
    }
  }

  LL.BOSSES = {
    queen: {
      name: 'Queen Honeybottom',
      quip: '"Who has been bonking my bees?"',
      def: { name: 'Queen Honeybottom', sprite: 'queen', hp: 1, speed: 34, damage: 16, r: 15, xp: 0, puff: '#ffcf2e', heavy: true },
      health: dps => LL.clamp(dps * 24, 2500, 16000),
      order: ['charge', 'ring', 'charge', 'summon'], shot: 'seed', shotDamage: 10,
      minions: ['buzzby'], swarm: 2, shout: '"Ladies! Sting!"', fury: ['The Queen is BUZZING MAD', 'Watch the dives'],
      update: fight,
    },
    baron: {
      name: 'Baron Von Toadstool',
      quip: '"You have trampled my lawn for the LAST time."',
      def: { name: 'Baron Von Toadstool', sprite: 'baron', hp: 1, speed: 24, damage: 26, r: 20, xp: 0, puff: '#b443a4', heavy: true },
      health: dps => LL.clamp(dps * 32, 10000, 50000),
      order: ['slam', 'ring', 'charge', 'rain', 'summon'], shot: 'spore', shotDamage: 14,
      minions: ['puffball', 'grumpcap', 'grumpcap'], swarm: 2, shout: '"Minions! Assemble!"', fury: ['The Baron is FURIOUS', 'His mustache bristles'],
      update: fight,
    },
  };
})();
