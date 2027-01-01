import { useState } from 'react';
import { ArrowLeft, Film, Gamepad2, Lock, Play, Skull, Sparkles, Star } from 'lucide-react';
import type { WorldId } from '../game/GameConfig.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { StoryProgressManager } from '../game/StoryProgressManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { WORLD_LIST } from '../game/WorldManager.ts';
import type { HubTab } from './Part2HubModal.tsx';

export function WorldMapOverlay({ onOpenHub }: { onOpenHub: (tab: HubTab) => void }) {
  const [selectedWorld, setSelectedWorld] = useState<WorldId>(SaveManager.getData().lastWorld);
  const save = SaveManager.getData();
  const stats = StoryProgressManager.getStoryStats();
  const activeWorld = WORLD_LIST.find((w) => w.id === selectedWorld) ?? WORLD_LIST[0];
  const bossLevelId = activeWorld.id === 6 ? 3 : 10;

  return (
    <div
      className="pointer-events-auto absolute inset-0 flex flex-col justify-between gap-2 overflow-hidden"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.9rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.9rem, env(safe-area-inset-right))',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => UIManager.getController()?.goMainMenu()}
          className="menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900/85 px-3.5 py-2 font-display text-sm sm:text-base font-bold text-slate-100 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          <span>Main Menu</span>
        </button>

        <h2 className="font-display menu-title-shadow text-center text-xl sm:text-3xl font-bold text-amber-200">
          Badshahat Ka Safar
        </h2>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenHub('missions')}
            className="menu-btn-secondary flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900/85 px-3 py-1.5 text-xs font-extrabold text-amber-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Missions</span>
          </button>
          <button
            onClick={() => onOpenHub('minigames')}
            className="menu-btn-secondary flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900/85 px-3 py-1.5 text-xs font-extrabold text-teal-200"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Mini-Games</span>
          </button>
          <div className="hidden sm:block font-display cartoon-outline-sm text-right text-xs font-bold text-slate-100 whitespace-nowrap tabular-nums">
            <div>{save.starsCollected.length}/5 Sitare</div>
            <div className="text-amber-300">{stats.completedLevels}/{stats.totalLevels}</div>
          </div>
        </div>
      </div>

      {/* World selector row (5 Main + Secret World 6) */}
      <div className="mx-auto grid w-full max-w-6xl grid-cols-3 sm:grid-cols-6 gap-2">
        {WORLD_LIST.map((world) => {
          const unlocked = StoryProgressManager.isLevelUnlocked(world.id, 1);
          const selected = world.id === selectedWorld;
          const bossDone = save.starsCollected.includes(world.id);
          return (
            <button
              key={world.id}
              onClick={() => setSelectedWorld(world.id)}
              className={`menu-btn-secondary flex cursor-pointer flex-col items-center justify-center rounded-xl p-1.5 sm:p-2.5 transition-transform ${
                selected
                  ? 'scale-103 bg-gradient-to-b from-slate-800 to-slate-900 border-amber-400/70'
                  : unlocked
                  ? 'bg-slate-900/80 hover:bg-slate-800/90'
                  : 'bg-slate-950/75 opacity-65'
              }`}
            >
              <span
                className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-slate-300/35 font-display text-sm sm:text-base font-bold text-amber-50 shadow-sm"
                style={{ backgroundColor: world.badgeColor }}
              >
                {unlocked ? (world.isSecret ? '★' : world.id) : <Lock className="h-3.5 w-3.5" />}
              </span>
              <span className="mt-1 font-display text-[11px] sm:text-xs font-bold text-slate-100 truncate max-w-full">
                {world.name}
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                {bossDone ? 'Complete' : unlocked ? 'Open' : world.isSecret ? 'Secret' : 'Locked'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Levels card for selected world */}
      <div className="cartoon-panel mx-auto flex w-full max-w-6xl flex-1 flex-col overflow-hidden rounded-2xl bg-slate-950/88 p-3.5 sm:p-4 backdrop-blur-md">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg sm:text-2xl font-bold text-amber-100">
              {activeWorld.isSecret ? 'Secret World' : `World ${activeWorld.id}`}: {activeWorld.name}
            </h3>
            <p className="text-[11px] sm:text-sm font-bold text-slate-400">
              {activeWorld.subtitle} · Boss: {activeWorld.bossName}
            </p>
          </div>
          <button
            onClick={() => UIManager.getController()?.startLevel(activeWorld.id, 1, false)}
            disabled={!StoryProgressManager.isLevelUnlocked(activeWorld.id, 1)}
            className="menu-btn-primary flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-4 py-2 font-display text-sm sm:text-base font-bold text-amber-100 disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-amber-200 text-amber-200" />
            <span>Khelein!</span>
          </button>
        </div>

        <div className="grid flex-1 grid-cols-2 sm:grid-cols-5 gap-2 overflow-y-auto pr-1">
          {activeWorld.levelNames.map((lvlName, idx) => {
            const levelId = idx + 1;
            const isBoss = levelId === bossLevelId;
            const unlocked = StoryProgressManager.isLevelUnlocked(activeWorld.id, levelId);
            const completed = StoryProgressManager.isLevelCompleted(activeWorld.id, levelId);
            const prog = StoryProgressManager.getLevelProgress(activeWorld.id, levelId);
            const earned = prog?.stars ?? 0;

            return (
              <div
                key={levelId}
                className={`flex flex-col justify-between rounded-xl border p-2 text-center shadow-sm ${
                  !unlocked
                    ? 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-70'
                    : isBoss
                    ? 'border-rose-500/40 bg-gradient-to-b from-rose-950/75 to-slate-900/90 text-rose-100'
                    : activeWorld.isSecret
                    ? 'border-amber-500/40 bg-gradient-to-b from-amber-950/60 to-slate-900/90 text-amber-100'
                    : 'border-slate-700/70 bg-gradient-to-b from-slate-800/75 to-slate-900/90 text-slate-100'
                }`}
              >
                <button
                  disabled={!unlocked}
                  onClick={() => UIManager.getController()?.startLevel(activeWorld.id, levelId, false)}
                  className="flex cursor-pointer flex-col items-center disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-1 font-display text-xs sm:text-sm font-bold">
                    {isBoss && <Skull className="h-3.5 w-3.5 text-rose-400" />}
                    <span>{isBoss ? 'Boss' : `Level ${levelId}`}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-slate-300 line-clamp-1">
                    {lvlName}
                  </div>
                  <div className="mt-1 flex items-center gap-0.5">
                    {unlocked ? (
                      [1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= earned ? 'fill-amber-400 text-amber-400' : 'fill-slate-800 text-slate-600'
                          }`}
                        />
                      ))
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </div>
                </button>

                {unlocked && (
                  <div className="mt-1.5 flex items-center justify-center gap-1 border-t border-slate-700/50 pt-1">
                    <button
                      type="button"
                      onClick={() => UIManager.getController()?.watchLevelCutscene(activeWorld.id, levelId, 'opening')}
                      className="flex cursor-pointer items-center gap-0.5 rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-200 hover:bg-slate-700"
                    >
                      <Film className="h-2.5 w-2.5" />
                      <span>Intro</span>
                    </button>
                    {completed && (
                      <button
                        type="button"
                        onClick={() => UIManager.getController()?.watchLevelCutscene(activeWorld.id, levelId, 'ending')}
                        className="flex cursor-pointer items-center gap-0.5 rounded-md bg-emerald-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200 hover:bg-emerald-900"
                      >
                        <Film className="h-2.5 w-2.5" />
                        <span>End</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
