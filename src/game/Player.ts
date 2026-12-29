import Phaser from 'phaser';
import { PHYSICS, type AttackType, type InputState, type PowerUpKind } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';

export class Player extends Phaser.Physics.Arcade.Sprite {
  public health: number = PHYSICS.MAX_HEALTH;
  public maxHealth: number = PHYSICS.MAX_HEALTH;
  public lives: number = PHYSICS.INITIAL_LIVES;
  public isDead = false;
  public isCelebrating = false;
  public isCrouching = false;
  public isSpeaking = false;
  public facing: 1 | -1 = 1;

  public currentAttackType: AttackType = 'normal';
  public attackActiveUntil = 0;
  public attackCooldownUntil = 0;
  private attackComboStep = 0;
  private attackComboResetUntil = 0;

  public invulnUntil = 0;
  public starUntil = 0;
  public speedUntil = 0;
  public doubleCoinUntil = 0;
  public hurtAnimUntil = 0;
  private landAnimUntil = 0;

  private coyoteUntil = 0;
  private jumpBufferUntil = 0;
  private wasOnGround = false;
  private lastFallSpeed = 0;
  private walkAnimTimer = 0;
  private walkFrame = false;
  private dustTimer = 0;
  private starColorTimer = 0;
  public attackHitbox: Phaser.GameObjects.Zone;
  public nameLabel: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'subbi_idle');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Exact standing hitbox inside 112x112 sprite: cx=56, boots bottom=104 -> (36..76, 28..104)
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(40, 76);
    body.setOffset(36, 28);
    body.setMaxVelocity(PHYSICS.PLAYER_RUN_SPEED * 1.45, PHYSICS.MAX_FALL_SPEED);
    body.setCollideWorldBounds(false);

    this.setDepth(12);
    this.setAngle(0);

    // Always-upright SUBHAN player name label above Tung Tung
    this.nameLabel = scene.add
      .text(x, y - 62, 'SUBHAN', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '16px',
        color: '#fef08a',
        stroke: '#1e293b',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(18);

    this.attackHitbox = scene.add.zone(x + 48, y, 68, 58);
    scene.physics.add.existing(this.attackHitbox, false);
    const hz = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
    hz.setAllowGravity(false);
    hz.enable = false;
  }

  public isInvincible(now: number): boolean {
    return now < this.invulnUntil || now < this.starUntil;
  }

  public hasStar(now: number): boolean {
    return now < this.starUntil;
  }

  public hasSpeed(now: number): boolean {
    return now < this.speedUntil;
  }

  public hasDoubleCoin(now: number): boolean {
    return now < this.doubleCoinUntil;
  }

  private applyHitboxForStance(crouching: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (crouching) {
      // Smaller hitbox while crouching, boots locked at exact y=104!
      body.setSize(42, 50, false);
      body.setOffset(35, 54);
    } else {
      // Standing hitbox, boots locked at exact y=104!
      body.setSize(40, 76, false);
      body.setOffset(36, 28);
    }
  }

  public grantPowerUp(kind: PowerUpKind, now: number): void {
    AudioManager.playSfx('powerup');
    switch (kind) {
      case 'star':
        this.starUntil = Math.max(this.starUntil, now + 9000);
        break;
      case 'speed':
        this.speedUntil = Math.max(this.speedUntil, now + 10000);
        break;
      case 'heart':
        this.health = Math.min(this.maxHealth, this.health + 1);
        break;
      case 'double_coin':
        this.doubleCoinUntil = Math.max(this.doubleCoinUntil, now + 12000);
        break;
    }
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.16,
      scaleY: 1.16,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  public bounce(velocity: number = PHYSICS.BOUNCE_VELOCITY): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(velocity);
    this.isCrouching = false;
    this.applyHitboxForStance(false);
    this.squash(0.88, 1.14);
    this.spawnDust(this.x, this.y + 46, 5);
  }

  public takeDamage(amount: number, sourceX: number, now: number): boolean {
    if (this.isDead || this.isCelebrating || this.isInvincible(now)) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnUntil = now + PHYSICS.INVULN_DURATION_MS;
    this.hurtAnimUntil = now + 340;
    this.isCrouching = false;
    this.applyHitboxForStance(false);
    AudioManager.playSfx('hurt');

    const body = this.body as Phaser.Physics.Arcade.Body;
    const pushDir = this.x < sourceX ? -1 : 1;
    body.setVelocity(pushDir * 270, -390);
    this.scene.cameras.main.shake(170, 0.008);

    if (this.health <= 0) {
      this.die();
    }
    return true;
  }

  public die(): void {
    if (this.isDead) return;
    this.isDead = true;
    this.isCrouching = false;
    this.lives = Math.max(0, this.lives - 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, -520);
    body.checkCollision.none = true;
    this.setAngle(0);
    this.setTexture('subbi_die');
    (this.attackHitbox.body as Phaser.Physics.Arcade.Body).enable = false;
    AudioManager.playSfx('hurt');
  }

  public respawn(x: number, y: number, now: number): void {
    this.isDead = false;
    this.isCelebrating = false;
    this.isCrouching = false;
    this.health = this.maxHealth;
    this.setPosition(x, y);
    this.setAngle(0);
    this.setScale(1, 1);
    this.applyHitboxForStance(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.checkCollision.none = false;
    body.setVelocity(0, 0);
    this.invulnUntil = now + 1600;
    this.setAlpha(1);
    this.clearTint();
    this.setTexture('subbi_idle');
    this.nameLabel.setPosition(x, y - 62);
  }

  public celebrate(): void {
    this.isCelebrating = true;
    this.isCrouching = false;
    this.applyHitboxForStance(false);
    this.setAngle(0);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    body.setVelocityY(-390);
    this.setTexture('subbi_celebrate');
    (this.attackHitbox.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  private squash(sx: number, sy: number): void {
    this.setScale(sx, sy);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 130,
      ease: 'Back.easeOut',
    });
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.scene.add
        .image(x + (Math.random() - 0.5) * 18, y, 'particle')
        .setScale(0.45 + Math.random() * 0.35)
        .setTint(0xf8fafc)
        .setAlpha(0.85)
        .setDepth(9);
      this.scene.tweens.add({
        targets: p,
        x: p.x + (Math.random() - 0.5) * 34,
        y: p.y - 10 - Math.random() * 14,
        alpha: 0,
        scale: 0.1,
        duration: 280 + Math.random() * 120,
        onComplete: () => p.destroy(),
      });
    }
  }

  private triggerBatAttack(time: number, isRunningFast: boolean): void {
    if (time > this.attackComboResetUntil) {
      this.attackComboStep = isRunningFast ? 1 : 0;
    }
    const step = this.attackComboStep % 3;
    this.attackComboStep = (step + 1) % 3;
    this.attackComboResetUntil = time + 950;

    const hzBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;

    if (step === 0) {
      // Normal diagonal swing
      this.currentAttackType = 'normal';
      this.attackActiveUntil = time + 215;
      this.attackCooldownUntil = time + 290;
      hzBody.setSize(68, 58, true);
      AudioManager.playSfx('attack');
      this.squash(1.1, 0.94);
    } else if (step === 1) {
      // Fast horizontal sweep
      this.currentAttackType = 'fast';
      this.attackActiveUntil = time + 165;
      this.attackCooldownUntil = time + 225;
      hzBody.setSize(84, 44, true);
      AudioManager.playSfx('attack_fast');
      this.squash(1.18, 0.9);
      this.spawnDust(this.x + this.facing * 24, this.y + 42, 3);
    } else {
      // Powerful overhead smash!
      this.currentAttackType = 'overhead';
      this.attackActiveUntil = time + 285;
      this.attackCooldownUntil = time + 410;
      hzBody.setSize(76, 86, true);
      AudioManager.playSfx('attack_overhead');
      this.squash(0.92, 1.16);
      this.spawnDust(this.x + this.facing * 28, this.y + 46, 5);
    }
  }

  public updatePlayer(time: number, delta: number, input: InputState, slippery: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Keep Tung Tung & SUBHAN label strictly upright at all times!
    this.setAngle(0);
    this.nameLabel.setVisible(!this.isDead);

    if (this.isDead) {
      return;
    }

    if (this.isCelebrating) {
      this.nameLabel.setPosition(this.x, this.y - 62);
      this.setTexture('subbi_celebrate');
      if (body.blocked.down) {
        body.setVelocityY(-340);
      }
      return;
    }

    const onGround = body.blocked.down || body.touching.down;
    if (onGround) {
      this.coyoteUntil = time + PHYSICS.COYOTE_TIME_MS;
      if (!this.wasOnGround && body.velocity.y >= -15) {
        const impact = Math.min(1, Math.max(0.25, this.lastFallSpeed / PHYSICS.MAX_FALL_SPEED));
        this.landAnimUntil = time + 100 + impact * 55;
        this.squash(1.08 + impact * 0.14, 0.92 - impact * 0.12);
        this.spawnDust(this.x, this.y + 46, Math.round(4 + impact * 5));
        AudioManager.playSfx('land');
      }
      this.lastFallSpeed = 0;
      body.setGravityY(0);
    } else {
      if (body.velocity.y > this.lastFallSpeed) {
        this.lastFallSpeed = body.velocity.y;
      }
      // Natural jump arc tuning: floaty apex hang + snappy weighty fall
      if (Math.abs(body.velocity.y) < PHYSICS.APEX_THRESHOLD) {
        body.setGravityY(-PHYSICS.GRAVITY * (1 - PHYSICS.APEX_GRAVITY_SCALE));
      } else if (body.velocity.y > 0) {
        body.setGravityY(PHYSICS.FALL_GRAVITY_BONUS);
      } else {
        body.setGravityY(0);
      }
    }
    this.wasOnGround = onGround;

    // Crouching state (only on ground, smaller hitbox, blocks accidental jumps!)
    const wantsCrouch = Boolean(input.crouchHeld || (typeof input.moveY === 'number' && input.moveY > 0.55));
    const nextCrouch = onGround && wantsCrouch && time >= this.attackActiveUntil;
    if (nextCrouch !== this.isCrouching) {
      this.isCrouching = nextCrouch;
      this.applyHitboxForStance(nextCrouch);
      if (nextCrouch) {
        this.squash(1.14, 0.88);
      }
    }

    this.nameLabel.setPosition(this.x, this.y - (this.isCrouching ? 36 : 62));

    // Strictly block jump buffering & jumping while crouching!
    if (this.isCrouching) {
      this.jumpBufferUntil = 0;
    } else if (input.jumpPressed) {
      this.jumpBufferUntil = time + PHYSICS.JUMP_BUFFER_MS;
    }

    // Analog joystick (-1..1) merged seamlessly with keyboard digital left/right
    let moveAxis = 0;
    if (input.left && !input.right) {
      moveAxis = -1;
    } else if (input.right && !input.left) {
      moveAxis = 1;
    } else if (typeof input.moveX === 'number' && Math.abs(input.moveX) > 0.01) {
      moveAxis = Phaser.Math.Clamp(input.moveX, -1, 1);
    }

    // Responsive horizontal movement (stronger air control + snappy turnaround boost!)
    const speedBoost = this.hasSpeed(time) ? 1.3 : 1.0;
    const isRunning = (input.runHeld || this.hasSpeed(time)) && !this.isCrouching;
    const crouchScale = this.isCrouching ? 0.42 : 1.0;
    const baseMaxSpeed =
      (isRunning ? PHYSICS.PLAYER_RUN_SPEED : PHYSICS.PLAYER_SPEED) * speedBoost * crouchScale;
    const targetSpeed = moveAxis * baseMaxSpeed;
    const baseAccel = slippery
      ? PHYSICS.PLAYER_ICE_ACCEL
      : onGround
      ? PHYSICS.PLAYER_ACCEL
      : PHYSICS.PLAYER_AIR_ACCEL;
    const drag = slippery ? PHYSICS.PLAYER_ICE_DRAG : PHYSICS.PLAYER_DRAG;

    if (Math.abs(moveAxis) > 0.05) {
      this.facing = moveAxis < 0 ? -1 : 1;
      const reversing =
        Math.abs(body.velocity.x) > 40 && Math.sign(body.velocity.x) !== Math.sign(moveAxis);
      const accel = reversing && !slippery ? baseAccel * PHYSICS.PLAYER_TURN_BOOST : baseAccel;
      body.setDragX(0);
      body.setAccelerationX(Math.sign(moveAxis) * accel);
      if (Math.abs(body.velocity.x) > Math.abs(targetSpeed)) {
        body.setVelocityX(Phaser.Math.Linear(body.velocity.x, targetSpeed, onGround ? 0.28 : 0.16));
      }
    } else {
      body.setAccelerationX(0);
      body.setDragX(onGround ? drag : drag * 0.45);
    }

    // Strict single jump (no accidental double jump & never jumps while crouching!)
    if (!this.isCrouching && time < this.jumpBufferUntil && time < this.coyoteUntil) {
      body.setVelocityY(PHYSICS.JUMP_VELOCITY);
      body.setGravityY(0);
      this.coyoteUntil = 0;
      this.jumpBufferUntil = 0;
      this.squash(0.84, 1.18);
      this.spawnDust(this.x, this.y + 46, 7);
      AudioManager.playSfx('jump');
    }

    // Crisp variable jump height (releasing jump early creates a tight short hop!)
    if (!input.jumpHeld && body.velocity.y < -160) {
      body.setVelocityY(body.velocity.y * Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, delta / 100));
    }

    // 3-move animated wooden bat combo attack!
    if (input.attackPressed && time >= this.attackCooldownUntil) {
      if (this.isCrouching) {
        this.isCrouching = false;
        this.applyHitboxForStance(false);
      }
      this.triggerBatAttack(time, Math.abs(body.velocity.x) > PHYSICS.PLAYER_SPEED * 0.85);
    }

    const hzBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
    if (time < this.attackActiveUntil) {
      hzBody.enable = true;
      const offsetX =
        this.currentAttackType === 'fast'
          ? 56
          : this.currentAttackType === 'overhead'
          ? 46
          : 50;
      const offsetY = this.currentAttackType === 'overhead' ? -4 : 6;
      this.attackHitbox.setPosition(this.x + this.facing * offsetX, this.y + offsetY);
    } else {
      hzBody.enable = false;
    }

    // Flip sprite horizontally cleanly (never rotates!)
    this.setFlipX(this.facing === -1);

    // Smooth upright animation state machine
    const absVx = Math.abs(body.velocity.x);
    if (time < this.attackActiveUntil) {
      this.setTexture(
        this.currentAttackType === 'fast'
          ? 'subbi_attack_fast'
          : this.currentAttackType === 'overhead'
          ? 'subbi_attack_overhead'
          : 'subbi_attack'
      );
    } else if (time < this.hurtAnimUntil) {
      this.setTexture('subbi_hurt');
    } else if (this.isCrouching) {
      this.setTexture('subbi_crouch');
    } else if (!onGround) {
      this.setTexture(body.velocity.y < 0 ? 'subbi_jump' : 'subbi_fall');
    } else if (time < this.landAnimUntil && absVx < 90) {
      this.setTexture('subbi_land');
    } else if (absVx > 32) {
      const sprinting = absVx > PHYSICS.PLAYER_SPEED - 15;
      this.walkAnimTimer += delta * (absVx / 210);
      if (this.walkAnimTimer > (sprinting ? 95 : 130)) {
        this.walkAnimTimer = 0;
        this.walkFrame = !this.walkFrame;
      }
      if (sprinting) {
        this.setTexture(this.walkFrame ? 'subbi_run1' : 'subbi_run2');
        this.dustTimer += delta;
        if (this.dustTimer > 170) {
          this.dustTimer = 0;
          this.spawnDust(this.x - this.facing * 12, this.y + 46, 2);
        }
      } else {
        this.setTexture(this.walkFrame ? 'subbi_walk1' : 'subbi_walk2');
      }
    } else if (this.isSpeaking) {
      // Funny expressive talking bounce when Subhan cracks a joke!
      this.setTexture(Math.sin(time * 0.014) > -0.2 ? 'subbi_talk' : 'subbi_idle');
      const talkBob = Math.sin(time * 0.012) * 0.035;
      this.setScale(1 - talkBob * 0.5, 1 + talkBob);
    } else {
      this.setTexture('subbi_idle');
      const breathe = Math.sin(time * 0.0045) * 0.022;
      this.setScale(1 - breathe * 0.5, 1 + breathe);
    }

    // Star / Speed / Invulnerability visual feedback
    if (this.hasStar(time)) {
      this.starColorTimer += delta;
      const rainbow = [0xfef08a, 0x86efac, 0x7dd3fc, 0xf0abfc, 0xfca5a5];
      this.setTint(rainbow[Math.floor(this.starColorTimer / 75) % rainbow.length]);
      this.setAlpha(1);
    } else if (this.hasSpeed(time)) {
      this.setTint(0xbae6fd);
      this.setAlpha(1);
    } else if (time < this.invulnUntil) {
      this.clearTint();
      this.setAlpha(Math.floor(time / 70) % 2 === 0 ? 0.45 : 1);
    } else {
      this.clearTint();
      this.setAlpha(1);
    }
  }
}
