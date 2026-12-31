// Keyboard, touch and gamepads, all turned into the same ten buttons the fight understands.
(function (root) {
  const B = root.FTB = root.FTB || {};
  const KEYS = [
    { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyJ: 'light', KeyK: 'heavy', KeyL: 'special', Space: 'grab', ShiftLeft: 'block', KeyI: 'block', KeyU: 'ult' },
    { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Comma: 'light', Period: 'heavy', Slash: 'special', Quote: 'grab', ShiftRight: 'block', Enter: 'ult', Numpad1: 'light', Numpad2: 'heavy', Numpad3: 'special', Numpad0: 'grab', Numpad4: 'block', Numpad5: 'ult' }
  ];
  const PADMAP = { 2: 'light', 3: 'heavy', 1: 'special', 0: 'grab', 4: 'block', 6: 'block', 5: 'ult', 7: 'ult', 12: 'u', 13: 'd', 14: 'l', 15: 'r' };
  // Which key does what can be changed (Controls & sound) and is saved with everything else.
  const FIRST = { keys: KEYS.map(k => Object.assign({}, k)), pad: Object.assign({}, PADMAP) }, PADBTN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], PSBTN = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'];
  const CODES = { Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Enter: 'Enter', Comma: ',', Period: '.', Slash: '/', Quote: "'", Semicolon: ';', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Tab: 'Tab', CapsLock: 'Caps', Backspace: 'Backspace', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', NumpadEnter: 'Num Enter', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .' };
  const codeName = c => CODES[c] || (/^Key/.test(c) ? c.slice(3) : /^Digit/.test(c) ? c.slice(5) : /^Numpad/.test(c) ? 'Num ' + c.slice(6) : c), keysFor = (n, a) => Object.keys(KEYS[n]).filter(c => KEYS[n][c] === a);
  const label = (p, a) => p < 2 ? keysFor(p, a).map(codeName).join(' or ') || 'none' : Object.keys(PADMAP).filter(i => PADMAP[i] === a).map(i => (last === 'ps' ? PSBTN : PADBTN)[i] || i).join(' or ') || 'none';
  const same = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
  function names() { for (const [n, t] of [[0, NAMES.keys], [1, NAMES.keys2]]) { for (const a of BTN) t[a] = label(n, a).replace(/Num /g, ''); t.move = (keysFor(n, 'l').map(codeName)[0] || '?') + ' ' + (keysFor(n, 'r').map(codeName)[0] || '?'); t.jump = label(n, 'u'); t.crouch = label(n, 'd'); } for (const [t, list] of [[NAMES.xbox, PADBTN], [NAMES.ps, PSBTN]]) for (const a of BTN) t[a] = Object.keys(PADMAP).filter(i => PADMAP[i] === a).map(i => list[i] || i)[0] || 'none'; }
  const BTN = ['light', 'heavy', 'special', 'grab', 'block', 'ult'], ALL = ['l', 'r', 'u', 'd', ...BTN]; let catching = null;
  function bind(p, a, v) { if (p < 2) { for (const n of [0, 1]) delete KEYS[n][v]; for (const c of keysFor(p, a)) delete KEYS[p][c]; KEYS[p][v] = a; } else { for (const i in PADMAP) if (PADMAP[i] === a) delete PADMAP[i]; PADMAP[v] = a; } names(); }
  const saved = () => ({ keys: KEYS.every((k, i) => same(k, FIRST.keys[i])) ? null : KEYS.map(k => Object.assign({}, k)), pad: same(PADMAP, FIRST.pad) ? null : Object.assign({}, PADMAP) });
  function swap(o, src) { for (const k in o) delete o[k]; for (const k in src) if (ALL.includes(src[k])) o[k] = src[k]; }
  function load(s) { if (Array.isArray(s.keys) && s.keys.length === 2 && s.keys.every(k => k && typeof k === 'object')) KEYS.forEach((k, i) => swap(k, s.keys[i])); if (s.pad && typeof s.pad === 'object') swap(PADMAP, s.pad); names(); }
  function reset() { KEYS.forEach((k, i) => swap(k, FIRST.keys[i])); swap(PADMAP, FIRST.pad); names(); }
  // Waits for the next key (or controller button) instead of using it. Escape gives up.
  function capture(p, cb) { if (catching) { const c = catching; catching = null; c.cb(null); } catching = { p, cb }; }
  const caught = v => { const c = catching; catching = null; c.cb(v); };
  const held = new Set(), touch = B.blank(), DEAD = .38, listeners = { menu: [], pad: [] };
  let playing = false, two = false, last = 'keys', prevPad = {}, repeat = 0;
  const NAMES = {
    keys: { light: 'J', heavy: 'K', special: 'L', grab: 'Space', block: 'Shift or I', ult: 'U', move: 'A D', jump: 'W', crouch: 'S', pause: 'Esc' },
    keys2: { light: ', or 1', heavy: '. or 2', special: '/ or 3', grab: "' or 0", block: 'Right Shift or 4', ult: 'Enter or 5', move: '← →', jump: '↑', crouch: '↓', pause: 'Esc' },
    xbox: { light: 'X', heavy: 'Y', special: 'B', grab: 'A', block: 'LB', ult: 'RB', move: 'Stick', jump: 'Up', crouch: 'Down', pause: 'Menu' },
    ps: { light: '□', heavy: '△', special: '○', grab: '✕', block: 'L1', ult: 'R1', move: 'Stick', jump: 'Up', crouch: 'Down', pause: 'Options' },
    touch: { light: 'Light', heavy: 'Heavy', special: 'Special', grab: 'Slam', block: 'Block', ult: '★', move: 'Slide', jump: 'Slide up', crouch: 'Slide down', pause: 'Ⅱ' }
  };
  const pads = () => { try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(p => p && p.connected); } catch (e) { return []; } };
  const kind = p => !/xbox|xinput|045e/i.test(p.id) && /054c|playstation|dualsense|dualshock|wireless controller/i.test(p.id) ? 'ps' : 'xbox';
  function readPad(p) {
    const o = B.blank(), b = p.buttons, x = p.axes[0] || 0, y = p.axes[1] || 0;
    for (const i in PADMAP) if (b[i] && (b[i].pressed || b[i].value > .5)) o[PADMAP[i]] = 1;
    if (p.mapping !== 'standard' && p.axes.length > 9 && Math.abs(p.axes[9]) <= 1.01) { const h = Math.round((p.axes[9] + 1) * 3.5); if (h === 7 || h < 2) o.u = 1; if (h > 0 && h < 4) o.r = 1; if (h > 2 && h < 6) o.d = 1; if (h > 4 && h < 8) o.l = 1; }      // up is -1, then clockwise
    if (x < -DEAD) o.l = 1; if (x > DEAD) o.r = 1; if (y < -.6) o.u = 1; if (y > .5) o.d = 1; if (o.l && o.r) o.l = o.r = 0; return o;
  }
  const merge = (a, b) => { for (const k in b) if (b[k]) a[k] = 1; return a; };
  function keys(n) { const o = B.blank(); for (const c of held) { if (n && !two && c === 'Enter') continue; const k = KEYS[n][c]; if (k) o[k] = 1; } return o; }
  // One player: every device drives player 1. Two players: two pads take a side each; a lone pad is player 2.
  function read(i) {
    const list = pads();
    if (!two) { if (i) return B.blank(); const o = merge(merge(keys(0), touch), keys(1)); list.forEach(p => merge(o, readPad(p))); return o; }
    const o = keys(i), p = list.length > 1 ? list[i] : i === 1 ? list[0] : null; return p ? merge(o, readPad(p)) : o;
  }
  function owner(i) { const l = pads(); return two ? (l.length > 1 ? l[i] : i === 1 ? l[0] : null) : i ? null : l[0]; }
  const tell = (n, v, who) => listeners[n].map(f => f(v, who || 0)).some(Boolean);

  addEventListener('keydown', e => {
    if (catching) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') caught(null); else if (catching.p < 2 && !/^(F\d+|Meta|OS|KeyP$|PrintScreen|ContextMenu)/.test(e.code)) caught(e.code); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; const used = KEYS[0][e.code] || KEYS[1][e.code]; if (last !== 'keys') { last = 'keys'; tell('pad'); }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) tell('menu', 'pause'); e.preventDefault(); return; }
    if (playing) { if (used) { held.add(e.code); e.preventDefault(); } return; }
    const d = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }[e.code]; if (d) { tell('menu', d, /^Arrow/.test(e.code) ? 1 : 0); e.preventDefault(); } else if (e.code === 'KeyJ' && !e.repeat) tell('menu', 'ok'); else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && tell('menu', e.repeat ? 'held' : 'enter', e.code === 'Space' ? 0 : 1)) e.preventDefault(); else if (e.code === 'Backspace' && !e.repeat) tell('menu', 'back', 1); else if (e.code === 'KeyK' && !e.repeat) tell('menu', 'back');
  }, true);
  addEventListener('keyup', e => { held.delete(e.code); });
  const drop = () => { held.clear(); for (const k in touch) touch[k] = 0; }; addEventListener('blur', drop);
  addEventListener('gamepadconnected', e => { last = kind(e.gamepad); tell('pad', { on: true, pad: e.gamepad }); });
  addEventListener('gamepaddisconnected', e => { tell('pad', { on: false, pad: e.gamepad }); if (!pads().length) last = 'keys'; });

  // Called once per drawn frame: menu moves and the pause button from any pad.
  function poll() {
    const list = pads(); for (const p of list) {
      const o = readPad(p), was = prevPad[p.index] || B.blank(), start = p.buttons[9] && p.buttons[9].pressed; const a = p.buttons[0] && p.buttons[0].pressed, z = p.buttons[1] && p.buttons[1].pressed, who = list.length > 1 ? list.indexOf(p) : 1; let any = start; if (catching && catching.p === 2) { const i = p.buttons.findIndex((b, i) => i < 12 && i !== 9 && (b.pressed || b.value > .5)); if (i >= 0 && !was.any) { caught(i); prevPad[p.index] = Object.assign(o, { any: 1, a: 1, z: 1, start }); continue; } o.any = i >= 0; prevPad[p.index] = Object.assign(o, { a, z, start }); continue; } for (const k in o) if (o[k]) any = 1; if (any && last !== kind(p)) { last = kind(p); tell('pad'); }
      if (start && !was.start) tell('menu', 'pause');
      if (!playing) { const dir = ['u', 'd', 'l', 'r'].find(k => o[k]); if (dir) { if (!was[dir] || ++repeat > 22) { tell('menu', dir, who); repeat = was[dir] ? 16 : 0; } } if (a && !was.a) tell('menu', 'ok', who); if (z && !was.z) tell('menu', 'back', who); }
      o.start = start; o.a = a; o.z = z; prevPad[p.index] = o;
    }
  }
  function rumble(i, strong, ms) { const p = owner(i); if (!B.save.vibrate) return; try { if (p && last !== 'keys' && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .7 }).catch(() => {}); else if (i === 0 && last === 'touch' && navigator.vibrate) navigator.vibrate(Math.min(40, ms * .3)); } catch (e) { /* not supported: fine */ } }

  function bindTouch(el) {      // el: the overlay holding .stick and the [data-b] buttons
    const stick = el.querySelector('.stick'), knob = stick.querySelector('i'); let sid = null, cx = 0, cy = 0; const on = new Map();
    const seen = () => { if (last !== 'touch') { last = 'touch'; tell('pad'); } };
    const steer = e => { const r = stick.offsetWidth / 2, dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy) || 1, k = Math.min(1, r * .75 / l); knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; touch.l = dx < -r * .26 ? 1 : 0; touch.r = dx > r * .26 ? 1 : 0; touch.u = dy < -r * .5 ? 1 : 0; touch.d = dy > r * .46 ? 1 : 0; };
    const zone = el.querySelector('.zone');
    zone.addEventListener('pointerdown', e => { if (sid !== null) return; seen(); sid = e.pointerId; zone.setPointerCapture(sid); const b = stick.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; steer(e); e.preventDefault(); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === sid) steer(e); });
    const up = e => { if (e.pointerId !== sid) return; sid = null; touch.l = touch.r = touch.u = touch.d = 0; knob.style.transform = ''; }; zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    el.querySelectorAll('[data-b]').forEach(b => { const off = e => { if (on.get(e.pointerId) !== b) return; on.delete(e.pointerId); touch[b.dataset.b] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { seen(); on.set(e.pointerId, b); touch[b.dataset.b] = 1; b.classList.add('on'); b.setPointerCapture(e.pointerId); e.preventDefault(); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  names();
  B.input = { capture, bind, label, saved, load, reset, read, poll, rumble, bindTouch, drop, pads, kind, owner, NAMES, on: (n, f) => listeners[n].push(f), mode(p, t) { playing = p; two = t; drop(); }, get last() { return last; } };
})(window);
