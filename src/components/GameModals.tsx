import { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  Settings,
  Home,
  Star,
  ArrowRight,
  Volume2,
  Gamepad2,
  Trash2,
  X,
  Trophy,
  Mic,
  Subtitles,
  Camera,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import type { DifficultyMode, HudSnapshot } from '../game/GameConfig.ts';
import { AudioManager } from '../game/AudioManager.ts';
import { ProgressionManager } from '../game/ProgressionManager.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { StoryProgressManager } from '../game/StoryProgressManager.ts';
import { SubtitleManager } from '../game/SubtitleManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { VoiceManager } from '../game/VoiceManager.ts';
import { FullscreenButton, useFullscreenState } from './FullscreenButton.tsx';

export function PauseModal({
  onOpenSettings,
  onOpenPhoto,
}: {
  onOpenSettings: () => void;
  onOpenPhoto?: () => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-sm max-h-[94dvh] overflow-y-auto flex-col items-center gap-2.5 sm:gap-3 rounded-2xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-4 sm:p-6">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-amber-300">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">Ruka Hua Hai</h2>
        <button
          onClick={() => UIManager.getController()?.resumeGame()}
          className="menu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold text-amber-100"
        >
          <Play className="h-5 w-5 fill-amber-200 text-amber-200" />
          <span>Jari Rakhein</span>
        </button>
        <button
          onClick={() => UIManager.getController()?.restartLevel()}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800/90 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold text-amber-200"
        >
          <RotateCcw className="h-5 w-5" />
          <span>Dobara Khelein</span>
        </button>
        <FullscreenButton variant="modal" />
        {onOpenPhoto && (
          <button
            onClick={onOpenPhoto}
            className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800/90 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold text-teal-200"
          >
            <Camera className="h-5 w-5" />
            <span>Photo Mode</span>
          </button>
        )}
        <button
          onClick={onOpenSettings}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800/90 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold text-slate-100"
        >
          <Settings className="h-5 w-5" />
          <span>Settings</span>
        </button>
        <button
          onClick={() => UIManager.getController()?.goMainMenu()}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900/90 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold text-slate-300"
        >
          <Home className="h-5 w-5" />
          <span>Main Menu</span>
        </button>
      </div>
    </div>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const initial = SaveManager.getSettings();
  const [musicVol, setMusicVol] = useState(initial.musicVolume);
  const [sfxVol, setSfxVol] = useState(initial.sfxVolume);
  const [voiceVol, setVoiceVol] = useState(initial.voiceVolume ?? 0.92);
  const [subtitlesOn, setSubtitlesOn] = useState(initial.subtitlesEnabled ?? true);
  const [neuralVoiceOn, setNeuralVoiceOn] = useState(initial.neuralVoiceEnabled !== false);
  const [touchMode, setTouchMode] = useState(initial.showTouchControls);
  const [difficulty, setDifficulty] = useState<DifficultyMode>(ProgressionManager.getDifficulty());
  const [resetDone, setResetDone] = useState(false);
  const [, setVoiceTick] = useState(0);
  const fsState = useFullscreenState();

  useEffect(() => {
    let active = true;
    void VoiceManager.checkNeuralStatus().then(() => {
      if (active) setVoiceTick((t) => t + 1);
    });
    const timer = window.setInterval(() => {
      if (active) setVoiceTick((t) => t + 1);
    }, 1200);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const updateMusic = (val: number) => {
    setMusicVol(val);
    SaveManager.updateSettings({ musicVolume: val });
    AudioManager.applyVolumes();
  };

  const updateSfx = (val: number) => {
    setSfxVol(val);
    SaveManager.updateSettings({ sfxVolume: val });
    AudioManager.applyVolumes();
    AudioManager.playSfx('button');
  };

  const updateVoice = (val: number) => {
    setVoiceVol(val);
    SaveManager.updateSettings({ voiceVolume: val });
  };

  const toggleNeuralVoice = () => {
    const next = !neuralVoiceOn;
    setNeuralVoiceOn(next);
    SaveManager.updateSettings({ neuralVoiceEnabled: next });
    AudioManager.playSfx('button');
    setVoiceTick((t) => t + 1);
  };

  const triggerVoiceRefresh = () => {
    window.setTimeout(() => setVoiceTick((t) => t + 1), 350);
    window.setTimeout(() => setVoiceTick((t) => t + 1), 1600);
  };

  const testBoboVoice = () => {
    VoiceManager.speak('bobo', 'नमस्ते सुभान! मैं बोबो हूँ — चलो साथ मिलकर ये पाँचों जादुई सितारे वापस लाएँ!', {
      mood: 'happy',
    });
    triggerVoiceRefresh();
  };
  const testSubhanVoice = () => {
    VoiceManager.speak('subbi', 'अरे वाह! मैं सुभान हूँ, तैयार हो जाओ ज़बरदस्त सफ़र के लिए!', {
      mood: 'excited',
    });
    triggerVoiceRefresh();
  };
  const testShadowKingVoice = () => {
    VoiceManager.speak('shadow_king', 'हा हा हा! कोई मुझे नहीं रोक सकता... यह पूरा राज्य अब मेरा है!', {
      mood: 'threatening',
    });
    triggerVoiceRefresh();
  };
  const voiceReport = VoiceManager.getVoiceReport();

  const toggleSubtitles = () => {
    const next = !subtitlesOn;
    setSubtitlesOn(next);
    SaveManager.updateSettings({ subtitlesEnabled: next });
    SubtitleManager.setEnabled(next);
    AudioManager.playSfx('button');
  };

  const updateTouch = (mode: 'auto' | 'always' | 'off') => {
    setTouchMode(mode);
    SaveManager.updateSettings({ showTouchControls: mode });
    AudioManager.playSfx('button');
  };

  const updateDifficulty = (mode: DifficultyMode) => {
    setDifficulty(mode);
    ProgressionManager.setDifficulty(mode);
    AudioManager.playSfx('button');
  };

  const handleReset = () => {
    SaveManager.resetProgress();
    StoryProgressManager.reset();
    ProgressionManager.reset();
    setResetDone(true);
    AudioManager.playSfx('button');
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="cartoon-panel animate-pop-in w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-4 sm:p-6 max-h-[94dvh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-100">Settings</h2>
            <p className="text-xs font-bold text-slate-400">Awaz, Subtitles aur Controls</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Settings"
            className="menu-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-slate-800/90 text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-emerald-400" />
                Music Volume
              </span>
              <span className="tabular-nums text-amber-200">{Math.round(musicVol * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={musicVol}
              onChange={(e) => updateMusic(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-amber-400" />
                Sound Effects Volume
              </span>
              <span className="tabular-nums text-amber-200">{Math.round(sfxVol * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={sfxVol}
              onChange={(e) => updateSfx(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </label>

          <div className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <Maximize2 className="h-4 w-4 text-sky-300" />
              <div>
                <div>Full Screen Display</div>
                <div className="text-[10px] font-bold text-slate-400">
                  {fsState.active ? 'Active (Esc to exit)' : fsState.supported ? 'Windowed mode' : 'Unsupported on this browser'}
                </div>
              </div>
            </div>
            <FullscreenButton variant="settings" />
          </div>

          <div>
            <label className="block">
              <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-teal-400" />
                  Character Voice Volume
                </span>
                <span className="tabular-nums text-amber-200">{Math.round(voiceVol * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={voiceVol}
                onChange={(e) => updateVoice(Number(e.target.value))}
                className="w-full accent-teal-400"
              />
            </label>

            <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                Server Hindi TTS ({voiceReport.neuralModel})
              </span>
              <button
                type="button"
                onClick={toggleNeuralVoice}
                className={`cursor-pointer rounded-lg px-3 py-1 text-[11px] font-extrabold ${
                  neuralVoiceOn
                    ? 'bg-emerald-800 text-emerald-100'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {neuralVoiceOn ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={testSubhanVoice}
                className="cursor-pointer rounded-xl border border-emerald-500/40 bg-emerald-950/80 px-2.5 py-1 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/80"
              >
                Subhan Test
              </button>
              <button
                type="button"
                onClick={testBoboVoice}
                className="cursor-pointer rounded-xl border border-teal-500/40 bg-teal-950/80 px-2.5 py-1 text-xs font-extrabold text-teal-200 hover:bg-teal-900/80"
              >
                Bobo Test
              </button>
              <button
                type="button"
                onClick={testShadowKingVoice}
                className="cursor-pointer rounded-xl border border-purple-500/40 bg-purple-950/80 px-2.5 py-1 text-xs font-extrabold text-purple-200 hover:bg-purple-900/80"
              >
                Shadow King Test
              </button>
            </div>
            <div className="mt-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 space-y-0.5">
              <div>Subhan: {voiceReport.subhanVoiceName}</div>
              <div>Bobo: {voiceReport.boboVoiceName}</div>
              <div>Shadow King: {voiceReport.shadowKingVoiceName}</div>
              <div
                className={
                  voiceReport.lastSource === 'neural' && voiceReport.neuralVerified
                    ? 'text-emerald-300'
                    : voiceReport.engineStatus === 'neural'
                    ? 'text-sky-300'
                    : 'text-amber-300'
                }
              >
                {voiceReport.lastSource === 'neural' && voiceReport.neuralVerified
                  ? `Active system: Server Hindi TTS (${voiceReport.neuralModel}) — audio played`
                  : voiceReport.lastSource === 'device'
                  ? voiceReport.hasNativeHindi && voiceReport.hindiVoiceCount > 0
                    ? 'Active system: Browser Speech Synthesis fallback (standard device Hindi voice)'
                    : 'Active system: Browser Speech Synthesis fallback (no Hindi voice installed)'
                  : voiceReport.engineStatus === 'neural'
                  ? `Configured: Server Hindi TTS (${voiceReport.neuralModel}) — tap Test to verify playback`
                  : voiceReport.engineStatus === 'checking'
                  ? 'Checking voice server status...'
                  : voiceReport.hindiVoiceCount > 0
                  ? 'Active system: Browser Speech Synthesis fallback (device Hindi voice)'
                  : 'Active system: Browser Speech Synthesis fallback (no Hindi voice installed)'}
              </div>
              <div className="text-[10px] text-slate-400">
                Last audio played:{' '}
                {voiceReport.lastSource === 'neural'
                  ? 'Server WAV (Gemini TTS)'
                  : voiceReport.lastSource === 'device'
                  ? 'Browser Web Speech fallback'
                  : voiceReport.lastSource === 'recorded'
                  ? 'Pre-recorded audio clip'
                  : 'None yet in this session'}
              </div>
              {voiceReport.lastError && voiceReport.lastSource !== 'neural' && (
                <div className="text-[10px] text-rose-300/90">{voiceReport.lastError}</div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <Subtitles className="h-4 w-4 text-violet-400" />
              Roman Urdu Subtitles
            </span>
            <button
              type="button"
              onClick={toggleSubtitles}
              className={`menu-btn-secondary cursor-pointer rounded-xl px-4 py-1 text-xs font-extrabold ${
                subtitlesOn
                  ? 'bg-gradient-to-b from-emerald-700 to-teal-900 text-amber-100'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {subtitlesOn ? 'ON' : 'OFF'}
            </button>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-200">
              <Gamepad2 className="h-4 w-4 text-slate-400" />
              Mobile Joystick &amp; Buttons
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'always', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateTouch(mode)}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-extrabold capitalize transition-all ${
                    touchMode === mode
                      ? 'border-teal-400/60 bg-gradient-to-b from-teal-800 to-slate-900 text-teal-100 shadow-sm'
                      : 'border-slate-700/80 bg-slate-900/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-sm font-bold text-slate-200">Difficulty Mode</div>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['easy', 'Easy'],
                ['normal', 'Normal'],
                ['hard', 'Hard'],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => updateDifficulty(mode)}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-extrabold transition-all ${
                    difficulty === mode
                      ? mode === 'hard'
                        ? 'border-rose-400/60 bg-rose-950/90 text-rose-200 shadow-sm'
                        : mode === 'easy'
                        ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-200 shadow-sm'
                        : 'border-amber-400/60 bg-amber-950/90 text-amber-200 shadow-sm'
                      : 'border-slate-700/80 bg-slate-900/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handleReset}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/80 px-3 py-2 text-xs font-extrabold text-rose-200 hover:bg-rose-900/80"
            >
              <Trash2 className="h-4 w-4" />
              <span>{resetDone ? 'Safai Ho Gayi' : 'Reset Progress'}</span>
            </button>

            <button
              onClick={onClose}
              className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-6 py-2 font-display text-base font-bold text-amber-100"
            >
              Band Karein
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LevelCompleteModal({ info }: { info: NonNullable<HudSnapshot['levelComplete']> }) {
  const mins = Math.floor(info.timeSec / 60);
  const secs = String(info.timeSec % 60).padStart(2, '0');

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-md max-h-[94dvh] overflow-y-auto flex-col items-center rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-4 sm:p-6 text-center">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-amber-300">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-3xl font-bold text-emerald-300">Mission Mukammal!</h2>
        <p className="mt-1 text-sm font-bold text-slate-400">
          Duniya {info.worldId} · Level {info.levelId}
        </p>

        <div className="my-4 flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-12 w-12 transition-transform ${
                s <= info.stars
                  ? 'scale-105 fill-amber-400 text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.45)]'
                  : 'fill-slate-800 text-slate-600'
              }`}
            />
          ))}
        </div>

        <div className="mb-5 grid w-full grid-cols-3 gap-2.5 text-sm font-extrabold text-slate-100">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/45 p-2.5">
            <div className="text-[11px] text-emerald-300">Score</div>
            <div className="text-lg tabular-nums">{info.score}</div>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/45 p-2.5">
            <div className="text-[11px] text-amber-300">Khazana</div>
            <div className="text-lg tabular-nums">
              {info.coins}/{info.totalLevelCoins}
            </div>
          </div>
          <div className="rounded-2xl border border-teal-500/30 bg-teal-950/45 p-2.5">
            <div className="text-[11px] text-teal-300">Waqt</div>
            <div className="text-lg tabular-nums">
              {mins}:{secs}
            </div>
          </div>
        </div>

        <div className="flex w-full gap-2.5">
          <button
            onClick={() => UIManager.getController()?.restartLevel()}
            className="menu-btn-secondary flex-1 cursor-pointer rounded-2xl bg-slate-800/90 py-3 font-display text-base font-bold text-slate-100"
          >
            Dobara
          </button>
          <button
            onClick={() => UIManager.getController()?.nextLevel()}
            className="menu-btn-primary flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-emerald-800 to-teal-950 py-3 font-display text-base font-bold text-amber-100"
          >
            <span>Agla Level</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({ info }: { info: NonNullable<HudSnapshot['gameOverInfo']> }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in mt-2 sm:mt-16 md:mt-28 flex w-full max-w-sm max-h-[94dvh] overflow-y-auto flex-col items-center rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-4 sm:p-6 text-center">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-amber-300/80">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-3xl font-bold text-rose-400">Dobara Koshish Karein!</h2>
        <p className="mt-1 text-sm font-bold text-slate-300 tabular-nums">
          Duniya {info.worldId}-{info.levelId} · Score {info.score} · {info.coins} coins
        </p>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          <button
            onClick={() => UIManager.getController()?.restartLevel()}
            className="menu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-800 to-teal-950 py-3 font-display text-lg font-bold text-amber-100"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Dobara Khelein</span>
          </button>
          <button
            onClick={() => UIManager.getController()?.goMainMenu()}
            className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-800/90 py-3 font-display text-lg font-bold text-slate-200"
          >
            <Home className="h-5 w-5" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="cartoon-panel animate-pop-in w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-4 sm:p-6 text-center">
        <h2 className="font-display text-3xl font-bold text-amber-200">SUBBI ADVENTURE</h2>
        <p className="mt-1 text-sm font-bold text-slate-400">Khushhal Badshahat Ka Safar</p>

        <div className="my-4 space-y-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 p-4 text-sm font-bold text-slate-200">
          <div>Hero: Subhan (Tung Tung) · Companion: Bobo</div>
          <div className="text-violet-300">Dushman: The Shadow King</div>
          <div>Engine: Phaser 3 + Vite + React</div>
          <div>5 Main Worlds (50 Levels) + Secret World (3 Levels)</div>
          <div className="text-teal-300">Hindi Awaz · Roman Urdu Subtitles &amp; Titles</div>
        </div>

        <button
          onClick={onClose}
          className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-amber-700 to-amber-900 px-8 py-2.5 font-display text-base font-bold text-amber-100"
        >
          Wapas Jayein
        </button>
      </div>
    </div>
  );
}

export function VictoryOverlay() {
  const data = SaveManager.getData();
  const totalStars = SaveManager.getTotalStars();

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-lg max-h-[94dvh] overflow-y-auto flex-col items-center rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-5 sm:p-7 text-center">
        <Trophy className="h-14 w-14 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]" />
        <h2 className="font-display mt-2 text-3xl sm:text-4xl font-bold text-amber-200">
          Badshahat Bach Gayi!
        </h2>
        <p className="mt-2 text-base font-bold text-slate-300 leading-relaxed">
          Subhan aur Bobo ne dosti aur himmat se Shadow King ko hara kar poori badshahat ko roshan kar diya! Ab aap sabhi worlds, Secret World 6, missions, mini-games aur bats dobara explore kar sakte hain.
        </p>
        <div className="mt-1.5 text-xs font-extrabold text-emerald-300">
          Post-Game Free Exploration Khula Hai (No New Game+)
        </div>

        <div className="my-5 grid w-full grid-cols-3 gap-2.5 text-slate-100">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/45 p-3">
            <div className="text-[11px] font-bold text-emerald-300">High Score</div>
            <div className="font-display text-xl font-bold tabular-nums">{data.highScore ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/45 p-3">
            <div className="text-[11px] font-bold text-amber-300">Total Sitare</div>
            <div className="font-display text-xl font-bold tabular-nums">{totalStars}</div>
          </div>
          <div className="rounded-2xl border border-teal-500/30 bg-teal-950/45 p-3">
            <div className="text-[11px] font-bold text-teal-300">Total Coins</div>
            <div className="font-display text-xl font-bold tabular-nums">{data.totalCoins}</div>
          </div>
        </div>

        <div className="flex w-full gap-3">
          <button
            onClick={() => UIManager.getController()?.openWorldMap()}
            className="menu-btn-secondary flex-1 cursor-pointer rounded-2xl bg-slate-800/90 py-3 font-display text-lg font-bold text-teal-200"
          >
            Naqsha
          </button>
          <button
            onClick={() => UIManager.getController()?.goMainMenu()}
            className="menu-btn-primary flex-1 cursor-pointer rounded-2xl bg-gradient-to-b from-emerald-800 to-teal-950 py-3 font-display text-lg font-bold text-amber-100"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
