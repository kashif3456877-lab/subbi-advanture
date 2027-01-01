import Phaser from 'phaser';
import type { BossKind } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import { ShadowKing } from './ShadowKing.ts';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  public kind: BossKind;
  public bossName: string;
  public hp: number;
  public maxHp: number;
  public defeated = false;
  public phase: 1 | 2 = 1;
  private invulnUntil = 0;
  private actionTimer = 1600;
  private arenaMinX: number;
  private arenaMaxX: number;
  private dir: 1 | -1 = -1;
  private hoverY: number;
  private hoverTime = 0;
  private onProjectile: (x: number, y: number, vx: number, vy: number, tint: number) => void;
  private skRig: ShadowKing | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: BossKind,
    bossName: string,
    maxHp: number,
    arenaMinX: number,
    arenaMaxX: number,
    onProjectile: (x: number, y: number, vx: number, vy: number, tint: number) => void
  ) {
    super(scene, x, y, `boss_${kind}`);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = kind;
    this.bossName = bossName;
    this.hp = maxHp;
    this.maxHp = maxHp;
    this.arenaMinX = arenaMinX;
    this.arenaMaxX = arenaMaxX;
    this.hoverY = y - 105;
    this.onProjectile = onProjectile;
    this.setDepth(11);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(86, 94);
    body.setOffset(21, 22);
    if (kind === 'fire_dragon' || kind === 'shadow_king' || kind === 'star_guardian') {
      body.setAllowGravity(false);
    }
    if (kind === 'shadow_king') {
      this.setAlpha(0);
      this.skRig = new ShadowKing(scene, x, y, 0.56).setState('battle');
      this.skRig.setDepth(this.depth + 1);
      this.once(Phaser.GameObjects.Events.DESTROY, () => {
        if (this.skRig) {
          this.skRig.destroy();
          this.skRig = null;
        }
      });
    }
    AudioManager.playSfx('boss_roar');
  }

  public canTakeHit(now: number): boolean {
    return !this.defeated && now >= this.invulnUntil;
  }

  public takeHit(now: number, onDefeated: () => void, damage = 1): boolean {
    if (!this.canTakeHit(now)) return false;
    this.hp = Math.max(0, this.hp - Math.max(1, damage));
    this.invulnUntil = now + 720;
    AudioManager.playSfx('hit');
    this.scene.cameras.main.shake(180, 0.009);

    if (this.skRig) {
      this.skRig.setState('hurt');
    } else {
      this.setTint(0xffffff);
      const staggerTween = { targets: this, scaleX: 1.12, scaleY: 0.88, duration: 95, yoyo: true, ease: 'Quad.easeOut' };
      this.scene.tweens.add(staggerTween);
      this.scene.time.delayedCall(120, () => {
        if (!this.defeated) this.clearTint();
      });
    }

    if (this.hp <= Math.ceil(this.maxHp / 2) && this.phase === 1) {
      this.phase = 2;
      AudioManager.playSfx('boss_roar');
      this.skRig?.setState('transform');
      const waveColor = this.kind === 'star_guardian' ? 0x38bdf8 : this.kind === 'fire_dragon' ? 0xf97316 : 0xc084fc;
      const wave = this.scene.add
        .circle(this.x, this.y, 48, waveColor, 0.22)
        .setStrokeStyle(8, 0xfef08a, 0.95)
        .setDepth(16);
      this.scene.tweens.add({
        targets: wave,
        scale: 4.5,
        alpha: 0,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => wave.destroy(),
      });
    }

    if (this.hp <= 0) {
      this.defeated = true;
      AudioManager.playSfx('boss_defeat');
      const body = this.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, -180);
      body.checkCollision.none = true;
      if (this.skRig) {
        this.skRig.playDefeatDisintegration(() => {
          this.destroy();
          onDefeated();
        });
      } else {
        this.scene.tweens.add({
          targets: this,
          scale: 0.15,
          angle: 540,
          alpha: 0,
          duration: 850,
          onComplete: () => {
            this.destroy();
            onDefeated();
          },
        });
      }
      for (let i = 0; i < 16; i++) {
        const p = this.scene.add.image(this.x, this.y, 'particle').setScale(1.1).setTint(0xfde047).setDepth(20);
        const ang = (Math.PI * 2 * i) / 16;
        this.scene.tweens.add({
          targets: p,
          x: this.x + Math.cos(ang) * 140,
          y: this.y + Math.sin(ang) * 140,
          alpha: 0,
          scale: 0.1,
          duration: 700,
          onComplete: () => p.destroy(),
        });
      }
      return true;
    }
    return false;
  }

  private showAttackTelegraph(color: number, onReady: () => void): void {
    AudioManager.playSfx('boss_telegraph');
    const halo = this.scene.add
      .circle(this.x, this.y, 44, color, 0)
      .setStrokeStyle(6, color, 0.95)
      .setDepth(14);
    this.scene.tweens.add({
      targets: halo,
      scale: 1.9,
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => halo.destroy(),
    });
    if (this.skRig) {
      this.skRig.playAttackPulse();
    } else {
      this.setTint(color);
    }
    this.scene.time.delayedCall(320, () => {
      if (this.defeated || !this.active) return;
      if (!this.skRig) this.clearTint();
      onReady();
    });
  }

  public updateBoss(time: number, delta: number, playerX: number, playerY: number): void {
    if (this.defeated) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.hoverTime += delta * 0.004;
    this.actionTimer -= delta;

    const speedMult = this.phase === 2 ? 1.35 : 1;
    this.setFlipX(playerX > this.x);

    if (this.skRig) {
      this.setAlpha(0);
      this.skRig.setPosition(this.x, this.y).setFlipX(playerX > this.x);
      this.skRig.setAlpha(time < this.invulnUntil && Math.floor(time / 65) % 2 === 0 ? 0.52 : 1);
      if (time >= this.invulnUntil && this.phase === 2) {
        this.skRig.setState('transform');
      } else if (time >= this.invulnUntil) {
        this.skRig.setState('battle');
      }
      this.skRig.updateShadowKing(delta, false, true);
    } else if (time < this.invulnUntil) {
      this.setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.55 : 1);
    } else {
      this.setAlpha(1);
    }

    if (this.kind === 'grum' || this.kind === 'sand_monster' || this.kind === 'ice_beast') {
      const moveSpeed = (this.kind === 'ice_beast' ? 185 : 140) * speedMult;
      if (this.x < this.arenaMinX + 40) this.dir = 1;
      if (this.x > this.arenaMaxX - 40) this.dir = -1;
      body.setVelocityX(this.dir * moveSpeed);

      if (this.actionTimer <= 0) {
        this.actionTimer = this.phase === 2 ? 1750 : 2350;
        const projTint =
          this.kind === 'grum' ? 0x84cc16 : this.kind === 'sand_monster' ? 0xf59e0b : 0x7dd3fc;
        const willJump = body.blocked.down && Math.random() > 0.4;
        this.showAttackTelegraph(projTint, () => {
          if (willJump) {
            body.setVelocityY(-540);
            const angle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
            this.onProjectile(
              this.x,
              this.y - 10,
              Math.cos(angle) * 285 * speedMult,
              Math.sin(angle) * 210,
              projTint
            );
          } else {
            this.dir = playerX < this.x ? -1 : 1;
            this.onProjectile(this.x, this.y + 10, this.dir * 310 * speedMult, -140, projTint);
          }
        });
      }
    } else {
      // Flying bosses: Fire Dragon, Shadow King & Star Guardian (World 6)
      const targetX = Phaser.Math.Clamp(
        this.x + this.dir * (this.kind === 'star_guardian' ? 185 : 160) * speedMult,
        this.arenaMinX + 60,
        this.arenaMaxX - 60
      );
      if (this.x <= this.arenaMinX + 70) this.dir = 1;
      if (this.x >= this.arenaMaxX - 70) this.dir = -1;
      body.setVelocityX((targetX - this.x) * 1.15);
      this.y = this.hoverY + Math.sin(this.hoverTime * (this.kind === 'star_guardian' ? 2.1 : 1.8)) * 58;

      if (this.actionTimer <= 0) {
        this.actionTimer = this.phase === 2 ? 1550 : 2100;
        const projTint =
          this.kind === 'star_guardian'
            ? 0x38bdf8
            : this.kind === 'fire_dragon'
            ? 0xf97316
            : 0xc084fc;
        const count =
          this.kind === 'star_guardian'
            ? this.phase === 2
              ? 4
              : 3
            : this.phase === 2
            ? 3
            : 2;
        this.showAttackTelegraph(projTint, () => {
          const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
          for (let i = 0; i < count; i++) {
            const spread = (i - (count - 1) / 2) * (this.kind === 'star_guardian' ? 0.24 : 0.28);
            this.onProjectile(
              this.x,
              this.y,
              Math.cos(baseAngle + spread) * 295 * speedMult,
              Math.sin(baseAngle + spread) * 295 * speedMult,
              projTint
            );
          }
        });
      }
    }
  }
}
