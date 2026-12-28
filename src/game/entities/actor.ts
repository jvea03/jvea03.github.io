import type Phaser from 'phaser';
import { TS } from '../art/tiles';
import type { Dir } from '../core/input';

export const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** A person on the tile grid. Moves one tile at a time with a walk cycle. */
export class Actor {
  sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image; dir: Dir = 'down'; moving = false; private fx = 0; private fy = 0; private t = 0; private dur = 150; private foot = 0; hop = 0; lift = 0;
  constructor(scene: Phaser.Scene, public key: string, public x: number, public y: number, private people = true, frame?: string) {
    this.shadow = scene.add.image(0, 0, 'objects', 'shadow').setDepth(-1);
    this.sprite = scene.add.sprite(0, 0, key, frame ?? 'down0').setOrigin(0.5, 1); this.place();
  }
  get px() { return this.moving ? this.fx + (this.x - this.fx) * this.t : this.x; }
  get py() { return this.moving ? this.fy + (this.y - this.fy) * this.t : this.y; }
  face(d: Dir) { this.dir = d; this.pose(); }
  step(x: number, y: number, dur: number) { this.fx = this.x; this.fy = this.y; this.x = x; this.y = y; this.t = 0; this.dur = dur; this.moving = true; this.foot++; }
  warp(x: number, y: number) { this.x = x; this.y = y; this.moving = false; this.place(); }
  /** Returns true on the frame a step is completed. */
  update(dt: number): boolean {
    if (!this.moving) return false;
    this.t += dt / this.dur; const done = this.t >= 1; if (done) { this.moving = false; this.t = 0; }
    this.place(); this.pose(); return done;
  }
  pose() { if (!this.people) { this.sprite.setFlipX(this.dir === 'left'); return; } const side = this.dir === 'right' || this.dir === 'left', mid = this.moving && this.t > 0.15 && this.t < 0.8; this.sprite.setFrame(`${side ? 'left' : this.dir}${mid ? 1 + (this.foot % 2) : 0}`).setFlipX(this.dir === 'right'); }
  place() { const X = Math.round(this.px * TS + 8), Y = Math.round(this.py * TS + 15); this.hop = !this.people && this.moving ? Math.sin(this.t * Math.PI) * 4 : 0; this.sprite.setPosition(X, Y - this.hop + (this.people ? 0 : 1)).setDepth(Y + this.lift); this.shadow.setPosition(X, Y); }
  setAlpha(a: number) { this.sprite.setAlpha(a); this.shadow.setAlpha(a); }
  destroy() { this.sprite.destroy(); this.shadow.destroy(); }
}
