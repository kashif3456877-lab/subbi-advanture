import { Play, Map, Settings, Award, RotateCcw, Film } from 'lucide-react';
import { buildIntroCutscene } from '../game/CutsceneManager.ts';
import { UIManager } from '../game/UIManager.ts';

/**
 * Pure, distraction-free Main Menu overlay.
 * Zero HUD counters, zero hero label, zero keyboard/touch hints.
 */
export function MainMenuOverlay({
  onOpenSettings,
  onOpenCredits,
}: {
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 py-6">
      <div className="pointer-events-auto flex flex-col items-center gap-6 sm:gap-7">
        {/* Centered Fantasy Game Title */}
        <div className="animate-float-slow flex flex-col items-center text-center">
          <h1 className="font-display menu-title-shadow text-6xl sm:text-7xl md:text-8xl font-bold tracking-wide text-amber-300 leading-none select-none">
            SUBBI
          </h1>
          <div className="font-display menu-title-shadow -mt-1.5 sm:-mt-2 text-3xl sm:text-5xl md:text-6xl font-bold tracking-[0.14em] text-sky-100 leading-none select-none">
            ADVENTURE
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            onClick={() => UIManager.getController()?.startAdventure()}
            className="menu-btn-primary flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-b from-emerald-300 via-emerald-400 to-emerald-500 px-8 py-3.5 sm:px-9 sm:py-4 font-display text-lg sm:text-xl font-bold tracking-wide text-slate-950 whitespace-nowrap"
          >
            <Play className="h-5 w-5 sm:h-6 sm:w-6 fill-slate-950" />
            <span>START ADVENTURE</span>
          </button>

          <button
            onClick={() => UIManager.getController()?.continueAdventure()}
            className="menu-btn-primary flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-amber-200 via-amber-300 to-amber-400 px-6 py-3.5 sm:px-7 sm:py-4 font-display text-base sm:text-lg font-bold tracking-wide text-slate-950 whitespace-nowrap"
          >
            <RotateCcw className="h-5 w-5" />
            <span>CONTINUE</span>
          </button>
        </div>

        {/* Secondary Navigation Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            onClick={() => UIManager.getController()?.playCutscene(buildIntroCutscene())}
            className="menu-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-amber-100/95 to-amber-200/95 px-4 py-2.5 sm:px-5 font-display text-sm sm:text-base font-bold tracking-wide text-slate-900 backdrop-blur-xs whitespace-nowrap"
          >
            <Film className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>WATCH INTRO</span>
          </button>

          <button
            onClick={() => UIManager.getController()?.openWorldMap()}
            className="menu-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-sky-200/95 to-sky-300/95 px-4 py-2.5 sm:px-5 font-display text-sm sm:text-base font-bold tracking-wide text-slate-900 backdrop-blur-xs whitespace-nowrap"
          >
            <Map className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>WORLDS</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="menu-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-white/95 to-slate-100/95 px-4 py-2.5 sm:px-5 font-display text-sm sm:text-base font-bold tracking-wide text-slate-900 backdrop-blur-xs whitespace-nowrap"
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>SETTINGS</span>
          </button>

          <button
            onClick={onOpenCredits}
            className="menu-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-violet-100/95 to-violet-200/95 px-4 py-2.5 sm:px-5 font-display text-sm sm:text-base font-bold tracking-wide text-slate-900 backdrop-blur-xs whitespace-nowrap"
          >
            <Award className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>CREDITS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
