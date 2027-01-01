import { SaveManager } from './SaveManager.ts';

export type MusicTheme =
  | 'none'
  | 'menu'
  | 'world_1'
  | 'world_2'
  | 'world_3'
  | 'world_4'
  | 'world_5'
  | 'world_6'
  | 'boss'
  | 'cutscene'
  | 'suspense'
  | 'victory';

export type SfxName =
  | 'jump'
  | 'land'
  | 'bump'
  | 'attack'
  | 'attack_fast'
  | 'attack_overhead'
  | 'attack_spin'
  | 'coin'
  | 'coin_penalty'
  | 'powerup'
  | 'stomp'
  | 'hit'
  | 'hit_heavy'
  | 'hurt'
  | 'checkpoint'
  | 'break'
  | 'spring'
  | 'boss_roar'
  | 'boss_telegraph'
  | 'boss_defeat'
  | 'button'
  | 'dialogue'
  | 'star'
  | 'thunder'
  | 'magic_explosion'
  | 'title_hit'
  | 'secret';

interface ThemePattern {
  tempoMs: number;
  wave: OscillatorType;
  harmonyWave: OscillatorType;
  bassWave: OscillatorType;
  melody: Array<number | null>;
  harmony: Array<number | null>;
  bass: Array<number | null>;
}

const MIDI = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const PATTERNS: Record<Exclude<MusicTheme, 'none'>, ThemePattern> = {
  menu: {
    tempoMs: 215,
    wave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'sine',
    melody: [72, 76, 79, 84, 83, 79, 76, null, 74, 77, 81, 84, 83, 79, 74, null, 76, 79, 84, 88, 86, 84, 81, 79, 77, 76, 74, 76, 72, null, null, null],
    harmony: [64, null, 67, null, 67, null, 64, null, 65, null, 69, null, 67, null, 62, null, 64, null, 67, null, 69, null, 65, null, 62, null, 67, null, 64, null, null, null],
    bass: [48, null, 55, null, 52, null, 55, null, 53, null, 57, null, 55, null, 50, null, 48, null, 55, null, 53, null, 57, null, 55, null, 50, null, 48, null, 55, null],
  },
  world_1: {
    tempoMs: 170,
    wave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    melody: [
      76, 76, null, 76, null, 72, 76, null,
      79, null, null, null, 67, null, null, null,
      72, null, null, 67, null, null, 64, null,
      null, 69, null, 71, null, 70, 69, null,
      67, 76, 79, 81, null, 77, 79, null,
      76, null, 72, 74, 71, null, null, null,
      72, 74, 76, 79, 81, 79, 76, 72,
      74, 79, 77, 74, 72, null, null, null,
    ],
    harmony: [
      72, 72, null, 72, null, 67, 72, null,
      74, null, null, null, 62, null, null, null,
      67, null, null, 64, null, null, 60, null,
      null, 65, null, 67, null, 66, 65, null,
      64, 72, 74, 77, null, 72, 74, null,
      72, null, 67, 69, 67, null, null, null,
      67, 69, 72, 74, 76, 74, 72, 67,
      69, 74, 72, 69, 67, null, null, null,
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      55, null, 50, null, 55, null, 50, null,
      48, null, 55, null, 52, null, 55, null,
      53, null, 57, null, 55, null, 50, null,
      48, null, 55, null, 53, null, 57, null,
      48, null, 55, null, 55, null, 50, null,
      48, null, 55, null, 53, null, 57, null,
      55, null, 50, null, 48, null, 55, null,
    ],
  },
  // World 2: Mysterious Forest — gentle eerie woodwind feel
  world_2: {
    tempoMs: 215,
    wave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    melody: [64, 67, 71, 69, 67, 64, 62, null, 64, 67, 72, 71, 69, 66, 67, null, 71, 74, 72, 71, 69, 67, 64, null, 62, 64, 67, 66, 64, null, null, null],
    harmony: [59, null, 62, null, 64, null, 59, null, 60, null, 64, null, 62, null, 59, null, 64, null, 67, null, 64, null, 59, null, 57, null, 60, null, 59, null, null, null],
    bass: [40, null, 47, null, 40, null, 47, null, 43, null, 50, null, 45, null, 52, null, 40, null, 47, null, 43, null, 50, null, 38, null, 45, null, 40, null, 47, null],
  },
  // World 3: Underwater Kingdom — shimmering dreamy sine arpeggios
  world_3: {
    tempoMs: 225,
    wave: 'sine',
    harmonyWave: 'sine',
    bassWave: 'sine',
    melody: [72, 76, 79, 83, 79, 76, 74, 79, 72, 76, 81, 84, 81, 79, 76, null, 74, 79, 83, 86, 83, 79, 76, 74, 72, null, 76, 79, 74, 72, null, null],
    harmony: [64, null, 67, null, 69, null, 71, null, 64, null, 69, null, 72, null, 67, null, 67, null, 71, null, 74, null, 71, null, 64, null, 67, null, 64, null, null, null],
    bass: [48, null, null, 55, 52, null, null, 55, 45, null, null, 52, 50, null, null, 55, 43, null, null, 50, 48, null, null, 55, 48, null, null, 52, 48, null, null, null],
  },
  // World 4: Shadow Castle — gothic organ-like tension
  world_4: {
    tempoMs: 175,
    wave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'sawtooth',
    melody: [62, 65, 69, 68, 65, 64, 62, null, 62, 67, 70, 69, 67, 65, 64, null, 69, 72, 74, 72, 70, 69, 67, 65, 64, 65, 67, 64, 62, null, 62, null],
    harmony: [57, null, 62, null, 60, null, 57, null, 58, null, 62, null, 60, null, 57, null, 62, null, 65, null, 62, null, 60, null, 57, null, 60, null, 57, null, null, null],
    bass: [38, 38, 45, 38, 41, 41, 45, 41, 38, 38, 46, 38, 40, 40, 45, 40, 41, 41, 48, 41, 43, 43, 46, 43, 40, 40, 45, 40, 38, null, 38, null],
  },
  // World 5: Shadow Kingdom — intense heroic finale realm
  world_5: {
    tempoMs: 168,
    wave: 'sawtooth',
    harmonyWave: 'square',
    bassWave: 'square',
    melody: [60, 63, 67, 66, 63, 62, 60, null, 67, 68, 70, 68, 67, 63, 62, null, 60, 63, 67, 72, 70, 68, 67, 66, 65, 63, 62, 59, 60, null, 60, null],
    harmony: [55, null, 58, null, 55, null, 53, null, 55, null, 58, null, 55, null, 53, null, 55, null, 60, null, 60, null, 58, null, 55, null, 53, null, 55, null, null, null],
    bass: [36, null, 43, null, 39, null, 43, null, 36, null, 44, null, 43, null, 41, null, 36, null, 43, null, 41, null, 44, null, 43, null, 38, null, 36, null, 43, null],
  },
  // World 6: Secret Star Sanctuary — sparkling magical wonderland theme
  world_6: {
    tempoMs: 190,
    wave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'sine',
    melody: [76, 79, 83, 86, 84, 83, 79, null, 74, 78, 81, 86, 83, 81, 78, null, 79, 83, 86, 91, 88, 86, 83, 79, 81, 79, 78, 74, 79, null, null, null],
    harmony: [67, null, 71, null, 74, null, 71, null, 66, null, 69, null, 74, null, 69, null, 67, null, 71, null, 74, null, 71, null, 69, null, 74, null, 71, null, null, null],
    bass: [43, null, 50, null, 55, null, 50, null, 50, null, 57, null, 54, null, 50, null, 48, null, 55, null, 52, null, 55, null, 50, null, 54, null, 43, null, 50, null],
  },
  boss: {
    tempoMs: 148,
    wave: 'square',
    harmonyWave: 'sawtooth',
    bassWave: 'sawtooth',
    melody: [57, 57, 60, 62, 64, 62, 60, 57, 59, 59, 62, 64, 65, 64, 62, 59, 60, 64, 67, 66, 64, 62, 60, 59, 57, 60, 64, 69, 68, 64, 62, null],
    harmony: [52, null, 55, null, 57, null, 52, null, 53, null, 57, null, 59, null, 53, null, 55, null, 60, null, 59, null, 55, null, 52, null, 57, null, 60, null, 57, null],
    bass: [33, 33, 33, 40, 33, 33, 40, 33, 35, 35, 35, 42, 35, 35, 42, 35, 36, 36, 43, 36, 38, 38, 45, 38, 33, 33, 40, 33, 33, null, 40, null],
  },
  cutscene: {
    tempoMs: 280,
    wave: 'sine',
    harmonyWave: 'sine',
    bassWave: 'sine',
    melody: [67, 71, 74, 79, 76, 74, 71, null, 69, 72, 76, 81, 79, 76, 74, null],
    harmony: [62, null, 67, null, 64, null, 62, null, 64, null, 69, null, 67, null, 64, null],
    bass: [43, null, 50, null, 48, null, 55, null, 45, null, 52, null, 50, null, 55, null],
  },
  // Mysterious, cinematic dark-minor suspense pulse for Shadow King reveal!
  suspense: {
    tempoMs: 310,
    wave: 'triangle',
    harmonyWave: 'sawtooth',
    bassWave: 'sawtooth',
    melody: [57, null, 60, null, 56, null, null, null, 57, null, 63, null, 62, null, 59, null],
    harmony: [45, null, null, null, 44, null, null, null, 45, null, null, null, 43, null, null, null],
    bass: [33, null, 33, null, 32, null, 32, null, 33, null, 33, null, 31, null, 31, null],
  },
  victory: {
    tempoMs: 165,
    wave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    melody: [72, 76, 79, 84, 84, 81, 79, 84, 86, 84, 81, 79, 84, null, 88, null],
    harmony: [64, 67, 72, 76, 76, 72, 67, 72, 74, 72, 67, 64, 72, null, 76, null],
    bass: [48, null, 55, null, 53, null, 60, null, 55, null, 59, null, 48, null, 48, null],
  },
};

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTheme: MusicTheme = 'none';
  private stepIdx = 0;
  private loopTimer: number | null = null;
  private unlocked = false;
  private voiceDucking = false;

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this.applyVolumes();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      if (this.currentTheme !== 'none' && this.loopTimer === null) {
        this.startLoop(this.currentTheme);
      }
    } catch {
      // Safe fallback when audio is unavailable
    }
  }

  public setVoiceDucking(active: boolean): void {
    if (this.voiceDucking === active) return;
    this.voiceDucking = active;
    this.applyVolumes();
  }

  public applyVolumes(): void {
    const settings = SaveManager.getSettings();
    const duckMult = this.voiceDucking ? 0.34 : 1.0;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, settings.musicVolume)) * 0.2 * duckMult,
        this.ctx.currentTime,
        0.08
      );
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(
        Math.max(0, Math.min(1, settings.sfxVolume)) * 0.38,
        this.ctx.currentTime
      );
    }
  }

  public playMusic(theme: MusicTheme): void {
    if (this.currentTheme === theme && this.loopTimer !== null) return;
    this.stopMusic();
    this.currentTheme = theme;
    if (theme === 'none') return;
    if (this.unlocked && this.ctx) {
      this.startLoop(theme);
    }
  }

  public stopMusic(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.currentTheme = 'none';
  }

  private startLoop(theme: Exclude<MusicTheme, 'none'>): void {
    const pattern = PATTERNS[theme];
    if (!pattern) return;
    this.stepIdx = 0;

    const tick = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (SaveManager.getSettings().musicVolume <= 0.01) return;

      const idx = this.stepIdx % pattern.melody.length;
      const note = pattern.melody[idx];
      const harm = pattern.harmony[idx % pattern.harmony.length];
      const bassNote = pattern.bass[idx % pattern.bass.length];
      const now = this.ctx.currentTime;
      const dur = pattern.tempoMs / 1000;

      if (note !== null) {
        this.playTone(MIDI(note), dur * 0.85, pattern.wave, 0.34, this.musicGain, now);
      }
      if (harm !== null) {
        this.playTone(MIDI(harm), dur * 0.95, pattern.harmonyWave, 0.14, this.musicGain, now);
      }
      if (bassNote !== null) {
        this.playTone(MIDI(bassNote), dur * 1.15, pattern.bassWave, 0.25, this.musicGain, now);
      }
      this.stepIdx++;
    };

    tick();
    this.loopTimer = window.setInterval(tick, pattern.tempoMs);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    dest: GainNode,
    startTime?: number,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    try {
      const now = startTime ?? this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + durationSec);
      }
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.014);
      env.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + durationSec + 0.03);
    } catch {
      // Ignore oscillator failures
    }
  }

  public playCoin(streak = 0): void {
    if (!this.unlocked) this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    if (SaveManager.getSettings().sfxVolume <= 0.01) return;

    const pitchBoost = Math.min(8, streak) * 38;
    const now = this.ctx.currentTime;
    this.playTone(920 + pitchBoost, 0.075, 'sine', 0.42, this.sfxGain, now);
    this.playTone(1380 + pitchBoost * 1.15, 0.16, 'triangle', 0.4, this.sfxGain, now + 0.055);
  }

  public playSfx(name: SfxName): void {
    if (!this.unlocked) this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    if (SaveManager.getSettings().sfxVolume <= 0.01) return;

    const now = this.ctx.currentTime;
    const dest = this.sfxGain;

    switch (name) {
      case 'jump':
        this.playTone(280, 0.12, 'triangle', 0.45, dest, now, 660);
        this.playTone(420, 0.14, 'sine', 0.28, dest, now + 0.03, 760);
        break;
      case 'land':
        this.playTone(145, 0.06, 'sine', 0.22, dest, now, 72);
        break;
      case 'bump':
        this.playTone(190, 0.08, 'square', 0.26, dest, now, 110);
        break;
      case 'attack':
        this.playTone(280, 0.11, 'sawtooth', 0.28, dest, now, 130);
        this.playTone(480, 0.09, 'triangle', 0.3, dest, now + 0.02, 230);
        break;
      case 'attack_fast':
        this.playTone(520, 0.075, 'triangle', 0.32, dest, now, 190);
        this.playTone(840, 0.06, 'sine', 0.22, dest, now + 0.01, 320);
        break;
      case 'attack_overhead':
        this.playTone(210, 0.18, 'sawtooth', 0.38, dest, now, 72);
        this.playTone(410, 0.14, 'square', 0.26, dest, now + 0.02, 110);
        break;
      case 'attack_spin':
        [360, 540, 720, 480, 680].forEach((f, i) => {
          this.playTone(f, 0.07, 'triangle', 0.32, dest, now + i * 0.036, f * 1.35);
        });
        break;
      case 'coin':
        this.playCoin(0);
        break;
      case 'coin_penalty':
        this.playTone(540, 0.12, 'triangle', 0.34, dest, now, 320);
        this.playTone(390, 0.18, 'sawtooth', 0.24, dest, now + 0.09, 210);
        break;
      case 'powerup':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.playTone(f, 0.13, 'triangle', 0.4, dest, now + i * 0.06);
        });
        break;
      case 'secret':
        [587, 698, 880, 1175, 1397].forEach((f, i) => {
          this.playTone(f, 0.16, 'sine', 0.42, dest, now + i * 0.08);
        });
        break;
      case 'stomp':
        this.playTone(240, 0.09, 'square', 0.36, dest, now, 85);
        this.playTone(540, 0.1, 'triangle', 0.34, dest, now + 0.045, 780);
        break;
      case 'hit':
        this.playTone(320, 0.11, 'square', 0.38, dest, now, 115);
        this.playTone(520, 0.08, 'triangle', 0.25, dest, now + 0.02, 240);
        break;
      case 'hit_heavy':
        this.playTone(190, 0.18, 'sawtooth', 0.46, dest, now, 62);
        this.playTone(420, 0.14, 'square', 0.34, dest, now + 0.015, 95);
        this.playTone(680, 0.08, 'triangle', 0.24, dest, now + 0.02, 180);
        break;
      case 'hurt':
        this.playTone(260, 0.22, 'sawtooth', 0.42, dest, now, 90);
        break;
      case 'checkpoint':
        [587, 740, 880, 1175, 1480].forEach((f, i) => {
          this.playTone(f, 0.16, 'triangle', 0.4, dest, now + i * 0.07);
        });
        break;
      case 'break':
        this.playTone(190, 0.09, 'square', 0.38, dest, now, 65);
        this.playTone(145, 0.12, 'sawtooth', 0.32, dest, now + 0.03, 52);
        break;
      case 'spring':
        this.playTone(240, 0.26, 'sine', 0.48, dest, now, 920);
        this.playTone(360, 0.22, 'triangle', 0.26, dest, now + 0.03, 1080);
        break;
      case 'boss_roar':
        this.playTone(140, 0.38, 'sawtooth', 0.45, dest, now, 68);
        this.playTone(108, 0.42, 'square', 0.3, dest, now + 0.04, 54);
        break;
      case 'boss_telegraph':
        this.playTone(620, 0.09, 'square', 0.26, dest, now, 880);
        this.playTone(760, 0.1, 'square', 0.24, dest, now + 0.11, 980);
        break;
      case 'thunder':
        this.playTone(120, 0.72, 'sawtooth', 0.42, dest, now, 38);
        this.playTone(88, 0.9, 'square', 0.28, dest, now + 0.06, 30);
        break;
      case 'magic_explosion':
        this.playTone(460, 0.16, 'sawtooth', 0.4, dest, now, 90);
        this.playTone(150, 0.85, 'sawtooth', 0.46, dest, now + 0.04, 34);
        this.playTone(880, 0.35, 'triangle', 0.32, dest, now + 0.02, 160);
        break;
      case 'title_hit':
        [262, 330, 392, 523, 659].forEach((f, i) => {
          this.playTone(f, 0.45, 'triangle', 0.34, dest, now + i * 0.04);
        });
        break;
      case 'boss_defeat':
        [523, 494, 523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.playTone(f, 0.18, 'triangle', 0.46, dest, now + i * 0.085);
        });
        break;
      case 'star':
        [659, 784, 988, 1318, 1568].forEach((f, i) => {
          this.playTone(f, 0.22, 'sine', 0.44, dest, now + i * 0.08);
        });
        break;
      case 'button':
        this.playTone(680, 0.06, 'triangle', 0.28, dest, now, 790);
        break;
      case 'dialogue':
        this.playTone(540 + Math.random() * 140, 0.045, 'triangle', 0.17, dest, now);
        break;
    }
  }
}

export const AudioManager = new AudioManagerImpl();
