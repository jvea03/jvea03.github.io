import { beforeEach, describe, expect, it } from 'vitest';
import { canLearn, derive, gainXp, learn, MAX_LEVEL, newChar, xpNext } from '../src/game/classes/character';
import { Battle } from '../src/game/combat/battle';
import { seeded } from '../src/game/core/rng';
import { G, newState, SAVE_VERSION } from '../src/game/core/state';
import type { ClassId } from '../src/game/data';
import { makeItem, makeUnique, rollLoot } from '../src/game/equipment/items';
import { addGear, addGoods, equip, unequip, useGoods } from '../src/game/inventory/inventory';
import { finishQuest, questEvent, questStep, setFlag, startQuest } from '../src/game/quests/quests';
import { decode, encode, migrate } from '../src/game/saves/saves';
import { campaign } from './sim';

const look = { skin: 0, hair: 0, hairColor: 0, outfit: 0, body: 0 };
beforeEach(() => { G.s = newState('Test', 'warrior', look, 'normal'); });

describe('levels', () => {
  it('XP needs rise every level and level 100 is the cap', () => { for (let l = 1; l < MAX_LEVEL - 1; l++) expect(xpNext(l + 1)).toBeGreaterThan(xpNext(l)); const c = newChar('a', 'A', 'wizard', look); gainXp(c, 1e9); expect(c.level).toBe(100); expect(c.statPts).toBe(99 * 3); });
  it('levelling raises HP and MP and grants points', () => { const c = newChar('a', 'A', 'rogue', look), a = derive(c), u = gainXp(c, 30)!; expect(u.to).toBe(2); expect(derive(c).maxHp).toBeGreaterThan(a.maxHp); expect(c.skillPts).toBe(1); });
  it('skills respect prerequisites, level and points', () => { const c = newChar('a', 'A', 'warrior', look); c.skillPts = 3; expect(canLearn(c, 'whirlwind').ok).toBe(false); c.level = 5; expect(canLearn(c, 'whirlwind').why).toMatch(/Shield Bash/); expect(learn(c, 'shield_bash')).toBe(true); expect(learn(c, 'whirlwind')).toBe(true); expect(c.skillPts).toBe(1); });
});
describe('equipment', () => {
  it('two-handed weapons and shields displace each other', () => { const c = G.s.party[0], sh = makeItem('shield1'), gs = makeItem('greatsword1'); addGear(sh); addGear(gs); equip(c, sh); equip(c, gs); expect(c.gear.offhand).toBeNull(); expect(G.s.gear.map((i) => i.base)).toContain('shield1'); equip(c, sh); expect(c.gear.weapon).toBeNull(); });
  it('classes cannot wear what they are not trained for', () => { const i = makeItem('staff1'); addGear(i); expect(equip(G.s.party[0], i)).toBe(false); expect(G.s.gear).toHaveLength(1); });
  it('no item is lost or duplicated by equipping and removing', () => { const c = G.s.party[0], i = makeItem('sword2'); addGear(i); equip(c, i); unequip(c, 'weapon'); expect(G.s.gear.map((x) => x.base).sort()).toEqual(['sword1', 'sword2']); });
  it('loot stays inside its rarity budget', () => { const r = seeded(4); for (let k = 0; k < 400; k++) { const i = rollLoot(2, { r }); expect(Object.values(i.stats).every((v) => Math.abs(v) < 60)).toBe(true); } expect(makeUnique('dragonslayer').element).toBe('fire'); });
  it('tonics heal, and are not wasted at full health', () => { const c = G.s.party[0]; expect(useGoods('potion', c)).toMatch(/full health/); c.hp = 5; expect(useGoods('potion', c)).toBeNull(); expect(c.hp).toBe(50); expect(G.s.goods.potion).toBe(2); });
});
describe('combat', () => {
  it('fire burns off Ironbark and other elements bounce', () => { const b = new Battle([newChar('w', 'W', 'wizard', look)], ['warden'], 'normal', () => 0.5), [w] = b.party, [f] = b.foes; const before = b.estimate(w, f, 1, 'mag', 'ice'); f.status.set('bark', { turns: 5, power: 0 }); expect(b.estimate(w, f, 1, 'mag', 'ice')).toBeLessThan(before * 0.4); b.act(w, { type: 'skill', id: 'fireball', target: f }); expect(f.status.has('bark')).toBe(false); });
  it('defending cuts damage by more than half', () => { const hit = (d: boolean) => { const b = new Battle([newChar('w', 'W', 'warrior', look)], ['guard'], 'normal', () => 0.5), [w] = b.party; w.defending = d; b.act(b.foes[0], { type: 'skill', id: 'e_judgement', target: w }); return w.maxHp - w.hp; }; expect(hit(true)).toBeLessThan(hit(false) * 0.55); });
  it('bosses cannot be escaped', () => { const b = new Battle([newChar('w', 'W', 'rogue', look)], ['warden']); expect(b.canFlee).toBe(false); });
});
describe('quests', () => {
  it('counts items gathered before the quest was accepted', () => { addGoods('petal', 3); startQuest('petals'); expect(questStep('petals')!.kind).toBe('talk'); });
  it('tracks kills, flags and rewards', () => { startQuest('wolves'); for (let i = 0; i < 4; i++) questEvent('kill', 'wolf'); expect(questStep('wolves')!.key).toBe('farmer'); const g = G.s.gold; expect(finishQuest('wolves').item).toBeTruthy(); expect(G.s.gold).toBe(g + 90); startQuest('seal'); setFlag('visited_crypt'); setFlag('gate_open'); setFlag('warden_dead'); expect(questStep('seal')!.key).toBe('elder'); });
});
describe('saves', () => {
  it('round-trips the whole game state', () => { expect(decode(encode(G.s))).toEqual(JSON.parse(JSON.stringify(G.s))); });
  it('rejects damaged and foreign files with a readable message', () => { const t = encode(G.s); expect(() => decode(t.replace('Test', 'Tess'))).toThrow(/damaged/); expect(() => decode('{')).toThrow(/damaged/); expect(() => decode('{"a":1}')).toThrow(/not a Legends/); });
  it('upgrades version 1 saves and drops items that no longer exist', () => { const old = JSON.parse(JSON.stringify(G.s)); old.version = 1; delete old.auto; delete old.seen; delete old.party[0].row; old.gear = [{ base: 'gone' }]; const s = migrate(old); expect(s.version).toBe(SAVE_VERSION); expect(s.party[0].row).toBe('front'); expect(s.gear).toEqual([]); });
});
describe('balance: 40 simulated playthroughs per class', () => {
  for (const c of ['warrior', 'wizard', 'rogue', 'cleric'] as ClassId[]) it(`${c} can finish Stage One on Normal`, () => { let won = 0, lv = 0; for (let i = 0; i < 40; i++) { const r = campaign(c, 'normal', seeded(i * 13 + 5)); won += Number(r.won); lv += r.level; } expect(won).toBeGreaterThanOrEqual(36); expect(lv / 40).toBeGreaterThan(5); expect(lv / 40).toBeLessThan(10); });
});
