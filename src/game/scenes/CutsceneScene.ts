import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type CutscenePayload,
  type CutsceneStep,
} from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { CameraController } from '../CameraController.ts';
import { StoryProgressManager } from '../StoryProgressManager.ts';
import { SubtitleManager } from '../SubtitleManager.ts';
import { UIManager } from '../UIManager.ts';
import { VoiceManager } from '../VoiceManager.ts';

export class CutsceneScene extends Phaser.Scene {
  private payload: CutscenePayload | null = null;
  private stepIndex = 0;
  private stageGroup!: Phaser.GameObjects.Group;
  private windParticles: Array<{ rect: Phaser.GameObjects.Rectangle; vx: number; vy: number }> = [];
  private weatherParticles: Array<{
    obj: Phaser.GameObjects.Arc | Phaser.GameObjects.Image;
    vx: number;
    vy: number;
  }> = [];
  private currentAnim = '';
  private cameraCtrl!: CameraController;
  private isPaused = false;
  private autoAdvance = true;
  private finishing = false;
  private pendingAdvanceTimer: Phaser.Time.TimerEvent | null = null;
  private stepToken = 0;

  constructor() {
    super({ key: 'CutsceneScene' });
  }

  public init(data: { payload?: CutscenePayload }): void {
    this.payload = data.payload ?? null;
    this.stepIndex = 0;
    this.windParticles = [];
    this.weatherParticles = [];
    this.isPaused = false;
    this.finishing = false;
    this.pendingAdvanceTimer = null;
    this.stepToken = 0;
  }

  public create(): void {
    if (!this.payload || this.payload.steps.length === 0) {
      this.scene.start('MainMenuScene');
      return;
    }
    this.stageGroup = this.add.group();
    this.cameraCtrl = new CameraController(this);
    AudioManager.playMusic(this.payload.musicTheme);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupStepResources();
      this.cameraCtrl?.destroy();
    });
    this.renderStep();
  }

  private cleanupStepResources(): void {
    if (this.pendingAdvanceTimer) {
      this.pendingAdvanceTimer.remove(false);
      this.pendingAdvanceTimer = null;
    }
    this.cameraCtrl?.stopTweens();
    VoiceManager.stop();
    SubtitleManager.clear();
  }

  public togglePause(): void {
    if (!this.payload || this.finishing) return;
    this.isPaused = !this.isPaused;
    AudioManager.playSfx('button');
    if (this.isPaused) {
      this.tweens.pauseAll();
      this.cameraCtrl.pause();
      VoiceManager.pause();
      SubtitleManager.pause();
      if (this.pendingAdvanceTimer) {
        this.pendingAdvanceTimer.paused = true;
      }
    } else {
      this.tweens.resumeAll();
      this.cameraCtrl.resume();
      VoiceManager.resume();
      SubtitleManager.resume();
      if (this.pendingAdvanceTimer) {
        this.pendingAdvanceTimer.paused = false;
      }
    }
    this.pushHudState();
  }

  public toggleAutoAdvance(): void {
    this.autoAdvance = !this.autoAdvance;
    AudioManager.playSfx('button');
    if (!this.autoAdvance && this.pendingAdvanceTimer) {
      this.pendingAdvanceTimer.remove(false);
      this.pendingAdvanceTimer = null;
    }
    this.pushHudState();
  }

  public advanceStep(): void {
    if (!this.payload || this.finishing) return;
    if (this.isPaused) {
      this.togglePause();
    }
    VoiceManager.stop();
    if (this.pendingAdvanceTimer) {
      this.pendingAdvanceTimer.remove(false);
      this.pendingAdvanceTimer = null;
    }
    AudioManager.playSfx('button');
    if (this.stepIndex < this.payload.steps.length - 1) {
      this.stepIndex++;
      this.renderStep();
    } else {
      this.finishCutscene();
    }
  }

  public skipCutscene(): void {
    if (this.finishing) return;
    this.isPaused = false;
    this.tweens.resumeAll();
    VoiceManager.stop();
    SubtitleManager.clear();
    AudioManager.playSfx('button');
    this.finishCutscene();
  }

  private finishCutscene(): void {
    if (!this.payload || this.finishing) return;
    this.finishing = true;
    const payload = this.payload;
    this.cleanupStepResources();

    if (payload.worldId && payload.levelId) {
      if (payload.kind === 'ending' || payload.kind === 'victory') {
        StoryProgressManager.markCutsceneSeen(payload.worldId, payload.levelId, 'ending');
      } else {
        StoryProgressManager.markCutsceneSeen(payload.worldId, payload.levelId, 'opening');
      }
    }

    this.cameraCtrl.fadeOut(320);
    this.time.delayedCall(340, () => {
      switch (payload.nextAction) {
        case 'start_level':
          this.scene.start('GameplayScene', {
            worldId: payload.worldId ?? 1,
            levelId: payload.levelId ?? 1,
            showIntroBanner: true,
          });
          break;
        case 'level_complete':
          if (payload.levelCompleteInfo) {
            UIManager.update({
              screen: 'LEVEL_COMPLETE',
              cutscene: null,
              score: payload.levelCompleteInfo.score,
              levelComplete: payload.levelCompleteInfo,
            });
          } else {
            this.scene.start('WorldMapScene');
          }
          break;
        case 'world_map':
          this.scene.start('WorldMapScene');
          break;
        case 'victory_credits':
          this.scene.start('VictoryScene');
          break;
        case 'main_menu':
        default:
          this.scene.start('MainMenuScene');
          break;
      }
    });
  }

  private pushHudState(): void {
    if (!this.payload) return;
    const step = this.payload.steps[this.stepIndex];
    UIManager.update({
      screen: 'CUTSCENE',
      cutscene: {
        id: this.payload.id,
        kind: this.payload.kind ?? 'opening',
        stepIndex: this.stepIndex,
        totalSteps: this.payload.steps.length,
        step,
        paused: this.isPaused,
        autoAdvance: this.autoAdvance,
        worldId: this.payload.worldId,
        levelId: this.payload.levelId,
      },
      dialogue: null,
      boss: null,
    });
  }

  private addPaintedBackdrop(
    key: string,
    fallbackTop: number,
    fallbackBottom: number
  ): Phaser.GameObjects.Image | null {
    if (this.textures.exists(key)) {
      const img = this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, key)
        .setDisplaySize(GAME_WIDTH * 1.1, GAME_HEIGHT * 1.1);
      this.stageGroup.add(img);
      return img;
    }
    const g = this.add.graphics();
    g.fillGradientStyle(fallbackTop, fallbackTop, fallbackBottom, fallbackBottom, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.stageGroup.add(g);
    return null;
  }

  private resolveBackdropKey(backdrop: CutsceneStep['backdrop']): string {
    switch (backdrop) {
      case 'happy_kingdom':
      case 'victory_kingdom':
        return 'bg_sunset';
      case 'dark_kingdom':
      case 'world_5':
        return 'bg_dark_castle';
      case 'world_1':
        return 'bg_world_1';
      case 'world_2':
        return 'bg_world_2';
      case 'world_3':
        return 'bg_world_3';
      case 'world_4':
        return 'bg_world_4';
      default:
        return 'bg_world_1';
    }
  }

  private renderStep(): void {
    if (!this.payload) return;
    const step = this.payload.steps[this.stepIndex];
    const token = ++this.stepToken;
    this.isPaused = false;
    this.tweens.resumeAll();
    if (this.pendingAdvanceTimer) {
      this.pendingAdvanceTimer.remove(false);
      this.pendingAdvanceTimer = null;
    }
    this.stageGroup.clear(true, true);
    this.windParticles = [];
    this.weatherParticles = [];
    this.currentAnim = step.animation;
    this.cameraCtrl.reset();
    this.cameraCtrl.fadeIn(360);

    if (step.music) {
      AudioManager.playMusic(step.music);
    }

    const durationMs =
      step.durationMs ?? SubtitleManager.estimateDurationMs(step.text, step.voiceText);

    this.directScene(step, durationMs);

    SubtitleManager.start(step.speaker, step.text, {
      title: step.title,
      voiceText: step.voiceText,
      durationMs,
      onComplete: () => {
        if (token !== this.stepToken || !this.autoAdvance || this.isPaused || this.finishing) {
          return;
        }
        this.pendingAdvanceTimer = this.time.delayedCall(step.titleCard ? 1400 : 850, () => {
          if (token === this.stepToken && this.autoAdvance && !this.isPaused && !this.finishing) {
            this.advanceStep();
          }
        });
      },
    });

    if (step.voiceText || step.text) {
      VoiceManager.speak(step.speaker, step.voiceText ?? step.text, {
        audioUrl: step.audioUrl,
        onEnd: () => {
          if (token === this.stepToken) {
            SubtitleManager.markSpeechEnded();
          }
        },
      });
    } else {
      VoiceManager.stop();
    }

    this.pushHudState();
  }

  private addLetterbox(): void {
    const topBar = this.add.rectangle(GAME_WIDTH / 2, 24, GAME_WIDTH, 48, 0x09090b, 0.72).setDepth(20);
    const botBar = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 24, GAME_WIDTH, 48, 0x09090b, 0.72)
      .setDepth(20);
    this.stageGroup.add(topBar);
    this.stageGroup.add(botBar);
  }

  private addWorldAtmosphere(backdrop: CutsceneStep['backdrop']): void {
    if (backdrop === 'world_2') {
      this.spawnWeatherDots(22, 0xfde68a, -220, 40, 3);
    } else if (backdrop === 'world_3') {
      this.spawnWeatherDots(26, 0xf8fafc, -35, 110, 4);
    } else if (backdrop === 'world_4') {
      this.spawnWeatherDots(24, 0xfb923c, 28, -95, 4);
    } else if (backdrop === 'world_5' || backdrop === 'dark_kingdom') {
      this.spawnWeatherDots(18, 0xc084fc, 14, -42, 3.5);
    } else {
      this.spawnWeatherDots(14, 0xfef08a, 18, -32, 3);
    }
  }

  private addGroundAndHeroes(
    step: CutsceneStep,
    options?: {
      subbiPose?: string;
      boboMood?: string;
      subbiX?: number;
      boboX?: number;
      bounceSubbi?: boolean;
      sleepZ?: boolean;
    }
  ): { subbi: Phaser.GameObjects.Image; bobo: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text } {
    const groundTex =
      step.backdrop.startsWith('world_') && this.textures.exists(`ground_${step.backdrop.split('_')[1]}`)
        ? `ground_${step.backdrop.split('_')[1]}`
        : 'ground_1';
    for (let x = 0; x < GAME_WIDTH + 64; x += 64) {
      this.stageGroup.add(this.add.image(x + 32, 540, groundTex));
      this.stageGroup.add(this.add.rectangle(x + 32, 646, 64, 150, 0x334155, 0.92));
    }

    const subbiX = options?.subbiX ?? 420;
    const boboX = options?.boboX ?? 295;
    const subbiPose = options?.subbiPose ?? 'subbi_idle';
    const boboMood = options?.boboMood ?? step.mood ?? 'happy';

    const subbi = this.add.image(subbiX, 444, subbiPose).setScale(1.36);
    this.stageGroup.add(subbi);

    const label = this.add
      .text(subbiX, 364, 'SUBHAN', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '18px',
        color: '#fef08a',
        stroke: '#1e293b',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.stageGroup.add(label);

    const bobo = this.add.image(boboX, 386, `bobo_${boboMood}`).setScale(1.2);
    this.stageGroup.add(bobo);
    this.tweens.add({
      targets: bobo,
      y: 370,
      duration: 780,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    if (options?.bounceSubbi) {
      this.tweens.add({
        targets: [subbi, label],
        y: '-=18',
        duration: 460,
        yoyo: true,
        repeat: -1,
        ease: 'Quad.easeOut',
      });
    }

    if (options?.sleepZ) {
      for (let i = 0; i < 3; i++) {
        const z = this.add
          .text(subbiX + 42 + i * 20, 390 - i * 18, 'Z', {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: `${18 + i * 5}px`,
            color: '#ffffff',
            stroke: '#1e293b',
            strokeThickness: 4,
          })
          .setAlpha(0);
        this.stageGroup.add(z);
        this.tweens.add({
          targets: z,
          y: z.y - 36,
          alpha: { from: 0.9, to: 0 },
          delay: i * 400,
          duration: 1400,
          repeat: -1,
        });
      }
    }

    return { subbi, bobo, label };
  }

  private addFiveStarsArc(cx: number, cy: number, animateIn: boolean): void {
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI + 0.35 + (i / 4) * (Math.PI - 0.7);
      const sx = cx + Math.cos(ang) * 185;
      const sy = cy + Math.sin(ang) * 65;
      if (animateIn) {
        const star = this.add.image(cx, 35, 'power_star').setScale(0.25).setAlpha(0);
        this.stageGroup.add(star);
        this.tweens.add({
          targets: star,
          x: sx,
          y: sy,
          scale: 0.95,
          alpha: 1,
          delay: i * 160,
          duration: 850,
          ease: 'Back.easeOut',
        });
      } else {
        const star = this.add.image(sx, sy, 'power_star').setScale(0.78);
        this.stageGroup.add(star);
        this.tweens.add({
          targets: star,
          y: star.y - 12,
          duration: 1300 + i * 160,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }
  }

  private directScene(step: CutsceneStep, durationMs: number): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const bgKey = this.resolveBackdropKey(step.backdrop);
    const bg = this.addPaintedBackdrop(bgKey, 0x1e293b, 0x0f172a);
    this.cameraCtrl.applyShot(step.camera ?? 'wide_establish', bg, durationMs);
    this.addWorldAtmosphere(step.backdrop);

    if (step.animation === 'title_transition') {
      this.stageGroup.add(this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0f172a, 0.38));
      AudioManager.playSfx('title_hit');
      return;
    }

    this.addLetterbox();

    switch (step.animation) {
      case 'peaceful': {
        this.addFiveStarsArc(430, 195, false);
        for (let i = 0; i < 7; i++) {
          const bird = this.add.graphics();
          bird.lineStyle(3, 0x1e293b, 0.78);
          bird.beginPath();
          bird.arc(-7, 0, 8, Math.PI, 0, false);
          bird.arc(7, 0, 8, Math.PI, 0, false);
          bird.strokePath();
          bird.setPosition(-60 - i * 95, 120 + (i % 3) * 48);
          this.stageGroup.add(bird);
          this.tweens.add({
            targets: bird,
            x: GAME_WIDTH + 90,
            y: bird.y - 24,
            duration: 8500 + i * 700,
            repeat: -1,
            ease: 'Linear',
          });
        }
        return;
      }

      case 'something_wrong': {
        this.spawnWindStreaks(26);
        AudioManager.playSfx('thunder');
        const bobo = this.add.image(280, 430, 'bobo_worried').setScale(1.3);
        this.stageGroup.add(bobo);
        this.tweens.add({ targets: bobo, x: 288, duration: 95, yoyo: true, repeat: -1 });
        return;
      }

      case 'mystery_window': {
        this.spawnWindStreaks(20);
        const winGlow = this.add.ellipse(cx - 105, cy - 10, 130, 170, 0xf59e0b, 0.35);
        this.stageGroup.add(winGlow);
        const shadowSil = this.add
          .image(cx - 165, cy - 5, 'shadow_king')
          .setScale(0.92)
          .setTint(0x09090b)
          .setAlpha(0.85);
        this.stageGroup.add(shadowSil);
        this.tweens.add({ targets: shadowSil, x: cx - 45, duration: 2400, ease: 'Sine.easeInOut' });

        const beam = this.add
          .rectangle(cx + 180, 0, 74, GAME_HEIGHT, 0xfef08a, 0.78)
          .setOrigin(0.5, 0);
        this.stageGroup.add(beam);
        this.tweens.add({
          targets: beam,
          scaleX: 0,
          alpha: 0,
          delay: 700,
          duration: 650,
          ease: 'Quad.easeIn',
        });

        for (let i = 0; i < 5; i++) {
          const sx = cx - 260 + i * 130;
          const sy = 155 + (i % 2) * 34;
          const star = this.add.image(sx, sy, 'power_star').setScale(0.88);
          this.stageGroup.add(star);
          this.tweens.add({
            targets: star,
            x: cx - 105,
            y: cy - 10,
            scale: 0.1,
            alpha: 0,
            delay: 350 + i * 170,
            duration: 780,
            ease: 'Cubic.easeIn',
          });
        }
        this.time.delayedCall(680, () => {
          AudioManager.playSfx('thunder');
          this.cameraCtrl.flash(260, 210, 180, 255);
        });
        return;
      }

      case 'villain_reveal':
      case 'boss_silhouette': {
        this.cameraCtrl.shake(420, 0.011);
        AudioManager.playSfx('magic_explosion');
        for (let i = 0; i < 3; i++) {
          const ring = this.add
            .circle(cx + 170, cy - 25, 42, 0xa855f7, 0)
            .setStrokeStyle(9, step.backdrop === 'world_4' ? 0xfb923c : 0xd8b4fe, 0.85);
          this.stageGroup.add(ring);
          this.tweens.add({
            targets: ring,
            scale: 11,
            alpha: 0,
            delay: i * 240,
            duration: 1100,
            ease: 'Quad.easeOut',
          });
        }
        const texKey =
          step.animation === 'villain_reveal'
            ? 'shadow_king'
            : step.backdrop === 'world_1'
            ? 'boss_grum'
            : step.backdrop === 'world_2'
            ? 'boss_sand_monster'
            : step.backdrop === 'world_3'
            ? 'boss_ice_beast'
            : step.backdrop === 'world_4'
            ? 'boss_fire_dragon'
            : 'shadow_king';
        const finalTex = this.textures.exists(texKey) ? texKey : 'shadow_king';
        const villain = this.add
          .image(cx + 170, cy - 20, finalTex)
          .setScale(0.4)
          .setAlpha(0);
        if (step.animation === 'boss_silhouette') {
          villain.setTint(0x0f172a);
        }
        this.stageGroup.add(villain);
        this.tweens.add({
          targets: villain,
          scale: finalTex === 'shadow_king' ? 2.15 : 1.9,
          alpha: 0.96,
          duration: 560,
          ease: 'Back.easeOut',
        });
        this.tweens.add({
          targets: villain,
          y: cy - 38,
          duration: 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.addGroundAndHeroes(step, { subbiX: 250, boboX: 155, subbiPose: 'subbi_idle', boboMood: 'worried' });
        return;
      }

      case 'hero_sleep': {
        this.stageGroup.add(this.add.image(210, 508, 'prop_cottage').setOrigin(0.5, 1).setScale(1.12));
        const { bobo } = this.addGroundAndHeroes(step, {
          subbiX: 450,
          boboX: 980,
          subbiPose: 'subbi_land',
          boboMood: 'worried',
          sleepZ: true,
        });
        bobo.setFlipX(true);
        this.tweens.add({
          targets: bobo,
          x: 610,
          y: 382,
          duration: 620,
          ease: 'Back.easeOut',
        });
        return;
      }

      case 'hero_wake':
      case 'hero_resolve':
      case 'hero_bat_ready': {
        if (step.backdrop === 'world_1') {
          this.stageGroup.add(this.add.image(210, 508, 'prop_cottage').setOrigin(0.5, 1).setScale(1.12));
        }
        this.addGroundAndHeroes(step, {
          subbiPose:
            step.animation === 'hero_bat_ready'
              ? 'subbi_attack_overhead'
              : step.animation === 'hero_resolve'
              ? 'subbi_attack'
              : 'subbi_talk',
          boboMood: step.mood ?? (step.animation === 'hero_wake' ? 'worried' : 'happy'),
          bounceSubbi: step.animation !== 'hero_wake',
        });
        return;
      }

      case 'funny_bobo_snack': {
        this.addGroundAndHeroes(step, {
          subbiPose: 'subbi_talk',
          boboMood: 'happy',
          subbiX: 430,
          boboX: 600,
        });
        // Floating golden snack coin/apple sparkle bobbing happily beside Bobo!
        const treat = this.add.image(665, 360, 'coin').setScale(1.15);
        this.stageGroup.add(treat);
        this.tweens.add({
          targets: treat,
          y: 336,
          angle: 16,
          duration: 540,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        return;
      }

      case 'temple_glow':
      case 'star_shrine': {
        const pillar = this.add.rectangle(cx + 260, 320, 92, 340, 0x38bdf8, 0.28);
        this.stageGroup.add(pillar);
        const star = this.add.image(cx + 260, 260, 'power_star').setScale(1.15);
        this.stageGroup.add(star);
        this.tweens.add({
          targets: [pillar, star],
          alpha: 0.72,
          scaleY: 1.08,
          duration: 980,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_idle', boboMood: step.mood ?? 'talk' });
        return;
      }

      case 'treasure_chest':
      case 'clue_map': {
        const chest = this.add.rectangle(cx + 225, 480, 118, 76, 0xb45309).setStrokeStyle(5, 0xfef08a);
        const lid = this.add.rectangle(cx + 225, 434, 128, 28, 0xd97706).setStrokeStyle(4, 0xfde047);
        this.stageGroup.add(chest);
        this.stageGroup.add(lid);
        this.tweens.add({ targets: lid, y: 416, angle: -10, duration: 750, ease: 'Back.easeOut' });
        for (let i = 0; i < 8; i++) {
          const coin = this.add.image(cx + 225, 438, 'coin').setScale(0.75);
          this.stageGroup.add(coin);
          const ang = -Math.PI + 0.35 + (i / 7) * (Math.PI - 0.7);
          this.tweens.add({
            targets: coin,
            x: cx + 225 + Math.cos(ang) * 140,
            y: 340 + Math.sin(ang) * 90,
            duration: 900 + i * 80,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeOut',
          });
        }
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_celebrate', boboMood: 'happy' });
        return;
      }

      case 'storm_swirl': {
        this.spawnWindStreaks(34);
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_run1', boboMood: 'worried' });
        return;
      }

      case 'frozen_lake': {
        const iceGlow = this.add.rectangle(cx, 540, GAME_WIDTH, 18, 0xbae6fd, 0.75);
        this.stageGroup.add(iceGlow);
        this.tweens.add({
          targets: iceGlow,
          alpha: 0.35,
          duration: 900,
          yoyo: true,
          repeat: -1,
        });
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_idle', boboMood: step.mood ?? 'talk' });
        return;
      }

      case 'lava_bridge': {
        const lavaGlow = this.add.rectangle(cx, 548, GAME_WIDTH, 24, 0xff5722, 0.72);
        this.stageGroup.add(lavaGlow);
        this.tweens.add({
          targets: lavaGlow,
          alpha: 0.4,
          scaleY: 1.4,
          duration: 650,
          yoyo: true,
          repeat: -1,
        });
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_attack', boboMood: step.mood ?? 'worried' });
        return;
      }

      case 'dark_gate':
      case 'shadow_army': {
        const gate = this.add.rectangle(cx + 280, 395, 160, 260, 0x0f172a, 0.92).setStrokeStyle(6, 0xa855f7);
        this.stageGroup.add(gate);
        if (step.animation === 'shadow_army') {
          for (let i = 0; i < 5; i++) {
            const guard = this.add
              .image(760 + i * 78, 456, 'enemy_armored')
              .setScale(1.1)
              .setTint(0x3b0764);
            this.stageGroup.add(guard);
            this.tweens.add({
              targets: guard,
              y: 444,
              duration: 580 + i * 90,
              yoyo: true,
              repeat: -1,
            });
          }
        }
        this.addGroundAndHeroes(step, { subbiX: 300, boboX: 190, subbiPose: 'subbi_attack', boboMood: step.mood ?? 'worried' });
        return;
      }

      case 'restore_stars':
      case 'celebrate':
      case 'boss_victory': {
        this.addFiveStarsArc(cx, 195, true);
        this.addGroundAndHeroes(step, {
          subbiPose: 'subbi_celebrate',
          boboMood: 'happy',
          bounceSubbi: true,
        });
        return;
      }

      case 'world_intro':
      case 'heroes_resolve':
      default: {
        this.addGroundAndHeroes(step, {
          subbiPose: step.animation === 'heroes_resolve' ? 'subbi_attack' : 'subbi_idle',
          boboMood: step.mood ?? 'talk',
        });
        return;
      }
    }
  }

  private spawnWindStreaks(count: number): void {
    for (let i = 0; i < count; i++) {
      const rect = this.add.rectangle(
        Math.random() * GAME_WIDTH,
        Math.random() * GAME_HEIGHT,
        65 + Math.random() * 95,
        2.5,
        0xe2e8f0,
        0.34
      );
      this.stageGroup.add(rect);
      this.windParticles.push({ rect, vx: -(460 + Math.random() * 290), vy: 35 });
    }
  }

  private spawnWeatherDots(
    count: number,
    color: number,
    vx: number,
    vy: number,
    radius: number
  ): void {
    for (let i = 0; i < count; i++) {
      const dot = this.add
        .circle(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, radius, color)
        .setAlpha(0.55);
      this.stageGroup.add(dot);
      this.weatherParticles.push({
        obj: dot,
        vx: vx * (0.7 + Math.random() * 0.6),
        vy: vy * (0.7 + Math.random() * 0.6),
      });
    }
  }

  public update(_time: number, delta: number): void {
    if (this.isPaused || this.finishing) return;

    const dtMs = Math.min(delta, 50);
    SubtitleManager.tick(dtMs);

    const dt = dtMs / 1000;
    if (
      this.currentAnim === 'something_wrong' ||
      this.currentAnim === 'mystery_window' ||
      this.currentAnim === 'storm_swirl'
    ) {
      for (const w of this.windParticles) {
        w.rect.x += w.vx * dt;
        w.rect.y += w.vy * dt;
        if (w.rect.x < -120) {
          w.rect.x = GAME_WIDTH + 80;
          w.rect.y = Math.random() * GAME_HEIGHT;
        }
      }
    }

    for (const p of this.weatherParticles) {
      p.obj.x += p.vx * dt;
      p.obj.y += p.vy * dt;
      if (p.obj.x < -20) p.obj.x = GAME_WIDTH + 20;
      if (p.obj.x > GAME_WIDTH + 20) p.obj.x = -20;
      if (p.obj.y > GAME_HEIGHT + 20) p.obj.y = -20;
      if (p.obj.y < -20) p.obj.y = GAME_HEIGHT + 20;
    }
  }
}
