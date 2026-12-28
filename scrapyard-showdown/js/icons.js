/* Little pictures for buttons and cards, taken of the real 3D models so they always match.
   Each is drawn once, the first time it is needed. */
(function () {
  const SS = window.SS, T = window.THREE;
  const N = 128, cache = {};
  let renderer = null, target, scene, camera;

  SS.initIcons = r => {
    renderer = r;
    target = new T.WebGLRenderTarget(N, N, { samples: 4 });
    scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff, 0x6a5a8c, 2.3));
    const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(4, 8, 7); scene.add(sun);
    camera = new T.PerspectiveCamera(26, 1, 0.1, 200);
  };

  /* Turn the finished picture into an image address the page can use. */
  function snap() {
    const px = new Uint8Array(N * N * 4);
    renderer.readRenderTargetPixels(target, 0, 0, N, N, px);
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const from = ((N - 1 - y) * N + x) * 4, to = (y * N + x) * 4, a = px[from + 3];
      // The renderer hands back linear light, darkened at the edges; screens expect sRGB.
      for (let i = 0; i < 3; i++) img.data[to + i] = a ? 255 * Math.pow(Math.min(1, px[from + i] / a), 1 / 2.2) : 0;
      img.data[to + 3] = a;
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  SS.icon = (slot, id) => {
    const key = slot + ':' + id;
    if (cache[key]) return cache[key];
    const model = SS.partModel(slot, id);
    scene.add(model); model.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(model), mid = box.getCenter(new T.Vector3());
    const face = slot === 'driver', dir = face ? new T.Vector3(0.35, 0.12, 1) : new T.Vector3(0.95, 0.6, 1.15);
    if (face) mid.y += 0.12;
    // Far enough back that the whole thing fits.
    const size = box.getSize(new T.Vector3()).length() * (face ? 0.38 : 0.42);
    camera.position.copy(mid).addScaledVector(dir.normalize(), size / Math.tan(13 * Math.PI / 180));
    camera.lookAt(mid);
    const color = new T.Color(), alpha = renderer.getClearAlpha(), shadows = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(color);
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear();
    renderer.render(scene, camera);
    cache[key] = snap();
    renderer.setRenderTarget(null); renderer.setClearColor(color, alpha); renderer.shadowMap.autoUpdate = shadows;
    scene.remove(model);
    model.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    return cache[key];
  };

  /* A small map of an arena. */
  SS.arenaIcon = id => {
    const key = 'arena:' + id;
    if (cache[key]) return cache[key];
    const a = SS.ARENAS[id], c = document.createElement('canvas'), g = c.getContext('2d'), W = 200, H = 110;
    c.width = W; c.height = H;
    const css = n => '#' + n.toString(16).padStart(6, '0');
    // A tilted look down on the yard, under its own sky.
    const sky = g.createLinearGradient(0, 0, 0, 34); sky.addColorStop(0, css(a.look.sky[0])); sky.addColorStop(1, css(a.look.sky[1]));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const X = (x, z) => W / 2 + x / a.half * (62 + 34 * (1 - z / a.half) / 2 * 1), Y = z => 66 - z / a.half * 38;
    g.fillStyle = css(a.look.hills[0]); g.beginPath(); g.moveTo(0, 34); for (let i = 0; i <= 10; i++) g.lineTo(i * 20, 20 + (i % 2) * 9); g.lineTo(W, 40); g.lineTo(0, 40); g.fill();
    g.fillStyle = a.look.ground; g.fillRect(0, 30, W, H);
    const dot = (x, z, r, h, color) => { const px = X(x, z), py = Y(z), k = r * 1.5; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px + 2, py + 1, k * 1.15, k * 0.55, 0, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(px - k, py); g.lineTo(px - k * 0.4, py - h * 2.2); g.lineTo(px + k * 0.4, py - h * 2.2); g.lineTo(px + k, py); g.fill(); };
    const COL = { pile: '#9a5231', mast: '#ffb52b', igloo: '#ffffff', berg: '#9fd0f2', pine: '#2f7a5a', carousel: '#ff5db0', tent: '#e8262f', bumper: '#4dd8ff', furnace: '#ff7a1a', chimney: '#f0e6dc' };
    for (const p of a.pads || []) { g.fillStyle = p.belt ? '#ffc928' : '#ff8be0'; const s = Math.abs(Math.sin(p.rot)) > 0.5; g.fillRect(X(p.x, p.z) - (s ? 12 : 3), Y(p.z) - (s ? 2 : 7), s ? 24 : 6, s ? 4 : 14); }
    for (const p of a.stampers || []) { g.strokeStyle = '#ff3b30'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(p.x, p.z), Y(p.z), 7, 3.5, 0, 0, 7); g.stroke(); }
    for (const r of a.ramps) { g.fillStyle = '#b57f47'; g.beginPath(); g.ellipse(X(r.x, r.z), Y(r.z), 9, 4, r.rot, 0, 7); g.fill(); }
    for (const o of [...a.circles.map(c => [c.x, c.z, c.r, Math.min(c.h, 7), COL[c.kind]]), ...a.boxes.map(b => [b.x, b.z, 4, 3, b.kind === 'bus' ? '#ffc928' : '#c4603a'])].sort((p, q) => q[1] - p[1])) dot(...o);
    return (cache[key] = c.toDataURL());
  };
})();
