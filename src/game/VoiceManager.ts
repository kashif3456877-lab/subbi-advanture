import type { BoboMood, SpeakerId } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import { SaveManager } from './SaveManager.ts';

export interface VoicePlaybackOptions {
  /** Optional pre-recorded Hindi audio clip URL. */
  audioUrl?: string;
  /** Emotional mood driving expressive acting style & delivery. */
  mood?: BoboMood | 'determined' | 'threatening' | 'suspense';
  /** Fired once actual playback starts (after any fetch completes). */
  onStart?: () => void;
  /** Fired with the real audio clip length in ms when metadata loads. */
  onAudioDuration?: (durationMs: number) => void;
  onEnd?: () => void;
}

export type VoiceEngineStatus = 'checking' | 'neural' | 'fallback';

export interface VoiceReport {
  engineStatus: VoiceEngineStatus;
  neuralModel: string;
  neuralVerified: boolean;
  lastSource: 'neural' | 'device' | 'recorded' | 'none';
  lastError: string | null;
  subhanVoiceName: string;
  subhanLang: string;
  boboVoiceName: string;
  boboLang: string;
  shadowKingVoiceName: string;
  separateVoices: boolean;
  hasNativeHindi: boolean;
  hindiVoiceCount: number;
}

interface VoiceProfile {
  pitch: number;
  rate: number;
}

/**
 * Fallback Web Speech API tuning (used ONLY if neural Gemini TTS is disabled/unavailable).
 * - BOBO keeps her EXACT beloved original base profile (`pitch: 1.48, rate: 1.12`) with soft mood nudges.
 * - SUBHAN keeps a lively, youthful male hero profile distinct from Bobo.
 * - SHADOW KING uses a deep, menacing dark villain delivery with dramatic slower pacing.
 */
const SPEAKER_PROFILES: Record<SpeakerId, VoiceProfile> = {
  narrator: { pitch: 0.9, rate: 0.92 },
  subbi: { pitch: 0.98, rate: 1.06 },
  bobo: { pitch: 1.48, rate: 1.12 },
  shadow_king: { pitch: 0.52, rate: 0.78 },
  npc: { pitch: 1.08, rate: 1.0 },
};

const NEURAL_CAST_LABELS: Record<SpeakerId, string> = {
  subbi: 'Gemini Hindi · Puck (Young Male Hero)',
  bobo: 'Gemini Hindi · Zephyr (Sweet Fairy Girl)',
  shadow_king: 'Gemini Hindi · Charon (Dark Monarch)',
  narrator: 'Gemini Hindi · Fenrir (Storyteller)',
  npc: 'Gemini Hindi · Kore (Villager)',
};

const MALE_VOICE_RE = /madhur|hemant|prabhat|ravi|arjun|kabir|kunal|rohan|amit|dev|male|man|boy/i;
const FEMALE_VOICE_RE = /swara|kalpana|lekha|neerja|heera|priya|aditi|ananya|raveena|female|woman|girl/i;

const MAX_CLIENT_AUDIO_CACHE = 90;

function applyMoodNudge(speaker: SpeakerId, base: VoiceProfile, mood?: string): VoiceProfile {
  const m = (mood ?? '').toLowerCase();
  if (speaker === 'bobo') {
    // Preserve exact original 1.48 / 1.12 for neutral/talk/idle/happy; only gentle nuance for strong moods
    if (m === 'excited') return { pitch: 1.54, rate: 1.16 };
    if (m === 'worried' || m === 'scared') return { pitch: 1.42, rate: 1.06 };
    if (m === 'sad') return { pitch: 1.36, rate: 0.98 };
    if (m === 'angry') return { pitch: 1.46, rate: 1.14 };
    return base;
  }
  if (speaker === 'subbi') {
    if (m === 'excited' || m === 'happy') return { pitch: base.pitch + 0.06, rate: base.rate + 0.05 };
    if (m === 'angry' || m === 'determined') return { pitch: base.pitch - 0.04, rate: base.rate + 0.04 };
    if (m === 'worried' || m === 'scared') return { pitch: base.pitch + 0.04, rate: base.rate + 0.02 };
    if (m === 'sad') return { pitch: base.pitch - 0.06, rate: base.rate - 0.1 };
    return base;
  }
  if (speaker === 'shadow_king') {
    if (m === 'angry') return { pitch: 0.48, rate: 0.84 };
    return base;
  }
  return base;
}

/** Split text into natural breathing clauses for smoother fallback speech delivery. */
function splitClauses(text: string): string[] {
  const raw = text
    .split(/(?<=[।?!…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return raw.length > 0 ? raw : [text];
}

class VoiceManagerImpl {
  private currentAudio: HTMLAudioElement | null = null;
  private activeAbort: AbortController | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private speaking = false;
  private fetching = false;
  private paused = false;
  private neuralVerified = false;
  private activeSpeaker: SpeakerId | null = null;
  private speakingListeners = new Set<(speaking: boolean) => void>();
  private speakToken = 0;

  private audioUrlCache = new Map<string, string>();
  private inFlightPrefetch = new Map<string, Promise<string | null>>();

  private engineStatus: VoiceEngineStatus = 'checking';
  private neuralModel = 'gemini-3.8-flash-lite-tts';
  private lastSource: 'neural' | 'device' | 'recorded' | 'none' = 'none';
  private lastError: string | null = null;
  private statusPromise: Promise<boolean> | null = null;
  private pauseTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      if ('speechSynthesis' in window) {
        this.refreshVoices();
        window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
      }
      void this.checkNeuralStatus();
    }
  }

  public async checkNeuralStatus(): Promise<boolean> {
    if (typeof fetch === 'undefined') {
      this.engineStatus = 'fallback';
      return false;
    }
    if (this.statusPromise) return this.statusPromise;

    this.statusPromise = fetch('/api/tts/status')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { configured?: boolean; model?: string };
        if (data.model) this.neuralModel = data.model;
        this.engineStatus = data.configured ? 'neural' : 'fallback';
        this.lastError = data.configured ? null : 'GEMINI_API_KEY not configured on server';
        return Boolean(data.configured);
      })
      .catch(() => {
        this.engineStatus = 'fallback';
        this.lastError = 'Voice server unreachable — using device speech fallback';
        return false;
      });

    return this.statusPromise;
  }

  private refreshVoices(): void {
    try {
      this.cachedVoices = window.speechSynthesis.getVoices();
    } catch {
      this.cachedVoices = [];
    }
  }

  private getVoices(): SpeechSynthesisVoice[] {
    if (this.cachedVoices.length === 0) {
      this.refreshVoices();
    }
    return this.cachedVoices;
  }

  private pickBoboVoice(): SpeechSynthesisVoice | null {
    const voices = this.getVoices();
    const exactHiIn = voices.find((v) => v.lang.toLowerCase() === 'hi-in');
    if (exactHiIn) return exactHiIn;

    const anyHi = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (anyHi) return anyHi;

    const nameHi = voices.find((v) =>
      /hindi|hemant|kalpana|swara|madhur|lekha/i.test(v.name)
    );
    if (nameHi) return nameHi;

    return voices.find((v) => v.lang.toLowerCase().startsWith('ur')) ?? null;
  }

  private pickSubhanVoice(boboVoice: SpeechSynthesisVoice | null): SpeechSynthesisVoice | null {
    const voices = this.getVoices();
    if (voices.length === 0) return null;

    const scoreVoice = (v: SpeechSynthesisVoice): number => {
      const lang = v.lang.toLowerCase();
      const name = v.name;
      let score = 0;

      if (lang === 'hi-in') score += 50;
      else if (lang.startsWith('hi')) score += 42;
      else if (lang.startsWith('ur-in') || lang.startsWith('ur-pk') || lang.startsWith('ur')) score += 28;
      else if (lang === 'en-in') score += 16;
      else return -100;

      if (MALE_VOICE_RE.test(name)) score += 35;
      if (FEMALE_VOICE_RE.test(name)) score -= 28;
      if (boboVoice && v.voiceURI !== boboVoice.voiceURI) score += 24;
      if (/natural|neural|online|google/i.test(name)) score += 10;

      return score;
    };

    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -1;
    for (const v of voices) {
      const sc = scoreVoice(v);
      if (sc > bestScore) {
        bestScore = sc;
        best = v;
      }
    }
    return best ?? boboVoice;
  }

  private pickVoiceForSpeaker(speaker: SpeakerId): SpeechSynthesisVoice | null {
    const boboVoice = this.pickBoboVoice();
    if (speaker === 'bobo') return boboVoice;
    if (speaker === 'subbi' || speaker === 'shadow_king' || speaker === 'narrator') {
      return this.pickSubhanVoice(boboVoice) ?? boboVoice;
    }
    return this.pickBoboVoice();
  }

  private isNeuralEnabled(): boolean {
    return SaveManager.getSettings().neuralVoiceEnabled !== false;
  }

  private cacheKey(speaker: SpeakerId, mood: string, text: string): string {
    return `${speaker}|${mood}|${text}`;
  }

  private rememberAudioUrl(key: string, url: string): void {
    if (this.audioUrlCache.has(key)) {
      this.audioUrlCache.delete(key);
    } else if (this.audioUrlCache.size >= MAX_CLIENT_AUDIO_CACHE) {
      const oldestKey = this.audioUrlCache.keys().next().value;
      if (oldestKey !== undefined) {
        const oldUrl = this.audioUrlCache.get(oldestKey);
        this.audioUrlCache.delete(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
      }
    }
    this.audioUrlCache.set(key, url);
  }

  private async fetchNeuralWavUrl(
    speaker: SpeakerId,
    text: string,
    mood: string,
    signal?: AbortSignal
  ): Promise<string | null> {
    const key = this.cacheKey(speaker, mood, text);
    const existing = this.audioUrlCache.get(key);
    if (existing) return existing;

    const ready = await this.checkNeuralStatus();
    if (!ready) return null;

    if (!signal) {
      const inflight = this.inFlightPrefetch.get(key);
      if (inflight) return inflight;
    }

    const request = fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ speaker, text, mood }),
      signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          let detail = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson?.error) detail = errJson.error;
          } catch {
            // Keep HTTP status detail
          }
          throw new Error(detail);
        }
        const blob = await res.blob();
        if (blob.size < 128) throw new Error('Empty audio payload');
        const url = URL.createObjectURL(blob);
        this.rememberAudioUrl(key, url);
        this.lastError = null;
        return url;
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null;
        }
        const msg = err instanceof Error ? err.message : 'TTS request failed';
        this.lastError = msg;
        if (/403|400|not configured/i.test(msg)) {
          this.engineStatus = 'fallback';
        }
        return null;
      })
      .finally(() => {
        this.inFlightPrefetch.delete(key);
      });

    if (!signal) {
      this.inFlightPrefetch.set(key, request);
    }
    return request;
  }

  /** Preload the next dialogue or cutscene line so conversations flow with zero awkward delay. */
  public prefetch(
    speaker: SpeakerId,
    text: string,
    mood?: BoboMood | 'determined' | 'threatening' | 'suspense'
  ): void {
    const trimmed = text.trim();
    if (!trimmed || !this.isNeuralEnabled()) return;
    if (this.engineStatus === 'fallback') return;
    const vol = SaveManager.getSettings().voiceVolume ?? 0.92;
    if (vol <= 0.01) return;
    void this.fetchNeuralWavUrl(speaker, trimmed, mood ?? 'talk');
  }

  public getVoiceReport(): VoiceReport {
    const voices = this.getVoices();
    const boboVoice = this.pickBoboVoice();
    const subhanVoice = this.pickSubhanVoice(boboVoice);
    const hindiVoices = voices.filter(
      (v) => v.lang.toLowerCase().startsWith('hi') || /hindi/i.test(v.name)
    );
    const neuralActive = this.engineStatus === 'neural' && this.isNeuralEnabled();

    return {
      engineStatus: neuralActive ? 'neural' : this.engineStatus === 'checking' ? 'checking' : 'fallback',
      neuralModel: this.neuralModel,
      neuralVerified: neuralActive && this.neuralVerified,
      lastSource: this.lastSource,
      lastError: this.lastError,
      subhanVoiceName: neuralActive
        ? NEURAL_CAST_LABELS.subbi
        : subhanVoice?.name ?? 'Default browser fallback',
      subhanLang: neuralActive ? 'hi-IN' : subhanVoice?.lang ?? 'hi-IN',
      boboVoiceName: neuralActive
        ? NEURAL_CAST_LABELS.bobo
        : boboVoice?.name ?? 'Default browser fallback',
      boboLang: neuralActive ? 'hi-IN' : boboVoice?.lang ?? 'hi-IN',
      shadowKingVoiceName: neuralActive
        ? NEURAL_CAST_LABELS.shadow_king
        : subhanVoice?.name ?? 'Default browser fallback',
      separateVoices: neuralActive
        ? true
        : Boolean(subhanVoice && boboVoice && subhanVoice.voiceURI !== boboVoice.voiceURI),
      hasNativeHindi: neuralActive || hindiVoices.length > 0,
      hindiVoiceCount: hindiVoices.length,
    };
  }

  public hasNativeHindiVoice(): boolean {
    return this.engineStatus === 'neural' || this.pickBoboVoice() !== null;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public isFetching(): boolean {
    return this.fetching;
  }

  public getActiveSpeaker(): SpeakerId | null {
    return this.activeSpeaker;
  }

  public subscribeSpeaking(fn: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(fn);
    fn(this.speaking);
    return () => this.speakingListeners.delete(fn);
  }

  private setSpeaking(val: boolean, speaker: SpeakerId | null = null): void {
    this.activeSpeaker = val ? speaker : null;
    AudioManager.setVoiceDucking(val);
    if (this.speaking !== val) {
      this.speaking = val;
      this.speakingListeners.forEach((fn) => fn(val));
    }
  }

  public pause(): void {
    this.paused = true;
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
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
    this.setSpeaking(false, this.activeSpeaker);
  }

  public resume(): void {
    this.paused = false;
    if (this.currentAudio) {
      try {
        void this.currentAudio.play().catch(() => {});
        this.setSpeaking(true, this.activeSpeaker);
      } catch {
        // Ignore resume error
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          this.setSpeaking(true, this.activeSpeaker);
        }
      } catch {
        // Ignore speechSynthesis resume issues
      }
    }
  }

  public stop(): void {
    this.speakToken++;
    this.paused = false;
    this.fetching = false;
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.currentAudio) {
      const a = this.currentAudio;
      this.currentAudio = null;
      a.onloadedmetadata = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.currentTime = 0;
        a.removeAttribute('src');
        a.load();
      } catch {
        // Ignore media stop issues
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel issues
      }
    }
    this.setSpeaking(false, null);
  }

  public speak(speaker: SpeakerId, text: string, options?: VoicePlaybackOptions): void {
    this.stop();
    const token = this.speakToken;

    const trimmed = text.trim();
    if (!trimmed) {
      options?.onEnd?.();
      return;
    }

    const vol = Math.max(0, Math.min(1, SaveManager.getSettings().voiceVolume ?? 0.92));
    if (vol <= 0.01) {
      options?.onEnd?.();
      return;
    }

    const mood = options?.mood ?? 'talk';

    // 1. Prefer explicit recorded Hindi audio file if provided
    if (options?.audioUrl && typeof Audio !== 'undefined') {
      this.playAudioUrl(
        options.audioUrl,
        speaker,
        vol,
        token,
        'recorded',
        options.onStart,
        options.onAudioDuration,
        () => {
          if (this.speakToken !== token) return;
          options.onEnd?.();
        },
        () => {
          if (this.speakToken !== token) return;
          void this.speakNeuralOrFallback(speaker, trimmed, mood, vol, token, options);
        }
      );
      return;
    }

    // 2. Primary: Natural neural Hindi voice acting via /api/tts (Gemini 3.8 TTS)
    void this.speakNeuralOrFallback(speaker, trimmed, mood, vol, token, options);
  }

  private async speakNeuralOrFallback(
    speaker: SpeakerId,
    text: string,
    mood: string,
    volume: number,
    token: number,
    options?: VoicePlaybackOptions
  ): Promise<void> {
    if (this.isNeuralEnabled() && this.engineStatus !== 'fallback' && typeof Audio !== 'undefined') {
      const cached = this.audioUrlCache.get(this.cacheKey(speaker, mood, text));
      if (cached) {
        this.playAudioUrl(
          cached,
          speaker,
          volume,
          token,
          'neural',
          options?.onStart,
          options?.onAudioDuration,
          () => {
            if (this.speakToken === token) options?.onEnd?.();
          },
          () => {
            if (this.speakToken === token) {
              this.speakWithSynthesis(speaker, text, mood, volume, token, options);
            }
          }
        );
        return;
      }

      const controller = new AbortController();
      this.activeAbort = controller;
      this.fetching = true;
      const url = await this.fetchNeuralWavUrl(speaker, text, mood, controller.signal);
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
      if (this.speakToken !== token) return;
      this.fetching = false;

      if (url) {
        this.playAudioUrl(
          url,
          speaker,
          volume,
          token,
          'neural',
          options?.onStart,
          options?.onAudioDuration,
          () => {
            if (this.speakToken === token) options?.onEnd?.();
          },
          () => {
            if (this.speakToken === token) {
              this.speakWithSynthesis(speaker, text, mood, volume, token, options);
            }
          }
        );
        return;
      }
    }

    // 3. Fallback: Mood-aware Web Speech API Hindi synthesis
    if (this.speakToken === token) {
      this.fetching = false;
      this.speakWithSynthesis(speaker, text, mood, volume, token, options);
    }
  }

  private playAudioUrl(
    url: string,
    speaker: SpeakerId,
    volume: number,
    token: number,
    source: 'neural' | 'recorded',
    onStart: (() => void) | undefined,
    onAudioDuration: ((durationMs: number) => void) | undefined,
    onEnded: () => void,
    onError: () => void
  ): void {
    try {
      const audio = new Audio(url);
      audio.volume = volume;
      this.currentAudio = audio;
      this.activeSpeaker = speaker;

      audio.onloadedmetadata = () => {
        if (this.speakToken !== token) return;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          onAudioDuration?.(Math.round(audio.duration * 1000));
        }
      };

      audio.onended = () => {
        if (this.speakToken !== token) return;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
          this.setSpeaking(false, null);
        }
        onEnded();
      };
      audio.onerror = () => {
        if (this.speakToken !== token) return;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        onError();
      };

      // If paused during fetch, keep audio loaded & wait for resume() instead of talking while paused
      if (this.paused) {
        this.lastSource = source;
        if (source === 'neural') this.neuralVerified = true;
        return;
      }

      void audio
        .play()
        .then(() => {
          if (this.speakToken !== token) {
            audio.pause();
            return;
          }
          this.lastSource = source;
          if (source === 'neural') this.neuralVerified = true;
          this.setSpeaking(true, speaker);
          onStart?.();
        })
        .catch(() => {
          if (this.speakToken !== token) return;
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          onError();
        });
    } catch {
      onError();
    }
  }

  private speakWithSynthesis(
    speaker: SpeakerId,
    text: string,
    mood: string,
    volume: number,
    token: number,
    options?: VoicePlaybackOptions
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeaking(false, null);
      options?.onStart?.();
      options?.onEnd?.();
      return;
    }

    this.lastSource = 'device';
    const clauses = splitClauses(text);
    const baseProfile = applyMoodNudge(speaker, SPEAKER_PROFILES[speaker], mood);
    const chosenVoice = this.pickVoiceForSpeaker(speaker);
    const boboVoice = this.pickBoboVoice();
    const sameVoiceAsBobo = Boolean(chosenVoice && boboVoice && chosenVoice.voiceURI === boboVoice.voiceURI);
    let startedNotified = false;

    const speakClause = (index: number): void => {
      if (this.speakToken !== token) return;
      if (this.paused) {
        this.pauseTimer = window.setTimeout(() => speakClause(index), 180);
        return;
      }
      if (index >= clauses.length) {
        this.setSpeaking(false, null);
        options?.onEnd?.();
        return;
      }

      try {
        const utter = new SpeechSynthesisUtterance(clauses[index]);
        utter.lang = chosenVoice?.lang ?? 'hi-IN';
        if (chosenVoice) utter.voice = chosenVoice;

        if (speaker === 'subbi' && sameVoiceAsBobo) {
          utter.pitch = Math.max(0.75, baseProfile.pitch - 0.14);
        } else {
          utter.pitch = baseProfile.pitch;
        }
        utter.rate = baseProfile.rate;
        utter.volume = volume;

        utter.onstart = () => {
          if (this.speakToken !== token) return;
          this.setSpeaking(true, speaker);
          if (!startedNotified) {
            startedNotified = true;
            options?.onStart?.();
          }
        };
        utter.onend = () => {
          if (this.speakToken !== token) return;
          if (index + 1 < clauses.length) {
            const gapMs = speaker === 'shadow_king' ? 360 : speaker === 'narrator' ? 280 : 210;
            this.pauseTimer = window.setTimeout(() => speakClause(index + 1), gapMs);
          } else {
            this.setSpeaking(false, null);
            options?.onEnd?.();
          }
        };
        utter.onerror = () => {
          if (this.speakToken !== token) return;
          this.setSpeaking(false, null);
          options?.onEnd?.();
        };

        this.setSpeaking(true, speaker);
        if (!startedNotified) {
          startedNotified = true;
          options?.onStart?.();
        }
        window.speechSynthesis.speak(utter);
      } catch {
        this.setSpeaking(false, null);
        options?.onEnd?.();
      }
    };

    speakClause(0);
  }
}

export const VoiceManager = new VoiceManagerImpl();
