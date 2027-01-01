import {
  Play,
  Map,
  Settings,
  Award,
  RotateCcw,
  Film,
  Swords,
  Shield,
  Trophy,
  Gamepad2,
  Users,
  Sparkles,
  SlidersHorizontal,
  Box,
} from 'lucide-react';
import { buildIntroCutscene } from '../game/CutsceneManager.ts';
import type { Menu3DQuality } from '../game/three/MainMenu3DShowcase.tsx';
import { UIManager } from '../game/UIManager.ts';
import { FullscreenButton } from './FullscreenButton.tsx';
import type { HubTab } from './Part2HubModal.tsx';

const QUALITY_ORDER: Menu3DQuality[] = ['auto', 'high', 'low'];
const QUALITY_LABEL: Record<Menu3DQuality, string> = {
  auto: '3D Auto',
  high: '3D High',
  low: '3D Low',
};

export function MainMenuOverlay({
  quality,
  onChangeQuality,
  onOpenGlbImporter,
  onOpenSettings,
  onOpenCredits,
  onOpenHub,
}: {
  quality: Menu3DQuality;
  onChangeQuality: (next: Menu3DQuality) => void;
  onOpenGlbImporter: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onOpenHub: (tab: HubTab) => void;
}) {
  const cycleQuality = () => {
    const idx = QUALITY_ORDER.indexOf(quality);
    onChangeQuality(QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]);
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col justify-end sm:justify-center overflow-hidden"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.95rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.95rem, env(safe-area-inset-right))',
      }}
    >
      {/* Subtle left-side scrim on landscape/desktop & bottom scrim on portrait for crisp contrast without blur over WebGL */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:bg-[linear-gradient(90deg,rgba(5,12,20,0.88)_0%,rgba(6,15,25,0.68)_30%,rgba(6,15,25,0.14)_56%,rgba(5,12,20,0.08)_100%)] bg-[linear-gradient(180deg,rgba(5,12,20,0.28)_0%,rgba(5,12,20,0.08)_40%,rgba(5,12,20,0.86)_74%,rgba(5,12,20,0.95)_100%)]"
      />

      {/* Top-right compact utility actions: 3D Models importer + 3D Quality toggle + Fullscreen button */}
      <div
        className="pointer-events-auto fixed z-30 flex items-center gap-1.5 sm:gap-2"
        style={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
          right: 'max(0.85rem, env(safe-area-inset-right))',
        }}
      >
        <button
          onClick={onOpenGlbImporter}
          title="Import custom Bobo & Tung Tung .glb 3D models"
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-[#081926]/90 px-2.5 sm:px-3 text-xs font-semibold text-cyan-100 shadow-lg transition-colors hover:border-cyan-300/80 hover:text-white whitespace-nowrap shrink-0"
        >
          <Box className="h-3.5 w-3.5 text-cyan-300" />
          <span>3D Models</span>
        </button>
        <button
          onClick={cycleQuality}
          title="Switch 3D render quality"
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-500/40 bg-[#081522]/88 px-2.5 sm:px-3 text-xs font-semibold text-slate-200 shadow-lg transition-colors hover:border-amber-300/60 hover:text-amber-100 whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-teal-300" />
          <span>{QUALITY_LABEL[quality]}</span>
        </button>
        <FullscreenButton variant="menu" />
      </div>

      {/* Left-aligned editorial adventure menu leaving the right-center 3D showcase 100% unobstructed */}
      <div className="pointer-events-auto relative z-20 flex w-full sm:w-[clamp(276px,35vw,390px)] flex-col items-center sm:items-start gap-2.5 sm:gap-3.5 md:gap-4 sm:ml-2 md:ml-8 lg:ml-14 pb-1 sm:pb-0">
        {/* Regal dark-fantasy title lockup */}
        <header className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="h-px w-20 bg-gradient-to-r from-transparent via-amber-300/80 to-transparent sm:from-amber-300/80 sm:to-transparent mb-2 hidden sm:block" />
          <h1
            className="menu-title-shadow font-bold tracking-[0.14em] text-amber-200 leading-[0.95] select-none"
            style={{
              fontFamily: "'Cinzel', 'Fredoka', serif",
              fontSize: 'clamp(1.95rem, 6.2vh, 3.85rem)',
            }}
          >
            SUBBI
          </h1>
          <div
            className="menu-title-shadow mt-0.5 font-semibold tracking-[0.22em] text-slate-100 leading-none select-none"
            style={{
              fontFamily: "'Cinzel', 'Fredoka', serif",
              fontSize: 'clamp(1.05rem, 3.1vh, 1.9rem)',
            }}
          >
            ADVENTURE
          </div>
          <p className="mt-1.5 hidden sm:block text-xs text-slate-300/90 tracking-wide">
            Subhan &amp; Bobo · The Shadow Kingdom Quest
          </p>
        </header>

        {/* Primary Action Stack (consistent heights, clear hierarchy) */}
        <div className="flex w-full max-w-sm flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => UIManager.getController()?.startAdventure()}
              className="menu-btn-primary col-span-2 flex h-11 sm:h-12 cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-gradient-to-b from-emerald-700 via-emerald-800 to-teal-950 px-5 text-sm sm:text-base font-bold tracking-[0.1em] text-amber-100 whitespace-nowrap"
            >
              <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-amber-200 text-amber-200 shrink-0" />
              <span>PLAY</span>
            </button>

            <button
              onClick={() => UIManager.getController()?.continueAdventure()}
              className="menu-btn-secondary flex h-9 sm:h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-amber-700/90 to-stone-900/95 border-amber-400/50 px-3 text-xs sm:text-sm font-bold tracking-wider text-amber-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-200 shrink-0" />
              <span>CONTINUE</span>
            </button>

            <button
              onClick={() => UIManager.getController()?.openWorldMap()}
              className="menu-btn-secondary flex h-9 sm:h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0b1b2b]/92 px-3 text-xs sm:text-sm font-bold tracking-wider text-slate-100 whitespace-nowrap"
            >
              <Map className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-300 shrink-0" />
              <span>WORLDS</span>
            </button>
          </div>
        </div>

        {/* Hairline divider */}
        <div className="h-px w-full max-w-sm bg-slate-500/25 hidden sm:block" />

        {/* Neatly aligned 3-column collection & menu grid (equal size buttons, zero clutter) */}
        <nav
          aria-label="Game menu sections"
          className="grid w-full max-w-sm grid-cols-3 gap-1.5 sm:gap-2"
        >
          <button
            onClick={() => onOpenHub('heroes')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Users className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
            <span>Heroes</span>
          </button>

          <button
            onClick={() => onOpenHub('bobo')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
            <span>Bobo</span>
          </button>

          <button
            onClick={() => onOpenHub('bats')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Swords className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Bats</span>
          </button>

          <button
            onClick={() => onOpenHub('outfits')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Shield className="h-3.5 w-3.5 text-teal-300 shrink-0" />
            <span>Outfits</span>
          </button>

          <button
            onClick={() => onOpenHub('achievements')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0a1826]/88 px-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Achievements</span>
          </button>

          <button
            onClick={() => onOpenHub('minigames')}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Gamepad2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
            <span>Mini-Games</span>
          </button>

          <button
            onClick={() => UIManager.getController()?.playCutscene(buildIntroCutscene())}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Film className="h-3.5 w-3.5 text-amber-200 shrink-0" />
            <span>Intro</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5 text-slate-300 shrink-0" />
            <span>Settings</span>
          </button>

          <button
            onClick={onOpenCredits}
            className="menu-btn-secondary flex h-8 sm:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1826]/88 px-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Award className="h-3.5 w-3.5 text-sky-300 shrink-0" />
            <span>Credits</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
