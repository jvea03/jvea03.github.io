/* The 3D garage: your vehicle on a turntable. Drag to spin it, pinch or scroll to zoom. */
(function () {
  const SS = window.SS, T = window.THREE, Kit = SS.Kit;

  SS.createGarage = canvas => {
    const scene = new T.Scene();
    scene.background = new T.Color(0x35304f);
    scene.fog = new T.Fog(0x35304f, 30, 60);
    scene.add(new T.HemisphereLight(0xfff6e6, 0x4a3b5c, 1.9));
    const sun = new T.DirectionalLight(0xffffff, 1.7);
    sun.position.set(6, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    scene.add(sun);
    const camera = new T.PerspectiveCamera(42, 1, 0.5, 120);

    const k = new Kit();
    k.box(60, 1, 60, 0x6d6478, 0, -1.2, 0);
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if ((x + z) % 2) k.box(3, 0.02, 3, 0x756c82, x * 3, -0.69, z * 3);
    k.cyl(5, 5.3, 0.4, 0x3c3a48, 0, -0.5, 0, 0, 0, 0, 40);
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; k.box(0.6, 0.04, 0.35, i % 2 ? 0xffc928 : 0x2c2f38, Math.sin(a) * 4.7, -0.29, Math.cos(a) * 4.7, 0, a); }
    // back wall with tools, shelves and tyres
    k.box(40, 14, 1, 0x4f7f8f, 0, 6, -12); k.box(40, 1, 1.2, 0xffc928, 0, 3.2, -11.8);
    k.box(9, 4, 0.3, 0xb88a58, -6, 6.5, -11.4);
    for (let i = 0; i < 6; i++) { k.box(0.25, 1.8, 0.1, 0xdfe6ee, -9.6 + i * 1.4, 6.5, -11.2, 0, 0, i % 2 ? 0.2 : -0.15); k.torus(0.3, 0.1, 0xdfe6ee, -9.6 + i * 1.4, 7.6, -11.2); }
    for (const y of [3.9, 6.2, 8.5]) k.box(8, 0.25, 1.6, 0x9a5231, 8, y, -11);
    const r = SS.rng(9);
    for (const y of [4.4, 6.7, 9]) for (let i = 0; i < 6; i++) {
      const c = [0xe8433a, 0x4fbf46, 0x2f8fe8, 0xffc928, 0x8b52d9][(r() * 5) | 0];
      if (r() < 0.5) k.cyl(0.45, 0.45, 0.8, c, 4.8 + i * 1.25, y, -11); else k.box(0.9, 0.7, 0.8, c, 4.8 + i * 1.25, y - 0.05, -11);
    }
    for (const [x, z, n] of [[-11, -8, 4], [-9, -9.5, 2], [11, -8.5, 3]]) for (let i = 0; i < n; i++) k.torus(0.9, 0.42, 0x23242b, x, -0.3 + i * 0.75, z, Math.PI / 2);
    k.box(2.6, 2.4, 1.6, 0xe8433a, 10.5, 0.5, -4); for (let i = 0; i < 3; i++) k.box(2.2, 0.12, 0.1, 0xdfe6ee, 10.5, 0.1 + i * 0.7, -3.18);
    k.cyl(0.8, 0.8, 1.8, 0x2f8fe8, -11, 0.2, -2);
    for (const x of [-7, 0, 7]) { k.box(3.4, 0.3, 1, 0x2c2f38, x, 11, -6); k.box(3, 0.12, 0.8, 0xfff6c8, x, 10.82, -6); }
    scene.add(k.bake());

    const turntable = new T.Group();
    scene.add(turntable);
    let model = null, yaw = 0.65, pitch = 0.3, zoom = 1, idle = 3, drag = null, pop = 0, time = 0, offsetX = 0;
    const pointers = new Map();
    let pinch = 0;

    canvas.addEventListener('pointerdown', e => {
      if (!G.active) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      drag = e.pointerId; idle = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    });
    canvas.addEventListener('pointermove', e => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      idle = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom = SS.clamp(zoom * pinch / d, 0.6, 1.5);
        pinch = d;
      } else if (e.pointerId === drag) {
        yaw += (e.clientX - last[0]) * 0.011;
        pitch = SS.clamp(pitch + (e.clientY - last[1]) * 0.006, 0.05, 1.2);
      }
    });
    const up = e => { pointers.delete(e.pointerId); pinch = 0; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (G.active) { e.preventDefault(); zoom = SS.clamp(zoom * (e.deltaY > 0 ? 1.08 : 0.92), 0.6, 1.5); } }, { passive: false });

    const G = {
      scene, camera, active: true,
      show(loadout, bounce = true) {
        if (model) { turntable.remove(model.root); model.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
        model = SS.buildVehicle(loadout);
        model.root.position.y = -0.3;
        turntable.add(model.root);
        if (bounce) pop = 0.35;
      },
      /* panel: how much of the screen's right side the menu covers (0 to 1). */
      update(dt, panel) {
        time += dt; idle += dt;
        if (idle > 2.5) yaw += dt * 0.35;
        turntable.rotation.y = yaw;
        offsetX = SS.damp(offsetX, panel, 6, dt);
        const tall = camera.aspect < 1;
        const d = 14.5 * zoom * Math.max(1, 1.15 / Math.max(0.5, camera.aspect * (1 - Math.abs(offsetX))));
        camera.position.set(0, 1.4 + Math.sin(pitch) * d, Math.cos(pitch) * d);
        camera.lookAt(0, 1.3, 0);
        // Slide the picture so the vehicle sits in the space the panel leaves.
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (Math.abs(offsetX) > 0.01 && !tall) camera.setViewOffset(w, h, w * offsetX / 2, 0, w, h); else if (offsetX > 0.01) camera.setViewOffset(w, h, 0, h * 0.24, w, h); else camera.clearViewOffset();
        if (!model) return;
        pop = Math.max(0, pop - dt);
        const s = Math.sin(pop * 30) * pop * 0.4;
        model.root.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
        const demo = time % 4 < 0.45 ? 0.45 - (time % 4) : 0;
        SS.animateVehicle(model, dt, { speed: 2.5, steer: Math.sin(time * 0.7) * 0.7, glove: demo, gloveR: demo, magnet: true, time });
      },
    };
    return G;
  };
})();
