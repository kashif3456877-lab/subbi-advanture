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
    bg.fillGradientStyle(0x0284c7, 0x0284c7, 0x38bdf8, 0x7dd3fc, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle ocean wave highlights
    bg.lineStyle(4, 0xe0f2fe, 0.25);
    for (let y = 140; y < GAME_HEIGHT; y += 90) {
      for (let x = 40; x < GAME_WIDTH; x += 220) {
        bg.beginPath();
        bg.arc(x + ((y * 3) % 100), y, 36, 0.2, Math.PI - 0.2);
        bg.stroke();
      }
    }

    // Soft dotted adventure path connecting the 5 islands
    const pathPts = [
      { x: 180, y: 420 },
      { x: 410, y: 310 },
      { x: 640, y: 430 },
      { x: 870, y: 300 },
      { x: 1100, y: 390 },
    ];
    bg.lineStyle(6, 0xfef08a, 0.65);
    for (let i = 0; i < pathPts.length - 1; i++) {
      const a = pathPts[i];
      const b = pathPts[i + 1];
      for (let s = 0; s <= 10; s++) {
        const px = Phaser.Math.Linear(a.x, b.x, s / 10);
        const py = Phaser.Math.Linear(a.y, b.y, s / 10);
        bg.fillStyle(0xfef08a, 0.75);
        bg.fillCircle(px, py, 5);
      }
    }

    for (let i = 0; i < 5; i++) {
      const cloud = this.add
        .image(i * 300 + 60, 75 + (i % 2) * 55, 'cloud')
        .setScale(0.7)
        .setAlpha(0.5);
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
