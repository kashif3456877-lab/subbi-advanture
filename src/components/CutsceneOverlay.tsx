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
import { SubtitleManager, type SubtitleState } from '../game/SubtitleManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { VoiceManager } from '../game/VoiceManager.ts';
import { CharacterAvatar, getSpeakerLabel } from './CharacterAvatar.tsx';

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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        UIManager.getController()?.advanceCutscene();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        UIManager.getController()?.toggleCutscenePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        UIManager.getController()?.skipCutscene();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const topControls = (
    <div className="flex items-center gap-2">
      <button
        onClick={() => UIManager.getController()?.toggleCutscenePause()}
        aria-label={paused ? 'Resume Cutscene' : 'Pause Cutscene'}
        className="menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 font-display text-xs sm:text-sm font-bold text-slate-900"
      >
        {paused ? <Play className="h-4 w-4 fill-slate-900" /> : <Pause className="h-4 w-4" />}
        <span>{paused ? 'Resume' : 'Pause'}</span>
      </button>

      <button
        onClick={() => UIManager.getController()?.toggleCutsceneAutoAdvance()}
        aria-label="Toggle Auto Advance"
        className={`menu-btn-secondary flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 font-display text-xs sm:text-sm font-bold ${
          autoAdvance
            ? 'bg-emerald-200/95 text-emerald-950'
            : 'bg-slate-200/95 text-slate-700'
        }`}
      >
        <FastForward className="h-4 w-4" />
        <span className="hidden sm:inline">{autoAdvance ? 'Auto ON' : 'Manual'}</span>
      </button>

      <button
        onClick={() => UIManager.getController()?.skipCutscene()}
        className="menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 font-display text-xs sm:text-sm font-bold text-slate-900"
      >
        <SkipForward className="h-4 w-4" />
        <span>Skip</span>
      </button>
    </div>
  );

  if (step.titleCard) {
    return (
      <div className="pointer-events-auto absolute inset-0 flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center justify-end">{topControls}</div>

        <div className="animate-pop-in mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-2 flex items-center gap-2 text-amber-300">
            <Sparkles className="h-6 w-6 fill-amber-300" />
            <span className="font-display cartoon-outline-sm text-sm sm:text-base font-bold tracking-widest uppercase text-sky-100">
              {paused ? 'Ruka Hua Hai' : 'Safar Shuru Ho Raha Hai'}
            </span>
            <Sparkles className="h-6 w-6 fill-amber-300" />
          </div>

          <h1 className="font-display menu-title-shadow text-5xl sm:text-7xl md:text-8xl font-bold tracking-wide text-amber-300 leading-none">
            {step.titleCard.title}
          </h1>

          <div className="mt-4 rounded-2xl border-3 border-slate-900 bg-sky-950/80 px-6 py-2.5 backdrop-blur-xs shadow-lg">
            <p className="font-display text-sm sm:text-lg md:text-xl font-bold tracking-wider text-amber-100">
              {step.titleCard.subtitle}
            </p>
          </div>

          <button
            onClick={() => UIManager.getController()?.advanceCutscene()}
            className="menu-btn-primary mt-8 flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-b from-emerald-300 via-emerald-400 to-emerald-500 px-10 py-4 font-display text-2xl font-bold text-slate-950"
          >
            <Play className="h-6 w-6 fill-slate-950" />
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

  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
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
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-emerald-900 bg-emerald-400/95 px-3 py-1 text-xs sm:text-sm font-extrabold text-slate-950 shadow">
              <Compass className="h-4 w-4 shrink-0" />
              <span>Maqsad: {step.objective}</span>
            </div>
          )}

          {step.discovery && (
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-amber-900 bg-amber-300/95 px-3 py-1 text-xs sm:text-sm font-extrabold text-slate-950 shadow">
              <Sparkles className="h-4 w-4 shrink-0 fill-amber-600" />
              <span>{step.discovery}</span>
            </div>
          )}
        </div>

        {topControls}
      </div>

      {/* Bottom Roman Urdu subtitle & Hindi speech sync bar */}
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-3">
        {subtitlesOn && (
          <div className="cartoon-panel animate-pop-in relative w-full overflow-hidden rounded-3xl bg-white/95 p-4 sm:p-5 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative shrink-0">
                <CharacterAvatar speaker={step.speaker} size={74} />
                {speaking && !paused && (
                  <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-900 bg-emerald-400 text-slate-950 shadow">
                    <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="font-display text-sm sm:text-base font-bold text-sky-700">
                  {getSpeakerLabel(step.speaker)}
                </div>
                <p className="mt-1 text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug">
                  {displayedText}
                </p>
              </div>

              <button
                onClick={() => UIManager.getController()?.advanceCutscene()}
                className="menu-btn-primary flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 px-6 py-3 font-display text-lg font-bold text-slate-950 whitespace-nowrap"
              >
                <span>{isLast ? 'Chalo!' : 'Agla'}</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Subtle subtitle timing progress strip */}
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {!subtitlesOn && (
          <button
            onClick={() => UIManager.getController()?.advanceCutscene()}
            className="menu-btn-primary flex cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 px-8 py-3 font-display text-lg font-bold text-slate-950"
          >
            <span>{isLast ? 'Chalo!' : 'Agla Scene'}</span>
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
