import Phaser from 'phaser';
import type { BoboMood } from './GameConfig.ts';
import { ProgressionManager } from './ProgressionManager.ts';

interface OrbitSparkle {
  spr: Phaser.GameObjects.Image;
  angle: number;
  speed: number;
  radiusX: number;
  radiusY: number;
  baseScale: number;
  phase: number;
}

/**
 * Bobo — Subhan's adorable full-body luminous blue/turquoise magical fairy companion.
 * Built as an articulated Container so her translucent wings flap smoothly at 60fps,
 * her soft cyan-turquoise aura breathes behind her, tiny sparkles orbit around her,
 * her eyes blink naturally, and her mouth animates ONLY when Bobo herself is speaking.
 */
export class Bobo extends Phaser.GameObjects.Container {
  private aura: Phaser.GameObjects.Image;
  private leftUpperWing: Phaser.GameObjects.Image;
  private leftLowerWing: Phaser.GameObjects.Image;
  private rightUpperWing: Phaser.GameObjects.Image;
  private rightLowerWing: Phaser.GameObjects.Image;
  private bodySprite: Phaser.GameObjects.Image;
  private accessorySprite: Phaser.GameObjects.Image;
  private orbitSparkles: OrbitSparkle[] = [];
  private customAuraTint = 0x38bdf8;
  private customSparkleTint = 0xa5f3fc;

  private hoverTime = 0;
  private wingTime = 0;
  private mood: BoboMood = 'idle';
  private reactUntil = 0;
  private excitedUntil = 0;
  private worriedUntil = 0;
  private sadUntil = 0;
  private angryUntil = 0;
  private surprisedUntil = 0;
  private prevTargetY = 0;
  private sparkleTimer = 0;
  private blinkTimer = 2600;
  private isBlinking = false;
  private baseScale = 0.8;
  private currentFlip = false;
  private photoPoseMood: BoboMood | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, scale = 0.8) {
    super(scene, x, y);
    this.baseScale = scale;
    this.prevTargetY = y;

    // 1. Soft breathing cyan-turquoise magical glow halo behind Bobo
    this.aura = scene.add
      .image(0, -4, 'bobo_aura')
      .setScale(1.06)
      .setAlpha(0.76);

    // 2. Four articulated translucent fairy wings anchored cleanly behind her shoulders
    this.leftUpperWing = scene.add
      .image(-6, 5, 'bobo_wing_upper')
      .setFlipX(true)
      .setOrigin(0.92, 0.72)
      .setScale(0.92);

    this.leftLowerWing = scene.add
      .image(-5, 13, 'bobo_wing_lower')
      .setFlipX(true)
      .setOrigin(0.88, 0.28)
      .setScale(0.88);

    this.rightUpperWing = scene.add
      .image(6, 5, 'bobo_wing_upper')
      .setOrigin(0.08, 0.72)
      .setScale(0.92);

    this.rightLowerWing = scene.add
      .image(5, 13, 'bobo_wing_lower')
      .setOrigin(0.12, 0.28)
      .setScale(0.88);

    // 3. Full-body luminous fairy sprite (116x140 centered) + customizable head accessory layer
    this.bodySprite = scene.add.image(0, 0, 'bobo_idle');
    this.accessorySprite = scene.add.image(0, 0, 'bobo_acc_star_pin').setVisible(false);

    // Add layers in strict back-to-front order
    this.add([
      this.aura,
      this.leftLowerWing,
      this.rightLowerWing,
      this.leftUpperWing,
      this.rightUpperWing,
      this.bodySprite,
      this.accessorySprite,
    ]);

    // 4. Tiny orbiting magical sparkles
    const sparkleDefs = [
      { angle: 0.2, speed: 1.45, rx: 46, ry: 22, scale: 0.62, phase: 0 },
      { angle: 1.6, speed: -1.15, rx: 38, ry: 34, scale: 0.5, phase: 1.4 },
      { angle: 2.9, speed: 1.25, rx: 50, ry: 18, scale: 0.45, phase: 2.7 },
      { angle: 4.1, speed: -1.5, rx: 34, ry: 38, scale: 0.56, phase: 3.9 },
      { angle: 5.3, speed: 1.1, rx: 42, ry: 28, scale: 0.42, phase: 5.0 },
    ];
    for (const def of sparkleDefs) {
      const spr = scene.add.image(0, 0, 'bobo_sparkle').setScale(def.scale).setAlpha(0.8);
      this.add(spr);
      this.orbitSparkles.push({
        spr,
        angle: def.angle,
        speed: def.speed,
        radiusX: def.rx,
        radiusY: def.ry,
        baseScale: def.scale,
        phase: def.phase,
      });
    }

    this.setScale(this.baseScale);
    this.setDepth(13);
    this.applyCustomization();
    const onStyleChanged = () => {
      if (this.active) this.applyCustomization();
    };
    window.addEventListener('bobo-style-changed', onStyleChanged);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      window.removeEventListener('bobo-style-changed', onStyleChanged);
    });
    scene.add.existing(this);
  }

  public applyCustomization(): void {
    const style = ProgressionManager.getBoboStyle();
    const auraSpec = ProgressionManager.getBoboAuraSpec(style.aura);
    this.customAuraTint = auraSpec.auraTint;
    this.customSparkleTint = auraSpec.sparkleTint;

    const uKey = `bobo_wing_upper_${style.wing}`;
    const lKey = `bobo_wing_lower_${style.wing}`;
    if (this.scene.textures.exists(uKey)) {
      this.leftUpperWing.setTexture(uKey);
      this.rightUpperWing.setTexture(uKey);
    }
    if (this.scene.textures.exists(lKey)) {
      this.leftLowerWing.setTexture(lKey);
      this.rightLowerWing.setTexture(lKey);
    }

    if (style.accessory === 'star_pin') {
      this.accessorySprite.setVisible(false);
    } else {
      const aKey = `bobo_acc_${style.accessory}`;
      if (this.scene.textures.exists(aKey)) {
        this.accessorySprite.setTexture(aKey).setVisible(true);
      } else {
        this.accessorySprite.setVisible(false);
      }
    }
    this.accessorySprite.setFlipX(this.currentFlip);
  }

  public setBaseScale(scale: number): this {
    this.baseScale = scale;
    this.setScale(scale);
    return this;
  }

  public setFlipX(flip: boolean): this {
    this.currentFlip = flip;
    this.bodySprite.setFlipX(flip);
    this.accessorySprite.setFlipX(flip);
    return this;
  }

  private setSafeTexture(key: string): void {
    const texKey = this.scene.textures.exists(key) ? key : 'bobo_idle';
    if (this.bodySprite.texture.key !== texKey) {
      this.bodySprite.setTexture(texKey);
    }
  }

  public setMood(mood: BoboMood): void {
    this.mood = mood;
    this.setSafeTexture(`bobo_${mood}`);
  }

  public setPhotoPose(pose: 'idle' | 'celebrate' | 'attack' | 'talk'): void {
    if (pose === 'celebrate') this.photoPoseMood = 'excited';
    else if (pose === 'attack') this.photoPoseMood = 'angry';
    else if (pose === 'talk') this.photoPoseMood = 'happy';
    else this.photoPoseMood = 'idle';
    this.setSafeTexture(`bobo_${this.photoPoseMood}`);
    this.leftUpperWing.setAngle(-18).setScale(0.95, 0.92);
    this.rightUpperWing.setAngle(18).setScale(0.95, 0.92);
    this.leftLowerWing.setAngle(10).setScale(0.9, 0.88);
    this.rightLowerWing.setAngle(-10).setScale(0.9, 0.88);
  }

  public clearPhotoPose(): void {
    this.photoPoseMood = null;
  }

  public showConcern(now: number, durationMs = 2400): void {
    this.mood = 'worried';
    this.worriedUntil = Math.max(this.worriedUntil, now + durationMs);
    this.setSafeTexture('bobo_worried');
    this.scene.tweens.add({
      targets: this,
      y: this.y + 8,
      duration: 180,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  public showSad(now: number, durationMs = 3400): void {
    this.mood = 'sad';
    this.sadUntil = Math.max(this.sadUntil, now + durationMs);
    this.setSafeTexture('bobo_sad');
  }

  public showExcited(now: number, durationMs = 1100): void {
    this.excitedUntil = Math.max(this.excitedUntil, now + durationMs);
    this.setSafeTexture('bobo_excited');
  }

  public showSurprised(now: number, durationMs = 950): void {
    this.surprisedUntil = Math.max(this.surprisedUntil, now + durationMs);
    this.setSafeTexture('bobo_surprised');
  }

  public showAngry(now: number, durationMs = 1000): void {
    this.angryUntil = Math.max(this.angryUntil, now + durationMs);
    this.setSafeTexture('bobo_angry');
  }

  public celebrateBurst(now: number, color = 0x67e8f9, excited = false): void {
    this.mood = excited ? 'excited' : 'happy';
    if (excited) {
      this.excitedUntil = Math.max(this.excitedUntil, now + 1200);
    } else {
      this.reactUntil = Math.max(this.reactUntil, now + 1000);
    }
    if (!this.scene?.textures.exists('bobo_sparkle')) return;
    for (let i = 0; i < 8; i++) {
      const p = this.scene.add
        .image(this.x, this.y, 'bobo_sparkle')
        .setScale(0.75)
        .setTint(color)
        .setDepth(this.depth + 2);
      const ang = (Math.PI * 2 * i) / 8;
      const dist = 42 + (i % 2) * 14;
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(ang) * dist,
        y: this.y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.12,
        angle: 90,
        duration: 440,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnTrailSparkle(tint = 0x99f6e4): void {
    if (!this.scene?.textures.exists('bobo_sparkle')) return;
    const p = this.scene.add
      .image(
        this.x + (Math.random() - 0.5) * 28,
        this.y + 18 + (Math.random() - 0.5) * 14,
        'bobo_sparkle'
      )
      .setScale(0.32 + Math.random() * 0.24)
      .setTint(tint)
      .setAlpha(0.78)
      .setDepth(this.depth - 1);
    this.scene.tweens.add({
      targets: p,
      y: p.y + 20,
      alpha: 0,
      scale: 0.08,
      duration: 500,
      ease: 'Sine.easeOut',
      onComplete: () => p.destroy(),
    });
  }

  public isVisiblyNear(px: number, py: number): boolean {
    if (!this.visible || this.alpha < 0.2) return false;
    return Phaser.Math.Distance.Between(this.x, this.y, px, py) < 420;
  }

  private animateWingsAndAura(
    delta: number,
    activeMood: BoboMood,
    climbing: boolean
  ): void {
    // Wing beat frequency adapts naturally to Bobo's energy and emotion
    const beatSpeed =
      activeMood === 'excited' || activeMood === 'scared'
        ? 0.022
        : activeMood === 'surprised' || activeMood === 'angry' || climbing
        ? 0.0175
        : activeMood === 'sad'
        ? 0.0085
        : activeMood === 'worried'
        ? 0.0155
        : 0.0125;

    this.wingTime += delta * beatSpeed;
    const mainFlap = Math.sin(this.wingTime);
    const lagFlap = Math.sin(this.wingTime - 0.65);

    const upperTilt = (activeMood === 'sad' ? 14 : activeMood === 'scared' ? -8 : 0) + mainFlap * 19;
    const upperWidth = 0.62 + (mainFlap * 0.5 + 0.5) * 0.36;
    const lowerTilt = (activeMood === 'sad' ? 18 : 6) - lagFlap * 14;
    const lowerWidth = 0.62 + (lagFlap * 0.5 + 0.5) * 0.32;

    this.leftUpperWing.setAngle(-upperTilt).setScale(upperWidth, 0.92);
    this.rightUpperWing.setAngle(upperTilt).setScale(upperWidth, 0.92);
    this.leftLowerWing.setAngle(lowerTilt).setScale(lowerWidth, 0.88);
    this.rightLowerWing.setAngle(-lowerTilt).setScale(lowerWidth, 0.88);

    // Subtle luminous aura pulse driven by chosen BoboAuraStyle & shifted gently by emotion
    const auraTint =
      activeMood === 'sad' || activeMood === 'worried'
        ? 0x60a5fa
        : this.customAuraTint;
    const auraAlpha =
      activeMood === 'sad'
        ? 0.45 + Math.sin(this.hoverTime * 1.4) * 0.08
        : activeMood === 'excited'
        ? 0.78 + Math.sin(this.hoverTime * 3.8) * 0.14
        : 0.62 + Math.sin(this.hoverTime * 2.1) * 0.12;
    this.aura.setTint(auraTint).setAlpha(auraAlpha).setScale(1.0 + Math.sin(this.hoverTime * 1.8) * 0.08);

    // Orbiting magical dust sparkles around Bobo
    const dtSec = delta * 0.001;
    const sparkleAlphaBase = activeMood === 'sad' ? 0.35 : 0.85;
    for (const s of this.orbitSparkles) {
      s.angle += s.speed * dtSec;
      const sx = Math.cos(s.angle) * s.radiusX;
      const sy = Math.sin(s.angle * 1.3 + s.phase) * s.radiusY - 2;
      const twinkle = 0.45 + 0.55 * Math.sin(this.hoverTime * 3.4 + s.phase);
      s.spr.setPosition(sx, sy);
      s.spr.setAlpha(sparkleAlphaBase * twinkle);
      s.spr.setScale(s.baseScale * (0.65 + twinkle * 0.45));
      s.spr.setTint(
        activeMood === 'excited'
          ? 0xfef08a
          : activeMood === 'angry'
          ? 0xfecdd3
          : this.customSparkleTint
      );
    }
  }

  private tickBlink(delta: number): void {
    this.blinkTimer -= delta;
    if (this.blinkTimer <= 0) {
      if (this.isBlinking) {
        this.isBlinking = false;
        this.blinkTimer = 2500 + Math.random() * 2100;
      } else {
        this.isBlinking = true;
        this.blinkTimer = 125;
      }
    }
  }

  private applyExpressionAndScale(
    activeMood: BoboMood,
    isBoboSpeaking: boolean,
    scaleMul = 1
  ): void {
    // ONLY animate talking mouth when BOBO herself is actively speaking!
    if (isBoboSpeaking) {
      const mouthOpen = Math.sin(this.hoverTime * 8.2) > -0.15;
      this.setSafeTexture(mouthOpen ? 'bobo_talk' : `bobo_${activeMood === 'talk' ? 'idle' : activeMood}`);
    } else if (
      this.isBlinking &&
      activeMood !== 'happy' &&
      activeMood !== 'excited' &&
      activeMood !== 'scared' &&
      activeMood !== 'surprised'
    ) {
      this.setSafeTexture('bobo_blink');
    } else {
      this.setSafeTexture(`bobo_${activeMood === 'talk' ? 'idle' : activeMood}`);
    }

    const breath = 1 + Math.sin(this.hoverTime * 2.2) * 0.025;
    this.setScale(this.baseScale * scaleMul * breath, this.baseScale * scaleMul * (1 / breath));
  }

  /**
   * Ambient animation loop for Main Menu, Cutscenes, Game Over, and Victory screens
   * so Bobo's full fairy body, wings, sparkles, blinking, and exact lip-sync work everywhere!
   */
  public updateShowcase(
    delta: number,
    options?: {
      isBoboSpeaking?: boolean;
      moodOverride?: BoboMood;
      hoverAmp?: number;
      baseY?: number;
    }
  ): void {
    const dt = Math.min(delta, 50);
    this.hoverTime += dt * 0.0046;
    this.tickBlink(dt);

    const activeMood: BoboMood = options?.moodOverride ?? this.mood;
    const isSpeaking = Boolean(options?.isBoboSpeaking);
    this.animateWingsAndAura(dt, activeMood, false);
    this.applyExpressionAndScale(activeMood, isSpeaking, 1);

    if (options?.baseY !== undefined) {
      const amp = options.hoverAmp ?? (activeMood === 'sad' ? 6 : 11);
      this.y = options.baseY + Math.sin(this.hoverTime * (activeMood === 'sad' ? 0.9 : 1.5)) * amp;
    }
    this.setAngle(Math.sin(this.hoverTime * 1.1) * (activeMood === 'excited' ? 6 : 3.2));
  }

  public updateCompanion(
    time: number,
    delta: number,
    targetX: number,
    targetY: number,
    facing: 1 | -1,
    isBoboSpeaking: boolean,
    isCelebrating: boolean,
    dangerNearby = false,
    focusPoint?: { x: number; y: number; kind: 'secret' | 'enemy' | 'coin' | 'switch' } | null,
    isScared = false,
    isPlayerDead = false
  ): void {
    const dt = Math.min(delta, 50);
    this.hoverTime += dt * 0.005;
    const targetVy = (targetY - this.prevTargetY) / Math.max(1, dt);
    this.prevTargetY = targetY;

    if (this.photoPoseMood) {
      this.animateWingsAndAura(dt, this.photoPoseMood, false);
      return;
    }

    // Determine active emotional state in clear priority order
    let activeMood: BoboMood = this.mood;
    if (isPlayerDead || time < this.sadUntil) {
      activeMood = 'sad';
    } else if (isCelebrating) {
      activeMood = 'happy';
    } else if (time < this.excitedUntil) {
      activeMood = 'excited';
    } else if (time < this.surprisedUntil) {
      activeMood = 'surprised';
    } else if (time < this.angryUntil) {
      activeMood = 'angry';
    } else if (time < this.reactUntil) {
      activeMood = 'happy';
    } else if (isScared) {
      activeMood = 'scared';
    } else if (time < this.worriedUntil || dangerNearby) {
      activeMood = 'worried';
    } else if (focusPoint && (focusPoint.kind === 'secret' || focusPoint.kind === 'switch')) {
      activeMood = 'curious';
    } else if (isBoboSpeaking) {
      activeMood = this.mood === 'talk' ? 'idle' : this.mood;
    }

    // Gentle magical trail sparkles while flying
    this.sparkleTimer += dt;
    const sparkleGap = focusPoint?.kind === 'secret' || activeMood === 'excited' ? 140 : 240;
    if (this.sparkleTimer > sparkleGap) {
      this.sparkleTimer = 0;
      const trailTint =
        activeMood === 'sad' || activeMood === 'worried'
          ? 0x93c5fd
          : activeMood === 'excited' || focusPoint?.kind === 'secret'
          ? 0xfef08a
          : this.customSparkleTint;
      this.spawnTrailSparkle(trailTint);
    }

    this.tickBlink(dt);

    // Smooth figure-8 flight path maintaining comfortable spacing so Bobo never blocks Subhan or coins
    const figure8X = Math.sin(this.hoverTime * 0.85) * 10;
    const figure8Y = Math.sin(this.hoverTime * 1.65) * 9;
    let offsetX = -facing * 86 + figure8X;
    let altBoost = 0;

    if (focusPoint) {
      const fdx = focusPoint.x - targetX;
      if (focusPoint.kind === 'secret' || focusPoint.kind === 'switch') {
        offsetX = Phaser.Math.Clamp(fdx * 0.34, -118, 118);
        altBoost = 10;
      } else if (focusPoint.kind === 'enemy') {
        altBoost = -20;
      }
    }

    const climbing = targetVy < -0.18;
    const jumpReactY = climbing ? -26 : targetVy > 0.28 ? -64 : 0;
    const baseOffsetY = isCelebrating
      ? -96 + Math.sin(this.hoverTime * 2.5) * 14
      : isPlayerDead
      ? -72 + Math.sin(this.hoverTime * 1.1) * 5
      : isScared
      ? -88 + Math.sin(this.hoverTime * 5.2) * 5
      : Math.min(-42, -62 + jumpReactY + altBoost) + figure8Y;

    const lerp = Math.min(1, dt * (focusPoint?.kind === 'secret' ? 0.0085 : 0.0072));
    const jitter =
      activeMood === 'scared'
        ? Math.sin(this.hoverTime * 11) * 4.5
        : activeMood === 'worried'
        ? Math.sin(this.hoverTime * 7) * 2.5
        : 0;
    let goalX = targetX + offsetX + jitter;
    let goalY = Math.min(targetY - 40, targetY + baseOffsetY);

    // Clamp softly inside visible viewport so Bobo always remains clearly readable
    const cam = this.scene.cameras.main;
    if (cam && cam.worldView && cam.worldView.width > 0) {
      goalX = Phaser.Math.Clamp(goalX, cam.worldView.left + 68, cam.worldView.right - 68);
      goalY = Phaser.Math.Clamp(goalY, cam.worldView.top + 92, cam.worldView.bottom - 94);
    }

    this.x = Phaser.Math.Linear(this.x, goalX, lerp);
    this.y = Phaser.Math.Linear(this.y, goalY, lerp);

    // Look toward focus point when nearby, otherwise toward Subhan's facing direction
    if (focusPoint) {
      this.setFlipX(focusPoint.x < this.x);
    } else if (isPlayerDead || activeMood === 'sad' || activeMood === 'worried') {
      this.setFlipX(targetX < this.x);
    } else {
      this.setFlipX(facing === -1);
    }

    // Natural banking flight tilt in direction of movement
    const dx = goalX - this.x;
    this.setAngle(Phaser.Math.Clamp(dx * 0.14 + (this.currentFlip ? -2 : 2), -15, 15));

    this.animateWingsAndAura(dt, activeMood, climbing);
    const moodScale =
      activeMood === 'excited' || isCelebrating
        ? 1.04 + Math.sin(this.hoverTime * 3.8) * 0.04
        : activeMood === 'sad'
        ? 0.96
        : 1.0;
    this.applyExpressionAndScale(activeMood, isBoboSpeaking, moodScale);
  }
}
