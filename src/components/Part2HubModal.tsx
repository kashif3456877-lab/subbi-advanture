import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Gamepad2,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { AudioManager } from '../game/AudioManager.ts';
import type {
  BatId,
  BoboAccessory,
  BoboAuraStyle,
  BoboWingStyle,
  HeroId,
  OutfitId,
} from '../game/GameConfig.ts';
import {
  ACHIEVEMENTS,
  BAT_CATALOG,
  BOBO_ACCESSORY_CATALOG,
  BOBO_AURA_CATALOG,
  BOBO_WING_CATALOG,
  HERO_CATALOG,
  MISSIONS,
  OUTFIT_CATALOG,
  ProgressionManager,
} from '../game/ProgressionManager.ts';
import {
  renderBoboPreviewToCanvas,
  renderClassicTungTungToCanvas,
  renderSubbiPoseToCanvas,
  type TungPose,
} from '../game/TextureFactory.ts';
import { Character3DStage } from './Character3DStage.tsx';
import type { BoboAnimState, TungTungAnimState } from '../game/three/gameplayAnimBridge.ts';

export type HubTab =
  | 'heroes'
  | 'outfits'
  | 'bats'
  | 'bobo'
  | 'missions'
  | 'achievements'
  | 'minigames';

/* ---------------- Real In-Game Canvas Hero & Outfit Preview ---------------- */
function HeroCanvasPreview({
  heroId,
  outfitId = 'default',
  pose = 'idle',
  animated = false,
  className = 'h-24 w-24',
}: {
  heroId: HeroId;
  outfitId?: OutfitId;
  pose?: TungPose;
  animated?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = (p: TungPose) => {
      if (heroId === 'tung_tung') {
        renderClassicTungTungToCanvas(canvas, p);
      } else {
        renderSubbiPoseToCanvas(canvas, p, outfitId);
      }
    };
    draw(pose);
    if (!animated) return;
    const seq: TungPose[] = [pose, pose === 'idle' ? 'walk1' : 'idle', pose, 'excited'];
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % seq.length;
      draw(seq[idx]);
    }, 900);
    return () => window.clearInterval(id);
  }, [heroId, outfitId, pose, animated]);

  return (
    <canvas
      ref={ref}
      width={184}
      height={144}
      className={`${className} shrink-0 select-none object-contain`}
      aria-label={heroId === 'tung_tung' ? 'Classic Tung Tung' : `Subhan ${outfitId}`}
    />
  );
}

/* ---------------- Live Animated Bobo Fairy Preview ---------------- */
function BoboCanvasPreview({
  wing,
  accessory,
  aura,
  className = 'h-40 w-44',
}: {
  wing: BoboWingStyle;
  accessory: BoboAccessory;
  aura: BoboAuraStyle;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) * 0.0045;
      renderBoboPreviewToCanvas(canvas, wing, accessory, aura, 'happy', t);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [wing, accessory, aura]);

  return <canvas ref={ref} width={190} height={180} className={`${className} shrink-0 select-none`} aria-label="Bobo Fairy Preview" />;
}

/* ---------------- 7 Distinct Custom Weapon Artworks ---------------- */
function BatArtworkSvg({ batId }: { batId: BatId }) {
  return (
    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/90 shadow-inner">
      <svg viewBox="0 0 96 64" className="h-14 w-18" aria-hidden="true">
        {batId === 'classic' && (
          <g transform="rotate(-18 48 32)">
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#fef3c7" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L72 22 A10 10 0 0 1 72 42 L24 36 Z" fill="#d99a56" stroke="#0f172a" strokeWidth="2.6" />
            <path d="M36 27 Q52 29 68 25" stroke="#92400e" strokeWidth="1.6" fill="none" opacity="0.65" />
            <rect x="18" y="27" width="4" height="10" rx="1" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        )}
        {batId === 'magic' && (
          <g transform="rotate(-18 48 32)">
            <circle cx="68" cy="32" r="18" fill="#38bdf8" opacity="0.22" />
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L74 22 A10 10 0 0 1 74 42 L24 36 Z" fill="#0284c7" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M34 32 L72 32" stroke="#bae6fd" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M70 21 L72.5 28 L80 28.5 L74 33 L76 40 L70 36 L64 40 L66 33 L60 28.5 L67.5 28 Z" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        )}
        {batId === 'fire' && (
          <g transform="rotate(-18 48 32)">
            <path d="M44 14 Q62 8 80 18 Q88 32 78 46 Q60 54 44 46 Z" fill="#f97316" opacity="0.35" />
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#7f1d1d" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L70 22 A10 10 0 0 1 70 42 L24 36 Z" fill="#b91c1c" stroke="#0f172a" strokeWidth="2.6" />
            <path d="M48 22 Q64 16 74 24 Q64 28 76 34 Q64 42 46 39 Q56 32 48 22 Z" fill="#fb923c" />
            <path d="M56 26 Q66 25 70 32 Q62 37 54 35 Z" fill="#fef08a" />
          </g>
        )}
        {batId === 'ice' && (
          <g transform="rotate(-18 48 32)">
            <circle cx="66" cy="32" r="18" fill="#67e8f9" opacity="0.22" />
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#1e3a5f" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L72 21 L82 32 L72 43 L24 36 Z" fill="#06b6d4" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M38 25 L52 32 L38 39 M58 22 L72 32 L58 42" stroke="#e0f2fe" strokeWidth="2.2" fill="none" />
            <circle cx="76" cy="32" r="2.8" fill="#ffffff" />
          </g>
        )}
        {batId === 'shadow' && (
          <g transform="rotate(-18 48 32)">
            <circle cx="66" cy="32" r="18" fill="#a855f7" opacity="0.28" />
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#312e81" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L68 20 L82 26 L76 32 L82 38 L68 44 L24 36 Z" fill="#4c1d95" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M32 32 L72 32" stroke="#e879f9" strokeWidth="2.4" />
            <circle cx="62" cy="32" r="4" fill="#d8b4fe" stroke="#0f172a" strokeWidth="1.4" />
          </g>
        )}
        {batId === 'champion' && (
          <g transform="rotate(-18 48 32)">
            <circle cx="68" cy="32" r="19" fill="#facc15" opacity="0.24" />
            <rect x="9" y="28" width="17" height="8" rx="3" fill="#b91c1c" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 27 L72 20 A11 11 0 0 1 72 44 L24 37 Z" fill="#eab308" stroke="#0f172a" strokeWidth="2.6" />
            <rect x="44" y="23" width="6" height="18" fill="#fef08a" stroke="#0f172a" strokeWidth="1.6" />
            <path d="M68 21 L70.5 27 L77 27.5 L72 32 L74 39 L68 35 L62 39 L64 32 L59 27.5 L65.5 27 Z" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        )}
        {batId === 'secret' && (
          <g transform="rotate(-18 48 32)">
            <circle cx="68" cy="32" r="20" fill="#ec4899" opacity="0.26" />
            <rect x="10" y="28" width="16" height="8" rx="3" fill="#312e81" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 28 L74 21 A11 11 0 0 1 74 43 L24 36 Z" fill="#be185d" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M36 32 L72 32" stroke="#67e8f9" strokeWidth="2.6" />
            <path d="M56 17 L58 22 L63 24 L58 26 L56 31 L54 26 L49 24 L54 22 Z" fill="#fef08a" />
            <path d="M74 25 L76 30 L81 32 L76 34 L74 39 L72 34 L67 32 L72 30 Z" fill="#bae6fd" />
          </g>
        )}
      </svg>
    </div>
  );
}

/* ---------------- Mini-Game 1: Bat Target Strike ---------------- */
function BatTargetsMiniGame({ onDone }: { onDone: () => void }) {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState({ x: 50, y: 50 });
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setRunning(false);
          const reward = Math.min(45, Math.max(8, score * 3));
          ProgressionManager.recordMiniGame('bat_targets', score, reward, false);
          setResult(`Time up! Score ${score} · +${reward} coins mile!`);
          AudioManager.playSfx('star');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, score]);

  const start = () => {
    AudioManager.playSfx('button');
    setScore(0);
    setTimeLeft(15);
    setResult(null);
    setTarget({ x: 18 + Math.random() * 64, y: 20 + Math.random() * 58 });
    setRunning(true);
  };

  const hit = () => {
    if (!running) return;
    AudioManager.playSfx('attack_fast');
    setScore((s) => s + 1);
    setTarget({ x: 15 + Math.random() * 70, y: 18 + Math.random() * 62 });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-extrabold text-slate-200">
        <span>Bat Target Challenge</span>
        <span className="tabular-nums text-amber-300">Waqt: {timeLeft}s · Hits: {score}</span>
      </div>
      <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-slate-600/60 bg-gradient-to-b from-slate-900 via-teal-950/80 to-emerald-950/70">
        {running ? (
          <button
            type="button"
            onClick={hit}
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-amber-200/80 bg-gradient-to-b from-rose-600 to-rose-900 text-amber-50 shadow-lg active:scale-90"
            aria-label="Hit Target"
          >
            <Target className="h-6 w-6" />
          </button>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-sm font-bold text-slate-200">
              {result ?? '15 seconds mein jitne target ho sakein apne bat se maaro!'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={start}
                className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-5 py-2 font-display font-bold text-amber-100"
              >
                {result ? 'Dobara Khelein' : 'Shuru Karein'}
              </button>
              <button
                type="button"
                onClick={onDone}
                className="menu-btn-secondary cursor-pointer rounded-xl bg-slate-800/90 px-4 py-2 font-display text-sm font-bold text-slate-200"
              >
                Wapas
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Mini-Game 2: Star Rune Memory ---------------- */
const RUNES = ['★', '◆', '▲', '●', '✿', '☀'];

function RuneMemoryMiniGame({ onDone }: { onDone: () => void }) {
  const makeDeck = () =>
    [...RUNES, ...RUNES]
      .sort(() => Math.random() - 0.5)
      .map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false }));

  const [cards, setCards] = useState(makeDeck);
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [wonMsg, setWonMsg] = useState<string | null>(null);

  const flip = (idx: number) => {
    if (wonMsg || picked.length >= 2) return;
    const c = cards[idx];
    if (c.flipped || c.matched) return;
    AudioManager.playSfx('button');
    const next = cards.map((item, i) => (i === idx ? { ...item, flipped: true } : item));
    const nextPicked = [...picked, idx];
    setCards(next);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      const [a, b] = nextPicked;
      const newMoves = moves + 1;
      setMoves(newMoves);
      if (next[a].symbol === next[b].symbol) {
        AudioManager.playSfx('coin');
        const matched = next.map((item, i) =>
          i === a || i === b ? { ...item, matched: true } : item
        );
        setCards(matched);
        setPicked([]);
        if (matched.every((m) => m.matched)) {
          const score = Math.max(10, 100 - newMoves * 4);
          const reward = 30;
          ProgressionManager.recordMiniGame('rune_memory', score, reward, true);
          AudioManager.playSfx('star');
          setWonMsg(`Shabash! ${newMoves} chaalon mein jeet gaye · +${reward} coins!`);
        }
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((item, i) => (i === a || i === b ? { ...item, flipped: false } : item))
          );
          setPicked([]);
        }, 620);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-extrabold text-slate-200">
        <span>Star Rune Memory Puzzle</span>
        <span className="tabular-nums text-amber-300">Chaal: {moves}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            onClick={() => flip(idx)}
            className={`flex h-14 cursor-pointer items-center justify-center rounded-xl border text-2xl font-bold transition-transform ${
              c.matched
                ? 'border-emerald-400/60 bg-emerald-900/80 text-emerald-200'
                : c.flipped
                ? 'border-amber-400/70 bg-amber-900/75 text-amber-100 scale-105'
                : 'border-slate-600/70 bg-slate-800/90 text-slate-400/60 hover:bg-slate-700/90'
            }`}
          >
            {c.flipped || c.matched ? c.symbol : '?'}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-emerald-300">{wonMsg ?? 'Jode dhoondhein!'}</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCards(makeDeck());
              setPicked([]);
              setMoves(0);
              setWonMsg(null);
            }}
            className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-amber-700 to-amber-900 px-3 py-1.5 text-xs font-extrabold text-amber-100"
          >
            Naya Game
          </button>
          <button
            type="button"
            onClick={onDone}
            className="menu-btn-secondary cursor-pointer rounded-xl bg-slate-800/90 px-3 py-1.5 text-xs font-extrabold text-slate-200"
          >
            Wapas
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Mini-Game 3: Cloud Hop Run ---------------- */
function CloudHopMiniGame({ onDone }: { onDone: () => void }) {
  const [running, setRunning] = useState(false);
  const [playerY, setPlayerY] = useState(0);
  const [obsX, setObsX] = useState(100);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    let y = 0;
    let vy = 0;
    let ox = 100;
    let sc = 0;
    const loop = window.setInterval(() => {
      vy -= 0.85;
      y = Math.max(0, y + vy);
      if (y === 0) vy = 0;
      ox -= 3.6 + Math.min(2.2, sc * 0.14);
      if (ox < -8) {
        ox = 105;
        sc += 1;
        setScore(sc);
        AudioManager.playSfx('coin');
      }
      setPlayerY(y);
      setObsX(ox);
      if (ox > 10 && ox < 22 && y < 14) {
        window.clearInterval(loop);
        setRunning(false);
        const reward = Math.min(40, Math.max(6, sc * 4));
        ProgressionManager.recordMiniGame('cloud_hop', sc, reward, false);
        AudioManager.playSfx('hurt');
        setMsg(`Khel khatam! Badal paar: ${sc} · +${reward} coins!`);
      }
    }, 32);
    const jumpHandler = (ev: Event) => {
      if (y <= 1) {
        vy = 9.5;
        AudioManager.playSfx('jump');
        ev.preventDefault?.();
      }
    };
    window.addEventListener('subbi-cloud-jump', jumpHandler);
    return () => {
      window.clearInterval(loop);
      window.removeEventListener('subbi-cloud-jump', jumpHandler);
    };
  }, [running]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-extrabold text-slate-200">
        <span>Cloud Hop Timing Run</span>
        <span className="tabular-nums text-amber-300">Score: {score}</span>
      </div>
      <div
        onClick={() => running && window.dispatchEvent(new Event('subbi-cloud-jump'))}
        className="relative h-48 w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-600/60 bg-gradient-to-b from-slate-950 via-indigo-950/80 to-teal-950/75"
      >
        <div className="absolute bottom-0 left-0 right-0 h-8 bg-emerald-950 border-t border-emerald-500/40" />
        <div
          style={{ bottom: `${32 + playerY * 1.9}px` }}
          className="absolute left-[14%] h-10 w-8 rounded-lg border border-amber-200/80 bg-amber-500 shadow"
        />
        <div
          style={{ left: `${obsX}%` }}
          className="absolute bottom-8 h-9 w-7 rounded-t-xl border border-rose-300/60 bg-rose-700"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/55 p-4 text-center backdrop-blur-[1px]">
            <p className="text-sm font-extrabold text-slate-100 drop-shadow">
              {msg ?? 'Tap karke rukawaton ke upar se koodo!'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setScore(0);
                  setMsg(null);
                  setObsX(100);
                  setPlayerY(0);
                  setRunning(true);
                }}
                className="menu-btn-primary cursor-pointer rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 px-4 py-1.5 font-display text-sm font-bold text-amber-100"
              >
                {msg ? 'Dobara' : 'Shuru Karein'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDone();
                }}
                className="menu-btn-secondary cursor-pointer rounded-xl bg-slate-800/90 px-4 py-1.5 font-display text-sm font-bold text-slate-200"
              >
                Wapas
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SHOWCASE_POSES: Array<{ id: TungPose; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk1', label: 'Walk' },
  { id: 'jump', label: 'Jump' },
  { id: 'attack', label: 'Bat' },
  { id: 'celebrate', label: 'Win' },
];

/* ---------------- Main Part 2 Hub Modal ---------------- */
export function Part2HubModal({
  initialTab,
  onClose,
}: {
  initialTab: HubTab;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [, setTick] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeMiniGame, setActiveMiniGame] = useState<'bat_targets' | 'rune_memory' | 'cloud_hop' | null>(null);

  const meta = ProgressionManager.getMeta();
  const [inspectedOutfit, setInspectedOutfit] = useState<OutfitId>(meta.equippedOutfit);
  const [showcasePose, setShowcasePose] = useState<TungPose>('idle');
  const [show3DPreview, setShow3DPreview] = useState(false);
  const [bobo3DAnim, setBobo3DAnim] = useState<BoboAnimState>('wave');
  const [tung3DAnim, setTung3DAnim] = useState<TungTungAnimState>('bat_pose');

  const refresh = () => setTick((t) => t + 1);
  const flashMsg = (msg: string) => {
    setFeedback(msg);
    refresh();
  };

  const tabs: Array<{ id: HubTab; label: string; icon: typeof Swords }> = [
    { id: 'heroes', label: 'Heroes', icon: Users },
    { id: 'outfits', label: 'Outfits', icon: Shield },
    { id: 'bats', label: 'Bats', icon: Swords },
    { id: 'bobo', label: 'Bobo', icon: Wand2 },
    { id: 'missions', label: 'Missions', icon: Sparkles },
    { id: 'achievements', label: 'Inaam', icon: Trophy },
    { id: 'minigames', label: 'Mini-Games', icon: Gamepad2 },
  ];

  const featuredOutfit = OUTFIT_CATALOG.find((o) => o.id === inspectedOutfit) ?? OUTFIT_CATALOG[0];
  const featuredUnlocked = meta.unlockedOutfits.includes(featuredOutfit.id);
  const featuredEquipped = meta.equippedOutfit === featuredOutfit.id;

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm">
      <div className="cartoon-panel animate-pop-in flex w-full max-w-4xl flex-col rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 bg-slate-900/95 px-5 py-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-100">
              Subbi Adventure — Heroes &amp; Khazana
            </h2>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums">
              <Coins className="h-4 w-4 text-amber-400" />
              <span>{meta.walletCoins} Coins</span>
              {feedback && <span className="ml-2 text-emerald-300">· {feedback}</span>}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="menu-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-slate-800/90 text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-950/75 px-4 py-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  AudioManager.playSfx('button');
                  setActiveMiniGame(null);
                  setTab(t.id);
                  setFeedback(null);
                }}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-extrabold transition ${
                  active
                    ? 'border-amber-400/60 bg-amber-900/75 text-amber-100 shadow-sm'
                    : 'border-slate-700/70 bg-slate-900/75 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ==================== HEROES TAB ==================== */}
          {tab === 'heroes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-bold text-slate-300 flex-1 min-w-[200px]">
                  Apna pasandeeda playable hero chunein — Subhan ya Classic Sahur Tung Tung. Dono Bobo ke saath har world, cutscene aur photo mode mein nazar aayenge!
                </p>
                <button
                  type="button"
                  onClick={() => setShow3DPreview((v) => !v)}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    show3DPreview
                      ? 'border-teal-400/70 bg-teal-900/75 text-teal-100'
                      : 'border-slate-600 bg-slate-900 text-slate-200 hover:border-teal-400/60'
                  }`}
                >
                  {show3DPreview ? 'Hide 3D Preview' : '3D Animated Preview'}
                </button>
              </div>
              {show3DPreview && (
                <div className="rounded-2xl border border-teal-500/35 bg-[#06111c] p-3 space-y-2">
                  <Character3DStage
                    slots={['bobo', 'tung_tung']}
                    boboState={bobo3DAnim}
                    tungState={tung3DAnim}
                    heightClass="h-52 sm:h-60"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-amber-200 font-bold mr-1">Tung Tung:</span>
                    {(['idle', 'bat_pose', 'attack_normal', 'attack_heavy', 'attack_spin', 'victory'] as TungTungAnimState[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTung3DAnim(st)}
                        className={`cursor-pointer rounded-lg px-2 py-1 font-bold capitalize ${
                          tung3DAnim === st ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {st.replace('attack_', '').replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {HERO_CATALOG.map((hero) => {
                  const selected = meta.selectedHero === hero.id;
                  return (
                    <div
                      key={hero.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                        selected
                          ? 'border-emerald-400/70 bg-gradient-to-b from-emerald-950/60 to-slate-900/95 shadow-lg shadow-emerald-950/50'
                          : 'border-slate-700/80 bg-slate-900/85 hover:border-slate-500/80'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                        <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-slate-700/80 bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.95),rgba(9,13,22,0.95))]">
                          <HeroCanvasPreview
                            heroId={hero.id}
                            outfitId={meta.equippedOutfit}
                            pose="idle"
                            animated
                            className="h-32 w-32"
                          />
                        </div>
                        <div className="min-w-0 flex-1 text-center sm:text-left">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <h3 className="font-display text-xl font-bold text-amber-100">{hero.name}</h3>
                            <span
                              className="rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-950"
                              style={{ backgroundColor: hero.accentHex }}
                            >
                              {selected ? 'Active Hero' : 'Unlocked'}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-teal-300 mt-0.5">{hero.title}</div>
                          <p className="mt-1.5 text-xs font-bold text-slate-300 leading-relaxed">{hero.desc}</p>
                          <div className="mt-2 space-y-0.5 text-[11px] font-bold text-slate-400">
                            <div><span className="text-slate-200">Role:</span> {hero.storyRole}</div>
                            <div><span className="text-slate-200">Weapon:</span> {hero.weapon}</div>
                            <div><span className="text-slate-200">Style:</span> {hero.personality}</div>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = ProgressionManager.selectHero(hero.id);
                          AudioManager.playSfx('powerup');
                          flashMsg(res.msg);
                        }}
                        className={`w-full cursor-pointer rounded-xl border py-2 font-display text-sm font-bold transition ${
                          selected
                            ? 'border-emerald-400/70 bg-emerald-900/85 text-emerald-100'
                            : 'border-amber-400/60 bg-gradient-to-b from-amber-700/90 to-amber-900/90 text-amber-50 hover:from-amber-600'
                        }`}
                      >
                        {selected ? `✓ ${hero.name} Chuna Hua Hai` : `${hero.name} Ko Chunein`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== OUTFITS TAB (REAL IN-GAME CANVAS PREVIEWS) ==================== */}
          {tab === 'outfits' && (
            <div className="space-y-4">
              {meta.selectedHero === 'tung_tung' && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-200">
                  Abhi Classic Tung Tung chuna hua hai. Ye outfits Subhan par nazar aate hain — lagane par Heroes tab se Subhan ko chun kar pehnein.
                </div>
              )}

              {/* Large Featured Live Showcase */}
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 rounded-2xl border border-slate-700/80 bg-[radial-gradient(ellipse_at_top_left,rgba(15,118,110,0.22),rgba(15,23,42,0.95))] p-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="flex h-44 w-44 items-center justify-center rounded-2xl border border-slate-600/70 bg-slate-950/85 shadow-inner">
                    <HeroCanvasPreview
                      heroId="subbi"
                      outfitId={featuredOutfit.id}
                      pose={showcasePose}
                      className="h-40 w-40"
                    />
                  </div>
                  <div className="flex flex-wrap justify-center gap-1">
                    {SHOWCASE_POSES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          AudioManager.playSfx('button');
                          setShowcasePose(p.id);
                        }}
                        className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-extrabold transition ${
                          showcasePose === p.id
                            ? 'border-amber-400/70 bg-amber-800/85 text-amber-50'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-2xl font-bold text-amber-100">{featuredOutfit.name}</h3>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          featuredEquipped
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                            : featuredUnlocked
                            ? 'bg-teal-500/20 text-teal-200 border border-teal-400/40'
                            : 'bg-slate-800 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {featuredEquipped ? 'Equipped' : featuredUnlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-300">{featuredOutfit.desc}</p>
                    <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-extrabold">
                      <span className="rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-teal-300">
                        {featuredOutfit.clothingSummary}
                      </span>
                      <span className="rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-amber-300">
                        {featuredUnlocked ? 'Owned' : featuredOutfit.cost > 0 ? `${featuredOutfit.cost} Coins` : featuredOutfit.unlockHint}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = ProgressionManager.buyOrEquipOutfit(featuredOutfit.id);
                        AudioManager.playSfx(res.ok ? 'powerup' : 'bump');
                        flashMsg(res.msg);
                      }}
                      className={`cursor-pointer rounded-xl border px-5 py-2.5 font-display text-sm font-bold transition ${
                        featuredEquipped
                          ? 'border-emerald-400/70 bg-emerald-900/90 text-emerald-100'
                          : featuredUnlocked
                          ? 'border-teal-400/60 bg-teal-900/90 text-teal-100 hover:bg-teal-800'
                          : featuredOutfit.cost > 0
                          ? 'border-amber-400/70 bg-gradient-to-b from-amber-700 to-amber-900 text-amber-50 hover:from-amber-600'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {featuredEquipped
                        ? '✓ Pehna Hua Hai'
                        : featuredUnlocked
                        ? 'Yeh Libas Pehnein'
                        : featuredOutfit.cost > 0
                        ? `Kharidein (${featuredOutfit.cost} Coins)`
                        : 'Unlock Condition Poori Karein'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Real Full-Body Canvas Gallery Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {OUTFIT_CATALOG.map((o) => {
                  const unlocked = meta.unlockedOutfits.includes(o.id);
                  const equipped = meta.equippedOutfit === o.id;
                  const activeInspect = inspectedOutfit === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        AudioManager.playSfx('button');
                        setInspectedOutfit(o.id);
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition ${
                        activeInspect
                          ? 'border-amber-400/80 bg-amber-950/35 shadow-md'
                          : equipped
                          ? 'border-emerald-500/60 bg-emerald-950/30'
                          : 'border-slate-700/80 bg-slate-900/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/90">
                        <HeroCanvasPreview heroId="subbi" outfitId={o.id} pose="idle" className="h-22 w-22" />
                      </div>
                      <div className="font-display text-xs font-bold text-slate-100 leading-tight">{o.name}</div>
                      <div className={`text-[10px] font-extrabold ${equipped ? 'text-emerald-300' : unlocked ? 'text-teal-300' : 'text-amber-300'}`}>
                        {equipped ? 'Equipped' : unlocked ? 'Unlocked' : o.cost > 0 ? `${o.cost}c` : 'Locked'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== BATS TAB (7 CUSTOM WEAPON ARTWORKS) ==================== */}
          {tab === 'bats' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {([
                  ['damageLevel', 'Taqat (Damage)', Zap],
                  ['speedLevel', 'Raftaar (Speed)', Swords],
                  ['specialLevel', 'Spin Power', Sparkles],
                ] as const).map(([key, label, Icon]) => {
                  const lvl = meta.batUpgrades[key];
                  const cost = lvl === 1 ? 55 : 110;
                  return (
                    <div key={key} className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-3 flex flex-col justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-100">
                        <Icon className="h-4 w-4 text-teal-400" />
                        <span>{label}</span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-400">Upgrade Level {lvl}/3</div>
                      <button
                        disabled={lvl >= 3}
                        onClick={() => {
                          const res = ProgressionManager.upgradeBat(key);
                          AudioManager.playSfx(res.ok ? 'powerup' : 'bump');
                          flashMsg(res.msg);
                        }}
                        className="cursor-pointer rounded-xl border border-emerald-500/40 bg-emerald-950/90 py-1.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/80 disabled:border-slate-700 disabled:bg-slate-800/70 disabled:text-slate-500"
                      >
                        {lvl >= 3 ? 'MAX' : `Upgrade (${cost} coins)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BAT_CATALOG.map((bat) => {
                  const unlocked = meta.unlockedBats.includes(bat.id);
                  const equipped = meta.equippedBat === bat.id;
                  const speedPct = Math.round(bat.speedBonus * 100);
                  const reachPct = Math.round(bat.reachScale * 100);
                  return (
                    <div
                      key={bat.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                        equipped
                          ? 'border-amber-400/70 bg-amber-950/45'
                          : unlocked
                          ? 'border-slate-700/80 bg-slate-900/85'
                          : 'border-slate-800 bg-slate-950/75 opacity-90'
                      }`}
                    >
                      <BatArtworkSvg batId={bat.id} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-100">
                          <span className="truncate">{bat.name}</span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-400 leading-snug mt-0.5">{bat.desc}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">DMG {bat.baseDamage}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">SPD +{speedPct}%</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">RCH {reachPct}%</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-purple-300">{bat.specialTag}</span>
                        </div>
                        {!unlocked && (
                          <div className="mt-1 text-[10px] font-extrabold text-amber-300/90">{bat.unlockHint}</div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          const res = ProgressionManager.buyOrEquipBat(bat.id);
                          AudioManager.playSfx(res.ok ? 'coin' : 'bump');
                          flashMsg(res.msg);
                        }}
                        className={`shrink-0 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                          equipped
                            ? 'border-emerald-400/60 bg-emerald-900/85 text-emerald-100'
                            : unlocked
                            ? 'border-teal-500/40 bg-teal-950/85 text-teal-200'
                            : bat.cost > 0
                            ? 'border-amber-500/40 bg-amber-900/80 text-amber-100'
                            : 'border-slate-700 bg-slate-800/80 text-slate-400'
                        }`}
                      >
                        {equipped ? 'Active' : unlocked ? 'Equip' : bat.cost > 0 ? `${bat.cost}c` : <Lock className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== BOBO FAIRY CUSTOMIZATION TAB ==================== */}
          {tab === 'bobo' && (
            <div className="space-y-4">
              {/* Live Animated Fairy Girl Showcase */}
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-cyan-500/35 bg-[radial-gradient(ellipse_at_center,rgba(8,145,178,0.22),rgba(15,23,42,0.95))] p-4 sm:flex-row">
                <div className="flex h-44 w-48 shrink-0 items-center justify-center rounded-2xl border border-cyan-500/30 bg-slate-950/80">
                  <BoboCanvasPreview
                    wing={meta.boboStyle.wing}
                    accessory={meta.boboStyle.accessory}
                    aura={meta.boboStyle.aura}
                    className="h-42 w-46"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="font-display text-2xl font-bold text-cyan-100">Bobo — Blue Fairy Girl</h3>
                  <p className="mt-1 text-xs sm:text-sm font-bold text-slate-300 leading-relaxed">
                    Bobo ke chamakte par, taj/phool aur jadui roshni chunein. Us ki pyaari aawaz aur blue-haired fairy shakal hamesha mehfooz rahegi!
                  </p>
                  <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-2 text-[11px] font-extrabold text-cyan-200">
                    <span className="rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1">
                      Wings: {BOBO_WING_CATALOG.find((w) => w.id === meta.boboStyle.wing)?.name}
                    </span>
                    <span className="rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1">
                      Crown: {BOBO_ACCESSORY_CATALOG.find((a) => a.id === meta.boboStyle.accessory)?.name}
                    </span>
                    <span className="rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1">
                      Aura: {BOBO_AURA_CATALOG.find((a) => a.id === meta.boboStyle.aura)?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShow3DPreview((v) => !v)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 font-extrabold transition ${
                        show3DPreview
                          ? 'border-teal-300 bg-teal-800/90 text-white'
                          : 'border-cyan-400/50 bg-slate-900/90 text-cyan-200 hover:bg-cyan-950'
                      }`}
                    >
                      {show3DPreview ? 'Hide 3D Bobo' : 'Live 3D Bobo'}
                    </button>
                  </div>
                </div>
              </div>

              {show3DPreview && (
                <div className="rounded-2xl border border-cyan-500/35 bg-[#06111c] p-3 space-y-2">
                  <Character3DStage
                    slots={['bobo']}
                    boboState={bobo3DAnim}
                    heightClass="h-52 sm:h-60"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {(['idle', 'wave', 'happy_dance', 'excited', 'laugh', 'fly', 'celebrate'] as BoboAnimState[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBobo3DAnim(st)}
                        className={`cursor-pointer rounded-lg px-2 py-1 font-bold capitalize ${
                          bobo3DAnim === st ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Wing Styles */}
              <div>
                <h4 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-amber-200">Fairy Wings</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {BOBO_WING_CATALOG.map((w) => {
                    const unlocked = meta.unlockedBoboWings.includes(w.id);
                    const active = meta.boboStyle.wing === w.id;
                    return (
                      <div key={w.id} className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 ${active ? 'border-cyan-400/75 bg-cyan-950/40' : 'border-slate-700/80 bg-slate-900/85'}`}>
                        <div>
                          <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
                            <span className="h-4 w-4 rounded-full border border-white/40 shrink-0" style={{ background: `linear-gradient(135deg, ${w.swatchHex}, ${w.accentHex})` }} />
                            <span>{w.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] font-bold text-slate-400">{w.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = ProgressionManager.buyOrEquipBoboWing(w.id);
                            AudioManager.playSfx(res.ok ? 'powerup' : 'bump');
                            flashMsg(res.msg);
                          }}
                          className={`cursor-pointer rounded-xl border py-1.5 text-xs font-extrabold ${
                            active
                              ? 'border-emerald-400/60 bg-emerald-900/85 text-emerald-100'
                              : unlocked
                              ? 'border-cyan-500/40 bg-cyan-950/80 text-cyan-200'
                              : 'border-amber-500/40 bg-amber-900/80 text-amber-100'
                          }`}
                        >
                          {active ? 'Active' : unlocked ? 'Equip' : `Buy (${w.cost}c)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Head Accessories */}
              <div>
                <h4 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-amber-200">Head Accessories</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {BOBO_ACCESSORY_CATALOG.map((acc) => {
                    const unlocked = meta.unlockedBoboAccessories.includes(acc.id);
                    const active = meta.boboStyle.accessory === acc.id;
                    return (
                      <div key={acc.id} className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 ${active ? 'border-cyan-400/75 bg-cyan-950/40' : 'border-slate-700/80 bg-slate-900/85'}`}>
                        <div>
                          <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
                            <span className="h-4 w-4 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: acc.swatchHex }} />
                            <span>{acc.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] font-bold text-slate-400">{acc.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = ProgressionManager.buyOrEquipBoboAccessory(acc.id);
                            AudioManager.playSfx(res.ok ? 'powerup' : 'bump');
                            flashMsg(res.msg);
                          }}
                          className={`cursor-pointer rounded-xl border py-1.5 text-xs font-extrabold ${
                            active
                              ? 'border-emerald-400/60 bg-emerald-900/85 text-emerald-100'
                              : unlocked
                              ? 'border-cyan-500/40 bg-cyan-950/80 text-cyan-200'
                              : 'border-amber-500/40 bg-amber-900/80 text-amber-100'
                          }`}
                        >
                          {active ? 'Active' : unlocked ? 'Equip' : `Buy (${acc.cost}c)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sparkle Aura */}
              <div>
                <h4 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-amber-200">Magical Sparkle Aura</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {BOBO_AURA_CATALOG.map((au) => {
                    const unlocked = meta.unlockedBoboAuras.includes(au.id);
                    const active = meta.boboStyle.aura === au.id;
                    return (
                      <div key={au.id} className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 ${active ? 'border-cyan-400/75 bg-cyan-950/40' : 'border-slate-700/80 bg-slate-900/85'}`}>
                        <div>
                          <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
                            <span className="h-4 w-4 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: au.swatchHex, boxShadow: `0 0 8px ${au.swatchHex}` }} />
                            <span>{au.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] font-bold text-slate-400">{au.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = ProgressionManager.buyOrEquipBoboAura(au.id);
                            AudioManager.playSfx(res.ok ? 'powerup' : 'bump');
                            flashMsg(res.msg);
                          }}
                          className={`cursor-pointer rounded-xl border py-1.5 text-xs font-extrabold ${
                            active
                              ? 'border-emerald-400/60 bg-emerald-900/85 text-emerald-100'
                              : unlocked
                              ? 'border-cyan-500/40 bg-cyan-950/80 text-cyan-200'
                              : 'border-amber-500/40 bg-amber-900/80 text-amber-100'
                          }`}
                        >
                          {active ? 'Active' : unlocked ? 'Equip' : `Buy (${au.cost}c)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== MISSIONS TAB ==================== */}
          {tab === 'missions' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MISSIONS.map((m) => {
                const cur = Math.min(m.target, meta.stats[m.statKey]);
                const ready = cur >= m.target;
                const claimed = meta.claimedMissions.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-3 ${
                      claimed
                        ? 'border-emerald-600/40 bg-emerald-950/35 opacity-85'
                        : ready
                        ? 'border-amber-400/60 bg-amber-950/45'
                        : 'border-slate-700/80 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-slate-100">{m.title}</span>
                      <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-300">
                        {m.type}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-slate-400">{m.objective}</p>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${(cur / m.target) * 100}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-extrabold">
                      <span className="tabular-nums text-slate-300">
                        {cur}/{m.target} · +{m.rewardCoins} coins
                      </span>
                      {claimed ? (
                        <span className="flex items-center gap-1 text-emerald-300">
                          <Check className="h-3.5 w-3.5" /> Mil Gaya
                        </span>
                      ) : ready ? (
                        <button
                          onClick={() => {
                            if (ProgressionManager.claimMission(m.id)) {
                              AudioManager.playSfx('star');
                              flashMsg(`+${m.rewardCoins} coins inaam mil gaya!`);
                            }
                          }}
                          className="cursor-pointer rounded-lg border border-amber-400/60 bg-amber-800/90 px-2.5 py-0.5 text-[11px] text-amber-100"
                        >
                          Claim Inaam
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== ACHIEVEMENTS TAB ==================== */}
          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENTS.map((a) => {
                const done = meta.unlockedAchievements.includes(a.id);
                const cur = Math.min(a.target, meta.stats[a.statKey]);
                return (
                  <div
                    key={a.id}
                    className={`flex items-start gap-2.5 rounded-2xl border p-3 ${
                      done ? 'border-amber-400/60 bg-amber-950/45' : 'border-slate-700/80 bg-slate-900/80'
                    }`}
                  >
                    <Award className={`mt-0.5 h-6 w-6 shrink-0 ${done ? 'text-amber-400' : 'text-slate-500'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-bold text-slate-100">{a.title}</div>
                      <p className="text-xs font-bold text-slate-400">{a.desc}</p>
                      <div className="mt-1 text-[11px] font-extrabold text-teal-300 tabular-nums">
                        {done ? 'Mukammal!' : `${cur}/${a.target}`} · +{a.rewardCoins} coins
                        {a.unlocksBat ? ' · Special Bat!' : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== MINI-GAMES TAB ==================== */}
          {tab === 'minigames' && (
            activeMiniGame === 'bat_targets' ? (
              <BatTargetsMiniGame onDone={() => { setActiveMiniGame(null); refresh(); }} />
            ) : activeMiniGame === 'rune_memory' ? (
              <RuneMemoryMiniGame onDone={() => { setActiveMiniGame(null); refresh(); }} />
            ) : activeMiniGame === 'cloud_hop' ? (
              <CloudHopMiniGame onDone={() => { setActiveMiniGame(null); refresh(); }} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'bat_targets' as const, title: 'Bat Target Challenge', desc: 'Tez reaction se target maaro', best: meta.miniGameBest.bat_targets },
                  { id: 'rune_memory' as const, title: 'Star Rune Memory', desc: 'Jadui nishaan milao', best: meta.miniGameBest.rune_memory },
                  { id: 'cloud_hop' as const, title: 'Cloud Hop Run', desc: 'Timing se rukawatein koodo', best: meta.miniGameBest.cloud_hop },
                ].map((mg) => (
                  <div key={mg.id} className="flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-slate-900/85 p-4 text-center">
                    <div>
                      <Gamepad2 className="mx-auto h-9 w-9 text-teal-400" />
                      <h3 className="mt-2 font-display text-base font-bold text-slate-100">{mg.title}</h3>
                      <p className="mt-1 text-xs font-bold text-slate-400">{mg.desc}</p>
                      <div className="mt-2 text-[11px] font-extrabold text-amber-300 tabular-nums">Best: {mg.best}</div>
                    </div>
                    <button
                      onClick={() => {
                        AudioManager.playSfx('button');
                        setActiveMiniGame(mg.id);
                      }}
                      className="menu-btn-primary mt-3 cursor-pointer rounded-xl bg-gradient-to-b from-emerald-800 to-teal-950 py-2 font-display text-sm font-bold text-amber-100"
                    >
                      Khelein
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
