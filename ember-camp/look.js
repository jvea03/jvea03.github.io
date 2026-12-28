// Ember Camp: the look. Glow and color grading, sky, ground, fire, smoke, water, drifting mist and soft contact shadows.
window.Look = (T, gl, F, touch) => {
const { sin, cos, PI, random, min, max, floor } = Math, col = F.col, uni = F.uni;
const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
const puffMap = canvas(128, 128, g => { for (let i = 0; i < 26; i++) { const a = random() * 7, r = random() * 30, x = 64 + sin(a) * r, y = 64 + cos(a) * r, s = 14 + random() * 20, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } });

// ---------- glow and color ----------
const screen = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
tri.frustumCulled = false; screen.add(tri);
const pass = (u, f, o = {}) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;' + f, ...o });
const down = pass({ m: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }, `uniform sampler2D m; uniform vec2 px; uniform float first;
  vec3 g(vec2 o){ vec3 c = min(texture2D(m, v + o * px).rgb, vec3(12.)); if (first > .5) { float b = max(c.r, max(c.g, c.b)); c *= smoothstep(.9, 2.2, b); } return c; }
  void main(){ gl_FragColor = vec4(g(vec2(0.)) * .25 + (g(vec2(1., 1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)) + g(vec2(-1., -1.))) * .1875, 1.); }`);
const up = pass({ m: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D m; uniform vec2 px; vec3 g(float x, float y){ return texture2D(m, v + vec2(x, y) * px).rgb; }
  void main(){ gl_FragColor = vec4((g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.)) * .0625 + (g(0., -1.) + g(0., 1.) + g(-1., 0.) + g(1., 0.)) * .125 + g(0., 0.) * .25, 1.); }`, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
const last = pass({ m: { value: null }, b: { value: null }, ex: { value: 1 }, dark: { value: 0 }, t: uni.t }, `uniform sampler2D m, b; uniform float ex, dark, t;
  vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
  void main(){ vec3 c = texture2D(m, v).rgb + texture2D(b, v).rgb * mix(.10, .2, dark); vec2 q = v - .5; c *= 1. - dot(q, q) * mix(.45, .95, dark); c = aces(c);
    float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.12); c += mix(vec3(.004, .006, .012), vec3(.004, .007, .022), dark) * (1. - l); c = pow(max(c, 0.), vec3(1. / 2.2));
    c += (fract(sin(dot(gl_FragCoord.xy + fract(t) * 61., vec2(12.9898, 78.233))) * 43758.5) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`);
let main = null, mips = [];
function off(scene) { main = null; gl.toneMapping = T.ACESFilmicToneMapping; if (scene) scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
try { // needs half-float targets; without them the game draws straight to the screen
  if (!gl.capabilities.isWebGL2) throw 0; gl.extensions.get('EXT_color_buffer_float'); const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  main = new T.WebGLMultisampleRenderTarget(16, 16, o); mips = [0, 1, 2, 3, 4].map(() => new T.WebGLRenderTarget(16, 16, { ...o, depthBuffer: false })); const c = gl.getContext();
  for (const r of [main, mips[0]]) { gl.setRenderTarget(r); if (c.checkFramebufferStatus(c.FRAMEBUFFER) !== c.FRAMEBUFFER_COMPLETE) throw 0; } gl.setRenderTarget(null); gl.toneMapping = T.NoToneMapping;
} catch { gl.setRenderTarget(null); off(); }
function size() { if (!main) return; const v = gl.getDrawingBufferSize(new T.Vector2()); main.setSize(v.x, v.y); let w = v.x, h = v.y; for (const m of mips) { w = max(2, w >> 1); h = max(2, h >> 1); m.setSize(w, h); } }
const run = (mat, to) => { tri.material = mat; gl.setRenderTarget(to); gl.render(screen, eye); };
function render(scene, camera, dark) {
  if (!main) return gl.render(scene, camera); gl.setRenderTarget(main); gl.render(scene, camera); const shadows = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; let from = main;
  mips.forEach((m, i) => { down.uniforms.m.value = from.texture; down.uniforms.px.value.set(1 / from.width, 1 / from.height); down.uniforms.first.value = i ? 0 : 1; run(down, m); from = m; });
  gl.autoClear = false; for (let i = mips.length - 1; i > 0; i--) { up.uniforms.m.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); run(up, mips[i - 1]); } gl.autoClear = true;
  last.uniforms.m.value = main.texture; last.uniforms.b.value = mips[0].texture; last.uniforms.ex.value = gl.toneMappingExposure; last.uniforms.dark.value = dark; run(last, null); gl.shadowMap.autoUpdate = shadows;
}

// ---------- sky ----------
const sky = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: col('#000') }, b: { value: col('#000') }, sun: { value: new T.Vector3(0, 1, 0) }, sc: { value: col('#fff') }, dark: { value: 0 }, t: uni.t },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 a, b, sun, sc; uniform float dark, t; ${NOISE}
  void main(){ vec3 n = normalize(d); float h = n.y, s = max(dot(n, sun), 0.); vec3 c = mix(b, a, smoothstep(.02, .55, h));
    c += sc * (1. - dark) * (pow(s, 1400.) * 9. + pow(s, 90.) * .35 + pow(s, 9.) * .16);
    if (h > .0) { vec2 p = n.xz / (h + .16); float band = fbm(p * 1.1 + 9.) * smoothstep(.55, .0, abs(n.x * .8 + n.z * .35 - .1)); c += vec3(.09, .1, .2) * band * band * dark * 1.4;
      float q = fbm(p * 1.35 + vec2(t * .012, t * .005)), m = smoothstep(.47, .74, q) * smoothstep(.02, .2, h), lit = smoothstep(.75, .4, fbm(p * 1.35 + vec2(t * .012, t * .005) + sun.xz * .16));
      vec3 cl = mix(mix(b * .82, vec3(1.) * (.6 + .5 * sc), lit), b * 1.25 + .012, dark); c = mix(c, cl, m * mix(.85, .5, dark)); }
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }` });
const moonMap = canvas(256, 128, (g, w, h) => { g.fillStyle = '#f7efd4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = random() * w, y = random() * h, r = 3 + random() * 13; g.fillStyle = `rgba(150,140,112,${.12 + random() * .2})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,252,235,.3)'; g.beginPath(); g.arc(x + r * .2, y + r * .2, r * .72, 0, 7); g.fill(); } });
moonMap.encoding = T.sRGBEncoding; const moon = new T.MeshBasicMaterial({ map: moonMap, fog: false }); moon.color.setScalar(1.9);

// ---------- ground: painted grass and soil, blended with ragged edges ----------
const wrap = t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
const strokes = wrap(canvas(512, 512, (g, w) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 120 + random() * 135 | 0, x = random() * w, y = random() * w, l = 7 + random() * 15, a = -PI / 2 + (random() - .5) * 1.3; g.strokeStyle = `rgba(${v},${v},${v * .82 | 0},.42)`; g.lineWidth = 1 + random() * 1.8; for (const ox of [0, -w]) for (const oy of [0, -w]) { if ((ox && x < w - 20) || (oy && y < w - 20)) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + cos(a) * l * .5 + 2, y + oy + sin(a) * l * .5, x + ox + cos(a) * l, y + oy + sin(a) * l); g.stroke(); } } }));
const soil = wrap(canvas(512, 512, (g, w) => { g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const v = 110 + random() * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.3)`; g.beginPath(); g.ellipse(random() * w, random() * w, 2 + random() * 9, 1 + random() * 5, random() * 3, 0, 7); g.fill(); } for (let i = 0; i < 190; i++) { const x = 10 + random() * (w - 20), y = 10 + random() * (w - 20), r = 2 + random() * 5; g.fillStyle = 'rgba(50,50,50,.45)'; g.beginPath(); g.ellipse(x + 1, y + 2, r * 1.15, r * .85, 0, 0, 7); g.fill(); const v = 175 + random() * 65 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, r, r * .75, 0, 0, 7); g.fill(); } }));
const DN = 512, dirtData = new Uint8Array(DN * DN * 4), dirt = new T.DataTexture(dirtData, DN, DN, T.RGBAFormat); dirt.magFilter = dirt.minFilter = T.LinearFilter;
const ground = new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1 });
ground.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uDirt: { value: dirt }, uGrass: { value: strokes }, uSoil: { value: soil }, uEarth: { value: col('#6f563f') } });
  s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
  s.fragmentShader = `varying vec3 vW; uniform sampler2D uDirt, uGrass, uSoil; uniform vec3 uEarth; ${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float big = vn(vW.xz * .35), fine = vn(vW.xz * 2.3), dd = smoothstep(.36, .6, texture2D(uDirt, (vW.xz + 190.) / 380.).r + (fine - .5) * .34 + (big - .5) * .24);
    vec3 gr = texture2D(uGrass, vW.xz * .21).rgb * (.55 + texture2D(uGrass, vW.zx * .047).rgb * .75) * 1.45, so = texture2D(uSoil, vW.xz * .19).rgb * (.7 + big * .7) * 1.25;
    diffuseColor.rgb = mix(diffuseColor.rgb * gr, uEarth * so, dd) * (1. - dd * (1. - dd) * .9);`)
  .replace('#include <normal_fragment_maps>', `vec2 bp = vW.xz * 1.7; float b0 = vn(bp) + vn(bp * 3.1) * .4; vec3 bump = vec3(b0 - vn(bp + vec2(.15, 0.)) - vn(bp * 3.1 + vec2(.46, 0.)) * .4, 0., b0 - vn(bp + vec2(0., .15)) - vn(bp * 3.1 + vec2(0., .46)) * .4);
    normal = normalize(normal + mat3(viewMatrix) * bump * mix(.4, .42, dd));`);
};
const paintDirt = f => { for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) dirtData[(j * DN + i) * 4] = min(1, f((i + .5) / DN * 380 - 190, (j + .5) / DN * 380 - 190)) * 255; dirt.needsUpdate = true; };

// ---------- fire ----------
const flame = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: uni.t, p: { value: 1 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform float t, p; ${NOISE}
  void main(){ float y = v.y, x = (v.x - .5) * 2.; float n = fbm(vec2(x * 2.2, y * 2.4 - t * 1.9)), n2 = fbm(vec2(x * 4.6 + 7., y * 4.2 - t * 3.1));
    x += (n - .47) * 1.25 * y + sin(t * 3.1 + y * 4.) * .06 * y; float w = .74 * pow(max(1. - y, 0.), .62) * smoothstep(-.16, .16, y) ; float tongue = .5 + .5 * cos(x * 8.5 + sin(t * 1.7) * .9);
    float f = (w - abs(x)) * 2.1 - y * (.55 * (1. - tongue) + (n2 - .42) * 1.9) ; float a = smoothstep(.0, .13, f); if (a < .01) discard; float heat = clamp(f * 1.15 + (1. - y) * .22 - .08, 0., 1.);
    vec3 c = mix(vec3(1.5, .13, .015), vec3(3., .72, .06), smoothstep(.04, .34, heat)); c = mix(c, vec3(4.2, 2.1, .42), smoothstep(.36, .72, heat)); c = mix(c, vec3(5., 3.9, 1.9), smoothstep(.74, 1., heat));
    gl_FragColor = vec4(c * .62, a * mix(.86, 1., heat) * smoothstep(0., .07, y));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }` })); flame.renderOrder = 5;
const smoke = Array.from({ length: 9 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false, opacity: 0 })); m.k = i / 9; m.a = random() * 7; return m; });
const fire = new T.Group(); fire.add(flame, ...smoke);
function burn(dt, k, camera, dark) { // k: how strong the fire is, 0 when it is out
  flame.visible = k > 0; flame.scale.set(2.3 * k, 3.1 * k, 1); flame.position.y = .1; flame.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  for (const m of smoke) { m.k = (m.k + dt * .13) % 1; const h = m.k; m.visible = k > 0; m.position.set(sin(m.a + h * 2) * .3 + h * h * 2.4, 2.1 * k + h * 6.5, cos(m.a * 2 + h) * .3); m.scale.setScalar(1.1 + h * 3.6); m.material.rotation = m.a + h; m.material.opacity = Math.sin(h * PI) * mix(.2, .13, dark); m.material.color.setRGB(.5, .5, .53).multiplyScalar(mix(1, .16, dark)).lerp(ember, (1 - h) * .35); }
}
const ember = new T.Color(1, .36, .1), mix = (a, b, f) => a + (b - a) * f;

// ---------- water ----------
const water = new T.MeshPhongMaterial({ color: col('#1d6076'), specular: col('#ffffff'), shininess: 140, transparent: true, opacity: .93 });
water.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uT: uni.t, uA: sky.uniforms.a, uB: sky.uniforms.b }); s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position.xy;');
  s.fragmentShader = `varying vec2 vP; uniform float uT; uniform vec3 uA, uB; ${NOISE}\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `vec2 wp = vP * 1.5 + uT * vec2(.22, .15), wq = vP * 2.9 - uT * vec2(.2, .3); float w0 = vn(wp) + vn(wq) * .6;
    normal = normalize(normal + mat3(viewMatrix) * vec3(w0 - vn(wp + vec2(.2, 0.)) - vn(wq + vec2(.2, 0.)) * .6, 0., w0 - vn(wp + vec2(0., .2)) - vn(wq + vec2(0., .2)) * .6) * .8);`)
  .replace('#include <envmap_fragment>', `vec3 vd = normalize(vViewPosition); float fr = pow(1. - max(dot(vd, normal), 0.), 2.2); outgoingLight = mix(outgoingLight, mix(uB, uA, .45 + .4 * dot(vd, normal)), .2 + .65 * fr);
    float rr = length(vP) + (vn(vP * 1.3) - .5) * .9, shore = smoothstep(5.1, 5.75, rr), foam = smoothstep(.12, .0, abs(fract(rr * .9 - uT * .16) - .5)) * smoothstep(4.3, 5.5, rr); outgoingLight = mix(outgoingLight, (uB + .06) * 1.15, max(foam * .45, smoothstep(.35, .0, abs(rr - 5.55)) * .5)); diffuseColor.a *= 1. - smoothstep(5.6, 5.95, rr);`);
};
F.water.push(m => { m.material = water; });

// ---------- mist near the ground, and soft shadows under everyone ----------
const wisps = Array.from({ length: touch ? 10 : 20 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false })); m.scale.set(13 + random() * 9, 3 + random() * 2, 1); m.x = random() * 70; m.z = random() * 70; m.h = .5 + random() * .9; m.o = .5 + random() * .5; return m; });
const near = (v, c) => { const r = ((v - c) % 70 + 105) % 70 - 35; return c + r; };
function drift(dt, P, h, dark, fogColor, far) { for (const m of wisps) { m.x += dt * .5; const x = near(m.x, P.x), z = near(m.z, P.z), d = Math.hypot(x - P.x, z - P.z); m.position.set(x, h(x, z) + m.h, z); m.material.color.copy(fogColor).lerp(white, mix(.35, .1, dark)); m.material.opacity = m.o * mix(.12, .5, dark) * min(1, max(0, (d - 7) / 8)) * min(1, max(0, (35 - d) / 8)) * far; } }
const white = new T.Color(1, 1, 1);
const blobs = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.45, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 48); blobs.frustumCulled = false; blobs.renderOrder = 1; const BM = new T.Matrix4(); let bn = 0;
const under = (x, y, z, r) => { if (bn < 48) blobs.setMatrixAt(bn++, BM.makeScale(r * 2, 1, r * 2).setPosition(x, y + .05, z)); }, underDone = () => { blobs.count = bn; blobs.instanceMatrix.needsUpdate = true; bn = 0; };
return { render, size, off, get glow() { return !!main; }, sky, moon, ground, paintDirt, fire, burn, wisps, drift, blobs, under, underDone };
};
