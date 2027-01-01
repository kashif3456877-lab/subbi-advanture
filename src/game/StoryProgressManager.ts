import { getLevelCountForWorld, type LevelProgress, type WorldId } from './GameConfig.ts';
import { levelKey, SaveManager } from './SaveManager.ts';

const STORY_META_KEY = 'subbi_story_meta_v1';

interface StoryMeta {
  openingSeen: Record<string, boolean>;
  endingSeen: Record<string, boolean>;
}

export interface StoryStats {
  completedLevels: number;
  totalLevels: number;
  starsCollected: number;
  totalStars: number;
  openingsWatched: number;
  endingsWatched: number;
}

function loadStoryMeta(): StoryMeta {
  try {
    const raw = window.localStorage.getItem(STORY_META_KEY);
    if (!raw) return { openingSeen: {}, endingSeen: {} };
    const parsed = JSON.parse(raw) as Partial<StoryMeta>;
    return {
      openingSeen: parsed.openingSeen ?? {},
      endingSeen: parsed.endingSeen ?? {},
    };
  } catch {
    return { openingSeen: {}, endingSeen: {} };
  }
}

/**
 * Coordinates campaign story state, level unlocks, and watched opening/ending cutscenes.
 * Delegates level completion and unlock persistence to SaveManager so there is one source of truth.
 */
class StoryProgressManagerImpl {
  private meta: StoryMeta;

  constructor() {
    this.meta = typeof window !== 'undefined' ? loadStoryMeta() : { openingSeen: {}, endingSeen: {} };
  }

  private persistMeta(): void {
    try {
      window.localStorage.setItem(STORY_META_KEY, JSON.stringify(this.meta));
    } catch {
      // Ignore storage quota or private browsing errors gracefully.
    }
  }

  public isLevelUnlocked(worldId: WorldId, levelId: number): boolean {
    if (worldId === 1 && levelId === 1) return true;
    return SaveManager.isLevelUnlocked(worldId, levelId);
  }

  public isLevelCompleted(worldId: WorldId, levelId: number): boolean {
    return Boolean(SaveManager.getLevelProgress(worldId, levelId)?.completed);
  }

  public getLevelProgress(worldId: WorldId, levelId: number): LevelProgress | null {
    return SaveManager.getLevelProgress(worldId, levelId);
  }

  public getNextLevel(worldId: WorldId, levelId: number): { worldId: WorldId; levelId: number } | null {
    const maxLvl = getLevelCountForWorld(worldId);
    if (levelId < maxLvl) {
      return { worldId, levelId: levelId + 1 };
    }
    if (worldId < 5) {
      return { worldId: (worldId + 1) as WorldId, levelId: 1 };
    }
    return null;
  }

  public getContinueTarget(): { worldId: WorldId; levelId: number } {
    const data = SaveManager.getData();
    if (this.isLevelUnlocked(data.lastWorld, data.lastLevel)) {
      return { worldId: data.lastWorld, levelId: data.lastLevel };
    }
    for (let w = 1 as WorldId; w <= 5; w = (w + 1) as WorldId) {
      const maxLvl = getLevelCountForWorld(w);
      for (let l = 1; l <= maxLvl; l++) {
        if (this.isLevelUnlocked(w, l) && !this.isLevelCompleted(w, l)) {
          return { worldId: w, levelId: l };
        }
      }
    }
    return { worldId: 1, levelId: 1 };
  }

  public recordLevelComplete(
    worldId: WorldId,
    levelId: number,
    stars: number,
    coins: number,
    score: number,
    timeSec: number,
    isBoss: boolean
  ): void {
    SaveManager.recordLevelComplete(worldId, levelId, stars, coins, score, timeSec, isBoss);
  }

  public markCutsceneSeen(worldId: WorldId, levelId: number, kind: 'opening' | 'ending'): void {
    const key = levelKey(worldId, levelId);
    if (kind === 'opening') {
      this.meta.openingSeen[key] = true;
      if (worldId === 1 && levelId === 1) {
        SaveManager.markIntroSeen();
      }
    } else {
      this.meta.endingSeen[key] = true;
    }
    this.persistMeta();
  }

  public hasSeenCutscene(worldId: WorldId, levelId: number, kind: 'opening' | 'ending'): boolean {
    const key = levelKey(worldId, levelId);
    return kind === 'opening' ? Boolean(this.meta.openingSeen[key]) : Boolean(this.meta.endingSeen[key]);
  }

  public getStoryStats(): StoryStats {
    const data = SaveManager.getData();
    let completedLevels = 0;
    for (let w = 1; w <= 6; w++) {
      const maxLvl = getLevelCountForWorld(w as WorldId);
      for (let l = 1; l <= maxLvl; l++) {
        if (data.progress[levelKey(w, l)]?.completed) {
          completedLevels++;
        }
      }
    }
    return {
      completedLevels,
      totalLevels: 53,
      starsCollected: data.starsCollected.length,
      totalStars: SaveManager.getTotalStars(),
      openingsWatched: Object.values(this.meta.openingSeen).filter(Boolean).length,
      endingsWatched: Object.values(this.meta.endingSeen).filter(Boolean).length,
    };
  }

  public reset(): void {
    this.meta = { openingSeen: {}, endingSeen: {} };
    this.persistMeta();
  }
}

export const StoryProgressManager = new StoryProgressManagerImpl();
