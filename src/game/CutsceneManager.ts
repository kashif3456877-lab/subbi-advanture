import type { CutscenePayload, LevelCompletePayload, WorldId } from './GameConfig.ts';
import type { LevelStoryScript, WorldStoryMap } from './story/storyTypes.ts';
import { WORLD_1_STORY } from './story/world1Story.ts';
import { WORLD_2_STORY } from './story/world2Story.ts';
import { WORLD_3_STORY } from './story/world3Story.ts';
import { WORLD_4_STORY } from './story/world4Story.ts';
import { WORLD_5_STORY } from './story/world5Story.ts';

const STORY_BY_WORLD: Record<WorldId, WorldStoryMap> = {
  1: WORLD_1_STORY,
  2: WORLD_2_STORY,
  3: WORLD_3_STORY,
  4: WORLD_4_STORY,
  5: WORLD_5_STORY,
};

function getLevelScript(worldId: WorldId, levelId: number): LevelStoryScript {
  const safeWorld = Math.max(1, Math.min(5, Math.round(worldId))) as WorldId;
  const safeLevel = Math.max(1, Math.min(5, Math.round(levelId))) as 1 | 2 | 3 | 4 | 5;
  return STORY_BY_WORLD[safeWorld][safeLevel];
}

/**
 * Unique opening cutscene for every single level (25 total).
 */
export function buildLevelOpeningCutscene(worldId: WorldId, levelId: number): CutscenePayload {
  const script = getLevelScript(worldId, levelId);
  return {
    id: `opening_${worldId}_${levelId}`,
    kind: worldId === 1 && levelId === 1 ? 'intro' : 'opening',
    musicTheme: script.openingMusic,
    nextAction: 'start_level',
    worldId,
    levelId,
    steps: script.opening,
  };
}

/**
 * Unique ending cutscene for every single level (25 total).
 * Routes to `level_complete` (so players see stars/coins/score & click Next Level),
 * except 5-5 which crowns the entire adventure in `victory_credits`.
 */
export function buildLevelEndingCutscene(
  worldId: WorldId,
  levelId: number,
  levelCompleteInfo?: LevelCompletePayload
): CutscenePayload {
  const script = getLevelScript(worldId, levelId);
  const isFinalFinale = worldId === 5 && levelId === 5;
  return {
    id: `ending_${worldId}_${levelId}`,
    kind: isFinalFinale ? 'victory' : 'ending',
    musicTheme: script.endingMusic,
    nextAction: isFinalFinale ? 'victory_credits' : levelCompleteInfo ? 'level_complete' : 'world_map',
    worldId,
    levelId,
    levelCompleteInfo,
    steps: script.ending,
  };
}

/** Backwards-compatible aliases used by Main Menu & legacy calls */
export function buildIntroCutscene(): CutscenePayload {
  return buildLevelOpeningCutscene(1, 1);
}

export function buildWorldIntroCutscene(worldId: WorldId): CutscenePayload {
  return buildLevelOpeningCutscene(worldId, 1);
}

export function buildBossVictoryCutscene(
  worldId: WorldId,
  levelCompleteInfo?: LevelCompletePayload
): CutscenePayload {
  return buildLevelEndingCutscene(worldId, 5, levelCompleteInfo);
}

export function buildFinalVictoryCutscene(): CutscenePayload {
  return buildLevelEndingCutscene(5, 5);
}

/** Helper used for verifying all 25 opening + 25 ending cutscenes exist and are unique. */
export function getStoryCoverageReport(): {
  totalLevels: number;
  openingCount: number;
  endingCount: number;
  uniqueOpeningIds: number;
  uniqueEndingIds: number;
} {
  const openingIds = new Set<string>();
  const endingIds = new Set<string>();
  let openingCount = 0;
  let endingCount = 0;
  for (let w = 1 as WorldId; w <= 5; w = (w + 1) as WorldId) {
    for (let l = 1; l <= 5; l++) {
      const s = getLevelScript(w, l);
      if (s.opening.length > 0) {
        openingCount++;
        openingIds.add(s.opening.map((st) => st.id).join('|'));
      }
      if (s.ending.length > 0) {
        endingCount++;
        endingIds.add(s.ending.map((st) => st.id).join('|'));
      }
    }
  }
  return {
    totalLevels: 25,
    openingCount,
    endingCount,
    uniqueOpeningIds: openingIds.size,
    uniqueEndingIds: endingIds.size,
  };
}
