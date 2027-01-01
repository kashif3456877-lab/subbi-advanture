import type { SpeakerId } from './GameConfig.ts';
import { SaveManager } from './SaveManager.ts';

export interface SubtitleState {
  active: boolean;
  speaker: SpeakerId | null;
  title: string;
  fullText: string;
  visibleText: string;
  progress: number;
  paused: boolean;
  complete: boolean;
  enabled: boolean;
  durationMs: number;
  elapsedMs: number;
}

type SubtitleListener = (state: SubtitleState) => void;

const EMPTY_STATE: SubtitleState = {
  active: false,
  speaker: null,
  title: '',
  fullText: '',
  visibleText: '',
  progress: 0,
  paused: false,
  complete: false,
  enabled: true,
  durationMs: 0,
  elapsedMs: 0,
};

/**
 * Synchronizes Roman Urdu subtitles with Hindi dialogue playback timing.
 * Supports smooth word-by-word reveal, pause/resume, and auto-advance completion callbacks.
 */
class SubtitleManagerImpl {
  private state: SubtitleState = { ...EMPTY_STATE };
  private listeners = new Set<SubtitleListener>();
  private words: string[] = [];
  private speechDone = false;
  private waitingForAudio = false;
  private onReadyToAdvance: (() => void) | null = null;
  private readyFired = false;
  private speechWaitMs = 0;

  public subscribe(listener: SubtitleListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.state));
  }

  public getState(): SubtitleState {
    return this.state;
  }

  public estimateDurationMs(subtitleText: string, voiceText?: string): number {
    const refLen = Math.max(subtitleText.trim().length, (voiceText ?? '').trim().length);
    if (refLen === 0) return 3800;
    return Math.min(8400, Math.max(3000, 1200 + refLen * 56));
  }

  public start(
    speaker: SpeakerId,
    subtitleText: string,
    options?: {
      title?: string;
      voiceText?: string;
      durationMs?: number;
      onComplete?: () => void;
    }
  ): void {
    const full = subtitleText.trim();
    this.words = full ? full.split(/\s+/) : [];
    this.speechDone = false;
    this.waitingForAudio = false;
    this.speechWaitMs = 0;
    this.readyFired = false;
    this.onReadyToAdvance = options?.onComplete ?? null;

    const durationMs = options?.durationMs ?? this.estimateDurationMs(full, options?.voiceText);
    const enabled = SaveManager.getSettings().subtitlesEnabled ?? true;

    this.state = {
      active: true,
      speaker,
      title: options?.title ?? '',
      fullText: full,
      visibleText: full ? this.words[0] : '',
      progress: full ? 0.04 : 0,
      paused: false,
      complete: false,
      enabled,
      durationMs,
      elapsedMs: 0,
    };
    this.emit();
  }

  public setWaitingForAudio(waiting: boolean): void {
    if (this.waitingForAudio && !waiting) {
      this.speechWaitMs = 0;
    }
    this.waitingForAudio = waiting;
  }

  public syncDuration(realDurationMs: number): void {
    if (!this.state.active || !Number.isFinite(realDurationMs) || realDurationMs < 600) return;
    const clamped = Math.min(24000, Math.max(1200, realDurationMs));
    this.state = {
      ...this.state,
      durationMs: clamped,
    };
    this.emit();
  }

  public setEnabled(enabled: boolean): void {
    this.state = { ...this.state, enabled };
    this.emit();
  }

  public markSpeechEnded(): void {
    this.speechDone = true;
    this.waitingForAudio = false;
    if (this.state.active && !this.state.paused && !this.readyFired) {
      this.finish();
    }
  }

  public pause(): void {
    if (!this.state.active || this.state.paused) return;
    this.state = { ...this.state, paused: true };
    this.emit();
  }

  public resume(): void {
    if (!this.state.active || !this.state.paused) return;
    this.state = { ...this.state, paused: false };
    this.emit();
  }

  public revealAll(): void {
    if (!this.state.active) return;
    this.state = {
      ...this.state,
      visibleText: this.state.fullText,
      progress: 1,
    };
    this.emit();
  }

  public tick(deltaMs: number): void {
    if (!this.state.active || this.state.paused || this.state.complete) return;

    // While audio is still fetching, hold the subtitle cleanly at the opening word (capped at 4s).
    if (this.waitingForAudio) {
      this.speechWaitMs += deltaMs;
      if (this.speechWaitMs < 4000) return;
      this.waitingForAudio = false;
    }

    const nextElapsed = Math.min(this.state.durationMs, this.state.elapsedMs + deltaMs);
    const ratio = this.state.durationMs > 0 ? nextElapsed / this.state.durationMs : 1;

    // Reveal words cleanly across the spoken line so full text lands right before speech ends
    const revealRatio = Math.min(1, ratio / 0.82);
    const wordCount = this.words.length > 0 ? Math.max(1, Math.ceil(this.words.length * revealRatio)) : 0;
    const nextVisible =
      revealRatio >= 1 ? this.state.fullText : this.words.slice(0, wordCount).join(' ');

    this.state = {
      ...this.state,
      elapsedMs: nextElapsed,
      progress: this.speechDone ? ratio : Math.min(0.98, ratio),
      visibleText: nextVisible,
    };
    this.emit();

    if (nextElapsed >= this.state.durationMs) {
      if (this.speechDone) {
        this.finish();
      } else {
        // Never advance mid-sentence while real audio is still speaking; safety ceiling after +6s
        this.speechWaitMs += deltaMs;
        if (this.speechWaitMs >= 6000) {
          this.finish();
        }
      }
    }
  }

  private finish(): void {
    if (this.readyFired) return;
    this.readyFired = true;
    this.state = {
      ...this.state,
      visibleText: this.state.fullText,
      progress: 1,
      complete: true,
    };
    this.emit();
    this.onReadyToAdvance?.();
  }

  public clear(): void {
    this.words = [];
    this.speechDone = false;
    this.waitingForAudio = false;
    this.speechWaitMs = 0;
    this.readyFired = false;
    this.onReadyToAdvance = null;
    this.state = { ...EMPTY_STATE, enabled: SaveManager.getSettings().subtitlesEnabled ?? true };
    this.emit();
  }
}

export const SubtitleManager = new SubtitleManagerImpl();
