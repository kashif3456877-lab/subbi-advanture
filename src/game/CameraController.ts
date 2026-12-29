import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './GameConfig.ts';

export type CameraShot =
  | 'wide_establish'
  | 'slow_pan_right'
  | 'slow_pan_left'
  | 'zoom_in'
  | 'dramatic_pullback'
  | 'hero_closeup'
  | 'villain_shake'
  | 'boss_reveal'
  | 'victory_orbit';

/**
 * Reusable cinematic camera rig for Phaser 3 cutscene shots.
 * Supports smooth pans, zooms, shakes, flashes, fades, and clean pause/resume.
 */
export class CameraController {
  private scene: Phaser.Scene;
  private activeTweens: Phaser.Tweens.Tween[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private get cam(): Phaser.Cameras.Scene2D.Camera {
    return this.scene.cameras.main;
  }

  public reset(): void {
    this.stopTweens();
    this.cam.setZoom(1);
    this.cam.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.cam.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  public stopTweens(): void {
    for (const tw of this.activeTweens) {
      if (tw && tw.isPlaying()) tw.stop();
      tw?.remove();
    }
    this.activeTweens = [];
  }

  public applyShot(shot: CameraShot, backdrop?: Phaser.GameObjects.Image | null, durationMs = 5200): void {
    this.reset();
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    if (!backdrop) return;

    const baseScaleX = backdrop.scaleX;
    const baseScaleY = backdrop.scaleY;

    switch (shot) {
      case 'slow_pan_right':
        backdrop.setScale(baseScaleX * 1.12, baseScaleY * 1.12);
        backdrop.setPosition(cx + 52, cy);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            x: cx - 52,
            duration: durationMs,
            ease: 'Sine.easeInOut',
          })
        );
        break;

      case 'slow_pan_left':
        backdrop.setScale(baseScaleX * 1.12, baseScaleY * 1.12);
        backdrop.setPosition(cx - 52, cy);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            x: cx + 52,
            duration: durationMs,
            ease: 'Sine.easeInOut',
          })
        );
        break;

      case 'zoom_in':
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX * 1.16,
            scaleY: baseScaleY * 1.16,
            y: cy - 18,
            duration: durationMs,
            ease: 'Sine.easeInOut',
          })
        );
        break;

      case 'dramatic_pullback':
        backdrop.setScale(baseScaleX * 1.2, baseScaleY * 1.2);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX,
            scaleY: baseScaleY,
            duration: durationMs,
            ease: 'Cubic.easeOut',
          })
        );
        break;

      case 'hero_closeup':
        backdrop.setScale(baseScaleX * 1.14, baseScaleY * 1.14);
        backdrop.setPosition(cx + 38, cy + 12);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX * 1.2,
            scaleY: baseScaleY * 1.2,
            duration: durationMs,
            ease: 'Sine.easeOut',
          })
        );
        break;

      case 'villain_shake':
        backdrop.setScale(baseScaleX * 1.14, baseScaleY * 1.14);
        this.shake(460, 0.011);
        this.flash(260, 192, 132, 252);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX * 1.22,
            scaleY: baseScaleY * 1.22,
            duration: durationMs,
            ease: 'Sine.easeInOut',
          })
        );
        break;

      case 'boss_reveal':
        backdrop.setScale(baseScaleX * 1.1, baseScaleY * 1.1);
        this.shake(520, 0.013);
        this.flash(280, 251, 146, 60);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX * 1.22,
            scaleY: baseScaleY * 1.22,
            y: cy + 20,
            duration: durationMs,
            ease: 'Quad.easeOut',
          })
        );
        break;

      case 'victory_orbit':
        backdrop.setScale(baseScaleX * 1.1, baseScaleY * 1.1);
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            x: cx + 26,
            y: cy - 14,
            scaleX: baseScaleX * 1.15,
            scaleY: baseScaleY * 1.15,
            duration: durationMs * 0.5,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        );
        break;

      case 'wide_establish':
      default:
        this.activeTweens.push(
          this.scene.tweens.add({
            targets: backdrop,
            scaleX: baseScaleX * 1.06,
            scaleY: baseScaleY * 1.06,
            duration: durationMs,
            ease: 'Sine.easeInOut',
          })
        );
        break;
    }
  }

  public fadeIn(durationMs = 380): void {
    this.cam.fadeIn(durationMs, 0, 0, 0);
  }

  public fadeOut(durationMs = 340): void {
    this.cam.fadeOut(durationMs, 0, 0, 0);
  }

  public flash(durationMs = 240, r = 255, g = 255, b = 255): void {
    this.cam.flash(durationMs, r, g, b);
  }

  public shake(durationMs = 380, intensity = 0.01): void {
    this.cam.shake(durationMs, intensity);
  }

  public pause(): void {
    for (const tw of this.activeTweens) {
      if (tw && tw.isPlaying()) tw.pause();
    }
  }

  public resume(): void {
    for (const tw of this.activeTweens) {
      if (tw && tw.isPaused()) tw.resume();
    }
  }

  public destroy(): void {
    this.stopTweens();
  }
}
