import { useEffect, useState } from 'react';
import { Camera, Download, Eye, EyeOff, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AudioManager } from '../game/AudioManager.ts';
import { UIManager } from '../game/UIManager.ts';
import {
  BOBO_ANIM_CATALOG,
  TUNG_ANIM_CATALOG,
} from '../game/three/characterAnimationSystem.ts';
import {
  GameplayAnimBridge,
  type BoboAnimState,
  type TungTungAnimState,
} from '../game/three/gameplayAnimBridge.ts';
import { Character3DStage } from './Character3DStage.tsx';

type Pose = 'idle' | 'celebrate' | 'attack' | 'talk';

export function PhotoModeOverlay({ onClose }: { onClose: () => void }) {
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [zoom, setZoom] = useState(1.2);
  const [pose, setPose] = useState<Pose>('celebrate');
  const [showLabel, setShowLabel] = useState(true);
  const [hideControls, setHideControls] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [studio3D, setStudio3D] = useState(false);
  const [boboPose, setBoboPose] = useState<BoboAnimState>('wave');
  const [tungPose, setTungPose] = useState<TungTungAnimState>('bat_pose');

  useEffect(() => {
    UIManager.getController()?.adjustPhotoCamera(dx, dy, zoom, pose, showLabel);
    if (pose === 'celebrate') {
      GameplayAnimBridge.setStates({ source: 'photo', boboState: 'celebrate', tungState: 'victory' });
    } else if (pose === 'attack') {
      GameplayAnimBridge.setStates({ source: 'photo', boboState: 'react_attack', tungState: 'attack_normal' });
    } else if (pose === 'talk') {
      GameplayAnimBridge.setStates({ source: 'photo', boboState: 'wave', tungState: 'look_bobo' });
    } else {
      GameplayAnimBridge.setStates({ source: 'photo', boboState: 'idle', tungState: 'idle' });
    }
  }, [dx, dy, zoom, pose, showLabel]);

  const capture = () => {
    AudioManager.playSfx('button');
    const url = UIManager.getController()?.capturePhoto();
    if (!url) {
      setSavedNotice('Screenshot capture is platform par available nahi hai.');
      return;
    }
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = `subbi-adventure-photo-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setSavedNotice('Photo save / download ho gaya!');
    } catch {
      setSavedNotice('Photo tayar hai! Browser ne auto-download rok diya.');
    }
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Top minimal bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <div className="rounded-xl border-2 border-slate-900 bg-slate-950/70 px-3 py-1 font-display text-sm font-bold text-amber-300 backdrop-blur-xs">
          PHOTO MODE {savedNotice ? `· ${savedNotice}` : ''}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStudio3D((v) => !v)}
            className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold ${
              studio3D
                ? 'border-teal-400/70 bg-teal-900/90 text-teal-100'
                : 'border-slate-600/60 bg-slate-900/90 text-slate-100'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>{studio3D ? '2D Level' : '3D Studio'}</span>
          </button>
          <button
            onClick={() => setHideControls((v) => !v)}
            aria-label="Toggle UI"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-600/60 bg-slate-900/90 text-slate-100"
          >
            {hideControls ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
          </button>
          <button
            onClick={onClose}
            aria-label="Close Photo Mode"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-rose-400/50 bg-rose-950/90 text-rose-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Optional Interactive 3D Character Studio stage */}
      {studio3D && (
        <div className="pointer-events-auto mx-auto my-2 flex w-full max-w-3xl flex-col gap-2">
          <Character3DStage
            slots={['bobo', 'tung_tung']}
            boboState={boboPose}
            tungState={tungPose}
            heightClass="h-[52dvh] min-h-[240px]"
          />
          {!hideControls && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-slate-100">
              <label className="flex items-center gap-1.5">
                <span className="font-bold text-cyan-300">Bobo:</span>
                <select
                  value={boboPose}
                  onChange={(e) => setBoboPose(e.target.value as BoboAnimState)}
                  className="rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white"
                >
                  {BOBO_ANIM_CATALOG.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                <span className="font-bold text-amber-300">Tung Tung:</span>
                <select
                  value={tungPose}
                  onChange={(e) => setTungPose(e.target.value as TungTungAnimState)}
                  className="rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white"
                >
                  {TUNG_ANIM_CATALOG.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Bottom compact controls */}
      {!hideControls && !studio3D && (
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border-3 border-slate-900 bg-slate-950/78 px-4 py-3 text-white backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <ZoomOut className="h-4 w-4 text-sky-300" />
            <input
              type="range"
              min="0.9"
              max="2.0"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-24 accent-amber-400"
            />
            <ZoomIn className="h-4 w-4 text-sky-300" />
          </div>

          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            <button onClick={() => setDx((x) => x - 35)} className="cursor-pointer rounded-lg bg-white/20 px-2 py-1">←</button>
            <button onClick={() => setDy((y) => y - 28)} className="cursor-pointer rounded-lg bg-white/20 px-2 py-1">↑</button>
            <button onClick={() => setDy((y) => y + 28)} className="cursor-pointer rounded-lg bg-white/20 px-2 py-1">↓</button>
            <button onClick={() => setDx((x) => x + 35)} className="cursor-pointer rounded-lg bg-white/20 px-2 py-1">→</button>
            <button
              onClick={() => { setDx(0); setDy(0); setZoom(1.2); }}
              className="cursor-pointer rounded-lg bg-white/20 p-1"
              aria-label="Reset camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {(['idle', 'celebrate', 'attack', 'talk'] as Pose[]).map((p) => (
              <button
                key={p}
                onClick={() => setPose(p)}
                className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-extrabold capitalize ${
                  pose === p ? 'bg-amber-300 text-slate-950' : 'bg-white/15 text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLabel((v) => !v)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                showLabel ? 'bg-teal-800/90 text-teal-100' : 'bg-white/15 text-white'
              }`}
            >
              Name
            </button>
            <button
              onClick={capture}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-900/90 px-3.5 py-1.5 font-display text-xs font-bold text-amber-100"
            >
              <Camera className="h-4 w-4" />
              <Download className="h-3.5 w-3.5" />
              <span>Capture</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
