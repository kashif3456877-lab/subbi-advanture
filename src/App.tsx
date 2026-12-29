import { useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';
import type { HudSnapshot } from './game/GameConfig.ts';
import { AudioManager } from './game/AudioManager.ts';
import { createSubbiGame } from './game/createGame.ts';
import { DialogueManager } from './game/DialogueManager.ts';
import { SaveManager } from './game/SaveManager.ts';
import { UIManager } from './game/UIManager.ts';
import { CutsceneOverlay } from './components/CutsceneOverlay.tsx';
import { GameHUD } from './components/GameHUD.tsx';
import {
  CreditsModal,
  GameOverModal,
  LevelCompleteModal,
  PauseModal,
  SettingsModal,
  VictoryOverlay,
} from './components/GameModals.tsx';
import { MainMenuOverlay } from './components/MainMenuOverlay.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import { WorldMapOverlay } from './components/WorldMapOverlay.tsx';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(() => UIManager.getSnapshot());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [, setSettingsTick] = useState(0);

  useEffect(() => {
    const unsubHud = UIManager.subscribe(setSnap);
    const unsubDialogue = DialogueManager.subscribe((dialogue) => {
      UIManager.update({ dialogue });
    });

    if (containerRef.current && !gameRef.current) {
      gameRef.current = createSubbiGame(containerRef.current);
    }

    const unlockAudio = () => {
      AudioManager.unlock();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      unsubHud();
      unsubDialogue();
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const touchSetting = SaveManager.getSettings().showTouchControls;
  const shouldShowTouch =
    snap.screen === 'PLAYING' &&
    (touchSetting === 'always' || (touchSetting === 'auto' && snap.isTouchDevice));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#163a5f] select-none">
      {/* Phaser 3 Canvas Host */}
      <div ref={containerRef} className="h-full w-full" />

      {/* UI Overlays layered cleanly over the canvas */}
      {snap.screen === 'PRELOAD' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-sky-600 via-sky-700 to-indigo-900 text-white">
          <div className="font-display menu-title-shadow animate-float-slow text-5xl sm:text-6xl font-bold tracking-wide text-amber-300">
            SUBBI ADVENTURE
          </div>
          <div className="mt-2 font-display text-sm sm:text-base font-bold tracking-widest uppercase text-sky-100/90">
            Safar Tayar Ho Raha Hai...
          </div>
          <div className="mt-5 h-4 w-72 overflow-hidden rounded-full border-3 border-slate-900 bg-slate-900/60 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-emerald-400 transition-all duration-150"
              style={{ width: `${Math.round(snap.preloadProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {snap.screen === 'MAIN_MENU' && (
        <MainMenuOverlay
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenCredits={() => setCreditsOpen(true)}
        />
      )}

      {snap.screen === 'WORLD_MAP' && <WorldMapOverlay />}

      {snap.screen === 'CUTSCENE' && snap.cutscene && (
        <CutsceneOverlay
          step={snap.cutscene.step}
          stepIndex={snap.cutscene.stepIndex}
          totalSteps={snap.cutscene.totalSteps}
          paused={snap.cutscene.paused}
          autoAdvance={snap.cutscene.autoAdvance}
        />
      )}

      {(snap.screen === 'PLAYING' || snap.screen === 'PAUSED') && (
        <GameHUD
          snap={snap}
          showDesktopHints={snap.screen === 'PLAYING' && !shouldShowTouch}
        />
      )}

      {shouldShowTouch && <TouchControls />}

      {snap.screen === 'PAUSED' && !settingsOpen && (
        <PauseModal onOpenSettings={() => setSettingsOpen(true)} />
      )}

      {snap.screen === 'LEVEL_COMPLETE' && snap.levelComplete && (
        <LevelCompleteModal info={snap.levelComplete} />
      )}

      {snap.screen === 'GAME_OVER' && snap.gameOverInfo && (
        <GameOverModal info={snap.gameOverInfo} />
      )}

      {snap.screen === 'VICTORY' && <VictoryOverlay />}

      {settingsOpen && (
        <SettingsModal
          onClose={() => {
            setSettingsTick((t) => t + 1);
            setSettingsOpen(false);
          }}
        />
      )}
      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
    </div>
  );
}
