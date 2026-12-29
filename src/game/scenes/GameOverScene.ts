import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, type WorldId } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { UIManager } from '../UIManager.ts';

export class GameOverScene extends Phaser.Scene {
  private worldId: WorldId = 1;
  private levelId = 1;
  private coins = 0;
  private score = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  public init(data: { worldId?: WorldId; levelId?: number; coins?: number; score?: number }): void {
    this.worldId = data.worldId ?? 1;
    this.levelId = data.levelId ?? 1;
    this.coins = data.coins ?? 0;
    this.score = data.score ?? 0;
  }

  public create(): void {
    AudioManager.playMusic('cutscene');
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1e1b4b, 0x1e1b4b, 0x4c1d95, 0x0f172a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const subbi = this.add.image(GAME_WIDTH / 2 - 54, 210, 'subbi_hurt').setScale(1.18);
    const bobo = this.add.image(GAME_WIDTH / 2 + 58, 190, 'bobo_worried').setScale(1.05);
    this.tweens.add({ targets: [subbi, bobo], y: '+=8', duration: 1100, yoyo: true, repeat: -1 });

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
}
