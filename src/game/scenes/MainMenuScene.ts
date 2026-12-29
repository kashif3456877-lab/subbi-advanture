import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { UIManager } from '../UIManager.ts';
import { VoiceManager } from '../VoiceManager.ts';

interface MenuCloud {
  obj: Phaser.GameObjects.Container;
  speed: number;
  baseY: number;
}

interface MenuBird {
  gfx: Phaser.GameObjects.Graphics;
  speed: number;
  baseY: number;
  phase: number;
  wingSpan: number;
  flapRate: number;
}

/**
 * Pure fantasy castle title screen scene.
 * Strictly separated from gameplay: no player sprite, no Bobo, no ground tiles,
 * no collectibles, no enemies, and no HUD elements exist in this scene.
 */
export class MainMenuScene extends Phaser.Scene {
  private clouds: MenuCloud[] = [];
  private birds: MenuBird[] = [];
  private sunRays: Phaser.GameObjects.Graphics | null = null;
  private elapsed = 0;

  constructor() {
    super({ key: 'MainMenuScene' });
  }

  public create(): void {
    // Guarantee no gameplay or cutscene scenes remain active behind the menu
    for (const key of ['GameplayScene', 'CutsceneScene', 'GameOverScene', 'VictoryScene', 'WorldMapScene']) {
      if (this.scene.isActive(key) || this.scene.isPaused(key)) {
        this.scene.stop(key);
      }
    }

    VoiceManager.stop();
    UIManager.clearTouchState();
    UIManager.update({
      screen: 'MAIN_MENU',
      boss: null,
      dialogue: null,
      cutscene: null,
      levelComplete: null,
      gameOverInfo: null,
    });

    AudioManager.playMusic('menu');
    this.clouds = [];
    this.birds = [];
    this.sunRays = null;
    this.elapsed = 0;

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Anchored stage container so subtle camera breathing keeps painted
    // castle, sun rays, waterfall shimmers, and chimney smoke perfectly aligned.
    const stage = this.add.container(cx, cy).setScale(1.03);
    const localX = (px: number) => px - cx;
    const localY = (py: number) => py - cy;

    // 1. Hand-painted sunset fantasy castle backdrop
    if (this.textures.exists('bg_sunset')) {
      const bg = this.add.image(0, 0, 'bg_sunset').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
      stage.add(bg);
    } else {
      const sky = this.add.graphics();
      sky.fillGradientStyle(0x38bdf8, 0x38bdf8, 0xfef3c7, 0xfef3c7, 1);
      sky.fillRect(-cx, -cy, GAME_WIDTH, GAME_HEIGHT);
      stage.add(sky);
    }

    // 2. Soft rotating golden sunset rays radiating behind the castle horizon
    const sunX = localX(768);
    const sunY = localY(236);
    this.sunRays = this.add.graphics({ x: sunX, y: sunY });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      this.sunRays.fillStyle(0xfef08a, i % 2 === 0 ? 0.08 : 0.04);
      this.sunRays.beginPath();
      this.sunRays.moveTo(0, 0);
      this.sunRays.lineTo(Math.cos(a - 0.08) * 560, Math.sin(a - 0.08) * 560);
      this.sunRays.lineTo(Math.cos(a + 0.08) * 560, Math.sin(a + 0.08) * 560);
      this.sunRays.closePath();
      this.sunRays.fill();
    }
    stage.add(this.sunRays);

    // Subtle warm sun pulse halo
    const sunGlow = this.add.circle(sunX, sunY, 72, 0xfef9c3, 0.22);
    stage.add(sunGlow);
    this.tweens.add({
      targets: sunGlow,
      scale: 1.32,
      alpha: 0.1,
      duration: 3600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 3. Delicate waterfall shimmer & mist aligned with both painted waterfalls
    this.addWaterfallEffect(stage, localX(772), localY(298), localY(396), 48);
    this.addWaterfallEffect(stage, localX(1042), localY(210), localY(405), 76);

    // 4. Gentle rising smoke wisps from the cozy village cottage chimney
    const chimneyX = localX(892);
    const chimneyY = localY(534);
    for (let i = 0; i < 5; i++) {
      const puff = this.add.circle(chimneyX, chimneyY, 4 + i, 0xfef3c7, 0);
      stage.add(puff);
      this.tweens.add({
        targets: puff,
        x: chimneyX + 18 + (i % 2) * 10,
        y: chimneyY - 62 - i * 8,
        scale: 2.3,
        alpha: { from: 0.38, to: 0 },
        delay: i * 950,
        duration: 4600,
        repeat: -1,
        ease: 'Sine.easeOut',
      });
    }

    // 5. Gentle glowing golden fireflies drifting around the enchanted trees & meadow
    const fireflyZones = [
      { x: 110, y: 400, rx: 140, ry: 120 },
      { x: 190, y: 520, rx: 130, ry: 75 },
      { x: 520, y: 560, rx: 180, ry: 70 },
      { x: 1130, y: 520, rx: 120, ry: 90 },
    ];
    for (let i = 0; i < 26; i++) {
      const zone = fireflyZones[i % fireflyZones.length];
      const fx = localX(zone.x + (Math.random() - 0.5) * zone.rx);
      const fy = localY(zone.y + (Math.random() - 0.5) * zone.ry);
      const r = 1.6 + Math.random() * 2.1;
      const halo = this.add.circle(fx, fy, r * 2.6, 0xfde047, 0.16);
      const core = this.add.circle(fx, fy, r, 0xfef9c3, 0.85);
      stage.add([halo, core]);
      this.tweens.add({
        targets: [halo, core],
        x: fx + (Math.random() - 0.5) * 44,
        y: fy - 18 - Math.random() * 34,
        alpha: { from: 0.85, to: 0.12 },
        duration: 2800 + Math.random() * 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Gentle sunlit golden sparkles drifting high near the castle spires
    for (let i = 0; i < 12; i++) {
      const sx = localX(310 + Math.random() * 340);
      const sy = localY(60 + Math.random() * 220);
      const mote = this.add.circle(sx, sy, 1.8 + Math.random() * 1.4, 0xfef08a, 0.1);
      stage.add(mote);
      this.tweens.add({
        targets: mote,
        y: sy - 28,
        alpha: { from: 0.72, to: 0.05 },
        delay: i * 320,
        duration: 3200 + Math.random() * 1800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Slow majestic Ken Burns breathing on the entire aligned landscape
    this.tweens.add({
      targets: stage,
      scale: 1.06,
      duration: 18000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 6. Subtle moving translucent clouds high in the sunset sky
    const cloudDefs = [
      { x: 140, y: 78, s: 0.9, speed: 9 },
      { x: 640, y: 64, s: 1.08, speed: 12 },
      { x: 1080, y: 108, s: 0.78, speed: 7.5 },
      { x: 380, y: 138, s: 0.62, speed: 6 },
    ];
    for (const def of cloudDefs) {
      const c = this.createSoftCloud(def.x, def.y, def.s);
      this.clouds.push({ obj: c, speed: def.speed, baseY: def.y });
    }

    // 7. Graceful distant bird silhouettes soaring across the sunset sky
    for (let i = 0; i < 6; i++) {
      const gfx = this.add.graphics();
      const baseY = 90 + (i % 3) * 48 + Math.random() * 24;
      gfx.setPosition(i * 220 + 60, baseY);
      this.birds.push({
        gfx,
        speed: 28 + (i % 3) * 11,
        baseY,
        phase: i * 1.4,
        wingSpan: 6 + (i % 3) * 2.2,
        flapRate: 4.5 + (i % 3) * 1.1,
      });
    }

    // 8. Soft cinematic top/bottom warm vignette framing the title & buttons
    //    without obscuring the majestic fantasy castle
    const vignette = this.add.graphics();
    vignette.fillGradientStyle(0x0f172a, 0x0f172a, 0x0f172a, 0x0f172a, 0.24, 0.24, 0, 0);
    vignette.fillRect(0, 0, GAME_WIDTH, 160);
    vignette.fillGradientStyle(0x0f172a, 0x0f172a, 0x0f172a, 0x0f172a, 0, 0, 0.42, 0.42);
    vignette.fillRect(0, GAME_HEIGHT - 220, GAME_WIDTH, 220);

    this.cameras.main.fadeIn(500, 0, 0, 0);
  }

  private addWaterfallEffect(
    container: Phaser.GameObjects.Container,
    x: number,
    topY: number,
    bottomY: number,
    width: number
  ): void {
    const height = bottomY - topY;
    for (let i = 0; i < 5; i++) {
      const offsetX = x - width * 0.38 + (i / 4) * (width * 0.76);
      const streak = this.add.rectangle(
        offsetX,
        topY + (i % 3) * (height * 0.22),
        3 + (i % 2) * 2,
        height * 0.36,
        0xe0f2fe,
        0.42
      );
      container.add(streak);
      this.tweens.add({
        targets: streak,
        y: bottomY - 12,
        alpha: { from: 0.48, to: 0.04 },
        delay: i * 260,
        duration: 1250 + (i % 2) * 220,
        repeat: -1,
        ease: 'Linear',
      });
    }

    const mist = this.add.ellipse(x, bottomY + 4, width * 1.45, 28, 0xf0f9ff, 0.26);
    container.add(mist);
    this.tweens.add({
      targets: mist,
      scaleX: 1.28,
      alpha: 0.12,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createSoftCloud(x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setScale(scale).setAlpha(0.28);
    const puffs = [
      this.add.ellipse(-34, 6, 62, 26, 0xfff7ed),
      this.add.ellipse(0, -4, 78, 34, 0xffedd5),
      this.add.ellipse(36, 6, 58, 24, 0xfff7ed),
    ];
    c.add(puffs);
    return c;
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    if (this.sunRays) {
      this.sunRays.rotation += dt * 0.032;
    }

    // Drift translucent clouds gently across the sky
    for (const cloud of this.clouds) {
      cloud.obj.x += cloud.speed * dt;
      cloud.obj.y = cloud.baseY + Math.sin(this.elapsed * 0.45 + cloud.baseY) * 4;
      if (cloud.obj.x > GAME_WIDTH + 120) {
        cloud.obj.x = -120;
      }
    }

    // Animate flapping bird silhouettes soaring smoothly in the distance
    for (const b of this.birds) {
      b.gfx.x += b.speed * dt;
      b.gfx.y = b.baseY + Math.sin(this.elapsed * 0.9 + b.phase) * 10;
      if (b.gfx.x > GAME_WIDTH + 40) {
        b.gfx.x = -40;
      }

      const flap = Math.sin(this.elapsed * b.flapRate + b.phase) * (b.wingSpan * 0.58);
      const w = b.wingSpan;
      b.gfx.clear();
      b.gfx.lineStyle(2.1, 0x2c1e31, 0.58);
      b.gfx.beginPath();
      b.gfx.moveTo(-w, flap);
      b.gfx.lineTo(-w * 0.35, -Math.abs(flap) * 0.25);
      b.gfx.lineTo(0, 1.5);
      b.gfx.lineTo(w * 0.35, -Math.abs(flap) * 0.25);
      b.gfx.lineTo(w, flap);
      b.gfx.strokePath();
    }
  }
}
