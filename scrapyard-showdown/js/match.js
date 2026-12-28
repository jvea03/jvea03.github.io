/* One match on screen: runs the simulation and turns its events into models, effects,
   sound, camera work and the HUD. */
(function () {
  const SS = window.SS, T = window.THREE;
  const $ = id => document.getElementById(id);
  const STEP = 1 / 60;
  const PICK = { repair: ['#4fd16a', 0x4fd16a, 'Repaired!'], nitro: ['#4da6ff', 0x4da6ff, 'Nitro!'], power: ['#ff5d5d', 0xff5d5d, 'Double trouble! Hits harder'], shield: ['#c56bff', 0xc56bff, 'Shielded!'], scrap: ['#ffc72e', 0xffc72e, '+8 scrap'] };
  const KO_LINES = ['{a} scrapped {b}!', '{b} was flattened by {a}!', '{a} folded {b} like a lawn chair!', '{a} sent {b} to the big junkyard!'];

  function pickupMesh(kind) {
    const k = new SS.Kit(), c = PICK[kind][1];
    if (kind === 'repair') { k.box(1.1, 0.32, 0.32, c, 0, 0, 0, 0, 0, 0.8); for (const s of [-1, 1]) k.torus(0.32, 0.14, c, s * 0.48, s * 0.49, 0); }
    else if (kind === 'nitro') { k.cyl(0.36, 0.36, 1, c, 0, 0, 0); k.cone(0.36, 0.4, 0xdfe6ee, 0, 0.7, 0); k.box(0.76, 0.2, 0.76, 0xffffff, 0, 0, 0); }
    else if (kind === 'power') { k.ball(0.55, c, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.cone(0.18, 0.55, 0xffd23e, Math.sin(a) * 0.65, Math.cos(a) * 0.65, 0, 0, 0, -a, 4); } }
    else if (kind === 'shield') { k.torus(0.55, 0.14, c, 0, 0, 0); k.ball(0.32, 0xe9d6ff, 0, 0, 0); }
    else { for (let i = 0; i < 8; i++) { const a = i / 8 * 7; k.box(0.2, 0.2, 0.22, c, Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0, 0, 0, -a); } k.torus(0.36, 0.14, c, 0, 0, 0); }
    const m = k.bake(new T.MeshBasicMaterial({ vertexColors: true }));
    const halo = new T.Mesh(new T.RingGeometry(0.8, 1.15, 20), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2;
    const g = new T.Group(); g.add(m, halo); g.userData = { m, halo };
    return g;
  }

  SS.createMatch = (opts) => {
    const settings = SS.progress.save.settings, q = opts.quality;
    const sim = SS.createSim({ mode: opts.mode, difficulty: opts.difficulty, loadout: opts.loadout, name: 'You' });
    const scene = new T.Scene();
    scene.background = new T.Color(0x8fd3ff);
    scene.fog = new T.Fog(0xbfe6ff, 90, q.far);
    scene.add(new T.HemisphereLight(0xdff2ff, 0x8a6a44, 1.9));
    const sun = new T.DirectionalLight(0xfff0d0, 2);
    sun.position.set(30, 50, 20);
    scene.add(sun, sun.target);
    if (q.shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(q.shadows, q.shadows);
      Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
      sun.shadow.bias = -0.0006;
    }
    const camera = new T.PerspectiveCamera(60, 1, 0.5, 700);
    const arena = SS.buildArena(sim);
    scene.add(arena.group);
    const fx = new SS.FX(scene, q.particles);

    $('hud').classList.remove('done');
    $('bossbar').hidden = !sim.boss;
    const plates = $('plates');
    plates.textContent = '';
    const cars = sim.vehicles.map(v => {
      const model = SS.buildVehicle(v.loadout);
      scene.add(model.root);
      let shadow = null;
      if (!q.shadows) {
        shadow = new T.Mesh(new T.CircleGeometry(v.stats.len * 0.55, 14), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
      }
      const bubble = new T.Mesh(new T.IcosahedronGeometry(v.stats.len * 0.72 / model.size, 2), new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.25, depthWrite: false }));
      bubble.position.y = 1.4; bubble.visible = false; model.root.add(bubble);
      const plate = document.createElement('div');
      plate.className = 'plate' + (v.isPlayer ? ' me' : '');
      plate.innerHTML = '<b></b><i><u></u></i>';
      plate.firstChild.textContent = v.name;
      plates.append(plate);
      return { v, model, shadow, bubble, plate, bar: plate.querySelector('u'), lost: 0, alive: true, squash: 0, dustT: 0 };
    });
    const props = sim.props.map(p => {
      const m = SS.propMesh(p.kind);
      m.position.set(p.x, p.y, p.z); m.rotation.y = p.rot;
      scene.add(m);
      return m;
    });
    const picks = new Map(), slicks = new Map(), balls = new Map(), rings = [];
    const ballGeo = new T.IcosahedronGeometry(0.34, 1), ballMat = new T.MeshBasicMaterial({ color: 0xd8f23a });
    const slickGeo = new T.CircleGeometry(1, 18), slickMat = new T.MeshBasicMaterial({ color: 0x17121f, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const ringGeo = new T.RingGeometry(0.85, 1, 30);
    let stormWall = null;

    /* Boss warnings: a red lane before a charge, a target where she will land, stars when dazed. */
    const waves = new Map(), tires = new Map(), boss = sim.boss;
    let lane, target, stars;
    if (boss) {
      const warn = color => new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false, depthTest: false });
      lane = new T.Mesh(new T.PlaneGeometry(boss.stats.wid + 1.4, 46), warn(0xff2a2a));
      lane.geometry.rotateX(-Math.PI / 2); lane.geometry.translate(0, 0, 25); lane.renderOrder = 1;
      target = new T.Mesh(new T.RingGeometry(0.72, 1, 36), warn(0xff2a2a)); target.rotation.x = -Math.PI / 2; target.renderOrder = 1;
      const s = new SS.Kit();
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; s.ball(0.5, 0xffe14a, Math.sin(a) * 3, Math.cos(i * 2) * 0.3, Math.cos(a) * 3); }
      stars = s.bake(new T.MeshBasicMaterial({ vertexColors: true })); stars.castShadow = false;
      lane.visible = target.visible = stars.visible = false;
      scene.add(lane, target, stars);
      SS.ui.toast(SS.BOSSES[sim.mode.boss].hint);
    }
    function syncBoss() {
      if (!boss) return;
      const b = boss.brain, on = boss.alive, flash = 0.3 + 0.2 * Math.sin(sim.time * 26);
      lane.visible = on && b.state === 'wind';
      if (lane.visible) { lane.position.set(boss.x, boss.y + 0.25, boss.z); lane.rotation.y = boss.h; lane.material.opacity = flash; }
      target.visible = on && (b.state === 'crouch' || b.state === 'leap');
      if (target.visible) { target.position.set(b.tx, sim.height(b.tx, b.tz) + 0.25, b.tz); target.scale.setScalar(6.5 + Math.sin(sim.time * 14) * 0.4); target.material.opacity = flash + 0.2; }
      stars.visible = on && b.state === 'daze';
      if (stars.visible) { stars.position.set(boss.x, boss.y + 9.5, boss.z); stars.rotation.y = sim.time * 5; }
      const tank = cars[boss.id].model.tank, hot = b.state === 'daze' || b.state === 'rest';
      const pulse = 0.5 + 0.5 * Math.sin(sim.time * (hot ? 16 : 5));
      tank.material.color.setRGB(1, on ? (hot ? 0.75 : 0.35) + pulse * 0.25 : 0.2, on ? pulse * (hot ? 0.5 : 0.1) : 0.1);
      $('bossfill').style.width = boss.hp / boss.maxHp * 100 + '%';
      $('bossname').textContent = b.state === 'daze' ? 'DAZED! Hit the tank!' : boss.name;
    }

    const M = {
      sim, scene, camera, over: false, paused: false, mode: opts.mode, difficulty: opts.difficulty,
      countdown: sim.mode.dummies ? 0 : 3.2, shake: 0, far: false, overT: 0, spectate: null,
    };
    let acc = 0, lastCount = 4, hitstop = 0, slow = 0;
    const camPos = new T.Vector3(), camAim = new T.Vector3();
    let camYaw = sim.player.h, camReady = false;

    const near = (x, z) => SS.clamp(1.2 - Math.hypot(x - camPos.x, z - camPos.z) / 60, 0, 1);
    const jolt = amt => { if (settings.shake) M.shake = Math.min(1.4, M.shake + amt); };
    const banner = (text, kind = '') => {
      const b = $('banner');
      b.textContent = text; b.className = 'show ' + kind;
      clearTimeout(banner.t); banner.t = setTimeout(() => { b.className = ''; }, 1500);
    };
    M.banner = banner;
    const feed = text => {
      const li = document.createElement('li'); li.textContent = text;
      $('feed').prepend(li);
      while ($('feed').children.length > 4) $('feed').lastChild.remove();
      setTimeout(() => li.remove(), 5000);
    };
    const floater = (x, y, z, text, cls) => {
      P.set(x, y, z).project(camera);
      if (P.z > 1 || Math.abs(P.x) > 1 || Math.abs(P.y) > 1) return;
      const d = document.createElement('span');
      d.className = 'float ' + cls; d.textContent = text;
      d.style.left = (P.x + 1) * 50 + '%'; d.style.top = (1 - P.y) * 50 + '%';
      $('floaters').append(d);
      setTimeout(() => d.remove(), 800);
    };
    const P = new T.Vector3();
    function ring(x, y, z, size, color) {
      const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.3, z);
      scene.add(m); rings.push({ m, age: 0, size });
    }

    /* Crumple the bodywork around a hit. Every body mesh is its own copy, so its points can move. */
    const D = new T.Vector3();
    function dent(c, x, y, z, power) {
      const body = c.model.body, at = body.geometry.attributes.position, a = at.array;
      if (!c.shape) c.shape = a.slice();
      const o = c.shape;
      c.model.root.updateMatrixWorld(true);
      body.worldToLocal(D.set(x, y, z));
      const len = Math.hypot(D.x, D.z) || 1, dx = -D.x / len, dz = -D.z / len, R = 1.1 + power * 0.9, depth = 0.12 + power * 0.5;
      for (let i = 0; i < a.length; i += 3) {
        const d = Math.hypot(o[i] - D.x, (o[i + 1] - D.y) * 0.7, o[i + 2] - D.z);
        if (d > R) continue;
        const k = depth * (1 - d / R) * (1 + 0.5 * Math.sin(o[i] * 9 + o[i + 1] * 7 + o[i + 2] * 11));
        // Never crumple any point too far from where it started.
        a[i] = SS.clamp(a[i] + dx * k, o[i] - 0.6, o[i] + 0.6);
        a[i + 1] = SS.clamp(a[i + 1] - k * 0.25, o[i + 1] - 0.3, o[i + 1]);
        a[i + 2] = SS.clamp(a[i + 2] + dz * k, o[i + 2] - 0.6, o[i + 2] + 0.6);
      }
      at.needsUpdate = true;
    }
    function undent(c, amount) {
      if (!c.shape) return;
      const at = c.model.body.geometry.attributes.position, a = at.array;
      for (let i = 0; i < a.length; i++) a[i] += (c.shape[i] - a[i]) * amount;
      at.needsUpdate = true;
    }

    /* Tyre marks: one strip of quads, reused oldest first. */
    const SKIDS = Math.ceil(700 * q.particles), skidPos = new Float32Array(SKIDS * 12), skidIdx = [];
    for (let i = 0; i < SKIDS; i++) skidIdx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    const skidGeo = new T.BufferGeometry();
    skidGeo.setAttribute('position', new T.BufferAttribute(skidPos, 3)); skidGeo.setIndex(skidIdx);
    const skidMesh = new T.Mesh(skidGeo, new T.MeshBasicMaterial({ color: 0x2a1c14, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
    skidMesh.frustumCulled = false; scene.add(skidMesh);
    let skidAt = 0;
    function skid(c) {
      const v = c.v, on = v.grounded && v.alive && v.t.flip <= 0 && (v.drifting || (v.isPlayer && v.input.brake && v.speed > 5));
      if (!on) { c.skid = null; return; }
      const cos = Math.cos(v.h), sin = Math.sin(v.h), now = [-1, 1].map(s => {
        const x = v.x - sin * v.stats.len * 0.32 + cos * s * v.stats.wid * 0.5, z = v.z - cos * v.stats.len * 0.32 - sin * s * v.stats.wid * 0.5;
        return [x, sim.height(x, z) + 0.05, z];
      });
      if (c.skid) {
        const gap = Math.hypot(now[0][0] - c.skid[0][0], now[0][2] - c.skid[0][2]);
        if (gap < 0.45) return;
        if (gap < 4) for (let s = 0; s < 2; s++) {
          const A = c.skid[s], B = now[s], n = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, wx = -(B[2] - A[2]) / n * 0.19, wz = (B[0] - A[0]) / n * 0.19;
          skidPos.set([A[0] - wx, A[1], A[2] - wz, A[0] + wx, A[1], A[2] + wz, B[0] - wx, B[1], B[2] - wz, B[0] + wx, B[1], B[2] + wz], skidAt * 12);
          skidAt = (skidAt + 1) % SKIDS;
        }
        skidGeo.attributes.position.needsUpdate = true;
      }
      c.skid = now;
    }

    /* A red arrow around your vehicle pointing at whoever just hit you. */
    function hitDir(from) {
      const me = sim.player, d = document.createElement('div');
      d.className = 'hitdir';
      d.style.transform = 'rotate(' + -SS.wrap(Math.atan2(from.x - me.x, from.z - me.z) - camYaw) + 'rad)';
      $('hitdirs').replaceChildren(d);
      setTimeout(() => d.remove(), 900);
    }

    function event(e) {
      const me = sim.player, car = e.id !== undefined ? cars[e.id] : null, vol = near(e.x || 0, e.z || 0);
      switch (e.type) {
        case 'crash': {
          const mine = e.a === me.id || e.b === me.id;
          fx.burst(e.x, e.y, e.z, 8 + e.power * 40, 6 + e.power * 14);
          fx.dust(e.x, e.y - 1, e.z, 3 + e.power * 6);
          if (e.power > 0.25) fx.debris(e.x, e.y, e.z, cars[e.a].model.paint, 2 + e.power * 8, 0, 0, sim.height(e.x, e.z) + 0.1, 0.35);
          SS.audio.play('crash', mine ? 0.45 + e.power : vol * (0.2 + e.power));
          if (mine) { jolt(0.2 + e.power * 1.1); if (e.power > 0.45) { hitstop = 0.06; if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(40); } }
          for (const id of [e.a, e.b]) if (cars[id]) { cars[id].squash = 0.12 + e.power * 0.25; dent(cars[id], e.x, e.y, e.z, e.power); }
          if (mine && e.power > 0.55) floater(e.x, e.y + 2, e.z, ['CRUNCH!', 'BONK!', 'KA-BLAM!'][(Math.random() * 3) | 0], 'word');
          break;
        }
        case 'damage': {
          if (e.amount < 3) break;
          if (e.by === me.id && e.id !== me.id) floater(e.x, e.y + 1, e.z, '-' + Math.round(e.amount) + (e.weak ? ' TANK!' : ''), e.weak ? 'dealt weak' : 'dealt');
          else if (e.id === me.id) { floater(e.x, e.y + 1, e.z, '-' + Math.round(e.amount), 'took'); jolt(e.amount / 90); if (e.by >= 0 && e.by !== me.id) hitDir(sim.vehicles[e.by]); if (e.amount > 8) { $('hurt').classList.add('on'); setTimeout(() => $('hurt').classList.remove('on'), 160); } }
          break;
        }
        case 'bump': fx.burst(e.x, e.y, e.z, 4 + e.power * 16, 8); SS.audio.play('bump', e.id === me.id ? 0.3 + e.power : vol * e.power); if (e.id === me.id) jolt(e.power * 0.5); break;
        case 'ko': {
          fx.burst(e.x, e.y + 1.5, e.z, 70, 18); fx.debris(e.x, e.y, e.z, cars[e.id].model.paint, 18, 0, 0, sim.height(e.x, e.z) + 0.15, 0.6);
          fx.debris(e.x, e.y, e.z, 0x8d97a5, 8, 0, 0, sim.height(e.x, e.z) + 0.15);
          fx.dust(e.x, e.y, e.z, 14, 0x5a5560, 0.9); ring(e.x, e.y, e.z, 9, 0xffb52b);
          SS.audio.play('ko', Math.max(vol, e.by === me.id || e.id === me.id ? 1 : 0.3));
          const a = sim.vehicles[e.by], b = sim.vehicles[e.id];
          const line = a ? KO_LINES[(Math.random() * KO_LINES.length) | 0].replace('{a}', a.name).replace('{b}', b.name) : b.name + ' fell to pieces!';
          feed(line);
          if (e.id === me.id) { banner("You're scrap!", 'bad'); SS.audio.play('lose'); hitstop = 0.12; slow = 0.8; }
          else if (e.by === me.id) { banner('WRECKED ' + b.name + '!', 'good'); jolt(0.8); hitstop = 0.08; slow = 0.55; }
          break;
        }
        case 'prop': {
          const p = sim.props[e.id];
          props[e.id].visible = false;
          fx.debris(e.x, e.y, e.z, SS.propColor[e.kind], p.mass > 100 ? 14 : 7, e.vx, e.vz, e.y + 0.1);
          fx.dust(e.x, e.y, e.z, 4);
          SS.audio.play(e.kind === 'duck' ? 'quack' : 'smash', vol);
          if (e.by === me.id && e.kind === 'potty') floater(e.x, e.y + 3, e.z, 'OCCUPIED!', 'word');
          if (e.by === me.id && e.kind === 'duck') floater(e.x, e.y + 3, e.z, 'QUACK!', 'word');
          break;
        }
        case 'respawnProp': props[e.id].visible = true; break;
        case 'weapon': SS.audio.play(e.weapon, e.id === me.id ? 0.8 : vol * 0.7); break;
        case 'punch': dent(cars[e.id], e.x, e.y, e.z, 0.5); fx.burst(e.x, e.y, e.z, 25, 12, [0xffffff, 0xff5d5d, 0xffd23e]); ring(e.x, e.y - 1, e.z, 4, 0xffffff); SS.audio.play('punch', e.by === me.id || e.id === me.id ? 1 : vol); if (e.by === me.id || e.id === me.id) { floater(e.x, e.y + 2, e.z, 'POW!', 'word'); jolt(0.5); } break;
        case 'grind': fx.burst(e.x, e.y, e.z, 18, 12); SS.audio.play('grind', e.by === me.id || e.id === me.id ? 0.9 : vol * 0.6); if (e.id === me.id) jolt(0.25); break;
        case 'ballhit': fx.burst(e.x, e.y, e.z, 7, 6, [0xd8f23a, 0xffffff]); SS.audio.play('bump', vol * 0.5); break;
        case 'ability': {
          SS.audio.play(e.ability, e.id === me.id ? 0.9 : vol * 0.6);
          if (e.ability === 'horn') { ring(e.x, e.y - 1, e.z, 13, 0xffd23e); ring(e.x, e.y - 0.6, e.z, 9, 0xffffff); }
          if (e.ability === 'hop' || e.ability === 'quake') fx.dust(e.x, e.y - 1, e.z, 10);
          break;
        }
        case 'shock': ring(e.x, e.y, e.z, e.size + 0.5, 0xffffff); fx.dust(e.x, e.y, e.z, 16); break;
        case 'land': fx.dust(e.x, e.y, e.z, 4 + e.power * 10); if (car) car.squash = 0.15 + e.power * 0.3; SS.audio.play('land', e.id === me.id ? 0.4 + e.power : vol * e.power); if (e.id === me.id) jolt(e.power * 0.4); break;
        case 'flip': if (e.id === me.id) banner('Upside down!'); break;
        case 'righted': fx.dust(e.x, e.y, e.z, 8); SS.audio.play('hop', e.id === me.id ? 0.6 : vol * 0.3); break;
        case 'slip': SS.audio.play('slip', e.id === me.id ? 0.8 : vol * 0.4); if (e.id === me.id) floater(e.x, e.y + 3, e.z, 'WHOOPS!', 'word'); break;
        case 'pickup':
          fx.burst(e.x, e.y, e.z, 14, 7, [PICK[e.kind][1], 0xffffff]);
          if (e.kind === 'repair') undent(cars[e.id], 0.7);
          if (e.id === me.id) { SS.audio.play('pickup'); floater(e.x, e.y + 2, e.z, PICK[e.kind][2], 'good'); }
          break;
        case 'revive': { const c = cars[e.id]; undent(c, 1); c.lost = 0; for (const p of c.model.panels) p.mesh.visible = true; c.model.body.material.color.setScalar(1); c.alive = true; c.plate.hidden = false; break; }
        case 'boss':
          if (e.state === 'wind') SS.audio.play('rev', 0.9);
          else if (e.state === 'roar') { banner(boss.brain.phase === 2 ? 'Betty is getting cross!' : 'Betty is FURIOUS!', 'bad'); SS.audio.play('roar'); jolt(0.8); fx.flame(e.x, e.y + 8, e.z); }
          else if (e.state === 'leap') { SS.audio.play('hop', 0.9); fx.dust(e.x, e.y, e.z, 24, 0xd8b27c, 0.9); }
          break;
        case 'bonk':
          banner(e.how === 'oil' ? 'She slipped! Hit the tank!' : 'BONK! Hit the tank!', 'good'); SS.audio.play('crash', 1); SS.audio.play('daze');
          fx.burst(e.x, e.y, e.z, 60, 16); fx.debris(e.x, e.y, e.z, 0xff6fb5, 14, 0, 0, sim.height(e.x, e.z) + 0.1, 0.7); jolt(0.9);
          break;
        case 'slam': { fx.dust(e.x, e.y, e.z, 30, 0xd8b27c, 1.1); SS.audio.play('slam', Math.max(0.5, vol)); jolt(Math.max(0.35, vol)); if (car) car.squash = 0.35; break; }
        case 'spit': SS.audio.play('cannon', 0.8); fx.smoke(e.x, e.y, e.z, 0x5a5560); break;
        case 'storm': banner('RUST STORM! Get to the middle', 'bad'); SS.audio.play('storm'); break;
      }
    }

    function syncCars(dt) {
      for (const c of cars) {
        const v = c.v, m = c.model;
        m.root.position.set(v.x, v.y, v.z);
        m.root.rotation.y = v.h;
        c.squash = Math.max(0, c.squash - dt * 1.2);
        const s = Math.sin(c.squash * 40) * c.squash;
        // Betty squats down before she jumps.
        const squat = v.boss && v.brain.state === 'crouch' ? 0.8 : 1;
        m.root.scale.set((1 + s * 0.5) * m.size, (1 - s) * m.size * squat, (1 + s * 0.5) * m.size);
        const lean = v.grounded && v.alive ? SS.clamp(v.w * (v.vf || 0) * 0.0035 * v.stats.tippy, -0.14, 0.14) : 0;
        m.tilt.rotation.set(v.pitch, 0, v.roll + lean);
        // Upside down, the roof must rest on the ground, not sink through it.
        const roof = Math.max(0, -Math.cos(v.roll));
        m.tilt.position.y = 1.2 + roof * Math.max(0, m.height - 3.1) + Math.abs(Math.sin(v.roll)) * 0.3;
        SS.animateVehicle(m, dt, { speed: v.vf || 0, steer: v.input.steer, spinFront: v.t.spinF > 0, spinRear: v.t.spinR > 0, glove: v.t.glove, gloveR: v.t.gloveR, magnet: v.t.magnet > 0, time: sim.time });
        if (c.shadow) { const h = sim.height(v.x, v.z); c.shadow.position.set(v.x, h + 0.07, v.z); c.shadow.scale.setScalar(SS.clamp(1 - (v.y - h) * 0.08, 0.3, 1)); }
        c.bubble.visible = v.alive && (v.t.shield > 0 || v.t.power > 0);
        if (c.bubble.visible) c.bubble.material.color.set(v.t.shield > 0 ? 0x9fe8ff : 0xff6a5d);

        skid(c);
        // Damage you can see: panels drop off, paint scorches, smoke and then fire.
        const hp = v.hp / v.maxHp;
        const want = hp > 0.75 ? 0 : hp > 0.55 ? 1 : hp > 0.38 ? 2 : hp > 0.18 ? 3 : 4;
        while (c.lost < want) {
          const p = m.panels[c.lost++];
          p.mesh.visible = false;
          fx.debris(v.x, v.y + 1, v.z, p.color, 1, v.vx, v.vz, sim.height(v.x, v.z) + 0.1, 1);
        }
        while (c.lost > want) m.panels[--c.lost].mesh.visible = true;
        m.body.material.color.setScalar(v.alive ? 0.55 + 0.45 * Math.min(1, hp * 1.4) : 0.3);
        const ex = v.x + Math.sin(v.h) * v.stats.len * 0.3, ez = v.z + Math.cos(v.h) * v.stats.len * 0.3, ey = v.y + 2;
        if (hp < 0.6 && Math.random() < dt * (hp < 0.3 ? 22 : 8)) fx.smoke(ex, ey, ez, hp < 0.3 ? 0x2f2b33 : 0x9a96a0);
        if ((hp < 0.22 && v.alive) || (!v.alive && sim.time - v.diedAt < 8)) { if (Math.random() < dt * 26) fx.flame(ex, ey - 0.5, ez); }
        if (!v.alive && Math.random() < dt * 5) fx.smoke(v.x, v.y + 2, v.z, 0x2f2b33);

        // Dust from wheels, skid puffs and boost flames.
        const bx = v.x - Math.sin(v.h) * v.stats.len * 0.45, bz = v.z - Math.cos(v.h) * v.stats.len * 0.45;
        if (v.grounded && v.alive && v.speed > 6 && Math.random() < dt * (v.drifting ? 34 : v.speed * 0.5)) {
          const side = Math.random() < 0.5 ? -1 : 1;
          fx.dust(bx + Math.cos(v.h) * side, v.y, bz - Math.sin(v.h) * side, 1, v.drifting ? 0xe9d2a8 : 0xc99d68, v.drifting ? 0.55 : 0.32);
        }
        if ((v.t.boost > 0 || v.t.super > 0) && Math.random() < dt * 50) { fx.flame(bx, v.y + 1.1, bz); fx.smoke(bx, v.y + 1, bz, 0xbfd8ff); }
        if (v.alive !== c.alive) { c.alive = v.alive; c.plate.hidden = !v.alive; }
      }
    }

    function syncWorld(dt) {
      arena.sweepers.forEach((g, i) => { g.rotation.y = sim.sweepers[i].a; });
      const sync = (map, list, make, move) => {
        const seen = new Set();
        for (const o of list) {
          seen.add(o.id);
          let m = map.get(o.id);
          if (!m) { m = make(o); scene.add(m); map.set(o.id, m); }
          move(m, o);
        }
        for (const [id, m] of map) if (!seen.has(id)) { scene.remove(m); map.delete(id); }
      };
      sync(picks, sim.pickups, p => pickupMesh(p.kind), (m, p) => {
        m.position.set(p.x, p.y, p.z);
        m.userData.m.position.y = 1.4 + Math.sin(sim.time * 3 + p.id) * 0.25; m.userData.m.rotation.y = sim.time * 2;
        m.userData.halo.position.y = 0.12; m.userData.halo.scale.setScalar(1 + Math.sin(sim.time * 4 + p.id) * 0.1);
      });
      sync(balls, sim.balls, () => new T.Mesh(ballGeo, ballMat), (m, b) => m.position.set(b.x, b.y, b.z));
      sync(slicks, sim.slicks, () => { const m = new T.Mesh(slickGeo, slickMat); m.rotation.x = -Math.PI / 2; return m; }, (m, s) => {
        m.position.set(s.x, s.y + 0.09, s.z); m.scale.setScalar(s.r * SS.clamp((sim.time - s.born) * 4, 0.2, 1) * SS.clamp(s.life, 0, 1));
      });
      sync(waves, sim.waves, () => { const m = new T.Mesh(new T.TorusGeometry(1, 0.07, 6, 40), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; return m; }, (m, w) => {
        m.position.set(w.x, w.y + 0.5, w.z); m.scale.set(w.r, w.r, 7); m.material.opacity = 0.9 - 0.6 * w.r / w.max;
        if (Math.random() < 0.6) { const a = Math.random() * 7; fx.dust(w.x + Math.sin(a) * w.r, w.y, w.z + Math.cos(a) * w.r, 1); }
      });
      sync(tires, sim.tires, () => { const k = new SS.Kit(); k.torus(1, 0.45, 0x23242b, 0, 0, 0, 0, Math.PI / 2); k.cyl(0.5, 0.5, 0.4, 0xff6fb5, 0, 0, 0, 0, 0, Math.PI / 2); return k.bake(); }, (m, t) => {
        m.position.set(t.x, t.y, t.z); m.rotation.set(sim.time * 9, Math.atan2(t.vx, t.vz), 0, 'YXZ');
      });
      syncBoss();
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        const t = r.age / 0.45;
        if (t >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
        r.m.scale.setScalar(1 + r.size * t); r.m.material.opacity = 1 - t;
      }
      if (sim.storm) {
        if (!stormWall) {
          stormWall = new T.Mesh(new T.CylinderGeometry(1, 1, 16, 48, 1, true), new T.MeshBasicMaterial({ color: 0xd2622c, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false }));
          scene.add(stormWall);
        }
        stormWall.scale.set(sim.storm.r, 1, sim.storm.r); stormWall.position.y = 7;
        if (Math.random() < dt * 30) { const a = Math.random() * 7; fx.dust(Math.sin(a) * sim.storm.r, Math.random() * 5, Math.cos(a) * sim.storm.r, 1, 0xc4603a, 1.3); }
      }
    }

    function moveCamera(dt) {
      let f = sim.player;
      if (!f.alive && !sim.mode.dummies) {
        if (sim.time - f.diedAt > 1.8) {
          if (!M.spectate || !M.spectate.alive) M.spectate = sim.vehicles.find(v => v.alive) || f;
          f = M.spectate;
        }
      }
      const yaw = f.alive ? f.h : camYaw + dt * 0.4;
      camYaw += SS.wrap(yaw - camYaw) * (1 - Math.exp(-(f.speed > 2 ? 4 : 2) * dt));
      const dist = (M.far ? 21 : sim.boss ? 15.5 : 13) + f.stats.len * 0.3 + f.speed * 0.07, high = M.far ? 13 : sim.boss ? 7.6 : 6.6;
      const portrait = camera.aspect < 1 ? 1.3 : 1;
      P.set(f.x - Math.sin(camYaw) * dist * portrait, 0, f.z - Math.cos(camYaw) * dist * portrait);
      const lim = sim.arena.half - 0.5;
      P.x = SS.clamp(P.x, -lim, lim); P.z = SS.clamp(P.z, -lim, lim);
      P.y = Math.max(f.y * 0.6, sim.height(P.x, P.z)) + high * portrait;
      if (!camReady) { camPos.copy(P); camAim.set(f.x, f.y + 2, f.z); camReady = true; }
      camPos.lerp(P, 1 - Math.exp(-6 * dt));
      P.set(f.x + Math.sin(camYaw) * 3, f.y + 1.6, f.z + Math.cos(camYaw) * 3);
      camAim.lerp(P, 1 - Math.exp(-11 * dt));
      camera.position.copy(camPos);
      M.shake = Math.max(0, M.shake - dt * 3.2);
      const k = M.shake * M.shake * 0.7;
      camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; camera.position.z += (Math.random() - 0.5) * k;
      camera.lookAt(camAim);
      const fov = 60 + (sim.player.t.boost > 0 || sim.player.t.super > 0 ? 9 : 0);
      if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = SS.damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }
      sun.position.set(f.x + 24, 46, f.z + 16); sun.target.position.set(f.x, 0, f.z);
    }

    const map = $('minimap'), mg = map.getContext('2d');
    function hud() {
      const me = sim.player, hp = me.hp / me.maxHp;
      $('hpfill').style.width = hp * 100 + '%';
      $('hpfill').style.background = hp > 0.5 ? '#4fd16a' : hp > 0.25 ? '#ffc72e' : '#ff5d5d';
      $('hptext').textContent = Math.ceil(me.hp) + ' / ' + Math.round(me.maxHp);
      $('speed').textContent = Math.round(me.speed * 3.6);
      const alive = sim.vehicles.filter(v => v.alive).length;
      $('status').textContent = sim.mode.dummies ? 'Test Drive' : sim.boss ? 'Phase ' + sim.boss.brain.phase + ' of 3' : alive + ' left · ' + me.score.kos + ' wrecks';
      for (const [id, slot] of [['cd-front', 'front'], ['cd-rear', 'rear'], ['cd-ability', 'ability']]) {
        const part = SS.PARTS[slot][me.loadout[slot]], el = $(id);
        el.hidden = slot !== 'ability' && !part.weapon;
        if (slot === 'rear') $('t-rear').hidden = el.hidden;
        if (el.hidden) continue;
        const p = me.cd[slot] / part.cd;
        el.style.setProperty('--cd', p);
        el.classList.toggle('ready', p <= 0);
        el.lastElementChild.textContent = part.name;
      }
      const buffs = [['super', 'Nitro'], ['power', 'Power'], ['shield', 'Shield'], ['oil', 'Oiled!']].filter(b => me.t[b[0]] > 0).map(b => b[1] + ' ' + Math.ceil(me.t[b[0]]) + 's');
      $('buffs').textContent = buffs.join('   ');

      const W = map.width, k = W / (sim.arena.half * 2), at = v => (v + sim.arena.half) * k;
      mg.clearRect(0, 0, W, W);
      mg.fillStyle = 'rgba(20,24,40,.55)'; mg.fillRect(0, 0, W, W);
      // Turned so that the way the camera faces is up.
      mg.save(); mg.translate(W / 2, W / 2); mg.rotate(camYaw - Math.PI); mg.scale(0.72, 0.72); mg.translate(-W / 2, -W / 2);
      const X = x => W - at(x), Z = z => W - at(z);
      mg.strokeStyle = '#d9a13b'; mg.lineWidth = 3; mg.strokeRect(0, 0, W, W);
      mg.fillStyle = '#8a6a4a';
      for (const c of sim.arena.circles) { mg.beginPath(); mg.arc(at(c.x), at(c.z), c.r * k, 0, 7); mg.fill(); }
      if (sim.storm) { mg.strokeStyle = '#ff7a3a'; mg.beginPath(); mg.arc(at(0), at(0), sim.storm.r * k, 0, 7); mg.stroke(); }
      for (const p of sim.pickups) { mg.fillStyle = PICK[p.kind][0]; mg.fillRect(at(p.x) - 2, at(p.z) - 2, 4, 4); }
      for (const v of sim.vehicles) {
        mg.fillStyle = v.isPlayer ? '#fff' : v.alive ? '#ff5d5d' : '#666';
        mg.beginPath(); mg.arc(at(v.x), at(v.z), v.isPlayer ? 5 : v.boss ? 9 : 4, 0, 7); mg.fill();
      }
      mg.restore();

      const rect = plates.getBoundingClientRect();
      for (const c of cars) {
        if (!c.v.alive || c.v.isPlayer || c.v.boss) { c.plate.style.display = 'none'; continue; }
        P.set(c.v.x, c.v.y + c.model.height + 0.4, c.v.z).project(camera);
        const far = Math.hypot(c.v.x - camPos.x, c.v.z - camPos.z);
        if (P.z > 1 || Math.abs(P.x) > 1.1 || Math.abs(P.y) > 1.1 || far > 62) { c.plate.style.display = 'none'; continue; }
        c.plate.style.display = '';
        c.plate.style.transform = `translate(-50%,-100%) translate(${(P.x + 1) / 2 * rect.width}px, ${(1 - P.y) / 2 * rect.height}px)`;
        c.bar.style.width = c.v.hp / c.v.maxHp * 100 + '%';
      }
    }

    M.update = (dt, input) => {
      if (M.paused) return;
      if (slow > 0) { slow -= dt; dt *= 0.3; }   // a beat of slow motion on your wrecks
      if (M.countdown > 0) {
        M.countdown -= dt;
        const n = Math.ceil(M.countdown);
        if (n !== lastCount && n <= 3 && n > 0) { banner(String(n), 'count'); SS.audio.play('count'); lastCount = n; }
        if (M.countdown <= 0) { banner('SMASH!', 'count'); SS.audio.play('go'); }
      }
      const me = sim.player;
      if (input) Object.assign(me.input, input);
      if (hitstop > 0) { hitstop -= dt; }
      else if (M.countdown <= 0) {
        acc = Math.min(acc + dt, STEP * 5);
        while (acc >= STEP) {
          acc -= STEP;
          sim.step(STEP);
          for (const e of sim.events) event(e);
          sim.events.length = 0;
        }
      }
      syncCars(dt);
      syncWorld(dt);
      moveCamera(dt);
      fx.update(dt);
      hud();
      SS.audio.engine(me.alive ? SS.clamp(me.speed / me.stats.top, 0, 1.4) : null, me.input.throttle);
      if (!M.over && (sim.over || (!me.alive && !sim.mode.dummies))) {
        M.overT += dt;
        if (M.overT > (sim.over ? 2.4 : 2.8)) M.finish();
        else if (M.overT < dt * 1.5 && sim.over && me.alive) { banner(sim.boss ? 'BETTY IS BUSTED!' : 'LAST HEAP ROLLING!', 'good'); SS.audio.play('win'); fx.confetti(me.x, me.y, me.z); }
      }
      if (M.over && sim.player.alive && Math.random() < dt * 2) fx.confetti(sim.player.x, sim.player.y, sim.player.z, 30);
    };

    /* Settle up: called when the derby ends or the player is wrecked. */
    M.finish = () => {
      if (M.over) return;
      M.over = true;
      // Clear the driving display so it does not clutter the results.
      $('hud').classList.add('done'); $('floaters').textContent = ''; $('banner').className = ''; $('hurt').classList.remove('on'); $('hitdirs').textContent = '';
      const me = sim.player;
      const won = me.alive && sim.vehicles.filter(v => v.alive).length === 1;
      SS.audio.engine(null);
      opts.onEnd({
        mode: opts.mode, boss: sim.mode.boss, difficulty: opts.difficulty, won, place: sim.place(me), kos: me.score.kos, damage: me.score.dealt,
        scrap: me.score.scrap, props: me.score.props, bigHit: me.score.bigHit, airMax: me.score.airMax, chassis: me.loadout.chassis, time: sim.time,
      });
    };

    M.dispose = () => {
      plates.textContent = ''; $('floaters').textContent = ''; $('feed').textContent = ''; $('hitdirs').textContent = ''; $('banner').className = '';
      SS.audio.engine(null);
      // Shared shapes are simply sent to the graphics card again next time they are drawn.
      scene.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); }
      });
      sun.dispose();
    };
    return M;
  };
})();
