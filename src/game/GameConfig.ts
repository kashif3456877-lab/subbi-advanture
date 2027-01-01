export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const TILE_SIZE = 64;

export const PHYSICS = {
  GRAVITY: 1520,
  FALL_GRAVITY_BONUS: 880,
  APEX_THRESHOLD: 95,
  APEX_GRAVITY_SCALE: 0.78,
  PLAYER_SPEED: 325,
  PLAYER_RUN_SPEED: 450,
  PLAYER_ACCEL: 2950,
  PLAYER_AIR_ACCEL: 2150,
  PLAYER_TURN_BOOST: 1.55,
  PLAYER_DRAG: 2700,
  PLAYER_ICE_ACCEL: 1020,
  PLAYER_ICE_DRAG: 380,
  JUMP_VELOCITY: -715,
  JUMP_CUT_MULTIPLIER: 0.42,
  BOUNCE_VELOCITY: -610,
  SPRING_VELOCITY: -930,
  MAX_FALL_SPEED: 980,
  COYOTE_TIME_MS: 140,
  JUMP_BUFFER_MS: 150,
  ATTACK_DURATION_MS: 225,
  ATTACK_COOLDOWN_MS: 300,
  INVULN_DURATION_MS: 1450,
  MAX_HEALTH: 4,
  INITIAL_LIVES: 3,
} as const;

export type ScreenMode =
  | 'BOOT'
  | 'PRELOAD'
  | 'MAIN_MENU'
  | 'WORLD_MAP'
  | 'CUTSCENE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export type WorldId = 1 | 2 | 3 | 4 | 5 | 6;

export const MAIN_LEVELS_PER_WORLD = 10;
export const SECRET_LEVELS_COUNT = 3;

export function getLevelCountForWorld(worldId: WorldId): number {
  return worldId === 6 ? SECRET_LEVELS_COUNT : MAIN_LEVELS_PER_WORLD;
}

export type DifficultyMode = 'easy' | 'normal' | 'hard';

export type BatId =
  | 'classic'
  | 'magic'
  | 'fire'
  | 'ice'
  | 'shadow'
  | 'champion'
  | 'secret';

export type HeroId = 'subbi' | 'tung_tung';

export type BoboWingStyle = 'classic' | 'emerald' | 'starlight' | 'amethyst';
export type BoboAccessory = 'star_pin' | 'moon_tiara' | 'flower_crown' | 'crystal_bow';
export type BoboAuraStyle = 'cyan' | 'gold' | 'violet' | 'aurora';

export type OutfitId = 'default' | 'emerald' | 'gold' | 'aqua' | 'violet' | 'crimson' | 'starlight';

export type EnemyKind = 'walker' | 'jumper' | 'flyer' | 'armored';

export type BossKind = 'grum' | 'sand_monster' | 'ice_beast' | 'fire_dragon' | 'shadow_king' | 'star_guardian';

export type PowerUpKind = 'star' | 'speed' | 'heart' | 'double_coin';

export type SpeakerId = 'narrator' | 'subbi' | 'bobo' | 'shadow_king' | 'npc';

export type BoboMood =
  | 'idle'
  | 'happy'
  | 'excited'
  | 'talk'
  | 'worried'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'scared'
  | 'curious';

export type LanguageCode = 'hi' | 'en' | 'es';

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  subtitlesEnabled: boolean;
  showTouchControls: 'auto' | 'always' | 'off';
  language: LanguageCode;
  neuralVoiceEnabled?: boolean;
}

export interface LevelProgress {
  completed: boolean;
  stars: number;
  bestCoins: number;
  bestScore: number;
  bestTimeSec: number | null;
}

export interface SaveData {
  version: number;
  introSeen: boolean;
  unlockedWorld: number;
  unlockedLevels: Record<string, boolean>;
  progress: Record<string, LevelProgress>;
  totalCoins: number;
  highScore: number;
  starsCollected: number[];
  lastWorld: WorldId;
  lastLevel: number;
  settings: GameSettings;
}

export type AttackType = 'normal' | 'fast' | 'overhead' | 'spin';

export interface DialogueMessage {
  id: string;
  speaker: SpeakerId;
  /** Roman Urdu subtitle displayed on screen */
  text: string;
  /** Hindi Devanagari text spoken by VoiceManager */
  voiceText?: string;
  audioUrl?: string;
  mood?: BoboMood;
  autoDismissMs?: number;
}

export type CutsceneAnimation =
  | 'peaceful'
  | 'something_wrong'
  | 'mystery_window'
  | 'villain_reveal'
  | 'hero_sleep'
  | 'hero_wake'
  | 'hero_resolve'
  | 'title_transition'
  | 'playing'
  | 'darken'
  | 'steal_stars'
  | 'heroes_resolve'
  | 'world_intro'
  | 'boss_victory'
  | 'restore_stars'
  | 'celebrate'
  | 'funny_bobo_snack'
  | 'temple_glow'
  | 'treasure_chest'
  | 'clue_map'
  | 'storm_swirl'
  | 'frozen_lake'
  | 'lava_bridge'
  | 'dark_gate'
  | 'shadow_army'
  | 'star_shrine'
  | 'boss_silhouette'
  | 'hero_bat_ready';

export interface CutsceneStep {
  id: string;
  /** Roman Urdu scene title / heading */
  title?: string;
  /** Hindi Devanagari text spoken by VoiceManager */
  voiceText?: string;
  /** Optional recorded Hindi audio clip URL */
  audioUrl?: string;
  backdrop:
    | 'happy_kingdom'
    | 'dark_kingdom'
    | 'world_1'
    | 'world_2'
    | 'world_3'
    | 'world_4'
    | 'world_5'
    | 'world_6'
    | 'victory_kingdom';
  speaker: SpeakerId;
  text: string;
  mood?: BoboMood;
  music?: 'cutscene' | 'suspense' | 'victory' | 'boss';
  camera?:
    | 'wide_establish'
    | 'slow_pan_right'
    | 'slow_pan_left'
    | 'zoom_in'
    | 'dramatic_pullback'
    | 'hero_closeup'
    | 'villain_shake'
    | 'boss_reveal'
    | 'victory_orbit';
  /** Optional Roman Urdu objective banner shown on opening cutscene climax */
  objective?: string;
  /** Optional Roman Urdu discovery/clue banner shown on ending cutscenes */
  discovery?: string;
  /** Optional duration override in ms */
  durationMs?: number;
  titleCard?: {
    title: string;
    subtitle: string;
  };
  animation: CutsceneAnimation;
}

export interface LevelCompletePayload {
  worldId: WorldId;
  levelId: number;
  stars: number;
  coins: number;
  totalLevelCoins: number;
  score: number;
  timeSec: number;
  isBoss: boolean;
  hasNext: boolean;
}

export interface CutscenePayload {
  id: string;
  kind?: 'opening' | 'ending' | 'intro' | 'victory';
  steps: CutsceneStep[];
  nextAction: 'start_level' | 'level_complete' | 'world_map' | 'victory_credits' | 'main_menu';
  worldId?: WorldId;
  levelId?: number;
  levelCompleteInfo?: LevelCompletePayload;
  musicTheme: 'cutscene' | 'suspense' | 'victory' | 'boss';
}

export interface HudSnapshot {
  screen: ScreenMode;
  worldId: WorldId;
  levelId: number;
  worldName: string;
  levelName: string;
  coins: number;
  score: number;
  totalLevelCoins: number;
  lives: number;
  health: number;
  maxHealth: number;
  timeSec: number;
  activePowerUps: {
    starSec: number;
    speedSec: number;
    doubleCoinSec: number;
  };
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
  } | null;
  dialogue: DialogueMessage | null;
  cutscene: {
    id: string;
    kind: 'opening' | 'ending' | 'intro' | 'victory';
    stepIndex: number;
    totalSteps: number;
    step: CutsceneStep;
    paused: boolean;
    autoAdvance: boolean;
    worldId?: WorldId;
    levelId?: number;
  } | null;
  levelComplete: LevelCompletePayload | null;
  gameOverInfo: {
    worldId: WorldId;
    levelId: number;
    coins: number;
    score: number;
  } | null;
  isTouchDevice: boolean;
  preloadProgress: number;
  npcPrompt: {
    id: string;
    name: string;
    role: 'shop' | 'guide';
    greeting: string;
  } | null;
  achievementToast: {
    id: string;
    title: string;
    rewardText: string;
  } | null;
  photoMode: boolean;
  isUnderwater: boolean;
  canTalkBobo?: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  crouchHeld?: boolean;
  /** Analog horizontal movement (-1 to 1) from mobile virtual joystick */
  moveX?: number;
  /** Analog vertical movement (-1 to 1) from mobile virtual joystick */
  moveY?: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  dodgePressed?: boolean;
  runHeld: boolean;
}
