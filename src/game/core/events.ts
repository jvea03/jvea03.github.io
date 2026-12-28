type Handler = (...a: any[]) => void;
const map = new Map<string, Set<Handler>>();
/** Minimal event bus that connects game systems without importing each other. */
export const bus = {
  on(name: string, f: Handler) { (map.get(name) ?? map.set(name, new Set()).get(name)!).add(f); return () => { map.get(name)?.delete(f); }; },
  emit(name: string, ...a: unknown[]) { for (const f of [...(map.get(name) ?? [])]) f(...a); },
};
