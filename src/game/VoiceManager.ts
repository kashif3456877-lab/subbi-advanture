import type { SpeakerId } from './GameConfig.ts';
import { SaveManager } from './SaveManager.ts';

export interface VoicePlaybackOptions {
  /** Optional future recorded Hindi audio clip URL (keeps voice assets decoupled from subtitles). */
  audioUrl?: string;
  onEnd?: () => void;
}

interface VoiceProfile {
  pitch: number;
  rate: number;
}

const SPEAKER_PROFILES: Record<SpeakerId, VoiceProfile> = {
  narrator: { pitch: 0.95, rate: 0.94 },
  subbi: { pitch: 1.12, rate: 1.03 },
  bobo: { pitch: 1.48, rate: 1.12 },
  shadow_king: { pitch: 0.62, rate: 0.84 },
};

/**
 * Dedicated Hindi voice engine.
 * - Supports drop-in recorded audio assets via `audioUrl` when provided.
 * - Falls back reliably to browser SpeechSynthesis using an installed Hindi voice (`hi-IN`/`hi`)
 *   with distinct pitch/rate profiles for Subhan, Bobo, Shadow King, and Storyteller.
 * - Always decoupled from subtitle rendering so subtitles work even without audio support.
 */
class VoiceManagerImpl {
  private currentAudio: HTMLAudioElement | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private speaking = false;
  private speakingListeners = new Set<(speaking: boolean) => void>();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
    }
  }

  private refreshVoices(): void {
    try {
      this.cachedVoices = window.speechSynthesis.getVoices();
    } catch {
      this.cachedVoices = [];
    }
  }

  private pickHindiVoice(): SpeechSynthesisVoice | null {
    if (this.cachedVoices.length === 0) {
      this.refreshVoices();
    }
    const exactHiIn = this.cachedVoices.find(
      (v) => v.lang.toLowerCase() === 'hi-in'
    );
    if (exactHiIn) return exactHiIn;

    const anyHi = this.cachedVoices.find((v) =>
      v.lang.toLowerCase().startsWith('hi')
    );
    if (anyHi) return anyHi;

    const nameHi = this.cachedVoices.find((v) =>
      /hindi|hemant|kalpana|swara|madhur|lekha/i.test(v.name)
    );
    if (nameHi) return nameHi;

    // Gentle South Asian fallback if host OS lacks hi-IN voice
    const urFallback = this.cachedVoices.find((v) =>
      v.lang.toLowerCase().startsWith('ur')
    );
    return urFallback ?? null;
  }

  public hasNativeHindiVoice(): boolean {
    return this.pickHindiVoice() !== null;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public subscribeSpeaking(fn: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(fn);
    fn(this.speaking);
    return () => this.speakingListeners.delete(fn);
  }

  private setSpeaking(val: boolean): void {
    if (this.speaking !== val) {
      this.speaking = val;
      this.speakingListeners.forEach((fn) => fn(val));
    }
  }

  public pause(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
      } catch {
        // Ignore pause error
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
        }
      } catch {
        // Ignore speechSynthesis pause issues
      }
    }
    this.setSpeaking(false);
  }

  public resume(): void {
    if (this.currentAudio) {
      try {
        void this.currentAudio.play().catch(() => {
          // Ignore resume playback rejection
        });
        this.setSpeaking(true);
      } catch {
        // Ignore resume error
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          this.setSpeaking(true);
        }
      } catch {
        // Ignore speechSynthesis resume issues
      }
    }
  }

  public stop(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // Ignore media stop issues
      }
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel issues
      }
    }
    this.setSpeaking(false);
  }

  public speak(speaker: SpeakerId, text: string, options?: VoicePlaybackOptions): void {
    this.stop();

    const trimmed = text.trim();
    if (!trimmed) {
      options?.onEnd?.();
      return;
    }

    const vol = Math.max(0, Math.min(1, SaveManager.getSettings().voiceVolume ?? 0.92));
    if (vol <= 0.01) {
      return;
    }

    // 1. Prefer real recorded Hindi voice file if provided
    if (options?.audioUrl && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(options.audioUrl);
        audio.volume = vol;
        this.currentAudio = audio;
        this.setSpeaking(true);
        audio.onended = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
            this.setSpeaking(false);
          }
          options.onEnd?.();
        };
        audio.onerror = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          this.speakWithSynthesis(speaker, trimmed, vol, options.onEnd);
        };
        void audio.play().catch(() => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          this.speakWithSynthesis(speaker, trimmed, vol, options.onEnd);
        });
        return;
      } catch {
        // Fall through cleanly to SpeechSynthesis
      }
    }

    // 2. Reliable Hindi Web Speech API synthesis fallback
    this.speakWithSynthesis(speaker, trimmed, vol, options?.onEnd);
  }

  private speakWithSynthesis(
    speaker: SpeakerId,
    text: string,
    volume: number,
    onEnd?: () => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeaking(false);
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      const profile = SPEAKER_PROFILES[speaker];
      const hiVoice = this.pickHindiVoice();

      utter.lang = hiVoice?.lang ?? 'hi-IN';
      if (hiVoice) {
        utter.voice = hiVoice;
      }
      utter.pitch = profile.pitch;
      utter.rate = profile.rate;
      utter.volume = volume;

      utter.onstart = () => this.setSpeaking(true);
      utter.onend = () => {
        this.setSpeaking(false);
        onEnd?.();
      };
      utter.onerror = () => {
        this.setSpeaking(false);
        onEnd?.();
      };

      this.setSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      this.setSpeaking(false);
    }
  }
}

export const VoiceManager = new VoiceManagerImpl();
