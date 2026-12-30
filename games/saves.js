// Saved games, for players with an account. Everything here works on this browser only: it packs a game's
// save into text, puts one back, or clears it. arcade.js moves the text to and from the account.
//
// Each game in games.js says what to `keep`:
//   ['key', ...]          localStorage keys
//   { godot: 'Name' }     the save files of a Godot game, in the folder with its project name
//   { fallen: true }      the save slots of Legends of the Fallen Kingdom
// and may `scrub` what must not leave the browser, such as a name the player typed.
const Saves = (() => {
  const wait = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
  // Opens a database a game made. With `make` it is created just as the game would, otherwise a missing one gives null.
  function open(name, version, make) {
    return new Promise((ok, no) => {
      const q = make ? indexedDB.open(name, version) : indexedDB.open(name);
      q.onupgradeneeded = () => { if (make) make(q.result); else q.transaction.abort(); };
      q.onsuccess = () => ok(q.result);
      q.onerror = e => { if (make) no(q.error); else { e.preventDefault(); ok(null); } };
    });
  }
  async function using(db, store, mode, run) {
    if (!db) return null;
    try {
      if (!db.objectStoreNames.contains(store)) return null;
      const t = db.transaction(store, mode), end = done(t);
      end.catch(() => {});
      const out = await run(t.objectStore(store));
      await end;
      return out;
    } finally { db.close(); }
  }

  // ---------- Godot: files kept by Emscripten's IDBFS ----------
  const ROOT = '/userfs/godot/app_userdata/', FILES = 'FILE_DATA';
  const isSave = f => /^save[\w.-]*$/.test(f) && !/\.(tmp|corrupt)$/.test(f);
  const makeGodot = db => db.createObjectStore(FILES).createIndex('timestamp', 'timestamp', { unique: false });
  const toText = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
  const toBytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const within = dir => IDBKeyRange.bound(dir + '/', dir + '/\uffff');
  const godot = {
    async read(name) {
      const dir = ROOT + name, out = {};
      await using(await open('/userfs'), FILES, 'readonly', async st => {
        const [keys, all] = await Promise.all([wait(st.getAllKeys(within(dir))), wait(st.getAll(within(dir)))]);
        keys.forEach((k, i) => { const f = k.slice(dir.length + 1); if (isSave(f) && all[i].contents) out[f] = toText(new Uint8Array(all[i].contents)); });
      });
      return out;
    },
    async write(name, files) {
      const dir = ROOT + name, now = new Date(), any = Object.keys(files).length;
      await using(any ? await open('/userfs', 21, makeGodot) : await open('/userfs'), FILES, 'readwrite', async st => {
        const keys = await wait(st.getAllKeys());
        for (const k of keys) if (k.startsWith(dir + '/') && isSave(k.slice(dir.length + 1))) st.delete(k);
        if (!any) return;
        // The engine needs every folder on the way listed too.
        for (const d of ['/userfs/godot', ROOT.slice(0, -1), dir]) if (!keys.includes(d)) st.put({ timestamp: now, mode: 0o40777 }, d);
        for (const f in files) if (isSave(f)) st.put({ timestamp: now, mode: 0o100666, contents: toBytes(files[f]) }, dir + '/' + f);
      });
    },
  };

  // ---------- Legends of the Fallen Kingdom ----------
  const SLOTS = ['auto', 'slot1', 'slot2', 'slot3'];
  const fallen = {
    async read() {
      const out = {};
      await using(await open('lofk'), 'saves', 'readonly', async st => {
        const all = await Promise.all(SLOTS.map(k => wait(st.get(k))));
        SLOTS.forEach((k, i) => { if (typeof all[i] === 'string') out[k] = all[i]; });
      });
      return out;
    },
    async write(_, slots) {
      const any = Object.keys(slots).length;
      await using(any ? await open('lofk', 1, db => db.createObjectStore('saves')) : await open('lofk'), 'saves', 'readwrite', async st => {
        for (const k of SLOTS) {
          if (typeof slots[k] === 'string') st.put(slots[k], k); else st.delete(k);
          st.delete(k + '.bak');   // the game's own spare copy, which belongs to the save being replaced
        }
      });
    },
  };

  const local = {
    async read(keys) { const out = {}; for (const k of keys) { const v = localStorage.getItem(k); if (v !== null) out[k] = v; } return out; },
    async write(keys, vals) { for (const k of keys) if (typeof vals[k] === 'string') localStorage.setItem(k, vals[k]); else localStorage.removeItem(k); },
  };
  const how = g => Array.isArray(g.keep) ? [local, g.keep] : g.keep.godot ? [godot, g.keep.godot] : [fallen, true];

  return {
    // The game's save as text, always the same text for the same save. '' when there is none.
    async pack(g) {
      const [kind, what] = how(g), got = await kind.read(what);
      if (g.scrub) g.scrub(got);
      const keys = Object.keys(got).sort();
      return keys.length ? JSON.stringify(keys.map(k => [k, got[k]])) : '';
    },
    async put(g, text) { const [kind, what] = how(g); await kind.write(what, Object.fromEntries(JSON.parse(text))); },
    async clear(g) { const [kind, what] = how(g); await kind.write(what, {}); },
    // A short fingerprint, to notice that a save changed.
    print(text) {
      let a = 0xdeadbeef, b = 0x41c6ce57;
      for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
      a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
      b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
      return (b >>> 0).toString(36) + (a >>> 0).toString(36);
    },
  };
})();
