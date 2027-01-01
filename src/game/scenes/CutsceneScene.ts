import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type BoboMood,
  type CutscenePayload,
  type CutsceneStep,
} from '../GameConfig.ts';
import { AudioManager } from '../AudioManager.ts';
import { Bobo } from '../Bobo.ts';
import { CameraController } from '../CameraController.ts';
import { ProgressionManager } from '../ProgressionManager.ts';
import { ShadowKing } from '../ShadowKing.ts';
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
  private activeFog: Array<{ obj: Phaser.GameObjects.Ellipse; vx: number }> = [];
  private currentAnim = '';
  private currentSpeaker: CutsceneStep['speaker'] = 'narrator';
  private cameraCtrl!: CameraController;
  private isPaused = false;
  private autoAdvance = true;
  private finishing = false;
  private pendingAdvanceTimer: Phaser.Time.TimerEvent | null = null;
  private activeLightningTimer: Phaser.Time.TimerEvent | null = null;
  private stepToken = 0;
  private activeBobos: Array<{
    bobo: Bobo;
    mood: BoboMood;
    baseY: number;
    hoverAmp?: number;
    entering?: boolean;
  }> = [];
  private activeShadowKings: Array<{ sk: ShadowKing; entering?: boolean }> = [];
  private heroFocusRef: { sprite: Phaser.GameObjects.Image; baseScale: number } | null = null;

  constructor() {
    super({ key: 'CutsceneScene' });
  }

  public init(data: { payload?: CutscenePayload }): void {
    this.payload = data.payload ?? null;
    this.stepIndex = 0;
    this.windParticles = [];
    this.weatherParticles = [];
    this.activeFog = [];
    this.isPaused = false;
    this.finishing = false;
    this.pendingAdvanceTimer = null;
    this.activeLightningTimer = null;
    this.stepToken = 0;
    this.activeBobos = [];
    this.activeShadowKings = [];
    this.heroFocusRef = null;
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
    this.stepToken++;
    if (this.pendingAdvanceTimer) {
      this.pendingAdvanceTimer.remove(false);
      this.pendingAdvanceTimer = null;
    }
    if (this.activeLightningTimer) {
      this.activeLightningTimer.remove(false);
      this.activeLightningTimer = null;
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
      if (this.pendingAdvanceTimer) this.pendingAdvanceTimer.paused = true;
      if (this.activeLightningTimer) this.activeLightningTimer.paused = true;
    } else {
      this.tweens.resumeAll();
      this.cameraCtrl.resume();
      VoiceManager.resume();
      SubtitleManager.resume();
      if (this.pendingAdvanceTimer) this.pendingAdvanceTimer.paused = false;
      if (this.activeLightningTimer) this.activeLightningTimer.paused = false;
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
      VoiceManager.stop();
      SubtitleManager.clear();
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
    fallbackBottom: number,
    veilAlpha = 0.24
  ): Phaser.GameObjects.Image | null {
    if (this.textures.exists(key)) {
      const img = this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, key)
        .setDisplaySize(GAME_WIDTH * 1.12, GAME_HEIGHT * 1.12)
        .setDepth(0);
      const veil = this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050711, veilAlpha)
        .setDepth(1);
      this.stageGroup.add(img);
      this.stageGroup.add(veil);
      return img;
    }
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(fallbackTop, fallbackTop, fallbackBottom, fallbackBottom, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.stageGroup.add(g);
    return null;
  }

  private resolveBackdropKey(step: CutsceneStep): string {
    // Dedicated key-art for Shadow King Ka Hamla (Scene 4/9) & dark kingdom villain reveals
    if (
      (step.id === 'w1l1_o4' || (step.animation === 'villain_reveal' && step.backdrop === 'dark_kingdom')) &&
      this.textures.exists('bg_cutscene_shadow_attack')
    ) {
      return 'bg_cutscene_shadow_attack';
    }

    // Dedicated stormy village key-art for ominous night opening moments
    if (
      (step.animation === 'something_wrong' ||
        step.animation === 'mystery_window' ||
        step.animation === 'hero_sleep' ||
        step.animation === 'hero_wake') &&
      (step.backdrop === 'dark_kingdom' || step.backdrop === 'world_1') &&
      this.textures.exists('bg_cutscene_village_storm')
    ) {
      return 'bg_cutscene_village_storm';
    }

    switch (step.backdrop) {
      case 'happy_kingdom':
      case 'victory_kingdom':
        return 'bg_sunset';
      case 'world_6':
        return this.textures.exists('bg_sitara_jheel') ? 'bg_sitara_jheel' : 'bg_sunset';
      case 'dark_kingdom':
      case 'world_4':
        return 'bg_dark_castle';
      case 'world_1':
        return 'bg_world_1';
      case 'world_2':
        return 'bg_forest';
      case 'world_3':
        return 'bg_underwater';
      case 'world_5':
        return 'bg_shadow_kingdom';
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
    if (this.activeLightningTimer) {
      this.activeLightningTimer.remove(false);
      this.activeLightningTimer = null;
    }
    this.stageGroup.clear(true, true);
    this.windParticles = [];
    this.weatherParticles = [];
    this.activeFog = [];
    this.activeBobos = [];
    this.activeShadowKings = [];
    this.heroFocusRef = null;
    this.currentAnim = step.animation;
    this.currentSpeaker = step.speaker;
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

    const inferStepMood = (s: CutsceneStep) => {
      if (s.mood) return s.mood;
      if (s.animation === 'villain_reveal' || s.animation === 'boss_silhouette') return 'threatening';
      if (s.animation === 'celebrate' || s.animation === 'boss_victory' || s.animation === 'restore_stars') {
        return 'excited';
      }
      if (s.animation === 'hero_bat_ready' || s.animation === 'hero_resolve' || s.animation === 'heroes_resolve') {
        return 'determined';
      }
      if (s.animation === 'something_wrong' || s.animation === 'mystery_window' || s.animation === 'storm_swirl') {
        return 'worried';
      }
      if (s.music === 'suspense') return 'suspense';
      return 'talk';
    };

    const stepMood = inferStepMood(step);
    if (step.voiceText || step.text) {
      const expectsAudio = Boolean((step.voiceText ?? step.text).trim());
      if (expectsAudio) {
        SubtitleManager.setWaitingForAudio(true);
      }
      VoiceManager.speak(step.speaker, step.voiceText ?? step.text, {
        audioUrl: step.audioUrl,
        mood: stepMood,
        onStart: () => {
          if (token === this.stepToken && !this.finishing) {
            SubtitleManager.setWaitingForAudio(false);
          }
        },
        onAudioDuration: (realMs) => {
          if (token === this.stepToken && !this.finishing) {
            SubtitleManager.syncDuration(realMs);
          }
        },
        onEnd: () => {
          if (token === this.stepToken && !this.finishing) {
            SubtitleManager.markSpeechEnded();
          }
        },
      });
    } else {
      VoiceManager.stop();
    }

    // Prefetch the very next cutscene step's natural Hindi voice while this one plays
    const nextStep = this.payload.steps[this.stepIndex + 1];
    if (nextStep && (nextStep.voiceText || nextStep.text) && !nextStep.audioUrl) {
      VoiceManager.prefetch(
        nextStep.speaker,
        nextStep.voiceText ?? nextStep.text,
        inferStepMood(nextStep)
      );
    }

    this.pushHudState();
  }

  private addLetterbox(): void {
    const topBar = this.add
      .rectangle(GAME_WIDTH / 2, 18, GAME_WIDTH, 36, 0x05060b, 0.78)
      .setDepth(28);
    const botBar = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 18, GAME_WIDTH, 36, 0x05060b, 0.84)
      .setDepth(28);
    // Subtle lower atmospheric gradient fade so the subtitle card sits cleanly over art
    const lowerFade = this.add.graphics().setDepth(26);
    lowerFade.fillGradientStyle(0x050711, 0x050711, 0x04050c, 0x04050c, 0, 0, 0.78, 0.78);
    lowerFade.fillRect(0, GAME_HEIGHT - 220, GAME_WIDTH, 220);
    this.stageGroup.add(topBar);
    this.stageGroup.add(botBar);
    this.stageGroup.add(lowerFade);
  }

  private addAtmosphericFog(color: number, alpha: number, count: number, baseY = 515): void {
    for (let i = 0; i < count; i++) {
      const fog = this.add
        .ellipse(
          Math.random() * (GAME_WIDTH + 320) - 160,
          baseY + (Math.random() - 0.5) * 65,
          280 + Math.random() * 240,
          54 + Math.random() * 44,
          color,
          alpha * (0.65 + Math.random() * 0.55)
        )
        .setDepth(7);
      this.stageGroup.add(fog);
      this.activeFog.push({ obj: fog, vx: (i % 2 === 0 ? 1 : -1) * (10 + Math.random() * 18) });
    }
  }

  private addRimHalo(
    x: number,
    y: number,
    radius: number,
    color: number,
    alpha: number
  ): Phaser.GameObjects.Arc {
    const halo = this.add.circle(x, y, radius, color, alpha).setDepth(8);
    this.stageGroup.add(halo);
    this.tweens.add({
      targets: halo,
      scale: 1.12,
      alpha: alpha * 0.68,
      duration: 1650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return halo;
  }

  private drawLightningBolt(
    startX: number,
    endY: number,
    color = 0xd8b4fe,
    withFlash = true
  ): void {
    const g = this.add.graphics().setDepth(22);
    let x = startX;
    let y = 0;
    const steps = 8;
    const dy = endY / steps;
    const pts: Array<{ x: number; y: number }> = [{ x, y }];
    for (let i = 1; i <= steps; i++) {
      x += (Math.random() - 0.5) * 76;
      y = i * dy;
      pts.push({ x, y });
    }

    // Outer violet glow stroke
    g.lineStyle(9, color, 0.34);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();

    // Inner blazing core bolt
    g.lineStyle(3, 0xfaf5ff, 0.96);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();

    this.stageGroup.add(g);
    if (withFlash) {
      this.cameraCtrl.flash(180, 196, 150, 255);
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private startAmbientLightning(intervalMs: number, color: number, playAudio: boolean): void {
    const strike = () => {
      if (this.isPaused || this.finishing) return;
      const sx = GAME_WIDTH * (0.2 + Math.random() * 0.62);
      this.drawLightningBolt(sx, 360 + Math.random() * 140, color, true);
      if (playAudio) AudioManager.playSfx('thunder');
    };
    this.activeLightningTimer = this.time.addEvent({
      delay: intervalMs,
      loop: true,
      callback: strike,
    });
  }

  private spawnShadowKing(
    x: number,
    y: number,
    scale: number,
    state: 'idle' | 'float' | 'speak' | 'summon' | 'attack' | 'transform' | 'battle',
    entering = false
  ): { sk: ShadowKing; entry: { sk: ShadowKing; entering?: boolean } } {
    const sk = new ShadowKing(this, x, y, scale).setState(state);
    sk.setDepth(12);
    this.stageGroup.add(sk);
    const entry = { sk, entering };
    this.activeShadowKings.push(entry);
    return { sk, entry };
  }

  private addWorldAtmosphere(backdrop: CutsceneStep['backdrop']): void {
    if (backdrop === 'world_2') {
      this.spawnWeatherDots(22, 0xfde68a, -220, 40, 2.8);
      this.addAtmosphericFog(0x3a2e1d, 0.2, 5, 520);
    } else if (backdrop === 'world_3') {
      this.spawnWeatherDots(26, 0xe0f2fe, -38, 105, 3.2);
      this.addAtmosphericFog(0x16324f, 0.24, 5, 520);
    } else if (backdrop === 'world_4') {
      this.spawnWeatherDots(24, 0xfb923c, 28, -95, 3.4);
      this.addAtmosphericFog(0x2a0f0c, 0.26, 6, 525);
    } else if (backdrop === 'world_5' || backdrop === 'dark_kingdom') {
      this.spawnWeatherDots(22, 0xc084fc, 16, -48, 3.2);
      this.addAtmosphericFog(0x1b0b2e, 0.34, 7, 510);
    } else if (backdrop === 'happy_kingdom' || backdrop === 'victory_kingdom') {
      this.spawnWeatherDots(18, 0xfef08a, 18, -32, 3);
      this.addAtmosphericFog(0x1f3a36, 0.16, 4, 535);
    } else {
      this.spawnWeatherDots(16, 0x99f6e4, 18, -32, 2.8);
      this.addAtmosphericFog(0x0c272b, 0.24, 5, 525);
    }
  }

  private addGroundAndHeroes(
    step: CutsceneStep,
    options?: {
      subbiPose?: string;
      boboMood?: BoboMood;
      subbiX?: number;
      boboX?: number;
      boboY?: number;
      bounceSubbi?: boolean;
      sleepZ?: boolean;
      hideBobo?: boolean;
      walkInSubbi?: boolean;
      swoopInBobo?: boolean;
      subbiScale?: number;
    }
  ): { subbi: Phaser.GameObjects.Image; bobo: Bobo | null; label: Phaser.GameObjects.Text } {
    const groundTex =
      step.backdrop.startsWith('world_') && this.textures.exists(`ground_${step.backdrop.split('_')[1]}`)
        ? `ground_${step.backdrop.split('_')[1]}`
        : 'ground_1';

    // Seamless deep dark earth gradient beneath ground tiles (replaces old flat grey slabs)
    const earthGrad = this.add.graphics().setDepth(9);
    const earthTop =
      step.backdrop === 'world_4'
        ? 0x1c0d0d
        : step.backdrop === 'world_5' || step.backdrop === 'dark_kingdom'
        ? 0x0f0818
        : step.backdrop === 'world_3'
        ? 0x0d1b2a
        : 0x0e1a18;
    earthGrad.fillGradientStyle(earthTop, earthTop, 0x04050a, 0x04050a, 0.96, 0.96, 1, 1);
    earthGrad.fillRect(0, 540, GAME_WIDTH, GAME_HEIGHT - 540);
    this.stageGroup.add(earthGrad);

    for (let x = 0; x < GAME_WIDTH + 64; x += 64) {
      const tile = this.add.image(x + 32, 536, groundTex).setDepth(10);
      if (step.backdrop === 'dark_kingdom' || step.backdrop === 'world_5') {
        tile.setTint(0x6b5b7a);
      }
      this.stageGroup.add(tile);
    }

    const subbiX = options?.subbiX ?? 420;
    const boboX = options?.boboX ?? 295;
    const boboY = options?.boboY ?? 378;
    const subbiScale = options?.subbiScale ?? 1.38;
    const rawPose = (options?.subbiPose ?? 'subbi_idle').replace(/^subbi_/, '');
    const outfitKey = ProgressionManager.getActiveHeroTextureKey(rawPose);
    const subbiPose = this.textures.exists(outfitKey)
      ? outfitKey
      : options?.subbiPose ?? 'subbi_idle';
    const boboMood: BoboMood = options?.boboMood ?? step.mood ?? 'happy';

    // Grounded contact shadow & warm silhouette rim light behind Subhan
    const shadow = this.add.ellipse(subbiX, 504, 80, 18, 0x020617, 0.62).setDepth(11);
    this.stageGroup.add(shadow);
    const heroRim = this.addRimHalo(subbiX, 444, 58, 0xfbbf24, step.speaker === 'subbi' ? 0.16 : 0.08);
    heroRim.setDepth(11);

    const startSubbiX = options?.walkInSubbi ? subbiX - 150 : subbiX;
    const subbi = this.add.image(startSubbiX, 444, subbiPose).setScale(subbiScale).setDepth(13);
    this.stageGroup.add(subbi);
    this.heroFocusRef = { sprite: subbi, baseScale: subbiScale };

    const label = this.add
      .text(startSubbiX, 362, ProgressionManager.getHeroDisplayName(), {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '15px',
        color: '#f5d08a',
        stroke: '#09090b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(15);
    this.stageGroup.add(label);

    if (options?.walkInSubbi) {
      this.tweens.add({
        targets: [subbi, label],
        x: subbiX,
        duration: 680,
        ease: 'Quad.easeOut',
      });
    }

    // Subtle speaker focus dimming on non-speaking hero
    if (step.speaker === 'shadow_king') {
      subbi.setAlpha(0.88);
    }

    let bobo: Bobo | null = null;
    if (!options?.hideBobo) {
      const startBoboX = options?.swoopInBobo ? boboX - 170 : boboX;
      const startBoboY = options?.swoopInBobo ? boboY - 90 : boboY;
      this.addRimHalo(boboX, boboY, 44, 0x22d3ee, step.speaker === 'bobo' ? 0.2 : 0.1);
      bobo = new Bobo(this, startBoboX, startBoboY, 1.04);
      bobo.setMood(boboMood);
      bobo.setDepth(14);
      this.stageGroup.add(bobo);
      const boboEntry: {
        bobo: Bobo;
        mood: BoboMood;
        baseY: number;
        hoverAmp?: number;
        entering?: boolean;
      } = {
        bobo,
        mood: boboMood,
        baseY: boboY,
        hoverAmp: 11,
        entering: Boolean(options?.swoopInBobo),
      };
      this.activeBobos.push(boboEntry);

      if (options?.swoopInBobo) {
        this.tweens.add({
          targets: bobo,
          x: boboX,
          y: boboY,
          duration: 720,
          ease: 'Back.easeOut',
          onComplete: () => {
            boboEntry.entering = false;
          },
        });
      }
    }

    if (options?.bounceSubbi) {
      this.tweens.add({
        targets: [subbi, label],
        y: '-=14',
        duration: 460,
        yoyo: true,
        repeat: -1,
        ease: 'Quad.easeOut',
      });
    }

    if (options?.sleepZ) {
      for (let i = 0; i < 3; i++) {
        const z = this.add
          .text(subbiX + 42 + i * 20, 388 - i * 18, 'Z', {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: `${18 + i * 5}px`,
            color: '#e2e8f0',
            stroke: '#09090b',
            strokeThickness: 4,
          })
          .setAlpha(0)
          .setDepth(16);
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
        const star = this.add.image(cx, 35, 'power_star').setScale(0.25).setAlpha(0).setDepth(16);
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
        const star = this.add.image(sx, sy, 'power_star').setScale(0.78).setDepth(15);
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

  private spawnCagedBobo(x: number, y: number, mood: BoboMood): {
    bobo: Bobo;
    cage: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
  } {
    this.addRimHalo(x, y, 56, 0xa855f7, 0.22);
    const bobo = new Bobo(this, x, y, 0.94);
    bobo.setMood(mood);
    bobo.setDepth(14);
    this.stageGroup.add(bobo);
    this.activeBobos.push({ bobo, mood, baseY: y, hoverAmp: 6 });

    const cage = this.textures.exists('sk_shadow_cage')
      ? this.add.image(x, y + 2, 'sk_shadow_cage').setScale(1.05).setDepth(15).setAlpha(0.94)
      : this.add
          .rectangle(x, y, 96, 122, 0x581c87, 0.22)
          .setStrokeStyle(4, 0xc084fc, 0.95)
          .setDepth(15);
    this.stageGroup.add(cage);
    this.tweens.add({
      targets: cage,
      alpha: 0.72,
      y: y + 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return { bobo, cage };
  }

  private directScene(step: CutsceneStep, durationMs: number): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const bgKey = this.resolveBackdropKey(step);
    const isShadowAttack = bgKey === 'bg_cutscene_shadow_attack';
    const isStormyVillage = bgKey === 'bg_cutscene_village_storm';

    const bg = this.addPaintedBackdrop(
      bgKey,
      0x141724,
      0x070910,
      isShadowAttack ? 0.14 : isStormyVillage ? 0.18 : 0.24
    );
    this.cameraCtrl.applyShot(step.camera ?? 'wide_establish', bg, durationMs);
    this.addWorldAtmosphere(step.backdrop);

    if (step.animation === 'title_transition') {
      this.stageGroup.add(
        this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x050711, 0.42).setDepth(10)
      );
      AudioManager.playSfx('title_hit');
      return;
    }

    this.addLetterbox();

    // Signature Bobo Kidnapping (World 4 Level 5)
    if (step.id === 'w4l5_kidnap_o1') {
      this.cameraCtrl.shake(380, 0.01);
      AudioManager.playSfx('magic_explosion');
      this.startAmbientLightning(2800, 0xc084fc, false);
      const { sk } = this.spawnShadowKing(cx + 210, 290, 0.88, 'summon');
      sk.setFlipX(true);
      sk.playSummonBurst();
      this.spawnCagedBobo(cx + 42, 336, 'scared');
      this.addGroundAndHeroes(step, {
        subbiX: 280,
        subbiPose: 'subbi_attack',
        hideBobo: true,
        walkInSubbi: true,
      });
      return;
    }

    if (step.id === 'w4l5_kidnap_o2') {
      this.startAmbientLightning(3200, 0xa855f7, false);
      this.spawnCagedBobo(cx + 150, 326, 'worried');
      this.addGroundAndHeroes(step, {
        subbiX: 340,
        subbiPose: 'subbi_talk',
        hideBobo: true,
        walkInSubbi: true,
      });
      return;
    }

    // Signature Bobo Rescue Reunion (World 4 Level 10 Ending)
    if (step.id === 'w4l10_rescue_e1') {
      AudioManager.playSfx('star');
      const { bobo } = this.addGroundAndHeroes(step, {
        subbiX: 430,
        boboX: 600,
        boboY: 368,
        subbiPose: 'subbi_celebrate',
        boboMood: 'happy',
        bounceSubbi: true,
      });
      // Shatter lingering cursed cage shards outward in golden-cyan light!
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        const p = this.add
          .image(cx + 120, 340, 'particle')
          .setScale(1.1)
          .setTint(i % 2 === 0 ? 0x67e8f9 : 0xfde047)
          .setDepth(18);
        this.stageGroup.add(p);
        this.tweens.add({
          targets: p,
          x: cx + 120 + Math.cos(ang) * 190,
          y: 340 + Math.sin(ang) * 150,
          alpha: 0,
          scale: 0.1,
          duration: 950,
          ease: 'Quad.easeOut',
          onComplete: () => p.destroy(),
        });
      }
      if (bobo) {
        const entry = this.activeBobos.find((b) => b.bobo === bobo);
        if (entry) entry.entering = true;
        bobo.setPosition(cx + 180, 315);
        this.tweens.add({
          targets: bobo,
          x: 560,
          y: 368,
          duration: 820,
          ease: 'Back.easeOut',
          onComplete: () => {
            if (entry) entry.entering = false;
          },
        });
      }
      return;
    }

    // Signature Final Confrontation (World 5 Level 10)
    if (step.id === 'w5l10_final_o1') {
      this.cameraCtrl.shake(460, 0.012);
      AudioManager.playSfx('boss_roar');
      this.startAmbientLightning(2400, 0xd8b4fe, true);
      const { sk } = this.spawnShadowKing(cx + 225, 290, 0.96, 'transform');
      sk.setFlipX(true);
      sk.playSummonBurst();
      this.addGroundAndHeroes(step, {
        subbiX: 290,
        boboX: 185,
        subbiPose: 'subbi_attack_overhead',
        boboMood: 'angry',
        walkInSubbi: true,
      });
      return;
    }

    // Final Defeat & Golden Star Restoration (World 5 Level 10 Ending)
    if (step.id === 'w5l10_final_e1') {
      const { sk } = this.spawnShadowKing(cx, 270, 0.85, 'summon');
      this.time.delayedCall(260, () => {
        if (!this.finishing && sk.active) sk.playDefeatDisintegration();
      });
      this.addFiveStarsArc(cx, 195, true);
      this.addGroundAndHeroes(step, {
        subbiX: 420,
        boboX: 295,
        subbiPose: 'subbi_celebrate',
        boboMood: 'happy',
        bounceSubbi: true,
      });
      return;
    }

    switch (step.animation) {
      case 'peaceful': {
        this.addFiveStarsArc(430, 190, false);
        for (let i = 0; i < 6; i++) {
          const bird = this.add.graphics().setDepth(9);
          bird.lineStyle(2.5, 0x0f172a, 0.72);
          bird.beginPath();
          bird.arc(-7, 0, 8, Math.PI, 0, false);
          bird.arc(7, 0, 8, Math.PI, 0, false);
          bird.strokePath();
          bird.setPosition(-60 - i * 105, 115 + (i % 3) * 44);
          this.stageGroup.add(bird);
          this.tweens.add({
            targets: bird,
            x: GAME_WIDTH + 90,
            y: bird.y - 24,
            duration: 9200 + i * 750,
            repeat: -1,
            ease: 'Linear',
          });
        }
        return;
      }

      case 'something_wrong': {
        this.spawnWindStreaks(28);
        this.startAmbientLightning(2800, 0xc084fc, true);
        AudioManager.playSfx('thunder');
        this.addRimHalo(320, 395, 58, 0x38bdf8, 0.18);
        const bobo = new Bobo(this, 120, 320, 1.12);
        bobo.setMood('worried');
        bobo.setDepth(14);
        this.stageGroup.add(bobo);
        const boboEntry = { bobo, mood: 'worried' as BoboMood, baseY: 392, hoverAmp: 10, entering: true };
        this.activeBobos.push(boboEntry);
        this.tweens.add({
          targets: bobo,
          x: 320,
          y: 392,
          duration: 780,
          ease: 'Back.easeOut',
          onComplete: () => {
            boboEntry.entering = false;
          },
        });
        return;
      }

      case 'mystery_window': {
        this.spawnWindStreaks(22);
        this.startAmbientLightning(3000, 0xc084fc, false);
        const winGlow = this.add.ellipse(cx - 20, cy - 35, 190, 230, 0x7e22ce, 0.24).setDepth(6);
        this.stageGroup.add(winGlow);

        // Menacing Shadow King silhouette gliding slowly through the storm
        const { sk } = this.spawnShadowKing(cx - 120, cy - 28, 0.78, 'float');
        sk.setAlpha(0.76);
        this.tweens.add({
          targets: sk,
          x: cx + 70,
          duration: 3600,
          ease: 'Sine.easeInOut',
        });

        for (let i = 0; i < 5; i++) {
          const sx = cx - 260 + i * 130;
          const sy = 155 + (i % 2) * 34;
          const star = this.add.image(sx, sy, 'power_star').setScale(0.9).setDepth(16);
          this.stageGroup.add(star);
          this.tweens.add({
            targets: star,
            x: cx,
            y: cy - 45,
            scale: 0.12,
            alpha: 0,
            delay: 320 + i * 165,
            duration: 820,
            ease: 'Cubic.easeIn',
          });
        }
        const capturedToken = this.stepToken;
        this.time.delayedCall(660, () => {
          if (this.finishing || capturedToken !== this.stepToken || this.isPaused) return;
          AudioManager.playSfx('thunder');
          this.drawLightningBolt(cx + 80, 340, 0xd8b4fe, true);
        });
        if (step.speaker === 'subbi') {
          this.addGroundAndHeroes(step, {
            subbiX: 315,
            boboX: 195,
            subbiPose: 'subbi_talk',
            boboMood: 'worried',
          });
        } else if (step.speaker === 'bobo') {
          const mood: BoboMood = step.mood ?? 'worried';
          const bobo = new Bobo(this, 240, 412, 1.06);
          bobo.setMood(mood);
          bobo.setDepth(14);
          this.stageGroup.add(bobo);
          this.activeBobos.push({ bobo, mood, baseY: 410, hoverAmp: 10 });
        }
        return;
      }

      case 'villain_reveal': {
        this.cameraCtrl.shake(460, 0.012);
        AudioManager.playSfx('magic_explosion');
        this.startAmbientLightning(2400, 0xd8b4fe, true);
        this.drawLightningBolt(cx + 120, 390, 0xe9d5ff, true);

        // Dramatic Scene 4/9 "Shadow King Ka Hamla" staging!
        if (isShadowAttack) {
          // 5 stolen golden stars spiralling upward into his storm vortex
          for (let i = 0; i < 5; i++) {
            const sx = cx - 280 + i * 140;
            const star = this.add.image(sx, 420 + (i % 2) * 32, 'power_star').setScale(0.84).setDepth(15);
            this.stageGroup.add(star);
            this.tweens.add({
              targets: star,
              x: cx + (i - 2) * 42,
              y: 120 + Math.abs(i - 2) * 18,
              scale: 0.36,
              alpha: 0.72,
              duration: 1850 + i * 180,
              repeat: -1,
              yoyo: true,
              ease: 'Sine.easeInOut',
            });
          }

          const { sk, entry } = this.spawnShadowKing(cx, 120, 0.72, 'summon', true);
          sk.setBaseY(286);
          sk.setPosition(cx, 120);
          sk.setAlpha(0);
          sk.playSummonBurst();
          this.tweens.add({
            targets: sk,
            y: 286,
            scale: 0.96,
            alpha: 1,
            duration: 680,
            ease: 'Back.easeOut',
            onComplete: () => {
              entry.entering = false;
            },
          });
          return;
        }

        // Villain reveal inside other worlds (with Subhan & Bobo bracing!)
        const { sk, entry } = this.spawnShadowKing(cx + 210, 175, 0.62, 'summon', true);
        sk.setFlipX(true);
        sk.setAlpha(0);
        sk.setBaseY(290);
        sk.setPosition(cx + 210, 175);
        sk.playSummonBurst();
        this.tweens.add({
          targets: sk,
          y: 290,
          scale: 0.88,
          alpha: 1,
          duration: 640,
          ease: 'Back.easeOut',
          onComplete: () => {
            entry.entering = false;
          },
        });
        this.addGroundAndHeroes(step, {
          subbiX: 285,
          boboX: 175,
          subbiPose: 'subbi_idle',
          boboMood: 'worried',
          walkInSubbi: true,
        });
        return;
      }

      case 'boss_silhouette': {
        this.cameraCtrl.shake(380, 0.01);
        AudioManager.playSfx('boss_roar');
        const bossTex =
          step.backdrop === 'world_1'
            ? 'boss_grum'
            : step.backdrop === 'world_2'
            ? 'boss_sand_monster'
            : step.backdrop === 'world_3'
            ? 'boss_ice_beast'
            : step.backdrop === 'world_4'
            ? 'boss_fire_dragon'
            : step.backdrop === 'world_6'
            ? 'boss_star_guardian'
            : 'shadow_king';

        if (bossTex === 'shadow_king' || step.speaker === 'shadow_king') {
          const { sk } = this.spawnShadowKing(cx + 200, 290, 0.88, 'battle');
          sk.setFlipX(true);
          sk.playSummonBurst();
        } else {
          const finalTex = this.textures.exists(bossTex) ? bossTex : 'shadow_king';
          const villain = this.add
            .image(cx + 195, cy - 18, finalTex)
            .setScale(0.4)
            .setAlpha(0)
            .setTint(0x0f172a)
            .setDepth(12);
          this.stageGroup.add(villain);
          this.tweens.add({
            targets: villain,
            scale: 1.9,
            alpha: 0.96,
            duration: 560,
            ease: 'Back.easeOut',
          });
          this.tweens.add({
            targets: villain,
            y: cy - 34,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
        this.addGroundAndHeroes(step, {
          subbiX: 280,
          boboX: 170,
          subbiPose: 'subbi_idle',
          boboMood: 'worried',
        });
        return;
      }

      case 'hero_sleep': {
        this.addRimHalo(210, 445, 76, 0xf59e0b, 0.14);
        this.stageGroup.add(
          this.add.image(210, 506, 'prop_cottage').setOrigin(0.5, 1).setScale(1.12).setDepth(11)
        );
        this.addGroundAndHeroes(step, {
          subbiX: 460,
          boboX: 640,
          boboY: 374,
          subbiPose: 'subbi_land',
          boboMood: 'worried',
          sleepZ: true,
          swoopInBobo: true,
        });
        return;
      }

      case 'hero_wake':
      case 'hero_resolve':
      case 'hero_bat_ready': {
        if (step.backdrop === 'world_1') {
          this.addRimHalo(210, 445, 76, 0xf59e0b, 0.14);
          this.stageGroup.add(
            this.add.image(210, 506, 'prop_cottage').setOrigin(0.5, 1).setScale(1.12).setDepth(11)
          );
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
        const treat = this.add.image(665, 355, 'coin').setScale(1.15).setDepth(15);
        this.stageGroup.add(treat);
        this.tweens.add({
          targets: treat,
          y: 332,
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
        const pillar = this.add.rectangle(cx + 260, 320, 92, 340, 0x38bdf8, 0.24).setDepth(9);
        const star = this.add.image(cx + 260, 260, 'power_star').setScale(1.15).setDepth(12);
        this.stageGroup.add(pillar);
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
        const chest = this.add
          .rectangle(cx + 225, 476, 118, 76, 0x78350f)
          .setStrokeStyle(4, 0xfacc15)
          .setDepth(12);
        const lid = this.add
          .rectangle(cx + 225, 430, 128, 28, 0xb45309)
          .setStrokeStyle(3, 0xfde047)
          .setDepth(13);
        this.stageGroup.add(chest);
        this.stageGroup.add(lid);
        this.tweens.add({ targets: lid, y: 412, angle: -10, duration: 750, ease: 'Back.easeOut' });
        for (let i = 0; i < 8; i++) {
          const coin = this.add.image(cx + 225, 434, 'coin').setScale(0.75).setDepth(14);
          this.stageGroup.add(coin);
          const ang = -Math.PI + 0.35 + (i / 7) * (Math.PI - 0.7);
          this.tweens.add({
            targets: coin,
            x: cx + 225 + Math.cos(ang) * 140,
            y: 336 + Math.sin(ang) * 90,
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
        this.startAmbientLightning(3200, 0xc084fc, false);
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_run1', boboMood: 'worried' });
        return;
      }

      case 'frozen_lake': {
        const iceGlow = this.add.rectangle(cx, 536, GAME_WIDTH, 18, 0xbae6fd, 0.68).setDepth(11);
        this.stageGroup.add(iceGlow);
        this.tweens.add({
          targets: iceGlow,
          alpha: 0.32,
          duration: 900,
          yoyo: true,
          repeat: -1,
        });
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_idle', boboMood: step.mood ?? 'talk' });
        return;
      }

      case 'lava_bridge': {
        const lavaGlow = this.add.rectangle(cx, 544, GAME_WIDTH, 24, 0xf97316, 0.65).setDepth(11);
        this.stageGroup.add(lavaGlow);
        this.tweens.add({
          targets: lavaGlow,
          alpha: 0.35,
          scaleY: 1.35,
          duration: 650,
          yoyo: true,
          repeat: -1,
        });
        this.addGroundAndHeroes(step, { subbiPose: 'subbi_attack', boboMood: step.mood ?? 'worried' });
        return;
      }

      case 'dark_gate':
      case 'shadow_army': {
        const gateGlow = this.add.ellipse(cx + 250, 385, 220, 290, 0x581c87, 0.36).setDepth(9);
        const gate = this.add
          .rectangle(cx + 250, 392, 152, 248, 0x070512, 0.94)
          .setStrokeStyle(5, 0xa855f7)
          .setDepth(10);
        this.stageGroup.add(gateGlow);
        this.stageGroup.add(gate);
        if (step.animation === 'shadow_army') {
          for (let i = 0; i < 4; i++) {
            const guard = this.add
              .image(760 + i * 86, 456, 'enemy_armored')
              .setScale(1.12)
              .setTint(0x4c1d95)
              .setDepth(12);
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
        this.addGroundAndHeroes(step, {
          subbiX: 305,
          boboX: 190,
          subbiPose: 'subbi_attack',
          boboMood: step.mood ?? 'worried',
        });
        return;
      }

      case 'restore_stars':
      case 'celebrate':
      case 'boss_victory': {
        this.addFiveStarsArc(cx, 190, true);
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
      const rect = this.add
        .rectangle(
          Math.random() * GAME_WIDTH,
          Math.random() * GAME_HEIGHT,
          65 + Math.random() * 95,
          2.2,
          0xcbd5e1,
          0.28
        )
        .setDepth(18);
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
        .setAlpha(0.5)
        .setDepth(17);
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

    for (const f of this.activeFog) {
      f.obj.x += f.vx * dt;
      if (f.obj.x > GAME_WIDTH + 220) f.obj.x = -220;
      if (f.obj.x < -220) f.obj.x = GAME_WIDTH + 220;
    }

    const activeVoice = VoiceManager.isSpeaking() ? VoiceManager.getActiveSpeaker() : null;
    const isBoboSpeaking = activeVoice === 'bobo';
    const isShadowKingSpeaking = activeVoice === 'shadow_king' || this.currentSpeaker === 'shadow_king';

    for (const entry of this.activeBobos) {
      if (entry.bobo.active) {
        entry.bobo.updateShowcase(dtMs, {
          isBoboSpeaking,
          moodOverride: entry.mood,
          baseY: entry.entering ? entry.bobo.y : entry.baseY,
          hoverAmp: entry.entering ? 0 : entry.hoverAmp,
        });
      }
    }

    for (const entry of this.activeShadowKings) {
      if (entry.sk.active) {
        entry.sk.updateShadowKing(dtMs, isShadowKingSpeaking, Boolean(entry.entering));
      }
    }

    if (this.heroFocusRef?.sprite.active) {
      const targetScale =
        activeVoice === 'subbi'
          ? this.heroFocusRef.baseScale * 1.04
          : this.heroFocusRef.baseScale;
      const s = Phaser.Math.Linear(this.heroFocusRef.sprite.scaleX, targetScale, dt * 6);
      this.heroFocusRef.sprite.setScale(s);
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
