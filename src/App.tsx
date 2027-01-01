import { useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';
import type { HudSnapshot } from './game/GameConfig.ts';
import { AudioManager } from './game/AudioManager.ts';
import { createSubbiGame } from './game/createGame.ts';
import { DialogueManager } from './game/DialogueManager.ts';
import { FullscreenManager } from './game/FullscreenManager.ts';
import { ProgressionManager } from './game/ProgressionManager.ts';
import { SaveManager } from './game/SaveManager.ts';
import { UIManager } from './game/UIManager.ts';
import { CutsceneOverlay } from './components/CutsceneOverlay.tsx';
import { useFullscreenState } from './components/FullscreenButton.tsx';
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
import { Part2HubModal, type HubTab } from './components/Part2HubModal.tsx';
import { PhotoModeOverlay } from './components/PhotoModeOverlay.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import { WorldMapOverlay } from './components/WorldMapOverlay.tsx';
import { MainMenu3DShowcase, type Menu3DQuality } from './game/three/MainMenu3DShowcase.tsx';
import { CustomGlbImporterModal } from './components/CustomGlbImporterModal.tsx';

const MENU_3D_QUALITY_KEY = 'subbi_menu_3d_quality_v1';

function loadMenu3DQuality(): Menu3DQuality {
  try {
    const raw = localStorage.getItem(MENU_3D_QUALITY_KEY);
    if (raw === 'high' || raw === 'low' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function getAmbientBackdropUrl(snap: HudSnapshot): string {
  if (snap.screen === 'MAIN_MENU' || snap.screen === 'PRELOAD' || snap.screen === 'VICTORY') {
    return '/src/assets/images/bg_dark_village_menu_1798628561305.jpg';
  }
  if (snap.screen === 'CUTSCENE' && snap.cutscene) {
    const step = snap.cutscene.step;
    if (step.id === 'w1l1_o4' || (step.animation === 'villain_reveal' && step.backdrop === 'dark_kingdom')) {
      return '/src/assets/images/cutscene_shadow_attack_1798634516416.jpg';
    }
    if (step.backdrop === 'dark_kingdom' || step.backdrop === 'world_4') {
      return '/src/assets/images/bg_dark_castle_1798567224663.jpg';
    }
    if (step.backdrop === 'world_2') return '/src/assets/images/bg_golden_desert_1798567225261.jpg';
    if (step.backdrop === 'world_3') return '/src/assets/images/bg_frozen_mountain_1798567225105.jpg';
    if (step.backdrop === 'world_5') return '/src/assets/images/bg_shadow_kingdom_1798625903629.jpg';
    if (step.backdrop === 'world_6') return '/src/assets/images/bg_dark_sitara_jheel_1798628563556.jpg';
    return '/src/assets/images/bg_dark_green_village_1798628561729.jpg';
  }
  switch (snap.worldId) {
    case 2:
      return '/src/assets/images/bg_golden_desert_1798567225261.jpg';
    case 3:
      return '/src/assets/images/bg_frozen_mountain_1798567225105.jpg';
    case 4:
      return '/src/assets/images/bg_volcano_world_1798569005417.jpg';
    case 5:
      return '/src/assets/images/bg_shadow_kingdom_1798625903629.jpg';
    case 6:
      return '/src/assets/images/bg_dark_sitara_jheel_1798628563556.jpg';
    default:
      return '/src/assets/images/bg_dark_green_village_1798628561729.jpg';
  }
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(() => UIManager.getSnapshot());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [hubTab, setHubTab] = useState<HubTab | null>(null);
  const [glbImporterOpen, setGlbImporterOpen] = useState(false);
  const [menu3DQuality, setMenu3DQuality] = useState<Menu3DQuality>(() => loadMenu3DQuality());
  const [, setSettingsTick] = useState(0);
  const fsState = useFullscreenState();

  const handleQualityChange = (next: Menu3DQuality) => {
    setMenu3DQuality(next);
    try {
      localStorage.setItem(MENU_3D_QUALITY_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    FullscreenManager.init();
    const unsubHud = UIManager.subscribe(setSnap);
    const unsubDialogue = DialogueManager.subscribe((dialogue) => {
      UIManager.update({ dialogue });
    });
    const unsubToast = ProgressionManager.subscribeToast((achievementToast) => {
      UIManager.update({ achievementToast });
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
      unsubToast();
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const touchSetting = SaveManager.getSettings().showTouchControls;
  const shouldShowTouch =
    snap.screen === 'PLAYING' &&
    !snap.photoMode &&
    (touchSetting === 'always' || (touchSetting === 'auto' && snap.isTouchDevice));

  const openPhotoMode = () => {
    AudioManager.playSfx('button');
    UIManager.getController()?.setPhotoMode(true);
  };

  const closePhotoMode = () => {
    AudioManager.playSfx('button');
    UIManager.getController()?.setPhotoMode(false);
  };

  const ambientBgUrl = getAmbientBackdropUrl(snap);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050811] select-none">
      {/* Seamless atmospheric edge extension: removes harsh black bars on ultrawide, 20:9, and 4:3 displays without cropping or stretching gameplay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src={ambientBgUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full scale-110 object-cover opacity-55 blur-2xl transition-all duration-500"
          draggable={false}
        />
        <div className="absolute inset-0 bg-[#050811]/55" />
      </div>

      {/* Phaser 3 Canvas Host (exact 1280x720 proportional FIT, zero cropping or stretching). Hidden visually while real-time 3D Main Menu is active */}
      <div
        ref={containerRef}
        className={`relative z-10 h-full w-full ${
          snap.screen === 'MAIN_MENU' ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      />

      {/* Genuine real-time Three.js 3D Main Menu Showcase (mounts exclusively on MAIN_MENU, disposes on exit) */}
      {snap.screen === 'MAIN_MENU' && (
        <div className="absolute inset-0 z-10">
          <MainMenu3DShowcase quality={menu3DQuality} paused={glbImporterOpen} />
        </div>
      )}

      {snap.screen === 'PRELOAD' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-[#0b1524] via-[#0e1f2d] to-[#050811] text-white">
          <div className="font-display menu-title-shadow animate-float-slow text-4xl sm:text-6xl font-bold tracking-wide text-amber-200 text-center px-4">
            SUBBI ADVENTURE
          </div>
          <div className="mt-2 font-display text-xs sm:text-base font-bold tracking-widest uppercase text-slate-300">
            Safar Tayar Ho Raha Hai...
          </div>
          <div className="mt-5 h-3.5 w-64 sm:w-72 overflow-hidden rounded-full border-2 border-slate-700 bg-slate-950/80 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-300 to-teal-400 transition-all duration-150"
              style={{ width: `${Math.round(snap.preloadProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 z-20">
        {snap.screen === 'MAIN_MENU' && (
          <MainMenuOverlay
            quality={menu3DQuality}
            onChangeQuality={handleQualityChange}
            onOpenGlbImporter={() => setGlbImporterOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenCredits={() => setCreditsOpen(true)}
            onOpenHub={(tab) => setHubTab(tab)}
          />
        )}

        {snap.screen === 'WORLD_MAP' && (
          <WorldMapOverlay onOpenHub={(tab) => setHubTab(tab)} />
        )}

        {snap.screen === 'CUTSCENE' && snap.cutscene && (
          <CutsceneOverlay
            step={snap.cutscene.step}
            stepIndex={snap.cutscene.stepIndex}
            totalSteps={snap.cutscene.totalSteps}
            paused={snap.cutscene.paused}
            autoAdvance={snap.cutscene.autoAdvance}
          />
        )}

        {(snap.screen === 'PLAYING' || snap.screen === 'PAUSED') && !snap.photoMode && (
          <GameHUD
            snap={snap}
            showDesktopHints={snap.screen === 'PLAYING' && !shouldShowTouch}
            onOpenPhoto={openPhotoMode}
            onOpenHub={(tab) => setHubTab(tab)}
          />
        )}

        {snap.photoMode && <PhotoModeOverlay onClose={closePhotoMode} />}

        {shouldShowTouch && <TouchControls />}

        {snap.screen === 'PAUSED' && !settingsOpen && !snap.photoMode && (
          <PauseModal
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPhoto={openPhotoMode}
          />
        )}

        {snap.screen === 'LEVEL_COMPLETE' && snap.levelComplete && (
          <LevelCompleteModal info={snap.levelComplete} />
        )}

        {snap.screen === 'GAME_OVER' && snap.gameOverInfo && (
          <GameOverModal info={snap.gameOverInfo} />
        )}

        {snap.screen === 'VICTORY' && <VictoryOverlay />}

        {hubTab && (
          <Part2HubModal
            initialTab={hubTab}
            onClose={() => {
              setHubTab(null);
              setSettingsTick((t) => t + 1);
            }}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            onClose={() => {
              setSettingsTick((t) => t + 1);
              setSettingsOpen(false);
            }}
          />
        )}
        {glbImporterOpen && (
          <CustomGlbImporterModal onClose={() => setGlbImporterOpen(false)} />
        )}
        {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
      </div>

      {/* Honest non-blocking fullscreen status notice when unsupported or rejected */}
      {fsState.notice && (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl border border-amber-400/50 bg-slate-950/92 px-4 py-2 text-center text-xs sm:text-sm font-bold text-amber-100 shadow-2xl backdrop-blur-md"
        >
          {fsState.notice}
        </div>
      )}
    </div>
  );
}
