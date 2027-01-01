import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { UIManager } from '../UIManager.ts';

export class WorldMapScene extends Phaser.Scene {
  private clouds: Phaser.GameObjects.Image[] = [];

  constructor() {
    super({ key: 'WorldMapScene' });
  }

  public create(): void {
    UIManager.update({
      screen: 'WORLD_MAP',
      boss: null,
      dialogue: null,
      cutscene: null,
    });
    AudioManager.playMusic('menu');
    this.clouds = [];

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x09111c, 0x09111c, 0x132836, 0x1b3342, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle dark atmospheric painted backdrop blend if available
    if (this.textures.exists('bg_sunset')) {
      this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_sunset')
        .setDisplaySize(GAME_WIDTH * 1.05, GAME_HEIGHT * 1.05)
        .setAlpha(0.26);
    }

    // Subtle moonlight ripple arcs
    const wave = this.add.graphics();
    wave.lineStyle(2.5, 0x4b7485, 0.2);
    for (let y = 140; y < GAME_HEIGHT; y += 90) {
      for (let x = 40; x < GAME_WIDTH; x += 220) {
        wave.beginPath();
        wave.arc(x + ((y * 3) % 100), y, 36, 0.2, Math.PI - 0.2);
        wave.stroke();
      }
    }

    // Soft antique-gold dotted path connecting the worlds
    const pathPts = [
      { x: 180, y: 420 },
      { x: 410, y: 310 },
      { x: 640, y: 430 },
      { x: 870, y: 300 },
      { x: 1100, y: 390 },
    ];
    for (let i = 0; i < pathPts.length - 1; i++) {
      const a = pathPts[i];
      const b = pathPts[i + 1];
      for (let s = 0; s <= 10; s++) {
        const px = Phaser.Math.Linear(a.x, b.x, s / 10);
        const py = Phaser.Math.Linear(a.y, b.y, s / 10);
        wave.fillStyle(0xc9a559, 0.45);
        wave.fillCircle(px, py, 4);
      }
    }

    for (let i = 0; i < 5; i++) {
      const cloud = this.add
        .image(i * 300 + 60, 75 + (i % 2) * 55, 'cloud')
        .setScale(0.72)
        .setAlpha(0.3);
      this.clouds.push(cloud);
    }
  }

  public update(_time: number, delta: number): void {
    for (const c of this.clouds) {
      c.x += delta * 0.018;
      if (c.x > GAME_WIDTH + 100) c.x = -100;
    }
  }
}
