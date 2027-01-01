import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PHYSICS,
  getLevelCountForWorld,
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
import { ProgressionManager } from '../ProgressionManager.ts';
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
  private fallingGroup!: Phaser.Physics.Arcade.Group;
  private doorGroup!: Phaser.Physics.Arcade.StaticGroup;
  private breakableWallGroup!: Phaser.Physics.Arcade.StaticGroup;
  private interactableGroup!: Phaser.Physics.Arcade.StaticGroup;
  private treeSprites: Array<{ spr: Phaser.GameObjects.Image; shaken: boolean }> = [];
  private fallingStates: Array<{
    spr: Phaser.Physics.Arcade.Image;
    homeX: number;
    homeY: number;
    triggered: boolean;
    falling: boolean;
    respawnAt: number;
  }> = [];
  private rotatingStates: Array<{
    spr: Phaser.Physics.Arcade.Image;
    cx: number;
    cy: number;
    radius: number;
    speed: number;
    angleOffset: number;
  }> = [];
  private switchStates: Array<{
    id: string;
    doorId: string;
    spr: Phaser.GameObjects.Image;
    pressed: boolean;
  }> = [];
  private doorMap = new Map<string, Phaser.Physics.Arcade.Image>();
  private timedTrapStates: Array<{
    spr: Phaser.GameObjects.Image;
    cycleMs: number;
    offsetMs: number;
    active: boolean;
  }> = [];
  private ladderZones: Array<{ x: number; y: number; h: number }> = [];
  private foundSecrets = new Set<string>();
  private hitstopUntil = 0;
  private splashCooldownUntil = 0;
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
  private deathFeedbackApplied = false;
  private photoMode = false;
  private activeNpcId: string | null = null;
  private npcObjects: Array<{ def: NonNullable<LevelData['npcs']>[number]; sprite: Phaser.GameObjects.Container }> = [];

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyF!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;
  private keyJ!: Phaser.Input.Keyboard.Key;
  private keyC!: Phaser.Input.Keyboard.Key;
  private keyK!: Phaser.Input.Keyboard.Key;
  private keyB!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyPauseP!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private jumpWasDown = false;
  private attackWasDown = false;
  private dodgeWasDown = false;
  private chatWasDown = false;

  constructor() {
    super({ key: 'GameplayScene' });
  }

  private showIntroBanner = false;
  private introLockRemainingMs = 0;

  public init(data: { worldId?: WorldId; levelId?: number; showIntroBanner?: boolean }): void {
    this.worldId = data.worldId ?? 1;
    const maxLvl = getLevelCountForWorld(this.worldId);
    this.levelId = Math.max(1, Math.min(maxLvl, data.levelId ?? 1));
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
    this.treeSprites = [];
    this.fallingStates = [];
    this.rotatingStates = [];
    this.switchStates = [];
    this.doorMap.clear();
    this.timedTrapStates = [];
    this.ladderZones = [];
    this.foundSecrets.clear();
    this.hitstopUntil = 0;
    this.splashCooldownUntil = 0;
    this.triggeredGuides.clear();
    this.idleElapsedMs = 0;
    this.idleCooldownUntil = 0;
    this.banterCooldownUntil = 0;
    this.heroJokeNextAt = 24000;
    this.wasDangerNearby = false;
    this.deathFeedbackApplied = false;
    this.photoMode = false;
    this.activeNpcId = null;
    this.npcObjects = [];
  }

  public create(): void {
    DialogueManager.resetLevelTriggers();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      DialogueManager.clear();
      VoiceManager.stop();
    });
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
    this.fallingGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    this.doorGroup = this.physics.add.staticGroup();
    this.breakableWallGroup = this.physics.add.staticGroup();
    this.interactableGroup = this.physics.add.staticGroup();

    this.buildGeometry();
    this.buildEntities();
    this.setupWeather();
    this.setupInput();
    this.setupCollisions();

    this.cameras.main.setBounds(0, 0, this.levelData.worldWidth, this.levelData.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.1);
    this.cameras.main.setDeadzone(90, 56);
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

    const bgKey = this.worldCfg.bgKey;

    if (bgKey && this.textures.exists(bgKey)) {
      this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, bgKey)
        .setDisplaySize(GAME_WIDTH * 1.12, GAME_HEIGHT * 1.06)
        .setScrollFactor(0.05)
        .setDepth(-25);
      // Soft moody depth veil so platforms, coins, Subhan & Bobo pop effortlessly
      this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x070d16, 0.16)
        .setScrollFactor(0)
        .setDepth(-24);
    } else {
      const sky = this.add.graphics().setScrollFactor(0).setDepth(-25);
      sky.fillGradientStyle(top, top, bottom, bottom, 1);
      sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.add
        .circle(1050, 126, 52, sunColor, 0.55)
        .setScrollFactor(0.02)
        .setDepth(-23)
        .setStrokeStyle(3, sunColor, 0.28);
    }

    // Subtle cool twilight / moonbeam shafts cutting gently through mist
    if (this.worldId === 1 || this.worldId === 2 || this.worldId === 3) {
      this.sunRays = this.add.graphics({ x: 960, y: 80 }).setScrollFactor(0).setDepth(-22);
      const rayCol = this.worldId === 3 ? 0x5f9ea8 : 0x8ea7b5;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        this.sunRays.fillStyle(rayCol, 0.045);
        this.sunRays.beginPath();
        this.sunRays.moveTo(0, 0);
        this.sunRays.lineTo(Math.cos(a - 0.09) * 520, Math.sin(a - 0.09) * 520);
        this.sunRays.lineTo(Math.cos(a + 0.09) * 520, Math.sin(a + 0.09) * 520);
        this.sunRays.closePath();
        this.sunRays.fill();
      }
    }

    // Moody misty waterfall ribbons tucked in the distant valley
    if (this.worldId === 1) {
      [780, 1680, 2900, 4420].forEach((wx) => {
        const fall = this.add.rectangle(wx, 455, 36, 310, 0x53707d, 0.28).setScrollFactor(0.35).setDepth(-19);
        this.tweens.add({
          targets: fall,
          alpha: 0.16,
          duration: 880,
          yoyo: true,
          repeat: -1,
        });
        for (let s = 0; s < 3; s++) {
          const streak = this.add
            .rectangle(wx - 8 + s * 8, 320 + s * 60, 4, 65, 0x9fb8c4, 0.28)
            .setScrollFactor(0.35)
            .setDepth(-18.5);
          this.tweens.add({
            targets: streak,
            y: 590,
            alpha: 0.04,
            delay: s * 280,
            duration: 1250,
            repeat: -1,
          });
        }
        const mist = this.add.ellipse(wx, 610, 92, 34, 0x6b848f, 0.26).setScrollFactor(0.35).setDepth(-18);
        this.tweens.add({
          targets: mist,
          scaleX: 1.25,
          alpha: 0.1,
          duration: 1200,
          yoyo: true,
          repeat: -1,
        });
      });
    }

    // Moody drifting overcast clouds
    for (let i = 0; i < 8; i++) {
      const cx = i * 360 + 90;
      const cy = 68 + (i % 3) * 44;
      const cloud = this.add
        .image(cx, cy, 'cloud')
        .setScrollFactor(0.1)
        .setDepth(-21)
        .setScale(0.62 + (i % 3) * 0.2)
        .setAlpha(this.worldId === 5 ? 0.22 : 0.42);
      this.tweens.add({
        targets: cloud,
        x: cx + 48,
        duration: 5400 + (i % 4) * 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Deep atmospheric foreground ridges separating the background painting from gameplay tiles
    const nearG = this.add.graphics().setScrollFactor(0.42).setDepth(-17);
    for (let x = -80; x < this.levelData.worldWidth * 0.65 + 800; x += 310) {
      nearG.fillStyle(nearHill, 0.62);
      nearG.fillEllipse(x, 675, 420, 210);
    }

    // Gentle glowing twilight fireflies for atmospheric valley life
    if (this.worldId === 1 || this.worldId === 2 || this.worldId === 6) {
      for (let i = 0; i < 10; i++) {
        const bf = this.add
          .image(i * 380 + 220, 320 + (i % 3) * 65, 'butterfly')
          .setScale(0.85)
          .setAlpha(0.75)
          .setDepth(8);
        this.butterflies.push({
          spr: bf,
          baseY: bf.y,
          phase: i * 1.3,
          speed: 22 + (i % 3) * 10,
        });
      }
    }

    // Subtle cinematic edge vignette framing the playable arena without darkening the center
    const vig = this.add.graphics().setScrollFactor(0).setDepth(21);
    vig.fillGradientStyle(0x050911, 0x050911, 0x050911, 0x050911, 0.34, 0.34, 0, 0);
    vig.fillRect(0, 0, GAME_WIDTH, 110);
    vig.fillGradientStyle(0x050911, 0x050911, 0x050911, 0x050911, 0, 0, 0.38, 0.38);
    vig.fillRect(0, GAME_HEIGHT - 120, GAME_WIDTH, 120);
  }

  private buildGeometry(): void {
    const texId = this.worldId;
    // Background trees & world structures (interactive: hit with bat to shake leaves & drop a bonus coin!)
    for (const d of this.levelData.decos) {
      const tree = this.add
        .image(d.x, d.y, `deco_${texId}`)
        .setOrigin(0.5, 1)
        .setScale(d.scale)
        .setDepth(2);
      this.treeSprites.push({ spr: tree, shaken: false });
    }

    // Environmental story props (cottages, picket fences, wooden signs, bushes, flowers, World 6 lotus/pillar/lantern)
    for (const prop of this.levelData.props) {
      const spr = this.add
        .image(prop.x, prop.y, prop.key)
        .setOrigin(0.5, 1)
        .setScale(prop.scale ?? 1)
        .setDepth(prop.key === 'prop_cottage' || prop.key === 'prop_star_pillar' ? 1.5 : prop.key === 'prop_flowers' || prop.key === 'prop_magic_lotus' ? 5.5 : 3);
      if (prop.key === 'prop_flowers' || prop.key === 'prop_magic_lotus') {
        this.tweens.add({
          targets: spr,
          scaleX: (prop.scale ?? 1) * 1.05,
          duration: 1400 + (prop.x % 400),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (prop.key === 'prop_star_lantern') {
        this.tweens.add({
          targets: spr,
          alpha: { from: 0.85, to: 1 },
          duration: 1100 + (prop.x % 350),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // Ground segments (World 6 now renders bespoke carved star-stone & cyan crystal tile!)
    for (const g of this.levelData.grounds) {
      const tile = this.add
        .tileSprite(g.x + g.w / 2, g.y + g.h / 2, g.w, g.h, `ground_${texId}`)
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

    // Moving platforms (uses bespoke platform_6 rune bridge in World 6!)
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

    // Falling platforms (shake briefly on landing, drop, then respawn cleanly!)
    for (const fp of this.levelData.fallingPlatforms ?? []) {
      const plat = this.fallingGroup.create(fp.x, fp.y, `platform_${this.worldId}`) as Phaser.Physics.Arcade.Image;
      plat.setDepth(5);
      plat.setTint(0xfef3c7);
      if (fp.w) {
        plat.setDisplaySize(fp.w, 34);
      }
      const body = plat.body as Phaser.Physics.Arcade.Body;
      body.setImmovable(true);
      body.setAllowGravity(false);
      this.fallingStates.push({
        spr: plat,
        homeX: fp.x,
        homeY: fp.y,
        triggered: false,
        falling: false,
        respawnAt: 0,
      });
    }

    // Rotating orbital platforms
    for (const rp of this.levelData.rotatingPlatforms ?? []) {
      const count = rp.count ?? 3;
      const hub = this.add.circle(rp.cx, rp.cy, 10, 0xfef08a, 0.85).setStrokeStyle(3, 0x0f172a).setDepth(3);
      this.tweens.add({ targets: hub, scale: 1.2, duration: 900, yoyo: true, repeat: -1 });
      for (let i = 0; i < count; i++) {
        const angleOffset = (Math.PI * 2 * i) / count;
        const px = rp.cx + Math.cos(angleOffset) * rp.radius;
        const py = rp.cy + Math.sin(angleOffset) * rp.radius;
        const plat = this.movingGroup.create(px, py, `platform_${this.worldId}`) as Phaser.Physics.Arcade.Image;
        plat.setDisplaySize(96, 26);
        plat.setDepth(5);
        const body = plat.body as Phaser.Physics.Arcade.Body;
        body.setImmovable(true);
        body.setAllowGravity(false);
        this.rotatingStates.push({ spr: plat, cx: rp.cx, cy: rp.cy, radius: rp.radius, speed: rp.speed, angleOffset });
      }
    }

    // Climbable vine ladders
    for (const lad of this.levelData.ladders ?? []) {
      const tile = this.add.tileSprite(lad.x, lad.y + lad.h / 2, 40, lad.h, 'ladder_vine').setDepth(4.5);
      tile.setAlpha(0.96);
      this.ladderZones.push(lad);
    }

    // Breakable secret walls (bat smash!)
    for (const bw of this.levelData.breakableWalls ?? []) {
      const spr = this.breakableWallGroup.create(bw.x, bw.y, 'wall_breakable') as Phaser.Physics.Arcade.Image;
      spr.setDisplaySize(54, bw.h ?? 128);
      spr.setData('rewardCoins', bw.rewardCoins ?? 5);
      spr.setDepth(6);
      spr.refreshBody();
    }

    // Locked doors & pressure switches
    for (const d of this.levelData.lockedDoors ?? []) {
      const spr = this.doorGroup.create(d.x, d.y, 'door_locked') as Phaser.Physics.Arcade.Image;
      spr.setDisplaySize(52, d.h ?? 156);
      spr.setData('doorId', d.id);
      spr.setDepth(6);
      spr.refreshBody();
      this.doorMap.set(d.id, spr);
    }
    for (const sw of this.levelData.pressureSwitches ?? []) {
      const spr = this.add.image(sw.x, sw.y, 'switch_off').setDepth(5.5);
      this.switchStates.push({ id: sw.id, doorId: sw.doorId, spr, pressed: false });
    }

    // Timed spike traps with telegraph flash
    for (const tr of this.levelData.timedTraps ?? []) {
      const spr = this.add.image(tr.x, tr.y, 'trap_spikes_off').setDepth(5.5);
      this.timedTrapStates.push({ spr, cycleMs: tr.cycleMs, offsetMs: tr.offsetMs, active: false });
    }

    // Interactive smashable crates & coin pots
    for (const item of this.levelData.interactables ?? []) {
      const tex = item.kind === 'crate' ? 'crate_loot' : 'pot_coin';
      const spr = this.interactableGroup.create(item.x, item.y, tex) as Phaser.Physics.Arcade.Image;
      spr.setData('kind', item.kind);
      spr.setData('reward', item.reward ?? 'coins');
      spr.setDepth(6);
      spr.refreshBody();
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

    // During World 4 Levels 5-9, Bobo is kidnapped inside Shadow Castle!
    const boboKidnapped = this.worldId === 4 && this.levelId >= 5 && this.levelId <= 9;
    this.bobo.setVisible(!boboKidnapped);

    // Friendly village NPCs (Merchant & Guide — no family characters)
    for (const npc of this.levelData.npcs ?? []) {
      const c = this.add.container(npc.x, npc.y).setDepth(9);
      const cloak = this.add.ellipse(0, 12, 38, 48, npc.role === 'shop' ? 0x0ea5e9 : 0x10b981).setStrokeStyle(3, 0x1e293b);
      const head = this.add.circle(0, -18, 16, 0xfde68a).setStrokeStyle(3, 0x1e293b);
      const cap = this.add.triangle(0, -34, -18, 8, 18, 8, 0, -14, npc.role === 'shop' ? 0xf59e0b : 0x047857).setStrokeStyle(2.5, 0x1e293b);
      const eyeL = this.add.circle(-5, -18, 2.2, 0x0f172a);
      const eyeR = this.add.circle(5, -18, 2.2, 0x0f172a);
      const badge = this.add
        .text(0, -56, npc.role === 'shop' ? 'SHOP' : 'HINT', {
          fontFamily: 'Fredoka, sans-serif',
          fontSize: '12px',
          color: '#fef08a',
          stroke: '#0f172a',
          strokeThickness: 4,
        })
        .setOrigin(0.5);
      c.add([cloak, head, cap, eyeL, eyeR, badge]);
      this.tweens.add({ targets: badge, y: -63, duration: 750, yoyo: true, repeat: -1 });
      this.npcObjects.push({ def: npc, sprite: c });
    }

    if (this.levelData.isBossLevel && this.levelData.bossArena) {
      const ba = this.levelData.bossArena;
      const diff = ProgressionManager.getDifficultyModifiers();
      const scaledHp = Math.max(4, Math.round(this.worldCfg.bossMaxHp * diff.bossHpScale));
      this.boss = new Boss(
        this,
        ba.spawnX,
        ba.spawnY,
        this.worldCfg.bossKind,
        this.worldCfg.bossName,
        scaledHp,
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
      leaves: 0x3b6e52,
      rain: 0x6f8fa3,
      bubbles: 0x7cb0bd,
      sand: 0xa68e62,
      snow: 0xc8d4de,
      embers: 0xc46b39,
      sparkles: 0x8f77b8,
    };
    const count = this.worldCfg.weather === 'rain' ? 30 : this.worldCfg.weather === 'bubbles' ? 24 : 20;
    for (let i = 0; i < count; i++) {
      const radius =
        this.worldCfg.weather === 'bubbles'
          ? 3.2 + Math.random() * 4.2
          : this.worldCfg.weather === 'snow'
          ? 3.5
          : this.worldCfg.weather === 'rain'
          ? 2.0
          : 2.8;
      const r = this.add
        .circle(
          Math.random() * GAME_WIDTH,
          Math.random() * GAME_HEIGHT,
          radius,
          colorMap[this.worldCfg.weather]
        )
        .setScrollFactor(0)
        .setAlpha(this.worldCfg.weather === 'bubbles' ? 0.36 : 0.48)
        .setDepth(24);
      this.weatherDots.push({
        rect: r,
        speedX:
          this.worldCfg.weather === 'sand'
            ? -130
            : this.worldCfg.weather === 'rain'
            ? -65
            : this.worldCfg.weather === 'leaves'
            ? -26
            : -14,
        speedY:
          this.worldCfg.weather === 'embers' || this.worldCfg.weather === 'bubbles'
            ? -(42 + Math.random() * 34)
            : this.worldCfg.weather === 'rain'
            ? 290 + Math.random() * 80
            : 32 + Math.random() * 28,
      });
    }

    // Dynamic world atmosphere: subtle drifting teal mist across twilight worlds & storm lightning
    if (this.worldCfg.atmosphere === 'fog_rain' || this.worldCfg.atmosphere === 'day' || this.worldCfg.atmosphere === 'starlight') {
      const fogColor = this.worldCfg.atmosphere === 'starlight' ? 0x1a3447 : 0x13332d;
      const fog = this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 88, GAME_WIDTH * 1.1, 165, fogColor, 0.16)
        .setScrollFactor(0)
        .setDepth(22);
      this.tweens.add({ targets: fog, alpha: 0.28, duration: 3200, yoyo: true, repeat: -1 });
    } else if (this.worldCfg.atmosphere === 'storm') {
      this.time.addEvent({
        delay: 7200,
        loop: true,
        callback: () => {
          if (!this.isPaused && !this.photoMode && Math.random() > 0.35) {
            this.cameras.main.flash(180, 145, 138, 195);
          }
        },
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
    this.keyC = kb.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyB = kb.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyPauseP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(this.player, this.movingGroup);
    this.physics.add.collider(this.player, this.fallingGroup, (_p, f) => {
      const st = this.fallingStates.find((x) => x.spr === f);
      if (st && !st.triggered && !st.falling) {
        const pBody = this.player.body as Phaser.Physics.Arcade.Body;
        if (pBody.blocked.down || pBody.touching.down) {
          st.triggered = true;
          this.tweens.add({
            targets: st.spr,
            x: st.homeX + 5,
            duration: 55,
            yoyo: true,
            repeat: 5,
            onComplete: () => {
              st.falling = true;
              const fb = st.spr.body as Phaser.Physics.Arcade.Body;
              fb.setImmovable(false);
              fb.setAllowGravity(true);
              fb.setVelocityY(120);
              st.respawnAt = this.time.now + 3200;
            },
          });
        }
      }
    });
    this.physics.add.collider(this.player, this.doorGroup);
    this.physics.add.collider(this.player, this.breakableWallGroup);
    this.physics.add.collider(this.player, this.blockGroup, (_p, b) => {
      this.onBlockHit(b as BlockSprite);
    });

    this.physics.add.collider(this.enemies, this.groundGroup);
    this.physics.add.collider(this.enemies, this.movingGroup);
    this.physics.add.collider(this.enemies, this.blockGroup);
    this.physics.add.collider(this.enemies, this.doorGroup);
    this.physics.add.collider(this.enemies, this.breakableWallGroup);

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
        this.bobo.celebrateBurst(now, 0xfde047, true);
        this.player.triggerExcited(now, 500);
      } else {
        this.bobo.showExcited(now, 580);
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
          this.onPlayerDeathFeedback(this.time.now);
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
        ProgressionManager.recordEnemyDefeat();
        this.player.bounce(PHYSICS.BOUNCE_VELOCITY);
        this.coins += 1;
        this.score += 100;
        this.spawnFloatingText(enemy.x, enemy.y - 24, '+100!', '#fde047');
        this.bobo.celebrateBurst(now, 0xfde047);
      } else if (this.player.takeDamage(1, enemy.x, now)) {
        this.onPlayerHurtOrDeath(now);
      }
    });

    // Bat 4-move combo attack vs enemies (normal, fast, overhead, and 360 spin whirlwind + bat upgrades!)
    this.physics.add.overlap(this.player.attackHitbox, this.enemies, (_hz, e) => {
      const enemy = e as Enemy;
      if (enemy.defeated) return;
      const move = this.player.currentAttackType;
      const combat = ProgressionManager.getCombatStats();
      const sparkColor = combat.bat.color === 0xffffff ? undefined : combat.bat.color;
      const defeated = enemy.hitByBat(
        this.player.x,
        move,
        this.time.now,
        combat.damage - 1,
        sparkColor
      );
      this.resetIdleTimer();
      const shakeDur = move === 'spin' ? 165 : move === 'overhead' ? 140 : 80;
      const shakeAmt = move === 'spin' ? 0.0085 : move === 'overhead' ? 0.007 : 0.004;
      this.cameras.main.shake(shakeDur, shakeAmt);
      if (move === 'spin' || move === 'overhead') {
        this.hitstopUntil = this.time.now + 44; // Brief crunchy AAA hitstop freeze-frame!
      }
      if (defeated) {
        ProgressionManager.recordEnemyDefeat();
        this.coins += 2;
        this.score +=
          (move === 'spin' ? 240 : move === 'overhead' ? 220 : 150) +
          (move === 'spin' ? combat.specialBonus : 0);
        const hitText =
          move === 'spin'
            ? 'WHIRLWIND! +240'
            : move === 'overhead'
            ? 'DHAMAKA! +220'
            : move === 'fast'
            ? 'ZAP! +150'
            : 'POW! +150';
        const hitColor = combat.bat.sparkHex;
        this.spawnFloatingText(enemy.x, enemy.y - 26, hitText, hitColor);
        this.bobo.celebrateBurst(this.time.now, combat.bat.color, move === 'spin' || move === 'overhead');
        if (Math.random() < 0.35) {
          this.tryContextBanter('combat_win', this.time.now);
        }
      } else {
        this.bobo.showAngry(this.time.now, 560);
        this.spawnFloatingText(enemy.x, enemy.y - 26, move === 'spin' ? 'SWISH!' : 'TAK!', combat.bat.sparkHex);
      }
    });

    this.physics.add.overlap(this.player.attackHitbox, this.blockGroup, (_hz, b) => {
      this.breakOrTriggerBlock(b as BlockSprite);
    });

    // Bat smashes breakable secret walls!
    this.physics.add.overlap(this.player.attackHitbox, this.breakableWallGroup, (_hz, w) => {
      const wall = w as Phaser.Physics.Arcade.Image;
      if (!wall.active) return;
      const bonus = (wall.getData('rewardCoins') as number) ?? 5;
      this.coins += bonus;
      this.score += bonus * 40;
      AudioManager.playSfx('break');
      this.cameras.main.shake(150, 0.008);
      this.hitstopUntil = this.time.now + 40;
      this.spawnConfettiBurst(wall.x, wall.y, 14);
      this.spawnFloatingText(wall.x, wall.y - 36, `Rasta Khul Gaya! +${bonus} Coins`, '#fef08a');
      this.bobo.celebrateBurst(this.time.now, 0xfef08a);
      wall.destroy();
    });

    // Bat smashes loot crates & coin pots!
    this.physics.add.overlap(this.player.attackHitbox, this.interactableGroup, (_hz, it) => {
      const obj = it as Phaser.Physics.Arcade.Image;
      if (!obj.active) return;
      const reward = obj.getData('reward') as 'coins' | 'heart';
      AudioManager.playSfx('break');
      this.spawnConfettiBurst(obj.x, obj.y, 9);
      if (reward === 'heart') {
        this.spawnPowerUp(obj.x, obj.y - 12, 'heart', true);
        this.spawnFloatingText(obj.x, obj.y - 28, 'Heart Mila!', '#fda4af');
      } else {
        this.coins += 3;
        this.score += 90;
        AudioManager.playCoin(2);
        this.spawnFloatingText(obj.x, obj.y - 28, '+3 Coins!', '#fde047');
      }
      obj.destroy();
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
        } else if (this.player.takeDamage(1, bossRef.x, now)) {
          this.onPlayerHurtOrDeath(now);
        }
      });

      this.physics.add.overlap(this.player.attackHitbox, bossRef, () => {
        if (!bossRef.defeated && bossRef.canTakeHit(this.time.now)) {
          const move = this.player.currentAttackType;
          const combat = ProgressionManager.getCombatStats();
          const heavy = move === 'overhead' || move === 'spin';
          const dmg = combat.damage + (heavy ? 1 : 0);
          bossRef.takeHit(this.time.now, () => this.onBossDefeated(), dmg);
          if (heavy && !bossRef.defeated) {
            this.cameras.main.shake(move === 'spin' ? 190 : 170, move === 'spin' ? 0.011 : 0.01);
            this.hitstopUntil = this.time.now + 52;
          }
          this.player.triggerExcited(this.time.now, 400);
          this.score += (move === 'spin' ? 750 : heavy ? 700 : 500) + combat.specialBonus;
          this.spawnFloatingText(
            bossRef.x,
            bossRef.y - 60,
            move === 'spin' ? `WHIRLWIND! -${dmg}` : heavy ? `DHAMAKA! -${dmg}` : `WHACK! -${dmg}`,
            combat.bat.sparkHex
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
      if (this.player.takeDamage(1, (orb as Phaser.GameObjects.Image).x, this.time.now)) {
        this.onPlayerHurtOrDeath(this.time.now);
      }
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
    ProgressionManager.recordLevelOutcome(this.worldId, this.levelData.isBossLevel, this.coins + (this.levelData.isBossLevel ? 45 : 15));
    ProgressionManager.unlockSecretWorldIfEligible(SaveManager.getTotalStars());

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
    if (this.isLevelOver || this.photoMode) return;
    this.isPaused = paused;
    this.physics.world.isPaused = paused;
    if (paused) {
      DialogueManager.clear();
      VoiceManager.stop();
      this.tweens.pauseAll();
      UIManager.setScreen('PAUSED');
    } else {
      this.tweens.resumeAll();
      UIManager.setScreen('PLAYING');
    }
  }

  public setPhotoMode(enabled: boolean): void {
    this.photoMode = enabled;
    this.physics.world.isPaused = enabled || this.isPaused;
    if (enabled) {
      this.tweens.pauseAll();
      this.cameras.main.stopFollow();
      UIManager.update({ photoMode: true, dialogue: null, npcPrompt: null });
    } else {
      this.tweens.resumeAll();
      this.cameras.main.setZoom(1);
      this.cameras.main.startFollow(this.player, true, 0.14, 0.1);
      this.player.nameLabel.setVisible(!this.player.isDead);
      this.player.refreshOutfitAppearance();
      this.bobo.clearPhotoPose();
      UIManager.update({ photoMode: false });
    }
  }

  public adjustPhotoCamera(
    dx: number,
    dy: number,
    zoom: number,
    pose: 'idle' | 'celebrate' | 'attack' | 'talk',
    showLabel: boolean
  ): void {
    if (!this.photoMode) return;
    this.player.setPhotoPose(pose, showLabel);
    this.bobo.setPhotoPose(pose);
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(zoom, 0.85, 2.1));
    cam.centerOn(this.player.x + dx, this.player.y - 24 + dy);
  }

  public capturePhoto(): string | null {
    try {
      const canvas = this.game.canvas;
      return canvas ? canvas.toDataURL('image/png') : null;
    } catch {
      return null;
    }
  }

  public triggerBoboChat(): void {
    if (this.isPaused || this.isLevelOver || this.player.isDead || !this.bobo.visible) return;
    if (this.boss && !this.boss.defeated) return;
    const now = this.time.now;
    this.resetIdleTimer();
    const lines = [
      {
        speaker: 'subbi' as const,
        subtitle: 'Bobo, yeh jagah kaisi lag rahi hai?',
        voiceText: 'बोबो, यह जगह कैसी लग रही है?',
      },
      {
        speaker: 'bobo' as const,
        subtitle:
          this.worldId === 6
            ? 'Sitara Jheel toh sapne jaisi roshan hai Subhan! Har kona dekho!'
            : 'Mast hai Subhan! Bas khazane aur chhupe raaz dhoondhte rehna!',
        voiceText:
          this.worldId === 6
            ? 'सितारा झील तो सपने जैसी रोशन है सुभान! हर कोना देखो!'
            : 'मस्त है सुभान! बस ख़ज़ाने और छुपे राज़ ढूँढते रहना!',
        mood: 'happy' as const,
      },
    ];
    DialogueManager.playSequence(
      `chat_bobo_${Math.floor(now)}`,
      lines,
      (line) => {
        if (line.speaker === 'bobo' && line.mood) this.bobo.setMood(line.mood);
      },
      { isBoboVisible: () => this.bobo.visible }
    );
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
    const kbDodgeDown = Boolean(this.keyC?.isDown || this.keyK?.isDown);
    const kbChatDown = Boolean(this.keyB?.isDown);
    const kbRun = Boolean(this.keyShift?.isDown);

    const jumpPressed = (kbJumpDown && !this.jumpWasDown) || touchEdges.jumpPressed;
    const attackPressed = (kbAttackDown && !this.attackWasDown) || touchEdges.attackPressed;
    const dodgePressed = (kbDodgeDown && !this.dodgeWasDown) || touchEdges.dodgePressed;
    const chatPressed = kbChatDown && !this.chatWasDown;
    this.jumpWasDown = kbJumpDown;
    this.attackWasDown = kbAttackDown;
    this.dodgeWasDown = kbDodgeDown;
    this.chatWasDown = kbChatDown;

    if (chatPressed) {
      this.triggerBoboChat();
    }

    return {
      left: kbLeft || t.left,
      right: kbRight || t.right,
      crouchHeld: kbCrouch || Boolean(t.crouchHeld),
      moveX: t.moveX ?? 0,
      moveY: t.moveY ?? 0,
      jumpHeld: kbJumpDown || t.jumpHeld,
      jumpPressed,
      attackPressed,
      dodgePressed,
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

  private onPlayerHurtOrDeath(time: number): void {
    this.resetIdleTimer();
    if (this.player.isDead) {
      this.onPlayerDeathFeedback(time);
      return;
    }
    this.bobo.showConcern(time, 1700);
    if (Math.random() < 0.55) {
      this.tryContextBanter('player_hurt', time);
    }
  }

  private onPlayerDeathFeedback(time: number): void {
    if (this.deathFeedbackApplied) return;
    this.deathFeedbackApplied = true;
    this.resetIdleTimer();

    // Small, clear coin penalty on death scaled by difficulty (never negative)
    const penaltyCap = ProgressionManager.getDifficultyModifiers().deathPenaltyCap;
    const penalty = Math.min(this.coins, penaltyCap);
    this.coins -= penalty;
    if (penalty > 0) {
      AudioManager.playSfx('coin_penalty');
      this.spawnFloatingText(
        this.player.x,
        Math.min(this.player.y - 52, this.levelData.worldHeight - 100),
        `-${penalty} Coins`,
        '#fca5a5'
      );
    }

    this.bobo.showSad(time, 3400);
    this.tryContextBanter('player_death', time, true);
  }

  private tryContextBanter(category: BanterCategory, time: number, bypassCooldown = false): void {
    if (!bypassCooldown && !this.canRunIdleOrBanter(time)) return;
    if (bypassCooldown && (this.isPaused || this.isLevelOver)) return;
    const boboVisible = this.bobo.visible && this.bobo.isVisiblyNear(this.player.x, this.player.y);
    const pair = BanterManager.pickContextBanter(category, boboVisible);
    if (!pair) return;
    this.banterCooldownUntil = time + (bypassCooldown ? 12000 : 18000);
    DialogueManager.playSequence(
      `ctx_${pair.id}_${Math.floor(time)}`,
      pair.lines,
      (line) => {
        if (line.speaker === 'bobo' && line.mood) {
          this.bobo.setMood(line.mood);
        }
      },
      {
        isBoboVisible: () => this.bobo.visible && this.bobo.isVisiblyNear(this.player.x, this.player.y),
      }
    );
  }

  public update(time: number, delta: number): void {
    if (
      (this.keyPauseP && Phaser.Input.Keyboard.JustDown(this.keyPauseP)) ||
      (this.keyEsc && Phaser.Input.Keyboard.JustDown(this.keyEsc))
    ) {
      this.setPaused(!this.isPaused);
    }
    if (this.isPaused || this.photoMode) return;
    if (time < this.hitstopUntil) return; // Brief crisp freeze-frame on heavy/boss hits!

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
        const boboVisible = this.bobo.visible && this.bobo.isVisiblyNear(this.player.x, this.player.y);
        const pair = BanterManager.pickIdleBanter(boboVisible);
        if (pair) {
          this.idleCooldownUntil = time + 35000;
          this.banterCooldownUntil = time + 14000;
          DialogueManager.playSequence(
            `idle_${pair.id}_${Math.floor(time)}`,
            pair.lines,
            (line) => {
              if (line.speaker === 'bobo' && line.mood) {
                this.bobo.setMood(line.mood);
              }
            },
            {
              isBoboVisible: () => this.bobo.visible && this.bobo.isVisiblyNear(this.player.x, this.player.y),
            }
          );
        }
      }
    }

    // Occasional charming hero joke while exploring
    if (this.elapsedMs >= this.heroJokeNextAt && this.canRunIdleOrBanter(time)) {
      this.heroJokeNextAt = this.elapsedMs + 42000;
      this.tryContextBanter('hero_joke', time);
    }

    // Check if player is grabbing/climbing a vine ladder
    const nearLadder = this.ladderZones.some(
      (lad) =>
        Math.abs(this.player.x - lad.x) < 28 &&
        this.player.y >= lad.y - 24 &&
        this.player.y <= lad.y + lad.h + 10
    );
    const wantsClimb =
      nearLadder &&
      (input.jumpHeld ||
        Boolean(input.crouchHeld) ||
        Math.abs(input.moveY ?? 0) > 0.25);

    this.player.isSpeaking = DialogueManager.getCurrent()?.speaker === 'subbi';
    this.player.updatePlayer(
      time,
      dt,
      input,
      this.worldCfg.slippery,
      Boolean(this.worldCfg.underwater),
      wantsClimb
    );

    // Interactive tree shake when Subhan swings his bat next to a tree!
    if (time < this.player.attackActiveUntil) {
      for (const tree of this.treeSprites) {
        if (!tree.shaken && Math.abs(tree.spr.x - this.player.x) < 88 && Math.abs(tree.spr.y - 80 - this.player.y) < 120) {
          tree.shaken = true;
          this.tweens.add({ targets: tree.spr, angle: 4, duration: 70, yoyo: true, repeat: 3 });
          this.coins += 1;
          this.score += 35;
          AudioManager.playCoin(0);
          this.spawnFloatingText(tree.spr.x, tree.spr.y - 115, '+1 Coin!', '#86efac');
          for (let i = 0; i < 6; i++) {
            const leaf = this.add.circle(tree.spr.x + (Math.random() - 0.5) * 60, tree.spr.y - 105, 4, 0x4ade80, 0.9).setDepth(14);
            this.tweens.add({
              targets: leaf,
              x: leaf.x + (Math.random() - 0.5) * 70,
              y: tree.spr.y - 10,
              alpha: 0,
              duration: 650,
              onComplete: () => leaf.destroy(),
            });
          }
        }
      }
    }

    // Update falling platforms (respawn after dropping)
    for (const st of this.fallingStates) {
      if (st.falling && time >= st.respawnAt) {
        st.falling = false;
        st.triggered = false;
        st.spr.setPosition(st.homeX, st.homeY);
        const fb = st.spr.body as Phaser.Physics.Arcade.Body;
        fb.setVelocity(0, 0);
        fb.setAllowGravity(false);
        fb.setImmovable(true);
      }
    }

    // Update rotating orbital platforms
    for (const rp of this.rotatingStates) {
      const ang = rp.angleOffset + this.elapsedMs * 0.001 * rp.speed;
      rp.spr.setPosition(rp.cx + Math.cos(ang) * rp.radius, rp.cy + Math.sin(ang) * rp.radius);
    }

    // Update pressure switches & linked locked doors
    for (const sw of this.switchStates) {
      if (!sw.pressed && Math.abs(this.player.x - sw.spr.x) < 34 && Math.abs(this.player.y + 30 - sw.spr.y) < 38) {
        sw.pressed = true;
        sw.spr.setTexture('switch_on');
        AudioManager.playSfx('checkpoint');
        const door = this.doorMap.get(sw.doorId);
        if (door && door.active) {
          this.spawnConfettiBurst(door.x, door.y, 12);
          this.tweens.add({
            targets: door,
            y: door.y - 150,
            alpha: 0,
            duration: 500,
            ease: 'Quad.easeIn',
            onComplete: () => door.destroy(),
          });
          this.spawnFloatingText(sw.spr.x, sw.spr.y - 44, 'Darwaza Khul Gaya!', '#86efac');
          this.bobo.celebrateBurst(time, 0x4ade80);
          this.player.triggerExcited(time, 550);
        }
      }
    }

    // Update timed spike traps (telegraph blink -> active spikes!)
    for (const tr of this.timedTrapStates) {
      const phase = ((this.elapsedMs + tr.offsetMs) % tr.cycleMs) / tr.cycleMs;
      const isUp = phase > 0.62;
      const isWarning = phase > 0.45 && phase <= 0.62;
      if (isUp !== tr.active) {
        tr.active = isUp;
        tr.spr.setTexture(isUp ? 'trap_spikes_on' : 'trap_spikes_off');
      }
      if (isWarning) {
        tr.spr.setTint(Math.floor(time / 90) % 2 === 0 ? 0xfca5a5 : 0xffffff);
      } else {
        tr.spr.clearTint();
      }
      if (
        isUp &&
        !this.player.isDead &&
        !this.isLevelOver &&
        Math.abs(this.player.x - tr.spr.x) < 28 &&
        Math.abs(this.player.y + 34 - tr.spr.y) < 26
      ) {
        if (this.player.takeDamage(1, tr.spr.x, time)) {
          this.onPlayerHurtOrDeath(time);
        }
      }
    }

    // Water splash ripple ring when moving fast inside water/lake level
    if (this.worldCfg.underwater && Math.abs((this.player.body as Phaser.Physics.Arcade.Body).velocity.y) > 150 && time >= this.splashCooldownUntil) {
      this.splashCooldownUntil = time + 260;
      const ring = this.add.ellipse(this.player.x, this.player.y + 24, 24, 8, 0xe0f2fe, 0).setStrokeStyle(3, 0xe0f2fe, 0.85).setDepth(10);
      this.tweens.add({ targets: ring, scaleX: 2.5, scaleY: 2.0, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
    }

    // Check friendly NPC proximity for Village Shop & Guide interactions
    let nearbyNpc: { id: string; name: string; role: 'shop' | 'guide'; greeting: string } | null = null;
    for (const item of this.npcObjects) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.def.x, item.def.y);
      if (d < 110) {
        nearbyNpc = {
          id: item.def.id,
          name: item.def.name,
          role: item.def.role,
          greeting: item.def.greeting,
        };
        break;
      }
    }
    if ((nearbyNpc?.id ?? null) !== this.activeNpcId) {
      this.activeNpcId = nearbyNpc?.id ?? null;
      UIManager.update({ npcPrompt: nearbyNpc });
    }

    // Bobo guide triggers (only when Bobo is visibly present!)
    for (const trig of this.levelData.guideTriggers) {
      if (!this.triggeredGuides.has(trig.id) && this.player.x >= trig.x && this.bobo.visible) {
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

    // Signature quiet-forest mouse joke in World 1 Level 2 or World 2 Level 2
    if (
      (this.worldId === 1 || this.worldId === 2) &&
      this.levelId === 2 &&
      !this.triggeredGuides.has('forest_quiet_joke') &&
      this.player.x >= 1150 &&
      this.canRunIdleOrBanter(time)
    ) {
      this.triggeredGuides.add('forest_quiet_joke');
      this.tryContextBanter('forest_quiet', time);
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

    // Dynamic secret underground passages on all levels!
    for (const sz of this.levelData.secretZones ?? []) {
      if (
        !this.foundSecrets.has(sz.id) &&
        this.player.x >= sz.x &&
        this.player.x <= sz.x + sz.w &&
        this.player.y >= sz.y &&
        this.player.y <= sz.y + sz.h
      ) {
        this.foundSecrets.add(sz.id);
        ProgressionManager.recordSecretFound();
        AudioManager.playSfx('secret');
        this.coins += sz.rewardCoins;
        this.score += 300;
        this.resetIdleTimer();
        this.bobo.showSurprised(time, 420);
        this.bobo.celebrateBurst(time, 0xfef08a, true);
        this.player.triggerExcited(time, 700);
        this.spawnFloatingText(this.player.x, this.player.y - 72, `Khazana Mil Gaya! +${sz.rewardCoins}c`, '#fef08a');
        this.tryContextBanter('treasure', time);
      }
    }

    // Compute Bobo's focusPoint (unfound secret > unpressed switch > nearby enemy)
    let focusPoint: { x: number; y: number; kind: 'secret' | 'enemy' | 'coin' | 'switch' } | null = null;
    for (const sz of this.levelData.secretZones ?? []) {
      if (!this.foundSecrets.has(sz.id) && Phaser.Math.Distance.Between(this.player.x, this.player.y, sz.x + sz.w * 0.5, sz.y + sz.h * 0.5) < 360) {
        focusPoint = { x: sz.x + sz.w * 0.5, y: sz.y + sz.h * 0.5, kind: 'secret' };
        break;
      }
    }
    if (!focusPoint) {
      for (const sw of this.switchStates) {
        if (!sw.pressed && Phaser.Math.Distance.Between(this.player.x, this.player.y, sw.spr.x, sw.spr.y) < 310) {
          focusPoint = { x: sw.spr.x, y: sw.spr.y, kind: 'switch' };
          break;
        }
      }
    }
    if (!focusPoint) {
      const closestEnemy = this.enemies.find(
        (e) => e.active && !e.defeated && Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < 280
      );
      if (closestEnemy) {
        focusPoint = { x: closestEnemy.x, y: closestEnemy.y, kind: 'enemy' };
      }
    }
    const isScared = Boolean((this.boss && !this.boss.defeated) || this.player.health === 1);
    const isBoboSpeaking =
      DialogueManager.getCurrent()?.speaker === 'bobo' &&
      VoiceManager.isSpeaking() &&
      VoiceManager.getActiveSpeaker() === 'bobo';

    this.bobo.updateCompanion(
      time,
      dt,
      this.player.x,
      this.player.y,
      this.player.facing,
      isBoboSpeaking,
      this.player.isCelebrating,
      dangerNearby,
      focusPoint,
      isScared,
      this.player.isDead
    );

    for (const enemy of this.enemies) {
      if (enemy.active) {
        enemy.updateEnemy(time, dt, this.player.x, this.player.y);
      }
    }

    if (this.boss && !this.boss.defeated) {
      this.boss.updateBoss(time, dt, this.player.x, this.player.y);
    }

    // Fall off bottom check (with checkpoint respawn, coin penalty & Bobo concern)
    if (this.player.y > this.levelData.worldHeight + 130) {
      if (!this.player.isDead) {
        this.player.die();
      }
      this.onPlayerDeathFeedback(time);
      if (this.player.lives > 0) {
        this.player.respawn(this.respawnX, this.respawnY, time);
        this.deathFeedbackApplied = false;
        this.enemies.forEach((e) => e.resetToStart());
        this.bobo.showConcern(time, 2200);
        this.spawnFloatingText(this.respawnX, this.respawnY - 82, 'Checkpoint Respawn', '#bae6fd');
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
      isUnderwater: Boolean(this.worldCfg.underwater),
      canTalkBobo: Boolean(this.bobo.visible && !(this.boss && !this.boss.defeated)),
    });
  }
}
