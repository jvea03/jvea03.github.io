/*
 * The world is drawn small (one canvas pixel per game pixel) and scaled up with hard edges,
 * which keeps it crisp and cheap on phones. Damage numbers are drawn after scaling.
 */
(function () {
  const TAU = LL.TAU;
  const R = (LL.render = { scale: 3, vw: 400, vh: 240 });
  let screen, sctx, low, ctx, ground, groundFor;

  R.init = canvas => {
    screen = canvas; sctx = screen.getContext('2d', { alpha: false });
    low = document.createElement('canvas'); ctx = low.getContext('2d', { alpha: false });
    R.resize();
  };
  R.resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = Math.max(1, innerWidth), ch = Math.max(1, innerHeight);
    screen.width = Math.round(cw * dpr); screen.height = Math.round(ch * dpr);
    const css = Math.max(Math.min(cw, ch) / 275, Math.max(cw, ch) / 520);
    R.scale = Math.max(1, css * dpr);
    R.vw = Math.ceil(screen.width / R.scale); R.vh = Math.ceil(screen.height / R.scale);
    low.width = R.vw; low.height = R.vh;
    ctx.imageSmoothingEnabled = false; sctx.imageSmoothingEnabled = false;
    R.radius = Math.hypot(R.vw, R.vh) / 2 + 16;
  };

  function paintGround(world) {
    const c = LL.makeCanvas(world.w, world.h), g = c.getContext('2d'), p = LL.painter(g);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    p.r(0, 0, world.w, world.h, world.ground[0]);
    for (let i = 0; i < 1500; i++) p.e(rnd() * world.w, rnd() * world.h, 4 + rnd() * 14, 3 + rnd() * 9, world.ground[1 + (i % 2)]);
    for (let i = 0; i < 2600; i++) { const x = rnd() * world.w | 0, y = rnd() * world.h | 0; p.r(x, y, 1, 3, world.tuft); p.r(x + 2, y + 1, 1, 2, world.tuft); }
    for (let i = 0; i < 260; i++) { // flowers
      const x = rnd() * world.w | 0, y = rnd() * world.h | 0, col = ['#fff7d0', '#ff9ac8', '#ffd23c', '#cda8ff'][i % 4];
      p.r(x - 1, y, 3, 1, col); p.r(x, y - 1, 1, 3, col); p.p(x, y, '#f08a34');
    }
    // decorations are flat and pale so they never read as enemies
    for (let i = 0; i < 55; i++) {
      const x = rnd() * world.w, y = rnd() * world.h;
      g.globalAlpha = 0.85;
      if (i % 3 === 0) { p.e(x, y + 3, 6, 3, '#8a9a8c'); p.e(x - 1, y + 1, 5, 3, '#aebcae'); }
      else if (i % 3 === 1) { p.r(x - 1, y, 3, 6, '#f0e4c8'); p.e(x, y, 7, 4, ['#e8a05c', '#c995e8', '#7fc7e8'][i % 9 / 3 | 0]); p.r(x - 3, y - 2, 2, 2, '#fff'); }
      else { p.e(x, y, 10, 7, '#3f8f45'); p.e(x - 3, y - 2, 5, 4, '#51a852'); p.p(x + 3, y, '#ff6d88'); p.p(x - 2, y + 2, '#ff6d88'); }
      g.globalAlpha = 1;
    }
    // hedge wall around the arena
    for (let x = 0; x <= world.w; x += 9) for (const y of [2, world.h - 2]) { p.e(x, y, 8, 9, '#2c6b3a'); p.e(x - 2, y - 2, 4, 4, '#3f8f45'); }
    for (let y = 0; y <= world.h; y += 9) for (const x of [2, world.w - 2]) { p.e(x, y, 9, 8, '#2c6b3a'); p.e(x - 2, y - 2, 4, 4, '#3f8f45'); }
    return c;
  }

  const shadow = (x, y, r) => { ctx.fillStyle = '#0003'; ctx.fillRect(x - r, y - 1, r * 2, 3); ctx.fillRect(x - r + 2, y - 2, r * 2 - 4, 5); };
  function actor(sprite, x, y, face, frame, mode, scale, squash) {
    const img = sprite[mode || 'normal'][face < 0 ? 'l' : 'r'][frame];
    const k = scale || 1, w = Math.round(sprite.w * k), h = Math.round(sprite.h * k * (squash || 1));
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y + sprite.h * k * 0.4 - h), w, h);
  }
  const icon = (name, x, y, k) => { const i = LL.icon(name), s = k || 1; ctx.drawImage(i, Math.round(x - i.width * s / 2), Math.round(y - i.height * s / 2), Math.round(i.width * s), Math.round(i.height * s)); };
  function circle(x, y, r, fill, alpha) { ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function stroke(x, y, r, color, width, alpha, a0, a1) { ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), a0 || 0, a1 == null ? TAU : a1); ctx.stroke(); }

  function telegraphs(game) {
    for (const t of game.tele) {
      const k = LL.clamp(t.t / t.time, 0, 1), blink = k > 0.75 && (t.t * 14 | 0) % 2;
      if (t.kind === 'circle') {
        circle(t.x, t.y, t.r, t.color, 0.18);
        circle(t.x, t.y, t.r * k, t.color, blink ? 0.6 : 0.35);
        stroke(t.x, t.y, t.r, '#1b1430', 3, 0.6); stroke(t.x, t.y, t.r, blink ? '#fff' : t.color, 1.5, 1);
      } else if (t.kind === 'line') {
        ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
        ctx.fillStyle = t.color; ctx.globalAlpha = 0.22; ctx.fillRect(0, -t.w / 2, t.len, t.w);
        ctx.globalAlpha = blink ? 0.65 : 0.4; ctx.fillRect(0, -t.w / 2, t.len * k, t.w);
        ctx.strokeStyle = t.color; ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeRect(0, -t.w / 2, t.len, t.w);
        ctx.restore();
      } else stroke(t.x, t.y, t.r * (1.8 - k), (t.t * 14 | 0) % 2 ? '#fff' : t.color, 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  R.draw = (game, clock) => {
    if (groundFor !== game.world) { ground = paintGround(game.world); groundFor = game.world; }
    const p = game.p, fx = LL.fx, W = game.world;
    const shake = LL.progress.save.settings.shake ? fx.shake : 0;
    const cx = W.w > R.vw ? LL.clamp(p.x - R.vw / 2, -8, W.w - R.vw + 8) : (W.w - R.vw) / 2;
    const cy = W.h > R.vh ? LL.clamp(p.y - R.vh / 2, -30, W.h - R.vh + 8) : (W.h - R.vh) / 2;
    const camX = Math.round(cx + LL.rand(-shake, shake)), camY = Math.round(cy + LL.rand(-shake, shake));
    game.viewRadius = R.radius;

    ctx.fillStyle = '#1f4a2a'; ctx.fillRect(0, 0, R.vw, R.vh);
    ctx.save(); ctx.translate(-camX, -camY);
    ctx.drawImage(ground, 0, 0);
    const seen = (o, m) => o.x > camX - m && o.x < camX + R.vw + m && o.y > camY - m && o.y < camY + R.vh + m;

    for (const z of game.zones) {
      if (!seen(z, z.r + 10)) continue;
      const fade = Math.min(1, z.t * 6, (z.life - z.t) * 2);
      if (z.kind === 'cloud') {
        circle(z.x, z.y, z.r, '#8a46c8', 0.28 * fade);
        for (let i = 0; i < 5; i++) { const a = z.t * 0.9 + i * TAU / 5; circle(z.x + Math.cos(a) * z.r * 0.55, z.y + Math.sin(a) * z.r * 0.45, z.r * 0.42, i % 2 ? '#c07aff' : '#8fd455', 0.3 * fade); }
      } else {
        circle(z.x, z.y, z.r, '#ff5a1f', 0.3 * fade);
        ctx.globalAlpha = fade;
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + z.x, fx2 = z.x + Math.cos(a) * z.r * 0.55, fy = z.y + Math.sin(a) * z.r * 0.4, h = 3 + ((clock * 9 + i + z.y) % 3 | 0) * 2;
          ctx.fillStyle = '#ff7a2a'; ctx.fillRect(fx2 - 2, fy - h, 4, h);
          ctx.fillStyle = '#ffe45c'; ctx.fillRect(fx2 - 1, fy - h / 2, 2, h / 2);
        }
      }
      ctx.globalAlpha = 1;
    }
    telegraphs(game);

    for (const g of game.gems) if (seen(g, 8)) icon(g.v >= 10 ? 'gem3' : g.v >= 3 ? 'gem2' : 'gem1', g.x, g.y + Math.sin(clock * 5 + g.x) * 1.2);
    for (const it of game.items) if (seen(it, 16)) {
      circle(it.x, it.y, 9 + Math.sin(clock * 6) * 2, '#fff', 0.35); ctx.globalAlpha = 1;
      icon(it.kind, it.x, it.y + Math.sin(clock * 4) * 2);
    }

    // everyone on their feet, back to front
    const actors = game.enemies.filter(e => !e.dead && seen(e, 40));
    if (!game.scenery) actors.push(p);
    if (game.helper && (!game.fusion || game.fusion.id !== game.helper.id)) actors.push(game.helper);
    if (game.cage) actors.push(game.cage);
    actors.sort((a, b) => a.y - b.y);
    for (const o of actors) {
      if (o === p) drawHero(game, clock);
      else if (o === game.cage) drawCage(o, clock);
      else if (o === game.helper) {
        shadow(o.x, o.y + 8, 6);
        actor(LL.sprite(o.id), o.x, o.y, o.face, (clock * 6 | 0) % 2, 'normal', 0.85);
      } else {
        const sp = LL.sprite(o.def.sprite), k = o.elite ? 1.8 : 1;
        shadow(o.x, o.y + o.r * 0.9, o.r);
        if (o.elite) { stroke(o.x, o.y + o.r * 0.9, o.r + 3, '#ffd23c', 2, 0.9); ctx.globalAlpha = 1; }
        const mode = o.flash > 0 ? 'flash' : o.frozen > 0 ? 'ice' : 'normal';
        const frame = o.frozen > 0 ? 0 : (o.age * (o.boss ? 3 : 6) | 0) % 2;
        const squash = o.state === 'wind' ? 0.82 : 1 + (o.frozen > 0 ? 0 : Math.sin(o.age * 9 + o.wob) * 0.04);
        actor(sp, o.x, o.def.sprite === 'buzzby' ? o.y - 3 + Math.sin(o.age * 8) * 2 : o.y, o.face, frame, mode, k, squash);
        if (o.elite) { ctx.fillStyle = '#1b1430'; ctx.fillRect(o.x - 14, o.y - o.r - 12, 28, 4); ctx.fillStyle = '#ffd23c'; ctx.fillRect(o.x - 13, o.y - o.r - 11, 26 * o.hp / o.maxHp, 2); }
      }
    }

    // orbiting stars
    const orbit = game.abilityState.orbit;
    if (orbit && orbit.stars) for (let i = 0; i < orbit.stars.length; i += 2) icon('star', orbit.stars[i], orbit.stars[i + 1], game.evolved.includes('galaxy') ? 1.5 : 1);

    for (const s of game.shots) {
      if (!seen(s, 20)) continue;
      if (s.kind === 'wave') { const a = Math.atan2(s.vy, s.vx); stroke(s.x, s.y, s.r, '#fff4b0', 3, Math.min(1, s.life * 4), a - 1.1, a + 1.1); ctx.globalAlpha = 1; }
      else {
        const k = Math.max(1, s.r / 4);
        if (s.elems.includes('poison') && s.kind !== 'snow') circle(s.x, s.y, 6, '#8fd455', 0.5);
        else if (s.elems.includes('burn')) circle(s.x, s.y, 6, '#ff7a2a', 0.6);
        ctx.globalAlpha = 1;
        icon(s.kind, s.x, s.y - 3, k);
      }
    }

    for (const s of fx.shapes) {
      const k = s.t / s.life;
      if (s.kind === 'arc') {
        const x = s.follow.x, y = s.follow.y, sweep = s.a - s.half + Math.min(1, k * 2) * s.half * 2;
        ctx.globalAlpha = 0.55 * (1 - k); ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(x, y, s.r, s.a - s.half, sweep); ctx.arc(x, y, s.r * 0.45, sweep, s.a - s.half, true); ctx.fill();
        stroke(x, y, s.r, '#fff', 2, 1 - k, s.a - s.half, sweep);
        if (s.half < 3) { // the blade itself
          ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(x, y); ctx.rotate(sweep);
          ctx.fillStyle = '#1b1430'; ctx.fillRect(7, -3, s.r - 7, 6); ctx.fillStyle = '#eef3fc'; ctx.fillRect(8, -2, s.r - 10, 4); ctx.fillStyle = '#ffd23c'; ctx.fillRect(8, -5, 3, 10);
          ctx.restore();
        }
      } else if (s.kind === 'ring') {
        stroke(s.x, s.y, s.r * Math.min(1, 0.3 + k), s.color, 3 * (1 - k) + 1, 1 - k);
      } else {
        ctx.globalAlpha = 1 - k;
        for (const [col, width] of [[s.color, 4], ['#fff', 1.5]]) {
          ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath();
          s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    for (const q of fx.parts) { ctx.globalAlpha = 1 - (q.t / q.life) ** 2; ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2 | 0, q.y - q.size / 2 | 0, q.size, q.size); }
    ctx.globalAlpha = 1;
    // enemy shots go on top so they are never hidden by your own effects
    for (const s of game.foeShots) { circle(s.x, s.y, 6, '#fff', 0.7); ctx.globalAlpha = 1; icon(s.sprite, s.x, s.y); }
    ctx.restore();

    if (fx.flash > 0) { ctx.globalAlpha = fx.flash * 0.45; ctx.fillStyle = p.inv > 0 ? '#ff3b3b' : '#fff'; ctx.fillRect(0, 0, R.vw, R.vh); ctx.globalAlpha = 1; }
    guide(game, camX, camY, clock);

    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(low, 0, 0, R.vw * R.scale, R.vh * R.scale);

    if (LL.progress.save.settings.numbers) {
      sctx.textAlign = 'center'; sctx.lineJoin = 'round';
      for (const n of fx.nums) {
        const size = Math.round((n.big ? 9 : 6.5) * R.scale * (1 + Math.max(0, 0.15 - n.t) * 3));
        sctx.font = '900 ' + size + 'px "Trebuchet MS", system-ui, sans-serif';
        sctx.globalAlpha = Math.min(1, (0.7 - n.t) * 4);
        const x = (n.x - camX) * R.scale, y = (n.y - camY) * R.scale;
        sctx.lineWidth = Math.max(2, size / 5); sctx.strokeStyle = '#1b1430'; sctx.strokeText(n.text, x, y);
        sctx.fillStyle = n.color; sctx.fillText(n.text, x, y);
      }
      sctx.globalAlpha = 1;
    }
  };

  function drawHero(game, clock) {
    const p = game.p, sp = LL.sprite(game.heroId), f = game.fusion;
    shadow(p.x, p.y + 8, 7);
    if (f) {
      const col = LL.HEROES[f.id].color;
      circle(p.x, p.y, 15 + Math.sin(clock * 10) * 2, col, 0.3); stroke(p.x, p.y + 7, 14, col, 2, 0.9); ctx.globalAlpha = 1;
      actor(LL.sprite(f.id), p.x - p.face * 12, p.y - 9 + Math.sin(clock * 5) * 2, p.face, (clock * 6 | 0) % 2, 'normal', 0.7);
    }
    const frame = p.moving ? (clock * 9 | 0) % 2 : 0;
    const bob = p.moving ? 1 + Math.sin(clock * 18) * 0.06 : 1 + Math.sin(clock * 3) * 0.03;
    if (!(p.inv > 0 && (clock * 16 | 0) % 2)) actor(sp, p.x, p.y, p.face, frame, 'normal', 1, bob);
    if (p.bubble) { circle(p.x, p.y - 1, 14, '#6fd3ff', 0.2); stroke(p.x, p.y - 1, 14, '#c8f1ff', 1.5, 0.9); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#1b1430'; ctx.fillRect(p.x - 10, p.y + 12, 20, 4);
    ctx.fillStyle = p.hp / p.maxHp > 0.35 ? '#7dff8f' : '#ff5a5a'; ctx.fillRect(p.x - 9, p.y + 13, 18 * p.hp / p.maxHp, 2);
  }
  function drawCage(c, clock) {
    shadow(c.x, c.y + 9, 11);
    circle(c.x, c.y, 24, '#ffe45c', 0.18 + Math.sin(clock * 4) * 0.08); stroke(c.x, c.y, 26, '#ffe45c', 1, 0.8); ctx.globalAlpha = 1;
    actor(LL.sprite(c.id), c.x, c.y, 1, (clock * 3 | 0) % 2, 'normal');
    ctx.fillStyle = '#1b1430';
    for (let x = -12; x <= 12; x += 6) ctx.fillRect(c.x + x - 1, c.y - 16, 3, 26);
    ctx.fillStyle = '#d8b25a';
    for (let x = -12; x <= 12; x += 6) ctx.fillRect(c.x + x, c.y - 15, 1, 24);
    ctx.fillRect(c.x - 14, c.y - 18, 29, 3); ctx.fillRect(c.x - 14, c.y + 8, 29, 3);
    if (c.progress > 0) { stroke(c.x, c.y - 2, 22, '#7dff8f', 3, 1, -Math.PI / 2, -Math.PI / 2 + c.progress * TAU); ctx.globalAlpha = 1; }
  }
  /* Arrows at the screen edge point to the cage, chests and the boss. */
  function guide(game, camX, camY, clock) {
    const marks = [];
    if (game.cage) marks.push([game.cage, '#ffe45c']);
    for (const it of game.items) if (it.kind === 'chest') marks.push([it, '#ffb05c']);
    if (game.boss && !game.boss.dead) marks.push([game.boss, '#ff5a5a']);
    for (const [o, color] of marks) {
      const x = o.x - camX, y = o.y - camY;
      if (x > 6 && y > 6 && x < R.vw - 6 && y < R.vh - 6) continue;
      const a = Math.atan2(y - R.vh / 2, x - R.vw / 2);
      const ex = LL.clamp(x, 16, R.vw - 16), ey = LL.clamp(y, 34, R.vh - 16), b = Math.sin(clock * 8) * 2;
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.translate(b, 0);
      ctx.fillStyle = color; ctx.strokeStyle = '#1b1430'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, -8); ctx.lineTo(-2, 0); ctx.lineTo(-5, 8); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  }
})();
