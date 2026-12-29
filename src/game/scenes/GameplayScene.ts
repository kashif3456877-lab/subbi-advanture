import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PHYSICS,
  type InputState,
  type PowerUpKind,
  type WorldId,
} from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { BanterManager, type BanterCategory } from '../BanterManager.ts';
import { Boss } from '../Boss.ts';
import { Bobo } from '../Bobo.ts';
import { buildLevelEndingCutscene } from '../CutsceneManager.ts';
import { DialogueManager } from '../DialogueManager.ts';
import { Enemy } from '../Enemy.ts';
import { buildLevel, type LevelData } from '../LevelManager.ts';
import { Player } from '../Player.ts';
import { SaveManager } from '../SaveManager.ts';
import { StoryProgressManager } from '../StoryProgressManager.ts';
import { UIManager } from '../UIManager.ts';
import { VoiceManager } from '../VoiceManager.ts';
import { getWorldConfig, type WorldConfig } from '../WorldManager.ts';

interface BlockSprite extends Phaser.Physics.Arcade.Image {
  blockKind?: 'break' | 'question';
  reward?: 'coins' | PowerUpKind;
  used?: boolean;
}

export class GameplayScene extends Phaser.Scene {
  private worldId: WorldId = 1;
  private levelId = 1;
  private worldCfg!: WorldConfig;
  private levelData!: LevelData;

  private player!: Player;
  private bobo!: Bobo;
  private boss: Boss | null = null;
  private enemies: Enemy[] = [];
  private weatherDots: Array<{ rect: Phaser.GameObjects.Arc; speedX: number; speedY: number }> = [];
  private butterflies: Array<{ spr: Phaser.GameObjects.Image; baseY: number; phase: number; speed: number }> = [];

  private groundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private blockGroup!: Phaser.Physics.Arcade.StaticGroup;
  private movingGroup!: Phaser.Physics.Arcade.Group;
  private springGroup!: Phaser.Physics.Arcade.StaticGroup;
  private coinGroup!: Phaser.Physics.Arcade.Group;
  private powerUpGroup!: Phaser.Physics.Arcade.Group;
  private hazardGroup!: Phaser.Physics.Arcade.StaticGroup;
  private projectileGroup!: Phaser.Physics.Arcade.Group;
  private checkpointSprite: Phaser.Physics.Arcade.Sprite | null = null;
  private checkpointReached = false;
  private respawnX = 170;
  private respawnY = 480;
  private goalSprite!: Phaser.Physics.Arcade.Sprite;
  private sunRays: Phaser.GameObjects.Graphics | null = null;

  private coins = 0;
  private score = 0;
  private coinStreak = 0;
  private lastCoinTime = 0;
  private totalLevelCoins = 0;
  private elapsedMs = 0;
  private isPaused = false;
  private isLevelOver = false;
  private lastHudPush = 0;
  private triggeredGuides = new Set<string>();
  private idleElapsedMs = 0;
  private idleCooldownUntil = 0;
  private banterCooldownUntil = 0;
  private heroJokeNextAt = 24000;
  private wasDangerNearby = false;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyF!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;
  private keyJ!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyPauseP!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private jumpWasDown = false;
  private attackWasDown = false;

  constructor() {
    super({ key: 'GameplayScene' });
  }

  private showIntroBanner = false;
  private introLockRemainingMs = 0;

  public init(data: { worldId?: WorldId; levelId?: number; showIntroBanner?: boolean }): void {
    this.worldId = data.worldId ?? 1;
    this.levelId = Math.max(1, Math.min(5, data.levelId ?? 1));
    this.showIntroBanner = Boolean(data.showIntroBanner);
    this.introLockRemainingMs = this.showIntroBanner ? 1450 : 0;
    this.worldCfg = getWorldConfig(this.worldId);
    this.levelData = buildLevel(this.worldId, this.levelId);
    this.coins = 0;
    this.score = 0;
    this.coinStreak = 0;
    this.lastCoinTime = 0;
    this.elapsedMs = 0;
    this.isPaused = false;
    this.isLevelOver = false;
    this.checkpointReached = false;
    this.respawnX = this.levelData.spawnX;
    this.respawnY = this.levelData.spawnY;
    this.enemies = [];
    this.boss = null;
    this.weatherDots = [];
    this.butterflies = [];
    this.sunRays = null;
    this.triggeredGuides.clear();
    this.idleElapsedMs = 0;
    this.idleCooldownUntil = 0;
    this.banterCooldownUntil = 0;
    this.heroJokeNextAt = 24000;
    this.wasDangerNearby = false;
  }

  public create(): void {
    DialogueManager.resetLevelTriggers();
    UIManager.clearTouchState();
    SaveManager.setLastPlayed(this.worldId, this.levelId);

    this.physics.world.setBounds(0, 0, this.levelData.worldWidth, this.levelData.worldHeight + 240);
    this.physics.world.gravity.y = PHYSICS.GRAVITY;

    AudioManager.playMusic(this.levelData.isBossLevel ? 'boss' : this.worldCfg.music);

    this.drawBackground();

    this.groundGroup = this.physics.add.staticGroup();
    this.blockGroup = this.physics.add.staticGroup();
    this.movingGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    this.springGroup = this.physics.add.staticGroup();
    this.coinGroup = this.physics.add.group({ allowGravity: false });
    this.powerUpGroup = this.physics.add.group({ allowGravity: false });
    this.hazardGroup = this.physics.add.staticGroup();
    this.projectileGroup = this.physics.add.group({ allowGravity: false });

    this.buildGeometry();
    this.buildEntities();
    this.setupWeather();
    this.setupInput();
    this.setupCollisions();

    this.cameras.main.setBounds(0, 0, this.levelData.worldWidth, this.levelData.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.1);
    this.cameras.main.setDeadzone(110, 65);
    this.cameras.main.fadeIn(420, 0, 0, 0);

    // Dramatic level-start opening cinematic right after cutscene transition
    if (this.showIntroBanner) {
      this.cameras.main.setZoom(1.07);
      this.tweens.add({
        targets: this.cameras.main,
        zoom: 1,
        duration: 1250,
        ease: 'Sine.easeOut',
      });
    }
    if (this.showIntroBanner || (this.worldId === 1 && this.levelId === 1)) {
      const banner = this.add
        .text(GAME_WIDTH / 2, 165, `DUNIYA ${this.worldId} — ${this.worldCfg.name.toUpperCase()}\nLEVEL ${this.levelId} — ${this.levelData.name.toUpperCase()}`, {
          fontFamily: 'Fredoka, Nunito, sans-serif',
          fontSize: '30px',
          color: '#fef08a',
          stroke: '#0f172a',
          strokeThickness: 7,
          align: 'center',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(40)
        .setAlpha(0)
        .setScale(0.86);
      this.tweens.add({
        targets: banner,
        alpha: 1,
        scale: 1,
        duration: 420,
        ease: 'Back.easeOut',
        hold: 1900,
        yoyo: true,
        onComplete: () => banner.destroy(),
      });
    }

    this.pushHud(0, true);
  }

  private drawBackground(): void {
    const top = Phaser.Display.Color.HexStringToColor(this.worldCfg.skyTop).color;
    const bottom = Phaser.Display.Color.HexStringToColor(this.worldCfg.skyBottom).color;
    const sunColor = Phaser.Display.Color.HexStringToColor(this.worldCfg.sunColor).color;
    const nearHill = Phaser.Display.Color.HexStringToColor(this.worldCfg.nearHillColor).color;

    const bgKey =
      this.worldId === 1
        ? 'bg_world_1'
        : this.worldId === 2
        ? 'bg_world_2'
        : this.worldId === 3
        ? 'bg_world_3'
        : this.worldId === 4
        ? 'bg_world_4'
        : this.worldId === 5
        ? 'bg_dark_castle'
        : null;

    if (bgKey && this.textures.exists(bgKey)) {
      this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, bgKey)
        .setDisplaySize(GAME_WIDTH * 1.12, GAME_HEIGHT * 1.06)
        .setScrollFactor(0.05)
        .setDepth(-25);
      // Very subtle atmospheric tint so foreground sprites & coins read effortlessly
      this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0f172a, 0.08)
        .setScrollFactor(0)
        .setDepth(-24);
    } else {
      const sky = this.add.graphics().setScrollFactor(0).setDepth(-25);
      sky.fillGradientStyle(top, top, bottom, bottom, 1);
      sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.add
        .circle(1050, 126, 56, sunColor)
        .setScrollFactor(0.02)
        .setDepth(-23)
        .setStrokeStyle(4, this.worldId === 1 ? 0xf59e0b : sunColor, 0.45);
    }

    // Animated diagonal golden sunlight shafts
    if (this.worldId === 1 || this.worldId === 2) {
      this.sunRays = this.add.graphics({ x: 1050, y: 120 }).setScrollFactor(0).setDepth(-22);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        this.sunRays.fillStyle(0xfef08a, 0.09);
        this.sunRays.beginPath();
        this.sunRays.moveTo(0, 0);
        this.sunRays.lineTo(Math.cos(a - 0.1) * 420, Math.sin(a - 0.1) * 420);
        this.sunRays.lineTo(Math.cos(a + 0.1) * 420, Math.sin(a + 0.1) * 420);
        this.sunRays.closePath();
        this.sunRays.fill();
      }
    }

    // Animated cascading waterfall ribbons + mist in Green Valley!
    if (this.worldId === 1) {
      [780, 1680, 2900, 4420].forEach((wx) => {
        const fall = this.add.rectangle(wx, 455, 44, 310, 0x7dd3fc, 0.45).setScrollFactor(0.35).setDepth(-19);
        this.tweens.add({
          targets: fall,
          alpha: 0.28,
          duration: 580,
          yoyo: true,
          repeat: -1,
        });
        for (let s = 0; s < 3; s++) {
          const streak = this.add
            .rectangle(wx - 10 + s * 10, 320 + s * 60, 6, 65, 0xffffff, 0.65)
            .setScrollFactor(0.35)
            .setDepth(-18.5);
          this.tweens.add({
            targets: streak,
            y: 590,
            alpha: 0.1,
            delay: s * 220,
            duration: 950,
            repeat: -1,
          });
        }
        const mist = this.add.ellipse(wx, 610, 84, 32, 0xffffff, 0.52).setScrollFactor(0.35).setDepth(-18);
        this.tweens.add({
          targets: mist,
          scaleX: 1.25,
          alpha: 0.25,
          duration: 900,
          yoyo: true,
          repeat: -1,
        });
      });
    }

    // Soft parallax drifting clouds
    for (let i = 0; i < 8; i++) {
      const cx = i * 360 + 90;
      const cy = 68 + (i % 3) * 44;
      const cloud = this.add
        .image(cx, cy, 'cloud')
        .setScrollFactor(0.1)
        .setDepth(-21)
        .setScale(0.58 + (i % 3) * 0.18)
        .setAlpha(this.worldId === 5 ? 0.2 : 0.72);
      this.tweens.add({
        targets: cloud,
        x: cx + 48,
        duration: 4800 + (i % 4) * 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Subtle foreground rolling meadow hills giving parallax separation against the painted backdrop
    const nearG = this.add.graphics().setScrollFactor(0.42).setDepth(-17);
    for (let x = -80; x < this.levelData.worldWidth * 0.65 + 800; x += 310) {
      nearG.fillStyle(nearHill, 0.55);
      nearG.fillEllipse(x, 665, 420, 210);
    }

    // Fluttering golden butterflies for Green Valley life!
    if (this.worldId === 1) {
      for (let i = 0; i < 8; i++) {
        const bf = this.add
          .image(i * 420 + 240, 320 + (i % 3) * 60, 'butterfly')
          .setScale(0.95)
          .setDepth(8);
        this.butterflies.push({
          spr: bf,
          baseY: bf.y,
          phase: i * 1.3,
          speed: 35 + (i % 3) * 14,
        });
      }
    }
  }

  private buildGeometry(): void {
    // Background trees & world structures
    for (const d of this.levelData.decos) {
      this.add
        .image(d.x, d.y, `deco_${this.worldId}`)
        .setOrigin(0.5, 1)
        .setScale(d.scale)
        .setDepth(2);
    }

    // Environmental story props (cottages, picket fences, wooden signs, bushes, flowers)
    for (const prop of this.levelData.props) {
      const spr = this.add
        .image(prop.x, prop.y, prop.key)
        .setOrigin(0.5, 1)
        .setScale(prop.scale ?? 1)
        .setDepth(prop.key === 'prop_cottage' ? 1.5 : prop.key === 'prop_flowers' ? 5.5 : 3);
      if (prop.key === 'prop_flowers') {
        this.tweens.add({
          targets: spr,
          scaleX: (prop.scale ?? 1) * 1.05,
          duration: 1400 + (prop.x % 400),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // Ground segments
    for (const g of this.levelData.grounds) {
      const tile = this.add
        .tileSprite(g.x + g.w / 2, g.y + g.h / 2, g.w, g.h, `ground_${this.worldId}`)
        .setDepth(4);
      this.physics.add.existing(tile, true);
      this.groundGroup.add(tile);
    }

    // Animated hazards (water / lava / spikes / sandpit / void)
    const hazColor = Phaser.Display.Color.HexStringToColor(this.worldCfg.hazardColor).color;
    for (const h of this.levelData.hazards) {
      const rect = this.add
        .rectangle(h.x + h.w / 2, h.y + h.h / 2, h.w, h.h, hazColor, this.worldId === 5 ? 0.45 : 0.9)
        .setDepth(6);
      this.physics.add.existing(rect, true);
      this.hazardGroup.add(rect);

      if (this.worldId === 1 || this.worldId === 4) {
        for (let wx = h.x; wx < h.x + h.w; wx += 42) {
          const waveW = Math.min(38, h.x + h.w - wx);
          const crest = this.add
            .ellipse(
              wx + waveW / 2,
              h.y + 8,
              waveW,
              12,
              this.worldId === 1 ? 0xbae6fd : 0xfde047,
              0.85
            )
            .setDepth(7);
          this.tweens.add({
            targets: crest,
            y: h.y + 14,
            duration: 680 + (wx % 240),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      }
    }

    // Moving platforms
    for (const mp of this.levelData.movingPlatforms) {
      const plat = this.movingGroup.create(mp.x, mp.y, `platform_${this.worldId}`) as Phaser.Physics.Arcade.Image;
      plat.setDepth(5);
      const body = plat.body as Phaser.Physics.Arcade.Body;
      body.setImmovable(true);
      body.setAllowGravity(false);
      this.tweens.add({
        targets: plat,
        x: mp.x + mp.dx,
        y: mp.y + mp.dy,
        duration: mp.durationMs,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Question & Breakable blocks
    for (const b of this.levelData.blocks) {
      const tex = b.kind === 'break' ? 'block_break' : 'block_question';
      const spr = this.blockGroup.create(b.x, b.y, tex) as BlockSprite;
      spr.blockKind = b.kind;
      spr.reward = b.reward;
      spr.used = false;
      spr.setDepth(6);
      spr.refreshBody();
      if (b.kind === 'question') {
        this.tweens.add({
          targets: spr,
          scaleX: 1.04,
          scaleY: 1.04,
          duration: 650,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // Spring bounce mushrooms
    for (const s of this.levelData.springs) {
      const spr = this.springGroup.create(s.x, s.y, 'spring') as Phaser.Physics.Arcade.Image;
      spr.setDepth(6);
      spr.refreshBody();
    }

    // Checkpoint flag
    if (this.levelData.checkpoint) {
      this.checkpointSprite = this.physics.add
        .staticSprite(this.levelData.checkpoint.x, this.levelData.checkpoint.y, 'checkpoint_off')
        .setDepth(6);
    }

    // Grand Finish Star Gate
    this.goalSprite = this.physics.add
      .staticSprite(this.levelData.goalX, this.levelData.goalY, 'finish_gate')
      .setDepth(6);
    if (this.levelData.isBossLevel) {
      this.goalSprite.setVisible(false);
      (this.goalSprite.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    } else {
      this.tweens.add({
        targets: this.goalSprite,
        y: this.levelData.goalY - 6,
        duration: 1300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private buildEntities(): void {
    this.totalLevelCoins = this.levelData.coins.length;
    for (const c of this.levelData.coins) {
      const coin = this.coinGroup.create(c.x, c.y, 'coin') as Phaser.Physics.Arcade.Image;
      coin.setDepth(7);
      this.tweens.add({
        targets: coin,
        y: c.y - 9,
        scaleX: 0.72,
        duration: 720 + (c.x % 240),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const p of this.levelData.powerUps) {
      this.spawnPowerUp(p.x, p.y, p.kind, false);
    }

    for (const e of this.levelData.enemies) {
      const enemy = new Enemy(this, e.x, e.y, e.kind, this.worldId, e.patrolRange);
      this.enemies.push(enemy);
    }

    this.player = new Player(this, this.levelData.spawnX, this.levelData.spawnY);
    this.bobo = new Bobo(this, this.levelData.spawnX - 58, this.levelData.spawnY - 46);

    if (this.levelData.isBossLevel && this.levelData.bossArena) {
      const ba = this.levelData.bossArena;
      this.boss = new Boss(
        this,
        ba.spawnX,
        ba.spawnY,
        this.worldCfg.bossKind,
        this.worldCfg.bossName,
        this.worldCfg.bossMaxHp,
        ba.minX,
        ba.maxX,
        (px, py, vx, vy, tint) => this.spawnBossProjectile(px, py, vx, vy, tint)
      );
    }
  }

  private spawnPowerUp(x: number, y: number, kind: PowerUpKind, popUp: boolean): void {
    const tex = `power_${kind}`;
    const spr = this.powerUpGroup.create(x, y, tex) as Phaser.Physics.Arcade.Image;
    spr.setData('kind', kind);
    spr.setDepth(8);
    if (popUp) {
      this.tweens.add({
        targets: spr,
        y: y - 58,
        duration: 360,
        ease: 'Back.easeOut',
      });
    } else {
      this.tweens.add({
        targets: spr,
        y: y - 10,
        duration: 980,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private spawnBossProjectile(x: number, y: number, vx: number, vy: number, tint: number): void {
    if (this.isLevelOver || !this.boss || this.boss.defeated) return;
    const orb = this.projectileGroup.create(x, y, 'projectile') as Phaser.Physics.Arcade.Image;
    orb.setTint(tint);
    orb.setDepth(11);
    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(vx, vy);
    this.time.delayedCall(3800, () => {
      if (orb.active) orb.destroy();
    });
  }

  private spawnConfettiBurst(x: number, y: number, count = 18): void {
    const colors = [0xfef08a, 0x4ade80, 0x38bdf8, 0xf43f5e, 0xc084fc];
    for (let i = 0; i < count; i++) {
      const p = this.add
        .image(x, y, 'particle')
        .setScale(0.65)
        .setTint(colors[i % colors.length])
        .setDepth(26);
      const ang = Math.random() * Math.PI * 2;
      const dist = 55 + Math.random() * 115;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 40,
        alpha: 0,
        scale: 0.15,
        duration: 620 + Math.random() * 260,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private setupWeather(): void {
    const colorMap: Record<WorldConfig['weather'], number> = {
      leaves: 0x86efac,
      sand: 0xfde68a,
      snow: 0xffffff,
      embers: 0xfb923c,
      sparkles: 0xd8b4fe,
    };
    for (let i = 0; i < 20; i++) {
      const r = this.add
        .circle(
          Math.random() * GAME_WIDTH,
          Math.random() * GAME_HEIGHT,
          this.worldCfg.weather === 'snow' ? 4 : 3.2,
          colorMap[this.worldCfg.weather]
        )
        .setScrollFactor(0)
        .setAlpha(0.65)
        .setDepth(24);
      this.weatherDots.push({
        rect: r,
        speedX: this.worldCfg.weather === 'sand' ? -130 : this.worldCfg.weather === 'leaves' ? -30 : -18,
        speedY: this.worldCfg.weather === 'embers' ? -70 : 38 + Math.random() * 32,
      });
    }
  }

  private setupInput(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.cursors = kb.createCursorKeys();
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyF = kb.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    this.keyX = kb.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyPauseP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(this.player, this.movingGroup);
    this.physics.add.collider(this.player, this.blockGroup, (_p, b) => {
      this.onBlockHit(b as BlockSprite);
    });

    this.physics.add.collider(this.enemies, this.groundGroup);
    this.physics.add.collider(this.enemies, this.movingGroup);
    this.physics.add.collider(this.enemies, this.blockGroup);

    if (this.boss) {
      this.physics.add.collider(this.boss, this.groundGroup);
    }

    // Spring bounce
    this.physics.add.overlap(this.player, this.springGroup, (_p, s) => {
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      if (pBody.velocity.y >= -40 && !this.player.isDead) {
        this.player.bounce(PHYSICS.SPRING_VELOCITY);
        this.score += 50;
        this.resetIdleTimer();
        AudioManager.playSfx('spring');
        this.bobo.celebrateBurst(this.time.now, 0xf472b6);
        const spr = s as Phaser.GameObjects.Image;
        this.tweens.add({ targets: spr, scaleY: 0.6, duration: 90, yoyo: true });
        if (Math.random() < 0.45) {
          this.tryContextBanter('big_jump', this.time.now);
        }
      }
    });

    // Coins with escalating combo chime & sparkle!
    this.physics.add.overlap(this.player, this.coinGroup, (_p, c) => {
      const coin = c as Phaser.Physics.Arcade.Image;
      if (!coin.active) return;
      const now = this.time.now;
      if (now - this.lastCoinTime < 900) {
        this.coinStreak = Math.min(10, this.coinStreak + 1);
      } else {
        this.coinStreak = 0;
      }
      this.lastCoinTime = now;

      const gain = this.player.hasDoubleCoin(now) ? 2 : 1;
      this.coins += gain;
      this.score += gain * 10;
      AudioManager.playCoin(this.coinStreak);
      this.spawnFloatingText(coin.x, coin.y - 12, `+${gain}`, '#fde047');

      if (this.coinStreak === 4) {
        this.bobo.celebrateBurst(now, 0xfde047);
      }
      coin.destroy();
    });

    // Power-ups
    this.physics.add.overlap(this.player, this.powerUpGroup, (_p, item) => {
      const spr = item as Phaser.Physics.Arcade.Image;
      if (!spr.active) return;
      const kind = spr.getData('kind') as PowerUpKind;
      this.player.grantPowerUp(kind, this.time.now);
      this.score += 250;
      this.bobo.celebrateBurst(this.time.now, 0x38bdf8);
      this.spawnConfettiBurst(spr.x, spr.y, 12);
      const label =
        kind === 'star'
          ? 'Super Star!'
          : kind === 'speed'
          ? 'Speed Boost!'
          : kind === 'heart'
          ? '+1 Heart!'
          : 'Double Coins!';
      this.spawnFloatingText(spr.x, spr.y - 18, label, '#7dd3fc');
      spr.destroy();
    });

    // Checkpoint
    if (this.checkpointSprite) {
      this.physics.add.overlap(this.player, this.checkpointSprite, () => {
        if (!this.checkpointReached && this.levelData.checkpoint) {
          this.checkpointReached = true;
          this.respawnX = this.levelData.checkpoint.x;
          this.respawnY = this.levelData.checkpoint.y - 44;
          this.checkpointSprite!.setTexture('checkpoint_on');
          this.score += 500;
          AudioManager.playSfx('checkpoint');
          this.spawnConfettiBurst(this.respawnX, this.respawnY - 12, 18);
          this.bobo.celebrateBurst(this.time.now, 0x4ade80);
          this.spawnFloatingText(this.respawnX, this.respawnY - 30, 'Checkpoint! +500', '#86efac');
          this.resetIdleTimer();
          DialogueManager.show('cp_hit', 'bobo', 'Shabash Subhan! Padav mehfooz ho gaya!', {
            voiceText: 'शाबाश सुभान! पड़ाव सुरक्षित हो गया!',
            mood: 'happy',
            autoDismissMs: 3600,
            oncePerLevel: true,
          });
        }
      });
    }

    // Hazards
    this.physics.add.overlap(this.player, this.hazardGroup, () => {
      if (!this.player.isDead && !this.isLevelOver) {
        if (this.player.hasStar(this.time.now)) {
          this.player.bounce(-640);
        } else {
          this.player.die();
        }
      }
    });

    // Enemies vs player
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => {
      const enemy = e as Enemy;
      if (enemy.defeated || this.player.isDead || this.isLevelOver) return;
      const now = this.time.now;
      if (this.player.hasStar(now)) {
        enemy.defeat(true);
        this.coins += 2;
        this.score += 150;
        return;
      }
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const isStomp = pBody.velocity.y > 40 && this.player.y < enemy.y - 12;
      if (isStomp && enemy.canBeStomped) {
        enemy.defeat(false);
        this.player.bounce(PHYSICS.BOUNCE_VELOCITY);
        this.coins += 1;
        this.score += 100;
        this.spawnFloatingText(enemy.x, enemy.y - 24, '+100!', '#fde047');
        this.bobo.celebrateBurst(now, 0xfde047);
      } else {
        this.player.takeDamage(1, enemy.x, now);
      }
    });

    // Bat 3-move combo attack vs enemies (with real knockback & heavy overhead smash!)
    this.physics.add.overlap(this.player.attackHitbox, this.enemies, (_hz, e) => {
      const enemy = e as Enemy;
      if (enemy.defeated) return;
      const move = this.player.currentAttackType;
      const defeated = enemy.hitByBat(this.player.x, move, this.time.now);
      this.resetIdleTimer();
      this.cameras.main.shake(move === 'overhead' ? 140 : 80, move === 'overhead' ? 0.007 : 0.004);
      if (defeated) {
        this.coins += 2;
        this.score += move === 'overhead' ? 220 : 150;
        this.spawnFloatingText(
          enemy.x,
          enemy.y - 26,
          move === 'overhead' ? 'DHAMAKA! +220' : move === 'fast' ? 'ZAP! +150' : 'POW! +150',
          move === 'overhead' ? '#fb923c' : '#fef08a'
        );
        this.bobo.celebrateBurst(this.time.now, move === 'overhead' ? 0xfb923c : 0xfef08a);
        if (Math.random() < 0.35) {
          this.tryContextBanter('combat_win', this.time.now);
        }
      } else {
        this.spawnFloatingText(enemy.x, enemy.y - 26, 'TAK!', '#fde047');
      }
    });

    this.physics.add.overlap(this.player.attackHitbox, this.blockGroup, (_hz, b) => {
      this.breakOrTriggerBlock(b as BlockSprite);
    });

    this.physics.add.overlap(this.player.attackHitbox, this.projectileGroup, (_hz, orb) => {
      AudioManager.playSfx('hit');
      this.score += 75;
      this.resetIdleTimer();
      this.spawnFloatingText(
        (orb as Phaser.GameObjects.Image).x,
        (orb as Phaser.GameObjects.Image).y,
        'SMASH!',
        '#e0f2fe'
      );
      orb.destroy();
    });

    // Boss interactions
    if (this.boss) {
      const bossRef = this.boss;
      this.physics.add.overlap(this.player, bossRef, () => {
        if (bossRef.defeated || this.player.isDead || this.isLevelOver) return;
        const now = this.time.now;
        const pBody = this.player.body as Phaser.Physics.Arcade.Body;
        const isStomp = pBody.velocity.y > 30 && this.player.y < bossRef.y - 26;
        if (isStomp || this.player.hasStar(now)) {
          bossRef.takeHit(now, () => this.onBossDefeated());
          this.score += 500;
          this.player.bounce(PHYSICS.BOUNCE_VELOCITY * 1.05);
          this.spawnFloatingText(bossRef.x, bossRef.y - 60, 'OUCH! +500', '#fde047');
        } else {
          this.player.takeDamage(1, bossRef.x, now);
        }
      });

      this.physics.add.overlap(this.player.attackHitbox, bossRef, () => {
        if (!bossRef.defeated && bossRef.canTakeHit(this.time.now)) {
          const heavy = this.player.currentAttackType === 'overhead';
          bossRef.takeHit(this.time.now, () => this.onBossDefeated());
          if (heavy && !bossRef.defeated) {
            this.cameras.main.shake(170, 0.01);
          }
          this.score += heavy ? 700 : 500;
          this.spawnFloatingText(
            bossRef.x,
            bossRef.y - 60,
            heavy ? 'DHAMAKA! +700' : 'WHACK! +500',
            heavy ? '#fb923c' : '#fef08a'
          );
        }
      });
    }

    this.physics.add.overlap(this.player, this.projectileGroup, (_p, orb) => {
      if (this.player.isDead || this.isLevelOver) return;
      if (this.player.hasStar(this.time.now)) {
        orb.destroy();
        return;
      }
      this.player.takeDamage(1, (orb as Phaser.GameObjects.Image).x, this.time.now);
      orb.destroy();
    });

    // Star Gate Goal
    this.physics.add.overlap(this.player, this.goalSprite, () => {
      if (!this.isLevelOver && !this.player.isDead && this.goalSprite.visible) {
        this.completeLevel();
      }
    });
  }

  private onBlockHit(block: BlockSprite): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    if (pBody.blocked.up || pBody.touching.up) {
      if (Math.abs(this.player.x - block.x) < 42 && this.player.y > block.y) {
        this.breakOrTriggerBlock(block);
      } else {
        AudioManager.playSfx('bump');
      }
    }
  }

  private breakOrTriggerBlock(block: BlockSprite): void {
    if (!block.active || block.used) return;
    if (block.blockKind === 'break') {
      block.used = true;
      this.score += 50;
      AudioManager.playSfx('break');
      for (let i = 0; i < 6; i++) {
        const chip = this.add
          .image(block.x, block.y, 'particle')
          .setScale(0.8)
          .setTint(0xd08b43)
          .setDepth(15);
        this.tweens.add({
          targets: chip,
          x: block.x + (Math.random() - 0.5) * 110,
          y: block.y + (Math.random() - 0.8) * 90,
          alpha: 0,
          duration: 380,
          onComplete: () => chip.destroy(),
        });
      }
      this.coins += 1;
      block.destroy();
    } else if (block.blockKind === 'question') {
      block.used = true;
      this.tweens.killTweensOf(block);
      block.setScale(1);
      block.setTexture('block_used');
      this.tweens.add({ targets: block, y: block.y - 10, duration: 90, yoyo: true });
      if (block.reward && block.reward !== 'coins') {
        this.spawnPowerUp(block.x, block.y - 36, block.reward, true);
        AudioManager.playSfx('powerup');
        this.bobo.celebrateBurst(this.time.now, 0x38bdf8);
      } else {
        this.coins += 3;
        this.score += 100;
        AudioManager.playCoin(3);
        this.spawnFloatingText(block.x, block.y - 34, '+3 Coins!', '#fde047');
        this.bobo.celebrateBurst(this.time.now, 0xfde047);
      }
    }
  }

  private onBossDefeated(): void {
    this.score += 2000;
    AudioManager.playSfx('star');
    this.spawnConfettiBurst(this.goalSprite.x, this.goalSprite.y - 40, 26);
    DialogueManager.show('boss_down', 'bobo', 'Hum jeet gaye Subhan! Ab jadui darwaze mein chalo!', {
      voiceText: 'हम जीत गए, सुभान! अब जादुई दरवाज़े में चलो!',
      mood: 'happy',
      autoDismissMs: 5200,
    });
    this.goalSprite.setVisible(true);
    (this.goalSprite.body as Phaser.Physics.Arcade.StaticBody).enable = true;
    this.goalSprite.setScale(0.2);
    this.tweens.add({
      targets: this.goalSprite,
      scale: 1,
      duration: 500,
      ease: 'Back.easeOut',
    });
    this.spawnFloatingText(this.goalSprite.x, this.goalSprite.y - 95, 'Star Gate Open!', '#fde047');
  }

  private completeLevel(): void {
    this.isLevelOver = true;
    this.player.celebrate();
    this.spawnConfettiBurst(this.player.x, this.player.y - 30, 32);
    AudioManager.playSfx('star');
    AudioManager.playMusic('victory');

    const timeSec = Math.round(this.elapsedMs / 1000);
    const timeBonus = Math.max(0, 120 - timeSec) * 10;
    const finalScore = this.score + timeBonus + 500;
    this.score = finalScore;

    const ratio = this.totalLevelCoins > 0 ? this.coins / this.totalLevelCoins : 1;
    const stars = this.levelData.isBossLevel ? 3 : ratio >= 0.65 ? 3 : ratio >= 0.35 ? 2 : 1;

    StoryProgressManager.recordLevelComplete(
      this.worldId,
      this.levelId,
      stars,
      this.coins,
      finalScore,
      timeSec,
      this.levelData.isBossLevel
    );

    const hasNext = StoryProgressManager.getNextLevel(this.worldId, this.levelId) !== null;
    const levelCompleteInfo = {
      worldId: this.worldId,
      levelId: this.levelId,
      stars,
      coins: this.coins,
      totalLevelCoins: this.totalLevelCoins,
      score: finalScore,
      timeSec,
      isBoss: this.levelData.isBossLevel,
      hasNext,
    };

    // Every completed level plays its own unique cinematic ending cutscene before Level Complete!
    this.time.delayedCall(950, () => {
      DialogueManager.clear();
      this.scene.start('CutsceneScene', {
        payload: buildLevelEndingCutscene(this.worldId, this.levelId, levelCompleteInfo),
      });
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '23px',
        color,
        stroke: '#1e293b',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({
      targets: label,
      y: y - 50,
      alpha: 0,
      duration: 720,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  public setPaused(paused: boolean): void {
    if (this.isLevelOver) return;
    this.isPaused = paused;
    this.physics.world.isPaused = paused;
    if (paused) {
      VoiceManager.stop();
      this.tweens.pauseAll();
      UIManager.setScreen('PAUSED');
    } else {
      this.tweens.resumeAll();
      UIManager.setScreen('PLAYING');
    }
  }

  private readInput(): InputState {
    const touchEdges = UIManager.consumeTouchEdges();
    const t = UIManager.touchState;

    const kbLeft = Boolean(this.cursors?.left.isDown || this.keyA?.isDown);
    const kbRight = Boolean(this.cursors?.right.isDown || this.keyD?.isDown);
    const kbCrouch = Boolean(this.cursors?.down.isDown || this.keyS?.isDown);
    const kbJumpDown = Boolean(
      !kbCrouch && (this.cursors?.up.isDown || this.cursors?.space.isDown || this.keyW?.isDown)
    );
    const kbAttackDown = Boolean(this.keyF?.isDown || this.keyX?.isDown || this.keyJ?.isDown);
    const kbRun = Boolean(this.keyShift?.isDown);

    const jumpPressed = (kbJumpDown && !this.jumpWasDown) || touchEdges.jumpPressed;
    const attackPressed = (kbAttackDown && !this.attackWasDown) || touchEdges.attackPressed;
    this.jumpWasDown = kbJumpDown;
    this.attackWasDown = kbAttackDown;

    return {
      left: kbLeft || t.left,
      right: kbRight || t.right,
      crouchHeld: kbCrouch || Boolean(t.crouchHeld),
      moveX: t.moveX ?? 0,
      moveY: t.moveY ?? 0,
      jumpHeld: kbJumpDown || t.jumpHeld,
      jumpPressed,
      attackPressed,
      runHeld: kbRun || t.runHeld,
    };
  }

  private resetIdleTimer(): void {
    this.idleElapsedMs = 0;
  }

  private canRunIdleOrBanter(time: number): boolean {
    if (this.isPaused || this.isLevelOver || this.player.isDead) return false;
    if (this.boss && !this.boss.defeated) return false;
    if (this.introLockRemainingMs > 0) return false;
    if (DialogueManager.getCurrent() !== null) return false;
    return time >= this.banterCooldownUntil;
  }

  private tryContextBanter(category: BanterCategory, time: number): void {
    if (!this.canRunIdleOrBanter(time)) return;
    const pair = BanterManager.pickContextBanter(category);
    this.banterCooldownUntil = time + 18000;
    DialogueManager.playSequence(`ctx_${pair.id}_${Math.floor(time)}`, pair.lines, (line) => {
      if (line.speaker === 'bobo' && line.mood) {
        this.bobo.setMood(line.mood);
      }
    });
  }

  public update(time: number, delta: number): void {
    if (
      (this.keyPauseP && Phaser.Input.Keyboard.JustDown(this.keyPauseP)) ||
      (this.keyEsc && Phaser.Input.Keyboard.JustDown(this.keyEsc))
    ) {
      this.setPaused(!this.isPaused);
    }
    if (this.isPaused) return;

    const dt = Math.min(delta, 50);
    if (!this.isLevelOver) {
      this.elapsedMs += dt;
    }

    if (this.sunRays) {
      this.sunRays.rotation += dt * 0.00014;
    }

    // Weather particles
    for (const w of this.weatherDots) {
      w.rect.x += (w.speedX * dt) / 1000;
      w.rect.y += (w.speedY * dt) / 1000;
      if (w.rect.x < -10) w.rect.x = GAME_WIDTH + 10;
      if (w.rect.y > GAME_HEIGHT + 10) w.rect.y = -10;
      if (w.rect.y < -10) w.rect.y = GAME_HEIGHT + 10;
    }

    // Fluttering butterflies
    for (const bf of this.butterflies) {
      bf.phase += dt * 0.004;
      bf.spr.x += (bf.speed * dt) / 1000;
      bf.spr.y = bf.baseY + Math.sin(bf.phase * 2.2) * 18;
      bf.spr.setScale(0.75 + Math.abs(Math.sin(bf.phase * 5)) * 0.35, 0.95);
      if (bf.spr.x > this.levelData.worldWidth) bf.spr.x = 60;
    }

    const input: InputState =
      this.introLockRemainingMs > 0
        ? {
            left: false,
            right: false,
            jumpHeld: false,
            jumpPressed: false,
            attackPressed: false,
            runHeld: false,
          }
        : this.readInput();
    if (this.introLockRemainingMs > 0) {
      this.introLockRemainingMs = Math.max(0, this.introLockRemainingMs - dt);
      UIManager.consumeTouchEdges();
    }
    // Track player inactivity for the 30-second funny idle system!
    const isActiveInput =
      input.left ||
      input.right ||
      Boolean(input.crouchHeld) ||
      Math.abs(input.moveX ?? 0) > 0.1 ||
      Math.abs(input.moveY ?? 0) > 0.15 ||
      input.jumpHeld ||
      input.jumpPressed ||
      input.attackPressed;

    if (isActiveInput) {
      this.idleElapsedMs = 0;
    } else if (!this.isLevelOver && !this.player.isDead && !(this.boss && !this.boss.defeated)) {
      this.idleElapsedMs += dt;
      if (
        this.idleElapsedMs >= 30000 &&
        time >= this.idleCooldownUntil &&
        this.canRunIdleOrBanter(time)
      ) {
        this.idleElapsedMs = 0;
        this.idleCooldownUntil = time + 35000;
        this.banterCooldownUntil = time + 14000;
        const pair = BanterManager.pickIdleBanter();
        DialogueManager.playSequence(`idle_${pair.id}_${Math.floor(time)}`, pair.lines, (line) => {
          if (line.speaker === 'bobo' && line.mood) {
            this.bobo.setMood(line.mood);
          }
        });
      }
    }

    // Occasional charming hero joke while exploring
    if (this.elapsedMs >= this.heroJokeNextAt && this.canRunIdleOrBanter(time)) {
      this.heroJokeNextAt = this.elapsedMs + 42000;
      this.tryContextBanter('hero_joke', time);
    }

    this.player.isSpeaking = DialogueManager.getCurrent()?.speaker === 'subbi';
    this.player.updatePlayer(time, dt, input, this.worldCfg.slippery);

    // Bobo guide triggers (Roman Urdu subtitle + Hindi Devanagari voice)
    for (const trig of this.levelData.guideTriggers) {
      if (!this.triggeredGuides.has(trig.id) && this.player.x >= trig.x) {
        this.triggeredGuides.add(trig.id);
        this.bobo.setMood(trig.mood);
        DialogueManager.show(trig.id, 'bobo', trig.text, {
          voiceText: trig.voiceText,
          mood: trig.mood,
          autoDismissMs: 5200,
          oncePerLevel: true,
        });
      }
    }

    const dangerNearby = this.enemies.some(
      (e) =>
        e.active &&
        !e.defeated &&
        Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < 210
    );
    if (dangerNearby && !this.wasDangerNearby) {
      this.tryContextBanter('enemy_near', time);
    }
    this.wasDangerNearby = dangerNearby;

    if (
      this.worldId === 1 &&
      this.levelId === 1 &&
      !this.triggeredGuides.has('secret_found_toast') &&
      this.player.x > 2740 &&
      this.player.x < 3060 &&
      this.player.y > 520
    ) {
      this.triggeredGuides.add('secret_found_toast');
      AudioManager.playSfx('secret');
      this.score += 300;
      this.resetIdleTimer();
      this.bobo.celebrateBurst(time, 0xfef08a);
      this.spawnFloatingText(this.player.x, this.player.y - 72, 'Khazana Mil Gaya! +300', '#fef08a');
      this.tryContextBanter('treasure', time);
    }

    this.bobo.updateCompanion(
      time,
      dt,
      this.player.x,
      this.player.y,
      this.player.facing,
      DialogueManager.getCurrent()?.speaker === 'bobo',
      this.player.isCelebrating,
      dangerNearby
    );

    for (const enemy of this.enemies) {
      if (enemy.active) {
        enemy.updateEnemy(time, dt);
      }
    }

    if (this.boss && !this.boss.defeated) {
      this.boss.updateBoss(time, dt, this.player.x, this.player.y);
    }

    // Fall off bottom check
    if (this.player.y > this.levelData.worldHeight + 130) {
      if (!this.player.isDead) {
        this.player.die();
      }
      if (this.player.lives > 0) {
        this.player.respawn(this.respawnX, this.respawnY, time);
        this.enemies.forEach((e) => e.resetToStart());
      } else {
        this.isLevelOver = true;
        this.scene.start('GameOverScene', {
          worldId: this.worldId,
          levelId: this.levelId,
          coins: this.coins,
          score: this.score,
        });
        return;
      }
    }

    if (time - this.lastHudPush > 85) {
      this.pushHud(time, false);
    }
  }

  private pushHud(time: number, initial: boolean): void {
    this.lastHudPush = time;
    UIManager.update({
      ...(initial ? { screen: 'PLAYING' as const, levelComplete: null, gameOverInfo: null } : {}),
      worldId: this.worldId,
      levelId: this.levelId,
      worldName: this.worldCfg.name,
      levelName: this.levelData.name,
      coins: this.coins,
      score: this.score,
      totalLevelCoins: this.totalLevelCoins,
      lives: this.player.lives,
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      timeSec: Math.floor(this.elapsedMs / 1000),
      activePowerUps: {
        starSec: Math.max(0, Math.ceil((this.player.starUntil - time) / 1000)),
        speedSec: Math.max(0, Math.ceil((this.player.speedUntil - time) / 1000)),
        doubleCoinSec: Math.max(0, Math.ceil((this.player.doubleCoinUntil - time) / 1000)),
      },
      boss:
        this.boss && !this.boss.defeated
          ? {
              name: this.boss.bossName,
              hp: this.boss.hp,
              maxHp: this.boss.maxHp,
              phase: this.boss.phase,
            }
          : null,
    });
  }
}
