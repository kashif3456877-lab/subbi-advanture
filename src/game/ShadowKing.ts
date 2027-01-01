import Phaser from 'phaser';

export type ShadowKingState =
  | 'idle'
  | 'float'
  | 'speak'
  | 'summon'
  | 'attack'
  | 'hurt'
  | 'transform'
  | 'battle'
  | 'defeat';

interface SmokePuff {
  spr: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

/**
 * Shadow King — Full articulated dark-fantasy villain rig shared by Cutscenes and Final Boss Battle.
 * Renders the alpha-keyed hand-painted obsidian-armored monarch (`shadow_king_hd`) wrapped in
 * rotating dark arcane rune circles, billowing midnight cloak ribbons, swirling shadow smoke,
 * blazing eye flare glints, and orbiting void casting orbs.
 */
export class ShadowKing extends Phaser.GameObjects.Container {
  private runeRing: Phaser.GameObjects.Image;
  private backAura: Phaser.GameObjects.Image;
  private leftCloak: Phaser.GameObjects.Image;
  private rightCloak: Phaser.GameObjects.Image;
  private bodySprite: Phaser.GameObjects.Image;
  private leftEyeGlow: Phaser.GameObjects.Image;
  private rightEyeGlow: Phaser.GameObjects.Image;
  private leftOrb: Phaser.GameObjects.Image;
  private rightOrb: Phaser.GameObjects.Image;
  private smokePuffs: SmokePuff[] = [];

  private animState: ShadowKingState = 'idle';
  private elapsed = 0;
  private baseScale = 1;
  private baseY = 0;
  private currentFlip = false;
  private smokeTimer = 0;
  private defeatedDisintegrating = false;

  constructor(scene: Phaser.Scene, x: number, y: number, scale = 0.86) {
    super(scene, x, y);
    this.baseScale = scale;
    this.baseY = y;

    const bodyKey = scene.textures.exists('shadow_king_hd')
      ? 'shadow_king_hd'
      : scene.textures.exists('shadow_king')
      ? 'shadow_king'
      : 'boss_shadow_king';

    // 1. Deep swirling shadow aura & arcane rune sigil circle behind the monarch
    this.backAura = scene.add
      .image(0, -10, scene.textures.exists('sk_smoke_plume') ? 'sk_smoke_plume' : 'bobo_aura')
      .setScale(3.6)
      .setAlpha(0.76);

    this.runeRing = scene.add
      .image(0, -68, scene.textures.exists('sk_rune_ring') ? 'sk_rune_ring' : 'particle')
      .setScale(1.18)
      .setAlpha(0.45);

    // 2. Independently billowing tattered midnight cloak ribbons
    const cloakKey = scene.textures.exists('sk_cloak_ribbon') ? 'sk_cloak_ribbon' : 'particle';
    this.leftCloak = scene.add
      .image(-68, 12, cloakKey)
      .setOrigin(0.5, 0.05)
      .setScale(1.3, 1.45)
      .setAlpha(0.82);

    this.rightCloak = scene.add
      .image(68, 12, cloakKey)
      .setFlipX(true)
      .setOrigin(0.5, 0.05)
      .setScale(1.3, 1.45)
      .setAlpha(0.82);

    // 3. Hand-painted transparent obsidian-armored Shadow King body (384x512)
    this.bodySprite = scene.add.image(0, 0, bodyKey);
    if (bodyKey !== 'shadow_king_hd') {
      this.bodySprite.setDisplaySize(320, 420);
    }

    // 4. Pulsing violet-white eye flares synced to the Shadow King's helm eyes
    const eyeKey = scene.textures.exists('sk_eye_glow') ? 'sk_eye_glow' : 'particle';
    this.leftEyeGlow = scene.add.image(-12, -138, eyeKey).setScale(0.68).setAlpha(0.82);
    this.rightEyeGlow = scene.add.image(11, -138, eyeKey).setScale(0.68).setAlpha(0.82);

    // 5. Twin void dark-magic orbs near outstretched clawed gauntlets
    const orbKey = scene.textures.exists('sk_void_orb') ? 'sk_void_orb' : 'particle';
    this.leftOrb = scene.add.image(-118, -58, orbKey).setScale(0.9).setAlpha(0.65);
    this.rightOrb = scene.add.image(124, -64, orbKey).setScale(0.95).setAlpha(0.75);

    this.add([
      this.backAura,
      this.runeRing,
      this.leftCloak,
      this.rightCloak,
      this.bodySprite,
      this.leftEyeGlow,
      this.rightEyeGlow,
      this.leftOrb,
      this.rightOrb,
    ]);

    this.setScale(scale);
    this.setDepth(14);
    scene.add.existing(this);
  }

  public setBaseY(y: number): this {
    this.baseY = y;
    this.y = y;
    return this;
  }

  public setBaseScale(scale: number): this {
    this.baseScale = scale;
    this.setScale(scale);
    return this;
  }

  public setFlipX(flip: boolean): this {
    this.currentFlip = flip;
    this.bodySprite.setFlipX(flip);
    this.leftEyeGlow.x = flip ? -11 : -12;
    this.rightEyeGlow.x = flip ? 12 : 11;
    return this;
  }

  public setState(state: ShadowKingState): this {
    if (this.animState === state) return this;
    this.animState = state;
    if (state === 'hurt') {
      this.bodySprite.setTint(0xf5d0fe);
      this.scene.time.delayedCall(150, () => {
        if (this.active && !this.defeatedDisintegrating) this.bodySprite.clearTint();
      });
    } else if (state === 'transform') {
      this.playSummonBurst();
    }
    return this;
  }

  public playSummonBurst(): void {
    if (!this.scene?.textures.exists('sk_void_orb')) return;
    const ring = this.scene.add
      .circle(this.x, this.y - 30 * this.baseScale, 36, 0x9333ea, 0.16)
      .setStrokeStyle(7, 0xd8b4fe, 0.92)
      .setDepth(this.depth + 2);
    this.scene.tweens.add({
      targets: ring,
      scale: 4.2,
      alpha: 0,
      duration: 620,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  public playAttackPulse(): void {
    this.setState('attack');
    this.scene.tweens.add({
      targets: [this.leftOrb, this.rightOrb],
      scale: 1.9,
      alpha: 1,
      duration: 180,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.scene.tweens.add({
      targets: this.bodySprite,
      scaleX: 1.07,
      scaleY: 0.96,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  public playDefeatDisintegration(onComplete?: () => void): void {
    if (this.defeatedDisintegrating) return;
    this.defeatedDisintegrating = true;
    this.animState = 'defeat';
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: this.baseScale * 1.18,
      y: this.y - 42,
      duration: 980,
      ease: 'Quad.easeIn',
      onComplete: () => {
        onComplete?.();
      },
    });
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14;
      const p = this.scene.add
        .image(this.x, this.y - 30 * this.baseScale, 'sk_void_orb')
        .setScale(0.65)
        .setDepth(this.depth + 3);
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(ang) * 190 * this.baseScale,
        y: this.y + Math.sin(ang) * 170 * this.baseScale,
        alpha: 0,
        scale: 0.08,
        duration: 840,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnSmokeWisp(): void {
    if (!this.scene?.textures.exists('sk_smoke_plume') || this.smokePuffs.length >= 10) return;
    const ox = (Math.random() - 0.5) * 180;
    const oy = 60 + Math.random() * 110;
    const baseS = 0.75 + Math.random() * 0.65;
    const spr = this.scene.add
      .image(ox, oy, 'sk_smoke_plume')
      .setScale(baseS)
      .setAlpha(0.58);
    this.addAt(spr, 1);
    this.smokePuffs.push({
      spr,
      vx: (Math.random() - 0.5) * 26,
      vy: -(28 + Math.random() * 34),
      life: 0,
      maxLife: 1.45 + Math.random() * 0.8,
      baseScale: baseS,
    });
  }

  public updateShadowKing(delta: number, isSpeaking = false, syncYToParent = false): void {
    if (!this.active || this.defeatedDisintegrating) return;
    const dtMs = Math.min(delta, 50);
    const dt = dtMs * 0.001;
    this.elapsed += dt;

    const intense =
      this.animState === 'summon' ||
      this.animState === 'attack' ||
      this.animState === 'transform' ||
      this.animState === 'battle' ||
      isSpeaking;

    // 1. Imposing floating levitation & breathing torso motion
    const bobSpeed = this.animState === 'summon' || this.animState === 'transform' ? 2.4 : 1.45;
    const bobAmp = this.animState === 'defeat' ? 4 : intense ? 14 : 9;
    if (!syncYToParent) {
      this.y = this.baseY + Math.sin(this.elapsed * bobSpeed) * bobAmp;
    }

    const breathX = 1 + Math.sin(this.elapsed * 1.9) * (intense ? 0.032 : 0.018);
    const breathY = 1 + Math.cos(this.elapsed * 1.9) * (intense ? 0.025 : 0.016);
    this.bodySprite.setScale(breathX, breathY);
    this.bodySprite.setAngle(
      this.animState === 'hurt'
        ? Math.sin(this.elapsed * 42) * 5
        : Math.sin(this.elapsed * 1.1) * (this.currentFlip ? -1.8 : 1.8)
    );

    // 2. Rotating dark magic sigil behind crown
    const ringSpin = intense ? 0.65 : 0.22;
    this.runeRing.rotation += dt * ringSpin;
    const targetRingAlpha =
      this.animState === 'summon' || this.animState === 'transform'
        ? 0.92
        : this.animState === 'attack' || this.animState === 'battle'
        ? 0.72
        : isSpeaking
        ? 0.62
        : 0.28;
    this.runeRing.setAlpha(Phaser.Math.Linear(this.runeRing.alpha, targetRingAlpha, dt * 5));
    this.runeRing.setScale(
      (this.animState === 'transform' ? 1.38 : intense ? 1.24 : 1.05) + Math.sin(this.elapsed * 2.8) * 0.06
    );

    // 3. Billowing cloak ribbons swaying behind armor
    const sway = Math.sin(this.elapsed * (intense ? 3.2 : 1.9));
    this.leftCloak.setAngle(12 + sway * (intense ? 11 : 6));
    this.rightCloak.setAngle(-12 + sway * (intense ? 11 : 6));

    // 4. Pulsing menacing eye flares
    const eyePulse = isSpeaking
      ? 0.85 + Math.abs(Math.sin(this.elapsed * 11)) * 0.45
      : intense
      ? 0.88 + Math.sin(this.elapsed * 5.2) * 0.18
      : 0.56 + Math.sin(this.elapsed * 2.6) * 0.16;
    this.leftEyeGlow.setAlpha(Math.min(1, eyePulse)).setScale(intense ? 0.86 : 0.62);
    this.rightEyeGlow.setAlpha(Math.min(1, eyePulse)).setScale(intense ? 0.86 : 0.62);

    // 5. Orbiting gauntlet void energy orbs
    const orbPulse = 0.85 + Math.sin(this.elapsed * 4.5) * 0.22;
    const orbAlpha = intense ? 0.92 : 0.52;
    this.leftOrb
      .setPosition(-122 + Math.cos(this.elapsed * 2.6) * 14, -56 + Math.sin(this.elapsed * 3.1) * 16)
      .setScale(orbPulse * (intense ? 1.18 : 0.82))
      .setAlpha(orbAlpha);
    this.rightOrb
      .setPosition(126 + Math.sin(this.elapsed * 2.4) * 14, -62 + Math.cos(this.elapsed * 2.9) * 16)
      .setScale(orbPulse * (intense ? 1.24 : 0.85))
      .setAlpha(orbAlpha);

    // 6. Swirling back aura breathing
    this.backAura
      .setAlpha((intense ? 0.84 : 0.58) + Math.sin(this.elapsed * 2.2) * 0.12)
      .setScale((intense ? 3.95 : 3.4) + Math.sin(this.elapsed * 1.7) * 0.18);

    // 7. Continuous curling dark smoke wisps
    this.smokeTimer += dt;
    if (this.smokeTimer >= (intense ? 0.16 : 0.28)) {
      this.smokeTimer = 0;
      this.spawnSmokeWisp();
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const p = this.smokePuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.spr.destroy();
        this.smokePuffs.splice(i, 1);
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.spr.x += p.vx * dt;
      p.spr.y += p.vy * dt;
      p.spr.setScale(p.baseScale * (1 + ratio * 0.55));
      p.spr.setAlpha((1 - ratio) * 0.52);
    }
  }
}
