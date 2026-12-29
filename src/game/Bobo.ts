import Phaser from 'phaser';
import type { BoboMood } from './GameConfig.ts';
import { VoiceManager } from './VoiceManager.ts';

export class Bobo extends Phaser.GameObjects.Sprite {
  private hoverTime = 0;
  private mood: BoboMood = 'idle';
  private reactUntil = 0;
  private prevTargetY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'bobo_idle');
    scene.add.existing(this);
    this.setDepth(13);
    this.setScale(0.92);
    this.prevTargetY = y;
  }

  public setMood(mood: BoboMood): void {
    this.mood = mood;
    this.setTexture(`bobo_${mood}`);
  }

  public celebrateBurst(now: number, color = 0x7dd3fc): void {
    this.mood = 'happy';
    this.reactUntil = now + 950;
    for (let i = 0; i < 6; i++) {
      const p = this.scene.add
        .image(this.x, this.y, 'particle')
        .setScale(0.55)
        .setTint(color)
        .setDepth(16);
      const ang = (Math.PI * 2 * i) / 6;
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(ang) * 34,
        y: this.y + Math.sin(ang) * 34,
        alpha: 0,
        scale: 0.1,
        duration: 360,
        onComplete: () => p.destroy(),
      });
    }
  }

  public updateCompanion(
    time: number,
    delta: number,
    targetX: number,
    targetY: number,
    facing: 1 | -1,
    isSpeaking: boolean,
    isCelebrating: boolean,
    dangerNearby = false
  ): void {
    this.hoverTime += delta * 0.0055;
    const targetVy = (targetY - this.prevTargetY) / Math.max(1, delta);
    this.prevTargetY = targetY;

    // Keep clear horizontal separation behind Subhan so Bobo never overlaps him
    const offsetX = -facing * 74;
    // React organically when Subhan jumps or falls!
    const jumpReactY = targetVy < -0.22 ? -18 : targetVy > 0.28 ? -64 : 0;
    const baseOffsetY = isCelebrating
      ? -88 + Math.sin(this.hoverTime * 2.4) * 14
      : Math.min(-42, -52 + jumpReactY) + Math.sin(this.hoverTime) * 10;

    const lerp = Math.min(1, delta * 0.0072);
    const goalX = targetX + offsetX + (dangerNearby ? Math.sin(this.hoverTime * 9) * 5 : 0);
    const goalY = Math.min(targetY - 34, targetY + baseOffsetY);

    this.x = Phaser.Math.Linear(this.x, goalX, lerp);
    this.y = Phaser.Math.Linear(this.y, goalY, lerp);
    this.setFlipX(facing === -1);

    // Subtle flight tilt in direction of movement
    const dx = goalX - this.x;
    this.setAngle(Phaser.Math.Clamp(dx * 0.12, -12, 12));

    const speakingNow = isSpeaking || VoiceManager.isSpeaking();
    if (isCelebrating || time < this.reactUntil) {
      this.setTexture('bobo_happy');
      this.setScale(1.02 + Math.sin(this.hoverTime * 3.5) * 0.05);
    } else if (speakingNow) {
      this.setTexture(Math.sin(this.hoverTime * 5) > 0 ? 'bobo_talk' : `bobo_${this.mood}`);
      this.setScale(0.99);
    } else if (dangerNearby) {
      this.setTexture('bobo_worried');
      this.setScale(0.94 + Math.sin(this.hoverTime * 6) * 0.03);
    } else {
      this.setTexture(`bobo_${this.mood === 'talk' ? 'idle' : this.mood}`);
      this.setScale(0.92);
    }
  }
}
