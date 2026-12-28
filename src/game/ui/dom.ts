import iconAtlas from '../../../public/assets/sprites/icons.json';
import { FH, FRAMES, FW, heroStrip } from '../art/hero';
import type { Char } from '../classes/character';
import { garbOf, helmOn } from '../entities/appearance';

type Kid = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;
/** Creates an element. `on*` props become listeners, everything else becomes an attribute. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'style') e.style.cssText = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(typeof k === 'number' ? String(k) : k);
  return e;
}
export const btn = (label: Kid | Kid[], onclick: () => void, o: Props = {}) => { const { class: c, ...rest } = o; return h('button', { type: 'button', class: `btn ${c ?? ''}`, onclick, ...rest }, ...(Array.isArray(label) ? label : [label])); };

const frames = iconAtlas.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
export function icon(name: string, scale = 2): HTMLElement {
  const f = (frames[name] ?? frames.charm).frame, s = iconAtlas.meta.size;
  return h('span', { class: 'icon', 'aria-hidden': 'true', style: `width:${f.w * scale}px;height:${f.h * scale}px;background-position:-${f.x * scale}px -${f.y * scale}px;background-size:${s.w * scale}px ${s.h * scale}px` });
}
/** A character sprite as a small canvas, scaled up with hard pixels. */
export function portrait(c: Pick<Char, 'look' | 'gear'>, frame: (typeof FRAMES)[number] = 'down0', scale = 3, crop = false): HTMLCanvasElement {
  const s = heroStrip(c.look, garbOf(c), helmOn(c)), H = crop ? 16 : FH, e = h('canvas', { class: 'sprite', width: FW, height: H, style: `width:${FW * scale}px;height:${H * scale}px`, 'aria-hidden': 'true' });
  const img = new ImageData(s.w, s.h); img.data.set(s.data);
  e.getContext('2d')!.putImageData(img, -FRAMES.indexOf(frame) * FW, 0);
  return e;
}
export const bar = (kind: string, v: number, max: number) => h('span', { class: `bar ${kind}${kind === 'hp' && v < max * 0.3 ? ' low' : ''}` }, h('i', { style: `transform:scaleX(${max ? Math.max(0, Math.min(1, v / max)) : 0})` }));
