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
  private sequenceToken = 0;
  private lineToken = 0;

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
   * Show a single dialogue line.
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
      onEnd?: () => void;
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
    const myLineToken = ++this.lineToken;

    this.current = {
      id,
      speaker,
      text: subtitleText,
      voiceText: options?.voiceText,
      audioUrl: options?.audioUrl,
      mood: options?.mood ?? 'talk',
      autoDismissMs: options?.autoDismissMs,
    };

    const refLen = Math.max(subtitleText.trim().length, (options?.voiceText ?? '').trim().length);
    const minReadMs = Math.min(7200, Math.max(2800, 1200 + refLen * 56));
    const maxTimeoutMs = options?.autoDismissMs ?? Math.max(4800, minReadMs + 1600);
    const startedAt = Date.now();

    let finished = false;
    const finishLine = () => {
      if (finished || myLineToken !== this.lineToken) return;
      finished = true;
      if (this.dismissTimer !== null) {
        window.clearTimeout(this.dismissTimer);
        this.dismissTimer = null;
      }
      options?.onEnd?.();
    };

    const scheduleDismissCheck = (delayMs: number) => {
      if (this.dismissTimer !== null) {
        window.clearTimeout(this.dismissTimer);
      }
      this.dismissTimer = window.setTimeout(() => {
        if (myLineToken !== this.lineToken || finished) return;
        const elapsed = Date.now() - startedAt;
        // Never cut off a speaker mid-sentence while real audio is still playing or loading
        if ((VoiceManager.isSpeaking() || VoiceManager.isFetching()) && elapsed < maxTimeoutMs + 7000) {
          scheduleDismissCheck(450);
          return;
        }
        if (options?.onEnd) {
          finishLine();
        } else {
          this.clearCurrentOnly();
        }
      }, delayMs);
    };

    AudioManager.playSfx('dialogue');
    VoiceManager.speak(speaker, options?.voiceText ?? subtitleText, {
      audioUrl: options?.audioUrl,
      mood: options?.mood,
      onEnd: () => {
        if (myLineToken !== this.lineToken) return;
        if (options?.onEnd) {
          // Natural breathing pause between back-and-forth lines!
          const tid = window.setTimeout(finishLine, 420);
          this.sequenceTimers.push(tid);
        } else {
          // Single callout: keep subtitle readable briefly after voice completes
          scheduleDismissCheck(950);
        }
      },
    });
    this.emit();

    if (maxTimeoutMs > 0) {
      scheduleDismissCheck(maxTimeoutMs);
    }
  }

  /**
   * Play a natural back-and-forth Subhan & Bobo conversation in STRICT order:
   * each line waits cleanly for the previous speaker's voice (or timeout fallback)
   * with a natural pause so voices NEVER overlap or talk over each other!
   */
  public playSequence(
    baseId: string,
    lines: BanterLine[],
    onLineStart?: (line: BanterLine) => void,
    options?: { isBoboVisible?: () => boolean }
  ): void {
    this.clear();
    const myToken = ++this.sequenceToken;

    const validLines = options?.isBoboVisible && !options.isBoboVisible()
      ? lines.filter((l) => l.speaker !== 'bobo')
      : lines;
    if (validLines.length === 0) return;

    const playAt = (idx: number) => {
      if (myToken !== this.sequenceToken) return;
      if (idx >= validLines.length) {
        this.clearCurrentOnly();
        return;
      }
      const line = validLines[idx];
      if (line.speaker === 'bobo' && options?.isBoboVisible && !options.isBoboVisible()) {
        // Never allow Bobo to speak if she is absent from the scene!
        playAt(idx + 1);
        return;
      }
      onLineStart?.(line);
      const refLen = Math.max(line.subtitle.length, line.voiceText.length);
      const safeMaxMs = line.delayMs ?? Math.min(7200, Math.max(3200, 1400 + refLen * 62));

      // Prefetch the very next speaker's voice while this line plays!
      const nextLine = validLines[idx + 1];
      if (nextLine) {
        VoiceManager.prefetch(nextLine.speaker, nextLine.voiceText, nextLine.mood ?? 'talk');
      }

      this.show(`${baseId}_${idx}`, line.speaker, line.subtitle, {
        voiceText: line.voiceText,
        mood: line.mood ?? 'talk',
        autoDismissMs: safeMaxMs,
        onEnd: () => {
          if (myToken !== this.sequenceToken) return;
          playAt(idx + 1);
        },
      });
    };

    playAt(0);
  }

  private clearCurrentOnly(): void {
    this.lineToken++;
    this.clearSequenceTimers();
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
    this.sequenceToken++;
    this.lineToken++;
    this.clearSequenceTimers();
    if (this.dismissTimer !== null) {
      window.clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
    VoiceManager.stop();
    if (this.current !== null) {
      this.current = null;
      this.emit();
    }
  }

  public getCurrent(): DialogueMessage | null {
    return this.current;
  }
}

export const DialogueManager = new DialogueManagerImpl();
