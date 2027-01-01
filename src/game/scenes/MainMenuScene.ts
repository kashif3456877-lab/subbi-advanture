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

    // 1. Hand-painted dark atmospheric fantasy castle backdrop
    if (this.textures.exists('bg_sunset')) {
      const bg = this.add.image(0, 0, 'bg_sunset').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
      stage.add(bg);
    } else {
      const sky = this.add.graphics();
      sky.fillGradientStyle(0x0b1220, 0x0b1220, 0x1a2e38, 0x1a2e38, 1);
      sky.fillRect(-cx, -cy, GAME_WIDTH, GAME_HEIGHT);
      stage.add(sky);
    }

    // 2. Subtle silver-blue moonbeam shafts breaking through storm clouds behind the castle
    const moonX = localX(860);
    const moonY = localY(138);
    this.sunRays = this.add.graphics({ x: moonX, y: moonY });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      this.sunRays.fillStyle(0x94a3b8, i % 2 === 0 ? 0.055 : 0.025);
      this.sunRays.beginPath();
      this.sunRays.moveTo(0, 0);
      this.sunRays.lineTo(Math.cos(a - 0.08) * 560, Math.sin(a - 0.08) * 560);
      this.sunRays.lineTo(Math.cos(a + 0.08) * 560, Math.sin(a + 0.08) * 560);
      this.sunRays.closePath();
      this.sunRays.fill();
    }
    stage.add(this.sunRays);

    // Soft cool moonlight pulse halo
    const moonGlow = this.add.circle(moonX, moonY, 82, 0xbcd0de, 0.14);
    stage.add(moonGlow);
    this.tweens.add({
      targets: moonGlow,
      scale: 1.28,
      alpha: 0.06,
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 3. Delicate misty waterfall shimmer aligned with the distant valley waterfall
    this.addWaterfallEffect(stage, localX(628), localY(352), localY(438), 38);

    // 4. Subtle rising teal-slate valley mist drifting around the lower pine forest
    for (let i = 0; i < 5; i++) {
      const mx = localX(280 + i * 190);
      const my = localY(560 + (i % 2) * 28);
      const mistBank = this.add.ellipse(mx, my, 240, 56, 0x1d4042, 0.16);
      stage.add(mistBank);
      this.tweens.add({
        targets: mistBank,
        x: mx + 36,
        alpha: { from: 0.22, to: 0.08 },
        duration: 5200 + i * 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // 5. Subtle glowing warm amber fireflies drifting around the gnarled foreground trees & valley cottages
    const fireflyZones = [
      { x: 140, y: 460, rx: 160, ry: 130 },
      { x: 400, y: 515, rx: 170, ry: 75 },
      { x: 650, y: 560, rx: 180, ry: 65 },
      { x: 1120, y: 470, rx: 150, ry: 120 },
    ];
    for (let i = 0; i < 24; i++) {
      const zone = fireflyZones[i % fireflyZones.length];
      const fx = localX(zone.x + (Math.random() - 0.5) * zone.rx);
      const fy = localY(zone.y + (Math.random() - 0.5) * zone.ry);
      const r = 1.4 + Math.random() * 1.8;
      const halo = this.add.circle(fx, fy, r * 3.0, 0xd4a957, 0.14);
      const core = this.add.circle(fx, fy, r, 0xf2d99b, 0.8);
      stage.add([halo, core]);
      this.tweens.add({
        targets: [halo, core],
        x: fx + (Math.random() - 0.5) * 42,
        y: fy - 16 - Math.random() * 28,
        alpha: { from: 0.78, to: 0.08 },
        duration: 3000 + Math.random() * 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Faint cool atmospheric motes near the castle towers
    for (let i = 0; i < 12; i++) {
      const sx = localX(720 + Math.random() * 320);
      const sy = localY(95 + Math.random() * 210);
      const mote = this.add.circle(sx, sy, 1.5 + Math.random() * 1.2, 0x93c5d4, 0.08);
      stage.add(mote);
      this.tweens.add({
        targets: mote,
        y: sy - 26,
        alpha: { from: 0.45, to: 0.04 },
        delay: i * 320,
        duration: 3400 + Math.random() * 1800,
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

    // 6. Moody drifting storm clouds high across the twilight sky
    const cloudDefs = [
      { x: 140, y: 78, s: 0.9, speed: 8 },
      { x: 640, y: 64, s: 1.08, speed: 11 },
      { x: 1080, y: 108, s: 0.78, speed: 6.5 },
      { x: 380, y: 138, s: 0.62, speed: 5.5 },
    ];
    for (const def of cloudDefs) {
      const c = this.createSoftCloud(def.x, def.y, def.s);
      this.clouds.push({ obj: c, speed: def.speed, baseY: def.y });
    }

    // 7. Distant bird silhouettes soaring across the misty valley sky
    for (let i = 0; i < 6; i++) {
      const gfx = this.add.graphics();
      const baseY = 90 + (i % 3) * 48 + Math.random() * 24;
      gfx.setPosition(i * 220 + 60, baseY);
      this.birds.push({
        gfx,
        speed: 26 + (i % 3) * 10,
        baseY,
        phase: i * 1.4,
        wingSpan: 6 + (i % 3) * 2.2,
        flapRate: 4.5 + (i % 3) * 1.1,
      });
    }

    // 8. Cinematic dark top/bottom vignette framing the title & buttons
    const vignette = this.add.graphics();
    vignette.fillGradientStyle(0x050811, 0x050811, 0x050811, 0x050811, 0.42, 0.42, 0, 0);
    vignette.fillRect(0, 0, GAME_WIDTH, 180);
    vignette.fillGradientStyle(0x050811, 0x050811, 0x050811, 0x050811, 0, 0, 0.52, 0.52);
    vignette.fillRect(0, GAME_HEIGHT - 220, GAME_WIDTH, 220);

    // Main Menu visuals are rendered by the real-time Three.js 3D showcase overlay
    // (Bobo 3D fairy & Tung Tung 3D hero). Phaser stays active behind the curtain for instant
    // zero-reload transitions into 2D gameplay, cutscenes, and world map.
    this.cameras.main.fadeIn(300, 0, 0, 0);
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
        2.5 + (i % 2) * 1.5,
        height * 0.36,
        0x94adb8,
        0.26
      );
      container.add(streak);
      this.tweens.add({
        targets: streak,
        y: bottomY - 12,
        alpha: { from: 0.32, to: 0.03 },
        delay: i * 260,
        duration: 1350 + (i % 2) * 220,
        repeat: -1,
        ease: 'Linear',
      });
    }

    const mist = this.add.ellipse(x, bottomY + 4, width * 1.55, 28, 0x5c7f87, 0.2);
    container.add(mist);
    this.tweens.add({
      targets: mist,
      scaleX: 1.28,
      alpha: 0.08,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createSoftCloud(x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setScale(scale).setAlpha(0.24);
    const puffs = [
      this.add.ellipse(-34, 6, 62, 26, 0x334155),
      this.add.ellipse(0, -4, 78, 34, 0x1e293b),
      this.add.ellipse(36, 6, 58, 24, 0x334155),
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
