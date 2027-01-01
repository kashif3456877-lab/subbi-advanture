import { useEffect, useState } from 'react';
import {
  ChevronRight,
  Compass,
  FastForward,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { CutsceneStep } from '../game/GameConfig.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { FullscreenManager } from '../game/FullscreenManager.ts';
import { SubtitleManager, type SubtitleState } from '../game/SubtitleManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { VoiceManager } from '../game/VoiceManager.ts';
import { GameplayAnimBridge } from '../game/three/gameplayAnimBridge.ts';
import { CharacterAvatar, getSpeakerLabel } from './CharacterAvatar.tsx';
import { FullscreenButton } from './FullscreenButton.tsx';

export function CutsceneOverlay({
  step,
  stepIndex,
  totalSteps,
  paused,
  autoAdvance,
}: {
  step: CutsceneStep;
  stepIndex: number;
  totalSteps: number;
  paused: boolean;
  autoAdvance: boolean;
}) {
  const isLast = stepIndex === totalSteps - 1;
  const subtitlesOn = SaveManager.getSettings().subtitlesEnabled;
  const [speaking, setSpeaking] = useState(VoiceManager.isSpeaking());
  const [subState, setSubState] = useState<SubtitleState>(() => SubtitleManager.getState());

  useEffect(() => {
    const unsubSpeak = VoiceManager.subscribeSpeaking(setSpeaking);
    const unsubSub = SubtitleManager.subscribe(setSubState);
    return () => {
      unsubSpeak();
      unsubSub();
    };
  }, []);

  useEffect(() => {
    GameplayAnimBridge.applyCutsceneMood(step.speaker, step.mood ?? 'talk');
  }, [step.id, step.speaker, step.mood]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        UIManager.getController()?.advanceCutscene();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        UIManager.getController()?.toggleCutscenePause();
      } else if (e.key === 'Escape') {
        if (FullscreenManager.isFullscreen()) {
          return;
        }
        e.preventDefault();
        UIManager.getController()?.skipCutscene();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const topControls = (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <FullscreenButton variant="icon" />
      <button
        onClick={() => UIManager.getController()?.toggleCutscenePause()}
        aria-label={paused ? 'Resume Cutscene' : 'Pause Cutscene'}
        className="menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900/85 px-3 py-1.5 sm:px-3.5 sm:py-2 font-display text-xs sm:text-sm font-bold text-slate-100"
      >
        {paused ? <Play className="h-4 w-4 fill-amber-200 text-amber-200" /> : <Pause className="h-4 w-4" />}
        <span>{paused ? 'Resume' : 'Pause'}</span>
      </button>

      <button
        onClick={() => UIManager.getController()?.toggleCutsceneAutoAdvance()}
        aria-label="Toggle Auto Advance"
        className={`menu-btn-secondary flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 font-display text-xs sm:text-sm font-bold ${
          autoAdvance
            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40'
            : 'bg-slate-900/85 text-slate-400'
        }`}
      >
        <FastForward className="h-4 w-4" />
        <span className="hidden sm:inline">{autoAdvance ? 'Auto ON' : 'Manual'}</span>
      </button>

      <button
        onClick={() => UIManager.getController()?.skipCutscene()}
        className="menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900/85 px-3.5 py-2 font-display text-xs sm:text-sm font-bold text-slate-100"
      >
        <SkipForward className="h-4 w-4" />
        <span>Skip</span>
      </button>
    </div>
  );

  if (step.titleCard) {
    return (
      <div
        className="pointer-events-auto absolute inset-0 flex flex-col justify-between"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        <div className="flex items-center justify-end">{topControls}</div>

        <div className="animate-pop-in mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-2 flex items-center gap-2 text-amber-300">
            <Sparkles className="h-6 w-6 fill-amber-300" />
            <span className="font-display cartoon-outline-sm text-sm sm:text-base font-bold tracking-widest uppercase text-sky-100">
              {paused ? 'Ruka Hua Hai' : 'Safar Shuru Ho Raha Hai'}
            </span>
            <Sparkles className="h-6 w-6 fill-amber-300" />
          </div>

          <h1 className="font-display menu-title-shadow text-4xl sm:text-6xl md:text-8xl font-bold tracking-wide text-amber-200 leading-none">
            {step.titleCard.title}
          </h1>

          <div className="mt-2.5 sm:mt-4 rounded-xl border border-amber-400/35 bg-slate-950/82 px-4 sm:px-6 py-2 sm:py-2.5 backdrop-blur-md shadow-xl">
            <p className="font-display text-xs sm:text-lg md:text-xl font-bold tracking-wider text-slate-200">
              {step.titleCard.subtitle}
            </p>
          </div>

          <button
            onClick={() => UIManager.getController()?.advanceCutscene()}
            className="menu-btn-primary mt-4 sm:mt-8 flex cursor-pointer items-center gap-2.5 rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-7 py-2.5 sm:px-10 sm:py-4 font-display text-lg sm:text-2xl font-bold text-amber-100"
          >
            <Play className="h-5 w-5 sm:h-6 sm:w-6 fill-amber-200 text-amber-200" />
            <span>{isLast ? 'Khelein!' : 'Aage Badhein'}</span>
          </button>
        </div>

        <div className="text-center text-xs sm:text-sm font-bold text-white/90 cartoon-outline-sm">
          Enter/Space: Agla · P: Pause · Esc: Skip
        </div>
      </div>
    );
  }

  const displayedText =
    subState.active && subState.fullText === step.text ? subState.visibleText : step.text;
  const progressPct =
    subState.active && subState.fullText === step.text ? Math.round(subState.progress * 100) : 0;
  const activeSpeakerMatches =
    speaking && !paused && VoiceManager.getActiveSpeaker() === step.speaker;

  const panelBorderClass =
    step.speaker === 'shadow_king'
      ? 'border-purple-500/65 bg-gradient-to-r from-[#120820]/94 via-[#090714]/94 to-[#140a24]/94 shadow-[0_14px_40px_rgba(88,28,135,0.38)]'
      : step.speaker === 'bobo'
      ? 'border-teal-400/55 bg-gradient-to-r from-[#061820]/92 via-slate-950/92 to-[#071a24]/92 shadow-[0_14px_36px_rgba(14,116,144,0.28)]'
      : step.speaker === 'subbi'
      ? 'border-amber-500/50 bg-gradient-to-r from-[#14100b]/92 via-slate-950/92 to-[#0f1612]/92 shadow-[0_14px_34px_rgba(0,0,0,0.55)]'
      : 'border-amber-300/35 bg-slate-950/90 shadow-[0_14px_34px_rgba(0,0,0,0.55)]';

  const speakerNameClass =
    step.speaker === 'shadow_king'
      ? 'text-purple-300'
      : step.speaker === 'bobo'
      ? 'text-cyan-300'
      : 'text-amber-300';

  return (
    <div
      className="pointer-events-auto absolute inset-0 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.85rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* Top bar: Roman Urdu scene heading + Pause / Auto / Skip controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 rounded-2xl border-2 border-slate-900/90 bg-slate-950/75 px-4 py-1.5 backdrop-blur-xs shadow-md">
            <span className="font-display text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
              Scene {stepIndex + 1}/{totalSteps}
            </span>
            {step.title && (
              <>
                <span className="text-white/40">·</span>
                <span className="font-display text-sm sm:text-base font-bold tracking-wide text-white">
                  {step.title}
                </span>
              </>
            )}
            {paused && (
              <span className="ml-1 rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-extrabold text-slate-950">
                PAUSED
              </span>
            )}
          </div>

          {step.objective && (
            <div className="flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-950/88 px-3 py-1 text-xs sm:text-sm font-bold text-teal-100 shadow-lg">
              <Compass className="h-4 w-4 shrink-0 text-teal-300" />
              <span>Maqsad: {step.objective}</span>
            </div>
          )}

          {step.discovery && (
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-950/88 px-3 py-1 text-xs sm:text-sm font-bold text-amber-100 shadow-lg">
              <Sparkles className="h-4 w-4 shrink-0 fill-amber-300 text-amber-300" />
              <span>{step.discovery}</span>
            </div>
          )}
        </div>

        {topControls}
      </div>

      {/* Bottom Roman Urdu subtitle & Hindi speech sync bar */}
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-2.5">
        {subtitlesOn && (
          <div
            className={`animate-pop-in relative w-full overflow-hidden rounded-2xl border p-2.5 sm:px-5 sm:py-3.5 backdrop-blur-md ${panelBorderClass}`}
          >
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <div className="relative shrink-0">
                <CharacterAvatar
                  speaker={step.speaker}
                  size={74}
                  mood={step.mood}
                  speaking={activeSpeakerMatches}
                />
                {activeSpeakerMatches && (
                  <span
                    className={`absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border shadow ${
                      step.speaker === 'shadow_king'
                        ? 'border-purple-300/80 bg-purple-950 text-purple-200'
                        : step.speaker === 'bobo'
                        ? 'border-cyan-300/80 bg-teal-950 text-cyan-200'
                        : 'border-amber-300/70 bg-emerald-950 text-amber-200'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className={`font-display text-sm sm:text-base font-bold tracking-wide ${speakerNameClass}`}>
                  {getSpeakerLabel(step.speaker)}
                </div>
                <p className="mt-0.5 text-base sm:text-xl font-bold text-slate-100 leading-snug">
                  {displayedText}
                </p>
              </div>

              <button
                onClick={() => UIManager.getController()?.advanceCutscene()}
                className="menu-btn-primary flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-5 py-2.5 font-display text-base sm:text-lg font-bold text-amber-100 whitespace-nowrap"
              >
                <span>{isLast ? 'Chalo!' : 'Agla'}</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Subtle subtitle timing progress strip */}
            <div className="mt-1.5 sm:mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  step.speaker === 'shadow_king'
                    ? 'bg-gradient-to-r from-purple-700 via-fuchsia-500 to-violet-300'
                    : step.speaker === 'bobo'
                    ? 'bg-gradient-to-r from-cyan-600 via-teal-400 to-sky-200'
                    : 'bg-gradient-to-r from-teal-500 via-emerald-500 to-amber-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {!subtitlesOn && (
          <button
            onClick={() => UIManager.getController()?.advanceCutscene()}
            className="menu-btn-primary flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-8 py-3 font-display text-lg font-bold text-amber-100"
          >
            <span>{isLast ? 'Chalo!' : 'Agla Scene'}</span>
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
