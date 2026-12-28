import { Battle, randomGroup, type Difficulty } from '../src/game/combat/battle';
import { autoBuild, clampVitals, derive, gainXp, newChar, tryEquip, type Char } from '../src/game/classes/character';
import { ENEMIES, GEAR, MAPS, SLOTS, type ClassId } from '../src/game/data';
import { makeItem, rollLoot, tierFor, type Item } from '../src/game/equipment/items';
import type { Rng } from '../src/game/core/rng';

const look = { skin: 0, hair: 0, hairColor: 0, outfit: 0, body: 0 };
const score = (c: Char, gear = c.gear) => { const d = derive(c, gear); return d.atk * (c.cls === 'cleric' || c.cls === 'wizard' ? 0.3 : 2) + d.mag * (c.cls === 'cleric' || c.cls === 'wizard' ? 2 : 0) + d.pdef * 1.2 + d.mdef + d.maxHp * 0.25 + d.crit * 0.5 + d.spd * 0.4; };
export function wear(party: Char[], it: Item) {
  let best: { c: Char; g: Char['gear']; v: number } | null = null;
  for (const c of party) { const e = tryEquip(c, it); if (e) { const v = score(c, e.gear) - score(c); if (v > 0.5 && (!best || v > best.v)) best = { c, g: e.gear, v }; } }
  if (best) { best.c.gear = best.g; clampVitals(best.c); }
}
export function fight(party: Char[], foes: string[], bag: Record<string, number>, diff: Difficulty, r: Rng) {
  const b = new Battle(party, foes, diff, r);
  let turns = 0;
  for (; turns < 600; turns++) {
    const { unit } = b.next();
    if (!unit) break;
    if (unit.side === 'foe') b.foeTurn(unit);
    else { const a = b.autoAction(unit, bag); if (a.type === 'item') bag[a.id]--; b.act(unit, a); }
  }
  b.settle();
  return { b, rounds: b.round };
}
/** Plays the slice the way a sensible player would: forest, side quests, crypt, guard, boss. */
export function campaign(cls: ClassId, diff: Difficulty, r: Rng) {
  const hero = newChar('hero', 'Hero', cls, look), party = [hero], bag: Record<string, number> = { potion: 3, ether: 1, phoenix: 1 };
  let gold = 60, wipes = 0;
  const log: string[] = [];
  const join = (id: string, c: ClassId) => { const m = newChar(id, id, c, look); while (m.level < hero.level) gainXp(m, 50); autoBuild(m); party.push(m); };
  const rest = () => party.forEach((c) => { const d = derive(c); c.hp = d.maxHp; c.mp = d.maxMp; });
  const spend = () => { while ((bag.potion ?? 0) < 6 && gold >= 18) { bag.potion = (bag.potion ?? 0) + 1; gold -= 18; } while ((bag.ether ?? 0) < 2 && gold >= 145) { bag.ether = (bag.ether ?? 0) + 1; gold -= 45; }
    const tier = hero.level >= 4 ? 2 : 1; for (const c of party) for (const s of SLOTS) { if (c.gear[s] && (GEAR[c.gear[s]!.base].tier >= tier || !['weapon', 'chest'].includes(s))) continue; const k = Object.keys(GEAR).find((x) => GEAR[x].tier === tier && GEAR[x].price <= gold && (GEAR[x].slot === s || (s === 'ring1' && GEAR[x].slot === 'ring')) && tryEquip(c, makeItem(x)) && score(c, tryEquip(c, makeItem(x))!.gear) > score(c)); if (k) { gold -= GEAR[k].price; wear([c], makeItem(k)); } } };
  const go = (foes: string[], name = '') => {
    for (let t = 0; t < 4; t++) {
      const { b, rounds } = fight(party, foes, bag, diff, r);
      if (b.result === 'win') {
        const w = b.rewards(); gold += w.gold;
        for (const c of party) { gainXp(c, w.xp); if (c.statPts) { const v = { hp: c.hp, mp: c.mp }; autoBuild(c); c.hp = Math.max(v.hp, c.hp); c.mp = Math.max(v.mp, c.mp); } }
        for (const f of foes) if (r() < ENEMIES[f].loot) wear(party, rollLoot(tierFor(ENEMIES[f].level, r), { min: ENEMIES[f].minRarity, classes: party.map((c) => c.cls), r }));
        if (name) log.push(`${name}: L${hero.level}, ${rounds} rounds, ${t} retries, low HP ${Math.round(Math.min(...party.map((c) => c.hp / derive(c).maxHp)) * 100)}%`);
        return true;
      }
      wipes++; rest(); spend();
    }
    log.push(`STUCK on ${foes}`); return false;
  };
  join('bram', 'warrior'); spend();
  for (let i = 0; i < 4; i++) go(randomGroup(MAPS.forest.groups!, party.length, r)); rest(); spend(); hero.xp += 0; party.forEach((c) => { gainXp(c, 130); autoBuild(c); }); gold += 130; join('ilse', 'cleric'); spend();
  for (let i = 0; i < 3; i++) go(randomGroup(MAPS.forest.groups!, party.length, r)); go(['spider', 'spider'], 'web'); party.forEach((c) => { gainXp(c, 60); autoBuild(c); }); join('wren', 'rogue'); rest(); spend();
  for (let i = 0; i < 5; i++) go(randomGroup(MAPS.crypt.groups!, party.length, r)); go(['guard'], 'guard'); rest();
  for (let i = 0; i < 3; i++) go(randomGroup(MAPS.crypt.groups!, party.length, r)); rest(); spend(); bag.potion = Math.max(bag.potion ?? 0, 4);
  const before = wipes; const won = go(['warden'], 'boss');
  return { won, wipes, bossWipes: wipes - before, level: hero.level, log, gold };
}
