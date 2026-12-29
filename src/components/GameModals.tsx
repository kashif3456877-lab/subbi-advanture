import { useState } from 'react';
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
} from 'lucide-react';
import type { HudSnapshot } from '../game/GameConfig.ts';
import { AudioManager } from '../game/AudioManager.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { StoryProgressManager } from '../game/StoryProgressManager.ts';
import { SubtitleManager } from '../game/SubtitleManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { VoiceManager } from '../game/VoiceManager.ts';

export function PauseModal({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl bg-gradient-to-b from-white to-sky-50 p-6">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-amber-600">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-3xl font-bold text-slate-900">Ruka Hua Hai</h2>
        <button
          onClick={() => UIManager.getController()?.resumeGame()}
          className="menu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 py-3 font-display text-lg font-bold text-slate-950"
        >
          <Play className="h-5 w-5 fill-slate-950" />
          <span>Jari Rakhein</span>
        </button>
        <button
          onClick={() => UIManager.getController()?.restartLevel()}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-200 to-amber-300 py-3 font-display text-lg font-bold text-slate-900"
        >
          <RotateCcw className="h-5 w-5" />
          <span>Dobara Khelein</span>
        </button>
        <button
          onClick={onOpenSettings}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-sky-100 to-sky-200 py-3 font-display text-lg font-bold text-slate-900"
        >
          <Settings className="h-5 w-5" />
          <span>Settings</span>
        </button>
        <button
          onClick={() => UIManager.getController()?.goMainMenu()}
          className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-slate-100 to-slate-200 py-3 font-display text-lg font-bold text-slate-900"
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
  const [touchMode, setTouchMode] = useState(initial.showTouchControls);
  const [resetDone, setResetDone] = useState(false);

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

  const testHindiVoice = () => {
    VoiceManager.speak('bobo', 'नमस्ते सुभान! मैं बोबो हूँ, चलो मज़ेदार सफ़र पर चलते हैं!');
  };
  const hasHiVoice = VoiceManager.hasNativeHindiVoice();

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

  const handleReset = () => {
    SaveManager.resetProgress();
    StoryProgressManager.reset();
    setResetDone(true);
    AudioManager.playSfx('button');
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in w-full max-w-md rounded-3xl bg-gradient-to-b from-white to-sky-50 p-6 max-h-[92vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Settings</h2>
            <p className="text-xs font-bold text-slate-500">Awaz, Subtitles aur Controls</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Settings"
            className="menu-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-emerald-600" />
                Music Volume
              </span>
              <span className="tabular-nums">{Math.round(musicVol * 100)}%</span>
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
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-amber-600" />
                Sound Effects Volume
              </span>
              <span className="tabular-nums">{Math.round(sfxVol * 100)}%</span>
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

          <div>
            <label className="block">
              <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-sky-600" />
                  Hindi Voice Volume
                </span>
                <span className="tabular-nums">{Math.round(voiceVol * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={voiceVol}
                onChange={(e) => updateVoice(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={testHindiVoice}
                className="cursor-pointer rounded-xl border-2 border-slate-800 bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-900 hover:bg-sky-200"
              >
                Hindi Awaz Test Karein
              </button>
              <span className="text-[11px] font-bold text-slate-500">
                {hasHiVoice ? 'Hindi voice ready' : 'Browser fallback active (no hi-IN voice installed)'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Subtitles className="h-4 w-4 text-violet-600" />
              Roman Urdu Subtitles
            </span>
            <button
              type="button"
              onClick={toggleSubtitles}
              className={`menu-btn-secondary cursor-pointer rounded-xl px-4 py-1 text-xs font-extrabold ${
                subtitlesOn
                  ? 'bg-gradient-to-b from-emerald-300 to-emerald-400 text-slate-950'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {subtitlesOn ? 'ON' : 'OFF'}
            </button>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <Gamepad2 className="h-4 w-4 text-slate-700" />
              Mobile Joystick &amp; Buttons
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'always', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateTouch(mode)}
                  className={`cursor-pointer rounded-xl border-2 border-slate-800 py-2 text-xs font-extrabold capitalize transition-all ${
                    touchMode === mode
                      ? 'bg-gradient-to-b from-sky-200 to-sky-400 text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handleReset}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-rose-700 bg-rose-100 px-3 py-2 text-xs font-extrabold text-rose-800 hover:bg-rose-200"
            >
              <Trash2 className="h-4 w-4" />
              <span>{resetDone ? 'Safai Ho Gayi' : 'Reset Progress'}</span>
            </button>

            <button
              onClick={onClose}
              className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-500 px-6 py-2 font-display text-base font-bold text-slate-950"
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
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-md flex-col items-center rounded-3xl bg-gradient-to-b from-white to-emerald-50 p-6 text-center">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-amber-600">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-3xl font-bold text-emerald-600">Mission Mukammal!</h2>
        <p className="mt-1 text-sm font-bold text-slate-600">
          Duniya {info.worldId} · Level {info.levelId}
        </p>

        <div className="my-4 flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-12 w-12 transition-transform ${
                s <= info.stars
                  ? 'scale-105 fill-amber-400 text-amber-600 drop-shadow'
                  : 'fill-slate-200 text-slate-400'
              }`}
            />
          ))}
        </div>

        <div className="mb-5 grid w-full grid-cols-3 gap-2.5 text-sm font-extrabold text-slate-800">
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-2.5">
            <div className="text-[11px] text-emerald-700">Score</div>
            <div className="text-lg tabular-nums">{info.score}</div>
          </div>
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-2.5">
            <div className="text-[11px] text-amber-700">Khazana</div>
            <div className="text-lg tabular-nums">
              {info.coins}/{info.totalLevelCoins}
            </div>
          </div>
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-2.5">
            <div className="text-[11px] text-sky-700">Waqt</div>
            <div className="text-lg tabular-nums">
              {mins}:{secs}
            </div>
          </div>
        </div>

        <div className="flex w-full gap-2.5">
          <button
            onClick={() => UIManager.getController()?.restartLevel()}
            className="menu-btn-secondary flex-1 cursor-pointer rounded-2xl bg-slate-100 py-3 font-display text-base font-bold text-slate-900"
          >
            Dobara
          </button>
          <button
            onClick={() => UIManager.getController()?.nextLevel()}
            className="menu-btn-primary flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 py-3 font-display text-base font-bold text-slate-950"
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
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in mt-36 flex w-full max-w-sm flex-col items-center rounded-3xl bg-gradient-to-b from-white to-rose-50 p-6 text-center">
        <div className="font-display text-xs font-bold tracking-widest uppercase text-slate-500">
          SUBBI ADVENTURE
        </div>
        <h2 className="font-display text-3xl font-bold text-rose-600">Dobara Koshish Karein!</h2>
        <p className="mt-1 text-sm font-bold text-slate-600 tabular-nums">
          Duniya {info.worldId}-{info.levelId} · Score {info.score} · {info.coins} coins
        </p>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          <button
            onClick={() => UIManager.getController()?.restartLevel()}
            className="menu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 py-3 font-display text-lg font-bold text-slate-950"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Dobara Khelein</span>
          </button>
          <button
            onClick={() => UIManager.getController()?.goMainMenu()}
            className="menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 font-display text-lg font-bold text-slate-900"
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in w-full max-w-md rounded-3xl bg-gradient-to-b from-white to-sky-50 p-6 text-center">
        <h2 className="font-display text-3xl font-bold text-sky-700">SUBBI ADVENTURE</h2>
        <p className="mt-1 text-sm font-bold text-slate-600">Khushhal Badshahat Ka Safar</p>

        <div className="my-4 space-y-2 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 text-sm font-bold text-slate-800">
          <div>Hero: Subhan (Tung Tung) · Companion: Bobo</div>
          <div>Dushman: The Shadow King</div>
          <div>Engine: Phaser 3 + Vite + React</div>
          <div>5 Duniyayein · 25 Levels · 5 Bosses</div>
          <div>Hindi Awaz · Roman Urdu Subtitles &amp; Titles</div>
        </div>

        <button
          onClick={onClose}
          className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-amber-200 to-amber-400 px-8 py-2.5 font-display text-base font-bold text-slate-950"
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
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-lg flex-col items-center rounded-3xl bg-gradient-to-b from-white to-amber-50 p-7 text-center">
        <Trophy className="h-14 w-14 text-amber-500 drop-shadow" />
        <h2 className="font-display mt-2 text-3xl sm:text-4xl font-bold text-sky-700">
          Badshahat Bach Gayi!
        </h2>
        <p className="mt-2 text-base font-bold text-slate-700 leading-relaxed">
          Subhan aur Bobo ne paanchon jadui sitare wapas laakar poori badshahat ko roshan kar diya! Khelne ka shukriya!
        </p>

        <div className="my-5 grid w-full grid-cols-3 gap-2.5 text-slate-900">
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3">
            <div className="text-[11px] font-bold text-emerald-700">High Score</div>
            <div className="font-display text-xl font-bold tabular-nums">{data.highScore ?? 0}</div>
          </div>
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-3">
            <div className="text-[11px] font-bold text-amber-700">Total Sitare</div>
            <div className="font-display text-xl font-bold tabular-nums">{totalStars}</div>
          </div>
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-3">
            <div className="text-[11px] font-bold text-sky-700">Total Coins</div>
            <div className="font-display text-xl font-bold tabular-nums">{data.totalCoins}</div>
          </div>
        </div>

        <div className="flex w-full gap-3">
          <button
            onClick={() => UIManager.getController()?.openWorldMap()}
            className="menu-btn-secondary flex-1 cursor-pointer rounded-2xl bg-gradient-to-b from-sky-200 to-sky-300 py-3 font-display text-lg font-bold text-slate-900"
          >
            Naqsha
          </button>
          <button
            onClick={() => UIManager.getController()?.goMainMenu()}
            className="menu-btn-primary flex-1 cursor-pointer rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-500 py-3 font-display text-lg font-bold text-slate-950"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
