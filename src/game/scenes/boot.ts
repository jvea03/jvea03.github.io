import Phaser from 'phaser';
/** Loads every image before anything is shown. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    const a = 'assets/', fill = document.querySelector<HTMLElement>('#boot i');
    this.load.on('progress', (v: number) => { if (fill) fill.style.transform = `scaleX(${v})`; });
    this.load.image('tiles', `${a}tilesets/world.png`);
    for (const k of ['monsters', 'objects', 'icons']) this.load.atlas(k, `${a}sprites/${k}.png`, `${a}sprites/${k}.json`);
    for (const k of ['forest', 'crypt', 'sanctum']) this.load.image(`bg-${k}`, `${a}sprites/bg-${k}.png`);
  }
  create() { document.querySelector('#boot')?.remove(); this.scene.start('title'); }
}
