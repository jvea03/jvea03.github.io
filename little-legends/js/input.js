/* Keyboard, a floating touch joystick, and game controllers, all boiled down to one move vector. */
(function () {
  const keys = new Set();
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  let knob, base, padHeld = {};

  function release() { stick.id = null; stick.x = stick.y = 0; if (base) base.hidden = true; }

  LL.input = {
    onKey: null,
    init(canvas) {
      addEventListener('keydown', e => {
        if (MOVE[e.code]) { keys.add(e.code); if (e.target === document.body) e.preventDefault(); }
        if (!e.repeat && LL.input.onKey) LL.input.onKey(e);
      });
      addEventListener('keyup', e => keys.delete(e.code));
      addEventListener('blur', () => { keys.clear(); release(); });

      base = document.createElement('div'); knob = document.createElement('div');
      base.style.cssText = 'position:fixed;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:3px solid #fff8;background:#1b143055;pointer-events:none;z-index:3';
      knob.style.cssText = 'position:absolute;left:30px;top:30px;width:44px;height:44px;border-radius:50%;background:#fffc;border:3px solid #1b1430';
      base.hidden = true; base.append(knob); document.body.append(base);

      canvas.addEventListener('pointerdown', e => {
        if (stick.id !== null) return;
        stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
        base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.hidden = false;
        knob.style.transform = '';
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      });
      canvas.addEventListener('pointermove', e => {
        if (e.pointerId !== stick.id) return;
        let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
        const d = Math.hypot(dx, dy), max = 46;
        if (d > max) { // drag the base along so reversing direction is instant
          stick.ox += dx * (1 - max / d); stick.oy += dy * (1 - max / d);
          dx *= max / d; dy *= max / d;
          base.style.left = stick.ox + 'px'; base.style.top = stick.oy + 'px';
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const dead = 6, k = d < dead ? 0 : Math.min(1, (Math.min(d, max) - dead) / 22) / Math.min(d, max);
        stick.x = dx * k; stick.y = dy * k;
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, e => { if (e.pointerId === stick.id) release(); });
      canvas.addEventListener('contextmenu', e => e.preventDefault());
    },
    clear() { keys.clear(); release(); },
    move() {
      let x = stick.x, y = stick.y;
      for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; }
      const pad = navigator.getGamepads && Array.from(navigator.getGamepads()).find(g => g);
      if (pad) {
        const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
        if (Math.hypot(ax, ay) > 0.2) { x += ax; y += ay; }
        const b = i => pad.buttons[i] && pad.buttons[i].pressed;
        x += (b(15) ? 1 : 0) - (b(14) ? 1 : 0); y += (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      }
      return { x, y };
    },
    /* controller buttons act like keys: A fuses, Start pauses */
    pollPad() {
      const pad = navigator.getGamepads && Array.from(navigator.getGamepads()).find(g => g);
      if (!pad) return;
      for (const [i, code] of [[0, 'Space'], [9, 'Escape']]) {
        const down = !!(pad.buttons[i] && pad.buttons[i].pressed);
        if (down && !padHeld[i] && LL.input.onKey) LL.input.onKey({ code, preventDefault() {} });
        padHeld[i] = down;
      }
    },
  };
})();
