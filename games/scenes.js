// Original illustrated scenes, drawn in code so each game stays fast to load.
(() => {
  const TAU = Math.PI * 2;
  function guy(c, x, y, s, hat) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#f3c7a1'; c.beginPath(); c.arc(0, 8, 28, 0, TAU); c.fill();
    c.fillStyle = '#14233f'; c.beginPath(); c.arc(-10, 4, 4.2, 0, TAU); c.arc(10, 4, 4.2, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-8.5, 2.6, 1.4, 0, TAU); c.arc(11.5, 2.6, 1.4, 0, TAU); c.fill();
    c.fillStyle = '#f0a0a0'; c.beginPath(); c.ellipse(-16, 12, 5, 3, 0, 0, TAU); c.ellipse(16, 12, 5, 3, 0, 0, TAU); c.fill();
    c.strokeStyle = '#a33'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 14, 8, 0.15, Math.PI - 0.15); c.stroke();
    c.fillStyle = hat || '#1aa6a6'; c.beginPath(); c.ellipse(0, -16, 26, 10, 0, 0, TAU); c.fill();
    c.fillRect(-22, -16, 44, 8);
    c.restore();
  }
  function cloud(c, x, y, s) {
    c.fillStyle = '#fff'; c.beginPath();
    c.ellipse(x, y, 28 * s, 14 * s, 0, 0, TAU);
    c.ellipse(x + 18 * s, y + 2, 18 * s, 12 * s, 0, 0, TAU);
    c.ellipse(x - 16 * s, y + 3, 16 * s, 10 * s, 0, 0, TAU);
    c.fill();
  }
  function hill(c, w, h, y, color) {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y);
    c.quadraticCurveTo(w * 0.25, y - 40, w * 0.5, y); c.quadraticCurveTo(w * 0.75, y + 36, w, y - 10);
    c.lineTo(w, h); c.fill();
  }
  const PAINT = {
    doodle(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd4ff'); g.addColorStop(1, '#ffe7a8');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      cloud(c, w * 0.2, 70 + Math.sin(t) * 4, 1.1); cloud(c, w * 0.72, 50, 0.9);
      hill(c, w, h, h * 0.62, '#7dbe6a'); hill(c, w, h, h * 0.74, '#5ea056');
      c.fillStyle = '#fff8e4'; c.fillRect(w * 0.08, h * 0.58, w * 0.28, h * 0.22);
      c.fillStyle = '#c45c3a'; c.beginPath(); c.moveTo(w * 0.06, h * 0.58); c.lineTo(w * 0.22, h * 0.48); c.lineTo(w * 0.38, h * 0.58); c.fill();
      guy(c, w * 0.78, h * 0.7, Math.min(w, h) / 280, '#e23744');
      c.fillStyle = '#14233f'; c.fillRect(w * 0.7, h * 0.78, 46, 8);
    },
    keycap(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7ad0ff'); g.addColorStop(0.55, '#ffe08a'); g.addColorStop(1, '#ff9f6b');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#ff5d8f' : '#fff';
        c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo((i + 1) * w / 8, 0); c.lineTo((i + 0.5) * w / 8, 70 + Math.sin(t + i) * 4); c.fill();
      }
      hill(c, w, h, h * 0.7, '#f0c14b');
      c.fillStyle = '#c44536'; c.fillRect(w * 0.12, h * 0.48, 18, h * 0.28);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.12 + 9, h * 0.48, 28, Math.PI, 0); c.fill();
      guy(c, w * 0.82, h * 0.68, Math.min(w, h) / 260, '#6b3fa0');
    },
    picnic(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#79c7f2'); g.addColorStop(1, '#d7f0b0');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      cloud(c, w * 0.3, 60, 1); cloud(c, w * 0.8, 90, 0.7);
      hill(c, w, h, h * 0.55, '#6fbf73');
      c.fillStyle = '#f4efe2';
      c.save(); c.translate(w * 0.5, h * 0.78); c.rotate(-0.04);
      for (let y = -70; y < 70; y += 18) for (let x = -150; x < 150; x += 18) {
        c.fillStyle = ((x + y) / 18) % 2 ? '#e85d4c' : '#fff8e4';
        c.fillRect(x, y, 18, 18);
      }
      c.restore();
      guy(c, w * 0.18, h * 0.62, Math.min(w, h) / 300, '#1f7a4d');
      c.fillStyle = '#8a5a32'; c.fillRect(w * 0.7, h * 0.58, 54, 28);
    },
    mahjong(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b9e7c8'); g.addColorStop(1, '#1f7a4d');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = '#2f8f58';
        c.beginPath(); c.ellipse(40 + i * (w / 8), h * 0.2 + Math.sin(t + i) * 6, 26, 40, 0, 0, TAU); c.fill();
      }
      hill(c, w, h, h * 0.68, '#176b40');
      guy(c, w * 0.14, h * 0.72, Math.min(w, h) / 300, '#f0c14b');
      c.fillStyle = '#fff8e4'; c.strokeStyle = '#14233f'; c.lineWidth = 3;
      c.beginPath(); c.roundRect(w * 0.72, h * 0.58, 42, 54, 8); c.fill(); c.stroke();
    },
    sudoku(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fc3fb'); g.addColorStop(1, '#f7e7c1');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d7b07a'; c.fillRect(0, h * 0.7, w, h * 0.3);
      c.fillStyle = '#8a5a32'; c.fillRect(w * 0.08, h * 0.42, w * 0.22, h * 0.3);
      for (let i = 0; i < 4; i++) { c.fillStyle = ['#c44536', '#1a5fae', '#1f7a4d', '#e0a100'][i]; c.fillRect(w * 0.1, h * 0.46 + i * 18, w * 0.18, 12); }
      cloud(c, w * 0.7, 64 + Math.sin(t) * 3, 1);
      guy(c, w * 0.78, h * 0.62, Math.min(w, h) / 280, '#3d6b8a');
    },
    snack(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd7a1'); g.addColorStop(1, '#f3d2a2');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      hill(c, w, h, h * 0.58, '#8fbf62');
      c.fillStyle = '#fff8e4';
      for (let y = h * 0.62; y < h; y += 22) for (let x = 0; x < w; x += 22) {
        c.fillStyle = ((x + y) / 22) % 2 ? '#e7b56a' : '#fff4dc';
        c.fillRect(x, y, 22, 22);
      }
      guy(c, w * 0.16, h * 0.55, Math.min(w, h) / 280, '#c9844a');
      c.fillStyle = '#c44536'; c.beginPath(); c.arc(w * 0.82, h * 0.5 + Math.sin(t) * 3, 16, 0, TAU); c.fill();
    },
  };

  function mount(kind) {
    let canvas = document.getElementById('pk-scene');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'pk-scene';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.prepend(canvas);
    }
    const paint = PAINT[kind] || PAINT.doodle;
    let t = 0, raf = 0;
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = innerWidth, h = innerHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      const c = canvas.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(c, w, h, t);
    };
    const loop = now => {
      t = now / 700;
      if (!document.body.classList.contains('pk-calm')) draw();
      raf = requestAnimationFrame(loop);
    };
    draw();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(loop);
    addEventListener('resize', draw);
    return () => cancelAnimationFrame(raf);
  }

  window.PlayScenes = { mount, guy };
})();
