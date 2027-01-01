import Phaser from 'phaser';
import { PHYSICS, type AttackType, type InputState, type PowerUpKind } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import { ProgressionManager } from './ProgressionManager.ts';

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
  private excitedUntil = 0;
  private idleDurationMs = 0;
  private idleLookUntil = 0;
  private swimAnimTimer = 0;
  private climbAnimTimer = 0;
  private dodgeActiveUntil = 0;
  private dodgeCooldownUntil = 0;
  private dodgeDir: 1 | -1 = 1;
  private dodgeGhostTimer = 0;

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
    super(scene, x, y, ProgressionManager.getActiveHeroTextureKey('idle'));
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Exact standing hitbox inside 184x144 sprite: cx=92, boots bottom=120 -> (72..112, 44..120)
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(40, 76);
    body.setOffset(72, 44);
    body.setMaxVelocity(PHYSICS.PLAYER_RUN_SPEED * 1.65, PHYSICS.MAX_FALL_SPEED);
    body.setCollideWorldBounds(false);

    // Difficulty bonus health (outfits use genuine drawn artwork, never tint washes!)
    const diff = ProgressionManager.getDifficultyModifiers();
    this.maxHealth = PHYSICS.MAX_HEALTH + diff.maxHealthBonus;
    this.health = this.maxHealth;

    this.setDepth(12);
    this.setAngle(0);

    // Always-upright player name label above active hero (SUBHAN or TUNG TUNG)
    this.nameLabel = scene.add
      .text(x, y - 62, ProgressionManager.getHeroDisplayName(), {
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

  private setPoseTexture(pose: string): void {
    const key = ProgressionManager.getActiveHeroTextureKey(pose);
    if (this.scene.textures.exists(key)) {
      this.setTexture(key);
    } else if (this.scene.textures.exists(`subbi_${pose}`)) {
      this.setTexture(`subbi_${pose}`);
    } else {
      this.setTexture(ProgressionManager.getActiveHeroTextureKey('idle'));
    }
  }

  public triggerExcited(now: number, durationMs = 680): void {
    this.excitedUntil = Math.max(this.excitedUntil, now + durationMs);
  }

  public isDodging(now: number): boolean {
    return now < this.dodgeActiveUntil;
  }

  public isInvincible(now: number): boolean {
    return now < this.invulnUntil || now < this.starUntil || now < this.dodgeActiveUntil;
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
      // Smaller hitbox while crouching, boots locked at exact y=120!
      body.setSize(42, 50, false);
      body.setOffset(71, 70);
    } else {
      // Standing hitbox, boots locked at exact y=120!
      body.setSize(40, 76, false);
      body.setOffset(72, 44);
    }
  }

  public grantPowerUp(kind: PowerUpKind, now: number): void {
    AudioManager.playSfx('powerup');
    this.triggerExcited(now, 850);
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
    const diff = ProgressionManager.getDifficultyModifiers();
    this.health = Math.max(0, this.health - amount);
    this.invulnUntil = now + Math.round(PHYSICS.INVULN_DURATION_MS * diff.invulnScale);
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
    this.setPoseTexture('die');
    (this.attackHitbox.body as Phaser.Physics.Arcade.Body).enable = false;
    AudioManager.playSfx('hurt');
  }

  public respawn(x: number, y: number, now: number): void {
    this.isDead = false;
    this.isCelebrating = false;
    this.isCrouching = false;
    this.dodgeActiveUntil = 0;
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
    this.setPoseTexture('idle');
    this.nameLabel.setPosition(x, y - 62);
  }

  public refreshOutfitAppearance(): void {
    this.clearTint();
    this.nameLabel.setText(ProgressionManager.getHeroDisplayName());
    this.setPoseTexture(this.isCelebrating ? 'celebrate' : 'idle');
  }

  public setPhotoPose(pose: 'idle' | 'celebrate' | 'attack' | 'talk', showLabel: boolean): void {
    const texMap = {
      idle: 'idle',
      celebrate: 'celebrate',
      attack: 'attack_overhead',
      talk: 'talk',
    } as const;
    this.setPoseTexture(texMap[pose]);
    this.nameLabel.setVisible(showLabel);
    this.nameLabel.setPosition(this.x, this.y - 62);
  }

  public celebrate(): void {
    this.isCelebrating = true;
    this.isCrouching = false;
    this.applyHitboxForStance(false);
    this.setAngle(0);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    body.setVelocityY(-390);
    this.setPoseTexture('celebrate');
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

  private spawnSpinWhirlwind(): void {
    const ring = this.scene.add
      .circle(this.x, this.y + 4, 24, 0x38bdf8, 0.18)
      .setStrokeStyle(7, 0xfef08a, 0.95)
      .setDepth(14);
    this.scene.tweens.add({
      targets: ring,
      scale: 3.1,
      alpha: 0,
      duration: 320,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      const p = this.scene.add
        .image(this.x, this.y + 4, 'particle')
        .setScale(0.65)
        .setTint(i % 2 === 0 ? 0x38bdf8 : 0xfef08a)
        .setDepth(15);
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(ang) * 74,
        y: this.y + 4 + Math.sin(ang) * 44,
        alpha: 0,
        scale: 0.1,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  private triggerBatAttack(
    time: number,
    isRunningFast: boolean,
    forceSpin = false,
    isUnderwater = false
  ): void {
    if (!forceSpin && time > this.attackComboResetUntil) {
      this.attackComboStep = isRunningFast ? 1 : 0;
    }
    const step = forceSpin ? 3 : this.attackComboStep % 4;
    this.attackComboStep = (step + 1) % 4;
    this.attackComboResetUntil = time + 1050;

    const combat = ProgressionManager.getCombatStats();
    const reach = combat.reachScale;
    const cd = combat.cooldownScale;
    const hzBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;

    if (step === 0) {
      this.currentAttackType = 'normal';
      this.attackActiveUntil = time + 215;
      this.attackCooldownUntil = time + Math.round(285 * cd);
      hzBody.setSize(Math.round(68 * reach), 58, true);
      AudioManager.playSfx('attack');
      this.squash(1.1, 0.94);
    } else if (step === 1) {
      this.currentAttackType = 'fast';
      this.attackActiveUntil = time + 165;
      this.attackCooldownUntil = time + Math.round(220 * cd);
      hzBody.setSize(Math.round(84 * reach), 46, true);
      AudioManager.playSfx('attack_fast');
      this.squash(1.18, 0.9);
      this.spawnDust(this.x + this.facing * 24, this.y + 42, 3);
    } else if (step === 2) {
      this.currentAttackType = 'overhead';
      this.attackActiveUntil = time + 285;
      this.attackCooldownUntil = time + Math.round(390 * cd);
      hzBody.setSize(Math.round(76 * reach), 88, true);
      AudioManager.playSfx('attack_overhead');
      this.squash(0.92, 1.16);
      this.spawnDust(this.x + this.facing * 28, this.y + 46, 5);
    } else {
      this.currentAttackType = 'spin';
      this.attackActiveUntil = time + 320;
      this.attackCooldownUntil = time + Math.round(460 * cd);
      hzBody.setSize(Math.round(124 * reach), 74, true);
      AudioManager.playSfx('attack_spin');
      this.squash(1.22, 0.9);
      this.spawnSpinWhirlwind();
    }

    // Bat-specific spark / Underwater magical bubble burst!
    const batTint = isUnderwater ? 0x67e8f9 : combat.bat.color;
    for (let i = 0; i < (isUnderwater ? 6 : 3); i++) {
      const p = this.scene.add
        .circle(
          this.x + this.facing * (34 + i * 10),
          this.y + (Math.random() - 0.5) * 30,
          isUnderwater ? 5 + Math.random() * 4 : 4,
          batTint,
          isUnderwater ? 0.72 : 0.85
        )
        .setStrokeStyle(1.5, 0xffffff, 0.8)
        .setDepth(15);
      this.scene.tweens.add({
        targets: p,
        x: p.x + this.facing * (isUnderwater ? 78 : 42),
        y: p.y + (isUnderwater ? -28 : (Math.random() - 0.5) * 24),
        alpha: 0,
        scale: isUnderwater ? 1.45 : 0.25,
        duration: isUnderwater ? 460 : 220,
        onComplete: () => p.destroy(),
      });
    }
  }

  public updatePlayer(
    time: number,
    delta: number,
    input: InputState,
    slippery: boolean,
    isUnderwater = false,
    isClimbing = false
  ): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Keep Tung Tung & SUBHAN label strictly upright at all times!
    this.setAngle(0);
    this.nameLabel.setVisible(!this.isDead);

    if (this.isDead) {
      return;
    }

    if (this.isCelebrating) {
      this.nameLabel.setPosition(this.x, this.y - 62);
      this.setPoseTexture('celebrate');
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
    } else if (!isClimbing) {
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

    // Quick Dodge Dash with brief i-frames and ghost afterimages!
    if (input.dodgePressed && time >= this.dodgeCooldownUntil && !isClimbing) {
      this.isCrouching = false;
      this.applyHitboxForStance(false);
      let dashDir: 1 | -1 = this.facing;
      if (input.left && !input.right) dashDir = -1;
      else if (input.right && !input.left) dashDir = 1;
      else if (typeof input.moveX === 'number' && Math.abs(input.moveX) > 0.2) {
        dashDir = input.moveX < 0 ? -1 : 1;
      }
      this.facing = dashDir;
      this.dodgeDir = dashDir;
      this.dodgeActiveUntil = time + 220;
      this.dodgeCooldownUntil = time + 880;
      this.dodgeGhostTimer = 0;
      AudioManager.playSfx('attack_fast');
      this.squash(1.24, 0.84);
      this.spawnDust(this.x - dashDir * 14, this.y + 44, 6);
    }

    const dodging = time < this.dodgeActiveUntil;
    if (dodging) {
      body.setAccelerationX(0);
      body.setDragX(0);
      body.setVelocityX(this.dodgeDir * 640);
      if (body.velocity.y > 80) body.setVelocityY(80);
      this.dodgeGhostTimer += delta;
      if (this.dodgeGhostTimer >= 48) {
        this.dodgeGhostTimer = 0;
        const ghost = this.scene.add
          .image(this.x, this.y, ProgressionManager.getActiveHeroTextureKey('dodge'))
          .setFlipX(this.facing === -1)
          .setAlpha(0.45)
          .setTint(0x7dd3fc)
          .setDepth(11);
        this.scene.tweens.add({
          targets: ghost,
          alpha: 0,
          scale: 0.94,
          duration: 210,
          onComplete: () => ghost.destroy(),
        });
      }
    }

    // Crouching state (only on ground, smaller hitbox, blocks accidental jumps!)
    const wantsCrouch = Boolean(input.crouchHeld || (typeof input.moveY === 'number' && input.moveY > 0.55));
    const nextCrouch = onGround && !isClimbing && !dodging && wantsCrouch && time >= this.attackActiveUntil;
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
    if (!dodging) {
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
    }

    // Climbing vine ladder overrides gravity smoothly
    if (isClimbing && !dodging) {
      body.setGravityY(-PHYSICS.GRAVITY);
      const climbAxis =
        input.jumpHeld || (typeof input.moveY === 'number' && input.moveY < -0.25)
          ? -1
          : input.crouchHeld || (typeof input.moveY === 'number' && input.moveY > 0.25)
          ? 1
          : 0;
      body.setVelocityY(climbAxis * 225);
      if (Math.abs(climbAxis) > 0) {
        this.climbAnimTimer += delta;
      }
    } else if (isUnderwater) {
      // Underwater buoyant swimming gravity & swim-stroke boost!
      body.setGravityY(-PHYSICS.GRAVITY * 0.72);
      if (body.velocity.y > 240) body.setVelocityY(240);
      if (!this.isCrouching && input.jumpPressed) {
        body.setVelocityY(-345);
        this.squash(0.9, 1.12);
        AudioManager.playSfx('jump');
        const bubble = this.scene.add
          .circle(this.x, this.y + 28, 6, 0xbae6fd, 0.7)
          .setStrokeStyle(1.5, 0xffffff, 0.9)
          .setDepth(9);
        this.scene.tweens.add({
          targets: bubble,
          y: bubble.y - 68,
          alpha: 0,
          scale: 1.4,
          duration: 540,
          onComplete: () => bubble.destroy(),
        });
      }
      if (!this.isCrouching && input.jumpHeld && body.velocity.y > -200) {
        body.setVelocityY(Math.max(-245, body.velocity.y - 26));
      }
      this.swimAnimTimer += delta;
    } else if (!dodging) {
      // Strict single jump on land (no accidental double jump & never jumps while crouching!)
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
    }

    // 4-move animated wooden bat combo attack (+ Shift+F instant spin + underwater bubble strike!)
    if (input.attackPressed && time >= this.attackCooldownUntil && !dodging) {
      if (this.isCrouching) {
        this.isCrouching = false;
        this.applyHitboxForStance(false);
      }
      this.triggerBatAttack(
        time,
        Math.abs(body.velocity.x) > PHYSICS.PLAYER_SPEED * 0.85,
        Boolean(input.runHeld && Math.abs(body.velocity.x) > 120),
        isUnderwater
      );
    }

    const hzBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
    if (time < this.attackActiveUntil) {
      hzBody.enable = true;
      if (this.currentAttackType === 'spin') {
        this.attackHitbox.setPosition(this.x, this.y + 4);
      } else {
        const offsetX =
          this.currentAttackType === 'fast'
            ? 56
            : this.currentAttackType === 'overhead'
            ? 46
            : 50;
        const offsetY = this.currentAttackType === 'overhead' ? -4 : 6;
        this.attackHitbox.setPosition(this.x + this.facing * offsetX, this.y + offsetY);
      }
    } else {
      hzBody.enable = false;
    }

    // Flip sprite horizontally cleanly (spin rapidly flips L/R during whirlwind!)
    if (time < this.attackActiveUntil && this.currentAttackType === 'spin') {
      this.setFlipX(Math.floor(time / 55) % 2 === 0);
    } else {
      this.setFlipX(this.facing === -1);
    }

    // Smooth upright animation state machine (real outfit poses!)
    const absVx = Math.abs(body.velocity.x);
    if (time < this.attackActiveUntil) {
      this.idleDurationMs = 0;
      if (this.currentAttackType === 'spin') {
        this.setPoseTexture(Math.floor(time / 65) % 2 === 0 ? 'spin1' : 'spin2');
      } else if (this.currentAttackType === 'fast') {
        this.setPoseTexture('attack_fast');
      } else if (this.currentAttackType === 'overhead') {
        this.setPoseTexture('attack_overhead');
      } else {
        this.setPoseTexture('attack');
      }
    } else if (dodging) {
      this.idleDurationMs = 0;
      this.setPoseTexture('dodge');
    } else if (time < this.hurtAnimUntil) {
      this.idleDurationMs = 0;
      this.setPoseTexture('hurt');
    } else if (isClimbing) {
      this.idleDurationMs = 0;
      this.setPoseTexture(Math.floor(this.climbAnimTimer / 145) % 2 === 0 ? 'climb1' : 'climb2');
    } else if (this.isCrouching) {
      this.idleDurationMs = 0;
      this.setPoseTexture('crouch');
    } else if (isUnderwater && !onGround) {
      this.idleDurationMs = 0;
      this.setPoseTexture(Math.floor(this.swimAnimTimer / 180) % 2 === 0 ? 'swim1' : 'swim2');
    } else if (!onGround) {
      this.idleDurationMs = 0;
      this.setPoseTexture(body.velocity.y < 0 ? 'jump' : 'fall');
    } else if (time < this.landAnimUntil && absVx < 90) {
      this.setPoseTexture('land');
    } else if (absVx > 32) {
      this.idleDurationMs = 0;
      const sprinting = absVx > PHYSICS.PLAYER_SPEED - 15;
      this.walkAnimTimer += delta * (absVx / 210);
      if (this.walkAnimTimer > (sprinting ? 95 : 130)) {
        this.walkAnimTimer = 0;
        this.walkFrame = !this.walkFrame;
      }
      if (sprinting) {
        this.setPoseTexture(this.walkFrame ? 'run1' : 'run2');
        this.dustTimer += delta;
        if (this.dustTimer > 170) {
          this.dustTimer = 0;
          this.spawnDust(this.x - this.facing * 12, this.y + 46, 2);
        }
      } else {
        this.setPoseTexture(this.walkFrame ? 'walk1' : 'walk2');
      }
    } else if (time < this.excitedUntil) {
      this.setPoseTexture('excited');
      const pop = Math.sin(time * 0.015) * 0.04;
      this.setScale(1 - pop * 0.4, 1 + pop);
    } else if (this.isSpeaking) {
      // Funny expressive talking bounce when Subhan cracks a joke!
      this.setPoseTexture(Math.sin(time * 0.014) > -0.2 ? 'talk' : 'idle');
      const talkBob = Math.sin(time * 0.012) * 0.035;
      this.setScale(1 - talkBob * 0.5, 1 + talkBob);
    } else if (this.health === 1 && !this.isDead) {
      this.setPoseTexture('worried');
      const breathe = Math.sin(time * 0.0065) * 0.025;
      this.setScale(1 - breathe * 0.5, 1 + breathe);
    } else {
      this.idleDurationMs += delta;
      if (this.idleDurationMs > 3200 && time >= this.idleLookUntil) {
        this.idleLookUntil = time + 1600;
        this.idleDurationMs = 0;
      }
      this.setPoseTexture(time < this.idleLookUntil ? 'idle_look' : 'idle');
      const breathe = Math.sin(time * 0.0045) * 0.022;
      this.setScale(1 - breathe * 0.5, 1 + breathe);
    }

    // Star / Speed / Invulnerability visual feedback (NEVER override real outfit artwork!)
    if (this.hasStar(time)) {
      this.starColorTimer += delta;
      const rainbow = [0xfef08a, 0x86efac, 0x7dd3fc, 0xf0abfc, 0xfca5a5];
      this.setTint(rainbow[Math.floor(this.starColorTimer / 75) % rainbow.length]);
      this.setAlpha(1);
    } else if (this.hasSpeed(time)) {
      this.setTint(0xbae6fd);
      this.setAlpha(1);
    } else if (dodging) {
      this.setTint(0xe0f2fe);
      this.setAlpha(0.82);
    } else if (time < this.invulnUntil) {
      this.clearTint();
      this.setAlpha(Math.floor(time / 70) % 2 === 0 ? 0.45 : 1);
    } else {
      this.clearTint();
      this.setAlpha(1);
    }
  }
}
