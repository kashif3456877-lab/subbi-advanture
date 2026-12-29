import type { SpeakerId } from '../game/GameConfig.ts';

export function CharacterAvatar({
  speaker,
  size = 56,
}: {
  speaker: SpeakerId;
  size?: number;
}) {
  if (speaker === 'bobo') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
        <path d="M29 14 Q34 2 40 13" fill="#38bdf8" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="14" cy="36" rx="8" ry="5" fill="#93c5fd" stroke="#1e293b" strokeWidth="2.8" />
        <ellipse cx="50" cy="36" rx="8" ry="5" fill="#93c5fd" stroke="#1e293b" strokeWidth="2.8" />
        <ellipse cx="32" cy="34" rx="19" ry="18" fill="#38bdf8" stroke="#1e293b" strokeWidth="3.2" />
        <ellipse cx="22" cy="39" rx="4" ry="2.5" fill="#fb7185" opacity="0.7" />
        <ellipse cx="42" cy="39" rx="4" ry="2.5" fill="#fb7185" opacity="0.7" />
        <circle cx="25" cy="32" r="5" fill="#fff" stroke="#1e293b" strokeWidth="2.2" />
        <circle cx="39" cy="32" r="5" fill="#fff" stroke="#1e293b" strokeWidth="2.2" />
        <circle cx="25.5" cy="32.5" r="2.3" fill="#0f172a" />
        <circle cx="39.5" cy="32.5" r="2.3" fill="#0f172a" />
        <path d="M26 41 Q32 46 38 41" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (speaker === 'subbi') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
        <path d="M32 10 Q42 -1 47 7 Q38 14 32 10" fill="#4ade80" stroke="#1e293b" strokeWidth="2.6" />
        <rect x="15" y="12" width="34" height="44" rx="14" fill="#d99a56" stroke="#1e293b" strokeWidth="3.2" />
        <rect x="14" y="42" width="36" height="9" rx="4.5" fill="#ef4444" stroke="#1e293b" strokeWidth="2.8" />
        <ellipse cx="26" cy="27" rx="5.5" ry="6" fill="#fff" stroke="#1e293b" strokeWidth="2.3" />
        <ellipse cx="39" cy="27" rx="5.5" ry="6" fill="#fff" stroke="#1e293b" strokeWidth="2.3" />
        <circle cx="27" cy="27.5" r="2.4" fill="#0f172a" />
        <circle cx="40" cy="27.5" r="2.4" fill="#0f172a" />
        <path d="M26 36 Q32 41 38 36" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (speaker === 'shadow_king') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
        <path d="M12 56 L18 28 L46 28 L52 56 Z" fill="#4c1d95" stroke="#1e293b" strokeWidth="3" />
        <ellipse cx="32" cy="34" rx="16" ry="15" fill="#1e1b4b" stroke="#1e293b" strokeWidth="3" />
        <path d="M18 22 L15 8 L25 16 L32 4 L39 16 L49 8 L46 22 Z" fill="#facc15" stroke="#1e293b" strokeWidth="2.5" />
        <path d="M22 31 L30 34 L24 37 Z" fill="#fde047" />
        <path d="M42 31 L34 34 L40 37 Z" fill="#fde047" />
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
    case 'narrator':
    default:
      return 'Kahani Sunane Wala';
  }
}
