import Phaser from 'phaser';
import type { AttackType, EnemyKind, WorldId } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import { ProgressionManager } from './ProgressionManager.ts';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  public kind: EnemyKind;
  public worldId: WorldId;
  public defeated = false;
  public canBeStomped: boolean;
  private hp: number;
  private startX: number;
  private startY: number;
  private patrolMinX: number;
  private patrolMaxX: number;
  private dir: 1 | -1 = -1;
  private moveSpeed: number;
  private jumpTimer = 0;
  private bobTime = Math.random() * Math.PI * 2;
  private stunUntil = 0;
  private hitCooldownUntil = 0;
  private alertCooldownUntil = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: EnemyKind,
    worldId: WorldId,
    patrolRange = 140
  ) {
    super(scene, x, y, `enemy_${kind}_${worldId}`);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = kind;
    this.worldId = worldId;
    this.startX = x;
    this.startY = y;
    this.patrolMinX = x - patrolRange;
    this.patrolMaxX = x + patrolRange;
    this.canBeStomped = kind !== 'armored';
    const diff = ProgressionManager.getDifficultyModifiers();
    this.hp = kind === 'armored' ? 2 : 1;
    this.moveSpeed =
      (kind === 'walker' ? 92 : kind === 'armored' ? 76 : kind === 'jumper' ? 68 : 112) *
      diff.enemySpeedScale;
    this.setDepth(10);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (kind === 'flyer') {
      body.setAllowGravity(false);
      body.setSize(42, 32);
      body.setOffset(11, 10);
    } else if (kind === 'armored') {
      body.setSize(44, 42);
      body.setOffset(8, 12);
    } else {
      body.setSize(40, 38);
      body.setOffset(8, 14);
    }
    body.setVelocityX(this.dir * this.moveSpeed);
  }

  public updateEnemy(time: number, delta: number, playerX?: number, playerY?: number): void {
    if (this.defeated) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.bobTime += delta * 0.005;

    // Knockback slide & hit recovery stun
    if (time < this.stunUntil) {
      body.setVelocityX(body.velocity.x * 0.92);
      return;
    }

    // Subtle player detection so enemies feel alive instead of blindly patrolling!
    const dist =
      playerX !== undefined && playerY !== undefined
        ? Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY)
        : 9999;
    const detected = dist < 245 && Math.abs((playerY ?? this.y) - this.y) < 120;

    if (this.kind === 'flyer') {
      if (this.x <= this.patrolMinX) this.dir = 1;
      if (this.x >= this.patrolMaxX) this.dir = -1;
      if (detected && playerX !== undefined) {
        this.dir = playerX >= this.x ? 1 : -1;
      }
      body.setVelocityX(this.dir * this.moveSpeed * (detected ? 1.18 : 1));
      this.y = this.startY + Math.sin(this.bobTime * 1.6) * 32;
      this.setFlipX(this.dir === 1);
      return;
    }

    if (body.blocked.left || this.x <= this.patrolMinX) this.dir = 1;
    if (body.blocked.right || this.x >= this.patrolMaxX) this.dir = -1;
    if (detected && playerX !== undefined && this.x > this.patrolMinX && this.x < this.patrolMaxX) {
      const targetDir = playerX >= this.x ? 1 : -1;
      if (targetDir !== this.dir && time >= this.alertCooldownUntil) {
        this.dir = targetDir;
        this.alertCooldownUntil = time + 900;
        if (body.blocked.down) {
          body.setVelocityY(-180);
        }
      }
    }

    body.setVelocityX(this.dir * this.moveSpeed * (detected ? 1.22 : 1));
    this.setFlipX(this.dir === 1);

    if (this.kind === 'jumper') {
      this.jumpTimer += delta;
      if (body.blocked.down && this.jumpTimer > (detected ? 920 : 1250)) {
        this.jumpTimer = 0;
        body.setVelocityY(-460);
      }
    }

    // Subtle waddle squash
    const waddle = 1 + Math.sin(this.bobTime * (detected ? 4.2 : 3)) * 0.045;
    this.setScale(waddle, 1 / waddle);
  }

  /**
   * Handles wooden bat impact with directional knockback, hit flash, and combo damage.
   * Returns true if the enemy was defeated.
   */
  public hitByBat(
    sourceX: number,
    attackType: AttackType,
    now: number,
    damageBonus = 0,
    sparkColor?: number
  ): boolean {
    if (this.defeated || now < this.hitCooldownUntil) return false;
    this.hitCooldownUntil = now + 220;

    const heavy = attackType === 'overhead' || attackType === 'spin';
    const dmg = (heavy ? 2 : 1) + damageBonus;
    this.hp -= dmg;
    const pushDir = this.x >= sourceX ? 1 : -1;
    const forceX =
      attackType === 'spin' ? 470 : attackType === 'overhead' ? 430 : attackType === 'fast' ? 320 : 270;
    const forceY = attackType === 'spin' ? -450 : attackType === 'overhead' ? -430 : -240;

    if (this.hp <= 0) {
      this.defeat(true, pushDir, forceX, forceY, heavy);
      return true;
    }

    // Surviving armored enemy takes satisfying knockback & white impact flash
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.stunUntil = now + 320;
    body.setVelocity(pushDir * forceX, forceY);
    AudioManager.playSfx(heavy ? 'hit_heavy' : 'hit');
    this.setTint(0xffffff);
    this.scene.time.delayedCall(120, () => {
      if (!this.defeated) {
        this.clearTint();
      }
    });
    this.spawnImpactSparks(
      sparkColor ?? (attackType === 'spin' ? 0x38bdf8 : heavy ? 0xfb923c : 0xfef08a),
      8
    );
    return false;
  }

  public defeat(
    fromBat: boolean,
    pushDir: 1 | -1 = 1,
    forceX = 280,
    forceY = -360,
    heavy = false
  ): void {
    if (this.defeated) return;
    this.defeated = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.checkCollision.none = true;
    body.setAllowGravity(true);

    if (fromBat) {
      AudioManager.playSfx(heavy ? 'hit_heavy' : 'hit');
      body.setVelocity(pushDir * forceX, forceY);
      this.scene.tweens.add({
        targets: this,
        angle: pushDir * 420,
        alpha: 0,
        duration: 440,
        onComplete: () => this.destroy(),
      });
    } else {
      AudioManager.playSfx('stomp');
      body.setVelocity(0, 0);
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.35,
        scaleY: 0.25,
        alpha: 0,
        duration: 240,
        onComplete: () => this.destroy(),
      });
    }

    this.spawnImpactSparks(heavy ? 0xfb923c : 0xfef08a, heavy ? 10 : 6);
  }

  private spawnImpactSparks(color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.scene.add
        .image(this.x, this.y, 'particle')
        .setScale(0.75)
        .setTint(color)
        .setDepth(15);
      const ang = (Math.PI * 2 * i) / count;
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(ang) * 48,
        y: this.y + Math.sin(ang) * 48,
        alpha: 0,
        scale: 0.1,
        duration: 300,
        onComplete: () => p.destroy(),
      });
    }
  }

  public resetToStart(): void {
    if (this.defeated) return;
    this.setPosition(this.startX, this.startY);
    this.hp = this.kind === 'armored' ? 2 : 1;
    this.clearTint();
  }
}
