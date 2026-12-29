// Holdout Highway: smoke, sparks, flashes, marks on the ground, weather, and the moving surfaces.
const FX = {};
{
  const T = THREE, U = { t: { value: 0 } }, cols = {};
  const col = c => cols[c] || (cols[c] = new T.Color(c).convertSRGBToLinear());
  const N2 = 'float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n';
  // Shapes, all drawn by the graphics chip: 0 soft disc, 1 ring, 2 splat, 3 star flare, 4 smoke, 5 petal.
  const KIND = { soft: 0, ring: 1, splat: 2, flare: 3, smoke: 4, petal: 5 };
  const sheet = (max, flat) => {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = ['iA', 'iB', 'iC', 'iD'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: { far: { value: 60 } },
      vertexShader: `attribute vec4 iA,iB,iC,iD;varying vec2 p;varying vec4 c;varying vec3 k;uniform float far;
        void main(){p=position.xy;c=iB;k=vec3(iC.x,iC.y,iC.w);vec2 q=position.xy*iA.w;q.x*=iC.z;float s=sin(iC.y),o=cos(iC.y);vec4 v;
        ${flat ? 'q=mat2(o,s,-s,o)*q;v=viewMatrix*vec4(iA.x+q.x,iA.y,iA.z-q.y,1.);' : `v=viewMatrix*vec4(iA.xyz,1.);vec2 d=(viewMatrix*vec4(iD.xyz,0.)).xy;float l=length(d);if(iD.w>0.&&l>.01){d/=l;q=d*position.x*iA.w*(1.+l*iD.w)+vec2(-d.y,d.x)*position.y*iA.w;}else q=mat2(o,s,-s,o)*q;v.xy+=q;`}
        c.a*=1.-smoothstep(far*.6,far,-v.z);gl_Position=projectionMatrix*v;${flat ? '' : 'vec4 n=projectionMatrix*vec4(v.xy,v.z+iA.w*(1.1+iC.w*1.6),1.);gl_Position.z=n.z/n.w*gl_Position.w;'}}`,
      fragmentShader: `varying vec2 p;varying vec4 c;varying vec3 k;${N2}
        void main(){float r=length(p),a;
        if(k.x<.5){a=max(0.,1.-r*r);a*=a;}
        else if(k.x<1.5)a=smoothstep(.62,.86,r)*smoothstep(1.,.9,r);
        else if(k.x<2.5){float w=.42+.5*vn(p/max(r,.01)*1.9+k.y*7.);a=smoothstep(w,w-.09,r);}
        else if(k.x<3.5){float x=max(0.,1.-r);a=x*x*.9+pow(max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y)),1.4)+pow(max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x)),1.4);}
        else if(k.x<4.5){float n=vn(p*2.1+k.y*9.)*.65+vn(p*4.7-k.y*5.)*.35;a=smoothstep(0.,.75,(1.-r)*(.55+n*1.1));}
        else a=1.-smoothstep(.85,1.,length(p*vec2(1.,1.8)));
        a*=c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb,a);
        #include <encodings_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-k.z));}` });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = flat ? 1 : 10; let n = 0;
    return { mesh, start() { n = 0; }, put(x, y, z, s, c, power, a, kind, rot = 0, wide = 1, add = 0, vx = 0, vy = 0, vz = 0, str = 0) { if (n >= max) return; at[0].setXYZW(n, x, y, z, s); at[1].setXYZW(n, c.r * power, c.g * power, c.b * power, a); at[2].setXYZW(n, kind, rot, wide, add); at[3].setXYZW(n++, vx, vy, vz, str); },
      end() { g.instanceCount = n; mesh.visible = n > 0; for (const a of at) a.needsUpdate = true; }, set far(v) { m.uniforms.far.value = v; } };
  };
  FX.fine = { value: 1 }; FX.level = 1;                                                            // lowered on devices that cannot keep up
  FX.make = scene => {
    const air = sheet(620, false), low = sheet(420, true), bits = [], marks = [], spots = []; scene.add(air.mesh, low.mesh);
    const f = {
      set far(v) { air.far = v; low.far = v + 10; },
      // One drifting particle. s: size, grow: size at the end, t: seconds, pull: gravity, drag, glow: adds light, stay: does not move with the road.
      add(o) { if (bits.length > 560 * FX.level || !o.must && FX.level < 1 && Math.random() > FX.level) return; bits.push({ vx: 0, vy: 0, vz: 0, s: .3, a: 1, t: 1, c: '#fff', p: 1, kind: 'soft', rot: Math.random() * 6.28, spin: 0, pull: 0, drag: 0, glow: 0, str: 0, wide: 1, ...o, all: o.t || 1 }); },
      mark(o) { if (marks.length > 110) marks.shift(); marks.push({ a: .5, t: 6, c: '#000', p: 1, kind: 'splat', rot: Math.random() * 6.28, glow: 0, ...o, all: o.t || 6 }); },
      spot(x, z, s, c, a, kind = 'soft', glow = 0, p = 1, wide = 1) { spots.push(x, z, s, col(c), a, KIND[kind], glow, p, wide); },
      smoke(x, y, z, n, c = '#8d8a94', s = .8, a = .5) { for (let k = 0; k < n; k++) f.add({ x: x + (Math.random() - .5) * s, y: y + Math.random() * s * .5, z: z + (Math.random() - .5) * s, vx: (Math.random() - .5) * 2.4, vy: 1 + Math.random() * 1.8, vz: (Math.random() - .5) * 2, s: s * .5, grow: s * (1.4 + Math.random()), a, t: .8 + Math.random() * .8, c, kind: 'smoke', spin: Math.random() - .5, drag: 1.6 }); },
      sparks(x, y, z, n, c = '#ffc64a', v = 8, p = 3) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, q = v * (.35 + Math.random() * .65); f.add({ x, y, z, vx: Math.cos(a) * q, vy: q * (.3 + Math.random() * .8), vz: Math.sin(a) * q, s: .05 + Math.random() * .04, t: .25 + Math.random() * .35, c, p, pull: 18, glow: 1, str: .28 }); } },
      flash(x, y, z, s, c = '#ffb84a', p = 2.6, t = .1) { f.add({ x, y, z, s, grow: s * .5, t, c, p, kind: 'flare', glow: 1, must: 1 }); },
      ring(x, z, s, c = '#ffe0a0', p = 1.6, t = .45) { f.mark({ x, z, s: s * .2, grow: s, c, p, a: .8, t, kind: 'ring', glow: 1 }); },
      blast(x, z, r, c = '#ffa53a') { f.flash(x, .9, z, r * 1.5, c, 2.4, .16); f.add({ x, y: .7, z, s: r * .7, grow: r * 1.25, t: .22, c, p: 1.8, glow: 1, must: 1 }); f.ring(x, z, r * 1.5, c); f.sparks(x, .6, z, 7 + r * 5, c, 6 + r * 2.4); f.smoke(x, .5, z, 2 + r * 2, '#6f6872', r * .8, .5); f.mark({ x, z, s: r * .85, c: '#120c10', a: .5, t: 7, kind: 'smoke' }); },
      step(dt, roll = 0) {
        air.start(); low.start();
        for (let i = 0; i < spots.length; i += 9) low.put(spots[i], .035, spots[i + 1], spots[i + 2], spots[i + 3], spots[i + 7], spots[i + 4], spots[i + 5], 0, spots[i + 8], spots[i + 6]); spots.length = 0;
        let j = 0; for (const o of marks) { if ((o.t -= dt) <= 0 || o.z > 16) continue; marks[j++] = o; o.z += roll; const q = o.t / o.all, s = o.grow ? o.s + (o.grow - o.s) * (1 - q * q) : o.s; low.put(o.x, .03, o.z, s, col(o.c), o.p, o.a * (o.grow ? q : Math.min(1, q * 3)), KIND[o.kind], o.rot, 1, o.glow); } marks.length = j;
        j = 0; for (const o of bits) {
          if ((o.t -= dt) <= 0) continue; bits[j++] = o; const d = Math.max(0, 1 - o.drag * dt); o.vx *= d; o.vy = o.vy * d - o.pull * dt; o.vz *= d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt + (o.stay ? 0 : roll); o.rot += o.spin * dt; if (o.pull && o.y < .06) { o.y = .06; o.vy *= -.35; }
          const q = o.t / o.all, s = o.grow === undefined ? o.s : o.s + (o.grow - o.s) * (1 - q); air.put(o.x + (o.sway ? Math.sin(U.t.value * 1.7 + o.all * 40) * o.sway : 0), o.y, o.z, s, col(o.c), o.p, o.a * Math.min(1, q * 2.2, o.soft ? (1 - q) * 5 : 1), KIND[o.kind], o.rot, o.wide, o.glow, o.vx, o.vy, o.vz, o.str);
        } bits.length = j; air.end(); low.end();
      },
    };
    return f;
  };

  // Weather for each road. Called every frame with how far the road moved.
  const any = (a, b) => a + Math.random() * (b - a);
  FX.weather = (f, kind, dt) => {
    const go = n => { let c = n * dt * FX.level, k = Math.floor(c); if (Math.random() < c - k) k++; return k; };
    if (kind === 'petal') for (let k = go(7); k--;) f.add({ x: any(-14, 14), y: any(3, 8), z: any(-34, 4), vx: any(.4, 1.6), vy: any(-1.1, -.6), vz: any(-.4, .8), s: any(.09, .16), t: 6, c: ['#ffb4cf', '#fff1d0', '#ff8f5a', '#ffd23f'][k % 4 + (Math.random() * 3 | 0) & 3], kind: 'petal', spin: any(-3, 3), sway: .5, soft: 1 });
    if (kind === 'sea') { for (let k = go(5); k--;) f.add({ x: any(-1, 1) > 0 ? any(6, 16) : any(-16, -6), y: -3.6, z: any(-40, 4), s: .3, grow: any(1, 1.9), t: 1.4, c: '#f4fdff', a: .5, kind: 'smoke', vy: .5, soft: 1 }); for (let k = go(9); k--;) f.add({ x: any(-1, 1) > 0 ? any(6, 22) : any(-22, -6), y: -3.85, z: any(-46, 2), s: any(.3, .6), t: .5, c: '#fff6d8', p: 2.4, kind: 'flare', glow: 1, rot: 0, soft: 1 }); }
    if (kind === 'sand') { for (let k = go(7); k--;) f.add({ x: any(-16, -4), y: any(.1, .6), z: any(-36, 6), vx: any(7, 12), s: any(.8, 1.6), grow: 2.4, t: 2, a: .2, c: '#ffdfa0', kind: 'smoke', soft: 1, stay: 1 }); for (let k = go(16); k--;) f.add({ x: any(-14, 4), y: any(.2, 2.5), z: any(-26, 6), vx: any(9, 15), s: .035, t: 1.1, c: '#fff0c4', a: .8, str: .5, soft: 1 }); }
    if (kind === 'snow') for (let k = go(46); k--;) f.add({ x: any(-13, 13), y: any(5, 10), z: any(-32, 8), vx: any(-1.4, -.4), vy: any(-3, -1.8), s: any(.04, .1), t: 3.6, c: '#ffffff', p: 1.1, a: .95, sway: .3, soft: 1, stay: 1 });
    if (kind === 'ember') { for (let k = go(15); k--;) f.add({ x: any(-12, 12), y: any(0, 3), z: any(-32, 5), vx: any(-.4, .9), vy: any(.6, 1.7), s: any(.035, .08), t: 3, c: '#ff8a2a', p: 3, glow: 1, sway: .3, soft: 1 }); for (let k = go(1.4); k--;) f.add({ x: any(-9, 9), y: .4, z: any(-36, 0), vx: .8, s: 1.6, grow: 3.4, a: .13, t: 4, c: '#e9c4a0', kind: 'smoke', soft: 1 }); }
    if (kind === 'neon') { for (let k = go(14); k--;) f.add({ x: any(-13, 13), y: any(.3, 7), z: any(-34, 5), vy: any(-.2, .4), s: any(.03, .08), t: 3, c: k % 2 ? '#ff6fc0' : '#5fe8f0', p: 2.4, glow: 1, sway: .5, soft: 1 }); for (let k = go(2); k--;) f.add({ x: any(-11, 11), y: .3, z: any(-38, 0), vx: any(-.6, .6), s: 2, grow: 4, a: .16, t: 4, c: k % 2 ? '#8a5ad0' : '#4a78d8', kind: 'smoke', soft: 1 }); }
  };

  // ---------- surfaces ----------
  // Ground with worn patches and small bumps, or moving water with foam and glints. `off` is how far the road has rolled.
  FX.ground = (m, kind) => {
    const off = { value: 0 }, wet = kind === 'water', road = kind === 'road' || kind === 'night'; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: U.t, uOff: off, uFine: FX.fine }); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'varying vec3 vW;uniform float uT,uOff,uFine;\n' + N2 + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 g=vec2(vW.x,vW.z-uOff);` + (wet ? `vec2 w=g*.22+vec2(uT*.05,uT*.09);float swell=vn(w)+vn(g*.5-uT*.16)*.5;float line=abs(vn(g*.62+vec2(uT*.22,-uT*.12))-vn(g*.62+vec2(4.7-uT*.17,2.3+uT*.14)));
        diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.28,.55,.72),diffuseColor.rgb*vec3(1.05,1.1,1.05),smoothstep(.35,1.1,swell));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.98,1.),smoothstep(.055,.012,line)*.62);`
        : road ? 'float wear=vn(g*.34)*.6+vn(g*1.3)*.4;diffuseColor.rgb*=.8+.42*wear;float damp=smoothstep(' + (kind === 'night' ? '.42,.6' : '.62,.72') + ',vn(mat2(.8,.6,-.6,.8)*g*.36+9.)*.7+vn(mat2(.6,-.8,.8,.6)*g*.95)*.3);diffuseColor.rgb*=1.-damp*.2;'
          : 'float wear=vn(g*.16)*.62+vn(g*.55)*.38;diffuseColor.rgb*=.7+.56*wear;'))
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${wet ? 'roughnessFactor=.14;' : road ? 'roughnessFactor=mix(roughnessFactor,.13,damp*.85);' : ''}`)
        .replace('#include <normal_fragment_maps>', wet ? 'if(uFine>.5){vec2 b=g*.9+uT*vec2(.5,.36),e=g*2.1-uT*vec2(.4,.62);float b0=vn(b)+vn(e)*.5;normal=normalize(normal+mat3(viewMatrix)*vec3(b0-vn(b+vec2(.25,0.))-vn(e+vec2(.4,0.))*.5,0.,b0-vn(b+vec2(0.,.25))-vn(e+vec2(0.,.4))*.5)*.85);}'
          : `if(uFine>.5){float bs=${road ? '5.' : '2.4'},b0=vn(g*bs)+vn(g*bs*2.7)*.4;normal=normalize(normal+mat3(viewMatrix)*vec3(b0-vn(g*bs+vec2(.3,0.))-vn(g*bs*2.7+vec2(.5,0.))*.4,0.,b0-vn(g*bs+vec2(0.,.3))-vn(g*bs*2.7+vec2(0.,.5))*.4)*${road ? '.16*(1.-damp)' : '.3'});}`);
    }; m.customProgramCacheKey = () => 'ground-' + (kind === 'water' || kind === 'night' || kind === 'road' ? kind : 'mat'); return off;
  };
  const V = 'varying vec2 u,p;varying float d;void main(){u=uv;p=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}';
  // A gate pane: painted number, a light sweeping across it and a bright rim.
  FX.pane = map => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map }, t: U.t, o: { value: 1 }, glow: { value: new T.Color() }, hit: { value: 0 } }, vertexShader: V,
    fragmentShader: `varying vec2 u,p;varying float d;uniform sampler2D map;uniform float t,o,hit;uniform vec3 glow;void main(){vec4 m=texture2D(map,u);vec3 c=pow(m.rgb,vec3(2.2));float s=fract(u.x*.45+u.y*.3-t*.42);float w=min(m.r,min(m.g,m.b));c+=glow*smoothstep(.13,0.,abs(s-.5))*.55*(1.-w);c*=1.+w*.35;
      vec2 e=min(u,1.-u);c+=glow*smoothstep(.12,0.,min(e.x*1.6,e.y))*(.9+.25*sin(t*4.))*.8;c*=1.+hit*3.;float a=mix(m.a,1.,w)*o*(1.-smoothstep(62.,92.,d));gl_FragColor=vec4(c,a);\n#include <encodings_fragment>\n}` });
  // A warning on the road: moving stripes inside a hot edge that fills as the hit gets closer.
  FX.danger = rect => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, f: { value: 0 }, size: { value: new T.Vector2(1, 1) } }, vertexShader: V,
    fragmentShader: `varying vec2 u,p;varying float d;uniform float t,f;uniform vec2 size;void main(){vec2 q=p*size*${rect ? '1.' : '1.'};float r=${rect ? 'abs(p.x)*2.' : 'length(p)'};float w=${rect ? 'size.x*.5' : 'size.x'};
      float s=smoothstep(.42,.5,abs(fract((q.x+q.y)*.8-t*.9)-.5)*2.*.5+.25);float e=smoothstep(w-.17,w-.07,r*w);float fill=step(r,f);vec3 c=mix(vec3(.9,.035,.02),vec3(1.5,.16,.04),s);
      float a=.22+.2*s+fill*.24;c=mix(c,vec3(3.4,.62,.12),e*(.65+.35*sin(t*14.)));a=mix(a,.95,e);${rect ? 'a*=smoothstep(0.,.12,u.y);' : ''}gl_FragColor=vec4(c,a);\n#include <encodings_fragment>\n}` });
  // The shield: clear in the middle, bright at the rim, with a turning hexagon pattern.
  FX.shield = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, o: { value: 1 } }, vertexShader: 'varying vec3 n,v,q;void main(){q=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 n,v,q;uniform float t,o;void main(){float r=pow(1.-abs(dot(n,v)),2.2);vec2 h=vec2(atan(q.x,q.z)*3.+t*.25,q.y*5.);h.x+=mod(floor(h.y),2.)*.5;vec2 k=abs(fract(h)-.5);float g=smoothstep(.4,.5,max(k.x,k.y));vec3 c=vec3(.25,.75,1.6)*(r*1.7+g*.35+.12);gl_FragColor=vec4(c,o*clamp(r+g*.22+.1,0.,1.));\n#include <encodings_fragment>\n}` });
  FX.time = U.t; FX.any = any; FX.col = col;
}
