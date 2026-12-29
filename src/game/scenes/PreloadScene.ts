import Phaser from 'phaser';
import { generateAllTextures } from '../TextureFactory.ts';
import { UIManager } from '../UIManager.ts';

export const PAINTED_BG_KEYS = {
  sunset: '/src/assets/images/bg_kingdom_sunset_1798567223974.jpg',
  dark_castle: '/src/assets/images/bg_dark_castle_1798567224663.jpg',
  world_1: '/src/assets/images/bg_green_valley_1798567224701.jpg',
  world_2: '/src/assets/images/bg_golden_desert_1798567225261.jpg',
  world_3: '/src/assets/images/bg_frozen_mountain_1798567225105.jpg',
  world_4: '/src/assets/images/bg_volcano_world_1798569005417.jpg',
} as const;

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  public preload(): void {
    UIManager.update({ screen: 'PRELOAD', preloadProgress: 0.1 });

    this.load.on('progress', (val: number) => {
      UIManager.update({ preloadProgress: 0.1 + val * 0.75 });
    });

    // Load hand-painted 16:9 environment art (graceful fallback if any fails)
    this.load.image('bg_sunset', PAINTED_BG_KEYS.sunset);
    this.load.image('bg_dark_castle', PAINTED_BG_KEYS.dark_castle);
    this.load.image('bg_world_1', PAINTED_BG_KEYS.world_1);
    this.load.image('bg_world_2', PAINTED_BG_KEYS.world_2);
    this.load.image('bg_world_3', PAINTED_BG_KEYS.world_3);
    this.load.image('bg_world_4', PAINTED_BG_KEYS.world_4);
  }

  public create(): void {
    UIManager.update({ preloadProgress: 0.9 });
    try {
      generateAllTextures(this);
    } catch (err) {
      console.error('Texture generation warning:', err);
    }
    UIManager.update({ preloadProgress: 1 });
    this.time.delayedCall(180, () => {
      this.scene.start('MainMenuScene');
    });
  }
}
