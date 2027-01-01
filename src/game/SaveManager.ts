import type { GameSettings, LevelProgress, SaveData, WorldId } from './GameConfig.ts';

const SAVE_KEY = 'subhan_adventure_save_v1';

export function levelKey(worldId: number, levelId: number): string {
  return `${worldId}-${levelId}`;
}

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    introSeen: false,
    unlockedWorld: 1,
    unlockedLevels: {
      '1-1': true,
    },
    progress: {},
    totalCoins: 0,
    highScore: 0,
    starsCollected: [],
    lastWorld: 1,
    lastLevel: 1,
    settings: {
      musicVolume: 0.46,
      sfxVolume: 0.74,
      voiceVolume: 0.92,
      subtitlesEnabled: true,
      showTouchControls: 'auto',
      language: 'hi',
      neuralVoiceEnabled: true,
    },
  };
}

class SaveManagerImpl {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        unlockedLevels: {
          ...def.unlockedLevels,
          ...(parsed.unlockedLevels ?? {}),
        },
        progress: parsed.progress ?? {},
        starsCollected: Array.isArray(parsed.starsCollected) ? parsed.starsCollected : [],
        settings: {
          ...def.settings,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private browsing errors gracefully.
    }
  }

  public getData(): SaveData {
    return this.data;
  }

  public getSettings(): GameSettings {
    return this.data.settings;
  }

  public updateSettings(patch: Partial<GameSettings>): GameSettings {
    this.data.settings = {
      ...this.data.settings,
      ...patch,
    };
    this.save();
    return this.data.settings;
  }

  public markIntroSeen(): void {
    this.data.introSeen = true;
    this.save();
  }

  public setLastPlayed(worldId: WorldId, levelId: number): void {
    this.data.lastWorld = worldId;
    this.data.lastLevel = levelId;
    this.save();
  }

  public isLevelUnlocked(worldId: number, levelId: number): boolean {
    if (worldId === 1 && levelId === 1) return true;
    return Boolean(this.data.unlockedLevels[levelKey(worldId, levelId)]);
  }

  public getLevelProgress(worldId: number, levelId: number): LevelProgress | null {
    return this.data.progress[levelKey(worldId, levelId)] ?? null;
  }

  public getTotalStars(): number {
    return Object.values(this.data.progress).reduce((sum, p) => sum + (p.stars ?? 0), 0);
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
    const key = levelKey(worldId, levelId);
    const prev = this.data.progress[key];
    const nextCoins = Math.max(prev?.bestCoins ?? 0, coins);
    const addedCoins = coins - (prev?.bestCoins ?? 0);
    if (addedCoins > 0) {
      this.data.totalCoins += addedCoins;
    }
    this.data.highScore = Math.max(this.data.highScore ?? 0, score);

    this.data.progress[key] = {
      completed: true,
      stars: Math.max(prev?.stars ?? 0, stars),
      bestCoins: nextCoins,
      bestScore: Math.max(prev?.bestScore ?? 0, score),
      bestTimeSec:
        prev?.bestTimeSec != null ? Math.min(prev.bestTimeSec, timeSec) : timeSec,
    };

    if (isBoss && !this.data.starsCollected.includes(worldId)) {
      this.data.starsCollected.push(worldId);
      this.data.starsCollected.sort((a, b) => a - b);
    }

    const maxLvl = worldId === 6 ? 3 : 10;
    if (levelId < maxLvl) {
      this.data.unlockedLevels[levelKey(worldId, levelId + 1)] = true;
      this.data.lastWorld = worldId;
      this.data.lastLevel = levelId + 1;
    } else if (worldId < 5) {
      const nextWorld = (worldId + 1) as WorldId;
      this.data.unlockedWorld = Math.max(this.data.unlockedWorld, nextWorld);
      this.data.unlockedLevels[levelKey(nextWorld, 1)] = true;
      this.data.lastWorld = nextWorld;
      this.data.lastLevel = 1;
    }

    if ((worldId === 1 && isBoss) || this.getTotalStars() >= 6) {
      this.data.unlockedLevels[levelKey(6, 1)] = true;
    }

    this.save();
  }

  public hasSaveProgress(): boolean {
    return this.data.introSeen || Object.keys(this.data.progress).length > 0;
  }

  public resetProgress(): void {
    const currentSettings = this.data.settings;
    this.data = createDefaultSave();
    this.data.settings = currentSettings;
    this.save();
  }
}

export const SaveManager = new SaveManagerImpl();
