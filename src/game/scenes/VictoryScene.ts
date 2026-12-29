import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { UIManager } from '../UIManager.ts';

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'VictoryScene' });
  }

  public create(): void {
    AudioManager.playMusic('victory');
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0284c7, 0x0284c7, 0x38bdf8, 0xfef08a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (let i = 0; i < 5; i++) {
      const star = this.add
        .image(280 + i * 180, 120 + (i % 2) * 30, 'power_star')
        .setScale(1.1);
      this.tweens.add({
        targets: star,
        y: star.y - 16,
        angle: 16,
        duration: 1100 + i * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const subbi = this.add.image(200, 520, 'subbi_celebrate').setScale(1.45);
    const bobo = this.add.image(1080, 480, 'bobo_happy').setScale(1.3);
    this.tweens.add({ targets: subbi, y: 492, duration: 520, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: bobo, y: 458, duration: 680, yoyo: true, repeat: -1 });

    UIManager.update({
      screen: 'VICTORY',
      boss: null,
      dialogue: null,
      cutscene: null,
    });
  }
}
