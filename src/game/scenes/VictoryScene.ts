import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { DialogueManager } from '../DialogueManager.ts';
import { UIManager } from '../UIManager.ts';
import { VoiceManager } from '../VoiceManager.ts';
import { ProgressionManager } from '../ProgressionManager.ts';
import { Bobo } from '../Bobo.ts';

export class VictoryScene extends Phaser.Scene {
  private bobo: Bobo | null = null;

  constructor() {
    super({ key: 'VictoryScene' });
  }

  public create(): void {
    DialogueManager.clear();
    VoiceManager.stop();
    AudioManager.playMusic('victory');
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b1224, 0x0b1224, 0x163340, 0x26213d, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    if (this.textures.exists('bg_sitara_jheel')) {
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_sitara_jheel').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.42);
    }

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

    const celebKey = ProgressionManager.getActiveHeroTextureKey('celebrate');
    const subbi = this.add.image(200, 520, this.textures.exists(celebKey) ? celebKey : 'subbi_celebrate').setScale(1.45);
    this.tweens.add({ targets: subbi, y: 492, duration: 520, yoyo: true, repeat: -1 });

    this.bobo = new Bobo(this, 1080, 472, 1.12);
    this.bobo.setMood('excited');
    this.bobo.setFlipX(true);

    UIManager.update({
      screen: 'VICTORY',
      boss: null,
      dialogue: null,
      cutscene: null,
    });
  }

  public update(_time: number, delta: number): void {
    if (this.bobo && this.bobo.active) {
      this.bobo.updateShowcase(delta, { moodOverride: 'excited', baseY: 468, hoverAmp: 16 });
    }
  }
}
