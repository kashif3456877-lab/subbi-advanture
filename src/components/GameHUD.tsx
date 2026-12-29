import { Heart, Pause, Coins, X, Zap, Star, Sparkles, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/GameConfig.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { CharacterAvatar, getSpeakerLabel } from './CharacterAvatar.tsx';

export function GameHUD({
  snap,
  showDesktopHints = false,
}: {
  snap: HudSnapshot;
  showDesktopHints?: boolean;
}) {
  const mins = Math.floor(snap.timeSec / 60);
  const secs = String(snap.timeSec % 60).padStart(2, '0');
  const subtitlesOn = SaveManager.getSettings().subtitlesEnabled;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5 sm:p-4">
      <div className="flex flex-col gap-2">
        {/* Top tidy HUD bar */}
        <div className="flex items-start justify-between gap-2">
          {/* Left: Health, Lives, Coins, Score */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 rounded-2xl border-2 border-slate-900 bg-white/92 px-3.5 py-1.5 shadow-md backdrop-blur-xs">
            <div className="flex items-center gap-1" aria-label={`Health ${snap.health} of ${snap.maxHealth}`}>
              {Array.from({ length: snap.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform ${
                    idx < snap.health
                      ? 'fill-rose-500 text-rose-700 scale-100'
                      : 'fill-slate-200 text-slate-400 scale-90'
                  }`}
                />
              ))}
            </div>

            <div className="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
              Lives {snap.lives}
            </div>

            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>{snap.coins}</span>
            </div>

            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-emerald-700 tabular-nums whitespace-nowrap">
              <Trophy className="h-3.5 w-3.5 text-emerald-600" />
              <span>{snap.score}</span>
            </div>
          </div>

          {/* Center: SUBBI ADVENTURE brand + Roman Urdu Duniya / Level */}
          <div className="hidden md:flex flex-col items-center rounded-2xl border-2 border-slate-900 bg-sky-100/92 px-4 py-1 shadow-md backdrop-blur-xs">
            <span className="font-display text-xs font-bold tracking-wide text-amber-600 leading-tight whitespace-nowrap">
              SUBBI ADVENTURE
            </span>
            <span className="text-[11px] font-extrabold text-slate-800 leading-tight tabular-nums whitespace-nowrap">
              D{snap.worldId}-{snap.levelId} · {snap.levelName} · {mins}:{secs}
            </span>
          </div>

          {/* Right: Active Power-ups & Pause button */}
          <div className="pointer-events-auto flex items-center gap-2">
            {snap.activePowerUps.starSec > 0 && (
              <div className="flex items-center gap-1 rounded-xl border-2 border-slate-900 bg-amber-300 px-2.5 py-1 text-xs font-extrabold text-slate-900 tabular-nums shadow">
                <Star className="h-3.5 w-3.5 fill-white" />
                <span>{snap.activePowerUps.starSec}s</span>
              </div>
            )}
            {snap.activePowerUps.speedSec > 0 && (
              <div className="flex items-center gap-1 rounded-xl border-2 border-slate-900 bg-sky-300 px-2.5 py-1 text-xs font-extrabold text-slate-900 tabular-nums shadow">
                <Zap className="h-3.5 w-3.5 fill-amber-300" />
                <span>{snap.activePowerUps.speedSec}s</span>
              </div>
            )}
            {snap.activePowerUps.doubleCoinSec > 0 && (
              <div className="flex items-center gap-1 rounded-xl border-2 border-slate-900 bg-purple-300 px-2.5 py-1 text-xs font-extrabold text-slate-900 tabular-nums shadow">
                <Sparkles className="h-3.5 w-3.5" />
                <span>x2 {snap.activePowerUps.doubleCoinSec}s</span>
              </div>
            )}
            <button
              onClick={() => UIManager.getController()?.togglePause()}
              aria-label="Pause Game"
              className="menu-btn-secondary flex h-10 w-10 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-b from-amber-200 to-amber-400 text-slate-950"
            >
              <Pause className="h-5 w-5 fill-slate-950" />
            </button>
          </div>
        </div>

        {/* Boss Health Bar */}
        {snap.boss && (
          <div className="mx-auto w-full max-w-md rounded-2xl border-2 border-slate-900 bg-slate-900/90 px-4 py-2 text-white shadow-lg">
            <div className="mb-1 flex items-center justify-between text-xs sm:text-sm font-display font-bold">
              <span>{snap.boss.name}</span>
              <span className="tabular-nums">
                {snap.boss.hp}/{snap.boss.maxHp}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full border border-slate-700 bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  snap.boss.phase === 2 ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${(snap.boss.hp / snap.boss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Non-blocking Hindi Bobo Guide Bubble */}
        {subtitlesOn && snap.dialogue && (
          <div className="pointer-events-auto animate-pop-in mx-auto mt-1 flex w-full max-w-xl items-center gap-3 rounded-2xl border-3 border-slate-900 bg-sky-50/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs">
            <CharacterAvatar speaker={snap.dialogue.speaker} size={46} />
            <div className="min-w-0 flex-1">
              <div className="font-display text-xs font-bold text-sky-700">
                {getSpeakerLabel(snap.dialogue.speaker)}
              </div>
              <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                {snap.dialogue.text}
              </div>
            </div>
            <button
              onClick={() => UIManager.getController()?.dismissDialogue()}
              aria-label="Dismiss message"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-slate-800 bg-white text-slate-700 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Desktop keyboard instructions — shown strictly during desktop gameplay */}
      {showDesktopHints && (
        <div className="mx-auto mb-0.5 hidden sm:block rounded-xl border-2 border-slate-900/60 bg-slate-950/55 px-4 py-1 text-xs font-bold text-white/90 backdrop-blur-xs">
          Arrows / A-D: Move · S / Down: Crouch · Space: Jump · F: Bat Attack · Shift: Run · P: Pause
        </div>
      )}
    </div>
  );
}
