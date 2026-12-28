/* Keyboard, touch joystick and gamepad, all merged into one control state. */
(function () {
  const SS = window.SS;
  const keys = new Set(), stick = { id: null, x: 0, y: 0 }, held = { fire: false, rear: false, brake: false, ability: false };
  let onKey = () => {};
  // A tap shorter than one frame still counts: it is remembered until the game has had a chance to see it.
  const taps = {};
  const tap = name => { taps[name] = performance.now(); };
  const tapped = name => {
    if (!taps[name]) return false;
    if (performance.now() - taps[name] > 50) taps[name] = 0;
    return true;
  };
  const TAP_KEYS = { KeyE: 'fire', KeyQ: 'rear', ShiftLeft: 'ability', ShiftRight: 'ability' };

  const GAME_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (GAME_KEYS.includes(e.code) && SS.input.active) e.preventDefault();
    if (!e.repeat) { onKey(e.code); if (TAP_KEYS[e.code]) tap(TAP_KEYS[e.code]); }
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const down = (...codes) => codes.some(c => keys.has(c));

  function setupTouch() {
    const zone = document.getElementById('stickzone'), base = document.getElementById('stick'), knob = base.firstElementChild;
    let ox = 0, oy = 0;
    const R = 55;
    const move = e => {
      if (e.pointerId !== stick.id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      stick.x = dx / R; stick.y = -dy / R;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const end = e => {
      if (e.pointerId !== stick.id) return;
      stick.id = null; stick.x = stick.y = 0;
      knob.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = '';
    };
    zone.addEventListener('pointerdown', e => {
      e.preventDefault();
      stick.id = e.pointerId; ox = e.clientX; oy = e.clientY;
      const box = zone.getBoundingClientRect();
      base.style.left = ox - box.left + 'px'; base.style.top = oy - box.top + 'px'; base.classList.add('on');
      try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    });
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    // The attack buttons work with a finger or the mouse.
    for (const [id, name] of [['t-fire', 'fire'], ['t-rear', 'rear'], ['t-brake', 'brake'], ['t-ability', 'ability']]) {
      const b = document.getElementById(id);
      const set = v => e => { e.preventDefault(); held[name] = v; b.classList.toggle('down', v); };
      b.addEventListener('pointerdown', e => { set(true)(e); tap(name); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, set(false));
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
  }

  let padPause = false;
  function read() {
    const out = { steer: 0, throttle: 0, brake: false, fire: false, fireRear: false, ability: false };
    if (down('KeyA', 'ArrowLeft')) out.steer -= 1;
    if (down('KeyD', 'ArrowRight')) out.steer += 1;
    if (down('KeyW', 'ArrowUp')) out.throttle += 1;
    if (down('KeyS', 'ArrowDown')) out.throttle -= 1;
    out.brake = down('Space') || held.brake;
    out.fire = tapped('fire') || down('KeyE') || held.fire;
    out.fireRear = tapped('rear') || down('KeyQ') || held.rear;
    out.ability = tapped('ability') || down('ShiftLeft', 'ShiftRight') || held.ability;
    if (stick.id !== null) {
      const { x, y } = stick;
      if (Math.abs(x) > 0.12) out.steer = SS.clamp(x * 1.25, -1, 1);
      // Push up to go, pull down to reverse, hold sideways to turn while creeping forward.
      out.throttle = y > 0.15 ? Math.min(1, y * 1.5) : y < -0.45 ? -1 : Math.abs(x) > 0.35 ? 0.5 : 0;
    }
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected);
    if (pad) {
      const b = i => (pad.buttons[i] ? pad.buttons[i].value : 0);
      if (Math.abs(pad.axes[0]) > 0.15) out.steer = SS.clamp(pad.axes[0] * 1.15, -1, 1);
      const th = b(7) - b(6);
      if (Math.abs(th) > 0.05) out.throttle = th;
      out.brake = out.brake || b(1) > 0.5;
      out.fire = out.fire || b(2) > 0.5 || b(5) > 0.5;
      out.fireRear = out.fireRear || b(3) > 0.5;
      out.ability = out.ability || b(0) > 0.5 || b(4) > 0.5;
      if (b(9) > 0.5 && !padPause) onKey('Escape');
      padPause = b(9) > 0.5;
    }
    return out;
  }

  SS.input = {
    active: false, read, setupTouch,
    onKey: f => { onKey = f; },
    clear() { keys.clear(); for (const k in taps) taps[k] = 0; held.fire = held.rear = held.brake = held.ability = false; stick.id = null; stick.x = stick.y = 0; },
  };
})();
