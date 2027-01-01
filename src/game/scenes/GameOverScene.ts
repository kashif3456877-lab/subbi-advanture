import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, type WorldId } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { DialogueManager } from '../DialogueManager.ts';
import { UIManager } from '../UIManager.ts';
import { VoiceManager } from '../VoiceManager.ts';
import { ProgressionManager } from '../ProgressionManager.ts';
import { Bobo } from '../Bobo.ts';

export class GameOverScene extends Phaser.Scene {
  private worldId: WorldId = 1;
  private levelId = 1;
  private coins = 0;
  private score = 0;
  private bobo: Bobo | null = null;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  public init(data: { worldId?: WorldId; levelId?: number; coins?: number; score?: number }): void {
    this.worldId = data.worldId ?? 1;
    this.levelId = data.levelId ?? 1;
    this.coins = data.coins ?? 0;
    this.score = data.score ?? 0;
    this.bobo = null;
  }

  public create(): void {
    DialogueManager.clear();
    VoiceManager.stop();
    AudioManager.playMusic('cutscene');
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1e1b4b, 0x1e1b4b, 0x4c1d95, 0x0f172a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const hurtKey = ProgressionManager.getActiveHeroTextureKey('hurt');
    const subbi = this.add.image(GAME_WIDTH / 2 - 58, 210, this.textures.exists(hurtKey) ? hurtKey : 'subbi_hurt').setScale(1.18);
    this.tweens.add({ targets: subbi, y: '+=8', duration: 1100, yoyo: true, repeat: -1 });

    this.bobo = new Bobo(this, GAME_WIDTH / 2 + 64, 186, 0.94);
    this.bobo.setMood('sad');
    this.bobo.setFlipX(true);

    UIManager.update({
      screen: 'GAME_OVER',
      boss: null,
      dialogue: null,
      gameOverInfo: {
        worldId: this.worldId,
        levelId: this.levelId,
        coins: this.coins,
        score: this.score,
      },
    });
  }

  public update(_time: number, delta: number): void {
    if (this.bobo && this.bobo.active) {
      this.bobo.updateShowcase(delta, { moodOverride: 'sad', baseY: 188, hoverAmp: 6 });
    }
  }
}
