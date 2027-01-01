import { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { AudioManager } from '../game/AudioManager.ts';
import { FullscreenManager, type FullscreenState } from '../game/FullscreenManager.ts';

export function useFullscreenState(): FullscreenState {
  const [state, setState] = useState<FullscreenState>(() => FullscreenManager.getState());
  useEffect(() => FullscreenManager.subscribe(setState), []);
  return state;
}

export function FullscreenButton({
  variant = 'menu',
  className = '',
}: {
  variant?: 'icon' | 'menu' | 'modal' | 'settings';
  className?: string;
}) {
  const fs = useFullscreenState();

  const handleClick = () => {
    AudioManager.unlock();
    AudioManager.playSfx('button');
    void FullscreenManager.toggle();
  };

  const label = fs.active ? 'Exit Fullscreen' : 'Full Screen';
  const Icon = fs.active ? Minimize2 : Maximize2;

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        title={label}
        className={`menu-btn-secondary flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 cursor-pointer items-center justify-center rounded-xl bg-slate-900/85 text-slate-100 ${
          fs.active ? 'border-emerald-400/60 text-emerald-200' : ''
        } ${className}`}
      >
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </button>
    );
  }

  if (variant === 'modal') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={`menu-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800/90 py-2.5 sm:py-3 font-display text-base sm:text-lg font-bold ${
          fs.active ? 'border-emerald-400/55 text-emerald-200' : 'text-sky-200'
        } ${className}`}
      >
        <Icon className="h-5 w-5" />
        <span>{label}</span>
      </button>
    );
  }

  if (variant === 'settings') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={`menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap ${
          fs.active
            ? 'border-emerald-400/60 bg-gradient-to-b from-emerald-800 to-teal-950 text-emerald-100'
            : 'bg-slate-800 text-slate-100'
        } ${className}`}
      >
        <Icon className="h-3.5 w-3.5" />
        <span>{fs.active ? 'Exit' : 'Enter'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className={`menu-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900/85 px-3 py-2 font-display text-xs sm:text-sm font-bold backdrop-blur-sm whitespace-nowrap ${
        fs.active ? 'border-emerald-400/60 text-emerald-200' : 'text-slate-100'
      } ${className}`}
    >
      <Icon className="h-4 w-4 text-amber-200" />
      <span>{label}</span>
    </button>
  );
}
