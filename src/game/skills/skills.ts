import { CLASSES, SKILLS, type SkillDef } from '../data';
import type { Char } from '../classes/character';

/** Skill strength grows 15% per rank after the first, status chances grow 10 points. */
export const rankPower = (s: SkillDef, rank: number) => (s.power ?? 0) * (1 + 0.15 * (Math.max(1, rank) - 1));
export const rankChance = (s: SkillDef, rank: number) => (s.status ? s.status.chance + 10 * (Math.max(1, rank) - 1) : 0);
export const usable = (c: Char, kind: 'skill' | 'magic') => CLASSES[c.cls].tree.filter((id) => c.skills[id] && SKILLS[id].kind === kind);

const TARGETS: Record<string, string> = { enemy: 'One enemy', enemies: 'All enemies', ally: 'One ally', allies: 'Whole party', self: 'Self', fallen: 'A fallen ally' };
export function skillLine(id: string, rank: number): string {
  const s = SKILLS[id], bits: string[] = [];
  if (s.kind === 'passive') return 'Passive';
  bits.push(`${s.mp ?? 0} MP`, TARGETS[s.target ?? 'enemy']);
  if (s.power && !s.revive) bits.push(`Power ${Math.round(rankPower(s, rank) * 100)}%`);
  if (s.element) bits.push(s.element[0].toUpperCase() + s.element.slice(1));
  return bits.join(' · ');
}
