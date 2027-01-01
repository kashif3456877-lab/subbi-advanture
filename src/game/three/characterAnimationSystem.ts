import * as THREE from 'three';
import type { BoundCharacterRig, MorphBinding } from './characterRigInspector.ts';
import type { BoboAnimState, TungTungAnimState } from './gameplayAnimBridge.ts';
import {
  createFairyMagicFX,
  type FairyMagicFXHandle,
  type FairyWingShaderHandle,
} from './fairyMagicSystem.ts';

export type AnyCharAnimState = BoboAnimState | TungTungAnimState;

export interface AnimStateDescriptor<T extends string = string> {
  id: T;
  label: string;
  group: string;
  oneShot?: boolean;
  duration?: number;
}

export const BOBO_ANIM_CATALOG: AnimStateDescriptor<BoboAnimState>[] = [
  // Idle
  { id: 'idle', label: 'Idle Hover', group: 'Idle' },
  // Flight
  { id: 'fly', label: 'Fairy Flight', group: 'Flight' },
  { id: 'fly_fast', label: 'Fast Flight', group: 'Flight' },
  { id: 'fly_up', label: 'Fly Up', group: 'Flight' },
  { id: 'fly_down', label: 'Fly Down', group: 'Flight' },
  { id: 'turn_left', label: 'Bank Left', group: 'Flight' },
  { id: 'turn_right', label: 'Bank Right', group: 'Flight' },
  { id: 'takeoff', label: 'Take Off', group: 'Flight', oneShot: true, duration: 1.05 },
  { id: 'land', label: 'Soft Land', group: 'Flight', oneShot: true, duration: 0.95 },
  // Emotions
  { id: 'wave', label: 'Wave Hello', group: 'Emotions', oneShot: true, duration: 2.3 },
  { id: 'happy_dance', label: 'Happy Dance', group: 'Emotions' },
  { id: 'excited', label: 'Excited', group: 'Emotions' },
  { id: 'laugh', label: 'Laughing', group: 'Emotions' },
  { id: 'surprised', label: 'Surprised', group: 'Emotions', oneShot: true, duration: 1.3 },
  { id: 'worried', label: 'Worried', group: 'Emotions' },
  { id: 'sad', label: 'Sad', group: 'Emotions' },
  { id: 'cry', label: 'Crying', group: 'Emotions' },
  { id: 'angry', label: 'Angry', group: 'Emotions' },
  { id: 'celebrate', label: 'Celebrate', group: 'Emotions', oneShot: true, duration: 2.6 },
  // Gameplay Reactions
  { id: 'follow', label: 'Follow Subhan', group: 'Gameplay' },
  { id: 'danger_look', label: 'Look at Danger', group: 'Gameplay' },
  { id: 'react_attack', label: 'React: Attack', group: 'Gameplay', oneShot: true, duration: 0.85 },
  { id: 'react_jump', label: 'React: Jump', group: 'Gameplay', oneShot: true, duration: 0.85 },
  { id: 'react_hurt', label: 'React: Hurt', group: 'Gameplay', oneShot: true, duration: 1.0 },
  { id: 'boss_defeated', label: 'Boss Defeated!', group: 'Gameplay', oneShot: true, duration: 3.0 },
  { id: 'player_died', label: 'Sad / Fallen', group: 'Gameplay' },
];

export const TUNG_ANIM_CATALOG: AnimStateDescriptor<TungTungAnimState>[] = [
  // Idle
  { id: 'idle', label: 'Idle Breathe', group: 'Idle' },
  { id: 'bat_pose', label: 'Confident Bat Pose', group: 'Idle', oneShot: true, duration: 2.2 },
  { id: 'look_bobo', label: 'Look at Bobo', group: 'Idle' },
  // Movement
  { id: 'walk', label: 'Walk', group: 'Movement' },
  { id: 'run', label: 'Run', group: 'Movement' },
  { id: 'jump', label: 'Jump', group: 'Movement', oneShot: true, duration: 0.9 },
  { id: 'fall', label: 'Fall', group: 'Movement' },
  { id: 'land', label: 'Land', group: 'Movement', oneShot: true, duration: 0.55 },
  { id: 'turn_left', label: 'Turn Left', group: 'Movement' },
  { id: 'turn_right', label: 'Turn Right', group: 'Movement' },
  { id: 'crouch', label: 'Crouch', group: 'Movement' },
  { id: 'dodge', label: 'Dodge Roll/Dash', group: 'Movement', oneShot: true, duration: 0.65 },
  { id: 'climb', label: 'Climb', group: 'Movement' },
  { id: 'swim', label: 'Swim', group: 'Movement' },
  // Combat
  { id: 'attack_normal', label: 'Bat Swing', group: 'Combat', oneShot: true, duration: 0.78 },
  { id: 'attack_fast', label: 'Fast Strike', group: 'Combat', oneShot: true, duration: 0.52 },
  { id: 'attack_heavy', label: 'Heavy Overhead', group: 'Combat', oneShot: true, duration: 1.15 },
  { id: 'attack_spin', label: '360° Spin Attack', group: 'Combat', oneShot: true, duration: 1.05 },
  { id: 'hit_react', label: 'Hit Reaction', group: 'Combat', oneShot: true, duration: 0.55 },
  { id: 'victory', label: 'Victory', group: 'Combat', oneShot: true, duration: 2.8 },
  { id: 'defeat', label: 'Defeat', group: 'Combat' },
];

const BOBO_MAP = new Map(BOBO_ANIM_CATALOG.map((d) => [d.id, d]));
const TUNG_MAP = new Map(TUNG_ANIM_CATALOG.map((d) => [d.id, d]));

interface Vec3Target {
  x: number;
  y: number;
  z: number;
}

interface PoseTarget {
  rootPos: Vec3Target;
  rootRot: Vec3Target;
  hipsRot: Vec3Target;
  spineRot: Vec3Target;
  chestRot: Vec3Target;
  neckRot: Vec3Target;
  headRot: Vec3Target;
  lArmRot: Vec3Target;
  lForearmRot: Vec3Target;
  rArmRot: Vec3Target;
  rForearmRot: Vec3Target;
  rHandRot: Vec3Target;
  lLegRot: Vec3Target;
  lShinRot: Vec3Target;
  rLegRot: Vec3Target;
  rShinRot: Vec3Target;
  wingFreq: number;
  wingAmp: number;
  wingPitch: number;
  wingSweep: number;
  sparkle: number;
  morphSmile: number;
  morphLaugh: number;
  morphSad: number;
  morphAngry: number;
  morphSurprised: number;
  morphWorried: number;
  morphMouth: number;
  /** Keep grounded feet / hips vertical compensation */
  rootScaleY: number;
  /** Subtle volume-preserving horizontal breath compensation */
  rootScaleXZ: number;
}

function createPose(): PoseTarget {
  return {
    rootPos: { x: 0, y: 0, z: 0 },
    rootRot: { x: 0, y: 0, z: 0 },
    hipsRot: { x: 0, y: 0, z: 0 },
    spineRot: { x: 0, y: 0, z: 0 },
    chestRot: { x: 0, y: 0, z: 0 },
    neckRot: { x: 0, y: 0, z: 0 },
    headRot: { x: 0, y: 0, z: 0 },
    lArmRot: { x: 0, y: 0, z: 0 },
    lForearmRot: { x: 0, y: 0, z: 0 },
    rArmRot: { x: 0, y: 0, z: 0 },
    rForearmRot: { x: 0, y: 0, z: 0 },
    rHandRot: { x: 0, y: 0, z: 0 },
    lLegRot: { x: 0, y: 0, z: 0 },
    lShinRot: { x: 0, y: 0, z: 0 },
    rLegRot: { x: 0, y: 0, z: 0 },
    rShinRot: { x: 0, y: 0, z: 0 },
    wingFreq: 8.5,
    wingAmp: 0.44,
    wingPitch: 0.14,
    wingSweep: 0.34,
    sparkle: 0.72,
    morphSmile: 0.2,
    morphLaugh: 0,
    morphSad: 0,
    morphAngry: 0,
    morphSurprised: 0,
    morphWorried: 0,
    morphMouth: 0,
    rootScaleY: 1,
    rootScaleXZ: 1,
  };
}

function zeroPose(p: PoseTarget): void {
  p.rootPos.x = 0; p.rootPos.y = 0; p.rootPos.z = 0;
  p.rootRot.x = 0; p.rootRot.y = 0; p.rootRot.z = 0;
  p.hipsRot.x = 0; p.hipsRot.y = 0; p.hipsRot.z = 0;
  p.spineRot.x = 0; p.spineRot.y = 0; p.spineRot.z = 0;
  p.chestRot.x = 0; p.chestRot.y = 0; p.chestRot.z = 0;
  p.neckRot.x = 0; p.neckRot.y = 0; p.neckRot.z = 0;
  p.headRot.x = 0; p.headRot.y = 0; p.headRot.z = 0;
  p.lArmRot.x = 0; p.lArmRot.y = 0; p.lArmRot.z = 0;
  p.lForearmRot.x = 0; p.lForearmRot.y = 0; p.lForearmRot.z = 0;
  p.rArmRot.x = 0; p.rArmRot.y = 0; p.rArmRot.z = 0;
  p.rForearmRot.x = 0; p.rForearmRot.y = 0; p.rForearmRot.z = 0;
  p.rHandRot.x = 0; p.rHandRot.y = 0; p.rHandRot.z = 0;
  p.lLegRot.x = 0; p.lLegRot.y = 0; p.lLegRot.z = 0;
  p.lShinRot.x = 0; p.lShinRot.y = 0; p.lShinRot.z = 0;
  p.rLegRot.x = 0; p.rLegRot.y = 0; p.rLegRot.z = 0;
  p.rShinRot.x = 0; p.rShinRot.y = 0; p.rShinRot.z = 0;
  p.wingFreq = 8.5;
  p.wingAmp = 0.44;
  p.wingPitch = 0.14;
  p.wingSweep = 0.34;
  p.sparkle = 0.65;
  p.morphSmile = 0;
  p.morphLaugh = 0;
  p.morphSad = 0;
  p.morphAngry = 0;
  p.morphSurprised = 0;
  p.morphWorried = 0;
  p.morphMouth = 0;
  p.rootScaleY = 1;
  p.rootScaleXZ = 1;
}

function lerpVec(cur: Vec3Target, target: Vec3Target, k: number): void {
  cur.x += (target.x - cur.x) * k;
  cur.y += (target.y - cur.y) * k;
  cur.z += (target.z - cur.z) * k;
}

function lerpPose(cur: PoseTarget, target: PoseTarget, k: number): void {
  lerpVec(cur.rootPos, target.rootPos, k);
  lerpVec(cur.rootRot, target.rootRot, k);
  lerpVec(cur.hipsRot, target.hipsRot, k);
  lerpVec(cur.spineRot, target.spineRot, k);
  lerpVec(cur.chestRot, target.chestRot, k);
  lerpVec(cur.neckRot, target.neckRot, k);
  lerpVec(cur.headRot, target.headRot, k);
  lerpVec(cur.lArmRot, target.lArmRot, k);
  lerpVec(cur.lForearmRot, target.lForearmRot, k);
  lerpVec(cur.rArmRot, target.rArmRot, k);
  lerpVec(cur.rForearmRot, target.rForearmRot, k);
  lerpVec(cur.rHandRot, target.rHandRot, k);
  lerpVec(cur.lLegRot, target.lLegRot, k);
  lerpVec(cur.lShinRot, target.lShinRot, k);
  lerpVec(cur.rLegRot, target.rLegRot, k);
  lerpVec(cur.rShinRot, target.rShinRot, k);
  cur.wingFreq += (target.wingFreq - cur.wingFreq) * k;
  cur.wingAmp += (target.wingAmp - cur.wingAmp) * k;
  cur.wingPitch += (target.wingPitch - cur.wingPitch) * k;
  cur.wingSweep += (target.wingSweep - cur.wingSweep) * k;
  cur.sparkle += (target.sparkle - cur.sparkle) * k;
  cur.morphSmile += (target.morphSmile - cur.morphSmile) * k;
  cur.morphLaugh += (target.morphLaugh - cur.morphLaugh) * k;
  cur.morphSad += (target.morphSad - cur.morphSad) * k;
  cur.morphAngry += (target.morphAngry - cur.morphAngry) * k;
  cur.morphSurprised += (target.morphSurprised - cur.morphSurprised) * k;
  cur.morphWorried += (target.morphWorried - cur.morphWorried) * k;
  cur.morphMouth += (target.morphMouth - cur.morphMouth) * k;
  cur.rootScaleY += (target.rootScaleY - cur.rootScaleY) * k;
  cur.rootScaleXZ += (target.rootScaleXZ - cur.rootScaleXZ) * k;
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * Evaluates BOBO's target pose across all 26 idle, flight, emotion, and gameplay reaction states.
 */
function sampleBoboPose(state: BoboAnimState, t: number, st: number, out: PoseTarget): void {
  zeroPose(out);
  const breathe = Math.sin(t * 2.05);
  const sway = Math.sin(t * 1.05);
  const tilt = Math.sin(t * 0.78 + 0.6);

  // Graceful fairy baseline float with organic body sway and continuous fluttering wings
  out.rootPos.y = Math.sin(t * 1.95) * 0.068 + Math.sin(t * 3.9) * 0.012;
  out.rootPos.x = Math.sin(t * 0.92) * 0.028;
  out.rootPos.z = Math.cos(t * 0.68) * 0.014;
  out.rootRot.z = -Math.cos(t * 0.92) * 0.036;
  out.rootRot.x = Math.sin(t * 1.45) * 0.028;
  out.rootRot.y = Math.sin(t * 0.62) * 0.05;
  out.chestRot.x = 0.035 + breathe * 0.022;
  out.headRot.z = tilt * 0.085;
  out.headRot.y = sway * 0.095;
  out.lArmRot.z = 0.22 + breathe * 0.045;
  out.rArmRot.z = -0.22 - breathe * 0.045;
  out.lLegRot.x = 0.12 + Math.sin(t * 1.85) * 0.05;
  out.rLegRot.x = 0.22 + Math.sin(t * 1.85 + 1.1) * 0.055;
  out.wingFreq = 10.6;
  out.wingAmp = 0.44;
  out.wingPitch = 0.12;
  out.wingSweep = 0.34;
  out.sparkle = 0.76;
  out.morphSmile = 0.35;

  switch (state) {
    case 'idle':
      break;

    case 'fly':
      out.rootPos.y = Math.sin(t * 3.1) * 0.08;
      out.rootRot.x = 0.22;
      out.spineRot.x = 0.12;
      out.headRot.x = -0.18;
      out.lArmRot.x = -0.45;
      out.rArmRot.x = -0.45;
      out.lLegRot.x = 0.38;
      out.rLegRot.x = 0.46;
      out.wingFreq = 13.5;
      out.wingAmp = 0.6;
      out.wingSweep = 0.44;
      out.sparkle = 0.72;
      out.morphSmile = 0.45;
      break;

    case 'fly_fast':
      out.rootPos.y = Math.sin(t * 4.5) * 0.06;
      out.rootRot.x = 0.42;
      out.spineRot.x = 0.18;
      out.headRot.x = -0.36;
      out.lArmRot.x = 0.55;
      out.lArmRot.z = 0.32;
      out.rArmRot.x = 0.55;
      out.rArmRot.z = -0.32;
      out.lLegRot.x = 0.58;
      out.rLegRot.x = 0.65;
      out.wingFreq = 19.0;
      out.wingAmp = 0.68;
      out.wingSweep = 0.56;
      out.sparkle = 1.0;
      out.morphSmile = 0.65;
      break;

    case 'fly_up':
      out.rootPos.y = 0.12 + Math.sin(t * 4.2) * 0.07;
      out.rootRot.x = -0.14;
      out.headRot.x = -0.18;
      out.lArmRot.z = 0.55;
      out.rArmRot.z = -0.55;
      out.lLegRot.x = 0.25;
      out.rLegRot.x = 0.42;
      out.wingFreq = 17.0;
      out.wingAmp = 0.66;
      out.sparkle = 0.85;
      break;

    case 'fly_down':
      out.rootPos.y = -0.06 + Math.sin(t * 2.5) * 0.05;
      out.rootRot.x = 0.28;
      out.headRot.x = 0.16;
      out.lArmRot.z = 0.72;
      out.rArmRot.z = -0.72;
      out.wingFreq = 7.2;
      out.wingAmp = 0.36;
      out.wingPitch = -0.1;
      out.sparkle = 0.5;
      break;

    case 'turn_left':
      out.rootRot.z = 0.28;
      out.rootRot.y = 0.25;
      out.headRot.y = 0.22;
      out.wingFreq = 12.5;
      out.wingAmp = 0.56;
      out.sparkle = 0.68;
      break;

    case 'turn_right':
      out.rootRot.z = -0.28;
      out.rootRot.y = -0.25;
      out.headRot.y = -0.22;
      out.wingFreq = 12.5;
      out.wingAmp = 0.56;
      out.sparkle = 0.68;
      break;

    case 'takeoff': {
      const p = Math.min(1, st / 1.05);
      const lift = easeOutBack(p);
      out.rootPos.y = p < 0.22 ? -0.09 * Math.sin((p / 0.22) * Math.PI) : lift * 0.22;
      out.rootRot.x = p < 0.22 ? 0.18 : -0.16 * (1 - p);
      out.lArmRot.z = 0.6 * lift;
      out.rArmRot.z = -0.6 * lift;
      out.wingFreq = 18.0;
      out.wingAmp = 0.7;
      out.sparkle = 0.95;
      out.morphSmile = 0.6;
      break;
    }

    case 'land': {
      const p = Math.min(1, st / 0.95);
      const drop = 1 - easeInOut(p);
      out.rootPos.y = drop * 0.18 - Math.sin(p * Math.PI) * 0.05;
      out.rootScaleY = 1 - Math.sin(p * Math.PI) * 0.06;
      out.lLegRot.x = drop * 0.35;
      out.rLegRot.x = drop * 0.35;
      out.lArmRot.z = 0.45 * drop + 0.18;
      out.rArmRot.z = -0.45 * drop - 0.18;
      out.wingFreq = 10.5 - p * 3.0;
      out.wingAmp = 0.55 - p * 0.15;
      break;
    }

    case 'wave': {
      const p = Math.min(1, st / 2.3);
      const raise = p < 0.18 ? easeInOut(p / 0.18) : p > 0.82 ? 1 - easeInOut((p - 0.82) / 0.18) : 1;
      const wag = Math.sin(st * 11.5) * 0.42 * raise;
      out.rootPos.y = 0.06 + Math.sin(st * 4.2) * 0.04;
      out.rootRot.z = -0.06 * raise;
      out.headRot.z = 0.18 * raise;
      out.headRot.y = 0.08 * raise;
      out.rArmRot.z = -2.15 * raise + wag * 0.65;
      out.rArmRot.x = -0.25 * raise;
      out.rForearmRot.z = wag;
      out.lArmRot.z = 0.35;
      out.wingFreq = 12.8;
      out.wingAmp = 0.58;
      out.sparkle = 0.88;
      out.morphSmile = 0.95;
      out.morphMouth = 0.25 * raise;
      break;
    }

    case 'happy_dance':
      out.rootPos.y = 0.08 + Math.abs(Math.sin(t * 6.5)) * 0.1;
      out.rootPos.x = Math.sin(t * 3.25) * 0.09;
      out.rootRot.y = Math.sin(t * 3.25) * 0.42;
      out.rootRot.z = Math.sin(t * 6.5) * 0.12;
      out.hipsRot.z = Math.sin(t * 6.5) * 0.18;
      out.headRot.z = -Math.sin(t * 6.5) * 0.2;
      out.lArmRot.z = 1.15 + Math.sin(t * 6.5) * 0.55;
      out.rArmRot.z = -1.15 + Math.sin(t * 6.5) * 0.55;
      out.lLegRot.x = Math.sin(t * 6.5) * 0.28;
      out.rLegRot.x = -Math.sin(t * 6.5) * 0.28;
      out.wingFreq = 14.5;
      out.wingAmp = 0.64;
      out.sparkle = 1.0;
      out.morphSmile = 0.9;
      out.morphLaugh = 0.5;
      break;

    case 'excited':
      out.rootPos.y = 0.09 + Math.abs(Math.sin(t * 9.5)) * 0.09;
      out.rootRot.x = -0.06;
      out.headRot.z = Math.sin(t * 7.2) * 0.12;
      out.lArmRot.z = 1.75 + Math.sin(t * 9.5) * 0.35;
      out.rArmRot.z = -1.75 - Math.sin(t * 9.5) * 0.35;
      out.wingFreq = 18.0;
      out.wingAmp = 0.72;
      out.sparkle = 1.15;
      out.morphSmile = 1.0;
      out.morphMouth = 0.4;
      break;

    case 'laugh':
      out.rootPos.y = 0.05 + Math.abs(Math.sin(t * 11.0)) * 0.045;
      out.chestRot.x = -0.14 + Math.sin(t * 11.0) * 0.06;
      out.headRot.x = -0.22 + Math.sin(t * 11.0) * 0.08;
      out.lArmRot.x = -0.55;
      out.lArmRot.z = 0.18;
      out.rArmRot.x = -0.55;
      out.rArmRot.z = -0.18;
      out.wingFreq = 13.0;
      out.wingAmp = 0.56;
      out.sparkle = 0.85;
      out.morphLaugh = 1.0;
      out.morphSmile = 0.75;
      out.morphMouth = 0.55 + Math.sin(t * 11.0) * 0.2;
      break;

    case 'surprised': {
      const p = Math.min(1, st / 1.3);
      const pop = p < 0.18 ? easeOutBack(p / 0.18) : 1 - (p - 0.18) * 0.25;
      out.rootPos.y = 0.14 * pop;
      out.rootRot.x = -0.18 * pop;
      out.lArmRot.z = 1.35 * pop;
      out.rArmRot.z = -1.35 * pop;
      out.wingFreq = 17.5;
      out.wingAmp = 0.72;
      out.sparkle = 0.9;
      out.morphSurprised = pop;
      out.morphMouth = 0.65 * pop;
      break;
    }

    case 'worried':
      out.rootPos.y = 0.02 + Math.sin(t * 2.0) * 0.03;
      out.chestRot.x = 0.14;
      out.headRot.x = 0.14;
      out.headRot.y = Math.sin(t * 2.6) * 0.26;
      out.lArmRot.x = -0.55;
      out.rArmRot.x = -0.55;
      out.lArmRot.z = 0.12;
      out.rArmRot.z = -0.12;
      out.wingFreq = 6.8;
      out.wingAmp = 0.34;
      out.wingPitch = -0.18;
      out.sparkle = 0.25;
      out.morphWorried = 1.0;
      out.morphSad = 0.45;
      break;

    case 'sad':
      out.rootPos.y = -0.05 + Math.sin(t * 1.4) * 0.025;
      out.spineRot.x = 0.18;
      out.chestRot.x = 0.14;
      out.headRot.x = 0.3;
      out.headRot.z = Math.sin(t * 1.1) * 0.07;
      out.lArmRot.z = 0.08;
      out.rArmRot.z = -0.08;
      out.wingFreq = 4.6;
      out.wingAmp = 0.24;
      out.wingPitch = -0.34;
      out.sparkle = 0.15;
      out.morphSad = 1.0;
      break;

    case 'cry':
      out.rootPos.y = -0.06 + Math.abs(Math.sin(t * 5.2)) * 0.025;
      out.spineRot.x = 0.22;
      out.chestRot.x = 0.18 + Math.sin(t * 5.2) * 0.06;
      out.headRot.x = 0.34;
      out.headRot.y = Math.sin(t * 3.8) * 0.1;
      out.lArmRot.x = -1.25;
      out.rArmRot.x = -1.25;
      out.lArmRot.z = -0.18;
      out.rArmRot.z = 0.18;
      out.wingFreq = 3.8;
      out.wingAmp = 0.18;
      out.wingPitch = -0.4;
      out.sparkle = 0.1;
      out.morphSad = 1.0;
      out.morphMouth = 0.35;
      break;

    case 'angry':
      out.rootPos.y = 0.05 + Math.sin(t * 7.5) * 0.025;
      out.rootRot.x = 0.12;
      out.chestRot.x = 0.12;
      out.headRot.x = 0.12;
      out.headRot.y = Math.sin(t * 16.0) * 0.04;
      out.lArmRot.z = 0.65;
      out.lArmRot.x = -0.4;
      out.rArmRot.z = -0.65;
      out.rArmRot.x = -0.4;
      out.wingFreq = 16.5;
      out.wingAmp = 0.48;
      out.wingPitch = 0.32;
      out.sparkle = 0.72;
      out.morphAngry = 1.0;
      break;

    case 'celebrate':
    case 'boss_defeated': {
      out.rootPos.y = 0.14 + Math.abs(Math.sin(t * 6.0)) * 0.14;
      out.rootRot.y = st * 2.1;
      out.rootRot.x = -0.08;
      out.lArmRot.z = 2.05 + Math.sin(t * 8.0) * 0.25;
      out.rArmRot.z = -2.05 - Math.sin(t * 8.0) * 0.25;
      out.wingFreq = 17.5;
      out.wingAmp = 0.74;
      out.sparkle = 1.35;
      out.morphSmile = 1.0;
      out.morphLaugh = 0.65;
      out.morphMouth = 0.35;
      break;
    }

    case 'follow':
      out.rootPos.y = Math.sin(t * 3.5) * 0.06;
      out.rootRot.x = 0.16;
      out.headRot.x = -0.1;
      out.lArmRot.z = 0.3;
      out.rArmRot.z = -0.3;
      out.wingFreq = 12.2;
      out.wingAmp = 0.54;
      out.sparkle = 0.62;
      out.morphSmile = 0.45;
      break;

    case 'danger_look':
      out.rootPos.y = 0.07 + Math.sin(t * 5.0) * 0.03;
      out.rootRot.x = 0.1;
      out.headRot.y = Math.sin(t * 3.2) * 0.38;
      out.lArmRot.z = 0.52;
      out.rArmRot.z = -0.52;
      out.wingFreq = 14.5;
      out.wingAmp = 0.5;
      out.sparkle = 0.58;
      out.morphWorried = 0.8;
      out.morphAngry = 0.3;
      break;

    case 'react_attack': {
      const p = Math.min(1, st / 0.85);
      const cheer = Math.sin(p * Math.PI);
      out.rootPos.y = 0.08 + cheer * 0.12;
      out.rootRot.x = -0.12 * cheer;
      out.rArmRot.z = -1.65 * cheer;
      out.lArmRot.z = 1.15 * cheer;
      out.wingFreq = 15.5;
      out.wingAmp = 0.68;
      out.sparkle = 0.95;
      out.morphSmile = 0.7;
      break;
    }

    case 'react_jump': {
      const p = Math.min(1, st / 0.85);
      const arc = Math.sin(p * Math.PI);
      out.rootPos.y = arc * 0.24;
      out.lArmRot.z = 1.3 * arc;
      out.rArmRot.z = -1.3 * arc;
      out.wingFreq = 16.5;
      out.wingAmp = 0.7;
      out.sparkle = 0.9;
      out.morphSmile = 0.8;
      break;
    }

    case 'react_hurt': {
      const p = Math.min(1, st / 1.0);
      const flinch = Math.sin(p * Math.PI);
      out.rootPos.y = -0.04 * flinch;
      out.rootRot.x = -0.22 * flinch;
      out.lArmRot.x = -0.9 * flinch;
      out.rArmRot.x = -0.9 * flinch;
      out.wingFreq = 14.0;
      out.wingAmp = 0.45;
      out.sparkle = 0.28;
      out.morphWorried = 1.0;
      out.morphSurprised = 0.55 * flinch;
      break;
    }

    case 'player_died':
      out.rootPos.y = -0.12 + Math.sin(t * 1.3) * 0.02;
      out.spineRot.x = 0.28;
      out.headRot.x = 0.36;
      out.lArmRot.x = -1.1;
      out.rArmRot.x = -1.1;
      out.wingFreq = 3.2;
      out.wingAmp = 0.16;
      out.wingPitch = -0.42;
      out.sparkle = 0.12;
      out.morphSad = 1.0;
      break;
  }
}

/**
 * Evaluates TUNG TUNG's target pose across all 21 idle, movement, and combat states.
 * Guarantees anticipation → strike → follow-through → recovery on attacks,
 * full 360° spin attack, grounded feet while standing/walking, and solid bat hold.
 */
function sampleTungPose(
  state: TungTungAnimState,
  t: number,
  st: number,
  out: PoseTarget,
  isPreservedUnrigged: boolean,
): void {
  zeroPose(out);
  // Harmonically related periods (4.4s breath, 8.8s weight shift, 13.2s glance) for a seamless natural loop
  const tau = Math.PI * 2;
  const breath = Math.sin((t * tau) / 4.4) * 0.82 + Math.sin((t * tau * 2) / 4.4 - 0.5) * 0.18;
  const shift = Math.sin((t * tau) / 8.8);
  const drift = Math.sin((t * tau) / 13.2 + 0.4);
  const microNod = Math.sin((t * tau) / 4.4 - 0.45);

  if (isPreservedUnrigged) {
    // Non-destructive whole-body idle keeping 100% original Tung Tung silhouette & proportions
    // Volume-preserving subtle chest breath + gentle grounded weight shift
    out.rootScaleY = 1 + breath * 0.011;
    out.rootScaleXZ = 1 - breath * 0.0045;
    out.rootPos.x = shift * 0.011;
    out.rootRot.z = -shift * 0.016;
    out.rootRot.x = breath * 0.012 + microNod * 0.006;
    out.rootRot.y = drift * 0.036 + shift * 0.018;
  } else {
    // Rigged character: calm breathing, subtle shoulder/chest expansion, gentle weight shifts & natural head glance
    out.rootScaleY = 1 + breath * 0.006;
    out.rootScaleXZ = 1 - breath * 0.0025;
    out.hipsRot.z = shift * 0.024;
    out.hipsRot.y = shift * 0.038;
    out.hipsRot.x = breath * 0.008;
    out.spineRot.x = 0.012 + breath * 0.022;
    out.spineRot.z = -shift * 0.012;
    out.chestRot.x = breath * 0.018;
    out.chestRot.y = -shift * 0.032;
    out.neckRot.x = microNod * 0.016;
    out.headRot.y = drift * 0.09 + shift * 0.025;
    out.headRot.x = -breath * 0.018 + microNod * 0.018;
    out.headRot.z = shift * 0.016;
    // Calm relaxed arms (minimal drift so he never looks stiff or robotic)
    out.rArmRot.x = -0.14 + breath * 0.022;
    out.rArmRot.z = -0.06 - breath * 0.012;
    out.rHandRot.x = Math.sin((t * tau) / 8.8 + 0.6) * 0.025;
    out.lArmRot.x = 0.04 - breath * 0.018;
    out.lArmRot.z = 0.08 + breath * 0.018;
  }

  switch (state) {
    case 'idle':
      break;

    case 'bat_pose': {
      const p = Math.min(1, st / 2.2);
      const lift = p < 0.22 ? easeInOut(p / 0.22) : p > 0.78 ? 1 - easeInOut((p - 0.78) / 0.22) : 1;
      out.hipsRot.y = -0.2 * lift;
      out.chestRot.y = 0.28 * lift;
      out.chestRot.x = -0.06 * lift;
      out.headRot.y = -0.12 * lift;
      out.rArmRot.x = -1.35 * lift;
      out.rArmRot.z = -0.35 * lift;
      out.rHandRot.z = 0.35 * lift;
      out.lArmRot.z = 0.42 * lift;
      out.lArmRot.x = -0.22 * lift;
      break;
    }

    case 'look_bobo':
      out.chestRot.y = 0.22;
      out.headRot.y = 0.42;
      out.headRot.x = -0.14;
      out.headRot.z = 0.08;
      out.rArmRot.x = -0.32;
      break;

    case 'walk': {
      const w = t * 5.6;
      const s = Math.sin(w);
      out.rootPos.y = Math.abs(Math.cos(w)) * 0.038;
      out.hipsRot.z = s * 0.06;
      out.hipsRot.y = s * 0.12;
      out.chestRot.y = -s * 0.14;
      out.spineRot.x = 0.07;
      out.lLegRot.x = s * 0.44;
      out.lShinRot.x = Math.max(0, -s) * 0.38;
      out.rLegRot.x = -s * 0.44;
      out.rShinRot.x = Math.max(0, s) * 0.38;
      out.lArmRot.x = -s * 0.38;
      out.rArmRot.x = -0.2 + s * 0.32;
      break;
    }

    case 'run': {
      const w = t * 9.8;
      const s = Math.sin(w);
      out.rootPos.y = Math.abs(Math.cos(w)) * 0.085;
      out.spineRot.x = 0.24;
      out.chestRot.y = -s * 0.22;
      out.hipsRot.y = s * 0.2;
      out.lLegRot.x = s * 0.78;
      out.lShinRot.x = Math.max(0, -s) * 0.65;
      out.rLegRot.x = -s * 0.78;
      out.rShinRot.x = Math.max(0, s) * 0.65;
      out.lArmRot.x = -s * 0.68;
      out.rArmRot.x = -0.35 + s * 0.55;
      break;
    }

    case 'jump': {
      const p = Math.min(1, st / 0.9);
      if (p < 0.18) {
        // Anticipation crouch
        const c = p / 0.18;
        out.rootPos.y = -0.1 * c;
        out.rootScaleY = 1 - 0.1 * c;
        out.spineRot.x = 0.22 * c;
      } else {
        const air = (p - 0.18) / 0.82;
        const arc = Math.sin(air * Math.PI);
        out.rootPos.y = arc * 0.42;
        out.rootScaleY = 1 + (air < 0.35 ? 0.06 * arc : 0);
        out.spineRot.x = -0.12 * arc;
        out.lLegRot.x = -0.45 * arc;
        out.rLegRot.x = 0.28 * arc;
        out.lArmRot.z = 0.75 * arc;
        out.rArmRot.x = -1.1 * arc;
      }
      break;
    }

    case 'fall':
      out.rootPos.y = Math.sin(t * 6.0) * 0.04;
      out.spineRot.x = -0.15;
      out.lArmRot.z = 1.25;
      out.rArmRot.z = -1.0;
      out.lLegRot.x = 0.22;
      out.rLegRot.x = -0.26;
      break;

    case 'land': {
      const p = Math.min(1, st / 0.55);
      const squash = Math.sin(p * Math.PI);
      out.rootPos.y = -0.12 * squash;
      out.rootScaleY = 1 - 0.12 * squash;
      out.spineRot.x = 0.25 * squash;
      out.lLegRot.x = -0.3 * squash;
      out.rLegRot.x = -0.3 * squash;
      break;
    }

    case 'turn_left':
      out.rootRot.y = 0.38;
      out.rootRot.z = 0.08;
      out.headRot.y = 0.2;
      break;

    case 'turn_right':
      out.rootRot.y = -0.38;
      out.rootRot.z = -0.08;
      out.headRot.y = -0.2;
      break;

    case 'crouch':
      out.rootPos.y = -0.22;
      out.rootScaleY = 0.88;
      out.spineRot.x = 0.3;
      out.headRot.x = -0.24;
      out.lLegRot.x = -0.52;
      out.lShinRot.x = 0.65;
      out.rLegRot.x = -0.52;
      out.rShinRot.x = 0.65;
      out.rArmRot.x = -0.4;
      break;

    case 'dodge': {
      const p = Math.min(1, st / 0.65);
      const dash = Math.sin(p * Math.PI);
      out.rootPos.x = Math.sin(p * Math.PI) * 0.34;
      out.rootPos.y = -0.08 * dash;
      out.rootRot.z = -0.35 * dash;
      out.spineRot.x = 0.28 * dash;
      out.rArmRot.x = -0.65 * dash;
      out.lArmRot.z = 0.55 * dash;
      break;
    }

    case 'climb': {
      const w = t * 5.2;
      out.rootPos.y = Math.sin(w) * 0.06;
      out.spineRot.x = 0.14;
      out.lArmRot.x = -1.6 + Math.sin(w) * 0.55;
      out.rArmRot.x = -1.6 - Math.sin(w) * 0.55;
      out.lLegRot.x = -0.45 - Math.sin(w) * 0.42;
      out.rLegRot.x = -0.45 + Math.sin(w) * 0.42;
      break;
    }

    case 'swim': {
      const w = t * 4.2;
      out.rootPos.y = 0.12 + Math.sin(w) * 0.08;
      out.rootRot.x = 1.05;
      out.headRot.x = -0.78;
      out.lArmRot.x = -1.4 + Math.cos(w) * 0.8;
      out.rArmRot.x = -1.4 - Math.cos(w) * 0.8;
      out.lLegRot.x = Math.sin(w * 2) * 0.42;
      out.rLegRot.x = -Math.sin(w * 2) * 0.42;
      break;
    }

    case 'attack_normal': {
      // Anticipation (0..0.28) → Strike (0.28..0.52) → Follow-through & recovery (0.52..1)
      const p = Math.min(1, st / 0.78);
      if (p < 0.28) {
        const k = easeInOut(p / 0.28);
        out.hipsRot.y = -0.48 * k;
        out.chestRot.y = -0.45 * k;
        out.rArmRot.x = -1.1 * k;
        out.rArmRot.z = -0.72 * k;
        out.rootPos.z = -0.06 * k;
      } else if (p < 0.52) {
        const k = easeOutBack((p - 0.28) / 0.24);
        out.hipsRot.y = -0.48 + 1.12 * k;
        out.chestRot.y = -0.45 + 1.08 * k;
        out.rArmRot.x = -1.1 + 0.35 * k;
        out.rArmRot.z = -0.72 + 1.55 * k;
        out.rootPos.z = 0.14 * k;
      } else {
        const k = easeInOut((p - 0.52) / 0.48);
        out.hipsRot.y = 0.64 * (1 - k);
        out.chestRot.y = 0.63 * (1 - k);
        out.rArmRot.x = -0.75 * (1 - k) - 0.26 * k;
        out.rArmRot.z = 0.83 * (1 - k) - 0.18 * k;
        out.rootPos.z = 0.14 * (1 - k);
      }
      break;
    }

    case 'attack_fast': {
      const p = Math.min(1, st / 0.52);
      const snap = Math.sin(p * Math.PI);
      out.hipsRot.y = Math.sin(p * Math.PI * 2) * 0.45;
      out.chestRot.y = Math.sin(p * Math.PI * 2) * 0.52;
      out.rArmRot.x = -0.95 * snap;
      out.rArmRot.z = -0.4 + Math.sin(p * Math.PI * 2) * 1.15;
      out.rootPos.z = 0.12 * snap;
      break;
    }

    case 'attack_heavy': {
      // Deep overhead anticipation → earth-shattering smash → recoil recovery
      const p = Math.min(1, st / 1.15);
      if (p < 0.38) {
        const k = easeInOut(p / 0.38);
        out.rootPos.y = 0.04 * k;
        out.spineRot.x = -0.28 * k;
        out.chestRot.x = -0.2 * k;
        out.rArmRot.x = -2.55 * k;
        out.lArmRot.x = -1.7 * k;
        out.rHandRot.x = -0.25 * k;
      } else if (p < 0.56) {
        const k = easeOutBack((p - 0.38) / 0.18);
        out.rootPos.y = -0.1 * k;
        out.rootScaleY = 1 - 0.08 * k;
        out.spineRot.x = -0.28 + 0.72 * k;
        out.chestRot.x = -0.2 + 0.52 * k;
        out.rArmRot.x = -2.55 + 2.15 * k;
        out.lArmRot.x = -1.7 + 1.45 * k;
        out.rootPos.z = 0.2 * k;
      } else {
        const k = easeInOut((p - 0.56) / 0.44);
        out.rootPos.y = -0.1 * (1 - k);
        out.rootScaleY = 0.92 + 0.08 * k;
        out.spineRot.x = 0.44 * (1 - k);
        out.chestRot.x = 0.32 * (1 - k);
        out.rArmRot.x = -0.4 * (1 - k) - 0.26 * k;
        out.lArmRot.x = -0.25 * (1 - k);
        out.rootPos.z = 0.2 * (1 - k);
      }
      break;
    }

    case 'attack_spin': {
      // Full 360° spinning whirlwind wooden bat attack!
      const p = Math.min(1, st / 1.05);
      if (p < 0.18) {
        const k = easeInOut(p / 0.18);
        out.rootRot.y = -0.45 * k;
        out.rArmRot.z = -1.45 * k;
        out.rArmRot.x = -0.35 * k;
        out.spineRot.x = 0.16 * k;
      } else if (p < 0.78) {
        const sp = easeInOut((p - 0.18) / 0.6);
        out.rootRot.y = -0.45 + (Math.PI * 2 + 0.45) * sp;
        out.rArmRot.z = -1.55;
        out.rArmRot.x = -0.28;
        out.lArmRot.z = 1.05;
        out.spineRot.x = 0.18;
        out.rootPos.y = Math.sin(sp * Math.PI) * 0.08;
      } else {
        const k = easeInOut((p - 0.78) / 0.22);
        out.rootRot.y = 0;
        out.rArmRot.z = -1.55 * (1 - k) - 0.18 * k;
        out.lArmRot.z = 1.05 * (1 - k) + 0.16 * k;
        out.spineRot.x = 0.18 * (1 - k);
      }
      break;
    }

    case 'hit_react': {
      const p = Math.min(1, st / 0.55);
      const flinch = Math.sin(p * Math.PI);
      out.rootPos.z = -0.14 * flinch;
      out.spineRot.x = -0.32 * flinch;
      out.headRot.x = -0.24 * flinch;
      out.lArmRot.z = 0.68 * flinch;
      out.rArmRot.z = -0.58 * flinch;
      out.morphSurprised = flinch;
      break;
    }

    case 'victory':
      out.rootPos.y = Math.abs(Math.sin(t * 5.2)) * 0.12;
      out.chestRot.x = -0.1;
      out.rArmRot.x = -2.3 + Math.sin(t * 5.2) * 0.2;
      out.rArmRot.z = -0.3;
      out.lArmRot.z = 1.55 + Math.sin(t * 5.2) * 0.25;
      out.morphSmile = 1.0;
      break;

    case 'defeat':
      out.rootPos.y = -0.26;
      out.rootScaleY = 0.92;
      out.spineRot.x = 0.45;
      out.headRot.x = 0.35;
      out.lArmRot.x = -0.25;
      out.rArmRot.x = 0.18;
      out.morphSad = 1.0;
      break;
  }
}

function matchEmbeddedClip(clips: THREE.AnimationClip[], desiredState: string): THREE.AnimationClip | null {
  if (clips.length === 0) return null;
  const s = desiredState.toLowerCase();
  const exact = clips.find((c) => c.name.toLowerCase() === s);
  if (exact) return exact;

  const keywords: string[] =
    s === 'attack_normal' ? ['attack', 'swing', 'hit', 'slash'] :
    s === 'attack_fast' ? ['fast', 'quick', 'combo', 'attack'] :
    s === 'attack_heavy' ? ['heavy', 'smash', 'overhead', 'slam'] :
    s === 'attack_spin' ? ['spin', 'whirlwind', 'special'] :
    s === 'hit_react' ? ['hurt', 'hit', 'damage', 'react'] :
    s === 'happy_dance' ? ['dance', 'happy', 'joy'] :
    s === 'boss_defeated' || s === 'victory' ? ['victory', 'celebrate', 'win', 'cheer'] :
    s === 'player_died' || s === 'defeat' ? ['die', 'dead', 'defeat', 'fall'] :
    s === 'fly_fast' || s === 'fly_up' || s === 'fly_down' ? ['fly', 'hover'] :
    s === 'bat_pose' ? ['pose', 'idle'] :
    s === 'look_bobo' ? ['look', 'idle'] :
    [s.replace(/_/g, ''), s.split('_')[0]];

  for (const kw of keywords) {
    const found = clips.find((c) => c.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return null;
}

const _euler = new THREE.Euler();
const _deltaQuat = new THREE.Quaternion();
const _targetLocal = new THREE.Vector3();
const _objWorld = new THREE.Vector3();

function applyAdditiveRot(
  obj: THREE.Object3D | null,
  restQuats: Map<THREE.Object3D, THREE.Quaternion>,
  rx: number,
  ry: number,
  rz: number,
): void {
  if (!obj) return;
  const rest = restQuats.get(obj);
  if (!rest) return;
  _euler.set(rx, ry, rz, 'XYZ');
  _deltaQuat.setFromEuler(_euler);
  obj.quaternion.copy(rest).multiply(_deltaQuat);
}

function setMorphGroup(list: MorphBinding[], weight: number): void {
  const clamped = Math.max(0, Math.min(1, weight));
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.mesh.morphTargetInfluences) {
      b.mesh.morphTargetInfluences[b.index] = clamped;
    }
  }
}

export interface CharacterAnimatorHandle {
  setState: (state: AnyCharAnimState, options?: { force?: boolean; loop?: boolean }) => void;
  getState: () => AnyCharAnimState;
  setLookTarget: (worldPos: THREE.Vector3 | null) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export interface CharacterAnimatorOptions {
  wingShader?: FairyWingShaderHandle | null;
  isLowPower?: boolean;
}

/**
 * Attaches a smooth Animation State Machine, continuous synchronized fairy wing flapping
 * (both wing bones AND non-destructive GPU wing shader), atmospheric dark-fantasy magic VFX
 * (aura, pulsing wing halos, twinkling stars, fairy dust, fading motion trail, soft light),
 * blinking, morph expressions, and solid hand bat hold onto any Bobo or Tung Tung GLB.
 */
export function createCharacterAnimator(
  rig: BoundCharacterRig,
  mixer: THREE.AnimationMixer | null,
  embeddedClips: THREE.AnimationClip[],
  sparkleHost: THREE.Group,
  onPlayClip?: (clip: THREE.AnimationClip | null) => void,
  options?: CharacterAnimatorOptions,
): CharacterAnimatorHandle {
  const isBobo = rig.report.slot === 'bobo';
  const isPreservedUnrigged = rig.report.status === 'preserved_idle' || rig.report.status === 'static_pivot';
  const wingShader = options?.wingShader ?? null;
  const isLowPower = Boolean(options?.isLowPower);

  let currentState: AnyCharAnimState = 'idle';
  let stateTime = 0;
  let totalTime = Math.random() * 10; // gentle phase desync if multiple views exist
  let wingPhase = Math.random() * Math.PI * 2;
  let oneShotActive = false;
  let lookTarget: THREE.Vector3 | null = null;
  let lookYaw = 0;
  let lookPitch = 0;

  // Natural blinking timer
  let blinkTimer = 1.8 + Math.random() * 2.8;
  let blinkElapsed = -1;

  const curPose = createPose();
  const targetPose = createPose();

  // Atmospheric dark-fantasy magical VFX suite exclusively for Bobo
  const fairyFX: FairyMagicFXHandle | null = isBobo
    ? createFairyMagicFX(sparkleHost, 1.0, rig.wingBackSign, isLowPower)
    : null;

  const rootRestPos = rig.restPositions.get(rig.root)?.clone() ?? rig.root.position.clone();
  const rootRestScale = rig.root.scale.clone();

  // Only drive procedural bone/root transforms on channels NOT currently overridden by an embedded clip
  let activeEmbeddedClip: THREE.AnimationClip | null = null;

  const setState = (next: AnyCharAnimState, options?: { force?: boolean; loop?: boolean }) => {
    if (!options?.force && next === currentState && !oneShotActive) return;
    currentState = next;
    stateTime = 0;
    const desc = isBobo ? BOBO_MAP.get(next as BoboAnimState) : TUNG_MAP.get(next as TungTungAnimState);
    oneShotActive = Boolean(desc?.oneShot && !options?.loop);

    // Crossfade matching embedded GLB clip when present!
    if (mixer && embeddedClips.length > 0 && onPlayClip) {
      const matched = matchEmbeddedClip(embeddedClips, next);
      if (matched && matched !== activeEmbeddedClip) {
        activeEmbeddedClip = matched;
        onPlayClip(matched);
      }
    }
  };

  const update = (dt: number) => {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    totalTime += safeDt;
    stateTime += safeDt;

    // Return smoothly to idle after one-shot animations finish
    if (oneShotActive) {
      const desc = isBobo ? BOBO_MAP.get(currentState as BoboAnimState) : TUNG_MAP.get(currentState as TungTungAnimState);
      if (desc?.duration && stateTime >= desc.duration) {
        setState('idle', { force: true });
      }
    }

    // Sample procedural target pose & blend exponentially (zero sudden jumps!)
    if (isBobo) {
      sampleBoboPose(currentState as BoboAnimState, totalTime, stateTime, targetPose);
    } else {
      sampleTungPose(currentState as TungTungAnimState, totalTime, stateTime, targetPose, isPreservedUnrigged);
    }

    const blend = 1 - Math.exp(-7.5 * safeDt);
    lerpPose(curPose, targetPose, blend);

    // Smooth head / subtle glance look-at toward partner or camera
    let goalYaw = 0;
    let goalPitch = 0;
    if (lookTarget && (rig.bones.head || rig.root)) {
      const refObj = rig.bones.head ?? rig.root;
      refObj.getWorldPosition(_objWorld);
      _targetLocal.copy(lookTarget).sub(_objWorld);
      if (rig.root.parent) {
        const horiz = Math.hypot(_targetLocal.x, _targetLocal.z);
        if (horiz > 0.05) {
          const worldYaw = Math.atan2(_targetLocal.x, _targetLocal.z);
          const rootWorldY = rig.root.parent.rotation.y + rig.root.rotation.y;
          let rel = worldYaw - rootWorldY;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          goalYaw = THREE.MathUtils.clamp(rel, -0.45, 0.45);
          goalPitch = THREE.MathUtils.clamp(-Math.atan2(_targetLocal.y, horiz), -0.26, 0.26);
        }
      }
    }
    lookYaw += (goalYaw - lookYaw) * (1 - Math.exp(-4.2 * safeDt));
    lookPitch += (goalPitch - lookPitch) * (1 - Math.exp(-4.2 * safeDt));

    // Apply whole-root motion with exact ground compensation so feet stay flush at y = 0
    const heightFactor = Math.max(0.25, Math.min(2.5, rig.height));
    const footLift = isBobo ? 0 : -rig.bounds.min.y * (curPose.rootScaleY - 1);
    const rootLookYaw = isPreservedUnrigged && !rig.bones.head ? lookYaw * 0.28 : 0;
    const bobOffsetY = curPose.rootPos.y * heightFactor * (isBobo ? 0.55 : 0.45);

    rig.root.position.set(
      rootRestPos.x + curPose.rootPos.x * heightFactor * 0.55,
      rootRestPos.y + bobOffsetY + footLift,
      rootRestPos.z + curPose.rootPos.z * heightFactor * 0.55,
    );
    rig.root.scale.set(
      rootRestScale.x * curPose.rootScaleXZ,
      rootRestScale.y * curPose.rootScaleY,
      rootRestScale.z * curPose.rootScaleXZ,
    );
    applyAdditiveRot(
      rig.root,
      rig.restQuats,
      curPose.rootRot.x,
      curPose.rootRot.y + rootLookYaw,
      curPose.rootRot.z,
    );

    // Apply skeletal/node rotations only when no embedded clip is actively overriding bones
    const driveBones = !activeEmbeddedClip || rig.report.status === 'multi_part';
    if (driveBones) {
      applyAdditiveRot(rig.bones.hips, rig.restQuats, curPose.hipsRot.x, curPose.hipsRot.y, curPose.hipsRot.z);
      applyAdditiveRot(rig.bones.spine, rig.restQuats, curPose.spineRot.x, curPose.spineRot.y, curPose.spineRot.z);
      applyAdditiveRot(rig.bones.chest, rig.restQuats, curPose.chestRot.x, curPose.chestRot.y, curPose.chestRot.z);
      applyAdditiveRot(rig.bones.neck, rig.restQuats, curPose.neckRot.x, curPose.neckRot.y, curPose.neckRot.z);
      applyAdditiveRot(
        rig.bones.head,
        rig.restQuats,
        curPose.headRot.x + lookPitch * 0.55,
        curPose.headRot.y + lookYaw * 0.62,
        curPose.headRot.z,
      );

      applyAdditiveRot(rig.bones.leftUpperArm, rig.restQuats, curPose.lArmRot.x, curPose.lArmRot.y, curPose.lArmRot.z);
      applyAdditiveRot(rig.bones.leftForearm, rig.restQuats, curPose.lForearmRot.x, curPose.lForearmRot.y, curPose.lForearmRot.z);
      applyAdditiveRot(rig.bones.rightUpperArm, rig.restQuats, curPose.rArmRot.x, curPose.rArmRot.y, curPose.rArmRot.z);
      applyAdditiveRot(rig.bones.rightForearm, rig.restQuats, curPose.rForearmRot.x, curPose.rForearmRot.y, curPose.rForearmRot.z);
      applyAdditiveRot(rig.bones.rightHand, rig.restQuats, curPose.rHandRot.x, curPose.rHandRot.y, curPose.rHandRot.z);

      applyAdditiveRot(rig.bones.leftUpperLeg, rig.restQuats, curPose.lLegRot.x, curPose.lLegRot.y, curPose.lLegRot.z);
      applyAdditiveRot(rig.bones.leftLowerLeg, rig.restQuats, curPose.lShinRot.x, curPose.lShinRot.y, curPose.lShinRot.z);
      applyAdditiveRot(rig.bones.rightUpperLeg, rig.restQuats, curPose.rLegRot.x, curPose.rLegRot.y, curPose.rLegRot.z);
      applyAdditiveRot(rig.bones.rightLowerLeg, rig.restQuats, curPose.rShinRot.x, curPose.rShinRot.y, curPose.rShinRot.z);
    }

    // Continuous synchronized dual-wing flapping for BOBO (ALWAYS alive, even during embedded clips/talking!)
    let flapNorm = 0;
    if (isBobo) {
      // Gentle natural beat cadence variation (no robotic metronome or frozen wings)
      const cadenceMod = 0.88 + 0.16 * Math.sin(totalTime * 0.85) + 0.08 * Math.sin(totalTime * 1.9 + 1.1);
      wingPhase += safeDt * curPose.wingFreq * cadenceMod;
      // Soft double-beat fairy grace: full main sweep + subtle elastic follow-through
      const flapRaw = Math.sin(wingPhase) * 0.88 + Math.sin(wingPhase * 2 - 0.5) * 0.12;
      flapNorm = flapRaw;
      const fig8 = Math.cos(wingPhase * 2) * 0.075;

      if (rig.bones.leftWings.length > 0 || rig.bones.rightWings.length > 0) {
        const sweepOffset = curPose.wingSweep + flapRaw * curPose.wingAmp;
        for (const lw of rig.bones.leftWings) {
          applyAdditiveRot(lw, rig.restQuats, curPose.wingPitch + fig8, -Math.max(0.06, sweepOffset), flapRaw * 0.13);
        }
        for (const rw of rig.bones.rightWings) {
          applyAdditiveRot(rw, rig.restQuats, curPose.wingPitch + fig8, Math.max(0.06, sweepOffset), -flapRaw * 0.13);
        }
      }

      if (wingShader) {
        const shaderAngle = (flapRaw * curPose.wingAmp * 1.02) + 0.1;
        const wingGlow = THREE.MathUtils.clamp((0.46 + (0.5 + 0.5 * flapRaw) * 0.34) * curPose.sparkle, 0.22, 1.05);
        wingShader.setFlap(shaderAngle, wingGlow, totalTime);
      }

      // Keep aura, wing glow halos, stars, and trail centered cleanly on Bobo's floating torso
      sparkleHost.position.set(
        curPose.rootPos.x * 0.55,
        curPose.rootPos.y * 0.55,
        curPose.rootPos.z * 0.55,
      );
    }

    // Secondary hair/tail/sash sway
    if (rig.bones.tails.length > 0) {
      const tailSway = Math.sin(totalTime * 2.4 + 0.5) * 0.12;
      for (const tail of rig.bones.tails) {
        applyAdditiveRot(tail, rig.restQuats, Math.abs(tailSway) * 0.3, 0, tailSway);
      }
    }
    if (rig.bones.hair.length > 0) {
      const hairSway = Math.sin(totalTime * 2.2) * 0.07;
      for (const hObj of rig.bones.hair) {
        applyAdditiveRot(hObj, rig.restQuats, hairSway * 0.35, 0, hairSway);
      }
    }

    // Natural blinking morph targets (when supported by the GLB)
    let blinkWeight = 0;
    blinkTimer -= safeDt;
    if (blinkTimer <= 0 && blinkElapsed < 0) {
      blinkElapsed = 0;
    }
    if (blinkElapsed >= 0) {
      blinkElapsed += safeDt;
      const dur = 0.15;
      if (blinkElapsed < dur) {
        blinkWeight = Math.sin((blinkElapsed / dur) * Math.PI);
      } else {
        blinkElapsed = -1;
        blinkTimer = Math.random() < 0.22 ? 0.22 : 2.6 + Math.random() * 2.8;
      }
    }
    if (rig.morphs.blink.length > 0) setMorphGroup(rig.morphs.blink, blinkWeight);
    if (rig.morphs.blinkLeft.length > 0) setMorphGroup(rig.morphs.blinkLeft, blinkWeight);
    if (rig.morphs.blinkRight.length > 0) setMorphGroup(rig.morphs.blinkRight, blinkWeight);

    // Facial expressions via morph targets (only applied if the model actually defines them)
    if (rig.morphs.smile.length > 0) setMorphGroup(rig.morphs.smile, curPose.morphSmile);
    if (rig.morphs.laugh.length > 0) setMorphGroup(rig.morphs.laugh, curPose.morphLaugh);
    if (rig.morphs.sad.length > 0) setMorphGroup(rig.morphs.sad, curPose.morphSad);
    if (rig.morphs.angry.length > 0) setMorphGroup(rig.morphs.angry, curPose.morphAngry);
    if (rig.morphs.surprised.length > 0) setMorphGroup(rig.morphs.surprised, curPose.morphSurprised);
    if (rig.morphs.worried.length > 0) setMorphGroup(rig.morphs.worried, curPose.morphWorried);
    if (rig.morphs.mouthOpen.length > 0) setMorphGroup(rig.morphs.mouthOpen, curPose.morphMouth);

    // Update atmospheric dark-fantasy fairy magic FX (aura, wing halos, stars, dust, trail, light)
    if (fairyFX) {
      fairyFX.update(totalTime, safeDt, curPose.sparkle, flapNorm);
    }
  };

  const dispose = () => {
    fairyFX?.dispose();
  };

  return {
    setState,
    getState: () => currentState,
    setLookTarget: (worldPos) => {
      lookTarget = worldPos;
    },
    update,
    dispose,
  };
}
