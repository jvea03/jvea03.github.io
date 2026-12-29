/* Draws the battle: backdrop, characters, health bars, particles, spell effects and damage numbers.
   It only shows what the battle's snapshots say. Everything is measured in units and drawn at the screen's own sharpness. */
(function (root) {
  const LW = root.LW = root.LW || {}, { text, FONT, mix } = LW.paper, R = LW.ART.R;
  const card = (g, pts, col, rim) => { const go = (dx, dy) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0] + dx, q[1] + dy) : g.moveTo(q[0] + dx, q[1] + dy)); g.closePath(); }; g.fillStyle = 'rgba(28,14,34,.32)'; go(.5, 1.2); g.fill(); g.fillStyle = col; go(0, 0); g.fill(); if (rim !== 0) { g.strokeStyle = rim || mix(col, '#fff6e6', .5); g.lineWidth = .45; g.stroke(); } };
  const slip = (g, x, y, w, h, col, rim) => card(g, [[x - .4, y + .3], [x + w, y - .4], [x + w + .5, y + h], [x, y + h + .4]], col, rim);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  class Scene {
    constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.parts = []; this.nums = []; this.fx = []; this.anim = {}; this.t = 0; this.shake = 0; this.flash = null; this.realm = 'whisperwood'; this.state = null; this.pose = 'idle'; this.running = false; this.ghosts = []; this.dark = 0; }
    size() {
      const b = this.c.getBoundingClientRect(); if (b.width < 10 || b.height < 10) return;
      const s = Math.max(.75, Math.min(b.height / 172, b.width / 205)), W = b.width / s, H = b.height / s, d = Math.min(2.5, root.devicePixelRatio || 1), w = Math.round(b.width * d), hh = Math.round(b.height * d);
      this.s = s; this.q = w / W; this.W = W; this.H = H; if (this.c.width !== w || this.c.height !== hh) { this.c.width = w; this.c.height = hh; }
    }
    start() { if (this.running) return; this.running = true; this.last = performance.now(); const f = now => { if (!this.running) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (!this.paused) { this.step(dt); this.draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); }
    stop() { this.running = false; }
    reset(realm) { this.realm = realm; this.parts = []; this.nums = []; this.fx = []; this.anim = {}; this.ghosts = []; this.shake = 0; this.flash = null; this.pose = 'idle'; this.dark = 0; this.size(); }

    /* ---- where things stand ---- */
    get foot() { return Math.round(this.H * .9); }
    heroPos() { return { x: Math.round(Math.max(30, Math.min(this.W * .2, 110))), y: this.foot }; }
    foePos(i) {
      const F = this.state.foes, n = F.length, b = F.findIndex(f => f.boss), W = this.W, L = Math.max(this.W * .4, 78);
      const at = k => Math.round(L + (W - L) * k);
      if (b >= 0) { if (i === b) return { x: Math.max(at(.52), Math.min(at(.56), W - 66)), y: this.foot - 1 }; const k = F.slice(0, i).filter((f, j) => j !== b).length; return { x: at(k ? .93 : .06), y: this.foot + 5 }; }
      return { x: at(n === 1 ? .55 : n === 2 ? [.25, .76][i] : [.12, .47, .83][i]), y: this.foot + (n > 1 && i % 2 ? 5 : 0) };
    }
    art(f) { return f.id === 'hollow' ? 'hollow' + f.phase : f.id; }
    foeBox(i) { const f = this.state.foes[i], a = LW.ART[this.art(f)], p = this.foePos(i); return { x: p.x - a.w / 2, y: p.y - a.h, w: a.w, h: a.h, cx: p.x, cy: p.y - a.h * .5, top: p.y - a.h }; }
    index(uid) { return this.state ? this.state.foes.findIndex(f => f.uid === uid) : -1; }
    center(uid) { const i = this.index(uid); if (i < 0) { const h = this.heroPos(); return { x: h.x, y: h.y - 28 }; } const b = this.foeBox(i); return { x: b.cx, y: b.cy }; }
    toPage(p) { const b = this.c.getBoundingClientRect(); return { x: b.left + p.x * b.width / this.W, y: b.top + p.y * b.height / this.H }; }
    pickAt(px, py) { // which enemy is under a tap
      if (!this.state) return -1; const b = this.c.getBoundingClientRect(), x = (px - b.left) * this.W / b.width, y = (py - b.top) * this.H / b.height; let best = -1, d = 1e9;
      this.state.foes.forEach((f, i) => { if (f.hp <= 0) return; const q = this.foeBox(i); if (x > q.x - 8 && x < q.x + q.w + 8 && y > q.top - 34 && y < q.y + q.h + 14) { const k = Math.abs(x - q.cx) / q.w; if (k < d) { d = k; best = i; } } }); return best;
    }

    /* ---- effects ---- */
    part(o) { if (this.parts.length < 420) this.parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: .6, max: .6, c: '#fff', size: 1 }, o, { max: o.life || .6 })); }
    burst(x, y, ramp, n, sp) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.2, 1) * (sp || 60); this.part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60, life: rnd(.25, .7), c: pick(ramp), size: Math.random() < .3 ? 2 : 1 }); } }
    number(x, y, s, o) { this.nums.push(Object.assign({ x, y: Math.max(24, y), s: String(s), t: 0, color: '#fff', edge: '#3a1c2c', scale: 1 }, o)); }
    kick(n) { if (LW.game.settings.shake && !LW.game.settings.calm) this.shake = Math.max(this.shake, n); }
    blink(c, t) { if (!LW.game.settings.calm) this.flash = { c, t, max: t }; }
    act(uid, k, len) { this.anim[uid] = { k, t: 0, len: len || .3 }; }

    /* Each element has its own look. */
    magic(el, x, y, big) {
      const r = LW.ELEMENTS[el].ramp, H = this.H, n = big ? 1.5 : 1, floor = this.foot;
      if (el === 'fire') { for (let i = 0; i < 7 * n; i++) this.fx.push({ k: 'flame', x: x + rnd(-26, 26), y: floor + rnd(-3, 5), h: rnd(26, 58), t: -i * .05, len: .8, r, seed: i }); for (let i = 0; i < 30 * n; i++) this.part({ x: x + rnd(-22, 22), y: floor - rnd(0, 12), vx: rnd(-8, 8), vy: rnd(-120, -30), life: rnd(.3, .9), c: r, size: pick([1, 2, 3]) }); this.blink('#f0752a', .12); }
      if (el === 'frost') { for (let i = 0; i < 9 * n; i++) this.fx.push({ k: 'shard', x: x + rnd(-24, 24), y: floor + rnd(-4, 4), h: rnd(12, 34), t: -i * .03, len: .8, r }); for (let i = 0; i < 24; i++) this.part({ x: x + rnd(-30, 30), y: y - 40, vx: rnd(-10, 10), vy: rnd(20, 70), life: rnd(.5, 1), c: pick(r.slice(2)) }); }
      if (el === 'storm') { for (let i = 0; i < 3 * n; i++) this.fx.push({ k: 'bolt', x: x + rnd(-16, 16), y: floor - rnd(0, 20), t: -i * .09, len: .26, r, seed: Math.random() * 1e4 }); this.blink('#fff48a', .1); this.kick(3); }
      if (el === 'light') { this.fx.push({ k: 'beam', x, y: floor, w: 18 * n, t: 0, len: .7, r }); for (let i = 0; i < 30; i++) this.part({ x: x + rnd(-18, 18), y: floor - rnd(0, 60), vy: rnd(-50, -10), life: rnd(.4, 1), c: pick(r.slice(2)) }); }
      if (el === 'nature') { for (let i = 0; i < 5; i++) this.fx.push({ k: 'vine', x: x + (i - 2) * 11, y: floor + 2, h: rnd(28, 54), t: -i * .05, len: .8, r, seed: i }); for (let i = 0; i < 20; i++) this.part({ x: x + rnd(-26, 26), y: y + rnd(-20, 20), vx: rnd(-20, 20), vy: rnd(-30, 5), g: 30, life: rnd(.5, 1.1), c: pick(r.slice(1)), size: 2 }); }
      if (el === 'water') { this.fx.push({ k: 'wave', x: -30, y: floor + 4, t: 0, len: .9, r }); for (let i = 0; i < 30; i++) this.part({ x: x + rnd(-24, 24), y: floor - rnd(0, 26), vx: rnd(-20, 40), vy: rnd(-90, -30), g: 180, life: rnd(.4, .9), c: pick(r.slice(2)) }); }
      if (el === 'stone') { for (let i = 0; i < 6 * n; i++) this.fx.push({ k: 'rock', x: x + rnd(-24, 24), y: floor - rnd(0, 14), t: -i * .07, len: .5, r, size: rnd(4, 8) }); this.kick(5); }
      if (el === 'shadow') { for (let i = 0; i < 34; i++) { const a = rnd(0, 6.28), d = rnd(30, 54); this.part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.7, vy: -Math.sin(a) * d * 1.7, life: .55, c: pick(r.slice(1)), size: pick([1, 2, 3]) }); } }
      if (el === 'arcane') { this.fx.push({ k: 'ring', x, y, t: 0, len: .8, r }); this.burst(x, y, r.slice(2), 20, 70); }
    }

    /* ---- time ---- */
    step(dt) {
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 18); if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
      for (const k in this.anim) { const a = this.anim[k]; a.t += dt; if (a.t >= a.len) { delete this.anim[k]; if (k === 'hero') this.pose = 'idle'; } }
      this.parts = this.parts.filter(p => { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; });
      this.nums = this.nums.filter(n => (n.t += dt) < 1.15); this.fx = this.fx.filter(f => (f.t += dt) < f.len); this.ghosts = this.ghosts.filter(f => (f.t += dt) < f.len);
      if (Math.random() < dt * (LW.game.settings.calm ? 3 : 9)) this.ambient();
    }
    ambient() {
      const W = this.W, H = this.H, x = rnd(0, W), y = rnd(0, H * .8);
      ({ whisperwood: () => this.part({ x, y: y + 20, vx: rnd(-4, 4), vy: rnd(-8, -2), life: 3, c: pick(['#f4ffc8', '#c0f078']), soft: 1 }), caverns: () => this.part({ x, y, vy: 0, life: 1, c: pick(['#e4fbff', '#ffd4e8', '#90ecdc']), soft: 1 }), library: () => this.part({ x, y, vx: rnd(-3, 3), vy: rnd(2, 6), life: 4, c: '#f4e8c4', soft: 1 }), kingdom: () => this.part({ x, y: H * .7, vx: rnd(4, 14), vy: rnd(-16, -6), life: 4, c: pick(['#ffc04a', '#f0752a', '#6c3058']), size: pick([1, 2]) }), silent: () => this.part({ x, y: H, vy: rnd(-14, -6), life: 5, c: '#8c7cd0', ch: pick(ABC), soft: 1 }), hollow: () => this.part({ x, y: H * .8, vx: rnd(-6, 6), vy: rnd(-22, -8), life: 4, c: pick(['#c86484', '#e8d8d8']), ch: Math.random() < .5 ? pick(ABC) : null, soft: 1 }) }[this.realm] || (() => {}))();
    }

    /* ---- drawing ---- */
    draw() {
      const g = this.g, W = this.W, H = this.H; if (!W) return;
      g.setTransform(this.q, 0, 0, this.q, 0, 0); g.imageSmoothingQuality = 'high'; if (this.shake > .3) { g.translate(W / 2, H / 2); g.scale(1.03, 1.03); g.translate(-W / 2 + rnd(-1, 1) * this.shake * .6, -H / 2 + rnd(-1, 1) * this.shake * .4); }
      const bd = LW.backdrop(this.realm, W, H, this.q); g.drawImage(bd, 0, 0, bd.w, bd.h);
      const S = this.state; if (S && S.seal) { g.fillStyle = 'rgba(20,8,50,.45)'; g.fillRect(-8, -8, W + 16, H + 16); }
      if (S) {
        const order = S.foes.map((f, i) => i).sort((a, b) => (S.foes[b].boss ? 1 : 0) - (S.foes[a].boss ? 1 : 0) || this.foePos(a).y - this.foePos(b).y);
        for (const q of this.ghosts) { const k = q.t / q.len; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.save(); g.translate(q.x, q.y); g.scale(1, Math.max(.02, 1 - k * k)); LW.stand(g, LW.sprite(q.art, 0, 'rgba(255,250,240,.55)'), 0, 0); g.restore(); g.globalAlpha = 1; } // folded away like a pop-up book
        order.forEach(i => this.drawFoe(S.foes[i], i)); this.drawHero(); order.forEach(i => this.drawBars(S.foes[i], i));
      }
      this.drawFx();
      for (const p of this.parts) { const k = p.life / p.max; g.globalAlpha = p.soft ? Math.min(1, Math.sin(k * 3.14) * .9) : k < .3 ? k / .3 : 1; const c = Array.isArray(p.c) ? p.c[Math.min(p.c.length - 1, Math.floor(k * p.c.length))] : p.c; if (p.ch) text(g, p.ch, p.x, p.y, { color: c, scale: .9 }); else { const z = p.size * .85 + .5, a = p.x * .13 + p.y * .11, u = Math.cos(a) * z, v = Math.sin(a) * z; g.fillStyle = c; g.beginPath(); if (p.soft) g.arc(p.x, p.y, z * .6, 0, 6.3); else { g.moveTo(p.x + u, p.y + v); g.lineTo(p.x - v * .6, p.y + u * .6); g.lineTo(p.x - u, p.y - v); g.lineTo(p.x + v * .6, p.y - u * .6); } g.fill(); } } g.globalAlpha = 1;
      for (const n of this.nums) { const k = n.t / 1.15, y = n.y - 22 * (1 - Math.pow(1 - Math.min(1, k * 1.6), 3)), pop = n.t < .1 && n.scale > 1 ? .6 : 0; g.globalAlpha = k > .75 ? (1 - k) * 4 : 1; text(g, n.s, Math.max(FONT.width(n.s) * n.scale / 2 + 2, Math.min(W - FONT.width(n.s) * n.scale / 2 - 2, n.x)), y, { color: n.color, edge: n.edge, scale: n.scale + pop, align: 'c' }); } g.globalAlpha = 1;
      if (this.flash) { g.globalAlpha = .45 * this.flash.t / this.flash.max; g.fillStyle = this.flash.c; g.fillRect(-8, -8, W + 16, H + 16); g.globalAlpha = 1; }
      if (this.dark) { g.fillStyle = 'rgba(12,6,24,' + this.dark + ')'; g.fillRect(-8, -8, W + 16, H + 16); }
    }
    shadow(x, y, w) { const g = this.g; g.fillStyle = 'rgba(28,14,34,.28)'; g.beginPath(); g.ellipse(x + 1, y + .5, w, w * .13 + 1, 0, 0, 6.3); g.fill(); }
    drawFoe(f, i) {
      if (f.hp <= 0) return; const g = this.g, p = this.foePos(i), a = this.anim[f.uid], id = this.art(f), fr = Math.floor(this.t * 7 + i * 3); let dx = 0, dy = 0, tall = 1, tint = null;
      if (a) { const k = a.t / a.len; if (a.k === 'lunge') dx = -Math.sin(k * 3.14) * 26; if (a.k === 'windup') { dx = Math.sin(k * 3.14) * 6; } if (a.k === 'hurt') { dx = Math.sin(k * 25) * 4 * (1 - k) + 3 * (1 - k); if (k < .35) tint = 'rgba(255,250,240,.8)'; } if (a.k === 'hop') dy = -Math.abs(Math.sin(k * 6.28)) * 6; if (a.k === 'rise') tall = k >= 1 ? 1 : 1 - Math.pow(1 - k, 2) * Math.cos(k * 7); }
      if (f.st.freeze) tint = tint || 'rgba(150,220,255,.62)';
      const charging = f.intent && f.intent.k === 'heavy'; if (charging) dx += Math.sin(this.t * 40) * .8;
      this.shadow(p.x, p.y + 1, LW.ART[id].w * .4); const s = tint ? LW.sprite(id, f.st.freeze ? 0 : fr, tint) : f.elite ? LW.boldSprite(id, fr) : LW.sprite(id, fr); g.save(); g.translate(p.x + dx, p.y + dy); g.rotate(Math.sin(this.t * 1.7 + i * 2) * (f.boss ? .008 : .02)); g.scale(1, Math.max(.02, tall)); LW.stand(g, s, 0, 0); g.restore();
      if (f.block > 0) { g.globalAlpha = .5 + Math.sin(this.t * 4) * .1; g.drawImage(LW.icon('shield'), p.x - 11 - LW.ART[id].w * .34, p.y - 26, 22, 22); g.globalAlpha = 1; }
      if (f.plates > 0) { for (let k = 0; k < f.plates; k++) { const a2 = this.t * .8 + k * 6.28 / f.plates; const px = p.x + Math.cos(a2) * LW.ART[id].w * .42, py = p.y - LW.ART[id].h * .45 + Math.sin(a2) * 14; card(g, [[px, py - 9], [px + 6, py - 3], [px + 5, py + 4], [px, py + 9], [px - 5, py + 4], [px - 6, py - 3]], '#6c80dc'); card(g, [[px, py - 9], [px, py + 9], [px - 5, py + 4], [px - 6, py - 3]], '#98c4f8', 0); } }
      if (f.st.burn && Math.random() < .5) this.part({ x: p.x + rnd(-14, 14), y: p.y - rnd(4, LW.ART[id].h * .7), vy: -34, life: .5, c: LW.ELEMENTS.fire.ramp, size: 2 }); if (f.st.poison && Math.random() < .15) this.part({ x: p.x + rnd(-14, 14), y: p.y - rnd(4, 30), vy: -16, life: .8, c: '#78c848', size: 2 });
    }
    drawBars(f, i) {
      if (f.hp <= 0) return; const g = this.g, b = this.foeBox(i), w = f.boss ? 70 : 34, x = Math.round(Math.min(this.W - w - 3, Math.max(2, b.cx - w / 2))), y = Math.max(f.boss ? 22 : 24, Math.round(b.top - 8));
      if (this.shown === undefined) this.shown = {}; const was = this.shown[f.uid] === undefined ? f.hp : this.shown[f.uid]; this.shown[f.uid] = was + (f.hp - was) * .12;
      const part = v => Math.max(0, w * v / f.max); slip(g, x - 2, y - 2, w + 4, 8, '#fff7e4'); g.fillStyle = '#d9c49a'; g.fillRect(x, y, w, 4); g.fillStyle = '#f2bf4e'; g.fillRect(x, y, part(this.shown[f.uid]), 4); g.fillStyle = f.boss ? '#a83058' : '#c93a35'; g.fillRect(x, y, Math.max(.6, part(f.hp)), 4);
      if (f.id === 'hollow' && f.phase === 3) for (let k = 1; k < 5; k++) { g.fillStyle = '#fff7e4'; g.fillRect(x + w * k / 5 - .5, y, 1, 4); }
      text(g, f.hp, x + w / 2, y - 1.4, { color: '#fff', edge: '#3a1c2c', align: 'c', ew: 2.2, scale: .95 });
      let sx = x; for (const k in f.st) { if (k === 'freeze') continue; const ic = LW.icon(k); g.drawImage(ic, sx - 1, y + 7, 13, 13); text(g, f.st[k].t, sx + 9, y + 12, { color: '#fff', edge: '#3a1c2c' }); sx += 17; } if (f.block) { text(g, f.block, sx + 3, y + 10, { color: '#bcdcf6', edge: '#1f3a64' }); }
      const it = f.intent; if (it) { const ic = LW.icon(it.k === 'guard' ? 'shield' : it.k === 'frozen' ? 'frost' : it.k), lab = it.n && it.k !== 'guard' ? it.n + (it.x ? '×' + it.x : '') : '', tw = 18 + (lab ? FONT.width(lab) + 3 : 0), ix = Math.round(Math.min(this.W - tw - 3, Math.max(2, b.cx - tw / 2))), iy = y - 23 + Math.sin(this.t * 3 + i), hot = it.k === 'heavy'; card(g, [[ix - 2, iy - .6], [ix + tw + 2, iy], [ix + tw + 1.6, iy + 18], [ix + tw / 2 + 3, iy + 18.3], [ix + tw / 2, iy + 21], [ix + tw / 2 - 3, iy + 18.3], [ix - 1.6, iy + 18]], hot ? '#a82f3c' : '#4a4274'); g.drawImage(ic, ix - .5, iy - .4, 19, 19); if (lab) text(g, lab, ix + 19, iy + 5.6, { color: hot ? '#ffe070' : '#ffffff' }); }
      if (this.state.target === i && this.state.foes.filter(q => q.hp > 0).length > 1) { const yy = this.foePos(i).y + 4 + Math.sin(this.t * 6); card(g, [[b.cx, yy], [b.cx + 6, yy + 7], [b.cx, yy + 5], [b.cx - 6, yy + 7]], '#f2bf4e'); }
    }
    drawHero() {
      const g = this.g, p = this.heroPos(), a = this.anim.hero, S = this.state.p; let dx = 0; if (a && a.k === 'hurt') dx = Math.sin(a.t * 60) * 3; if (a && a.k === 'cast') dx = Math.sin(a.t / a.len * 3.14) * 8;
      const id = this.pose === 'idle' ? 'jot' : 'jot_' + this.pose, s = LW.sprite(id, Math.floor(this.t * 7), a && a.k === 'hurt' && a.t < .09 ? 'rgba(255,112,96,.7)' : null); this.shadow(p.x, p.y + 1, 16);
      if (S.hp <= 0) { g.save(); g.translate(p.x + 26, p.y - 8); g.rotate(-1.5); LW.stand(g, LW.sprite('jot_hurt', 0), 0, 0); g.restore(); return; }
      g.save(); g.translate(p.x + 2 + dx, p.y); g.rotate(Math.sin(this.t * 1.5) * .012); LW.stand(g, s, 0, 0); g.restore();
      if (S.block > 0 || S.st.barrier) { const r = 36, c = S.st.barrier ? '#98f0d8' : '#90c8f0'; for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283 + this.t * .5, x = p.x + Math.cos(q) * r, y = p.y - 32 + Math.sin(q) * r; g.globalAlpha = .9; g.save(); g.translate(x, y); g.rotate(q); card(g, [[-2, -4], [2, 0], [-2, 4], [-3.4, 0]], c); g.restore(); } g.globalAlpha = 1; }
      if (S.st.focus && Math.random() < .3) this.part({ x: p.x + rnd(-16, 16), y: p.y, vy: -50, life: .6, c: '#ffd85c' }); if (S.st.poison && Math.random() < .12) this.part({ x: p.x + rnd(-12, 12), y: p.y - rnd(10, 40), vy: -14, life: .8, c: '#78c848', size: 2 });
    }
    drawFx() {
      const g = this.g; for (const f of this.fx) {
        if (f.t < 0) continue; const k = f.t / f.len, r = f.r, x = f.x, y = f.y;
        if (f.k === 'shard') { const h = f.h * Math.min(1, k * 5) * (k > .7 ? (1 - k) / .3 : 1); if (h > 1) { card(g, [[x - 5, y], [x - 4, y - h * .7], [x, y - h], [x + 4, y - h * .65], [x + 5, y]], r[2]); card(g, [[x - 5, y], [x - 4, y - h * .7], [x, y - h], [x - .5, y]], r[4], 0); } }
        if (f.k === 'flame') { const z = Math.sin(Math.min(1, k * 1.15) * 3.14); [[1, r[1]], [.7, r[2]], [.4, r[3]]].forEach(([m, col], j) => { const h = f.h * z * m, w = 9 * m, d = Math.sin(this.t * 11 + f.seed * 2) * 4 * m; if (h > 2) card(g, [[x - w * .6, y], [x - w, y - h * .3], [x - w * .5, y - h * .55], [x - w * .55 + d * .5, y - h * .75], [x + d, y - h], [x + w * .35 + d * .4, y - h * .6], [x + w * .8, y - h * .5], [x + w, y - h * .22], [x + w * .6, y]], col, j ? 0 : undefined); }); }
        if (f.k === 'bolt') { const q = LW.paper.rng(f.seed + Math.floor(k * 3)), L = [[x + 10, -4]]; while (L[L.length - 1][1] < y) { const [bx, by] = L[L.length - 1]; L.push([bx + (q() - .5) * 26 + (x - bx) * .3, Math.min(y, by + 15)]); } const wide = w => L.map(p => [p[0] - w, p[1]]).concat(L.slice().reverse().map(p => [p[0] + w, p[1]])); card(g, wide(3), r[2]); card(g, wide(1.3), r[3], 0); }
        if (f.k === 'beam') { const w = f.w * Math.sin(k * 3.14); g.globalAlpha = .75; card(g, [[x - w * .5, -4], [x + w * .5, -4], [x + w * 1.2, y], [x - w * 1.2, y]], r[2]); g.globalAlpha = .9; card(g, [[x - w * .2, -4], [x + w * .2, -4], [x + w * .6, y], [x - w * .6, y]], r[3], 0); g.globalAlpha = 1; }
        if (f.k === 'vine') { const h = f.h * Math.min(1, k * 3) * (k > .75 ? (1 - k) * 4 : 1), L = []; for (let j = 0; j <= 8; j++) L.push([x + Math.sin(j + f.seed) * 4, y - h * j / 8]); if (h > 2) { card(g, L.map((p, j) => [p[0] - 2.2 + j * .22, p[1]]).concat(L.slice().reverse().map((p, j) => [p[0] + .5 + j * .22, p[1]])), r[1]); for (let j = 2; j < 8; j += 2) { const [vx, vy] = L[j], d = j % 4 ? 1 : -1; card(g, [[vx, vy], [vx + d * 4, vy - 4], [vx + d * 8, vy - 3], [vx + d * 4, vy]], r[2]); } } }
        if (f.k === 'wave') { const cx = -50 + k * (this.W + 110); [[0, 1, r[1]], [-9, .74, r[2]], [-16, .46, r[3]]].forEach(([d, m, col]) => { const h = 50 * m * Math.sin(k * 3.14), L = [[cx - 46 + d, y + 9]]; for (let j = 0; j <= 12; j++) L.push([cx - 46 + d + j * 7, y - Math.sin(j / 12 * 3.14) * h - (j % 2 ? 4 : 0)]); L.push([cx + 40 + d, y + 9]); card(g, L, col); }); }
        if (f.k === 'rock') { const yy = y - (1 - Math.min(1, k * 2.4)) * 130, q = f.size; card(g, [[x - q, yy + q * .5], [x - q * .7, yy - q * .7], [x + q * .3, yy - q], [x + q, yy - q * .1], [x + q * .6, yy + q * .9], [x - q * .4, yy + q]], r[2]); card(g, [[x - q * .7, yy - q * .7], [x + q * .3, yy - q], [x, yy]], r[3], 0); if (k > .42 && !f.hit) { f.hit = 1; this.burst(x, y, r.slice(1), 8, 60); } }
        if (f.k === 'ring') { const R2 = 10 + k * 34; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + k * 3; g.globalAlpha = 1 - k; text(g, ABC[(i * 5) % 26], x + Math.cos(a) * R2 - 2, y + Math.sin(a) * R2 - 3, { color: r[3], edge: r[0] }); } g.globalAlpha = 1; }
      }
    }
  }
  LW.Scene = Scene;
})(typeof window === 'undefined' ? globalThis : window);
