import { CLASSES, GEAR, SLOTS } from '../data';
import { SAVE_VERSION, type GameState } from '../core/state';

export const SLOT_IDS = ['auto', 'slot1', 'slot2', 'slot3'] as const;
export type SlotId = (typeof SLOT_IDS)[number];
interface Envelope { format: 'lofk-save'; version: number; checksum: string; data: string }
export type SlotInfo = { id: SlotId; state: GameState | null; error?: string; restored?: boolean };

const DB = 'lofk', STORE = 'saves';
const memory = new Map<string, string>(); // last resort when the browser blocks storage
export let storageNote = '';

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((ok, no) => { const t = db.transaction(STORE, mode), r = f(t.objectStore(STORE)); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { db.close(); }
}
async function read(k: string): Promise<string | undefined> { try { return (await run('readonly', (s) => s.get(k))) as string | undefined; } catch { try { return localStorage.getItem(`lofk-${k}`) ?? memory.get(k); } catch { return memory.get(k); } } }
async function write(k: string, v: string) {
  try { await run('readwrite', (s) => s.put(v, k)); } catch {
    try { localStorage.setItem(`lofk-${k}`, v); } catch { memory.set(k, v); storageNote = 'This browser is blocking storage, so progress lasts only until the page closes. Export a save file to keep it.'; }
  }
}
async function drop(k: string) { memory.delete(k); try { await run('readwrite', (s) => s.delete(k)); } catch { try { localStorage.removeItem(`lofk-${k}`); } catch { /* nothing stored */ } } }

const checksum = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16); };
export function encode(s: GameState): string { const data = JSON.stringify(s); return JSON.stringify({ format: 'lofk-save', version: s.version, checksum: checksum(data), data } satisfies Envelope); }
/** Reads a save of any age. Throws a readable error when the file is damaged or from a newer build. */
export function decode(text: string): GameState {
  let e: Envelope;
  try { e = JSON.parse(text); } catch { throw new Error('This file is damaged or is not a save file.'); }
  if (e?.format !== 'lofk-save' || typeof e.data !== 'string') throw new Error('This is not a Legends of the Fallen Kingdom save file.');
  if (checksum(e.data) !== e.checksum) throw new Error('This save is damaged: its contents do not match its checksum.');
  if (e.version > SAVE_VERSION) throw new Error('This save comes from a newer version of the game. Reload the page to update.');
  return migrate(JSON.parse(e.data));
}

/** Each entry upgrades a save from that version to the next. Never remove one: old saves pass through all of them. */
const MIGRATIONS: Record<number, (s: any) => void> = {
  1: (s) => { s.auto ??= false; s.seen ??= {}; s.kills ??= {}; s.stones ??= ['village']; for (const c of s.party) c.row ??= CLASSES[c.cls as keyof typeof CLASSES]?.row ?? 'front'; },
};
export function migrate(s: any): GameState {
  if (!s || !Array.isArray(s.party) || !s.party.length || typeof s.map !== 'string') throw new Error('This save is missing its party or location.');
  for (let v = s.version ?? 1; v < SAVE_VERSION; v++) { MIGRATIONS[v]?.(s); s.version = v + 1; }
  // Items removed in a later build are dropped instead of crashing the menus.
  s.gear = (s.gear ?? []).filter((i: any) => i && GEAR[i.base]);
  for (const c of s.party) { if (!(c.cls in CLASSES)) throw new Error(`Unknown class "${c.cls}" in this save.`); for (const k of SLOTS) if (!c.gear[k] || !GEAR[c.gear[k].base]) c.gear[k] = null; }
  return s as GameState;
}

/** Writes a slot, keeping the previous version as a backup in case this write is interrupted. */
export async function saveSlot(id: SlotId, s: GameState) {
  s.savedAt = Date.now();
  const old = await read(id);
  if (old) await write(`${id}.bak`, old);
  await write(id, encode(s));
}
export async function loadSlot(id: SlotId): Promise<SlotInfo> {
  const main = await read(id);
  if (!main) return { id, state: null };
  try { return { id, state: decode(main) }; } catch (err) {
    const bak = await read(`${id}.bak`);
    if (bak) try { return { id, state: decode(bak), restored: true }; } catch { /* both copies are damaged */ }
    return { id, state: null, error: (err as Error).message };
  }
}
export const listSlots = () => Promise.all(SLOT_IDS.map(loadSlot));
export async function deleteSlot(id: SlotId) { await drop(id); await drop(`${id}.bak`); }
export function exportSave(s: GameState) {
  const url = URL.createObjectURL(new Blob([encode(s)], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = `fallen-kingdom-${s.party[0].name.replace(/[^\p{L}\d]+/gu, '-').toLowerCase() || 'save'}-lv${s.party[0].level}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function importSave(): Promise<GameState | null> {
  return new Promise((ok, no) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.oncancel = () => ok(null); i.onchange = async () => { try { ok(i.files?.[0] ? decode(await i.files[0].text()) : null); } catch (e) { no(e); } }; i.click(); });
}
