import { useState } from 'react';
import type { BoboMood, SpeakerId } from '../game/GameConfig.ts';

const PORTRAIT_URLS = {
  shadow_king: '/src/assets/images/shadow_king_portrait_1798634514509.jpg',
  subbi: '/src/assets/images/subhan_portrait_1798634515196.jpg',
  bobo: '/src/assets/images/bobo_portrait_1798634515828.jpg',
} as const;

function BoboFairyAvatar({
  size,
  mood = 'idle',
  speaking = false,
}: {
  size: number;
  mood?: BoboMood;
  speaking?: boolean;
}) {
  const isHappy = mood === 'happy';
  const isExcited = mood === 'excited';
  const isWorried = mood === 'worried';
  const isSad = mood === 'sad';
  const isAngry = mood === 'angry';
  const isSurprised = mood === 'surprised' || mood === 'scared';
  const isTalking = speaking;

  return (
    <svg width={size} height={size} viewBox="0 0 84 88" className="shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="boboAuraGrad" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.45" />
          <stop offset="58%" stopColor="#2dd4bf" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="boboWingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#2dd4bf" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="boboHairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </linearGradient>
        <linearGradient id="boboDressGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#0e4f66" />
          <stop offset="55%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>
      </defs>

      {/* Soft cyan-turquoise magical glow */}
      <circle cx="42" cy="42" r="39" fill="url(#boboAuraGrad)" />

      {/* Translucent fairy wings */}
      <g opacity="0.92">
        <path
          d="M36 44 C20 26, 6 24, 6 35 C6 46, 22 50, 36 46 Z"
          fill="url(#boboWingGrad)"
          stroke="#bae6fd"
          strokeWidth="1.4"
        />
        <path
          d="M48 44 C64 26, 78 24, 78 35 C78 46, 62 50, 48 46 Z"
          fill="url(#boboWingGrad)"
          stroke="#bae6fd"
          strokeWidth="1.4"
        />
        <path
          d="M37 49 C24 50, 14 58, 17 64 C21 69, 32 63, 38 52 Z"
          fill="url(#boboWingGrad)"
          stroke="#bae6fd"
          strokeWidth="1.2"
        />
        <path
          d="M47 49 C60 50, 70 58, 67 64 C63 69, 52 63, 46 52 Z"
          fill="url(#boboWingGrad)"
          stroke="#bae6fd"
          strokeWidth="1.2"
        />
      </g>

      {/* Flowing back hair + side ponytail curl */}
      <path
        d="M50 22 C63 14, 71 27, 66 40 C63 46, 55 44, 57 37 C59 32, 56 26, 48 28 Z"
        fill="url(#boboHairGrad)"
        stroke="#182436"
        strokeWidth="1.8"
      />
      <path
        d="M27 25 C21 38, 25 50, 33 52 L51 52 C59 50, 62 37, 57 25 Z"
        fill="url(#boboHairGrad)"
        stroke="#182436"
        strokeWidth="1.8"
      />
      {/* Top ahoge swirl */}
      <path
        d="M40 16 Q44 5 51 12 Q47 15 44 17 Z"
        fill="#22d3ee"
        stroke="#182436"
        strokeWidth="1.6"
      />

      {/* Little magical legs & fairy slippers */}
      <path d="M39 67 Q36 74 34 79" stroke="#f8e1d4" strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <path d="M46 67 Q49 74 51 79" stroke="#f8e1d4" strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <ellipse cx="33" cy="80.5" rx="4" ry="2.2" fill="#0f4c64" stroke="#182436" strokeWidth="1.4" />
      <ellipse cx="52" cy="80.5" rx="4" ry="2.2" fill="#0f4c64" stroke="#182436" strokeWidth="1.4" />

      {/* Arms */}
      <path
        d={isExcited || isHappy ? 'M35 49 Q27 44 24 38' : isAngry ? 'M35 49 Q27 54 31 58' : 'M35 49 Q28 54 27 59'}
        stroke="#fdeae0"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={isExcited || isHappy ? 'M49 49 Q57 44 60 38' : isAngry ? 'M49 49 Q57 54 53 58' : 'M49 49 Q56 53 58 49'}
        stroke="#fdeae0"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Layered petal-skirt fairy outfit */}
      <path
        d="M35 55 L29 69 Q35 66 38 71 Q42 68 46 71 Q49 66 55 69 L49 55 Z"
        fill="url(#boboDressGrad)"
        stroke="#182436"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M35 47 Q42 45 49 47 L50 56 Q42 59 34 56 Z"
        fill="#0f766e"
        stroke="#182436"
        strokeWidth="1.6"
      />
      {/* Gold belt + glowing turquoise gem */}
      <path d="M34.5 55.5 Q42 58 49.5 55.5" stroke="#f59e0b" strokeWidth="2.4" fill="none" />
      <circle cx="42" cy="56.5" r="2.2" fill="#67e8f9" stroke="#fde68a" strokeWidth="1" />

      {/* Pointed fairy ears */}
      <polygon points="28,31 23,28 27,35" fill="#f6d2be" stroke="#182436" strokeWidth="1.3" />
      <polygon points="56,31 61,28 57,35" fill="#f6d2be" stroke="#182436" strokeWidth="1.3" />

      {/* Head & soft face */}
      <ellipse cx="42" cy="31" rx="14.5" ry="13.2" fill="#fce4d4" stroke="#182436" strokeWidth="1.8" />
      <ellipse cx="33.5" cy="35" rx="3" ry="1.7" fill="#f472b6" opacity={isExcited || isHappy || isAngry ? 0.55 : 0.35} />
      <ellipse cx="50.5" cy="35" rx="3" ry="1.7" fill="#f472b6" opacity={isExcited || isHappy || isAngry ? 0.55 : 0.35} />

      {/* Curved turquoise bangs */}
      <path
        d="M27 30 C26 17, 37 14, 42 15 C49 14, 58 18, 57 30 Q53 24 49 25 Q46 21 43 26 Q39 21 36 26 Q32 23 27 30 Z"
        fill="url(#boboHairGrad)"
        stroke="#182436"
        strokeWidth="1.6"
      />
      <path d="M32 21 Q42 16 52 21" stroke="#cffafe" strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round" />

      {/* Star-crystal hairpin */}
      <polygon
        points="32,19 33.5,22 36.8,22.5 34.2,24.5 34.8,27.5 32,25.8 29.2,27.5 29.8,24.5 27.2,22.5 30.5,22"
        fill="#fef08a"
        stroke="#0f4c64"
        strokeWidth="0.9"
      />

      {/* Expressive eyes */}
      {isHappy ? (
        <g stroke="#182436" strokeWidth="2.1" strokeLinecap="round" fill="none">
          <path d="M33 32 Q36.5 27.5 40 32" />
          <path d="M44 32 Q47.5 27.5 51 32" />
        </g>
      ) : (
        <g>
          <ellipse cx="36.5" cy="31" rx="3.9" ry={isSurprised ? 5 : 4.4} fill="#fff" stroke="#182436" strokeWidth="1.5" />
          <ellipse cx="47.5" cy="31" rx="3.9" ry={isSurprised ? 5 : 4.4} fill="#fff" stroke="#182436" strokeWidth="1.5" />
          <circle cx="36.8" cy={isSad ? 32 : 31} r={isSurprised ? 2.1 : 2.8} fill="#0284c7" />
          <circle cx="47.8" cy={isSad ? 32 : 31} r={isSurprised ? 2.1 : 2.8} fill="#0284c7" />
          <circle cx="36.8" cy={isSad ? 32 : 31} r="1.4" fill="#090d16" />
          <circle cx="47.8" cy={isSad ? 32 : 31} r="1.4" fill="#090d16" />
          <circle cx="35.7" cy="29.6" r="1.15" fill="#fff" />
          <circle cx="46.7" cy="29.6" r="1.15" fill="#fff" />
        </g>
      )}

      {/* Brows */}
      {isAngry && (
        <g stroke="#0c4a6e" strokeWidth="1.5" strokeLinecap="round">
          <line x1="32.5" y1="24" x2="39" y2="26.5" />
          <line x1="51.5" y1="24" x2="45" y2="26.5" />
        </g>
      )}
      {(isWorried || isSad) && (
        <g stroke="#0c4a6e" strokeWidth="1.5" strokeLinecap="round">
          <line x1="32.5" y1="26" x2="38.5" y2="24" />
          <line x1="51.5" y1="26" x2="45.5" y2="24" />
        </g>
      )}

      {/* Mouth (animates gently when Bobo herself is speaking) */}
      {isTalking ? (
        <ellipse
          cx="42"
          cy="38.2"
          rx="2.9"
          ry="2.6"
          fill="#fb7185"
          stroke="#7f1d1d"
          strokeWidth="1.3"
          className={speaking ? 'animate-pulse' : ''}
        />
      ) : isExcited ? (
        <path d="M38.5 37 Q42 42 45.5 37 Z" fill="#fb7185" stroke="#7f1d1d" strokeWidth="1.3" />
      ) : isSad || isAngry ? (
        <path d="M39 39.5 Q42 36.8 45 39.5" fill="none" stroke="#7f1d1d" strokeWidth="1.5" strokeLinecap="round" />
      ) : isWorried ? (
        <path d="M39 38.5 Q40.5 37 42 38.5 Q43.5 40 45 38.5" fill="none" stroke="#7f1d1d" strokeWidth="1.4" strokeLinecap="round" />
      ) : isSurprised ? (
        <ellipse cx="42" cy="38.5" rx="2.1" ry="2.7" fill="#fb7185" stroke="#7f1d1d" strokeWidth="1.2" />
      ) : (
        <path d="M39 37.5 Q42 40.5 45 37.5" fill="none" stroke="#7f1d1d" strokeWidth="1.5" strokeLinecap="round" />
      )}

      {/* Tiny floating magical sparkles */}
      <circle cx="15" cy="22" r="1.8" fill="#a5f3fc" />
      <circle cx="69" cy="18" r="2.0" fill="#fef08a" />
      <circle cx="71" cy="54" r="1.4" fill="#a5f3fc" />
    </svg>
  );
}

function SubbiFallbackAvatar({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="subbiWoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#eab676" />
          <stop offset="55%" stopColor="#b87338" />
          <stop offset="100%" stopColor="#6b3e1b" />
        </linearGradient>
      </defs>
      <path d="M31 11 Q42 -1 47 7 Q38 14 31 11" fill="#34d399" stroke="#064e3b" strokeWidth="2" />
      <path d="M29 12 Q21 3 18 9 Q23 14 29 12" fill="#10b981" stroke="#064e3b" strokeWidth="1.6" />
      <rect x="15" y="13" width="34" height="44" rx="14" fill="url(#subbiWoodGrad)" stroke="#1e293b" strokeWidth="2.8" />
      <path d="M16 21 C18 11, 35 8, 48 16 C45 19, 36 17, 29 22 C24 18, 19 20, 16 21 Z" fill="#4a2815" stroke="#1e293b" strokeWidth="1.8" />
      <rect x="14" y="42" width="36" height="9" rx="4.5" fill="#991b1b" stroke="#1e293b" strokeWidth="2.4" />
      <circle cx="32" cy="46.5" r="3" fill="#facc15" stroke="#78350f" strokeWidth="1.2" />
      <ellipse cx="26" cy="28.5" rx="5.2" ry="5.8" fill="#fff" stroke="#1e293b" strokeWidth="2.1" />
      <ellipse cx="39" cy="28.5" rx="5.2" ry="5.8" fill="#fff" stroke="#1e293b" strokeWidth="2.1" />
      <circle cx="27" cy="29" r="2.3" fill="#0f172a" />
      <circle cx="40" cy="29" r="2.3" fill="#0f172a" />
      <circle cx="25.8" cy="27.2" r="1" fill="#fff" />
      <circle cx="38.8" cy="27.2" r="1" fill="#fff" />
      <path d="M26 37 Q32 41.5 38 37" fill="none" stroke="#1e293b" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

function ShadowKingFallbackAvatar({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="skBgGrad" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#581c87" />
          <stop offset="65%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#09070f" />
        </radialGradient>
        <linearGradient id="skArmorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="12" fill="url(#skBgGrad)" />
      {/* High armored pauldrons & cloak */}
      <path d="M6 60 L12 36 L22 30 L42 30 L52 36 L58 60 Z" fill="url(#skArmorGrad)" stroke="#6d28d9" strokeWidth="1.3" />
      <path d="M8 40 L20 34 L18 46 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.9" />
      <path d="M56 40 L44 34 L46 46 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.9" />
      {/* Hooded obsidian helm */}
      <path d="M20 39 L19 20 L32 13 L45 20 L44 39 L32 45 Z" fill="#090d16" stroke="#7c3aed" strokeWidth="1.4" />
      {/* Jagged dark iron crown */}
      <path
        d="M19 21 L15 9 L24 16 L28 6 L32 14 L36 6 L40 16 L49 9 L45 21 Z"
        fill="#1e293b"
        stroke="#c084fc"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Glowing violet eyes */}
      <path d="M24 27 L30 29.5 L25 31.5 Z" fill="#e879f9" />
      <path d="M40 27 L34 29.5 L39 31.5 Z" fill="#e879f9" />
      <circle cx="27" cy="29.4" r="1.4" fill="#ffffff" />
      <circle cx="37" cy="29.4" r="1.4" fill="#ffffff" />
    </svg>
  );
}

function PortraitFrame({
  src,
  alt,
  size,
  ringClass,
  speaking,
  fallback,
  moodBadge,
}: {
  src: string;
  alt: string;
  size: number;
  ringClass: string;
  speaking: boolean;
  fallback: React.ReactNode;
  moodBadge?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <div className="shrink-0">{fallback}</div>;
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-2xl border-2 bg-slate-950 transition-all duration-200 ${ringClass} ${
        speaking ? 'scale-[1.05]' : 'scale-100'
      }`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
        draggable={false}
      />
      {moodBadge && (
        <span
          className={`pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 rounded-full border border-slate-950 ${moodBadge}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function boboMoodDot(mood?: BoboMood): string | undefined {
  switch (mood) {
    case 'happy':
    case 'excited':
      return 'bg-emerald-300 shadow-[0_0_8px_#6ee7b7]';
    case 'worried':
    case 'scared':
      return 'bg-amber-300 shadow-[0_0_8px_#fcd34d]';
    case 'sad':
      return 'bg-sky-300 shadow-[0_0_8px_#7dd3fc]';
    case 'angry':
      return 'bg-rose-400 shadow-[0_0_8px_#fb7185]';
    default:
      return undefined;
  }
}

export function CharacterAvatar({
  speaker,
  size = 56,
  mood,
  speaking = false,
}: {
  speaker: SpeakerId;
  size?: number;
  mood?: BoboMood;
  speaking?: boolean;
}) {
  if (speaker === 'bobo') {
    return (
      <PortraitFrame
        src={PORTRAIT_URLS.bobo}
        alt="Bobo the magical fairy"
        size={size}
        speaking={speaking}
        moodBadge={boboMoodDot(mood)}
        ringClass={
          speaking
            ? 'border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.65)]'
            : 'border-teal-500/60 shadow-[0_0_10px_rgba(20,184,166,0.28)]'
        }
        fallback={<BoboFairyAvatar size={size} mood={mood} speaking={speaking} />}
      />
    );
  }

  if (speaker === 'subbi') {
    return (
      <PortraitFrame
        src={PORTRAIT_URLS.subbi}
        alt="Subhan hero portrait"
        size={size}
        speaking={speaking}
        ringClass={
          speaking
            ? 'border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.6)]'
            : 'border-amber-600/55 shadow-[0_0_10px_rgba(217,119,6,0.25)]'
        }
        fallback={<SubbiFallbackAvatar size={size} />}
      />
    );
  }

  if (speaker === 'shadow_king') {
    return (
      <PortraitFrame
        src={PORTRAIT_URLS.shadow_king}
        alt="Shadow King dark monarch portrait"
        size={size}
        speaking={speaking}
        ringClass={
          speaking
            ? 'border-purple-400 shadow-[0_0_24px_rgba(168,85,247,0.78)]'
            : 'border-purple-700/75 shadow-[0_0_12px_rgba(126,34,206,0.38)]'
        }
        fallback={<ShadowKingFallbackAvatar size={size} />}
      />
    );
  }

  if (speaker === 'npc') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="#0f292b" stroke="#2dd4bf" strokeWidth="2.4" />
        <circle cx="32" cy="25" r="10" fill="#fde4d4" stroke="#1e293b" strokeWidth="1.8" />
        <path d="M21 22 C23 12, 41 12, 43 22 Z" fill="#92400e" stroke="#1e293b" strokeWidth="1.6" />
        <path d="M16 54 C18 39, 46 39, 48 54 Z" fill="#0f766e" stroke="#1e293b" strokeWidth="1.8" />
        <circle cx="28.5" cy="25" r="1.5" fill="#0f172a" />
        <circle cx="35.5" cy="25" r="1.5" fill="#0f172a" />
        <path d="M28.5 30 Q32 33 35.5 30" fill="none" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
      <polygon
        points="32,6 39,23 58,24 44,36 48,55 32,45 16,55 20,36 6,24 25,23"
        fill="#fde047"
        stroke="#1e293b"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="30" r="2.5" fill="#1e293b" />
      <circle cx="38" cy="30" r="2.5" fill="#1e293b" />
    </svg>
  );
}

export function getSpeakerLabel(speaker: SpeakerId): string {
  switch (speaker) {
    case 'bobo':
      return 'Bobo';
    case 'subbi':
      return 'Subhan (Tung Tung)';
    case 'shadow_king':
      return 'Shadow King';
    case 'npc':
      return 'Gaon Wala';
    case 'narrator':
    default:
      return 'Kahani Sunane Wala';
  }
}
