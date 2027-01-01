import type { CutsceneStep } from '../GameConfig.ts';

export interface LevelStoryScript {
  opening: CutsceneStep[];
  ending: CutsceneStep[];
  openingMusic: 'cutscene' | 'suspense' | 'victory' | 'boss';
  endingMusic: 'cutscene' | 'suspense' | 'victory' | 'boss';
}

export type WorldStoryMap = Record<1 | 2 | 3 | 4 | 5, LevelStoryScript>;
