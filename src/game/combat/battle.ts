import { ENEMIES, GEAR, GOODS, SKILLS, STATUS, type Element, type EnemyDef, type StatusId, type Target } from '../data';
import { derive, type Char } from '../classes/character';
import { rankChance, rankPower } from '../skills/skills';
import { clamp, int, pick, weighted, type Rng } from '../core/rng';

/** Pure turn-based battle rules. No drawing here: every action returns events that the battle scene plays back. */
export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTY: Record<Difficulty, { hp: number; dmg: number; xp: number; gold: number; name: string }> = {
  easy: { hp: 0.8, dmg: 0.7, xp: 1.15, gold: 1.1, name: 'Easy' }, normal: { hp: 1, dmg: 1, xp: 1, gold: 1, name: 'Normal' }, hard: { hp: 1.2, dmg: 1.18, xp: 1.1, gold: 1.15, name: 'Hard' },
};
export interface Unit {
  id: string; side: 'party' | 'foe'; name: string; level: number; hp: number; maxHp: number; mp: number; maxMp: number;
  atk: number; mag: number; heal: number; pdef: number; mdef: number; spd: number; crit: number; eva: number; hit: number;
  res: Record<string, number>; immune: StatusId[]; row: 'front' | 'back'; ranged: boolean; element?: Element; undead?: boolean;
  status: Map<StatusId, { turns: number; power: number }>; defending: boolean; skills: Record<string, number>; char?: Char; def?: EnemyDef; key: string;
}
export type Action = { type: 'skill'; id: string; target?: Unit } | { type: 'item'; id: string; target?: Unit } | { type: 'defend' } | { type: 'escape' };
export type Ev =
  | { t: 'msg'; text: string } | { t: 'act'; unit: Unit; name: string; fx: string; kind: string; targets: Unit[] }
  | { t: 'hit'; unit: Unit; amount: number; crit?: boolean; weak?: boolean; resist?: boolean; element?: Element; dot?: boolean; absorbed?: number }
  | { t: 'heal'; unit: Unit; amount: number; mp?: boolean } | { t: 'miss'; unit: Unit } | { t: 'status'; unit: Unit; id: StatusId; on: boolean; resisted?: boolean }
  | { t: 'ko'; unit: Unit } | { t: 'revive'; unit: Unit } | { t: 'summon'; unit: Unit } | { t: 'fled' };

export function unitFromChar(c: Char): Unit {
  const d = derive(c), w = c.gear.weapon;
  return {
    id: c.id, key: c.id, side: 'party', name: c.name, level: c.level, hp: c.hp, maxHp: d.maxHp, mp: c.mp, maxMp: d.maxMp, atk: d.atk, mag: d.mag, heal: d.heal, pdef: d.pdef, mdef: d.mdef, spd: d.spd, crit: d.crit, eva: d.eva, hit: d.hit,
    res: Object.fromEntries(Object.entries(d.res).map(([k, v]) => [k, 1 - v / 100])), immune: [], row: c.row, ranged: !!w && ['staff', 'wand'].includes(GEAR[w.base].type), element: w?.element, status: new Map(), defending: false, skills: c.skills, char: c,
  };
}
export function unitFromEnemy(key: string, id: string, diff: Difficulty, bonus = 0): Unit {
  const e = ENEMIES[key], k = DIFFICULTY[diff], s = 1 + bonus * 0.09, res: Record<string, number> = {};
  for (const w of e.weak) res[w] = 1.5;
  for (const r of e.resist) res[r] = 0.5;
  const hp = Math.round(e.hp * k.hp * s);
  return {
    id, key, side: 'foe', name: e.name, level: e.level + bonus, hp, maxHp: hp, mp: 0, maxMp: 0, atk: Math.round(e.atk * s), mag: Math.round(e.mag * s), heal: e.mag, pdef: Math.round(e.def * s), mdef: Math.round(e.mdef * s), spd: e.spd, crit: 5, eva: e.eva, hit: 95,
    res, immune: e.immune ?? [], row: 'front', ranged: false, undead: e.undead, status: new Map(), defending: false, skills: e.skills, def: e,
  };
}

export class Battle {
  units: Unit[]; round = 0; queue: Unit[] = []; result: 'win' | 'lose' | 'fled' | null = null;
  private tries = 0; private bossTurn = 0; private chargeHp = 0; private warded = false; private summoned = false;
  constructor(party: Char[], foes: string[], public diff: Difficulty = 'normal', public r: Rng = Math.random, bonus = 0) {
    const names: Record<string, number> = {};
    const fs = foes.map((k, i) => unitFromEnemy(k, `foe${i}`, diff, bonus));
    for (const f of fs) if (foes.filter((k) => k === f.key).length > 1) { names[f.key] = (names[f.key] ?? 0) + 1; f.name += ' ' + 'ABCD'[names[f.key] - 1]; }
    this.units = [...party.map(unitFromChar), ...fs];
  }
  get party() { return this.units.filter((u) => u.side === 'party'); }
  get foes() { return this.units.filter((u) => u.side === 'foe'); }
  alive(side: Unit['side']) { return this.units.filter((u) => u.side === side && u.hp > 0); }
  get canFlee() { return !this.foes.some((f) => f.def?.boss || f.def?.elite); }
  private speed(u: Unit) { return u.spd * (u.status.has('paralysis') ? 0.5 : 1); }

  /** Who acts after the current unit: the rest of this round, then a forecast of the next. */
  upcoming(n = 7): Unit[] {
    const rest = this.queue.filter((u) => u.hp > 0), next = this.units.filter((u) => u.hp > 0).sort((a, b) => this.speed(b) - this.speed(a));
    return [...rest, ...next, ...next].slice(0, n);
  }
  /** Moves to the next unit able to act. `unit` is null when the battle has ended. */
  next(): { unit: Unit | null; events: Ev[] } {
    const ev: Ev[] = [];
    for (let guard = 0; guard < 400; guard++) {
      if (this.check()) return { unit: null, events: ev };
      if (!this.queue.length) { this.round++; this.queue = this.units.filter((u) => u.hp > 0).map((u) => [u, this.speed(u) * (0.85 + this.r() * 0.3) + this.r()] as const).sort((a, b) => b[1] - a[1]).map((x) => x[0]); }
      const u = this.queue.shift()!;
      if (u.hp <= 0) continue;
      u.defending = false;
      if (this.upkeep(u, ev)) return { unit: u, events: ev };
    }
    this.result = 'fled';
    return { unit: null, events: ev };
  }
  private upkeep(u: Unit, ev: Ev[]): boolean {
    let act = true;
    for (const [id, s] of [...u.status]) {
      if (id === 'poison' || id === 'burn') { const amt = Math.max(1, Math.round(id === 'poison' ? u.maxHp * (u.def?.boss ? 0.015 : 0.07) : s.power)); u.hp = Math.max(0, u.hp - amt); ev.push({ t: 'hit', unit: u, amount: amt, dot: true, element: id === 'burn' ? 'fire' : undefined }); }
      if (id === 'sleep') { act = false; ev.push({ t: 'msg', text: `${u.name} is fast asleep.` }); }
      if (id === 'frozen') { act = false; ev.push({ t: 'msg', text: `${u.name} is frozen solid.` }); }
      if (id === 'paralysis' && act && this.r() < 0.5) { act = false; ev.push({ t: 'msg', text: `${u.name} cannot move.` }); }
      if (id !== 'charge' && --s.turns <= 0) { u.status.delete(id); ev.push({ t: 'status', unit: u, id, on: false }); }
    }
    if (u.hp <= 0) { u.status.clear(); ev.push({ t: 'ko', unit: u }); return false; }
    return act;
  }
  private check() {
    if (this.result) return true;
    if (!this.alive('foe').length) this.result = 'win'; else if (!this.alive('party').length) this.result = 'lose';
    return !!this.result;
  }
  targets(u: Unit, kind: Target): Unit[] {
    const foes = this.alive(u.side === 'party' ? 'foe' : 'party'), own = u.side === 'party' ? this.party : this.foes;
    return kind === 'enemy' || kind === 'enemies' ? foes : kind === 'self' ? [u] : kind === 'fallen' ? own.filter((x) => x.hp <= 0) : own.filter((x) => x.hp > 0);
  }
  cost(id: string) { return SKILLS[id].mp ?? 0; }
  canCast(u: Unit, id: string): string | null {
    if (u.mp < this.cost(id)) return 'Not enough MP';
    if (SKILLS[id].kind === 'magic' && u.status.has('silence')) return 'Silenced';
    if (!this.targets(u, SKILLS[id].target ?? 'enemy').length) return 'No target';
    return null;
  }

  act(u: Unit, a: Action): Ev[] {
    const ev: Ev[] = [];
    if (a.type === 'defend') { u.defending = true; const mp = Math.min(u.maxMp - u.mp, Math.max(1, Math.round(u.maxMp * 0.06))); u.mp += mp; ev.push({ t: 'act', unit: u, name: 'Defend', fx: 'guard', kind: 'defend', targets: [u] }); if (mp > 0) ev.push({ t: 'heal', unit: u, amount: mp, mp: true }); return ev; }
    if (a.type === 'escape') {
      const mine = this.alive('party').reduce((s, x) => s + this.speed(x), 0) / this.alive('party').length, theirs = this.alive('foe').reduce((s, x) => s + this.speed(x), 0) / this.alive('foe').length;
      if (this.canFlee && this.r() < clamp(0.55 + (mine - theirs) * 0.04 + this.tries++ * 0.2, 0.3, 0.95)) { this.result = 'fled'; ev.push({ t: 'fled' }); } else ev.push({ t: 'msg', text: this.canFlee ? 'No way through!' : 'There is no escape from this one.' });
      return ev;
    }
    if (a.type === 'item') return this.useItem(u, a.id, a.target);
    const s = SKILLS[a.id], rank = u.skills[a.id] ?? 1, kind = s.target ?? 'enemy';
    let ts = this.targets(u, kind);
    if (kind === 'enemy' || kind === 'ally' || kind === 'fallen') ts = a.target && ts.includes(a.target) ? [a.target] : ts.slice(0, 1);
    u.mp = Math.max(0, u.mp - (u.side === 'party' ? this.cost(a.id) : 0));
    ev.push({ t: 'act', unit: u, name: s.name, fx: s.fx ?? 'slash', kind: a.id === 'attack' ? 'attack' : s.kind, targets: ts });
    const sure = u.status.has('shadow') && s.power && s.stat !== 'heal';
    for (const t of ts) {
      if (s.revive) { t.hp = Math.max(1, Math.round((t.maxHp * rankPower(s, rank)) / 100)); ev.push({ t: 'revive', unit: t }, { t: 'heal', unit: t, amount: t.hp }); continue; }
      if (s.cleanse) this.cleanse(t, ev);
      if (s.stat === 'heal') { this.heal(t, u.heal * rankPower(s, rank) * (0.95 + this.r() * 0.1) + 10, ev); continue; }
      if (s.power) { const el = s.element ?? (a.id === 'attack' || s.stat === 'atk' ? u.element : undefined); if (!this.strike(u, t, { power: rankPower(s, rank), stat: s.stat === 'mag' ? 'mag' : 'atk', element: el, crit: s.crit ?? 0, sure: !!sure, ranged: s.ranged || s.stat === 'mag' }, ev)) continue; }
      if (s.status && t.hp > 0) this.inflict(u, t, s.status.id, rankChance(s, rank), s.status.turns, ev, rank);
    }
    if (sure) { u.status.delete('shadow'); ev.push({ t: 'status', unit: u, id: 'shadow', on: false }); }
    this.check();
    return ev;
  }
  private useItem(u: Unit, id: string, target?: Unit): Ev[] {
    const g = GOODS[id], use = g.use!, ev: Ev[] = [], all = this.targets(u, g.target ?? 'ally'), ts = g.target === 'enemies' ? all : target && all.includes(target) ? [target] : all.slice(0, 1);
    ev.push({ t: 'act', unit: u, name: g.name, fx: use.damage ? 'fire' : use.revive ? 'holy' : 'heal', kind: 'item', targets: ts });
    for (const t of ts) {
      if (use.revive) { t.hp = Math.round((t.maxHp * use.revive) / 100); ev.push({ t: 'revive', unit: t }, { t: 'heal', unit: t, amount: t.hp }); }
      if (use.hp) this.heal(t, use.hp, ev);
      if (use.mp) { const n = Math.min(use.mp, t.maxMp - t.mp); t.mp += n; ev.push({ t: 'heal', unit: t, amount: n, mp: true }); }
      if (use.cleanse) this.cleanse(t, ev);
      if (use.damage) this.damage(t, use.damage * (0.9 + this.r() * 0.2) * (t.res[use.element ?? ''] ?? 1), { element: use.element, weak: (t.res[use.element ?? ''] ?? 1) > 1 }, ev);
    }
    this.check();
    return ev;
  }
  private heal(t: Unit, amount: number, ev: Ev[]) { const n = Math.min(Math.round(amount), t.maxHp - t.hp); t.hp += n; ev.push({ t: 'heal', unit: t, amount: n }); }
  private cleanse(t: Unit, ev: Ev[]) { for (const id of [...t.status.keys()]) if (STATUS[id].bad) { t.status.delete(id); ev.push({ t: 'status', unit: t, id, on: false }); } }

  /** Expected damage before randomness. Also used by the companion AI to compare options. */
  estimate(u: Unit, t: Unit, power: number, stat: 'atk' | 'mag', element?: Element, ranged = false): number {
    let raw = (stat === 'mag' ? u.mag : u.atk) * power, d = stat === 'mag' ? t.mdef : t.pdef;
    if (stat === 'atk') { if (u.status.has('atkUp')) raw *= 1.25; if (u.status.has('rage')) raw *= 1.5; if (u.row === 'back' && !u.ranged && !ranged) raw *= 0.75; } else if (u.status.has('atkUp')) raw *= 1.15;
    if (t.status.has('defUp')) d *= 1.5; if (t.status.has('defDown')) d *= 0.6; if (t.status.has('rage')) d *= 0.6;
    let dmg = (raw * raw) / (raw + d * 1.3);
    if (stat === 'atk' && t.row === 'back' && !ranged && this.alive(t.side).some((x) => x.row === 'front')) dmg *= 0.7;
    dmg *= element ? (t.res[element] ?? 1) : 1;
    if (t.status.has('bark') && element !== 'fire') dmg *= 0.35;
    if (u.side === 'foe') dmg *= DIFFICULTY[this.diff].dmg;
    return dmg;
  }
  private strike(u: Unit, t: Unit, o: { power: number; stat: 'atk' | 'mag'; element?: Element; crit: number; sure: boolean; ranged?: boolean }, ev: Ev[]): boolean {
    const helpless = t.status.has('sleep') || t.status.has('frozen') || t.status.has('paralysis');
    if (o.stat === 'atk' && !o.sure && !helpless) {
      const chance = u.hit - t.eva - (u.status.has('blind') ? 45 : 0) - (t.status.has('shadow') ? 50 : 0);
      if (this.r() * 100 > clamp(chance, 15, 100)) { ev.push({ t: 'miss', unit: t }); return false; }
    }
    const crit = o.sure || this.r() * 100 < (o.stat === 'mag' ? u.crit * 0.5 : u.crit) + o.crit, m = o.element ? (t.res[o.element] ?? 1) : 1;
    let dmg = this.estimate(u, t, o.power, o.stat, o.element, o.ranged) * (0.92 + this.r() * 0.16) * (crit ? 1.6 : 1);
    if (t.defending) dmg *= 0.45;
    if (t.status.has('bark') && o.element === 'fire') { t.status.delete('bark'); ev.push({ t: 'status', unit: t, id: 'bark', on: false }, { t: 'msg', text: 'The Ironbark burns away!' }); }
    if (t.status.has('frozen')) { t.status.delete('frozen'); ev.push({ t: 'status', unit: t, id: 'frozen', on: false }); if (o.stat === 'atk') dmg *= 1.3; }
    this.damage(t, dmg, { crit, weak: m > 1, resist: m < 1, element: o.element }, ev);
    if (t.hp > 0 && t.status.has('sleep')) { t.status.delete('sleep'); ev.push({ t: 'status', unit: t, id: 'sleep', on: false }); }
    return true;
  }
  private damage(t: Unit, raw: number, o: { crit?: boolean; weak?: boolean; resist?: boolean; element?: Element }, ev: Ev[]) {
    let amount = Math.max(1, Math.round(raw)), absorbed = 0;
    const w = t.status.get('ward');
    if (w) { absorbed = Math.min(w.power, amount); w.power -= absorbed; amount -= absorbed; if (w.power <= 0) { t.status.delete('ward'); ev.push({ t: 'status', unit: t, id: 'ward', on: false }); } }
    t.hp = Math.max(0, t.hp - amount);
    ev.push({ t: 'hit', unit: t, amount, absorbed: absorbed || undefined, ...o });
    if (t.hp <= 0) { t.status.clear(); t.defending = false; ev.push({ t: 'ko', unit: t }); }
    else if (t.status.has('charge') && this.chargeHp - t.hp >= t.maxHp * 0.11) { t.status.delete('charge'); ev.push({ t: 'status', unit: t, id: 'charge', on: false }, { t: 'msg', text: 'The heartwood cracks. Its power scatters!' }); }
  }
  private inflict(u: Unit, t: Unit, id: StatusId, chance: number, turns: number, ev: Ev[], rank = 1) {
    if (t.immune.includes(id)) { ev.push({ t: 'status', unit: t, id, on: true, resisted: true }); return; }
    const c = STATUS[id].bad && t.def?.elite ? chance * 0.5 : chance;
    if (this.r() * 100 >= c) return;
    // Hard control cannot be chained forever: a unit that is already locked down shrugs off a refresh.
    if ((id === 'frozen' || id === 'sleep' || id === 'paralysis') && t.status.has(id)) return;
    t.status.set(id, { turns: turns + (u === t ? 1 : 0), power: id === 'burn' ? Math.max(2, u.mag * 0.22) : id === 'ward' ? Math.round(u.mag * (1.3 + rank * 0.4) + 8) : 0 });
    ev.push({ t: 'status', unit: t, id, on: true });
  }

  // ---- enemy turns ----
  foeTurn(u: Unit): Ev[] {
    if (u.def?.boss) return this.wardenTurn(u);
    let id = weighted(u.skills, this.r);
    const s = SKILLS[id];
    if ((s.kind === 'magic' && u.status.has('silence')) || (s.target === 'self' && s.status && u.status.has(s.status.id)) || (id === 'e_howl' && this.alive('foe').every((f) => f.status.has('atkUp')))) id = u.skills.attack ? 'attack' : 'e_bite';
    return this.act(u, { type: 'skill', id, target: this.foeTarget(u) });
  }
  private foeTarget(_u: Unit): Unit { const p = this.alive('party'), w: Record<string, number> = {}; p.forEach((x, i) => (w[i] = x.row === 'front' ? 3 : 1.4)); return p[Number(weighted(w, this.r))]; }
  /** Boss pattern: opening slams, then a fire-breakable shell, then a telegraphed blast that can be guarded or interrupted. */
  private wardenTurn(u: Unit): Ev[] {
    const f = u.hp / u.maxHp, turn = this.bossTurn++, t = this.foeTarget(u), go = (id: string) => this.act(u, { type: 'skill', id, target: t });
    if (u.status.has('charge')) { u.status.delete('charge'); return [{ t: 'status', unit: u, id: 'charge', on: false }, ...go('w_burst')]; }
    if (f < 0.7 && !this.warded) { this.warded = true; return [{ t: 'msg', text: 'Vaelroth\'s wounds knit into iron-hard bark.' }, ...go('w_ward')]; }
    if (f < 0.5 && !this.summoned) {
      this.summoned = true; const s = unitFromEnemy('skeleton', 'add0', this.diff); s.name = 'Oathbound Bones'; s.maxHp = s.hp = Math.round(s.hp * 0.7); s.def = { ...s.def!, xp: 20 };
      this.units.push(s); return [{ t: 'msg', text: '"Rise. Your watch is not over."' }, { t: 'summon', unit: s }];
    }
    if (f < 0.7 && turn % 4 === 3) { u.status.set('charge', { turns: 99, power: 0 }); this.chargeHp = u.hp; return [{ t: 'status', unit: u, id: 'charge', on: true }, { t: 'msg', text: 'The heartwood blazes. Defend, or break its focus!' }]; }
    if (f < 0.35 && turn % 5 === 1) { this.warded = u.status.has('bark'); return go('w_spores'); }
    return go(turn % 3 === 2 ? 'w_thorns' : 'w_slam');
  }

  // ---- companion AI, also used for auto-battle ----
  autoAction(u: Unit, bag?: Record<string, number>): Action {
    const own = this.alive('party'), foes = this.alive('foe'), has = (id: string) => (u.skills[id] ?? 0) > 0 && !this.canCast(u, id), item = (id: string) => (bag?.[id] ?? 0) > 0;
    const down = this.party.find((p) => p.hp <= 0), low = [...own].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (foes.some((f) => f.status.has('charge')) && u.hp < u.maxHp * 0.85) return { type: 'defend' };
    if (down) { if (has('resurrection')) return { type: 'skill', id: 'resurrection', target: down }; if (item('phoenix')) return { type: 'item', id: 'phoenix', target: down }; }
    if (own.filter((p) => p.hp < p.maxHp * 0.6).length >= 2 && has('greater_heal')) return { type: 'skill', id: 'greater_heal' };
    if (low.hp < low.maxHp * 0.5 && has('heal')) return { type: 'skill', id: 'heal', target: low };
    if (low.hp < low.maxHp * 0.35) for (const id of ['hipotion', 'potion']) if (item(id)) return { type: 'item', id, target: low };
    if (u.maxMp > 20 && u.mp < u.maxMp * 0.15 && item('ether')) return { type: 'item', id: 'ether', target: u };
    const big = foes.reduce((s, f) => s + f.hp, 0) > 220;
    if (big) for (const id of ['battle_cry', 'blessing']) if (has(id) && !u.status.has(SKILLS[id].status!.id) && u.mp > u.maxMp * 0.4) return { type: 'skill', id };
    let best: { v: number; a: Action } | null = null;
    for (const id of ['attack', ...Object.keys(u.skills)]) {
      const s = SKILLS[id];
      if (!s.power || s.stat === 'heal' || s.revive || s.kind === 'passive' || (id !== 'attack' && this.canCast(u, id))) continue;
      const el = s.element ?? (s.stat === 'atk' ? u.element : undefined), est = (t: Unit) => Math.min(t.hp, this.estimate(u, t, rankPower(s, u.skills[id] ?? 1), s.stat === 'mag' ? 'mag' : 'atk', el, s.stat === 'mag') * (1 + ((s.crit ?? 0) / 100) * 0.6));
      const t = [...foes].sort((a, b) => est(b) / b.hp - est(a) / a.hp)[0], v = (s.target === 'enemies' ? foes.reduce((a, f) => a + est(f), 0) : est(t)) - (s.mp ?? 0) * (big ? 0.5 : 1.3);
      if (!best || v > best.v) best = { v, a: { type: 'skill', id, target: t } };
    }
    return best?.a ?? { type: 'skill', id: 'attack', target: pick(foes, this.r) };
  }

  /** Writes HP and MP back to the characters. Fallen allies get up with 1 HP after a win. */
  settle() { for (const u of this.party) if (u.char) { u.char.hp = this.result === 'lose' ? u.hp : Math.max(1, u.hp); u.char.mp = u.mp; } }
  rewards() {
    const k = DIFFICULTY[this.diff], fs = this.foes.map((f) => f.def!);
    return { xp: Math.round(fs.reduce((s, f) => s + f.xp, 0) * k.xp), gold: Math.round(fs.reduce((s, f) => s + f.gold * (0.85 + this.r() * 0.3), 0) * k.gold) };
  }
}
export const randomGroup = (groups: string[][], partySize: number, r: Rng = Math.random): string[] => { const g = [...pick(groups, r)]; if (partySize >= 3 && g.length < 4) g.push(pick(g, r)); if (partySize >= 4 && g.length < 4 && int(0, 1, r)) g.push(pick(pick(groups, r), r)); return g.slice(0, 4); };
