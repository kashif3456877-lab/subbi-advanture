import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, type CutscenePayload, type WorldId } from './GameConfig.ts';
import { AudioManager } from './AudioManager.ts';
import {
  buildIntroCutscene,
  buildLevelEndingCutscene,
  buildLevelOpeningCutscene,
} from './CutsceneManager.ts';
import { DialogueManager } from './DialogueManager.ts';
import { StoryProgressManager } from './StoryProgressManager.ts';
import { UIManager } from './UIManager.ts';
import { VoiceManager } from './VoiceManager.ts';
import { BootScene } from './scenes/BootScene.ts';
import { CutsceneScene } from './scenes/CutsceneScene.ts';
import { GameOverScene } from './scenes/GameOverScene.ts';
import { GameplayScene } from './scenes/GameplayScene.ts';
import { MainMenuScene } from './scenes/MainMenuScene.ts';
import { PreloadScene } from './scenes/PreloadScene.ts';
import { VictoryScene } from './scenes/VictoryScene.ts';
import { WorldMapScene } from './scenes/WorldMapScene.ts';

export function createSubbiGame(container: HTMLElement): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#050811',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      expandParent: false,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 1680 },
        debug: false,
      },
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: true,
    },
    scene: [
      BootScene,
      PreloadScene,
      MainMenuScene,
      WorldMapScene,
      CutsceneScene,
      GameplayScene,
      GameOverScene,
      VictoryScene,
    ],
  });

  // Keep logical 1280x720 fully uncropped & properly proportioned across every desktop, tablet, and Android ratio
  const refreshViewport = () => {
    window.requestAnimationFrame(() => {
      if (game.isBooted) {
        game.scale.refresh();
        game.scale.updateBounds();
      }
    });
  };
  window.addEventListener('resize', refreshViewport);
  window.addEventListener('orientationchange', refreshViewport);
  window.visualViewport?.addEventListener('resize', refreshViewport);
  document.addEventListener('fullscreenchange', refreshViewport);
  document.addEventListener('webkitfullscreenchange', refreshViewport as EventListener);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    window.removeEventListener('resize', refreshViewport);
    window.removeEventListener('orientationchange', refreshViewport);
    window.visualViewport?.removeEventListener('resize', refreshViewport);
    document.removeEventListener('fullscreenchange', refreshViewport);
    document.removeEventListener('webkitfullscreenchange', refreshViewport as EventListener);
  });

  const stopActiveScenes = (except?: string) => {
    const active = game.scene.getScenes(true);
    for (const s of active) {
      if (s.scene.key !== except) {
        game.scene.stop(s.scene.key);
      }
    }
  };

  const startCutscene = (payload: CutscenePayload) => {
    AudioManager.unlock();
    VoiceManager.stop();
    stopActiveScenes();
    game.scene.start('CutsceneScene', { payload });
  };

  const startLevel = (worldId: WorldId, levelId: number, skipOpening = false) => {
    AudioManager.unlock();
    if (!skipOpening) {
      startCutscene(buildLevelOpeningCutscene(worldId, levelId));
      return;
    }
    stopActiveScenes();
    game.scene.start('GameplayScene', { worldId, levelId, showIntroBanner: true });
  };

  UIManager.registerController({
    startAdventure: () => {
      AudioManager.unlock();
      AudioManager.playSfx('button');
      startCutscene(buildIntroCutscene());
    },
    continueAdventure: () => {
      AudioManager.unlock();
      AudioManager.playSfx('button');
      const target = StoryProgressManager.getContinueTarget();
      startLevel(target.worldId, target.levelId, false);
    },
    openWorldMap: () => {
      AudioManager.unlock();
      VoiceManager.stop();
      AudioManager.playSfx('button');
      stopActiveScenes();
      game.scene.start('WorldMapScene');
    },
    goMainMenu: () => {
      AudioManager.unlock();
      VoiceManager.stop();
      AudioManager.playSfx('button');
      DialogueManager.clear();
      UIManager.clearTouchState();
      stopActiveScenes();
      game.scene.start('MainMenuScene');
    },
    startLevel,
    playCutscene: startCutscene,
    advanceCutscene: () => {
      const scene = game.scene.getScene('CutsceneScene') as CutsceneScene | null;
      scene?.advanceStep();
    },
    skipCutscene: () => {
      const scene = game.scene.getScene('CutsceneScene') as CutsceneScene | null;
      scene?.skipCutscene();
    },
    toggleCutscenePause: () => {
      const scene = game.scene.getScene('CutsceneScene') as CutsceneScene | null;
      scene?.togglePause();
    },
    toggleCutsceneAutoAdvance: () => {
      const scene = game.scene.getScene('CutsceneScene') as CutsceneScene | null;
      scene?.toggleAutoAdvance();
    },
    watchLevelCutscene: (worldId: WorldId, levelId: number, kind: 'opening' | 'ending') => {
      AudioManager.unlock();
      AudioManager.playSfx('button');
      if (kind === 'opening') {
        startCutscene(buildLevelOpeningCutscene(worldId, levelId));
      } else {
        startCutscene(buildLevelEndingCutscene(worldId, levelId));
      }
    },
    togglePause: () => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      if (!scene || !game.scene.isActive('GameplayScene')) return;
      AudioManager.playSfx('button');
      const paused = UIManager.getSnapshot().screen === 'PAUSED';
      scene.setPaused(!paused);
    },
    resumeGame: () => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      if (!scene) return;
      AudioManager.playSfx('button');
      scene.setPaused(false);
    },
    restartLevel: () => {
      AudioManager.unlock();
      AudioManager.playSfx('button');
      const snap = UIManager.getSnapshot();
      stopActiveScenes();
      game.scene.start('GameplayScene', { worldId: snap.worldId, levelId: snap.levelId });
    },
    nextLevel: () => {
      AudioManager.unlock();
      AudioManager.playSfx('button');
      const snap = UIManager.getSnapshot();
      const next = StoryProgressManager.getNextLevel(snap.worldId, snap.levelId);
      if (next) {
        startLevel(next.worldId, next.levelId, false);
      } else {
        stopActiveScenes();
        game.scene.start('VictoryScene');
      }
    },
    dismissDialogue: () => {
      AudioManager.playSfx('button');
      DialogueManager.clear();
    },
    setTouchInput: (patch) => {
      AudioManager.unlock();
      Object.assign(UIManager.touchState, patch);
    },
    triggerTouchJump: () => {
      AudioManager.unlock();
      UIManager.touchState.jumpPressed = true;
      UIManager.touchState.jumpHeld = true;
    },
    triggerTouchAttack: () => {
      AudioManager.unlock();
      UIManager.touchState.attackPressed = true;
    },
    triggerTouchDodge: () => {
      AudioManager.unlock();
      UIManager.touchState.dodgePressed = true;
    },
    triggerBoboChat: () => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      scene?.triggerBoboChat();
    },
    setPhotoMode: (enabled) => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      scene?.setPhotoMode(enabled);
    },
    adjustPhotoCamera: (dx, dy, zoom, pose, showLabel) => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      scene?.adjustPhotoCamera(dx, dy, zoom, pose, showLabel);
    },
    capturePhoto: () => {
      const scene = game.scene.getScene('GameplayScene') as GameplayScene | null;
      return scene?.capturePhoto() ?? null;
    },
  });

  return game;
}
