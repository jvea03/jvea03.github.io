// Windup Showdown: everything you can see. Materials, tin toys, blasters and the three arenas.
// Needs three.js r128. Every model faces -z with its feet at y = 0.
window.Toys = T => {
  const col = c => new T.Color(c).convertSRGBToLinear();
  const canvas = (s, f, rx = 1, ry = rx) => { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d'), s); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const mats = {};
  // Rim light: edges that turn away from the eye catch a little light, which lifts shapes off the background.
  const rimmed = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); totalEmissiveRadiance += (diffuseColor.rgb * .75 + .06) * rim * .42;'); };
  const rim = m => { m.onBeforeCompile = rimmed; return m; };
  const mat = (c, rough = .55, metal = 0) => mats[c + rough + metal] || (mats[c + rough + metal] = rim(new T.MeshStandardMaterial({ color: col(c), roughness: rough, metalness: metal })));
  const glow = (c, n = 2.4) => mats['glow' + c + n] || (mats['glow' + c + n] = new T.MeshBasicMaterial({ color: col(c).multiplyScalar(n), fog: false }));
  const brass = () => mat('#e8ac3c', .26, .9), ink = '#2b1d2e';
  // Surface textures: light grey patterns that tint the colour and raise the surface a little. One repeat per unit.
  const speck = (x, s, n, a, r) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '60,40,40'},${a})`; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, r * (.4 + Math.random()), 0, 7); x.fill(); } };
  const SURFACE = {
    cloth(x, s) { for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#c9c4c6'; x.beginPath(); x.ellipse(i * 8 + 4, j * 8 + 4, 3.6, 2.6, (i + j) % 2, 0, 7); x.fill(); } },
    crumb(x, s) { speck(x, s, 700, .09, 2.6); },
    pages(x, s) { for (let j = 0; j < s; j += 5) { x.fillStyle = `rgba(120,85,50,${.12 + Math.random() * .25})`; x.fillRect(0, j, s, 1.5); } },
    sand(x, s) { speck(x, s, 2600, .13, 1.7); },
    card(x, s) { speck(x, s, 500, .05, 3); },
    pores(x, s) { for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(120,70,0,.38)'; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 3 + Math.random() * 8, 2 + Math.random() * 6, 0, 0, 7); x.fill(); } },
  };
  const surf = (c, kind, rough = .8, bump = .03) => mats[kind + c + rough] || (mats[kind + c + rough] = (() => { const t = canvas(256, (x, s) => { x.fillStyle = '#f1eeee'; x.fillRect(0, 0, s, s); SURFACE[kind](x, s); }); return new T.MeshStandardMaterial({ color: col(c), map: t, bumpMap: t, bumpScale: bump, roughness: rough }); })());
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => {
    const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o;
  };
  // A box with rounded edges: a segmented cube whose points are pushed out from an inner box.
  function round(w, h, d, r = .12) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const g = new T.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), f = new T.Vector3();
    const inner = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); f.fromBufferAttribute(n, i);
      const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
      // points on the middle strip keep the flat face normal, the outer ring bends round the edge
      const q = [v.x, v.y, v.z].map((a, k) => Math.abs(f.getComponent(k)) > .5 ? s[k] : Math.abs(a) < .2 ? 0 : s[k] * (Math.abs(a) < .4 ? .45 : 1));
      v.set(q[0], q[1], q[2]).normalize();
      p.setXYZ(i, s[0] * inner[0] + v.x * r, s[1] * inner[1] + v.y * r, s[2] * inner[2] + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i); g.attributes.uv.setXY(i, Math.abs(f.x) > .5 ? c : a, Math.abs(f.y) > .5 ? c : b);
    }
    return g;
  }
  const cyl = (a, b, h, s = 20) => new T.CylinderGeometry(a, b, h, s), ball = (r, s = 20) => new T.SphereGeometry(r, s, Math.ceil(s * .7));
  const lay = o => { o.rotation.x = Math.PI / 2; return o; };   // stand a cylinder along z

  // ---------- blasters ----------
  const BLASTER = {
    cork(g) { mesh(round(.12, .15, .5, .04), '#b8703a', 0, 0, .02, g); lay(mesh(cyl(.05, .05, .42), brass(), 0, .04, -.38, g)); lay(mesh(cyl(.075, .06, .08), brass(), 0, .04, -.6, g)); lay(mesh(cyl(.045, .055, .08), '#d9a871', 0, .04, -.65, g)); mesh(round(.09, .24, .11, .03), '#8d4f26', 0, -.16, .12, g).rotation.x = .3; mesh(cyl(.08, .08, .09), '#e4442f', 0, .13, .02, g); },
    marble(g) { mesh(round(.17, .17, .4, .05), '#147a7e', 0, 0, .06, g); lay(mesh(cyl(.07, .2, .36, 24), brass(), 0, .02, -.3, g)).rotation.x = -Math.PI / 2 + Math.PI; const b = mesh(ball(.13), new T.MeshStandardMaterial({ color: col('#d7f5ff'), roughness: .1, transparent: true, opacity: .55 }), 0, .19, .06, g); ['#e4442f', '#f5b526', '#6c4bd1'].forEach((c, i) => mesh(ball(.045, 10), c, Math.cos(i * 2.1) * .06, -.03, Math.sin(i * 2.1) * .06, b)); mesh(round(.09, .24, .11, .03), '#8d4f26', 0, -.17, .16, g).rotation.x = .3; },
    band(g) { mesh(round(.09, .07, 1.05, .03), '#f2cf7a', 0, 0, -.15, g); for (const s of [-1, 1]) { const a = mesh(cyl(.028, .035, .3), '#b8703a', s * .1, .08, -.6, g); a.rotation.z = -s * .55; const b = mesh(cyl(.012, .012, .62, 8), '#e4442f', s * .09, .13, -.35, g); b.rotation.set(Math.PI / 2, 0, s * -.24); } lay(mesh(cyl(.05, .05, .28), ink, 0, .12, .1, g)); mesh(round(.08, .24, .1, .03), '#8d4f26', 0, -.15, .2, g).rotation.x = .3; },
    glitter(g) { lay(mesh(cyl(.13, .13, .62), '#6c4bd1', 0, .02, -.18, g)); lay(mesh(cyl(.15, .15, .08), '#f5b526', 0, .02, -.48, g)); lay(mesh(cyl(.15, .15, .08), '#f5b526', 0, .02, .14, g)); lay(mesh(cyl(.105, .105, .02), ink, 0, .02, -.525, g)); for (let i = 0; i < 9; i++) mesh(ball(.022, 6), ['#fff1d0', '#ff8fb0', '#35c4c0'][i % 3], Math.cos(i * 2.4) * .13, .02 + Math.sin(i * 2.4) * .13, -.4 + i * .055, g); mesh(round(.09, .24, .11, .03), '#8d4f26', 0, -.18, .08, g).rotation.x = .3; },
    pea(g) { lay(mesh(cyl(.055, .07, .34), '#5cb044', 0, .03, -.14, g)); for (let i = 0; i < 3; i++) mesh(ball(.05, 12), '#8ed468', 0, .09, -.02 - i * .1, g); mesh(round(.08, .22, .1, .03), '#3b7a2b', 0, -.12, .04, g).rotation.x = .25; },
    button(g) { mesh(round(.11, .11, .34, .04), '#e4442f', 0, 0, -.04, g); const d = mesh(cyl(.13, .13, .05, 24), '#f5b526', 0, .1, -.04, g); for (let i = 0; i < 4; i++) mesh(cyl(.022, .022, .06, 8), ink, Math.cos(i * 1.57 + .8) * .05, .005, Math.sin(i * 1.57 + .8) * .05, d); lay(mesh(cyl(.035, .035, .16), brass(), 0, .01, -.28, g)); mesh(round(.08, .2, .1, .03), '#8d4f26', 0, -.13, .06, g).rotation.x = .25; },
    ruler(g) { const r = mesh(round(.12, .95, .03, .01), '#f2cf7a', 0, .38, -.05, g); for (let i = 0; i < 8; i++) mesh(new T.BoxGeometry(i % 2 ? .035 : .055, .01, .034), ink, .035, -.36 + i * .1, 0, r); g.children[0].rotation.x = -.5; },
    hammer(g) { const s = mesh(cyl(.03, .035, .85), '#b8703a', 0, .3, -.08, g); s.rotation.x = -.45; const h = mesh(cyl(.13, .13, .36, 20), '#e4442f', 0, .42, 0, s); h.rotation.x = Math.PI / 2; for (const z of [-.17, .17]) lay(mesh(cyl(.145, .145, .06, 20), '#fff1d0', 0, .42, z, s)); },
  };
  Object.assign(BLASTER, {
    catapult(g) { for (const s of [-1, 1]) { mesh(round(.05, .07, .62, .02), '#a8652f', s * .13, 0, -.12, g); mesh(round(.045, .3, .05, .02), '#a8652f', s * .13, .14, -.3, g); } mesh(round(.32, .05, .05, .02), '#8d4f26', 0, .27, -.3, g); mesh(round(.3, .05, .05, .02), '#8d4f26', 0, 0, .1, g); const a = new T.Group(); a.position.set(0, .03, .06); a.rotation.x = -.5; g.add(a); mesh(round(.05, .05, .5, .02), '#d9a871', 0, .1, -.12, a); mesh(cyl(.1, .06, .07, 18), '#8d4f26', 0, .15, -.36, a); mesh(ball(.085, 12), '#c9c2b8', 0, .21, -.36, a); mesh(cyl(.05, .05, .34), brass(), 0, .02, .06, g).rotation.z = Math.PI / 2; mesh(round(.08, .22, .1, .03), '#8d4f26', 0, -.15, .12, g).rotation.x = .3; },
    disco(g) { mesh(round(.13, .13, .4, .05), '#d9488f', 0, 0, .04, g); mesh(cyl(.15, .15, .05, 28), ink, 0, .1, -.24, g); mesh(cyl(.055, .055, .055, 20), '#f5b526', 0, .101, -.24, g); const b = mesh(ball(.09, 10), mat('#dfe8f2', .08, .95), 0, .17, .08, g); b.material.flatShading = true; mesh(round(.24, .04, .3, .02), '#6c4bd1', 0, .05, -.24, g); mesh(round(.08, .22, .1, .03), '#7a2357', 0, -.15, .12, g).rotation.x = .3; },
    zapper(g) { mesh(ball(.13, 22), '#dfe6ee', 0, .02, .06, g).scale.set(.85, .85, 1.35); lay(mesh(cyl(.03, .05, .4), mat('#c9d6da', .2, .8), 0, .02, -.28, g)); [.1, .08, .06].forEach((r, i) => { const o = mesh(new T.TorusGeometry(r, .018, 8, 22), '#35c4c0', 0, .02, -.2 - i * .09, g); o.castShadow = true; }); mesh(ball(.045, 14), new T.MeshBasicMaterial({ color: col('#8dfff4') }), 0, .02, -.5, g); mesh(round(.03, .13, .16, .015), '#e4442f', 0, .15, .12, g); mesh(round(.08, .22, .1, .03), '#4a5a78', 0, -.14, .1, g).rotation.x = .3; },
    sling(g) { mesh(cyl(.035, .042, .3), '#9b6a3c', 0, -.08, .02, g); for (const s of [-1, 1]) mesh(cyl(.024, .03, .24), '#9b6a3c', s * .07, .15, 0, g).rotation.z = -s * .6; for (const s of [-1, 1]) mesh(cyl(.01, .01, .25, 8), '#d9c2a0', s * .07, .22, .11, g).rotation.set(Math.PI / 2, 0, s * .55); mesh(ball(.055, 9), '#a7a29a', 0, .22, .22, g); mesh(cyl(.046, .046, .07), '#d9c2a0', 0, .02, .02, g); },
    pirate(g) { mesh(round(.1, .11, .3, .04), '#7a3f1d', 0, 0, .04, g); lay(mesh(cyl(.05, .042, .34), brass(), 0, .05, -.22, g)); const f = lay(mesh(cyl(.05, .1, .12, 22), brass(), 0, .05, -.42, g)); f.rotation.x = -Math.PI / 2; mesh(ball(.05, 14), brass(), 0, -.24, .17, g); mesh(round(.08, .24, .1, .035), '#7a3f1d', 0, -.12, .12, g).rotation.x = .45; mesh(round(.03, .09, .05, .012), '#e4442f', 0, .12, .1, g).rotation.x = -.4; },
    bubble(g) { mesh(ball(.11, 20), '#7fd6f2', 0, .02, .02, g).scale.set(.8, .9, 1.2); lay(mesh(cyl(.04, .05, .16), '#ff8fb0', 0, .03, -.16, g)); mesh(new T.TorusGeometry(.085, .02, 10, 24), '#ff8fb0', 0, .03, -.28, g); [[0, .16, .02, .06], [.05, .23, .05, .035]].forEach(([x, y, z, r]) => { mesh(ball(r, 14), new T.MeshStandardMaterial({ color: col('#e4fbff'), roughness: .05, transparent: true, opacity: .55 }), x, y, z, g).castShadow = false; }); mesh(round(.08, .2, .1, .03), '#2b8fb5', 0, -.13, .06, g).rotation.x = .25; },
    sword(g) { const s = new T.Group(); s.rotation.x = -.5; g.add(s); mesh(round(.11, .82, .035, .017), '#d8dee6', 0, .5, 0, s); mesh(round(.03, .66, .042, .01), '#aeb8c4', 0, .46, 0, s); mesh(round(.34, .06, .07, .025), '#f5b526', 0, .08, 0, s); mesh(cyl(.03, .03, .2), '#e4442f', 0, -.05, 0, s); mesh(ball(.045, 12), '#f5b526', 0, -.17, 0, s); },
    club(g) { const s = new T.Group(); s.rotation.x = -.45; g.add(s); mesh(cyl(.13, .04, .8, 14), '#a77a4e', 0, .3, 0, s); mesh(ball(.13, 14), '#a77a4e', 0, .7, 0, s); for (let i = 0; i < 7; i++) { const q = i * 2.4, r = .115; const b = mesh(new T.ConeGeometry(.03, .09, 8), '#efe6d2', Math.cos(q) * r, .46 + i * .045, Math.sin(q) * r, s); b.rotation.set(Math.sin(q) * 1.57, 0, -Math.cos(q) * 1.57); } },
  });
  // Skins. A blaster skin repaints a blaster's own two main colours and leaves brass, glass and dark parts alone.
  const PRINT = {
    stripe(x, s, b) { x.fillStyle = b; for (let i = -s; i < s * 2; i += s / 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s / 8, 0); x.lineTo(i + s / 8 + s, s); x.lineTo(i + s, s); x.fill(); } },
    dots(x, s, b) { x.fillStyle = b; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc((i + (j % 2) / 2 + .25) * s / 4, (j + .5) * s / 4, s / 13, 0, 7); x.fill(); } },
    stars(x, s, b) { for (let i = 0; i < 46; i++) { x.fillStyle = [b, '#ffffff', '#ffd9f0'][i % 3]; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 3.4, 0, 7); x.fill(); } },
    blobs(x, s, b) { x.fillStyle = b; for (let i = 0; i < 15; i++) { x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, s * .09, s * .055, Math.random() * 3, 0, 7); x.fill(); } },
    cracks(x, s, b) { x.strokeStyle = b; x.lineWidth = 6; for (let i = 0; i < 9; i++) { x.beginPath(); let a = Math.random() * s, c = Math.random() * s; x.moveTo(a, c); for (let k = 0; k < 4; k++) x.lineTo(a += (Math.random() - .5) * 110, c += (Math.random() - .5) * 110); x.stroke(); } },
    plain() {},
  };
  const FINISH = {
    Original: { need: 0 }, Candy: { need: 2, a: '#ff8fb0', b: '#fffaf0', p: 'stripe', c: '#d94f86' }, Dino: { need: 5, a: '#6fc04f', b: '#2f7a35', p: 'blobs', c: '#f5b526' },
    Ice: { need: 9, a: '#bfeaff', b: '#ffffff', p: 'cracks', c: '#3f9fd8', rough: .12 }, Galaxy: { need: 14, a: '#2c1f63', b: '#ffd34d', p: 'stars', c: '#d9488f', rough: .25 }, Lava: { need: 20, a: '#3a1c1c', b: '#ff7a1f', p: 'cracks', c: '#ff4d1f' }, Golden: { need: 30, a: '#f0b93f', b: '#ffe08a', p: 'plain', c: '#fff1d0', rough: .18, metal: .85 },
  };
  const prints = {};
  const print = n => { const f = FINISH[n]; return prints[n] || (prints[n] = [new T.MeshStandardMaterial({ roughness: f.rough || .45, metalness: f.metal || 0, map: canvas(256, (x, s) => { x.fillStyle = f.a; x.fillRect(0, 0, s, s); PRINT[f.p](x, s, f.b); }, 2) }), mat(f.c, f.rough || .45, f.metal || 0)]); };
  const blaster = (k, skin) => {
    const g = new T.Group(); BLASTER[k](g);
    if (skin && skin !== 'Original' && FINISH[skin]) { const seen = []; g.traverse(o => { const m = o.material; if (!m || m.transparent || m.metalness > .5 || m === mat(ink) || m.isMeshBasicMaterial) return; if (!seen.includes(m)) seen.push(m); const i = seen.indexOf(m); if (i < 2) o.material = print(skin)[i]; }); }
    return g;
  };
  // Toy skins paint the tin. Rivals stay red and teammates teal, whatever they wear, so sides are always clear.
  const PAINT = {
    Classic: { need: 0, a: '#16a5a6', b: '#0d7779', w: '#fff1d0', p: 'diamond' }, Candy: { need: 2, a: '#ff8fb0', b: '#d94f86', w: '#fffaf0', p: 'stripe' }, Dino: { need: 5, a: '#6fc04f', b: '#2f7a35', w: '#f3e7a8', p: 'dots' },
    Knight: { need: 9, a: '#aebac8', b: '#5c6b80', w: '#e8edf3', p: 'diamond', metal: .75 }, Pirate: { need: 14, a: '#3a2a4a', b: '#e4442f', w: '#fff1d0', p: 'stripe' }, Astronaut: { need: 20, a: '#f4f6fa', b: '#2f7fd0', w: '#ffb347', p: 'stars' }, Golden: { need: 30, a: '#f0b93f', b: '#b87f16', w: '#fff1c4', p: 'stars', metal: .85 },
  };

  // ---------- tin toys ----------
  const TOPS = {
    Bolt(h) { mesh(cyl(.03, .03, .22), brass(), 0, .42, 0, h); mesh(ball(.085, 14), '#f5b526', 0, .56, 0, h); for (const s of [-1, 1]) { const b = mesh(cyl(.09, .09, .08), brass(), s * .37, .05, 0, h); b.rotation.z = Math.PI / 2; } },
    Teacup(h) { mesh(cyl(.31, .2, .24, 24), '#ff8fb0', 0, .38, 0, h); const k = mesh(new T.TorusGeometry(.1, .032, 10, 20), '#ff8fb0', .32, .39, 0, h); k.castShadow = true; mesh(cyl(.27, .27, .02, 24), '#8d4f26', 0, .49, 0, h); },
    Tick(h) { mesh(cyl(.42, .42, .05, 28), ink, 0, .29, 0, h); mesh(cyl(.25, .27, .38, 28), ink, 0, .48, 0, h); mesh(cyl(.275, .28, .09, 28), '#f5b526', 0, .36, 0, h); },
    Whirly(h) { mesh(ball(.37), '#6c4bd1', 0, .08, 0, h).scale.set(1, .85, 1); mesh(cyl(.025, .025, .16), brass(), 0, .46, 0, h); const p = new T.Group(); p.position.y = .54; for (const s of [-1, 1]) mesh(round(.32, .03, .1, .015), '#f5b526', s * .18, 0, 0, p).rotation.x = s * .3; h.add(p); h.userData.spin = p; },
  };
  const heart = () => { const g = new T.Group(); for (const s of [-1, 1]) mesh(new T.TorusGeometry(.12, .042, 10, 22), brass(), s * .12, 0, 0, g); return g; };
  // The tin body: one turned shape with its paint printed on, like an old toy.
  const barrel = new T.LatheGeometry([[0, .36], [.35, .36], [.392, .4], [.4, .45], [.388, .6], [.366, .8], [.352, .9], [.31, .97], [0, .99]].map(p => new T.Vector2(...p)), 40);
  const tins = {};
  const tin = ({ a, b, w, p, metal }) => tins[a + p] || (tins[a + p] = rim(new T.MeshStandardMaterial({ roughness: .27, metalness: metal || .3, map: canvas(512, (x, s) => {
    x.fillStyle = a; x.fillRect(0, 0, s, s); x.fillStyle = w; x.fillRect(0, s * .4, s, s * .2);
    for (let i = 0; i < 16; i++) {
      x.fillStyle = b; x.beginPath(); const q = (i + .5) * 32, y = s * .5;
      if (p === 'dots') x.arc(q, y + (i % 2 ? 18 : -18), 13, 0, 7); else if (p === 'stripe') { x.moveTo(q - 14, s * .4); x.lineTo(q, s * .4); x.lineTo(q + 14, s * .6); x.lineTo(q, s * .6); }
      else if (p === 'stars') { if (i % 2) continue; for (let k = 0; k < 10; k++) { const r = k % 2 ? 12 : 29, h = k * Math.PI / 5 - Math.PI / 2; x.lineTo(q + 16 + Math.cos(h) * r, y + Math.sin(h) * r); } }
      else { x.moveTo(q, s * .425); x.lineTo(q + 12, y); x.lineTo(q, s * .575); x.lineTo(q - 12, y); }
      x.fill();
    }
    x.fillStyle = '#f5b526'; for (const y of [.385, .6]) x.fillRect(0, s * y, s, s * .015);
    x.fillStyle = b; for (let i = 0; i < 32; i++) x.fillRect(i * 16, s * .66, 7, s * .12);
    x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 26; i++) x.fillRect(Math.random() * s, s * (.15 + Math.random() * .7), 2 + Math.random() * 9, 1.5);
  }) })));
  const blot = new T.MeshBasicMaterial({ color: 0x2b1408, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvas(128, (x, s) => { const q = x.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, s, s); }) });
  const edge = new T.MeshBasicMaterial({ color: 0x2b1408, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvas(128, (x, s) => { x.shadowColor = '#fff'; x.shadowBlur = 20; x.shadowOffsetX = 200; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) x.fillRect(-200 + 20, 20, s - 40, s - 40); }) });
  function toy(name, team, skin = 'Classic') {
    const S = PAINT[skin] || PAINT.Classic, paint = team === 1 ? { a: '#e8452f', b: '#b92d1b', w: '#fff1d0', p: S.p } : S;
    const g = new T.Group(), deep = team ? '#a92a1b' : skin === 'Classic' ? '#0e6669' : S.b;
    const body = new T.Group(); g.add(body);
    mesh(barrel, tin(paint), 0, 0, 0, body);
    const rivets = new T.InstancedMesh(ball(.022, 8), brass(), 24), at = new T.Matrix4();
    for (let i = 0; i < 24; i++) { const q = i % 12 * Math.PI / 6, r = i < 12 ? .392 : .352; at.makeTranslation(Math.sin(q) * r, i < 12 ? .47 : .87, Math.cos(q) * r); rivets.setMatrixAt(i, at); }
    body.add(rivets);
    const shade = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), blot); shade.rotation.x = -Math.PI / 2; shade.position.y = .02; g.add(shade);
    mesh(cyl(.385, .385, .07, 28), brass(), 0, .4, 0, body); mesh(cyl(.335, .335, .06, 28), brass(), 0, .94, 0, body);
    const head = new T.Group(); head.position.y = 1.27; body.add(head);
    mesh(ball(.36, 36), mat('#fff1d0', .24, .05), 0, 0, 0, head).scale.set(1, .9, 1);
    for (const s of [-1, 1]) {
      const e = mesh(ball(.115, 22), mat('#ffffff', .12), s * .15, .05, -.285, head); e.scale.z = .5; e.castShadow = false;
      const p = mesh(ball(.062, 16), mat(ink, .1), s * .14, .045, -.345, head); p.scale.z = .5; p.castShadow = false;
      const hi = mesh(ball(.019, 8), new T.MeshBasicMaterial({ color: 0xffffff }), s * .14 - .022, .072, -.377, head); hi.castShadow = false;
      const c = mesh(ball(.06, 12), '#ff8f7a', s * .26, -.09, -.225, head); c.scale.set(1, .7, .4); c.castShadow = false;
      if (team) { const b = mesh(round(.16, .045, .05, .02), ink, s * .15, .18, -.3, head); b.rotation.z = s * .4; b.castShadow = false; }
    }
    const mouth = mesh(new T.TorusGeometry(.07, .018, 8, 14, Math.PI), ink, 0, -.1, -.352, head); mouth.rotation.z = team ? 0 : Math.PI; mouth.castShadow = false;
    (TOPS[name] || TOPS.Bolt)(head);
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .17, .38, 0); mesh(cyl(.065, .065, .26), deep, 0, -.14, 0, l); mesh(round(.2, .13, .34, .07), mat(ink, .22), 0, -.29, -.06, l); mesh(round(.22, .05, .37, .025), '#fff1d0', 0, -.355, -.06, l); g.add(l); return l; });
    const arm = new T.Group(); arm.position.set(.4, .82, -.02); body.add(arm);
    lay(mesh(cyl(.06, .06, .34), deep, 0, 0, -.16, arm)); mesh(ball(.1, 14), '#ffffff', 0, 0, -.36, arm);
    const hand = new T.Group(); hand.position.set(0, .13, -.42); arm.add(hand);
    const left = mesh(cyl(.06, .06, .34), deep, -.4, .66, -.04, body); left.rotation.z = -.35; mesh(ball(.1, 14), '#ffffff', -.46, .5, -.05, body);
    const key = new T.Group(); key.position.set(0, .8, .4); lay(mesh(cyl(.035, .035, .26), brass(), 0, 0, .03, key)); const h = heart(); h.position.z = .2; key.add(h); body.add(key);
    key.scale.setScalar(1.2); return { g, body, head, legs, arm, hand, key, shade, spin: head.userData.spin };
  }

  // ---------- arenas ----------
  const tex = (t, r = .7, b = .02) => new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: b, roughness: r });
  const wood = () => canvas(512, (x, s) => { x.fillStyle = '#d99a5b'; x.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) { x.fillStyle = ['#d49352', '#dfa365', '#cf8d4c', '#dc9d5e'][i]; x.fillRect(0, i * 128, s, 126); x.strokeStyle = 'rgba(120,66,24,.22)'; x.lineWidth = 2; for (let k = 0; k < 6; k++) { const y = i * 128 + 12 + k * 20; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + 9 * Math.sin(k + i), 340, y - 9 * Math.cos(k), s, y); x.stroke(); } } x.fillStyle = 'rgba(110,60,20,.5)'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 128 + 126, s, 2); }, 5, 4);
  const tiles = () => canvas(256, (x, s) => { x.fillStyle = '#b9dfe0'; x.fillRect(0, 0, s, s); [['#eefafa', 0, 0], ['#dff3f3', 1, 0], ['#dff3f3', 0, 1], ['#eefafa', 1, 1]].forEach(([c, i, j]) => { x.fillStyle = c; x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); }); }, 10, 8);
  const cloth = () => canvas(256, (x, s) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(228,68,47,.62)'; x.fillRect(0, 0, 128, s); x.fillRect(0, 0, s, 128); }, 11, 8);

  const paper = () => surf('#fff3d6', 'pages', .9), card = c => surf(c, 'card', .5, .008);
  // Each kind draws a solid of size w, h, d whose centre bottom is the origin.
  const KIND = {
    book(g, w, h, d, c) { mesh(round(w, .1, d, .04), card(c), 0, h - .05, 0, g); mesh(round(w, .1, d, .04), card(c), 0, .05, 0, g); const long = w >= d; mesh(round(w - (long ? .16 : .3), h - .16, d - (long ? .3 : .16), .02), paper(), long ? 0 : .06, h / 2, long ? .06 : 0, g); long ? mesh(round(w, h, .12, .05), card(c), 0, h / 2, -d / 2 + .06, g) : mesh(round(.12, h, d, .05), card(c), -w / 2 + .06, h / 2, 0, g); },
    tome(g, w, h, d, c) { for (const s of [-1, 1]) mesh(round(.12, h, d, .05), card(c), s * (w / 2 - .06), h / 2, 0, g); mesh(round(w - .2, h - .2, d - .2, .02), paper(), 0, h / 2, 0, g); mesh(round(w, h, .14, .05), card(c), 0, h / 2, -d / 2 + .07, g); for (const y of [.25, .78]) for (const s of [-1, 1]) mesh(new T.BoxGeometry(.02, h * .07, d + .01), brass(), s * (w / 2 + .002), h * y, 0, g); },
    eraser(g, w, h, d, c) { const long = w >= d; mesh(round(w, h, d, .16), '#fff7ee', 0, h / 2, 0, g); mesh(round(long ? w * .62 : w + .06, h + .04, long ? d + .06 : d * .62, .1), c, long ? w * .16 : 0, h / 2, long ? 0 : d * .16, g); },
    notes(g, w, h, d) { const n = Math.max(3, Math.round(h / .25)); for (let i = 0; i < n; i++) mesh(round(w - (i % 2) * .05, h / n, d - (i % 3) * .03, .015), surf(['#ffe26b', '#ff9fb8', '#8fe0d2', '#ffb765'][i % 4], 'pages', .9), 0, (i + .5) * h / n, 0, g); },
    cup(g, w, h, d, c) { mesh(round(w, h, d, .4), c, 0, h / 2, 0, g); mesh(round(w * .8, .1, d * .8, .05), ink, 0, h, 0, g); [['#f5b526', -.4, .2, .16], ['#e4442f', .35, -.25, -.12], ['#5cb044', .1, .4, .05]].forEach(([p, x, z, t], i) => { const q = new T.Group(); q.position.set(x * w / 2, h, z * d / 2); q.rotation.z = t; const l = 1.7 + i * .35; mesh(cyl(.17, .17, l, 6), p, 0, l / 2, 0, q); mesh(cyl(.03, .17, .4, 6), '#f3d3a2', 0, l + .2, 0, q); g.add(q); }); },
    soap(g, w, h, d, c) { mesh(round(w, h, d, .38), mat(c, .25), 0, h / 2, 0, g); mesh(round(w * .6, .06, d * .55, .03), mat('#ffffff', .3), 0, h, 0, g); },
    towel(g, w, h, d, c) { const n = Math.max(1, Math.round(h / .45)); for (let i = 0; i < n; i++) mesh(round(w, h / n + .02, d, .2), surf(i % 2 ? '#fffaf0' : c, 'cloth', .95, .06), 0, (i + .5) * h / n, 0, g); },
    bottle(g, w, h, d, c) { mesh(round(w, h, d, .35), mat(c, .25), 0, h / 2, 0, g); mesh(round(w * .82, h * .36, d + .04, .1), '#fffaf0', 0, h * .48, 0, g); mesh(cyl(.3, .36, .4), ink, 0, h + .18, 0, g); mesh(cyl(.42, .42, .3), '#fffaf0', 0, h + .5, 0, g); },
    sponge(g, w, h, d) { mesh(round(w, h, d, .12), surf('#ffd43b', 'pores', .95, .06), 0, h / 2, 0, g); mesh(cyl(w * .3, w * .3, .03, 24), '#e4442f', 0, h, 0, g); mesh(cyl(w * .16, w * .16, .04, 24), '#fffaf0', 0, h, 0, g); },
    sandwich(g, w, h, d) { [['#e7b26a', 0, .28, 0], ['#6fc04f', .28, .1, .12], ['#ffc93c', .38, .12, .04], ['#f08f86', .5, .14, .08], ['#e4442f', .64, .08, -.05], ['#e7b26a', .72, .28, 0]].forEach(([c, y, k, o]) => mesh(round(w + o, h * k, d + o, .12), surf(c, 'crumb', .85), 0, h * (y + k / 2), 0, g)); },
    cake(g, w, h, d) { mesh(round(w, h * .4, d, .12), surf('#8d4f26', 'crumb', .95, .06), 0, h * .2, 0, g); mesh(round(w + .04, h * .16, d + .04, .08), '#ff8fb0', 0, h * .45, 0, g); mesh(round(w, h * .3, d, .12), surf('#8d4f26', 'crumb', .95, .06), 0, h * .66, 0, g); mesh(round(w + .1, h * .22, d + .1, .1), '#fff1d0', 0, h * .89, 0, g); },
    juice(g, w, h, d, c) { mesh(round(w, h, d, .08), c, 0, h / 2, 0, g); mesh(round(w + .03, h * .34, d + .03, .04), '#fffaf0', 0, h * .45, 0, g); for (const s of [-1, 1]) { mesh(ball(.34), '#f5b526', 0, h * .45, s * d / 2, g).scale.z = .3; const o = mesh(ball(.34), '#f5b526', s * w / 2, h * .45, 0, g); o.scale.x = .3; } const st = mesh(cyl(.08, .08, 1.3), '#fffaf0', w * .25, h + .5, 0, g); st.rotation.z = -.2; },
    cheese(g, w, h, d) { mesh(round(w, h, d, .1), mat('#ffc93c', .35), 0, h / 2, 0, g); [[.2, .6, .25], [-.25, .4, .18], [.05, .25, .14]].forEach(([x, y, r]) => { for (const s of [-1, 1]) { const o = mesh(ball(r * Math.min(1, h), 14), '#e0a21f', x * w, y * h, s * d / 2, g); o.scale.z = .15; o.castShadow = false; const q = mesh(ball(r * Math.min(1, h), 14), '#e0a21f', s * w / 2, y * h, x * d, g); q.scale.x = .15; q.castShadow = false; } }); },
  };
  const hill = (g, c, x, z, r, y = -6) => { const m = mesh(ball(r, 28), mat(c, 1), x, y, z, g); m.scale.y = .5; m.castShadow = m.receiveShadow = false; };
  // solids for the fort, the beach and the bakery
  const dune = c => surf(c || '#eccb8c', 'sand', .96, .035), dough = c => surf(c || '#b9713a', 'crumb', .9, .05);
  Object.assign(KIND, {
    pillow(g, w, h, d, c) { mesh(round(w, h, d, Math.min(.42, h * .5)), surf(c, 'cloth', .95, .04), 0, h / 2, 0, g); for (const [a, b, l, r] of [[0, d / 2 - .05, w - .5, 1], [0, .05 - d / 2, w - .5, 1], [w / 2 - .05, 0, d - .5, 0], [.05 - w / 2, 0, d - .5, 0]]) { const p = mesh(cyl(.045, .045, l, 8), '#fffaf0', a, h / 2, b, g); r ? p.rotation.z = Math.PI / 2 : p.rotation.x = Math.PI / 2; } mesh(ball(.1, 14), '#fffaf0', 0, h, 0, g).scale.y = .4; },
    block(g, w, h, d, c) { mesh(round(w, h, d, .1), surf('#e9bf83', 'card', .6, .008), 0, h / 2, 0, g); for (let i = 0; i < 4; i++) { const f = new T.Group(); f.position.y = h / 2; f.rotation.y = i * Math.PI / 2; g.add(f); mesh(round(w * .78, h * .78, .05, .02), c, 0, 0, d / 2, f); const s = i % 2 ? lay(mesh(cyl(w * .22, w * .22, .05, 28), '#fff1d0', 0, 0, d / 2 + .02, f)) : mesh(round(w * .36, w * .36, .05, .02), '#fff1d0', 0, 0, d / 2 + .02, f); if (!(i % 2)) s.rotation.z = Math.PI / 4; } mesh(round(w * .78, .05, d * .78, .02), c, 0, h, 0, g); },
    drum(g, w, h, d) { mesh(cyl(w / 2, w / 2, h, 32), '#e4442f', 0, h / 2, 0, g); for (const y of [.04, h - .03]) mesh(cyl(w / 2 + .04, w / 2 + .04, .07, 32), brass(), 0, y, 0, g); mesh(cyl(w / 2 - .06, w / 2 - .06, .03, 32), '#fff1d0', 0, h + .01, 0, g); },
    sand(g, w, h, d) { mesh(round(w, h, d, .16), dune(), 0, h / 2, 0, g); if (h > .9) { const long = w > d, n = Math.max(2, Math.round((long ? w : d) / .8)); for (let i = 0; i < n; i++) { const q = ((i + .5) / n - .5) * ((long ? w : d) - .3); mesh(round(long ? .38 : w * .9, .28, long ? d * .9 : .38, .07), dune(), long ? q : 0, h + .1, long ? 0 : q, g); } } else for (let i = 0; i < 3; i++) mesh(new T.TorusGeometry(.12, .045, 8, 12, Math.PI), ['#ff9f80', '#fffaf0', '#ffc6d6'][i], (i - 1) * w * .28, h, d * .42, g); },
    tower(g, w, h, d) { mesh(round(w, h, d, .3), dune(), 0, h / 2, 0, g); mesh(round(w + .16, .3, d + .16, .1), dune('#dfb971'), 0, h - .3, 0, g); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; mesh(round(.36, .4, .36, .08), dune(), Math.cos(a) * w * .4, h + .14, Math.sin(a) * d * .4, g); } for (const s of [-1, 1]) { mesh(round(.5, .9, .06, .03), dune('#a77d43'), 0, h * .32, s * d / 2, g); mesh(round(.06, .5, .34, .03), dune('#a77d43'), s * w / 2, h * .55, 0, g); } mesh(cyl(.035, .035, 1.3), '#fffaf0', 0, h + .6, 0, g); const f = mesh(new T.ConeGeometry(.24, .62, 3), '#e4442f', .3, h + 1.05, 0, g); f.rotation.z = -Math.PI / 2; f.scale.z = .15; },
    bucket(g, w, h, d, c) { mesh(cyl(w * .43, w * .54, h, 32), mat(c, .3), 0, h / 2, 0, g); mesh(cyl(w * .57, w * .57, .2, 32), mat(c, .3), 0, .1, 0, g); mesh(cyl(w * .505, w * .52, h * .22, 32), '#fffaf0', 0, h * .42, 0, g); for (let i = 0; i < 5; i++) { const a = i * 1.257; const s = mesh(ball(.17, 14), '#f5b526', Math.cos(a) * w * .51, h * .42, Math.sin(a) * w * .51, g); s.scale.setScalar(.8); } },
    float(g, w, h, d) { const r = w / 2 - .24, t = lay(mesh(new T.TorusGeometry(r, .25, 16, 40), mat('#ff6f91', .2), 0, h - .1, 0, g)); for (let i = 0; i < 6; i++) { const s = mesh(new T.TorusGeometry(r, .258, 14, 8, .5), mat('#fffaf0', .2), 0, 0, 0, t); s.rotation.z = i * Math.PI / 3; } mesh(cyl(r, r, .1, 30), mat('#7fd6f2', .15), 0, h - .06, 0, g); },
    ginger(g, w, h, d) { mesh(round(w, h, d, .12), dough(), 0, h / 2, 0, g); const long = w > d, L = long ? w : d, ic = mat('#fffaf0', .35); for (const s of [-1, 1]) { const f = new T.Group(); f.rotation.y = long ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2; g.add(f); const z = (long ? d : w) / 2 + .01, n = Math.max(3, Math.round(L / .42)); for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * (L - .2); mesh(ball(.1, 10), ic, x, h - .1 - (i % 2) * .09, z, f).scale.z = .5; mesh(ball(.06, 8), ic, x, .1, z, f).scale.z = .5; } for (let i = 0; i < Math.round(L / 1.3); i++) mesh(ball(.13, 14), ['#e4442f', '#5cb044', '#f5b526', '#8d6bd1'][i % 4], ((i + .5) / Math.round(L / 1.3) - .5) * (L - .6), h * .5, z, f).scale.z = .6; } mesh(round(w + .06, .1, d + .06, .05), ic, 0, h, 0, g); },
    cupcake(g, w, h, d, c) { const r = w * .52; mesh(cyl(r, r * .8, h * .5, 28), '#fff1d0', 0, h * .25, 0, g); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; mesh(cyl(.05, .045, h * .5, 6), i % 2 ? c : '#fffaf0', Math.cos(a) * r * .92, h * .25, Math.sin(a) * r * .92, g); } [[1.02, .56], [.86, .7], [.62, .85]].forEach(([k, y], i) => { const t = lay(mesh(new T.TorusGeometry(r * k * .62, r * .36, 14, 30), mat(c, .45), 0, h * y, 0, g)); t.scale.z = .75; mesh(cyl(r * k * .6, r * k * .6, .3, 24), mat(c, .45), 0, h * y, 0, g); }); mesh(ball(.2, 18), mat('#e4442f', .15), 0, h + .12, 0, g); },
    cookie(g, w, h, d) { const n = Math.max(1, Math.round(h / .4)); for (let i = 0; i < n; i++) { const m = mesh(cyl(w * .53, w * .53, h / n * .9, 30), dough(i % 2 ? '#8a5226' : '#d59a55'), 0, (i + .5) * h / n, 0, g); m.rotation.y = i; for (let k = 0; k < 9; k++) { const a = k * .7 + i; mesh(ball(.1, 8), '#4a2716', Math.cos(a) * w * .53, (i + .5) * h / n, Math.sin(a) * w * .53, g); if (i === n - 1) mesh(ball(.11, 8), '#4a2716', Math.cos(a * 2.3) * w * .32, h - .03, Math.sin(a * 1.7) * w * .32, g); } } },
    carton(g, w, h, d, c) { const b = h * .78; mesh(round(w, b, d, .06), '#fffaf0', 0, b / 2, 0, g); mesh(round(w + .03, b * .34, d + .03, .04), c, 0, b * .22, 0, g); const r = mesh(new T.CylinderGeometry(w * .3, w * .705, h - b, 4), c, 0, b + (h - b) / 2, 0, g); r.rotation.y = Math.PI / 4; mesh(round(w * .9, .3, .1, .03), '#fffaf0', 0, h + .1, 0, g); for (const s of [-1, 1]) mesh(ball(.3), c, 0, b * .64, s * d / 2, g).scale.z = .15; },
    jelly(g, w, h, d) { const m = new T.MeshStandardMaterial({ color: col('#ff4f6d'), roughness: .06, transparent: true, opacity: .82 }); mesh(cyl(w * .4, w * .52, h, 28), m, 0, h / 2, 0, g); mesh(cyl(w * .6, w * .56, .06, 30), mat('#fffaf0', .2), 0, .03, 0, g); for (let i = 0; i < 3; i++) mesh(ball(.06, 8), '#fffaf0', Math.cos(i * 2.1) * .3, h, Math.sin(i * 2.1) * .3, g); },
  });
  const BOUNCY = { sponge: 1, drum: 1, float: 1, jelly: 1 };
  // Small scenery: many copies of one shape, scattered where nothing solid stands. For looks only.
  function strew(g, geo, m, n, X, Z, place, solids = []) {
    const o = new T.InstancedMesh(geo, m, n), q = new T.Object3D(); let k = 0;
    for (let i = 0; i < n * 6 && k < n; i++) { const x = (Math.random() * 2 - 1) * X, z = (Math.random() * 2 - 1) * Z; if (solids.some(b => x > b.x0 - .15 && x < b.x1 + .15 && z > b.z0 - .15 && z < b.z1 + .15)) continue; q.position.set(x, 0, z); q.rotation.set(0, Math.random() * 6.3, 0); q.scale.setScalar(1); if (place(q, x, z, k) === false) continue; q.updateMatrix(); o.setMatrixAt(k++, q.matrix); }
    o.count = k; o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o;
  }
  const quilt = () => canvas(512, (x, s) => { const c = ['#4d67b8', '#6c8be0', '#8d6bd1', '#e6a3c0', '#5a9fc9', '#3f4f96']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = c[(i * 3 + j * 5 + (i * j) % 3) % 6]; x.fillRect(i * 128, j * 128, 128, 128); x.fillStyle = 'rgba(255,255,255,.16)'; if ((i + j) % 2) for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(i * 128 + 24 + k % 3 * 40, j * 128 + 24 + Math.floor(k / 3) * 40, 9, 0, 7); x.fill(); } else { x.beginPath(); x.moveTo(i * 128 + 64, j * 128 + 20); x.lineTo(i * 128 + 108, j * 128 + 64); x.lineTo(i * 128 + 64, j * 128 + 108); x.lineTo(i * 128 + 20, j * 128 + 64); x.fill(); } x.strokeStyle = 'rgba(255,250,240,.75)'; x.setLineDash([9, 7]); x.lineWidth = 3; x.strokeRect(i * 128 + 6, j * 128 + 6, 116, 116); } }, 4, 3);
  const beach = () => canvas(512, (x, s) => { x.fillStyle = '#dfbd7c'; x.fillRect(0, 0, s, s); speck(x, s, 5200, .1, 1.8); x.lineWidth = 7; for (let j = 0; j < 8; j++) { x.strokeStyle = j % 2 ? 'rgba(255,246,214,.4)' : 'rgba(176,128,62,.17)'; x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(i * 32, j * 64 + 32 + Math.sin(i / 16 * Math.PI * 4 + j) * 9); x.stroke(); } }, 5, 4);
  const marble = () => canvas(512, (x, s) => { x.fillStyle = '#cfc3bb'; x.fillRect(0, 0, s, s); for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(150,130,125,${.08 + Math.random() * .14})`; x.lineWidth = 1 + Math.random() * 4; x.beginPath(); let a = Math.random() * s, b = Math.random() * s; x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo(a += 20 + Math.random() * 40, b += (Math.random() - .4) * 60); x.stroke(); } speck(x, s, 500, .05, 2); }, 3, 2);
  const ARENAS = [
    { name: 'Homework Desk', note: 'Book stacks and long views', hx: 17, hz: 12, sky: ['#ffd9a0', '#fff1d0'], fog: '#ffe5bd', sun: '#fff0d2', rail: '#f5b526', floor: wood,
      solids: [
        ['book', 0, 0, 7, .5, 5, 0, '#147a7e'], ['book', 0, 0, 5, .5, 3.4, .5, '#e4442f'], ['eraser', 0, 0, 2.4, 1.3, .9, 1, '#6c4bd1'],
        ['tome', 11.6, 0, 1.2, 2.7, 5, 0, '#6c4bd1'], ['cup', 5.4, 7.4, 2.2, 2.6, 2.2, 0, '#147a7e'],
        ['book', 7.6, -5.2, 4, .5, 4.4, 0, '#5cb044'], ['book', 8, -5.6, 3, .5, 3.2, .5, '#f5b526'], ['notes', 8, -6.4, 1.6, 1.1, 1.4, 1],
        ['eraser', 11, 6.6, 3.2, 1.2, 1, 0, '#e4442f'], ['notes', 2.4, -8.4, 1.8, 1.3, 1.8, 0], ['eraser', 6.4, 1.8, 1, 1.3, 2.6, 0, '#35a7d8'], ['sponge', 14.6, -10, 1.7, .3, 1.7, 0]],
      far(g) { mesh(new T.PlaneGeometry(130, 60), mat('#ffcf94', 1), 0, 18, -46, g); const w = mesh(new T.PlaneGeometry(26, 22), new T.MeshBasicMaterial({ color: col('#9adcf5') }), -14, 17, -45.8, g); w.castShadow = false; for (const [x, y, a, b] of [[-14, 17, 1, 24], [-14, 17, 28, 1], [-14, 5.5, 30, 1.6], [-14, 28.5, 30, 1.6], [-27.5, 17, 1.6, 24], [-.5, 17, 1.6, 24]]) mesh(new T.BoxGeometry(a, b, .8), '#fffaf0', x, y, -45.4, g); mesh(cyl(4.5, 4, 9, 36), '#e4442f', 27, 4.5, -19, g); mesh(new T.TorusGeometry(2.6, .7, 14, 30), '#e4442f', 32, 4.6, -19, g); const l = new T.Group(); l.position.set(-29, 0, -17); mesh(cyl(4, 4.6, 1, 32), '#147a7e', 0, .5, 0, l); const p = mesh(cyl(.5, .5, 17), brass(), 1, 9, 0, l); p.rotation.z = -.15; const s = mesh(cyl(1.6, 5, 5, 32, 1), '#147a7e', 5, 17.5, 2, l); s.rotation.z = .5; g.add(l); for (let i = 0; i < 6; i++) mesh(round(2.2, 11 + (i * 7 % 4), 8, .2), ['#147a7e', '#f5b526', '#6c4bd1', '#5cb044', '#e4442f', '#35a7d8'][i], 9 + i * 2.4, 5.5 + (i * 7 % 4) / 2, -28, g); } },
    { name: 'Bath Time', note: 'Open floor, big bounces', hx: 16, hz: 13, sky: ['#7fd0dc', '#d9f4f4'], fog: '#c4ebee', sun: '#ffffff', rail: '#fffaf0', floor: tiles,
      solids: [
        ['towel', 0, 0, 5, .45, 5, 0, '#35a7d8'], ['towel', 0, 0, 3.4, .45, 3.4, .45, '#ff8fb0'], ['bottle', 0, 0, 1.5, 2.6, 1.5, .9, '#6c4bd1'],
        ['sponge', 6.4, 0, 1.8, .3, 1.8, 0], ['soap', 10.6, 0, 1.4, 1.5, 4, 0, '#ff8fb0'], ['bottle', 7.4, 6, 1.7, 3.4, 1.7, 0, '#5cb044'],
        ['towel', 9.4, -7.4, 5, .45, 4, 0, '#f5b526'], ['towel', 9.8, -7.8, 3.6, .9, 2.8, .45, '#e4442f'], ['soap', 3.4, 6.4, 2.8, 1.2, 1.4, 0, '#8ed468'],
        ['soap', 2.8, -10, 1.4, 1.4, 2.8, 0, '#ffd9a0'], ['soap', 12.6, 8.4, 2.6, 1.2, 1.4, 0, '#35c4c0']],
      far(g) { const t = tiles(); t.repeat.set(16, 7); const w = mesh(new T.PlaneGeometry(130, 56), tex(t, .4), 0, 20, -40, g); w.castShadow = false; mesh(cyl(1.4, 1.6, 12), mat('#c9d6da', .2, .6), 0, 6, -25, g); const s = lay(mesh(cyl(1.2, 1.2, 10), mat('#c9d6da', .2, .6), 0, 12, -21, g)); s.castShadow = true; for (const x of [-6, 6]) { mesh(cyl(2.2, 2.2, 1.6), mat('#c9d6da', .2, .6), x, 4, -26, g); mesh(ball(1.2), x < 0 ? '#e4442f' : '#35a7d8', x, 5.4, -26, g); } const d = new T.Group(); d.position.set(26, 0, -11); mesh(ball(5, 28), '#ffd43b', 0, 3.4, 0, d).scale.set(1.2, .8, 1); mesh(ball(3.2, 28), '#ffd43b', -3.6, 8.4, 0, d); const b = mesh(round(3, .9, 2.4, .4), '#f58a26', -7, 8, 0, d); b.castShadow = false; mesh(ball(.5), ink, -5.6, 9.4, 2.1, d); g.add(d); for (let i = 0; i < 16; i++) { const m = mesh(ball(1 + i % 4 * .6), new T.MeshStandardMaterial({ color: col('#ffffff'), roughness: .1, transparent: true, opacity: .5 }), -22 - i * 5 % 9, 1 + i % 3, -14 + i * 2, g); m.castShadow = false; } } },
    { name: 'Picnic Blanket', note: 'Tight lanes, quick fights', hx: 14, hz: 10.5, sky: ['#58b8f0', '#dff3ff'], fog: '#cfeeff', sun: '#fff6dc', rail: '#e7b26a', floor: cloth,
      solids: [
        ['cake', 0, 0, 3.6, 1.25, 3.6, 0], ['cheese', 0, 2.9, 2, .5, 2, 0], ['juice', 4.6, 3.6, 1.7, 3, 1.7, 0, '#e4442f'],
        ['sandwich', 5.6, -2.4, 3, 1.4, 2.6, 0], ['cheese', 8.6, .6, 1.2, 1.5, 3.4, 0], ['sandwich', 1.4, 7.4, 3.6, 1.3, 1.6, 0], ['juice', 9, -6.6, 1.7, 3, 1.7, 0, '#5cb044'],
        ['cake', 9.4, 7, 2.6, 1.2, 2, 0], ['sponge', 4.6, -7.8, 1.6, .3, 1.6, 0]],
      far(g) { const f = mesh(new T.CircleGeometry(120, 48), mat('#6cbf4d', 1), 0, -.08, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; hill(g, '#5cb044', -40, -70, 44); hill(g, '#7fcf5c', 30, -80, 52); hill(g, '#5cb044', 75, -20, 38); hill(g, '#7fcf5c', -80, 10, 42); hill(g, '#5cb044', 10, 85, 50); for (let i = 0; i < 9; i++) { const a = i * .7 + .2, x = Math.cos(a) * 42, z = Math.sin(a) * 40; mesh(cyl(1, 1.4, 9), '#8d4f26', x, 4, z, g); mesh(ball(5.5, 18), '#3f9a3a', x, 11, z, g); mesh(ball(4, 18), '#4eae45', x + 3, 14, z + 1, g); } const b = new T.Group(); b.position.set(-24, 0, -10); for (let i = 0; i < 5; i++) mesh(round(12, 1.6, 8, .5), i % 2 ? '#c98544' : '#b8703a', 0, .8 + i * 1.5, 0, b); mesh(new T.TorusGeometry(5, .45, 12, 30, Math.PI), '#8d4f26', 0, 7.6, 0, b); g.add(b); for (let i = 0; i < 6; i++) { const c = new T.Group(); c.position.set(-60 + i * 25, 34 + i % 3 * 6, -80 + i % 2 * 20); [[0, 0, 5], [5, -1, 4], [-5, -1, 4]].forEach(([x, y, r]) => { const m = mesh(ball(r, 14), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), x, y, 0, c); m.castShadow = false; }); g.add(c); } } },
  ];
  ARENAS.push(
    { name: 'Blanket Fort', note: 'Night time, fairy lights', hx: 16, hz: 12, x: 0, sky: ['#141a44', '#3b3a7c'], fog: '#2b2c63', sun: '#b9c8ff', rail: '#8d6bd1', floor: quilt, rough: .95, bump: .03, under: '#3a3566',
      light: { sun: .62, sky: .5, top: '#8f9cf0', low: '#d98a6a', room: '#39407c', base: '#7a4a5c', panel: 1.25 },
      solids: [
        ['pillow', 0, 0, 5, .5, 4, 0, '#6c8be0'], ['pillow', 0, 0, 3.4, .5, 2.6, .5, '#e6a3c0'], ['block', 0, 0, 1.3, 1.3, 1.3, 1, '#e4442f'],
        ['tome', 11, 0, 1.2, 2.6, 4.6, 0, '#2f8fc0'], ['block', 6.2, 5.4, 1.9, 1.9, 1.9, 0, '#f5b526'], ['block', 6.2, 5.4, 1.3, 1.3, 1.3, 1.9, '#5cb044'],
        ['pillow', 8, -6, 4.4, .55, 3.8, 0, '#8d6bd1'], ['pillow', 8.2, -6.4, 3, .5, 2.4, .55, '#f5b526'], ['block', 4.7, -2.4, 1.3, 1.3, 1.3, 0, '#35a7d8'],
        ['book', 3.2, 8.6, 3, 1.2, 1.4, 0, '#e4442f'], ['block', 11.6, 7.4, 1.4, 1.4, 1.4, 0, '#e6a3c0'], ['drum', 13, -9.6, 1.9, .3, 1.9, 0]],
      far(g) {
        const wall = mesh(new T.PlaneGeometry(130, 60), mat('#343a78', 1), 0, 18, -44, g); wall.castShadow = false;
        mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ color: col('#0f1740'), fog: false }), 16, 17, -43.6, g).castShadow = false; mesh(new T.CircleGeometry(3.4, 40), glow('#fff0c4', 1.5), 19, 20, -43.4, g).castShadow = false; for (let i = 0; i < 26; i++) mesh(new T.CircleGeometry(.1 + i % 3 * .05, 6), glow('#cfd8ff', 1.5), 7.5 + i * 7.3 % 17, 9 + i * 4.7 % 16, -43.4, g).castShadow = false;
        for (const [x, y, a, b] of [[16, 17, .8, 20], [16, 17, 20, .8], [16, 6.6, 22, 1.2], [16, 27.4, 22, 1.2], [5.6, 17, 1.2, 22], [26.4, 17, 1.2, 22]]) mesh(new T.BoxGeometry(a, b, .8), '#d9d3ea', x, y, -43, g);
        for (const [x, z, c, r] of [[-21, -8, '#8d6bd1', .5], [21, -9, '#5a7bd0', -.5]]) { const s = new T.Group(); s.position.set(x, 0, z); g.add(s); const m = new T.MeshStandardMaterial({ color: col(c), roughness: 1, side: T.DoubleSide }), w = mesh(new T.PlaneGeometry(26, 34, 18, 1), m, 0, 12, 0, s), p = w.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.5) * .9); w.geometry.computeVertexNormals(); w.rotation.set(-.35, r * 2.2, 0); w.castShadow = false; }
        const wire = [], bulbs = ['#ffd27a', '#ff8fb0', '#8dfff0', '#ffd27a', '#b9a4ff']; for (const z of [-A3.hz - 1.2, A3.hz + 1.2]) for (let i = 0; i <= 26; i++) { const x = -19.5 + i * 1.5, y = 7.2 - Math.sin((i % 6.5) / 6.5 * Math.PI) * 1.5; wire.push(new T.Vector3(x, y + .16, z)); const b = mesh(ball(.17, 12), glow(bulbs[i % 5], 2.6), x, y, z, g); b.castShadow = false; if (i === 26) { mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wire.splice(0)), 90, .035, 5), ink, 0, 0, 0, g).castShadow = false; } }
        for (const [x, z, c] of [[-9, -9, 0xffb36b], [9, 9, 0xff9ac0]]) { const l = new T.PointLight(c, 1.15, 21, 1.6); l.position.set(x, 5, z); g.add(l); }
        const t = new T.Group(); t.position.set(-24, 1.6, 6); t.rotation.y = -.5; g.add(t); lay(mesh(cyl(1.3, 1.3, 9, 24), '#e4442f', 0, 0, 0, t)); lay(mesh(cyl(1.4, 2.2, 2.4, 28), '#f5b526', 0, 0, 5.4, t)).rotation.x = -Math.PI / 2; const e = mesh(new T.CircleGeometry(2, 30), glow('#fff2c0', 2.2), 0, 0, 6.65, t); e.castShadow = false;
      },
      extra(g, s) { strew(g, new T.CylinderGeometry(.11, .11, .03, 18), glow('#d8ff9a', 1.1), 34, 15, 11, q => { q.position.y = .02; }, s); const c = new T.CylinderGeometry(.06, .06, .8, 10); c.rotateZ(Math.PI / 2); ['#e4442f', '#5cb044', '#f5b526'].forEach(k => strew(g, c, mat(k), 4, 15, 11, q => { q.position.y = .06; }, s)); } },
    { name: 'Sandcastle Cove', note: 'Towers and a sunny shore', hx: 17, hz: 13, x: 0, sky: ['#2fa5ea', '#d3f3ff'], fog: '#bfeaf8', sun: '#fff0cc', rail: '#e9c27c', floor: beach, rough: .95, bump: .025, under: '#efd296',
      light: { sun: .74, sky: .26, top: '#e2f4ff', low: '#e0a868', room: '#7fa6be', base: '#a67c46', panel: 1.7 },
      solids: [
        ['sand', 0, 0, 6, .5, 6, 0], ['sand', 0, 0, 4, .4, 4, .5], ['tower', 0, 0, 1.9, 2.4, 1.9, .9],
        ['tower', 11.4, -2.6, 2, 2.6, 2, 0], ['tower', 11.4, 2.6, 2, 2.6, 2, 0], ['sand', 11.4, 0, 1, 1.4, 3.2, 0],
        ['bucket', 5.8, 6.8, 2.2, 2.2, 2.2, 0, '#e4442f'], ['sand', 7.4, -7.2, 4.6, .55, 4, 0], ['bucket', 7.8, -7.8, 1.5, 1.2, 1.5, .55, '#35a7d8'],
        ['sand', 6.4, 1.4, 1, 1.3, 3, 0], ['float', 2.8, -9.8, 2, .3, 2, 0], ['sand', 12.8, 9.2, 3, 1.3, 1, 0], ['sand', 3, 9.4, 1, 1.2, 2.2, 0]],
      far(g) {
        const f = mesh(new T.CircleGeometry(60, 40), dune('#efd296'), 0, -.09, 14, g); f.rotation.x = -Math.PI / 2; f.castShadow = false;
        const sea = mesh(new T.PlaneGeometry(320, 150, 60, 26), new T.MeshStandardMaterial({ color: col('#2bb3cf'), roughness: .12, metalness: .1 }), 0, -.3, -98, g); sea.rotation.x = -Math.PI / 2; sea.castShadow = false; const p = sea.geometry.attributes.position;
        const foam = mesh(new T.PlaneGeometry(120, 2.4, 60, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }), 0, .02, -23, g); foam.rotation.x = -Math.PI / 2; foam.castShadow = false; const e = foam.geometry.attributes.position, e0 = e.array.slice();
        g.userData.tick = t => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .11 + t * 1.1) * .32 + Math.sin(p.getY(i) * .2 + t * .8) * .3); p.needsUpdate = true; sea.geometry.computeVertexNormals(); for (let i = 0; i < e.count; i++) e.setY(i, e0[i * 3 + 1] * (1 + .3 * Math.sin(i)) + Math.sin(e0[i * 3] * .5 + t) * .5 + Math.sin(t * .7) * 1.3); e.needsUpdate = true; };
        hill(g, '#58b368', -62, -92, 26, -4); hill(g, '#7cc873', -38, -100, 18, -4); hill(g, '#e9c98a', 66, -90, 20, -5);
        for (const [x, z, r] of [[-26, -8, .16], [27, -11, -.2], [-29, 13, .1]]) { const t = new T.Group(); t.position.set(x, 0, z); t.rotation.z = -r; g.add(t); for (let i = 0; i < 9; i++) mesh(cyl(.52 - i * .03, .66 - i * .03, 1.5, 12), i % 2 ? '#a9743f' : '#bd8650', 0, .7 + i * 1.4, 0, t); for (let i = 0; i < 9; i++) { const a = i * .7, l = new T.Group(); l.position.y = 13; l.rotation.y = a; t.add(l); for (let k = 0; k < 4; k++) { const b = mesh(ball(1, 12), k % 2 ? '#3f9a3a' : '#54b04a', 1.2 + k * 1.35, .5 - k * k * .33, 0, l); b.scale.set(1.05, .14, .62 - k * .1); b.rotation.z = -.15 - k * .24; } } for (let i = 0; i < 3; i++) mesh(ball(.55, 14), '#7a4a26', Math.cos(i * 2.1) * .7, 12.4, Math.sin(i * 2.1) * .7, t); }
        const b = new T.Group(); b.position.set(23, 3.4, 9); b.rotation.set(.3, 0, .4); g.add(b); const seg = ['#e4442f', '#fffaf0', '#f5b526', '#fffaf0', '#35a7d8', '#fffaf0']; seg.forEach((c, i) => mesh(new T.SphereGeometry(3.4, 10, 20, i * Math.PI / 3, Math.PI / 3), mat(c, .25), 0, 0, 0, b));
        const u = new T.Group(); u.position.set(-14, 0, -20); u.rotation.z = .12; g.add(u); mesh(cyl(.16, .16, 14), '#fffaf0', 0, 7, 0, u); for (let i = 0; i < 10; i++) { const m = mat(i % 2 ? '#fffaf0' : '#ff6f91', .8); m.side = T.DoubleSide; mesh(new T.ConeGeometry(6.5, 2.8, 3, 1, true, i * Math.PI / 5, Math.PI / 5), m, 0, 13.4, 0, u); }
        for (let i = 0; i < 5; i++) { const c = new T.Group(); c.position.set(-70 + i * 34, 36 + i % 3 * 5, -110); [[0, 0, 6], [6, -1, 4.6], [-6, -1, 4.6]].forEach(([x, y, r]) => { mesh(ball(r, 14), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), x, y, 0, c).castShadow = false; }); g.add(c); }
      },
      extra(g, s) { const c = new T.SphereGeometry(.12, 8, 5, 0, 6.3, 0, 1.6); ['#ff9f80', '#fffaf0', '#ffc6d6'].forEach(k => strew(g, c, mat(k, .4), 14, 16, 12, q => { q.scale.set(1, .6, 1.3); }, s)); strew(g, new T.SphereGeometry(.09, 7, 5), mat('#a99c8a', .8), 40, 16, 12, q => { q.scale.setScalar(.5 + Math.random()); }, s); } },
    { name: 'Baking Day', note: 'Cookie walls and jelly jumps', hx: 15, hz: 11, x: 0, sky: ['#ffd9c2', '#fff3e4'], fog: '#fbe3d2', sun: '#ffe9cc', rail: '#c98a52', floor: marble, rough: .2, bump: .004, under: '#d8cfc8',
      light: { sun: .66, sky: .24, top: '#fff2e2', low: '#cf8f68', room: '#947a6c', base: '#8a5f48', panel: 1.7 },
      solids: [
        ['ginger', 0, 0, .9, 1.6, 6, 0], ['ginger', 2.4, 0, 3.7, 1.15, .9, 0], ['cupcake', 6, 5, 2, 1.8, 2, 0, '#ff8fb0'], ['carton', 5, -5.4, 1.8, 2.9, 1.8, 0, '#35a7d8'],
        ['ginger', 10, 0, 1, 2.5, 4.4, 0], ['cupcake', 10.2, -7, 2, 1.8, 2, 0, '#8fdcc4'], ['cookie', 2.8, -8, 2.2, 1.2, 2.2, 0], ['cookie', 9.8, 7.4, 2.6, .5, 2.6, 0], ['cookie', 9.8, 7.4, 1.8, .5, 1.8, .5],
        ['jelly', 6.6, 1.2, 1.8, .35, 1.8, 0]],
      far(g) {
        const w = mesh(new T.PlaneGeometry(130, 56), surf('#f2c7ad', 'card', .8), 0, 20, -38, g); w.castShadow = false;
        const t = new T.MeshStandardMaterial({ map: canvas(256, (x, s) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, s, s); x.fillStyle = '#ffd9c4'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 2 + (i + j) % 2 * 0, j * 64 + 2, 60, 60); x.fillStyle = '#e88f6c'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2) { x.beginPath(); x.arc(i * 64 + 32, j * 64 + 32, 13, 0, 7); x.fill(); } }, 16, 2), roughness: .2 }); mesh(new T.PlaneGeometry(130, 15), t, 0, 7.4, -37.9, g).castShadow = false;
        mesh(new T.BoxGeometry(120, 1, 7), '#a8652f', 0, 19, -34.5, g); [['#e4442f', 8], ['#fffaf0', 6.6], ['#35a7d8', 5.4], ['#f5b526', 7.4], ['#5cb044', 6]].forEach(([c, h], i) => { const x = -30 + i * 7.5; mesh(cyl(2.6, 2.6, h, 28), mat(c, .25), x, 19.5 + h / 2, -34, g); mesh(cyl(2.8, 2.8, .8, 28), '#a8652f', x, 19.9 + h, -34, g); mesh(round(3, 2, .3, .1), '#fffaf0', x, 19.5 + h * .5, -31.4, g); });
        const m = new T.Group(); m.position.set(24, 0, -14); g.add(m); mesh(round(9, 1.6, 6, .6), mat('#7fc8c0', .2), 0, .8, 0, m); mesh(round(2.8, 11, 3.6, .8), mat('#7fc8c0', .2), 3, 6, 0, m); mesh(round(10, 3.6, 4, 1.4), mat('#7fc8c0', .2), -.8, 11.6, 0, m); mesh(cyl(3.6, 2.5, 5, 32), mat('#dfe6ea', .15, .8), -2.2, 4.3, 0, m); mesh(cyl(.3, .3, 3), mat('#dfe6ea', .15, .8), -2.2, 8.6, 0, m); mesh(ball(.6), '#e4442f', 3.6, 11.6, 2, m);
        const r = new T.Group(); r.position.set(-23, 1.7, 6); r.rotation.y = .5; g.add(r); lay(mesh(cyl(1.7, 1.7, 13, 28), surf('#dcae74', 'card', .6), 0, 0, 0, r)); for (const s of [-1, 1]) lay(mesh(cyl(.6, .75, 3, 18), '#e4442f', 0, 0, s * 8, r)); const o = new T.Group(); o.position.set(-25, 0, -15); g.add(o); mesh(cyl(5, 3.2, 5.4, 36), mat('#f5b526', .25), 0, 2.7, 0, o); mesh(cyl(5.2, 5.2, .6, 36), '#fffaf0', 0, 5.4, 0, o); for (let i = 0; i < 3; i++) mesh(ball(1.7, 20), '#fff1e0', Math.cos(i * 2.1) * 2, 6.2, Math.sin(i * 2.1) * 2, o).scale.y = 1.25;
      },
      extra(g, s) { const c = new T.CylinderGeometry(.035, .035, .24, 7); c.rotateZ(Math.PI / 2); ['#ff5c7a', '#35c4c0', '#f5b526', '#8d6bd1', '#5cb044'].forEach(k => strew(g, c, mat(k, .3), 46, 14, 10, q => { q.position.y = .035; }, s)); strew(g, new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .5, depthWrite: false }), 9, 13, 9, q => { q.position.y = .008; q.scale.set(.5 + Math.random() * 1.3, 1, .4 + Math.random()); }, s); } });
  const A3 = ARENAS[3];
  Object.assign(ARENAS[0], { x: 1.6, rough: .42, bump: .015, under: '#b97a42', light: { sun: .82, sky: .3, top: '#ffffff', low: '#c79a6b', room: '#8fa0ad', base: '#a8764a', panel: 2.6 },
    extra(g, s) { const c = new T.TorusGeometry(.13, .035, 6, 12, 4.4); c.rotateX(1.2); strew(g, c, mat('#e6b173', .8), 26, 16, 11, q => { q.position.y = .06; }, s); const p = new T.TorusGeometry(.13, .018, 6, 16); p.rotateX(Math.PI / 2); p.scale(1, 1, 2.3); strew(g, p, brass(), 14, 16, 11, q => { q.position.y = .02; }, s); ['#e4442f', '#35a7d8', '#5cb044'].forEach(k => strew(g, new T.SphereGeometry(.12, 12, 8), mat(k, .3), 5, 16, 11, q => { q.position.y = .07; q.scale.y = .7; }, s)); } });
  Object.assign(ARENAS[1], { x: 0, rough: .14, bump: .03, under: '#a9d9db', light: { sun: .7, sky: .3, top: '#f2ffff', low: '#9cc6cc', room: '#94b4bc', base: '#8fb9bf', panel: 2.4 },
    extra(g, s) { strew(g, new T.CircleGeometry(1, 26).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: col('#8fd6e4'), roughness: .02, metalness: .35, transparent: true, opacity: .55, depthWrite: false }), 11, 14, 11, q => { q.position.y = .012; q.scale.set(.5 + Math.random() * 1.2, 1, .4 + Math.random() * .8); }, s); strew(g, new T.SphereGeometry(.16, 14, 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .5 }), 70, 15, 12, q => { q.position.y = .1; q.scale.setScalar(.4 + Math.random()); }, s); } });
  Object.assign(ARENAS[2], { x: -2.2, rough: .92, bump: .02, light: { sun: .86, sky: .32, top: '#e8f6ff', low: '#a9c07a', room: '#9fbfd0', base: '#8aa860', panel: 2.4 },
    extra(g, s) { strew(g, new T.SphereGeometry(.07, 6, 5), dough('#d59a55'), 60, 13, 9.5, q => { q.scale.setScalar(.5 + Math.random()); }, s); const b = new T.ConeGeometry(.07, .9, 4); b.translate(0, .4, 0); const out = r => (q, x, z) => { if (Math.abs(x) < 15.4 && Math.abs(z) < 11.8) return false; q.scale.setScalar(r + Math.random()); q.rotation.x = Math.random() * .3; }; strew(g, b, mat('#58a83e', .9), 1500, 34, 28, out(.7)); strew(g, b, mat('#86cc58', .9), 1100, 34, 28, out(.6)); ['#ffffff', '#ffd34d', '#ff8fb0'].forEach(k => strew(g, new T.SphereGeometry(.24, 8, 5), mat(k, .7), 34, 30, 24, (q, x, z) => { if (Math.abs(x) < 15.6 && Math.abs(z) < 12) return false; q.position.y = .8 + Math.random() * .4; q.scale.y = .45; })); } });
  // Builds an arena. Every piece off the centre is repeated turned half a circle, so both sides are equal.
  function arena(i) {
    const A = ARENAS[i], g = new T.Group(), solids = [];
    const floor = mesh(new T.PlaneGeometry(A.hx * 2 + 1.6, A.hz * 2 + 1.6), tex(A.floor(), A.rough, A.bump), 0, 0, 0, g); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
    if (A.under) { const u = mesh(new T.PlaneGeometry(140, i === 4 ? 40 : 110), A.under, 0, -.1, 0, g); u.rotation.x = -Math.PI / 2; u.castShadow = false; }
    for (const [kind, x, z, w, h, d, y, c] of A.solids) for (const s of x || z ? [1, -1] : [1]) {
      const p = new T.Group(); p.position.set(x * s, y, z * s); if (s < 0) p.rotation.y = Math.PI;
      const m = y ? .35 : .75, ao = new T.Mesh(new T.PlaneGeometry(w + m * 2, d + m * 2), edge); ao.rotation.x = -Math.PI / 2; ao.position.y = .012; p.add(ao);
      KIND[kind](p, w, h, d, c); g.add(p);
      solids.push({ x0: x * s - w / 2, x1: x * s + w / 2, y0: y, y1: y + h, z0: z * s - d / 2, z1: z * s + d / 2, bounce: !!BOUNCY[kind] });
    }
    const X = A.hx, Z = A.hz;
    for (const s of [-1, 1]) {
      mesh(round(X * 2 + 1.6, .8, .7, .3), A.rail, 0, .4, s * (Z + .4), g); mesh(round(.7, .8, Z * 2 + 1.6, .3), A.rail, s * (X + .4), .4, 0, g);
      solids.push({ x0: -X - 9, x1: X + 9, y0: -5, y1: 60, z0: s > 0 ? Z : -Z - 9, z1: s > 0 ? Z + 9 : -Z, edge: 1 }, { z0: -Z - 9, z1: Z + 9, y0: -5, y1: 60, x0: s > 0 ? X : -X - 9, x1: s > 0 ? X + 9 : -X, edge: 1 });
    }
    A.far(g); A.extra(g, solids);
    const sky = new T.Mesh(new T.SphereGeometry(190, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: canvas(256, (x, s) => { const q = x.createLinearGradient(0, 0, 0, s * .55); q.addColorStop(0, A.sky[0]); q.addColorStop(1, A.sky[1]); x.fillStyle = q; x.fillRect(0, 0, s, s); }) }));
    g.add(sky);
    return { ...A, group: g, solids };
  }
  return { col, mat, mesh, round, cyl, ball, brass, blaster, toy, arena, ARENAS, PAINT, FINISH, NAMES: Object.keys(TOPS) };
};
