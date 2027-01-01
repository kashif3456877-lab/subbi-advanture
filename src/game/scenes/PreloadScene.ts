import Phaser from 'phaser';
import { generateAllTextures } from '../TextureFactory.ts';
import { UIManager } from '../UIManager.ts';

export const PAINTED_BG_KEYS = {
  sunset: '/src/assets/images/bg_dark_village_menu_1798628561305.jpg',
  dark_castle: '/src/assets/images/bg_dark_castle_1798567224663.jpg',
  world_1: '/src/assets/images/bg_dark_green_village_1798628561729.jpg',
  world_2: '/src/assets/images/bg_golden_desert_1798567225261.jpg',
  world_3: '/src/assets/images/bg_frozen_mountain_1798567225105.jpg',
  world_4: '/src/assets/images/bg_volcano_world_1798569005417.jpg',
  forest: '/src/assets/images/bg_dark_mysterious_forest_1798628562474.jpg',
  underwater: '/src/assets/images/bg_dark_underwater_1798628563035.jpg',
  shadow_kingdom: '/src/assets/images/bg_shadow_kingdom_1798625903629.jpg',
  sitara_jheel: '/src/assets/images/bg_dark_sitara_jheel_1798628563556.jpg',
  cutscene_shadow_attack: '/src/assets/images/cutscene_shadow_attack_1798634516416.jpg',
  cutscene_village_storm: '/src/assets/images/cutscene_village_storm_1798634518206.jpg',
} as const;

export const CHARACTER_PORTRAIT_KEYS = {
  shadow_king: '/src/assets/images/shadow_king_portrait_1798634514509.jpg',
  shadow_king_fullbody: '/src/assets/images/shadow_king_fullbody_1798634512387.jpg',
  subhan: '/src/assets/images/subhan_portrait_1798634515196.jpg',
  bobo: '/src/assets/images/bobo_portrait_1798634515828.jpg',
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

    // Load hand-painted 16:9 environment & cutscene key-art
    this.load.image('bg_sunset', PAINTED_BG_KEYS.sunset);
    this.load.image('bg_dark_castle', PAINTED_BG_KEYS.dark_castle);
    this.load.image('bg_world_1', PAINTED_BG_KEYS.world_1);
    this.load.image('bg_world_2', PAINTED_BG_KEYS.world_2);
    this.load.image('bg_world_3', PAINTED_BG_KEYS.world_3);
    this.load.image('bg_world_4', PAINTED_BG_KEYS.world_4);
    this.load.image('bg_forest', PAINTED_BG_KEYS.forest);
    this.load.image('bg_underwater', PAINTED_BG_KEYS.underwater);
    this.load.image('bg_shadow_kingdom', PAINTED_BG_KEYS.shadow_kingdom);
    this.load.image('bg_sitara_jheel', PAINTED_BG_KEYS.sitara_jheel);
    this.load.image('bg_cutscene_shadow_attack', PAINTED_BG_KEYS.cutscene_shadow_attack);
    this.load.image('bg_cutscene_village_storm', PAINTED_BG_KEYS.cutscene_village_storm);

    // Load high-craft dark fantasy character art
    this.load.image('sk_fullbody_raw', CHARACTER_PORTRAIT_KEYS.shadow_king_fullbody);
    this.load.image('portrait_shadow_king', CHARACTER_PORTRAIT_KEYS.shadow_king);
    this.load.image('portrait_subhan', CHARACTER_PORTRAIT_KEYS.subhan);
    this.load.image('portrait_bobo', CHARACTER_PORTRAIT_KEYS.bobo);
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
