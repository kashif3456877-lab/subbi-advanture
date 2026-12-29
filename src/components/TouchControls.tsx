import { useRef, useState } from 'react';
import { ArrowUp, Sword, Zap } from 'lucide-react';
import { UIManager } from '../game/UIManager.ts';

const JOYSTICK_MAX_RADIUS = 46;
const DEAD_ZONE = 0.14;
const JUMP_THRESHOLD = -0.58;
const CROUCH_THRESHOLD = 0.55;

/**
 * Upgraded 4-way analog mobile touch controls (gameplay only):
 * - Bottom-left joystick: Left/Right analog move, Up = Jump, Down = Crouch (blocks jump).
 * - Bottom-right buttons: RUN, ATTACK (wooden bat combo), JUMP.
 * Full multi-touch via independent pointerId tracking.
 */
export function TouchControls() {
  const ctrl = () => UIManager.getController();
  const baseRef = useRef<HTMLDivElement | null>(null);
  const joystickPointerId = useRef<number | null>(null);
  const joyJumpWasActive = useRef(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [joyDir, setJoyDir] = useState<'none' | 'up' | 'down' | 'left' | 'right'>('none');
  const [jumpActive, setJumpActive] = useState(false);
  const [attackActive, setAttackActive] = useState(false);
  const [runActive, setRunActive] = useState(false);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      const ratio = JOYSTICK_MAX_RADIUS / dist;
      dx *= ratio;
      dy *= ratio;
    }
    setKnobOffset({ x: dx, y: dy });

    const normX = dx / JOYSTICK_MAX_RADIUS;
    const normY = dy / JOYSTICK_MAX_RADIUS;

    let moveX = 0;
    if (Math.abs(normX) >= DEAD_ZONE) {
      const scaled = (Math.abs(normX) - DEAD_ZONE) / (1 - DEAD_ZONE);
      moveX = Math.sign(normX) * Math.min(1, scaled);
    }

    const crouch = normY > CROUCH_THRESHOLD;
    const upJump = !crouch && normY < JUMP_THRESHOLD;

    if (upJump && !joyJumpWasActive.current) {
      ctrl()?.triggerTouchJump();
    } else if (!upJump && joyJumpWasActive.current) {
      ctrl()?.setTouchInput({ jumpHeld: false });
    }
    joyJumpWasActive.current = upJump;

    ctrl()?.setTouchInput({
      moveX,
      moveY: normY,
      crouchHeld: crouch,
      left: false,
      right: false,
      ...(crouch ? { jumpHeld: false } : {}),
    });

    if (crouch) setJoyDir('down');
    else if (upJump) setJoyDir('up');
    else if (moveX < -0.15) setJoyDir('left');
    else if (moveX > 0.15) setJoyDir('right');
    else setJoyDir('none');
  };

  const resetJoystick = () => {
    joystickPointerId.current = null;
    if (joyJumpWasActive.current) {
      joyJumpWasActive.current = false;
      ctrl()?.setTouchInput({ jumpHeld: false });
    }
    setJoyActive(false);
    setJoyDir('none');
    setKnobOffset({ x: 0, y: 0 });
    ctrl()?.setTouchInput({
      moveX: 0,
      moveY: 0,
      crouchHeld: false,
      left: false,
      right: false,
    });
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-4 sm:px-7 sm:pb-6">
      {/* Bottom-left: 4-way Analog Virtual Joystick (Up=Jump, Down=Crouch, L/R=Move) */}
      <div
        ref={baseRef}
        role="application"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          e.preventDefault();
          if (joystickPointerId.current !== null) return;
          joystickPointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setJoyActive(true);
          updateJoystickFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joystickPointerId.current !== e.pointerId) return;
          e.preventDefault();
          updateJoystickFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (joystickPointerId.current !== e.pointerId) return;
          e.preventDefault();
          resetJoystick();
        }}
        onPointerCancel={(e) => {
          if (joystickPointerId.current !== e.pointerId) return;
          resetJoystick();
        }}
        className={`pointer-events-auto relative flex h-34 w-34 sm:h-38 sm:w-38 touch-none items-center justify-center rounded-full border-3 backdrop-blur-sm transition-colors duration-150 ${
          joyDir === 'up'
            ? 'border-emerald-300 bg-slate-900/45 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
            : joyDir === 'down'
            ? 'border-sky-300 bg-slate-900/45 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
            : joyActive
            ? 'border-amber-300/90 bg-slate-900/45 shadow-[0_0_24px_rgba(252,211,77,0.35)]'
            : 'border-white/60 bg-slate-900/32 shadow-[0_8px_24px_rgba(15,23,42,0.35)]'
        }`}
      >
        {/* 4-direction guides */}
        <span
          className={`pointer-events-none absolute top-2 text-xs font-black transition-colors ${
            joyDir === 'up' ? 'text-emerald-300 scale-125' : 'text-white/60'
          }`}
        >
          ▲
        </span>
        <span
          className={`pointer-events-none absolute bottom-2 text-xs font-black transition-colors ${
            joyDir === 'down' ? 'text-sky-300 scale-125' : 'text-white/60'
          }`}
        >
          ▼
        </span>
        <span
          className={`pointer-events-none absolute left-2.5 text-xs font-black transition-colors ${
            joyDir === 'left' ? 'text-amber-300 scale-125' : 'text-white/60'
          }`}
        >
          ◀
        </span>
        <span
          className={`pointer-events-none absolute right-2.5 text-xs font-black transition-colors ${
            joyDir === 'right' ? 'text-amber-300 scale-125' : 'text-white/60'
          }`}
        >
          ▶
        </span>
        <span className="pointer-events-none h-2.5 w-2.5 rounded-full bg-white/30" />

        {/* Movable inner thumb knob */}
        <div
          className={`pointer-events-none absolute h-14 w-14 sm:h-16 sm:w-16 rounded-full border-3 border-slate-900/80 shadow-[0_6px_14px_rgba(15,23,42,0.5),inset_0_3px_4px_rgba(255,255,255,0.75)] ${
            joyDir === 'up'
              ? 'bg-gradient-to-b from-emerald-200 via-emerald-300 to-emerald-500'
              : joyDir === 'down'
              ? 'bg-gradient-to-b from-sky-200 via-sky-300 to-sky-500'
              : joyActive
              ? 'bg-gradient-to-b from-amber-200 via-amber-300 to-amber-500'
              : 'bg-gradient-to-b from-white via-sky-100 to-sky-200'
          }`}
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            transition: joyActive ? 'none' : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>

      {/* Bottom-right: Modern Action Buttons (RUN, ATTACK, JUMP) */}
      <div className="pointer-events-auto flex items-end gap-3 sm:gap-4 touch-none">
        {/* Speed / Run button */}
        <button
          type="button"
          aria-label="Run Speed Boost"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setRunActive(true);
            ctrl()?.setTouchInput({ runHeld: true });
          }}
          onPointerUp={() => {
            setRunActive(false);
            ctrl()?.setTouchInput({ runHeld: false });
          }}
          onPointerCancel={() => {
            setRunActive(false);
            ctrl()?.setTouchInput({ runHeld: false });
          }}
          className={`flex h-15 w-15 sm:h-17 sm:w-17 touch-none flex-col items-center justify-center rounded-full border-3 border-slate-900 font-display text-[10px] font-bold tracking-wider text-slate-950 transition-all duration-100 ${
            runActive
              ? 'scale-92 bg-gradient-to-b from-cyan-200 to-sky-400 shadow-[0_2px_0_#0f172a,0_0_22px_rgba(56,189,248,0.65)]'
              : 'bg-gradient-to-b from-sky-200 to-sky-400 shadow-[0_5px_0_#0f172a,0_10px_20px_rgba(15,23,42,0.35),inset_0_2px_0_rgba(255,255,255,0.7)]'
          }`}
        >
          <Zap className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.8]" />
          <span>RUN</span>
        </button>

        {/* Attack / Wooden Bat Combo button */}
        <button
          type="button"
          aria-label="Swing Wooden Bat"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setAttackActive(true);
            ctrl()?.triggerTouchAttack();
          }}
          onPointerUp={() => setAttackActive(false)}
          onPointerCancel={() => setAttackActive(false)}
          className={`flex h-18 w-18 sm:h-20 sm:w-20 touch-none flex-col items-center justify-center rounded-full border-3 border-slate-900 font-display text-[10px] sm:text-[11px] font-bold tracking-wider text-slate-950 transition-all duration-100 ${
            attackActive
              ? 'scale-92 bg-gradient-to-b from-amber-300 to-orange-500 shadow-[0_2px_0_#0f172a,0_0_24px_rgba(251,146,60,0.65)]'
              : 'bg-gradient-to-b from-amber-200 via-amber-300 to-orange-400 shadow-[0_5px_0_#0f172a,0_10px_22px_rgba(15,23,42,0.38),inset_0_2px_0_rgba(255,255,255,0.72)]'
          }`}
        >
          <Sword className="h-7 w-7 sm:h-8 sm:w-8 stroke-[2.8]" />
          <span>BAT</span>
        </button>

        {/* Primary Large Jump button */}
        <button
          type="button"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setJumpActive(true);
            ctrl()?.triggerTouchJump();
          }}
          onPointerUp={() => {
            setJumpActive(false);
            ctrl()?.setTouchInput({ jumpHeld: false });
          }}
          onPointerCancel={() => {
            setJumpActive(false);
            ctrl()?.setTouchInput({ jumpHeld: false });
          }}
          className={`flex h-22 w-22 sm:h-25 sm:w-25 touch-none flex-col items-center justify-center rounded-full border-3.5 border-slate-900 font-display text-xs font-bold tracking-wider text-slate-950 transition-all duration-100 ${
            jumpActive
              ? 'scale-92 bg-gradient-to-b from-emerald-300 to-emerald-500 shadow-[0_2px_0_#0f172a,0_0_28px_rgba(52,211,153,0.7)]'
              : 'bg-gradient-to-b from-emerald-200 via-emerald-400 to-emerald-500 shadow-[0_6px_0_#0f172a,0_14px_26px_rgba(15,23,42,0.42),inset_0_2.5px_0_rgba(255,255,255,0.75)]'
          }`}
        >
          <ArrowUp className="h-9 w-9 sm:h-11 sm:w-11 stroke-[3.3]" />
          <span>JUMP</span>
        </button>
      </div>
    </div>
  );
}
