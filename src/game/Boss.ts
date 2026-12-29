import Phaser from 'phaser';
import type { BossKind } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';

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
    if (kind === 'fire_dragon' || kind === 'shadow_king') {
      body.setAllowGravity(false);
    }
    AudioManager.playSfx('boss_roar');
  }

  public canTakeHit(now: number): boolean {
    return !this.defeated && now >= this.invulnUntil;
  }

  public takeHit(now: number, onDefeated: () => void): boolean {
    if (!this.canTakeHit(now)) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnUntil = now + 750;
    AudioManager.playSfx('hit');
    this.scene.cameras.main.shake(180, 0.009);

    this.setTint(0xffffff);
    this.scene.time.delayedCall(120, () => {
      if (!this.defeated) this.clearTint();
    });

    if (this.hp <= Math.ceil(this.maxHp / 2) && this.phase === 1) {
      this.phase = 2;
      AudioManager.playSfx('boss_roar');
    }

    if (this.hp <= 0) {
      this.defeated = true;
      AudioManager.playSfx('boss_defeat');
      const body = this.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, -180);
      body.checkCollision.none = true;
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

  public updateBoss(time: number, delta: number, playerX: number, playerY: number): void {
    if (this.defeated) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.hoverTime += delta * 0.004;
    this.actionTimer -= delta;

    const speedMult = this.phase === 2 ? 1.38 : 1;
    this.setFlipX(playerX > this.x);

    if (time < this.invulnUntil) {
      this.setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.55 : 1);
    } else {
      this.setAlpha(1);
    }

    if (this.kind === 'grum' || this.kind === 'sand_monster' || this.kind === 'ice_beast') {
      const moveSpeed = (this.kind === 'ice_beast' ? 190 : 145) * speedMult;
      if (this.x < this.arenaMinX + 40) this.dir = 1;
      if (this.x > this.arenaMaxX - 40) this.dir = -1;
      body.setVelocityX(this.dir * moveSpeed);

      if (this.actionTimer <= 0) {
        this.actionTimer = this.phase === 2 ? 1450 : 2100;
        if (body.blocked.down && Math.random() > 0.42) {
          body.setVelocityY(-540);
          // Aim boss projectile toward player
          const angle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
          const projTint =
            this.kind === 'grum' ? 0x84cc16 : this.kind === 'sand_monster' ? 0xf59e0b : 0x7dd3fc;
          this.onProjectile(
            this.x,
            this.y - 10,
            Math.cos(angle) * 290 * speedMult,
            Math.sin(angle) * 220,
            projTint
          );
        } else {
          // Charge toward player
          this.dir = playerX < this.x ? -1 : 1;
          const projTint =
            this.kind === 'grum' ? 0x84cc16 : this.kind === 'sand_monster' ? 0xf59e0b : 0x7dd3fc;
          this.onProjectile(this.x, this.y + 10, this.dir * 320 * speedMult, -140, projTint);
        }
      }
    } else {
      // Flying bosses: Fire Dragon & Shadow King
      const targetX = Phaser.Math.Clamp(
        this.x + this.dir * 160 * speedMult,
        this.arenaMinX + 60,
        this.arenaMaxX - 60
      );
      if (this.x <= this.arenaMinX + 70) this.dir = 1;
      if (this.x >= this.arenaMaxX - 70) this.dir = -1;
      body.setVelocityX((targetX - this.x) * 1.15);
      this.y = this.hoverY + Math.sin(this.hoverTime * 1.8) * 58;

      if (this.actionTimer <= 0) {
        this.actionTimer = this.phase === 2 ? 1250 : 1850;
        const projTint = this.kind === 'fire_dragon' ? 0xf97316 : 0xc084fc;
        const count = this.phase === 2 ? 3 : 2;
        const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.28;
          this.onProjectile(
            this.x,
            this.y,
            Math.cos(baseAngle + spread) * 310 * speedMult,
            Math.sin(baseAngle + spread) * 310 * speedMult,
            projTint
          );
        }
      }
    }
  }
}
