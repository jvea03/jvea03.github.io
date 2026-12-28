import type Phaser from 'phaser';
import { FH, FRAMES, FW, heroStrip, type Garb, type Look } from '../art/hero';
import type { Char } from '../classes/character';
import { garbOf, helmOn, lookKey } from './appearance';

/** Draws a character sheet once per distinct appearance and keeps it as a texture. */
export function sheet(scene: Phaser.Scene, key: string, look: Look, garb: Garb, helm: boolean): string {
  if (scene.textures.exists(key)) return key;
  const s = heroStrip(look, garb, helm), t = scene.textures.createCanvas(key, s.w, s.h)!, img = new ImageData(s.w, s.h);
  img.data.set(s.data); t.context.putImageData(img, 0, 0); t.refresh();
  FRAMES.forEach((f, i) => t.add(f, 0, i * FW, 0, FW, FH));
  return key;
}
export const charSheet = (scene: Phaser.Scene, c: Char) => sheet(scene, lookKey(c), c.look, garbOf(c), helmOn(c));
/** Forgets hero sheets nobody is wearing any more. */
export function sweep(scene: Phaser.Scene, keep: Set<string>) { for (const k of scene.textures.getTextureKeys()) if (k.startsWith('h-') && !keep.has(k)) scene.textures.remove(k); }
