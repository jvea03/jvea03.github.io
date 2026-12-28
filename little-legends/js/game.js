/* One run: the player, the horde, the rules. No drawing here (render.js) and no menus (ui.js). */
(function () {
  const TAU = LL.TAU, CELL = 40, MAX_GEMS = 220;
  const CAGE_TIMES = [60, 200, 340, 480];
  const FUSE_TIME = 15, FIRST_FUSE = 15;

  class Game {
    constructor(heroId, worldId, hooks) {
      const hero = LL.HEROES[heroId], world = LL.WORLDS[worldId || 'meadows'];
      this.heroId = heroId; this.hero = hero; this.world = world; this.hooks = hooks || {};
      this.t = 0; this.kills = 0; this.damageDone = 0; this.over = false; this.won = false;
      this.p = {
        x: world.w / 2, y: world.h / 2, r: 5, fx: 1, fy: 0, face: 1, moving: false, inv: 0,
        hp: hero.stats.hp, maxHp: hero.stats.hp, level: 1, xp: 0, need: 6, bubble: 0, bubbleCd: 0,
        stats: { damage: 1, haste: 1, move: 1, regen: hero.stats.regen || 0, crit: 0.05 + (hero.stats.crit || 0), extra: 0, area: 1, magnet: (hero.stats.magnet || 1), armor: hero.stats.armor || 0 },
      };
      this.weapon = { id: heroId, lvl: 1, evo: false, cd: 0.3 };
      this.taken = {}; this.evolved = []; this.abilityState = {};
      this.enemies = []; this.shots = []; this.foeShots = []; this.zones = []; this.gems = []; this.items = []; this.tele = [];
      this.timers = []; this.grid = new Map();
      this.spawnDebt = 0; this.waveIndex = 0; this.eventIndex = 0; this.hazardAt = world.hazard.from;
      this.pendingLevels = 0; this.tally = 0; this.midDone = false; this.boss = null; this.bossState = 'none'; this.endAt = 0;
      // Legend Fusion
      this.cage = null; this.cageIndex = 0; this.friends = []; this.helper = null; this.fusion = null;
      this.charge = 0; this.partnerIndex = 0; this.everFused = false; this.unlockedNow = [];
      this.recentDamage = 0; this.dps = 0;
      LL.fx.reset();
    }

    /* ---------- helpers used by weapons and bosses ---------- */
    later(delay, fn) { this.timers.push({ at: this.t + delay, fn }); }
    banner(title, sub, time) { if (this.hooks.banner) this.hooks.banner(title, sub, time || 2.2); }
    buildGrid() {
      const g = this.grid;
      g.forEach(list => { list.length = 0; });
      for (const e of this.enemies) {
        const k = Math.floor(e.x / CELL) * 1000 + Math.floor(e.y / CELL);
        let list = g.get(k);
        if (!list) g.set(k, (list = []));
        list.push(e);
      }
    }
    eachNear(x, y, r, fn) {
      const reach = r + 22; // the largest enemy radius
      for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx++)
        for (let cy = Math.floor((y - reach) / CELL); cy <= Math.floor((y + reach) / CELL); cy++) {
          const list = this.grid.get(cx * 1000 + cy);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const e = list[i];
            if (!e.dead && (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) <= (r + e.r) * (r + e.r)) fn(e);
          }
        }
    }
    nearest(x, y, range, skip) {
      let best = null, bd = range * range;
      for (const e of this.enemies) {
        if (e.dead || (skip && skip.has(e))) continue;
        const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    beam(x, y, a, len, w, dmg, elems, color) {
      LL.fx.shape({ kind: 'beam', x, y, a, len, w, color, life: 0.22 });
      for (const e of this.enemies) if (!e.dead && LL.inStrip(e.x, e.y, x, y, a, len, w + e.r * 2)) this.hit(e, dmg, { elems, from: this.p, push: 30 });
    }
    random(x, y, range, skip) {
      const list = this.enemies.filter(e => !e.dead && !(skip && skip.has(e)) && (e.x - x) ** 2 + (e.y - y) ** 2 < range * range);
      return list.length ? LL.pick(list) : null;
    }
    shot(s) { s.hits = new Set(); if (this.shots.length < 260) this.shots.push(s); }
    zone(z) { z.t = 0; z.tick = 0; if (this.zones.length > 90) this.zones.shift(); this.zones.push(z); }
    enemyShot(x, y, vx, vy, damage, sprite, life) { if (this.foeShots.length < 140) this.foeShots.push({ x, y, vx, vy, damage, sprite, life: life || 4 }); }
    telegraph(t) { t.t = 0; this.tele.push(t); }
    clampToWorld(o) { o.x = LL.clamp(o.x, 14, this.world.w - 14); o.y = LL.clamp(o.y, 14, this.world.h - 14); }

    /* ---------- damage ---------- */
    hit(e, dmg, o) {
      if (e.dead) return;
      o = o || {};
      const p = this.p, s = p.stats, crit = Math.random() < s.crit;
      let d = dmg * s.damage * (this.fusion ? 1.25 : 1) * (crit ? 2 : 1);
      if (e.frozen > 0) d *= 1.2;
      const elems = o.elems || [];
      if (elems.includes('cleave')) d *= 1.15;
      this.damage(e, d, crit, o.quiet);
      if (e.dead) return;
      if (o.push && !e.def.heavy && o.from) {
        const dx = e.x - o.from.x, dy = e.y - o.from.y, m = Math.hypot(dx, dy) || 1;
        const k = o.push * (elems.includes('cleave') ? 1.5 : 1);
        e.kx += dx / m * k; e.ky += dy / m * k;
      }
      for (const el of elems) {
        if (el === 'burn') { e.burn = 3; e.burnDps = Math.max(e.burnDps || 0, d * 0.35); }
        else if (el === 'poison') { e.poison = 4; e.poisonDps = Math.max(e.poisonDps || 0, d * 0.3); }
        else if (el === 'freeze') {
          e.chill = 2;
          if (!e.boss && !e.elite && (o.sure || Math.random() < 0.3)) e.frozen = 1.3;
        } else if (el === 'shock' && this.heroId !== 'sparky' || el === 'shock' && this.fusion) {
          if (Math.random() < 0.3) {
            const n = this.nearest(e.x, e.y, 50, new Set([e]));
            if (n) { LL.fx.bolt(e.x, e.y, n.x, n.y); this.damage(n, d * 0.5, false, true); }
          }
        } else if (el === 'blast' && this.heroId !== 'quack') {
          if (Math.random() < 0.16) this.explode(e.x, e.y, 22 * s.area, d * 0.6, '#ffb05c');
        }
      }
    }
    damage(e, d, crit, quiet) {
      if (e.dead) return;
      d = Math.max(1, Math.round(d));
      this.damageDone += Math.min(d, e.hp); this.recentDamage += Math.min(d, e.hp);
      e.hp -= d; e.flash = 0.09;
      if (!quiet || crit) LL.fx.number(e.x, e.y - e.r - 4, crit ? d + '!' : String(d), crit ? '#ffd23c' : '#ffffff', crit);
      if (e.hp <= 0) this.kill(e); else LL.audio.play('hit');
    }
    /* dmg is the final amount before crits: the damage stat is already in it */
    explode(x, y, r, dmg, color) {
      LL.fx.ring(x, y, r, color || '#ffb05c', 0.25);
      LL.fx.burst(x, y, color || '#ffb05c', 10, 90);
      this.eachNear(x, y, r, e => this.hit(e, dmg / this.p.stats.damage, { elems: [], from: { x, y }, push: 40 }));
      LL.audio.play('boom');
    }
    kill(e) {
      e.dead = true;
      this.kills++;
      if (this.bossState === 'none') this.tally++; // every enemy counts once toward the next boss
      if (!this.fusion) this.charge = Math.min(100, this.charge + (e.elite ? 12 : 0.35));
      LL.fx.burst(e.x, e.y, e.def.puff, e.boss ? 80 : e.elite ? 30 : 8, e.boss ? 200 : 70, e.boss ? 1 : 0.4);
      LL.audio.play('kill');
      if (e.def.ai === 'burst') this.telegraph({ kind: 'circle', x: e.x, y: e.y, r: 24, time: 0.65, damage: e.damage, color: '#ff7aa8', done: () => { LL.fx.burst(e.x, e.y, '#ffb3c8', 16, 110); LL.audio.play('boom'); } });
      if (e.boss) { this.defeatBoss(e); return; }
      this.dropGem(e.x, e.y, e.def.xp * (e.elite ? 6 : 1));
      if (e.elite) this.items.push({ kind: 'chest', x: e.x, y: e.y });
      else if (Math.random() < 0.012) this.items.push({ kind: 'heart', x: e.x, y: e.y });
      else if (Math.random() < 0.0035) this.items.push({ kind: LL.pick(['magnet', 'bomb']), x: e.x, y: e.y });
    }
    dropGem(x, y, value) {
      if (this.gems.length >= MAX_GEMS) { // fold into an old crystal instead of adding more
        const g = this.gems[(Math.random() * this.gems.length) | 0];
        g.v += value;
        return;
      }
      this.gems.push({ x, y, v: value, pull: 0 });
    }
    hurt(amount) {
      const p = this.p;
      if (p.inv > 0 || this.over || this.bossState === 'dead') return;
      if (p.bubble) {
        p.bubble = 0; p.bubbleCd = 0; p.inv = 0.8;
        LL.fx.ring(p.x, p.y, 24, '#6fd3ff'); LL.audio.play('frost');
        return;
      }
      const d = Math.max(1, Math.round(amount - p.stats.armor));
      p.hp -= d; p.inv = 0.6;
      LL.fx.number(p.x, p.y - 14, '-' + d, '#ff6d6d', true);
      LL.fx.quake(4); LL.fx.flash = 0.5; LL.audio.play('hurt');
      if (p.hp <= 0) { p.hp = 0; LL.fx.burst(p.x, p.y, this.hero.color, 40, 130, 0.9); this.finish(false); }
    }
    heal(n) {
      const p = this.p, v = Math.min(n, p.maxHp - p.hp);
      if (v <= 0) return;
      p.hp += v;
      LL.fx.number(p.x, p.y - 14, '+' + Math.round(v), '#7dff8f', true);
    }

    /* ---------- spawning ---------- */
    spawn(type, x, y, elite) {
      const def = LL.ENEMIES[type];
      const minutes = this.t / 60;
      // a harder world builds up over the first four minutes, so every legend gets going
      const tough = 1 + (this.world.tough - 1) * Math.min(1, minutes / 4), scale = (1 + minutes * 0.35 + minutes * minutes * 0.2) * tough;
      const hp = def.hp * scale * (elite ? 16 : 1);
      const e = {
        def, x, y, hp, maxHp: hp, r: def.r * (elite ? 1.8 : 1), speed: def.speed * (elite ? 0.9 : 1) * (1 + minutes * 0.035) * LL.rand(0.9, 1.1),
        damage: def.damage * (1 + minutes * 0.18) * (1 + (tough - 1) * 0.6), elite: !!elite, kx: 0, ky: 0, face: 1, flash: 0, frozen: 0, chill: 0, burn: 0, poison: 0,
        cd: LL.rand(1, 3), wob: LL.rand(0, TAU), age: 0, state: 'walk',
      };
      this.clampToWorld(e);
      this.enemies.push(e);
      return e;
    }
    spawnPoint() {
      // just off screen, inside the arena
      const p = this.p, view = this.viewRadius || 260, w = this.world;
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * TAU, x = p.x + Math.cos(a) * view, y = p.y + Math.sin(a) * view;
        if (x > 16 && y > 16 && x < w.w - 16 && y < w.h - 16) return { x, y };
      }
      return { x: p.x < w.w / 2 ? w.w - 20 : 20, y: LL.rand(20, w.h - 20) };
    }
    direct(dt) {
      const w = this.world;
      while (this.waveIndex + 1 < w.waves.length && this.t >= w.waves[this.waveIndex + 1][0]) this.waveIndex++;
      if (this.bossState === 'none') {
        const [, mix, rate, cap] = w.waves[this.waveIndex];
        this.spawnDebt += rate * dt;
        while (this.spawnDebt >= 1) {
          this.spawnDebt--;
          if (this.enemies.length >= cap) continue;
          let total = 0, roll;
          for (const k in mix) total += mix[k];
          roll = Math.random() * total;
          for (const k in mix) if ((roll -= mix[k]) <= 0) { const q = this.spawnPoint(); this.spawn(k, q.x, q.y); break; }
        }
        const ev = w.events[this.eventIndex];
        if (ev && this.t >= ev.at) {
          this.eventIndex++;
          this.banner(ev.text, '', 2.2); LL.audio.play('warn');
          if (ev.kind === 'ring') for (let i = 0; i < ev.n; i++) {
            const a = i * TAU / ev.n;
            this.spawn(ev.type, this.p.x + Math.cos(a) * 170, this.p.y + Math.sin(a) * 150);
          } else { const q = this.spawnPoint(); this.spawn(ev.type, q.x, q.y, true); }
        }
        const next = this.nextBoss();
        if (this.tally >= next.count) { this.midDone = true; this.startBoss(next.id); }
      }
      if (this.t >= this.hazardAt && this.bossState !== 'dead') {
        this.hazardAt = this.t + w.hazard.every;
        this.hazard(w.hazard);
      }
    }
    /* each world's ground trouble, always shown before it lands */
    hazard(h) {
      const p = this.p, color = h.color;
      const near = (i, x, y) => ({ x: p.x + (i ? LL.rand(-x, x) : 0), y: p.y + (i ? LL.rand(-y, y) : 0) });
      if (h.kind === 'ring') for (let i = 0; i < 3; i++) {
        const q = near(i, 110, 80);
        this.telegraph({ kind: 'circle', x: q.x, y: q.y, r: 26, time: 1.5, damage: h.damage, color, hitsEnemies: 40,
          done: () => { LL.fx.burst(q.x, q.y, '#fff3e0', 14, 100); LL.audio.play('cloud'); } });
      } else if (h.kind === 'roll') { // a tumbleweed stampede sweeps across one lane
        const left = Math.random() < 0.5, x = p.x + (left ? -200 : 200), y = p.y + LL.rand(-14, 14), a = left ? 0 : Math.PI, len = 400, wide = 34;
        this.telegraph({ kind: 'line', x, y, a, len, w: wide, time: 1.4, color, done: () => {
          if (LL.inStrip(p.x, p.y, x, y, a, len, wide)) this.hurt(h.damage);
          for (const e of this.enemies) if (!e.dead && LL.inStrip(e.x, e.y, x, y, a, len, wide)) this.damage(e, 40, false, false);
          for (let i = 0; i < 46; i++) LL.fx.spark(x + Math.cos(a) * LL.rand(0, len), y + LL.rand(-14, 14), Math.cos(a) * 190, LL.rand(-20, 20), i % 2 ? '#b98a4a' : '#e8c880', 0.45, 3);
          LL.audio.play('cannon');
        } });
      } else if (h.kind === 'icicle') for (let i = 0; i < 7; i++) {
        const q = near(i, 130, 100);
        this.later(i * 0.16, () => this.telegraph({ kind: 'circle', x: q.x, y: q.y, r: 17, time: 1.1, damage: h.damage, color, hitsEnemies: 30,
          done: () => { LL.fx.burst(q.x, q.y, '#dff6ff', 12, 90); LL.audio.play('frost'); } }));
      } else if (h.kind === 'lava') for (let i = 0; i < 2; i++) { // erupts, then stays hot for a while
        const q = near(i, 90, 70);
        this.telegraph({ kind: 'circle', x: q.x, y: q.y, r: 24, time: 1.4, damage: h.damage, color, hitsEnemies: 40,
          done: () => { this.zone({ kind: 'lava', x: q.x, y: q.y, r: 22, life: 5, hostile: true, damage: h.damage }); LL.audio.play('boom'); } });
      } else if (h.kind === 'rift') { // drags you in, then pops
        const a = Math.random() * TAU, x = p.x + Math.cos(a) * 45, y = p.y + Math.sin(a) * 45;
        this.telegraph({ kind: 'circle', x, y, r: 40, time: 2, damage: h.damage, color, pull: 34, hitsEnemies: 50,
          done: () => { LL.fx.burst(x, y, '#e9b8ff', 26, 130); LL.audio.play('boom'); } });
      }
    }
    /* which boss the enemy count is building toward */
    nextBoss() {
      const w = this.world;
      return w.midBoss && !this.midDone ? { id: w.midBoss, count: w.midBossAt } : { id: w.boss, count: w.bossAt };
    }
    startBoss(id) {
      const boss = LL.BOSSES[id];
      this.bossState = 'warning';
      for (const e of this.enemies) { e.dead = true; LL.fx.burst(e.x, e.y, e.def.puff, 4, 60); this.dropGem(e.x, e.y, e.def.xp); }
      this.enemies.length = 0; this.foeShots.length = 0;
      for (const g of this.gems) g.pull = 1;
      this.banner(boss.name, boss.quip, 3);
      LL.audio.play('warn'); LL.audio.mood('boss');
      this.later(2.5, () => {
        // health follows how hard you are hitting, so the fight lasts about a minute for any build
        const hp = Math.round(boss.health(this.dps));
        const y = this.p.y > 220 ? this.p.y - 100 : this.p.y + 100; // close enough to be seen arriving
        const b = { def: boss.def, x: this.p.x, y, hp, maxHp: hp, r: boss.def.r, speed: boss.def.speed, damage: boss.def.damage, boss: boss, kx: 0, ky: 0, face: 1, flash: 0, frozen: 0, chill: 0, burn: 0, poison: 0, cd: 2, step: 0, busy: 0, age: 0, wob: 0 };
        this.enemies.push(b);
        this.boss = b; this.bossState = 'fight';
        LL.fx.quake(7); LL.fx.burst(b.x, b.y, '#c9a877', 50, 160, 0.7); LL.audio.play('boom');
      });
    }
    defeatBoss(b) {
      if (b.boss !== LL.BOSSES[this.world.boss]) { // the halfway boss: take the treasure and carry on
        this.bossState = 'none'; this.boss = null; this.spawnDebt = 0;
        this.tele.length = 0; this.foeShots.length = 0; this.timers.length = 0;
        this.items.push({ kind: 'chest', x: b.x, y: b.y }, { kind: 'heart', x: b.x + 18, y: b.y });
        for (let i = 0; i < 12; i++) this.dropGem(b.x + LL.rand(-28, 28), b.y + LL.rand(-24, 24), 6);
        LL.fx.quake(7); LL.fx.flash = 0.6;
        this.banner(b.def.name + ' is bonked!', 'Grab the treasure', 2.5);
        LL.audio.play('win'); LL.audio.mood('play');
        return;
      }
      this.bossState = 'dead'; this.won = true;
      // beating the world's boss is what lets the legends you rescued stay
      for (const id of this.friends) if (LL.progress.unlock(id)) this.unlockedNow.push(id);
      this.tele.length = 0; this.foeShots.length = 0; this.timers.length = 0;
      for (const e of this.enemies) if (!e.dead) { e.dead = true; LL.fx.burst(e.x, e.y, e.def.puff, 6, 60); }
      LL.fx.quake(7); LL.fx.flash = 0.8;
      for (let i = 0; i < 8; i++) this.later(i * 0.2, () => { LL.fx.burst(b.x + LL.rand(-30, 30), b.y + LL.rand(-30, 30), LL.pick(['#ffd23c', '#ff6be0', '#59e1ff']), 30, 150, 0.8); LL.audio.play('boom'); });
      this.banner('VICTORY!', b.boss.defeat, 3);
      this.endAt = this.t + 3;
      LL.audio.play('win');
    }
    finish(won) {
      if (this.over) return;
      this.over = true; this.won = won;
      if (!won) LL.audio.play('lose');
      if (this.hooks.over) this.hooks.over(this.summary());
    }
    summary() {
      const time = Math.min(this.t, 3600);
      return {
        world: this.world.id, hero: this.heroId, time, level: this.p.level, kills: this.kills, won: this.won,
        fused: this.everFused, evolved: this.weapon.evo || this.evolved.length > 0,
        damage: Math.round(this.damageDone), unlocked: this.unlockedNow.slice(),
        waiting: this.friends.filter(id => !LL.progress.isOpen(id)),
        score: Math.floor(this.kills * 10 + time * 5 + this.p.level * 100 + (this.won ? 10000 + Math.max(0, 900 - time) * 20 : 0)),
      };
    }

    /* ---------- level-up cards ---------- */
    choices() {
      const pool = [], w = this.weapon, hero = this.hero;
      const legend = [];
      if (!w.evo && w.lvl >= LL.WEAPON_MAX && this.taken[hero.evolveWith]) {
        legend.push({ id: 'weapon-evo', name: hero.legend, icon: hero.evolveWith, legend: true, text: hero.legendText, note: 'Legendary weapon' });
      }
      for (const ev of LL.EVOLUTIONS) {
        if ((this.taken[ev.base] || 0) >= ev.level && this.taken[ev.need] && !this.evolved.includes(ev.id))
          legend.push({ id: ev.id, name: ev.name, icon: ev.base, legend: true, text: ev.text, note: 'Legendary evolution' });
      }
      if (w.lvl < LL.WEAPON_MAX) {
        const partner = LL.UPGRADES.find(u => u.id === hero.evolveWith);
        pool.push({ id: 'weapon', name: hero.attack, hero: this.heroId, color: hero.color, weight: 5.5, text: 'Stronger signature attack', note: 'Level ' + (w.lvl + 1) + ' of ' + LL.WEAPON_MAX + '. Maxed + ' + partner.name + ' = legendary' });
      }
      const carried = LL.UPGRADES.filter(u => u.ability && this.taken[u.id]).length;
      for (const u of LL.UPGRADES) {
        const have = this.taken[u.id] || 0;
        if (have >= u.max || (u.ability && !have && carried >= LL.ABILITY_SLOTS)) continue;
        const ev = LL.EVOLUTIONS.find(e => e.base === u.id);
        let note = have ? 'Level ' + (have + 1) + ' of ' + u.max : 'New';
        if (ev && !this.evolved.includes(ev.id)) note += '. Level ' + ev.level + ' + ' + LL.UPGRADES.find(x => x.id === ev.need).name + ' evolves';
        pool.push({ id: u.id, name: u.name, icon: u.id, color: u.color, text: u.text, note, weight: u.ability ? (have ? 1.8 : 0.55) : u.id === hero.evolveWith && !have ? 1.8 : have ? 1.3 : 1 });
      }
      const out = legend.slice(0, 2);
      while (out.length < 3 && pool.length) {
        let total = pool.reduce((n, c) => n + c.weight, 0), roll = Math.random() * total, i = 0;
        while ((roll -= pool[i].weight) > 0) i++;
        out.push(pool.splice(i, 1)[0]);
      }
      while (out.length < 3) out.push({ id: 'snack', name: 'Emergency Cupcake', icon: 'hearty', color: '#ff8aa0', text: 'Heal 40% of your health', note: '' });
      return out;
    }
    choose(card) {
      const p = this.p, u = LL.UPGRADES.find(x => x.id === card.id);
      if (card.id === 'weapon') this.weapon.lvl++;
      else if (card.id === 'weapon-evo') { this.weapon.evo = true; this.banner(card.name + '!', 'Legendary weapon forged', 2.5); }
      else if (card.id === 'snack') this.heal(p.maxHp * 0.4);
      else if (u) {
        this.taken[u.id] = (this.taken[u.id] || 0) + 1;
        if (u.apply) u.apply(p.stats, p, this);
        if (u.id === 'shield') p.bubble = 1;
      } else { this.evolved.push(card.id); this.banner(card.name + '!', 'Legendary evolution', 2.5); }
      p.inv = Math.max(p.inv, 0.8);
      LL.fx.ring(p.x, p.y, 40, '#ffe45c', 0.4);
      LL.audio.play('pick');
    }

    /* ---------- Legend Fusion ---------- */
    updateFusion(dt) {
      const p = this.p;
      if (!this.cage && this.cageIndex < CAGE_TIMES.length && this.t >= CAGE_TIMES[this.cageIndex] && this.bossState === 'none') {
        const ids = Object.keys(LL.HEROES).filter(id => id !== this.heroId && !this.friends.includes(id));
        // the first cage of a run holds a legend you have not unlocked yet, if there is one
        const locked = ids.filter(id => !LL.progress.isOpen(id));
        const open = ids.filter(i => LL.progress.isOpen(i));
        const id = this.cageIndex === 0 && locked.length ? locked[0] : LL.pick(open.length ? open : ids);
        this.cageIndex++;
        const a = Math.random() * TAU;
        this.cage = { id, x: p.x + Math.cos(a) * 190, y: p.y + Math.sin(a) * 170, progress: 0 };
        this.clampToWorld(this.cage);
        this.banner(LL.HEROES[id].name + ' is trapped!', 'Follow the arrow and stand by the cage', 2.6);
        LL.audio.play('warn');
      }
      const c = this.cage;
      if (c) {
        const near = LL.dist2(c, p) < 26 * 26;
        c.progress = LL.clamp(c.progress + (near ? dt / 2.2 : -dt / 3), 0, 1);
        if (near && Math.random() < 0.4) LL.fx.spark(c.x + LL.rand(-12, 12), c.y + 8, 0, -40, '#ffe45c', 0.5);
        if (c.progress >= 1) {
          this.cage = null;
          this.friends.push(c.id);
          this.partnerIndex = this.friends.length - 1;
          this.helper = { id: c.id, x: c.x, y: c.y, cd: 0.5, face: 1 };
          LL.fx.burst(c.x, c.y, LL.HEROES[c.id].color, 40, 150, 0.8);
          LL.audio.play('rescue');
          this.startFusion(c.id, FIRST_FUSE);
          if (!LL.progress.isOpen(c.id)) this.banner(this.fusion.name + '!', 'Beat the final boss to keep ' + LL.HEROES[c.id].name, 3);
        }
      }
      if (this.fusion) {
        this.fusion.time -= dt;
        if (this.fusion.time <= 0) { this.fusion = null; this.charge = 0; this.banner('Fusion ended', 'Charge it up again', 1.4); }
        else if (Math.random() < 0.5) LL.fx.spark(p.x + LL.rand(-8, 8), p.y + LL.rand(-6, 8), 0, -30, LL.HEROES[this.fusion.id].color, 0.5);
      } else if (this.friends.length) this.charge = Math.min(100, this.charge + dt * 0.8);

      const h = this.helper;
      if (h && (!this.fusion || this.fusion.id !== h.id)) { // the rescued legend sticks around and helps
        const tx = p.x - p.face * 22, ty = p.y + 6, k = Math.min(1, dt * 4);
        h.face = tx < h.x - 1 ? -1 : tx > h.x + 1 ? 1 : h.face;
        h.x += (tx - h.x) * k; h.y += (ty - h.y) * k;
        h.cd -= dt;
        if (h.cd <= 0 && h.id !== 'bonk' && h.id !== 'ember') {
          h.cd = LL.WEAPONS[h.id].cooldown * 3.5 / p.stats.haste;
          this.buddyFire(h.id, 0.6, { lvl: 1, evo: false, power: 0.35, elems: [LL.HEROES[h.id].element], x: h.x, y: h.y });
        } else if (h.cd <= 0) { // melee friends nip whatever is close to them
          const e = this.nearest(h.x, h.y, 40);
          h.cd = e ? 1.1 : 0.15;
          if (e) { LL.fx.ring(e.x, e.y, 12, LL.HEROES[h.id].color, 0.2); this.hit(e, 11, { elems: [LL.HEROES[h.id].element], from: h }); }
        }
      }
    }
    /* a buddy's attack uses its own small size and ignores your extra-projectile and area upgrades */
    buddyFire(id, size, w) {
      const p = this.p, mine = p.stats;
      p.stats = Object.assign({}, mine, { area: size, extra: 0 });
      const retry = LL.WEAPONS[id].fire(this, w);
      p.stats = mine;
      return retry;
    }
    startFusion(id, time) {
      this.fusion = { id, time, cd: 0.4, name: LL.fusionName(this.heroId, id) };
      this.everFused = true; this.charge = 0;
      LL.fx.ring(this.p.x, this.p.y, 90, LL.HEROES[id].color, 0.6);
      LL.fx.flash = 0.4; LL.fx.quake(5);
      this.explode(this.p.x, this.p.y, 90, 50, LL.HEROES[id].color);
      this.banner(this.fusion.name + '!', 'LEGEND FUSION with ' + LL.HEROES[id].name, 2.4);
      LL.audio.play('fuse');
    }
    tryFuse() {
      if (this.over || this.fusion || !this.friends.length || this.charge < 100) return false;
      const id = this.friends[this.partnerIndex % this.friends.length];
      this.partnerIndex++;
      this.startFusion(id, FUSE_TIME);
      return true;
    }
    elements() {
      const own = this.hero.element;
      return this.fusion ? [own, LL.HEROES[this.fusion.id].element] : [own];
    }

    /* ---------- the frame ---------- */
    update(dt, move) {
      if (this.over) return;
      this.t += dt;
      const p = this.p, s = p.stats;

      let mx = move.x, my = move.y;
      const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.moving = m > 0.1;
      if (p.moving) { p.fx = mx; p.fy = my; if (Math.abs(mx) > 0.2) p.face = mx < 0 ? -1 : 1; }
      const speed = this.hero.stats.speed * s.move;
      p.x += mx * speed * dt; p.y += my * speed * dt;
      this.clampToWorld(p);
      p.inv = Math.max(0, p.inv - dt);
      if (s.regen) p.hp = Math.min(p.maxHp, p.hp + s.regen * dt);
      if (this.taken.shield && !p.bubble && (p.bubbleCd += dt) >= 14 - this.taken.shield * 3) { p.bubble = 1; p.bubbleCd = 0; LL.fx.ring(p.x, p.y, 18, '#6fd3ff'); }

      for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i] && this.t >= this.timers[i].at) this.timers.splice(i, 1)[0].fn();

      this.direct(dt);
      this.updateEnemies(dt);
      this.buildGrid();

      // signature attack
      const elems = this.elements();
      const w = this.weapon;
      w.cd -= dt;
      if (w.cd <= 0) {
        const retry = LL.WEAPONS[w.id].fire(this, { lvl: w.lvl, evo: w.evo, power: 1, elems, x: p.x, y: p.y });
        w.cd = retry || LL.WEAPONS[w.id].cooldown / s.haste;
      }
      const f = this.fusion;
      if (f && (f.cd -= dt) <= 0) { // the partner's attack fires from you, carrying both elements
        const retry = this.buddyFire(f.id, 0.75, { lvl: Math.max(2, w.lvl), evo: false, power: 0.75, elems, x: p.x, y: p.y });
        f.cd = retry || LL.WEAPONS[f.id].cooldown / s.haste;
      }
      for (const id in LL.ABILITIES) {
        const lvl = this.taken[id];
        if (lvl) LL.ABILITIES[id](this, dt, lvl, this.evolved.includes(LL.EVOLVED[id]), this.abilityState[id] || (this.abilityState[id] = {}));
      }
      this.updateFusion(dt);
      this.updateShots(dt);
      this.updateZones(dt);
      this.updateTelegraphs(dt);
      this.updateLoot(dt);

      let n = 0;
      for (let i = 0; i < this.enemies.length; i++) if (!this.enemies[i].dead) this.enemies[n++] = this.enemies[i];
      this.enemies.length = n;

      // damage per second, smoothed, used to size the boss
      this.dpsTimer = (this.dpsTimer || 0) + dt;
      if (this.dpsTimer >= 5) { const now = this.recentDamage / this.dpsTimer; this.dps = this.dps ? this.dps * 0.6 + now * 0.4 : now; this.recentDamage = 0; this.dpsTimer = 0; }

      LL.fx.update(dt);
      if (this.endAt && this.t >= this.endAt) this.finish(true);
      else if (this.pendingLevels > 0 && !this.over && !this.endAt && this.hooks.levelUp) { this.pendingLevels--; this.hooks.levelUp(this.choices()); }
    }

    updateEnemies(dt) {
      const p = this.p;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead) continue;
        e.age += dt;
        e.flash = Math.max(0, e.flash - dt);
        e.chill = Math.max(0, e.chill - dt);
        if (e.burn > 0 || e.poison > 0) {
          e.dot = (e.dot || 0) + dt;
          if (e.burn > 0) { e.burn -= dt; if (Math.random() < 0.12) LL.fx.spark(e.x + LL.rand(-4, 4), e.y, 0, -26, '#ff8a2a', 0.35); }
          if (e.poison > 0) { e.poison -= dt; if (Math.random() < 0.08) LL.fx.spark(e.x + LL.rand(-4, 4), e.y, 0, -18, '#b77bff', 0.4); }
          if (e.dot >= 0.5) {
            e.dot = 0;
            this.damage(e, (e.burn > 0 ? e.burnDps * 0.5 : 0) + (e.poison > 0 ? e.poisonDps * 0.5 : 0), false, false);
            if (e.dead) continue;
          }
        }
        e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= 0.85; e.ky *= 0.85;
        if (e.boss) { e.boss.update(this, e, dt); }
        else if (e.frozen > 0) e.frozen -= dt;
        else this.think(e, dt);
        if (e.frozen <= 0 && !e.boss) this.clampToWorld(e);
        const rr = p.r + e.r * 0.8;
        if (e.frozen <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < rr * rr) {
          if (e.def.ai === 'burst') { this.kill(e); continue; }
          this.hurt(e.damage);
        }
      }
      // gentle crowding so the horde does not collapse into one dot
      for (const e of this.enemies) {
        if (e.dead || e.boss) continue;
        const list = this.grid.get(Math.floor(e.x / CELL) * 1000 + Math.floor(e.y / CELL));
        if (!list) continue;
        for (let i = 0; i < list.length && i < 8; i++) {
          const o = list[i];
          if (o === e || o.dead) continue;
          const dx = e.x - o.x, dy = e.y - o.y, d2 = dx * dx + dy * dy, min = (e.r + o.r) * 0.8;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2), push = (min - d) / d * (e.def.heavy && !o.def.heavy ? 0.08 : 0.35);
            e.x += dx * push; e.y += dy * push;
          }
        }
      }
    }
    think(e, dt) {
      const p = this.p, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      const v = e.speed * (e.chill > 0 ? 0.55 : 1) * (d > 300 ? 1.7 : 1);
      let vx = dx / d * v, vy = dy / d * v;
      if (e.def.ai === 'weave') {
        const s = Math.sin(e.age * 5 + e.wob) * 0.8;
        vx += -dy / d * v * s; vy += dx / d * v * s;
      } else if (e.def.ai === 'charge') {
        e.cd -= dt;
        if (e.state === 'wind') { vx = vy = 0; if (e.cd <= 0) { e.state = 'dash'; e.cd = 0.55; } }
        else if (e.state === 'dash') { vx = e.dx * 190; vy = e.dy * 190; if (e.cd <= 0) { e.state = 'walk'; e.cd = 2.5; } }
        else if (e.cd <= 0 && d < 120) {
          e.state = 'wind'; e.cd = 0.7; e.dx = dx / d; e.dy = dy / d;
          this.telegraph({ kind: 'line', follow: e, x: e.x, y: e.y, a: Math.atan2(dy, dx), len: 105, w: e.r * 2, time: 0.7, color: '#ff8a2a' });
        }
      } else if (e.def.ai === 'hop') { // sits, then springs
        e.cd -= dt;
        const k = e.cd < 0.35 ? 2.7 : 0.15;
        vx *= k; vy *= k;
        if (e.cd <= 0) e.cd = 0.9;
      } else if (e.def.ai === 'blink') { // drifts slowly, then jumps closer
        e.cd -= dt;
        vx *= 0.65; vy *= 0.65;
        if (e.cd <= 0 && d > 70 && d < 260) {
          LL.fx.burst(e.x, e.y, e.def.puff, 6, 40);
          e.x += dx / d * 45; e.y += dy / d * 45;
          LL.fx.burst(e.x, e.y, '#ffffff', 5, 40);
          e.cd = LL.rand(2.2, 3.2);
        }
      } else if (e.def.ai === 'spit') {
        e.cd -= dt;
        if (d < 85) { vx = -vx; vy = -vy; } else if (d < 130) vx = vy = 0;
        if (e.cd <= 0.5 && e.state !== 'wind' && d < 170) { e.state = 'wind'; this.telegraph({ kind: 'warn', follow: e, x: e.x, y: e.y, r: 11, time: 0.5, color: '#ff3d7f' }); }
        if (e.cd <= 0) {
          if (e.state === 'wind') {
            const n = e.elite ? 5 : 1, a = Math.atan2(dy, dx);
            for (let i = 0; i < n; i++) this.enemyShot(e.x, e.y - 3, Math.cos(a + (i - (n - 1) / 2) * 0.3) * 78, Math.sin(a + (i - (n - 1) / 2) * 0.3) * 78, e.damage, this.world.theme === 'snow' ? 'snow' : 'seed');
          }
          e.state = 'walk'; e.cd = LL.rand(2.4, 3.4);
        }
      }
      e.x += vx * dt; e.y += vy * dt;
      if (Math.abs(vx) > 1) e.face = vx < 0 ? -1 : 1;
    }
    updateShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        let dead = false;
        if (s.home) { // steer toward the closest enemy it has not touched
          const e = this.nearest(s.x, s.y, 140, s.hits);
          if (e) {
            const v = Math.hypot(s.vx, s.vy), d = Math.hypot(e.x - s.x, e.y - s.y) || 1, k = Math.min(1, s.home * dt);
            s.vx += ((e.x - s.x) / d * v - s.vx) * k; s.vy += ((e.y - s.y) / d * v - s.vy) * k;
          }
        }
        if (s.back && (s.age += dt) > s.back) { // boomerang: come home, hitting everything again
          if (!s.turned) { s.turned = true; s.hits.clear(); }
          const dx = this.p.x - s.x, dy = this.p.y - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, 7 * dt);
          s.vx += (dx / d * 230 - s.vx) * k; s.vy += (dy / d * 230 - s.vy) * k;
          if (d < 9) dead = true;
        }
        if (s.bounce) {
          if (Math.abs(s.x - this.p.x) > 105) s.vx = (s.x > this.p.x ? -1 : 1) * Math.abs(s.vx);
          if (Math.abs(s.y - this.p.y) > 75) s.vy = (s.y > this.p.y ? -1 : 1) * Math.abs(s.vy);
          if ((s.again += dt) > 0.6) { s.again = 0; s.hits.clear(); }
        }
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        if (s.life <= 0) dead = true;
        this.eachNear(s.x, s.y, s.r, e => {
          if (dead || s.hits.has(e)) return;
          s.hits.add(e);
          if (!s.boom || s.pierce > 0) this.hit(e, s.dmg, { elems: s.elems, from: s, push: 50 });
          if (s.pierce-- <= 0) dead = true;
        });
        if (s.kind === 'ball' && s.elems.includes('burn')) LL.fx.spark(s.x, s.y, 0, 0, '#ff8a2a', 0.25);
        if (dead) {
          if (s.boom) {
            this.explode(s.x, s.y, s.boom, s.dmg * this.p.stats.damage, s.kind === 'snow' ? '#bdeaff' : '#ffb05c');
            if (s.kind === 'ball' && s.elems.includes('poison')) this.zone({ kind: 'cloud', x: s.x, y: s.y, r: s.boom * 1.1, life: 2.4, dps: s.dmg * 0.7, elems: ['poison'] });
            if (s.kind === 'ball' && (s.elems.includes('burn') || s.elems.includes('freeze'))) this.eachNear(s.x, s.y, s.boom, e => this.hit(e, s.dmg * 0.2, { elems: s.elems, sure: true, quiet: true }));
          }
          this.shots.splice(i, 1);
        }
      }
      for (let i = this.foeShots.length - 1; i >= 0; i--) {
        const s = this.foeShots[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        const hit = (s.x - this.p.x) ** 2 + (s.y - this.p.y) ** 2 < 64;
        if (hit) this.hurt(s.damage);
        if (hit || s.life <= 0) this.foeShots.splice(i, 1);
      }
    }
    updateZones(dt) {
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.t += dt; z.tick -= dt;
        if (z.hostile) { // hot ground hurts only you
          if (z.t < z.life && (this.p.x - z.x) ** 2 + (this.p.y - z.y) ** 2 < z.r * z.r) this.hurt(z.damage);
          if (z.t >= z.life) this.zones.splice(i, 1);
          continue;
        }
        if (z.kind === 'mine') {
          let trip = z.t >= z.life;
          if (!trip && z.t > 0.2) this.eachNear(z.x, z.y, z.r, () => { trip = true; });
          if (trip) {
            this.zones.splice(i, 1);
            this.explode(z.x, z.y, z.boom, z.dmg * this.p.stats.damage, '#ffc22e');
            if (z.elems.length > 1) this.eachNear(z.x, z.y, z.boom, e => this.hit(e, z.dmg * 0.25, { elems: z.elems, sure: true, quiet: true }));
          }
          continue;
        }
        if (z.drift) {
          const e = this.nearest(z.x, z.y, 120);
          if (e) { const d = Math.hypot(e.x - z.x, e.y - z.y) || 1; z.x += (e.x - z.x) / d * z.drift * dt; z.y += (e.y - z.y) / d * z.drift * dt; }
        }
        if (z.tick <= 0) {
          z.tick = 0.4;
          this.eachNear(z.x, z.y, z.r, e => this.hit(e, z.dps * 0.4, { elems: z.elems, quiet: Math.random() < 0.5 }));
        }
        if (z.t >= z.life) this.zones.splice(i, 1);
      }
    }
    updateTelegraphs(dt) {
      for (let i = this.tele.length - 1; i >= 0; i--) {
        const t = this.tele[i];
        if (!t) continue;
        t.t += dt;
        if (t.pull) { // a rift drags you toward its middle
          const dx = t.x - this.p.x, dy = t.y - this.p.y, d = Math.hypot(dx, dy) || 1;
          if (d < t.r * 2.2 && d > 2) { this.p.x += dx / d * t.pull * dt; this.p.y += dy / d * t.pull * dt; this.clampToWorld(this.p); }
        }
        if (t.follow) {
          if (t.follow.dead) { this.tele.splice(i, 1); continue; }
          t.x = t.follow.x; t.y = t.follow.y;
        }
        if (t.t < t.time) continue;
        this.tele.splice(i, 1);
        if (t.kind === 'circle') {
          if ((this.p.x - t.x) ** 2 + (this.p.y - t.y) ** 2 < (t.r + 2) ** 2) this.hurt(t.damage);
          if (t.hitsEnemies) this.eachNear(t.x, t.y, t.r, e => this.damage(e, t.hitsEnemies, false, false));
          LL.fx.ring(t.x, t.y, t.r, t.color, 0.3);
        }
        if (t.done) t.done();
      }
    }
    updateLoot(dt) {
      const p = this.p, reach = 30 * p.stats.magnet;
      for (let i = this.gems.length - 1; i >= 0; i--) {
        const g = this.gems[i];
        const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
        if (!g.pull && d < reach) g.pull = 1;
        if (g.pull) {
          g.pull += dt * 3;
          const step = Math.min(d, 110 * g.pull * dt);
          g.x += dx / d * step; g.y += dy / d * step;
          if (d < 8) {
            this.gems.splice(i, 1);
            this.gainXp(g.v);
            LL.audio.play('gem');
          }
        }
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if ((it.x - p.x) ** 2 + (it.y - p.y) ** 2 > 14 * 14) continue;
        this.items.splice(i, 1);
        if (it.kind === 'heart') { this.heal(30); LL.audio.play('heal'); }
        else if (it.kind === 'magnet') { for (const g of this.gems) g.pull = 1; this.banner('Crumb vacuum!', '', 1); LL.audio.play('pick'); }
        else if (it.kind === 'bomb') {
          LL.fx.flash = 0.8; LL.fx.quake(6); LL.audio.play('boom');
          for (const e of this.enemies.slice()) if (!e.dead && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 220 * 220) this.damage(e, e.boss ? e.maxHp * 0.03 : e.elite ? e.maxHp * 0.3 : 9999, false, true);
          this.banner('KABOOM!', '', 1);
        } else { this.heal(25); this.pendingLevels++; this.banner('Treasure!', 'A free upgrade', 1.2); LL.audio.play('level'); }
      }
    }
    gainXp(v) {
      const p = this.p;
      p.xp += v;
      if (this.friends.length && !this.fusion) this.charge = Math.min(100, this.charge + v * 0.12);
      while (p.xp >= p.need) {
        p.xp -= p.need; p.level++; this.pendingLevels++;
        p.need = Math.round(5 + p.level * 4 + p.level * p.level * 0.25);
        LL.audio.play('level');
      }
    }
  }
  LL.Game = Game;
})();
