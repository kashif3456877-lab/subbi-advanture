import type { CutscenePayload, HudSnapshot, InputState, ScreenMode, WorldId } from './GameConfig.ts';
import { PHYSICS } from './GameConfig.ts';

type SnapshotListener = (snap: HudSnapshot) => void;

export interface GameController {
  startAdventure: () => void;
  continueAdventure: () => void;
  openWorldMap: () => void;
  goMainMenu: () => void;
  startLevel: (worldId: WorldId, levelId: number, skipOpening?: boolean) => void;
  playCutscene: (payload: CutscenePayload) => void;
  advanceCutscene: () => void;
  skipCutscene: () => void;
  toggleCutscenePause: () => void;
  toggleCutsceneAutoAdvance: () => void;
  watchLevelCutscene: (worldId: WorldId, levelId: number, kind: 'opening' | 'ending') => void;
  togglePause: () => void;
  resumeGame: () => void;
  restartLevel: () => void;
  nextLevel: () => void;
  dismissDialogue: () => void;
  setTouchInput: (
    patch: Partial<
      Pick<InputState, 'left' | 'right' | 'crouchHeld' | 'moveX' | 'moveY' | 'jumpHeld' | 'runHeld'>
    >
  ) => void;
  triggerTouchJump: () => void;
  triggerTouchAttack: () => void;
  triggerTouchDodge: () => void;
  triggerBoboChat: () => void;
  setPhotoMode: (enabled: boolean) => void;
  adjustPhotoCamera: (dx: number, dy: number, zoom: number, pose: 'idle' | 'celebrate' | 'attack' | 'talk', showLabel: boolean) => void;
  capturePhoto: () => string | null;
}

class UIManagerImpl {
  private snapshot: HudSnapshot = {
    screen: 'BOOT',
    worldId: 1,
    levelId: 1,
    worldName: 'Sabz Wadi',
    levelName: 'Naya Safar',
    coins: 0,
    score: 0,
    totalLevelCoins: 0,
    lives: PHYSICS.INITIAL_LIVES,
    health: PHYSICS.MAX_HEALTH,
    maxHealth: PHYSICS.MAX_HEALTH,
    timeSec: 0,
    activePowerUps: { starSec: 0, speedSec: 0, doubleCoinSec: 0 },
    boss: null,
    dialogue: null,
    cutscene: null,
    levelComplete: null,
    gameOverInfo: null,
    isTouchDevice:
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0),
    preloadProgress: 0,
    npcPrompt: null,
    achievementToast: null,
    photoMode: false,
    isUnderwater: false,
  };

  private listeners = new Set<SnapshotListener>();
  private controller: GameController | null = null;

  public touchState: InputState = {
    left: false,
    right: false,
    crouchHeld: false,
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    jumpPressed: false,
    attackPressed: false,
    dodgePressed: false,
    runHeld: false,
  };

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  public getSnapshot(): HudSnapshot {
    return this.snapshot;
  }

  public update(patch: Partial<HudSnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
    };
    this.listeners.forEach((fn) => fn(this.snapshot));
  }

  public setScreen(screen: ScreenMode): void {
    this.update({ screen });
  }

  public registerController(controller: GameController): void {
    this.controller = controller;
  }

  public getController(): GameController | null {
    return this.controller;
  }

  public clearTouchState(): void {
    this.touchState.left = false;
    this.touchState.right = false;
    this.touchState.crouchHeld = false;
    this.touchState.moveX = 0;
    this.touchState.moveY = 0;
    this.touchState.jumpHeld = false;
    this.touchState.jumpPressed = false;
    this.touchState.attackPressed = false;
    this.touchState.dodgePressed = false;
    this.touchState.runHeld = false;
  }

  public consumeTouchEdges(): { jumpPressed: boolean; attackPressed: boolean; dodgePressed: boolean } {
    const res = {
      jumpPressed: this.touchState.jumpPressed,
      attackPressed: this.touchState.attackPressed,
      dodgePressed: Boolean(this.touchState.dodgePressed),
    };
    this.touchState.jumpPressed = false;
    this.touchState.attackPressed = false;
    this.touchState.dodgePressed = false;
    return res;
  }
}

export const UIManager = new UIManagerImpl();
