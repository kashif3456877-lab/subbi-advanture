import { useEffect, useState } from 'react';
import { Heart, Pause, Coins, X, Zap, Star, Sparkles, Trophy, Camera, Award, Store, MessageCircle } from 'lucide-react';
import type { HudSnapshot } from '../game/GameConfig.ts';
import { SaveManager } from '../game/SaveManager.ts';
import { UIManager } from '../game/UIManager.ts';
import { VoiceManager } from '../game/VoiceManager.ts';
import { CharacterAvatar, getSpeakerLabel } from './CharacterAvatar.tsx';
import { FullscreenButton } from './FullscreenButton.tsx';
import type { HubTab } from './Part2HubModal.tsx';

export function GameHUD({
  snap,
  showDesktopHints = false,
  onOpenPhoto,
  onOpenHub,
}: {
  snap: HudSnapshot;
  showDesktopHints?: boolean;
  onOpenPhoto?: () => void;
  onOpenHub?: (tab: HubTab) => void;
}) {
  const mins = Math.floor(snap.timeSec / 60);
  const secs = String(snap.timeSec % 60).padStart(2, '0');
  const subtitlesOn = SaveManager.getSettings().subtitlesEnabled;
  const [speaking, setSpeaking] = useState(VoiceManager.isSpeaking());

  useEffect(() => {
    return VoiceManager.subscribeSpeaking(setSpeaking);
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <div className="flex flex-col gap-1.5 sm:gap-2">
        {/* Top tidy HUD bar */}
        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
          {/* Left: Health, Lives, Coins, Score */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3.5 rounded-xl border border-slate-500/35 bg-slate-950/82 px-2.5 py-1 sm:px-3.5 sm:py-1.5 shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-1" aria-label={`Health ${snap.health} of ${snap.maxHealth}`}>
              {Array.from({ length: snap.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform ${
                    idx < snap.health
                      ? 'fill-rose-500 text-rose-400 scale-100'
                      : 'fill-slate-800 text-slate-600 scale-90'
                  }`}
                />
              ))}
            </div>

            <div className="text-xs sm:text-sm font-extrabold text-slate-200 tabular-nums whitespace-nowrap">
              Lives {snap.lives}
            </div>

            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
              <Coins className="h-4 w-4 text-amber-400" />
              <span>{snap.coins}</span>
            </div>

            <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-teal-300 tabular-nums whitespace-nowrap">
              <Trophy className="h-3.5 w-3.5 text-teal-400" />
              <span>{snap.score}</span>
            </div>
          </div>

          {/* Center: SUBBI ADVENTURE brand + Roman Urdu Duniya / Level */}
          <div className="hidden md:flex flex-col items-center rounded-xl border border-amber-500/30 bg-slate-950/80 px-4 py-1 shadow-lg backdrop-blur-sm">
            <span className="font-display text-xs font-bold tracking-wider text-amber-300 leading-tight whitespace-nowrap">
              SUBBI ADVENTURE
            </span>
            <span className="text-[11px] font-bold text-slate-300 leading-tight tabular-nums whitespace-nowrap">
              D{snap.worldId}-{snap.levelId} · {snap.levelName} · {mins}:{secs}
            </span>
          </div>

          {/* Right: Active Power-ups & Pause button */}
          <div className="pointer-events-auto flex items-center gap-2">
            {snap.activePowerUps.starSec > 0 && (
              <div className="flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-950/85 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums shadow">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                <span>{snap.activePowerUps.starSec}s</span>
              </div>
            )}
            {snap.activePowerUps.speedSec > 0 && (
              <div className="flex items-center gap-1 rounded-lg border border-teal-400/60 bg-teal-950/85 px-2.5 py-1 text-xs font-extrabold text-teal-200 tabular-nums shadow">
                <Zap className="h-3.5 w-3.5 fill-teal-300 text-teal-300" />
                <span>{snap.activePowerUps.speedSec}s</span>
              </div>
            )}
            {snap.activePowerUps.doubleCoinSec > 0 && (
              <div className="flex items-center gap-1 rounded-lg border border-purple-400/60 bg-purple-950/85 px-2.5 py-1 text-xs font-extrabold text-purple-200 tabular-nums shadow">
                <Sparkles className="h-3.5 w-3.5" />
                <span>x2 {snap.activePowerUps.doubleCoinSec}s</span>
              </div>
            )}
            {snap.isUnderwater && (
              <div className="hidden sm:flex items-center rounded-lg border border-teal-500/45 bg-slate-950/85 px-2.5 py-1 text-xs font-extrabold text-teal-200 shadow">
                Swimming
              </div>
            )}
            {snap.canTalkBobo && !snap.boss && (
              <button
                onClick={() => UIManager.getController()?.triggerBoboChat()}
                aria-label="Talk to Bobo"
                title="Talk to Bobo (B)"
                className="menu-btn-secondary flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 cursor-pointer items-center justify-center rounded-xl bg-slate-900/85 text-amber-200"
              >
                <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            )}
            {onOpenPhoto && (
              <button
                onClick={onOpenPhoto}
                aria-label="Photo Mode"
                title="Photo Mode"
                className="menu-btn-secondary flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 cursor-pointer items-center justify-center rounded-xl bg-slate-900/85 text-teal-200"
              >
                <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            )}
            <FullscreenButton variant="icon" />
            <button
              onClick={() => UIManager.getController()?.togglePause()}
              aria-label="Pause Game"
              title="Pause (P)"
              className="menu-btn-secondary flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 cursor-pointer items-center justify-center rounded-xl bg-slate-900/85 text-amber-200"
            >
              <Pause className="h-4 w-4 sm:h-5 sm:w-5 fill-amber-200" />
            </button>
          </div>
        </div>

        {/* Boss Health Bar */}
        {snap.boss && (
          <div className="mx-auto w-full max-w-md rounded-2xl border-2 border-slate-900 bg-slate-900/90 px-4 py-2 text-white shadow-lg">
            <div className="mb-1 flex items-center justify-between text-xs sm:text-sm font-display font-bold">
              <span>{snap.boss.name}</span>
              <span className="tabular-nums">
                {snap.boss.hp}/{snap.boss.maxHp}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full border border-slate-700 bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  snap.boss.phase === 2 ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${(snap.boss.hp / snap.boss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Non-blocking Hindi Bobo / Subhan Guide Bubble */}
        {subtitlesOn && snap.dialogue && (
          <div className="pointer-events-auto animate-pop-in mx-auto mt-0.5 flex w-full max-w-lg sm:max-w-xl items-center gap-2.5 sm:gap-3 rounded-2xl border border-amber-400/35 bg-slate-950/90 px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-xl backdrop-blur-md">
            <CharacterAvatar
              speaker={snap.dialogue.speaker}
              size={46}
              mood={snap.dialogue.mood}
              speaking={speaking && VoiceManager.getActiveSpeaker() === snap.dialogue.speaker}
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-[11px] sm:text-xs font-bold text-amber-300">
                {getSpeakerLabel(snap.dialogue.speaker)}
              </div>
              <div className="text-xs sm:text-base font-bold text-slate-100 leading-snug">
                {snap.dialogue.text}
              </div>
            </div>
            <button
              onClick={() => UIManager.getController()?.dismissDialogue()}
              aria-label="Dismiss message"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-600/70 bg-slate-900 text-slate-300 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {/* Non-blocking Achievement / Unlock Notification */}
        {snap.achievementToast && (
          <div className="animate-pop-in mx-auto flex items-center gap-2.5 rounded-xl border border-amber-400/50 bg-slate-950/92 px-4 py-2 shadow-xl">
            <Award className="h-5 w-5 text-amber-300" />
            <div className="text-left">
              <div className="font-display text-xs font-bold text-amber-100">{snap.achievementToast.title}</div>
              <div className="text-[11px] font-bold text-amber-300">{snap.achievementToast.rewardText}</div>
            </div>
          </div>
        )}

        {/* Friendly Village NPC Interaction Banner */}
        {snap.npcPrompt && (
          <div className="pointer-events-auto animate-pop-in mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-teal-400/40 bg-slate-950/90 px-4 py-2 shadow-xl">
            <div className="min-w-0">
              <div className="font-display text-xs font-bold text-teal-300">{snap.npcPrompt.name}</div>
              <div className="text-xs font-bold text-slate-200 leading-snug">{snap.npcPrompt.greeting}</div>
            </div>
            {snap.npcPrompt.role === 'shop' && onOpenHub && (
              <button
                onClick={() => onOpenHub('bats')}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-900/85 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-800"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Shop</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Desktop keyboard instructions — shown strictly during desktop gameplay */}
      {showDesktopHints && (
        <div className="mx-auto mb-0.5 hidden sm:block rounded-xl border-2 border-slate-900/60 bg-slate-950/55 px-4 py-1 text-xs font-bold text-white/90 backdrop-blur-xs">
          A-D / Arrows: Move · S: Crouch · Space: Jump/Swim · F: Bat · Shift+F: Spin · C/K: Dash · B: Bobo Chat · P: Pause
        </div>
      )}
    </div>
  );
}
