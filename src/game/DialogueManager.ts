import type { BoboMood, DialogueMessage, SpeakerId } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import type { BanterLine } from './BanterManager.ts';
import { VoiceManager } from './VoiceManager.ts';

type Listener = (msg: DialogueMessage | null) => void;

class DialogueManagerImpl {
  private current: DialogueMessage | null = null;
  private listeners = new Set<Listener>();
  private dismissTimer: number | null = null;
  private sequenceTimers: number[] = [];
  private shownIds = new Set<string>();

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.current));
  }

  private clearSequenceTimers(): void {
    for (const tid of this.sequenceTimers) {
      window.clearTimeout(tid);
    }
    this.sequenceTimers = [];
  }

  public resetLevelTriggers(): void {
    this.shownIds.clear();
    this.clear();
  }

  /**
   * Show a dialogue line.
   * `subtitleText` is displayed in Roman Urdu; `options.voiceText` is spoken in Hindi Devanagari.
   */
  public show(
    id: string,
    speaker: SpeakerId,
    subtitleText: string,
    options?: {
      voiceText?: string;
      mood?: BoboMood;
      autoDismissMs?: number;
      oncePerLevel?: boolean;
      audioUrl?: string;
    }
  ): void {
    if (options?.oncePerLevel && this.shownIds.has(id)) {
      return;
    }
    this.shownIds.add(id);

    if (this.dismissTimer !== null) {
      window.clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }

    this.current = {
      id,
      speaker,
      text: subtitleText,
      voiceText: options?.voiceText,
      audioUrl: options?.audioUrl,
      mood: options?.mood ?? 'talk',
      autoDismissMs: options?.autoDismissMs,
    };
    AudioManager.playSfx('dialogue');
    VoiceManager.speak(speaker, options?.voiceText ?? subtitleText, {
      audioUrl: options?.audioUrl,
    });
    this.emit();

    const duration = options?.autoDismissMs ?? 4800;
    if (duration > 0) {
      this.dismissTimer = window.setTimeout(() => {
        this.clearCurrentOnly();
      }, duration);
    }
  }

  /**
   * Play a natural back-and-forth Subhan & Bobo conversation without stacking timers.
   */
  public playSequence(
    baseId: string,
    lines: BanterLine[],
    onLineStart?: (line: BanterLine) => void
  ): void {
    this.clear();
    let elapsed = 0;
    lines.forEach((line, idx) => {
      elapsed += line.delayMs ?? (idx === 0 ? 0 : 2800);
      const run = () => {
        onLineStart?.(line);
        this.show(`${baseId}_${idx}`, line.speaker, line.subtitle, {
          voiceText: line.voiceText,
          mood: line.mood ?? 'talk',
          autoDismissMs: idx === lines.length - 1 ? 4200 : 3400,
        });
      };
      if (elapsed === 0) {
        run();
      } else {
        const tid = window.setTimeout(run, elapsed);
        this.sequenceTimers.push(tid);
      }
    });
  }

  private clearCurrentOnly(): void {
    if (this.dismissTimer !== null) {
      window.clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
    if (this.current !== null) {
      this.current = null;
      VoiceManager.stop();
      this.emit();
    }
  }

  public clear(): void {
    this.clearSequenceTimers();
    this.clearCurrentOnly();
  }

  public getCurrent(): DialogueMessage | null {
    return this.current;
  }
}

export const DialogueManager = new DialogueManagerImpl();
