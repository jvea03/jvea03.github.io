/*
 * Every world's two bosses. Every attack is drawn on the ground before it lands.
 * A boss is an enemy with its own update(g, e, dt), plus the settings that make it different.
 */
(function () {
  const TAU = LL.TAU;

  /* is (px, py) inside the strip that starts at (x, y), points along a, len long and w wide? */
  function inStrip(px, py, x, y, a, len, w) {
    const dx = px - x, dy = py - y, along = dx * Math.cos(a) + dy * Math.sin(a), side = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
    return along > 0 && along < len && side < w / 2 + 3;
  }
  LL.inStrip = inStrip;

  const ATTACKS = {
    slam(g, b, rage) {
      const r = rage ? 92 : 74;
      g.telegraph({ kind: 'circle', follow: b, x: b.x, y: b.y, r, time: 1.0, damage: 28, color: '#ff4d4d',
        done: () => { LL.fx.quake(7); LL.audio.play('boom'); LL.fx.burst(b.x, b.y + 12, b.boss.dust, 40, 170, 0.5); } });
      return 1.8;
    },
    rain(g, b, rage) {
      const n = rage ? 12 : 8, color = b.boss.tint;
      for (let i = 0; i < n; i++) {
        const x = i < 2 ? g.p.x : g.p.x + LL.rand(-120, 120), y = i < 2 ? g.p.y : g.p.y + LL.rand(-100, 100);
        g.later(i * 0.14, () => g.telegraph({ kind: 'circle', x, y, r: 24, time: 1.1, damage: 20, color,
          done: () => { LL.fx.burst(x, y, color, 14, 90); LL.audio.play('cloud'); } }));
      }
      return 2.6;
    },
    ring(g, b, rage) {
      const volleys = rage ? 3 : 2, n = rage ? 22 : 16;
      g.telegraph({ kind: 'warn', follow: b, x: b.x, y: b.y, r: 30, time: 0.7, color: b.boss.tint });
      for (let v = 0; v < volleys; v++) g.later(0.7 + v * 0.55, () => {
        for (let i = 0; i < n; i++) {
          const a = i * TAU / n + v * TAU / n / 2;
          g.enemyShot(b.x, b.y, Math.cos(a) * 68, Math.sin(a) * 68, b.boss.shotDamage, b.boss.shot, 5);
        }
        LL.audio.play('cannon');
      });
      return 1.2 + volleys * 0.55;
    },
    spiral(g, b, rage) {
      const n = rage ? 48 : 32, arms = rage ? 3 : 2;
      g.telegraph({ kind: 'warn', follow: b, x: b.x, y: b.y, r: 30, time: 0.6, color: b.boss.tint });
      for (let i = 0; i < n; i++) g.later(0.6 + i * 0.07, () => {
        for (let k = 0; k < arms; k++) {
          const a = i * 0.27 + k * TAU / arms;
          g.enemyShot(b.x, b.y, Math.cos(a) * 62, Math.sin(a) * 62, b.boss.shotDamage, b.boss.shot, 5);
        }
      });
      return 0.6 + n * 0.07 + 0.4;
    },
    cross(g, b, rage) {
      const n = rage ? 8 : 4, len = 260, w = 26, color = b.boss.tint;
      const base = Math.atan2(g.p.y - b.y, g.p.x - b.x), x = b.x, y = b.y;
      for (let i = 0; i < n; i++) {
        const a = base + i * TAU / n;
        g.telegraph({ kind: 'line', x, y, a, len, w, time: 1.1, color, done: () => {
          if (inStrip(g.p.x, g.p.y, x, y, a, len, w)) g.hurt(24);
          LL.fx.shape({ kind: 'beam', x, y, a, len, w, color, life: 0.3 });
          if (i === 0) { LL.fx.quake(5); LL.audio.play('boom'); }
        } });
      }
      return 2.2;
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
      LL.fx.ring(b.x, b.y, 55, b.boss.dust, 0.5);
      g.banner(b.boss.shout, '', 1.4);
      return 1.5;
    },
  };
  function fight(g, b, dt) {
    const rage = b.hp < b.maxHp * 0.5;
    if (rage && !b.raged) { b.raged = true; g.banner(b.boss.fury[0], b.boss.fury[1], 2); LL.fx.quake(7); LL.audio.play('warn'); b.cd = 1.5; b.step = 3; }
    if (b.dash) {
      b.x += b.dash.vx * dt; b.y += b.dash.vy * dt; b.dash.t -= dt;
      LL.fx.burst(b.x, b.y + 18, b.boss.dust, 2, 40);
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

  // the halfway boss is lighter; the final boss of a world is the long fight
  const mid = dps => LL.clamp(dps * 24, 2500, 16000);
  const final = dps => LL.clamp(dps * 32, 10000, 50000);
  const boss = (name, sprite, o) => Object.assign({
    name, update: fight, health: o.big ? final : mid, shotDamage: o.big ? 14 : 10, shot: 'spore', swarm: 2, tint: '#d14fe0', dust: '#c9a877',
    def: { name, sprite, hp: 1, speed: o.speed, damage: o.big ? 26 : 16, r: o.big ? 20 : 15, xp: 0, puff: o.puff, heavy: true, scale: o.scale },
  }, o);

  LL.BOSSES = {
    queen: boss('Queen Honeybottom', 'queen', { speed: 34, puff: '#ffcf2e', quip: '"Who has been bonking my bees?"', order: ['charge', 'ring', 'charge', 'summon'], shot: 'seed', tint: '#ff9ae8', minions: ['buzzby'], shout: '"Ladies! Sting!"', fury: ['The Queen is BUZZING MAD', 'Watch the dives'] }),
    baron: boss('Baron Von Toadstool', 'baron', { big: true, speed: 24, puff: '#b443a4', quip: '"You have trampled my lawn for the LAST time."', order: ['slam', 'ring', 'charge', 'rain', 'summon'], minions: ['puffball', 'grumpcap', 'grumpcap'], shout: '"Minions! Assemble!"', fury: ['The Baron is FURIOUS', 'His mustache bristles'], defeat: '"Fine. Keep the lawn."' }),

    pete: boss('Prickly Pete', 'cactus', { scale: 2.6, speed: 30, puff: '#4fa84a', quip: '"Free hugs. No refunds."', order: ['ring', 'slam', 'charge', 'summon'], shot: 'seed', tint: '#8fd455', dust: '#d8b266', minions: ['scorp'], shout: '"Scoot, boys!"', fury: ['Pete is bristling', 'Extra pointy now'] }),
    sheriff: boss('Sheriff Sandclaw', 'sheriff', { big: true, speed: 28, puff: '#e0803a', quip: '"This desert only has room for one hat."', order: ['charge', 'cross', 'ring', 'charge', 'summon'], shot: 'seed', tint: '#ffb03c', dust: '#d8b266', minions: ['scorp', 'cactus'], shout: '"Deputies!"', fury: ['The Sheriff is riled', 'Draw!'], defeat: '"Partner... I need a nap."' }),

    waddles: boss('Big Waddles', 'penguin', { scale: 2.6, speed: 38, puff: '#3a4a72', quip: '"Nobody slides past Waddles."', order: ['charge', 'charge', 'ring', 'summon'], shot: 'snow', tint: '#59c8ff', dust: '#eefaff', minions: ['penguin'], shout: '"HONK."', fury: ['Waddles is flapping', 'Belly slides incoming'] }),
    jarl: boss('Jarl Brrr', 'jarl', { big: true, speed: 23, puff: '#9ed8ff', quip: '"Shut the door. You are letting the warm in."', order: ['slam', 'spiral', 'rain', 'cross', 'summon'], shot: 'snow', tint: '#59c8ff', dust: '#eefaff', minions: ['snowling', 'penguin'], shout: '"Frost guard!"', fury: ['The Jarl is ICE COLD', 'Chattering with rage'], defeat: '"...Is that cocoa?"' }),

    rocco: boss('Rocco the Rockslide', 'boulder', { scale: 2.4, speed: 28, puff: '#6a5560', quip: '"I was having a lovely nap."', order: ['charge', 'slam', 'charge', 'rain'], tint: '#ff7a2a', dust: '#8a6a6a', minions: ['cinder'], shout: '"Pebbles!"', fury: ['Rocco is heating up', 'Get out of the way'] }),
    magmama: boss('Magmama', 'magmama', { big: true, speed: 24, puff: '#ff5a1f', quip: '"You will eat something before you fight me."', order: ['rain', 'spiral', 'slam', 'charge', 'summon'], tint: '#ff7a2a', dust: '#ff9a3c', minions: ['cinder', 'cinder', 'magboom'], shout: '"Kids! Dinner!"', fury: ['Magmama is BOILING', 'You did not finish your plate'], defeat: '"Take a sweater at least."' }),

    zorp: boss('Captain Zorp', 'saucerette', { scale: 2.6, speed: 36, puff: '#59e1ff', quip: '"Take me to your snacks."', order: ['cross', 'ring', 'charge', 'summon'], tint: '#59e1ff', dust: '#c99bff', minions: ['blip'], shout: '"Beam down!"', fury: ['Zorp is overloading', 'Beep beep BEEP'] }),
    nebula: boss('The Nebula Nanny', 'nebula', { big: true, speed: 26, puff: '#d86bff', quip: '"Bedtime. For the whole universe."', order: ['spiral', 'cross', 'rain', 'charge', 'ring', 'summon'], tint: '#d86bff', dust: '#c99bff', minions: ['wisp', 'blip'], shout: '"Little stars, fetch!"', fury: ['The Nanny is CROSS', 'No more stories'], defeat: '"Five more minutes, then."' }),
  };
})();
