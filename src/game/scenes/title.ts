import Phaser from 'phaser';
import { audio } from '../audio/audio';
import { settings } from '../core/settings';
import { titleScreen } from '../ui/title-ui';
import { ui } from '../ui/ui';
/** Title backdrop: the Whisperwood at night with the Warden half hidden among the trees. */
export class TitleScene extends Phaser.Scene {
  private items: Phaser.GameObjects.GameObject[] = [];
  constructor() { super('title'); }
  create() {
    ui.clear(); audio.play('title'); this.draw(); this.scale.on('resize', this.draw, this);
    this.events.once('shutdown', () => { this.scale.off('resize', this.draw, this); this.items = []; });
    void titleScreen();
  }
  private draw() {
    this.items.forEach((i) => i.destroy()); this.tweens.killAll();
    const W = this.scale.width, H = this.scale.height, z = Math.max(Math.ceil(Math.max(W / 480, H / 188)), 1), cam = this.cameras.main; cam.setOrigin(0, 0).setZoom(z).setBackgroundColor('#101c2c');
    const w = W / z, h = H / z, x = Math.round(w / 2), g = Math.round(h * 0.62);
    const bg = this.add.image(x, g - 118, 'bg-forest').setOrigin(0.5, 0).setTint(0x7088b0), boss = this.add.image(x, g + 12, 'monsters', 'warden').setOrigin(0.5, 1).setTint(0x4a5a80), glow = this.add.image(x + 2, g - 30, 'objects', 'glow').setBlendMode('ADD').setTint(0xc83c86).setAlpha(0.7).setScale(2);
    const front = [-150, -96, 104, 158].map((d, i) => this.add.image(x + d, g + 34 + (i % 2) * 14, 'objects', i % 2 ? 'epine' : 'etree0').setOrigin(0.5, 1).setScale(2).setTint(0x2c3c58)), shade = this.add.rectangle(0, g, w, h - g + 2, 0x0b1420, 0.55).setOrigin(0);
    const flies = this.add.particles(0, 0, 'objects', { frame: 'dot', x: { min: 0, max: w }, y: { min: g - 90, max: g + 40 }, lifespan: 5000, speed: { min: 2, max: 8 }, scale: { start: 0.7, end: 0.3 }, alpha: { values: [0, 1, 0] }, tint: [0xe8ffb0, 0x9ff0dc], frequency: settings.reducedMotion ? 900 : 170, blendMode: 'ADD' });
    if (!settings.reducedMotion) { this.tweens.add({ targets: glow, alpha: 0.3, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.tweens.add({ targets: boss, scaleY: 1.012, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    this.items = [bg, boss, glow, shade, ...front, flies];
  }
}
