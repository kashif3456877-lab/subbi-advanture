import { useState } from 'react';
import { ArrowLeft, Film, Lock, Play, Skull, Star } from 'lucide-react';
import type { WorldId } from '../game/GameConfig.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { StoryProgressManager } from '../game/StoryProgressManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { WORLD_LIST } from '../game/WorldManager.ts';

export function WorldMapOverlay() {
  const [selectedWorld, setSelectedWorld] = useState<WorldId>(SaveManager.getData().lastWorld);
  const save = SaveManager.getData();
  const stats = StoryProgressManager.getStoryStats();
  const activeWorld = WORLD_LIST.find((w) => w.id === selectedWorld) ?? WORLD_LIST[0];

  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => UIManager.getController()?.goMainMenu()}
          className="menu-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-white to-slate-100 px-4 py-2 font-display text-base font-bold text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Main Menu</span>
        </button>

        <h2 className="font-display menu-title-shadow text-center text-2xl sm:text-4xl font-bold text-amber-300">
          Badshahat Ka Safar
        </h2>

        <div className="font-display cartoon-outline-sm text-right text-xs sm:text-base font-bold text-white whitespace-nowrap tabular-nums">
          <div>{save.starsCollected.length}/5 Sitare</div>
          <div className="text-amber-200">{stats.completedLevels}/25 Levels</div>
        </div>
      </div>

      {/* World selector row */}
      <div className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 sm:gap-4">
        {WORLD_LIST.map((world) => {
          const unlocked = StoryProgressManager.isLevelUnlocked(world.id, 1);
          const selected = world.id === selectedWorld;
          const bossDone = save.starsCollected.includes(world.id);
          return (
            <button
              key={world.id}
              onClick={() => setSelectedWorld(world.id)}
              className={`menu-btn-secondary flex cursor-pointer flex-col items-center justify-center rounded-2xl p-2 sm:p-3 transition-transform ${
                selected
                  ? 'scale-105 bg-gradient-to-b from-amber-100 to-amber-300'
                  : unlocked
                  ? 'bg-gradient-to-b from-white to-sky-50'
                  : 'bg-slate-200 opacity-85'
              }`}
            >
              <span
                className="flex h-8 w-8 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 border-slate-900 font-display text-base sm:text-xl font-bold text-white shadow-sm"
                style={{ backgroundColor: world.badgeColor }}
              >
                {unlocked ? world.id : <Lock className="h-4 w-4 sm:h-5 sm:w-5" />}
              </span>
              <span className="mt-1.5 font-display text-xs sm:text-sm font-bold text-slate-900 truncate max-w-full">
                {world.name}
              </span>
              <span className="mt-0.5 text-[11px] font-bold text-slate-600">
                {bossDone ? 'Sitara Bach Gaya' : unlocked ? 'Khula Hai' : 'Band Hai'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Levels card for selected world */}
      <div className="cartoon-panel mx-auto w-full max-w-5xl rounded-3xl bg-white/95 p-4 sm:p-5 backdrop-blur-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Duniya {activeWorld.id}: {activeWorld.name}
            </h3>
            <p className="text-xs sm:text-sm font-bold text-slate-600">
              {activeWorld.subtitle} · Boss: {activeWorld.bossName}
            </p>
          </div>
          <button
            onClick={() => UIManager.getController()?.startLevel(activeWorld.id, 1, false)}
            disabled={!StoryProgressManager.isLevelUnlocked(activeWorld.id, 1)}
            className="menu-btn-primary flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-500 px-5 py-2.5 font-display text-sm sm:text-base font-bold text-slate-950 disabled:opacity-45"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Khelein!</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {activeWorld.levelNames.map((lvlName, idx) => {
            const levelId = idx + 1;
            const isBoss = levelId === 5;
            const unlocked = StoryProgressManager.isLevelUnlocked(activeWorld.id, levelId);
            const completed = StoryProgressManager.isLevelCompleted(activeWorld.id, levelId);
            const prog = StoryProgressManager.getLevelProgress(activeWorld.id, levelId);
            const earned = prog?.stars ?? 0;

            return (
              <div
                key={levelId}
                className={`flex flex-col rounded-2xl border-2 border-slate-900/90 p-2 sm:p-2.5 text-center shadow-sm ${
                  !unlocked
                    ? 'bg-slate-100 text-slate-400 opacity-75'
                    : isBoss
                    ? 'bg-gradient-to-b from-rose-100 to-rose-200 text-slate-900'
                    : 'bg-gradient-to-b from-sky-50 to-sky-100 text-slate-900'
                }`}
              >
                <button
                  disabled={!unlocked}
                  onClick={() => UIManager.getController()?.startLevel(activeWorld.id, levelId, false)}
                  className="flex cursor-pointer flex-col items-center disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-1 font-display text-sm sm:text-base font-bold">
                    {isBoss && <Skull className="h-4 w-4 text-rose-600" />}
                    <span>{isBoss ? 'Boss' : `Level ${levelId}`}</span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-slate-700 line-clamp-1">
                    {lvlName}
                  </div>
                  <div className="mt-1.5 flex items-center gap-0.5">
                    {unlocked ? (
                      [1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= earned
                              ? 'fill-amber-400 text-amber-600'
                              : 'fill-slate-200 text-slate-400'
                          }`}
                        />
                      ))
                    ) : (
                      <Lock className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {unlocked && (
                  <div className="mt-2 flex items-center justify-center gap-1.5 border-t border-slate-900/15 pt-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        UIManager.getController()?.watchLevelCutscene(activeWorld.id, levelId, 'opening')
                      }
                      title="Opening Cutscene"
                      className="flex cursor-pointer items-center gap-0.5 rounded-lg bg-white/85 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-800 hover:bg-amber-200"
                    >
                      <Film className="h-3 w-3" />
                      <span>Intro</span>
                    </button>
                    {completed && (
                      <button
                        type="button"
                        onClick={() =>
                          UIManager.getController()?.watchLevelCutscene(activeWorld.id, levelId, 'ending')
                        }
                        title="Ending Cutscene"
                        className="flex cursor-pointer items-center gap-0.5 rounded-lg bg-emerald-200/90 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-950 hover:bg-emerald-300"
                      >
                        <Film className="h-3 w-3" />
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
