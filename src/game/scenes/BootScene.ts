import Phaser from 'phaser';
import { UIManager } from '../UIManager.ts';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    UIManager.setScreen('BOOT');
    this.scale.refresh();
    this.scene.start('PreloadScene');
  }
}
