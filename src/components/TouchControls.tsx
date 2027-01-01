import { useRef, useState } from 'react';
import { ArrowUp, Sword, Wind, Zap } from 'lucide-react';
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
  const [dodgeActive, setDodgeActive] = useState(false);
  const [runActive, setRunActive] = useState(false);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const maxRadius = Math.max(28, Math.min(JOYSTICK_MAX_RADIUS, rect.width * 0.34));
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      const ratio = maxRadius / dist;
      dx *= ratio;
      dy *= ratio;
    }
    setKnobOffset({ x: dx, y: dy });

    const normX = dx / maxRadius;
    const normY = dy / maxRadius;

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
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between"
      style={{
        paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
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
        onLostPointerCapture={(e) => {
          if (joystickPointerId.current !== e.pointerId) return;
          resetJoystick();
        }}
        className={`pointer-events-auto relative flex h-26 w-26 sm:h-32 sm:w-32 md:h-36 md:w-36 touch-none items-center justify-center rounded-full border-3 backdrop-blur-sm transition-colors duration-150 ${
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
          className={`pointer-events-none absolute h-11 w-11 sm:h-14 sm:w-14 md:h-16 md:w-16 rounded-full border-2 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.2)] ${
            joyDir === 'up'
              ? 'border-emerald-400/75 bg-gradient-to-b from-emerald-800/90 to-emerald-950/95'
              : joyDir === 'down'
              ? 'border-teal-400/75 bg-gradient-to-b from-teal-800/90 to-slate-950/95'
              : joyActive
              ? 'border-amber-400/75 bg-gradient-to-b from-amber-700/85 to-stone-950/95'
              : 'border-slate-300/40 bg-gradient-to-b from-slate-700/80 to-slate-950/90'
          }`}
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            transition: joyActive ? 'none' : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>

      {/* Bottom-right: Modern Action Buttons (DODGE, RUN, ATTACK, JUMP) */}
      <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2.5 md:gap-3.5 touch-none">
        {/* Dodge Dash button */}
        <button
          type="button"
          aria-label="Dodge Dash"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDodgeActive(true);
            ctrl()?.triggerTouchDodge();
          }}
          onPointerUp={() => setDodgeActive(false)}
          onPointerCancel={() => setDodgeActive(false)}
          onLostPointerCapture={() => setDodgeActive(false)}
          className={`flex h-11 w-11 sm:h-13 sm:w-13 md:h-15 md:w-15 touch-none flex-col items-center justify-center rounded-full border-2 font-display text-[8px] sm:text-[9px] md:text-[10px] font-bold tracking-wider backdrop-blur-sm transition-all duration-100 ${
            dodgeActive
              ? 'scale-92 border-purple-300 bg-purple-900/90 text-purple-100 shadow-[0_0_20px_rgba(139,92,246,0.45)]'
              : 'border-purple-400/45 bg-slate-950/72 text-purple-200 shadow-[0_6px_18px_rgba(0,0,0,0.55)]'
          }`}
        >
          <Wind className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 stroke-[2.5]" />
          <span>DASH</span>
        </button>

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
          onLostPointerCapture={() => {
            setRunActive(false);
            ctrl()?.setTouchInput({ runHeld: false });
          }}
          className={`flex h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 touch-none flex-col items-center justify-center rounded-full border-2 font-display text-[8px] sm:text-[9px] md:text-[10px] font-bold tracking-wider backdrop-blur-sm transition-all duration-100 ${
            runActive
              ? 'scale-92 border-teal-300 bg-teal-900/90 text-teal-100 shadow-[0_0_22px_rgba(45,212,191,0.45)]'
              : 'border-teal-400/45 bg-slate-950/72 text-teal-200 shadow-[0_6px_18px_rgba(0,0,0,0.55)]'
          }`}
        >
          <Zap className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 stroke-[2.5]" />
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
          onLostPointerCapture={() => setAttackActive(false)}
          className={`flex h-15 w-15 sm:h-18 sm:w-18 md:h-20 md:w-20 touch-none flex-col items-center justify-center rounded-full border-2 font-display text-[9px] sm:text-[10px] md:text-[11px] font-bold tracking-wider backdrop-blur-sm transition-all duration-100 ${
            attackActive
              ? 'scale-92 border-amber-300 bg-amber-800/90 text-amber-50 shadow-[0_0_24px_rgba(217,178,95,0.55)]'
              : 'border-amber-400/55 bg-slate-950/78 text-amber-200 shadow-[0_8px_22px_rgba(0,0,0,0.6)]'
          }`}
        >
          <Sword className="h-5.5 w-5.5 sm:h-7 sm:w-7 md:h-8 md:w-8 stroke-[2.5]" />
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
          onLostPointerCapture={() => {
            setJumpActive(false);
            ctrl()?.setTouchInput({ jumpHeld: false });
          }}
          className={`flex h-18 w-18 sm:h-22 sm:w-22 md:h-25 md:w-25 touch-none flex-col items-center justify-center rounded-full border-2 font-display text-[10px] sm:text-xs font-bold tracking-wider backdrop-blur-sm transition-all duration-100 ${
            jumpActive
              ? 'scale-92 border-emerald-300 bg-emerald-800/92 text-amber-50 shadow-[0_0_28px_rgba(52,211,153,0.45)]'
              : 'border-emerald-400/55 bg-emerald-950/78 text-emerald-100 shadow-[0_10px_26px_rgba(0,0,0,0.65)]'
          }`}
        >
          <ArrowUp className="h-7 w-7 sm:h-9 sm:w-9 md:h-11 md:w-11 stroke-[3]" />
          <span>JUMP</span>
        </button>
      </div>
    </div>
  );
}
