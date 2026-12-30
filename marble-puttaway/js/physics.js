/* Marble physics. Knows nothing about strokes, par, turns or the page, so any rule set can use it.
   A World holds any number of marbles; each has an `owner`, so a battle mode only needs new rules (see README.md).
   Fixed time step and no random numbers: the same shot at the same moment always gives the same result. */
(function (root) {
  const MP = root.MP = root.MP || {};
  const STEP = 1 / 240, R = 22, HOLE = 34, MAX_SPEED = 1550, DRAG = .3, TAU = Math.PI * 2;

  // How lively each material is when a marble bounces off it
  const BOUNCE = { edge: .8, rock: .8, wood: .78, stick: .8, block: .82, steel: .86, sandcastle: .5, mushroom: 1.15, tire: 1.05, gate: .75 };
  // How much each patch multiplies rolling friction
  const PATCH = { sand: 3.1, weeds: 2.2 };

  const len = (x, y) => Math.sqrt(x * x + y * y);   // much quicker than Math.hypot
  const inPoly = (p, x, y) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const inEllipse = (z, x, y, pad) => { const dx = (x - z.x) / (z.rx + (pad || 0)), dy = (y - z.y) / (z.ry + (pad || 0)); return dx * dx + dy * dy < 1; };
  const inRect = (z, x, y) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;

  // Where a moving part is at time t, and how fast it is going
  function pose(s, t) {
    if (s.move === 'slide') {
      const w = TAU / s.period, a = w * t + (s.phase || 0);
      return { x: s.x + s.dx * Math.sin(a), y: s.y + s.dy * Math.sin(a), vx: s.dx * w * Math.cos(a), vy: s.dy * w * Math.cos(a), a: s.a || 0, w: 0 };
    }
    return { x: s.x, y: s.y, vx: 0, vy: 0, a: (s.phase || 0) + s.speed * t, w: s.speed };
  }

  // Turns a course's obstacles into circles, capsules and boxes
  function compile(course) {
    const still = [], moving = [], p = course.outline, open = course.open || [];
    p.forEach((a, i) => { if (!open.includes(i)) { const b = p[(i + 1) % p.length]; still.push({ t: 'cap', x1: a[0], y1: a[1], x2: b[0], y2: b[1], r: 0, mat: 'edge' }); } });
    for (const s of course.solids || []) {
      if (s.move) moving.push(s);
      else if (s.r !== undefined && s.x2 === undefined) still.push({ t: 'circle', x: s.x, y: s.y, r: s.r, mat: s.mat, src: s });
      else if (s.x2 !== undefined) still.push({ t: 'cap', x1: s.x, y1: s.y, x2: s.x2, y2: s.y2, r: s.r, mat: s.mat, src: s });
      else still.push({ t: 'box', x: s.x, y: s.y, hw: s.w / 2, hh: s.h / 2, c: Math.cos(s.a || 0), s: Math.sin(s.a || 0), mat: s.mat, src: s });
    }
    // The pipe behind each tunnel mouth is solid
    for (const q of course.tubes || []) for (const m of [q.a, q.b]) {
      const c = Math.cos(m.dir), n = Math.sin(m.dir);
      still.push({ t: 'cap', x1: m.x - c * 54, y1: m.y - n * 54, x2: m.x - c * 58, y2: m.y - n * 58, r: 32, mat: 'steel' });
    }
    for (const s of still) if (s.t === 'cap') { const dx = s.x2 - s.x1, dy = s.y2 - s.y1; s.dx = dx; s.dy = dy; s.l2 = dx * dx + dy * dy || 1; }
    // A box round each shape, so far-away ones are skipped quickly
    for (const s of still) {
      const e = s.t === 'circle' ? s.r : s.t === 'box' ? len(s.hw, s.hh) : s.r, x1 = s.t === 'cap' ? s.x1 : s.x, x2 = s.t === 'cap' ? s.x2 : s.x, y1 = s.t === 'cap' ? s.y1 : s.y, y2 = s.t === 'cap' ? s.y2 : s.y;
      s.L = Math.min(x1, x2) - e; s.R = Math.max(x1, x2) + e; s.T = Math.min(y1, y2) - e; s.B = Math.max(y1, y2) + e;
    }
    const mouths = []; for (const q of course.tubes || []) mouths.push({ from: q.a, to: q.b }, { from: q.b, to: q.a });
    return { still, moving, mouths };
  }

  const hit = { nx: 0, ny: 0, pen: 0 };
  // Does a circle at x, y with radius r touch this shape? Fills `hit` with the way out.
  function touch(s, x, y, r) {
    let cx, cy, sr = 0;
    if (s.t === 'circle') { cx = s.x; cy = s.y; sr = s.r; }
    else if (s.t === 'cap') {
      let k = ((x - s.x1) * s.dx + (y - s.y1) * s.dy) / s.l2; k = k < 0 ? 0 : k > 1 ? 1 : k;
      cx = s.x1 + s.dx * k; cy = s.y1 + s.dy * k; sr = s.r;
    } else {
      const rx = x - s.x, ry = y - s.y, lx = rx * s.c + ry * s.s, ly = ry * s.c - rx * s.s;
      const qx = lx < -s.hw ? -s.hw : lx > s.hw ? s.hw : lx, qy = ly < -s.hh ? -s.hh : ly > s.hh ? s.hh : ly;
      if (qx === lx && qy === ly) {            // centre is inside the box: leave by the nearest side
        const ax = s.hw - Math.abs(lx), ay = s.hh - Math.abs(ly); let nx = 0, ny = 0;
        if (ax < ay) nx = lx < 0 ? -1 : 1; else ny = ly < 0 ? -1 : 1;
        hit.nx = nx * s.c - ny * s.s; hit.ny = nx * s.s + ny * s.c; hit.pen = Math.min(ax, ay) + r; return true;
      }
      cx = s.x + qx * s.c - qy * s.s; cy = s.y + qx * s.s + qy * s.c;
    }
    const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy, lim = r + sr;
    if (d2 >= lim * lim) return false;
    const d = Math.sqrt(d2) || 1e-6; hit.nx = dx / d; hit.ny = dy / d; hit.pen = lim - d; return true;
  }

  class World {
    constructor(course) {
      this.course = course; this.t = 0; this.marbles = []; this.onEvent = null;
      Object.assign(this, compile(course));
      this.live = this.moving.map(s => s.move === 'spin' ? { t: 'cap', r: s.r, mat: s.mat, src: s } : { t: 'box', hw: s.w / 2, hh: s.h / 2, mat: s.mat, src: s });
      this.pose();
    }
    // top: how fast it can be flicked. grip: rolling friction. patch, tilt: how much sand and slopes bother it.
    add(m) { const o = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: R, mass: 1, top: 1, grip: 1, patch: 1, tilt: 1, owner: 0, kind: 'shooter', state: 'on', id: this.marbles.length }, m); this.marbles.push(o); return o; }
    // A copy that can run ahead without touching this one (aiming guide, tests, a future computer player)
    fork() {
      const w = Object.create(World.prototype);
      w.course = this.course; w.t = this.t; w.still = this.still; w.moving = this.moving; w.mouths = this.mouths; w.onEvent = null;
      w.live = this.live.map(s => Object.assign({}, s)); w.marbles = this.marbles.map(m => Object.assign({}, m));
      return w;
    }
    emit(type, data) { if (this.onEvent) this.onEvent(type, data); }
    pose() {
      for (const s of this.live) {
        const p = pose(s.src, this.t); s.x = p.x; s.y = p.y; s.vx = p.vx; s.vy = p.vy; s.w = p.w;
        const c = Math.cos(p.a), n = Math.sin(p.a);
        if (s.t === 'cap') { const L = s.src.len; s.x1 = p.x - c * L; s.y1 = p.y - n * L; s.x2 = p.x + c * L; s.y2 = p.y + n * L; s.dx = s.x2 - s.x1; s.dy = s.y2 - s.y1; s.l2 = s.dx * s.dx + s.dy * s.dy; }
        else { s.c = c; s.s = n; }
      }
    }
    shoot(m, angle, power) { const v = MAX_SPEED * m.top * (this.course.power || 1) * Math.max(0, Math.min(1, power)); m.vx = Math.cos(angle) * v; m.vy = Math.sin(angle) * v; }
    moving_(m) { return m.state === 'tube' || (m.state === 'on' && (m.vx !== 0 || m.vy !== 0)); }
    get settled() { return !this.marbles.some(m => this.moving_(m)); }

    step(dt = STEP) {
      this.t += dt; if (this.live.length) this.pose();
      for (const m of this.marbles) {
        if (m.state === 'tube') { if (this.t >= m.exitAt) this.leaveTube(m); continue; }
        if (m.state === 'on') this.roll(m, dt);
      }
      const M = this.marbles;
      for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) if (M[i].state === 'on' && M[j].state === 'on' && (M[i].vx || M[i].vy || M[j].vx || M[j].vy)) this.knock(M[i], M[j]);
      for (const m of M) if (m.state === 'on') { const idle = !m.vx && !m.vy && m.x === m.px && m.y === m.py; if (idle && !this.live.length) continue; this.walls(m); this.places(m); m.px = m.x; m.py = m.y; }
    }

    // Slopes, patches and rolling friction
    roll(m, dt) {
      const c = this.course; let mu = c.friction, ax = 0, ay = 0;
      for (const z of c.zones || []) {
        if (PATCH[z.k]) { if (inEllipse(z, m.x, m.y)) mu = Math.max(mu, c.friction * (1 + (PATCH[z.k] - 1) * m.patch)); }
        else if (z.k === 'slope') { if (inRect(z, m.x, m.y)) { ax += z.ax; ay += z.ay; } }
        else if (z.k === 'mound') { const dx = m.x - z.x, dy = m.y - z.y, d = len(dx, dy); if (d < z.r && d > .01) { const f = z.f * Math.sin(Math.PI * d / z.r) / d; ax += dx * f; ay += dy * f; } }
      }
      ax *= m.tilt; ay *= m.tilt; mu *= m.grip;
      const h = c.hole, hx = h.x - m.x, hy = h.y - m.y, hd = len(hx, hy);
      const H = c.holeR || HOLE; if (hd < H + 6 && hd > .01) { const f = (hd < H ? 2600 : 700) / hd; ax += hx * f; ay += hy * f; }
      if (!ax && !ay && !m.vx && !m.vy) return;
      m.vx += ax * dt; m.vy += ay * dt;
      const v = len(m.vx, m.vy), cut = (mu + DRAG * v) * dt;
      if (cut >= v) { m.vx = m.vy = 0; return; }
      const k = 1 - cut / v; m.vx *= k; m.vy *= k; m.x += m.vx * dt; m.y += m.vy * dt;
    }

    knock(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, lim = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= lim * lim) return;
      const d = Math.sqrt(d2) || 1e-6, nx = d2 ? dx / d : 1, ny = dy / d, tot = a.mass + b.mass, pen = lim - d;
      a.x -= nx * pen * b.mass / tot; a.y -= ny * pen * b.mass / tot; b.x += nx * pen * a.mass / tot; b.y += ny * pen * a.mass / tot;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) return;
      const j = 1.94 * rel / tot;
      a.vx -= nx * j * b.mass; a.vy -= ny * j * b.mass; b.vx += nx * j * a.mass; b.vy += ny * j * a.mass;
      a.lastHit = b.id; b.lastHit = a.id;
      this.emit('knock', { a, b, v: rel, x: a.x + nx * a.r, y: a.y + ny * a.r });
    }

    walls(m) {
      const S = this.still, r = m.r;
      for (let i = 0; i < S.length; i++) { const s = S[i]; if (m.x + r > s.L && m.x - r < s.R && m.y + r > s.T && m.y - r < s.B && touch(s, m.x, m.y, r)) this.bounce(m, s, 0, 0); }
      for (const s of this.live) if (touch(s, m.x, m.y, m.r)) this.bounce(m, s, s.vx - s.w * (m.y - s.y), s.vy + s.w * (m.x - s.x));
    }
    bounce(m, s, sx, sy) {
      const { nx, ny, pen } = hit; m.x += nx * pen; m.y += ny * pen;
      const vn = (m.vx - sx) * nx + (m.vy - sy) * ny;
      if (vn >= 0) return;
      let e = BOUNCE[s.mat] === undefined ? .7 : BOUNCE[s.mat]; if (vn > -14) e = 0;
      let out = -(1 + e) * vn; if (e > 1) out = Math.min(out, -vn + 900);
      const tx = -ny, ty = nx, vt = (m.vx - sx) * tx + (m.vy - sy) * ty;
      m.vx += nx * out - tx * vt * .03; m.vy += ny * out - ty * vt * .03;
      if (vn < -14) this.emit('wall', { m, mat: s.mat, v: -vn, x: m.x - nx * m.r, y: m.y - ny * m.r, src: s.src });
    }

    // Tunnels, the hole, water and the edge of the course
    places(m) {
      const c = this.course, v = len(m.vx, m.vy);
      if (v > 0) for (const { from, to } of this.mouths) {
        const dx = m.x - from.x, dy = m.y - from.y;
        if (dx * dx + dy * dy < 28 * 28 && -(m.vx * Math.cos(from.dir) + m.vy * Math.sin(from.dir)) > v * .3) {
          m.state = 'tube'; m.exitAt = this.t + Math.min(1.1, .25 + len(to.x - from.x, to.y - from.y) / 1400); m.exit = to; m.exitV = Math.max(240, v * .92); m.vx = m.vy = 0;
          this.emit('tube', { m, x: from.x, y: from.y }); return;
        }
      }
      const hd = len(c.hole.x - m.x, c.hole.y - m.y);
      const H = c.holeR || HOLE; if (hd < H * .62 && v < 760 * H / HOLE) { m.state = 'sunk'; m.at = this.t; m.vx = m.vy = 0; this.emit('sink', { m }); return; }
      for (const z of c.zones || []) if (z.k === 'water' && inEllipse(z, m.x, m.y, -4)) { this.lose(m, 'water'); return; }
      if (!inPoly(c.outline, m.x, m.y)) this.lose(m, 'edge');
    }
    lose(m, how) { m.state = 'out'; m.at = this.t; m.how = how; m.vx = m.vy = 0; this.emit('out', { m, how, x: m.x, y: m.y }); }
    leaveTube(m) {
      const e = m.exit, c = Math.cos(e.dir), n = Math.sin(e.dir);
      m.state = 'on'; m.x = e.x + c * 4; m.y = e.y + n * 4; m.vx = c * m.exitV; m.vy = n * m.exitV; this.emit('exit', { m, x: m.x, y: m.y });
    }

    // Is this a legal place for a marble to sit? Moving parts count along their whole path.
    isFree(x, y, r, skip) {
      const c = this.course;
      if (!inPoly(c.outline, x, y) || len(c.hole.x - x, c.hole.y - y) < (c.holeR || HOLE) + r) return false;
      for (const z of c.zones || []) if (z.k === 'water' && inEllipse(z, x, y, r)) return false;
      for (const s of this.still) if (touch(s, x, y, r)) return false;
      for (const s of this.live) if (touch(s, x, y, r + 2)) return false;
      return !this.marbles.some(m => m !== skip && m.state === 'on' && len(m.x - x, m.y - y) < m.r + r + 1);
    }
    // Put a marble back at a spot, or as close to it as there is room
    place(m, x, y) {
      let bx = x, by = y;
      search: for (let d = 0; d < 400; d += 9) for (let i = 0, n = d ? 20 : 1; i < n; i++) {
        const a = i / n * TAU, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
        if (this.isFree(px, py, m.r, m)) { bx = px; by = py; break search; }
      }
      m.x = bx; m.y = by; m.vx = m.vy = 0; m.state = 'on';
    }
  }

  Object.assign(MP, { World, STEP, MARBLE_R: R, HOLE_R: HOLE, MAX_SPEED, inPoly, pose });
})(typeof window === 'undefined' ? globalThis : window);
