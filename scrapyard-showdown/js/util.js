/* Shared helpers. Everything hangs off the global SS so the game runs from a plain folder
   (double-click index.html) with no build step, and the simulation files also load in Node. */
(function (root) {
  const SS = root.SS = root.SS || {};
  SS.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SS.lerp = (a, b, t) => a + (b - a) * t;
  SS.damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  SS.wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  /* Plain square roots: Math.hypot is many times slower and this runs thousands of times a second. */
  SS.hyp = (x, z) => Math.sqrt(x * x + z * z);
  SS.dist = (x1, z1, x2, z2) => Math.sqrt((x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1));
  /* Small seeded random so a match or an arena layout can be replayed in tests. */
  SS.rng = seed => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  SS.store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* private mode */ } },
  };
})(typeof window !== 'undefined' ? window : globalThis);
