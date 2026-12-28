/* Particles, floating numbers, short-lived shapes and screen shake. All capped for slow phones. */
(function () {
  const MAX_P = 320, MAX_N = 70;
  const fx = (LL.fx = { parts: [], nums: [], shapes: [], shake: 0, flash: 0 });

  fx.reset = () => { fx.parts.length = fx.nums.length = fx.shapes.length = 0; fx.shake = fx.flash = 0; };
  fx.burst = (x, y, color, n, speed, life, size) => {
    for (let i = 0; i < n && fx.parts.length < MAX_P; i++) {
      const a = Math.random() * LL.TAU, v = (speed || 60) * (0.3 + Math.random());
      fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: (life || 0.4) * (0.6 + Math.random() * 0.8), color, size: size || (Math.random() < 0.3 ? 3 : 2) });
    }
  };
  fx.spark = (x, y, vx, vy, color, life, size) => {
    if (fx.parts.length < MAX_P) fx.parts.push({ x, y, vx, vy, t: 0, life, color, size: size || 2 });
  };
  fx.number = (x, y, text, color, big) => {
    if (fx.nums.length >= MAX_N) fx.nums.shift();
    fx.nums.push({ x: x + LL.rand(-5, 5), y, text, color, big, t: 0 });
  };
  fx.shape = s => { s.t = 0; fx.shapes.push(s); };
  fx.bolt = (x1, y1, x2, y2, color) => {
    const pts = [[x1, y1]], n = 5;
    for (let i = 1; i < n; i++) pts.push([x1 + (x2 - x1) * i / n + LL.rand(-6, 6), y1 + (y2 - y1) * i / n + LL.rand(-6, 6)]);
    pts.push([x2, y2]);
    fx.shape({ kind: 'bolt', pts, color: color || '#7ef4ff', life: 0.16 });
  };
  fx.ring = (x, y, r, color, life) => fx.shape({ kind: 'ring', x, y, r, color, life: life || 0.35 });
  fx.quake = amount => { fx.shake = Math.min(7, Math.max(fx.shake, amount)); };

  fx.update = dt => {
    const P = fx.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
      if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); }
    }
    for (let i = fx.nums.length - 1; i >= 0; i--) { const n = fx.nums[i]; n.t += dt; n.y -= 22 * dt; if (n.t > 0.7) fx.nums.splice(i, 1); }
    for (let i = fx.shapes.length - 1; i >= 0; i--) { const s = fx.shapes[i]; s.t += dt; if (s.t >= s.life) fx.shapes.splice(i, 1); }
    fx.shake = Math.max(0, fx.shake - 18 * dt);
    fx.flash = Math.max(0, fx.flash - 2.5 * dt);
  };
})();
