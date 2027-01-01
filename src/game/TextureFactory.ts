import Phaser from 'phaser';
import type {
  BoboAccessory,
  BoboAuraStyle,
  BoboWingStyle,
  OutfitId,
  WorldId,
} from './GameConfig.ts';
import { WORLD_LIST } from './WorldManager.ts';

const OUTLINE = '#1e293b';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [canvas, ctx];
}

function register(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

/**
 * Draws Tung Tung (SUBHAN) ALWAYS PERFECTLY UPRIGHT on a 112x112 canvas!
 * Center X = 56, exact bottom of boots = 104 (matching physics hitbox perfectly).
 */
export type TungPose =
  | 'idle'
  | 'idle_look'
  | 'walk1'
  | 'walk2'
  | 'run1'
  | 'run2'
  | 'jump'
  | 'fall'
  | 'land'
  | 'crouch'
  | 'dodge'
  | 'swim1'
  | 'swim2'
  | 'climb1'
  | 'climb2'
  | 'talk'
  | 'excited'
  | 'worried'
  | 'attack'
  | 'attack_fast'
  | 'attack_overhead'
  | 'spin1'
  | 'spin2'
  | 'hurt'
  | 'celebrate'
  | 'die';

interface OutfitArtTheme {
  woodStops: [string, string, string, string];
  scarfColor: string;
  capeColor: string;
  claspColor: string;
  bootFront: string;
  bootBack: string;
  soleColor: string;
  legFront: string;
  legBack: string;
  headgear: 'sprout' | 'explorer_hat' | 'crown' | 'aqua_visor' | 'violet_hood' | 'crimson_helm' | 'star_halo';
  vestColor?: string;
  vestTrim?: string;
  batStops: [string, string];
  gripColor: string;
}

const OUTFIT_ART: Record<OutfitId, OutfitArtTheme> = {
  default: {
    woodStops: ['#c27e3d', '#ebb26f', '#d6924e', '#9c5f28'],
    scarfColor: '#ef4444',
    capeColor: '#ef4444',
    claspColor: '#fde047',
    bootFront: '#ef4444',
    bootBack: '#dc2626',
    soleColor: '#ffffff',
    legFront: '#a86b32',
    legBack: '#854f22',
    headgear: 'sprout',
    batStops: ['#f7cf86', '#b56a29'],
    gripColor: '#fef3c7',
  },
  emerald: {
    woodStops: ['#a97843', '#dfb074', '#c58f4f', '#87572a'],
    scarfColor: '#10b981',
    capeColor: '#059669',
    claspColor: '#fbbf24',
    bootFront: '#65a30d',
    bootBack: '#4d7c0f',
    soleColor: '#fef3c7',
    legFront: '#7c532d',
    legBack: '#5e3c1f',
    headgear: 'explorer_hat',
    vestColor: '#047857',
    vestTrim: '#fde68a',
    batStops: ['#a7f3d0', '#047857'],
    gripColor: '#d97706',
  },
  gold: {
    woodStops: ['#c98d2e', '#fbd369', '#e5a93b', '#9f6a16'],
    scarfColor: '#dc2626',
    capeColor: '#b91c1c',
    claspColor: '#fef08a',
    bootFront: '#facc15',
    bootBack: '#ca8a04',
    soleColor: '#fef9c3',
    legFront: '#b47a29',
    legBack: '#8a5917',
    headgear: 'crown',
    vestColor: '#f59e0b',
    vestTrim: '#fffbeb',
    batStops: ['#fef08a', '#b45309'],
    gripColor: '#dc2626',
  },
  aqua: {
    woodStops: ['#b68255', '#e4ba8d', '#cf9c68', '#8f5e35'],
    scarfColor: '#06b6d4',
    capeColor: '#0284c7',
    claspColor: '#e0f2fe',
    bootFront: '#0284c7',
    bootBack: '#0369a1',
    soleColor: '#67e8f9',
    legFront: '#0f766e',
    legBack: '#115e59',
    headgear: 'aqua_visor',
    vestColor: '#0e7490',
    vestTrim: '#a5f3fc',
    batStops: ['#7dd3fc', '#0369a1'],
    gripColor: '#e0f2fe',
  },
  violet: {
    woodStops: ['#9c755e', '#cca388', '#b4876c', '#765340'],
    scarfColor: '#a855f7',
    capeColor: '#581c87',
    claspColor: '#f0abfc',
    bootFront: '#7e22ce',
    bootBack: '#581c87',
    soleColor: '#d8b4fe',
    legFront: '#4c1d95',
    legBack: '#3b0764',
    headgear: 'violet_hood',
    vestColor: '#4c1d95',
    vestTrim: '#e879f9',
    batStops: ['#d8b4fe', '#6b21a8'],
    gripColor: '#1e1b4b',
  },
  crimson: {
    woodStops: ['#b97a47', '#e3ac77', '#cb8d54', '#8b5124'],
    scarfColor: '#be123c',
    capeColor: '#9f1239',
    claspColor: '#fde047',
    bootFront: '#1e293b',
    bootBack: '#0f172a',
    soleColor: '#f43f5e',
    legFront: '#991b1b',
    legBack: '#7f1d1d',
    headgear: 'crimson_helm',
    vestColor: '#b91c1c',
    vestTrim: '#cbd5e1',
    batStops: ['#fda4af', '#9f1239'],
    gripColor: '#facc15',
  },
  starlight: {
    woodStops: ['#bc9878', '#f1d4b3', '#d9b58f', '#8f6d4f'],
    scarfColor: '#38bdf8',
    capeColor: '#1e1b4b',
    claspColor: '#fef08a',
    bootFront: '#06b6d4',
    bootBack: '#312e81',
    soleColor: '#fef08a',
    legFront: '#3730a3',
    legBack: '#1e1b4b',
    headgear: 'star_halo',
    vestColor: '#312e81',
    vestTrim: '#fde047',
    batStops: ['#fef9c3', '#38bdf8'],
    gripColor: '#4f46e5',
  },
};

export const HERO_CANVAS_W = 184;
export const HERO_CANVAS_H = 144;
export const HERO_PAD_X = 36;
export const HERO_PAD_Y = 16;

export function renderSubbiPoseToCanvas(
  canvas: HTMLCanvasElement,
  pose: TungPose,
  outfitId: OutfitId = 'default'
): void {
  canvas.width = HERO_CANVAS_W;
  canvas.height = HERO_CANVAS_H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, HERO_CANVAS_W, HERO_CANVAS_H);
  ctx.save();
  ctx.translate(HERO_PAD_X, HERO_PAD_Y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const theme = OUTFIT_ART[outfitId];
  const cx = 56;
  const isLand = pose === 'land';
  const isCrouch = pose === 'crouch' || pose === 'dodge';
  const bodyTop =
    isCrouch
      ? 46
      : pose === 'land'
      ? 28
      : pose === 'jump' || pose === 'excited'
      ? 20
      : pose === 'celebrate'
      ? 19
      : pose === 'walk1' || pose === 'run1' || pose === 'swim1'
      ? 22
      : pose === 'attack_overhead'
      ? 21
      : 24;
  const bodyH = isCrouch ? 42 : isLand ? 50 : 54;
  const bodyW = isCrouch ? 46 : isLand ? 44 : 40;
  const hipY = bodyTop + bodyH - 2;

  // Compute crisp upright leg offsets (boots stay strictly at y=104 on grounded poses!)
  let backFootX = cx - 10;
  let frontFootX = cx + 10;
  let backFootY = 104;
  let frontFootY = 104;

  switch (pose) {
    case 'walk1':
      backFootX = cx - 17;
      frontFootX = cx + 16;
      backFootY = 102;
      frontFootY = 104;
      break;
    case 'walk2':
      backFootX = cx + 15;
      frontFootX = cx - 15;
      backFootY = 104;
      frontFootY = 102;
      break;
    case 'run1':
      backFootX = cx - 22;
      frontFootX = cx + 21;
      backFootY = 98;
      frontFootY = 103;
      break;
    case 'run2':
      backFootX = cx + 20;
      frontFootX = cx - 20;
      backFootY = 103;
      frontFootY = 98;
      break;
    case 'jump':
      backFootX = cx - 15;
      frontFootX = cx + 14;
      backFootY = 96;
      frontFootY = 92;
      break;
    case 'fall':
      backFootX = cx - 12;
      frontFootX = cx + 12;
      backFootY = 98;
      frontFootY = 100;
      break;
    case 'celebrate':
      backFootX = cx - 12;
      frontFootX = cx + 12;
      backFootY = 98;
      frontFootY = 98;
      break;
    case 'crouch':
      backFootX = cx - 16;
      frontFootX = cx + 16;
      backFootY = 104;
      frontFootY = 104;
      break;
    case 'attack_fast':
      backFootX = cx - 18;
      frontFootX = cx + 17;
      backFootY = 104;
      frontFootY = 104;
      break;
    case 'attack_overhead':
      backFootX = cx - 13;
      frontFootX = cx + 18;
      backFootY = 104;
      frontFootY = 104;
      break;
    case 'hurt':
      backFootX = cx - 14;
      frontFootX = cx + 11;
      backFootY = 102;
      frontFootY = 100;
      break;
    case 'die':
      backFootX = cx - 12;
      frontFootX = cx + 12;
      backFootY = 100;
      frontFootY = 100;
      break;
    case 'dodge':
      backFootX = cx - 22;
      frontFootX = cx + 14;
      backFootY = 102;
      frontFootY = 104;
      break;
    case 'swim1':
      backFootX = cx - 20;
      frontFootX = cx + 15;
      backFootY = 96;
      frontFootY = 102;
      break;
    case 'swim2':
      backFootX = cx + 14;
      frontFootX = cx - 19;
      backFootY = 102;
      frontFootY = 95;
      break;
    case 'climb1':
      backFootX = cx - 10;
      frontFootX = cx + 11;
      backFootY = 93;
      frontFootY = 103;
      break;
    case 'climb2':
      backFootX = cx - 11;
      frontFootX = cx + 10;
      backFootY = 103;
      frontFootY = 93;
      break;
    case 'spin1':
      backFootX = cx - 18;
      frontFootX = cx + 18;
      backFootY = 103;
      frontFootY = 103;
      break;
    case 'spin2':
      backFootX = cx + 12;
      frontFootX = cx - 12;
      backFootY = 100;
      frontFootY = 104;
      break;
    case 'excited':
      backFootX = cx - 14;
      frontFootX = cx + 14;
      backFootY = 97;
      frontFootY = 97;
      break;
  }

  const drawBoot = (hipX: number, footX: number, footY: number, isFront: boolean) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = isFront ? theme.legFront : theme.legBack;
    ctx.beginPath();
    ctx.moveTo(hipX - 5, hipY - 2);
    ctx.lineTo(hipX + 5, hipY - 2);
    ctx.lineTo(footX + 5, footY - 9);
    ctx.lineTo(footX - 5, footY - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFront ? theme.bootFront : theme.bootBack;
    roundedRect(ctx, footX - 10, footY - 12, 24, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.soleColor;
    roundedRect(ctx, footX - 9, footY - 4.5, 22, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(footX + 7, footY - 9, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawBoot(cx - 8, backFootX, backFootY, false);
  drawBoot(cx + 8, frontFootX, frontFootY, true);

  // Back arm
  ctx.save();
  ctx.fillStyle = theme.legBack;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  const backArmY = bodyTop + 31;
  const backArmX = pose === 'celebrate' || pose === 'excited' ? cx - 29 : pose === 'jump' || pose === 'climb1' ? cx - 28 : cx - 24;
  const backArmLift = pose === 'celebrate' || pose === 'excited' ? -18 : pose === 'climb1' ? -14 : pose === 'jump' ? -12 : pose === 'run1' || pose === 'swim1' ? -6 : 4;
  roundedRect(ctx, backArmX, backArmY + backArmLift, 14, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Flowing scarf / full hero cape behind body
  const isFlowingWide = pose === 'run1' || pose === 'run2' || pose === 'dodge' || pose === 'swim1' || pose === 'swim2' || pose === 'spin1' || pose === 'spin2';
  ctx.fillStyle = theme.capeColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (outfitId === 'gold' || outfitId === 'crimson' || outfitId === 'starlight' || outfitId === 'violet' || outfitId === 'emerald') {
    ctx.moveTo(cx - 17, bodyTop + 37);
    ctx.quadraticCurveTo(cx - (isFlowingWide ? 44 : 36), bodyTop + 48, cx - (isFlowingWide ? 46 : 33), bodyTop + (isCrouch ? 58 : 71));
    ctx.lineTo(cx - 12, bodyTop + (isCrouch ? 54 : 66));
    ctx.closePath();
  } else {
    ctx.moveTo(cx - 16, bodyTop + 39);
    ctx.quadraticCurveTo(cx - 32, bodyTop + (isFlowingWide ? 35 : 43), cx - 36, bodyTop + (isFlowingWide ? 46 : 53));
    ctx.lineTo(cx - 21, bodyTop + 50);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  if (outfitId === 'starlight') {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx - 27, bodyTop + 52, 2.2, 0, Math.PI * 2);
    ctx.arc(cx - 31, bodyTop + 60, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic upright body
  const bodyGrad = ctx.createLinearGradient(cx - bodyW / 2, bodyTop, cx + bodyW / 2, bodyTop);
  bodyGrad.addColorStop(0, theme.woodStops[0]);
  bodyGrad.addColorStop(0.38, theme.woodStops[1]);
  bodyGrad.addColorStop(0.7, theme.woodStops[2]);
  bodyGrad.addColorStop(1, theme.woodStops[3]);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  roundedRect(ctx, cx - bodyW / 2, bodyTop, bodyW, bodyH, 18);
  ctx.fill();
  ctx.stroke();

  // Distinct clothing tunic / armor vest overlay on lower torso!
  if (theme.vestColor) {
    ctx.save();
    ctx.fillStyle = theme.vestColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, cx - bodyW / 2 + 1, bodyTop + (isCrouch ? 31 : 39), bodyW - 2, isCrouch ? 12 : 16, 7);
    ctx.fill();
    ctx.stroke();
    // Trim / diagonal explorer strap / rune belt / emblem
    if (theme.vestTrim) {
      ctx.strokeStyle = theme.vestTrim;
      ctx.lineWidth = 3;
      if (outfitId === 'emerald') {
        ctx.beginPath();
        ctx.moveTo(cx - 14, bodyTop + 37);
        ctx.lineTo(cx + 15, bodyTop + (isCrouch ? 42 : 52));
        ctx.stroke();
      } else if (outfitId === 'starlight' || outfitId === 'crimson') {
        ctx.fillStyle = theme.vestTrim;
        drawStarPath(ctx, cx + 1, bodyTop + (isCrouch ? 37 : 47), 5, 6, 2.8);
        ctx.fill();
      } else if (outfitId === 'aqua') {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cx + 1, bodyTop + (isCrouch ? 37 : 47), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (outfitId === 'violet') {
        ctx.fillStyle = theme.vestTrim;
        ctx.beginPath();
        ctx.moveTo(cx + 1, bodyTop + 42);
        ctx.lineTo(cx + 6, bodyTop + 47);
        ctx.lineTo(cx + 1, bodyTop + 52);
        ctx.lineTo(cx - 4, bodyTop + 47);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Warm rim highlight on left forehead
  ctx.fillStyle = 'rgba(255,250,230,0.38)';
  ctx.beginPath();
  ctx.ellipse(cx - 9, bodyTop + 14, 6, 10, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Polished top wood ring cap
  ctx.fillStyle = '#f6dca8';
  ctx.strokeStyle = '#9c5f28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop + 6, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swept chestnut hero hair framing top of Subhan's carved-wood head (matching subhan_portrait)
  if (theme.headgear === 'sprout') {
    ctx.fillStyle = '#3b2416';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 21, bodyTop + 14);
    ctx.quadraticCurveTo(cx - 23, bodyTop - 3, cx - 10, bodyTop - 6);
    ctx.quadraticCurveTo(cx - 2, bodyTop - 9, cx + 10, bodyTop - 6);
    ctx.quadraticCurveTo(cx + 23, bodyTop - 3, cx + 21, bodyTop + 14);
    ctx.quadraticCurveTo(cx + 15, bodyTop + 6, cx + 7, bodyTop + 8);
    ctx.quadraticCurveTo(cx, bodyTop + 4, cx - 7, bodyTop + 9);
    ctx.quadraticCurveTo(cx - 14, bodyTop + 5, cx - 21, bodyTop + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Warm amber-brown top sheen across hair tuft
    ctx.strokeStyle = '#6e452c';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 13, bodyTop + 2);
    ctx.quadraticCurveTo(cx - 2, bodyTop - 4, cx + 11, bodyTop + 1);
    ctx.stroke();

    // Glowing twin-leaf emerald sprout crest
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(cx + 1, bodyTop - 5);
    ctx.quadraticCurveTo(cx + 11, bodyTop - 22, cx + 22, bodyTop - 12);
    ctx.quadraticCurveTo(cx + 12, bodyTop - 1, cx + 1, bodyTop - 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(cx + 1, bodyTop - 5);
    ctx.quadraticCurveTo(cx - 7, bodyTop - 18, cx - 15, bodyTop - 9);
    ctx.quadraticCurveTo(cx - 6, bodyTop - 1, cx + 1, bodyTop - 5);
    ctx.fill();
    ctx.stroke();
    // Crisp bright leaf center veins
    ctx.strokeStyle = 'rgba(220, 252, 231, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 3, bodyTop - 6);
    ctx.quadraticCurveTo(cx + 11, bodyTop - 13, cx + 18, bodyTop - 11);
    ctx.stroke();
  } else if (theme.headgear === 'explorer_hat') {
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.ellipse(cx, bodyTop + 4, 27, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    roundedRect(ctx, cx - 17, bodyTop - 12, 34, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx - 17, bodyTop - 2, 34, 4.5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 4, bodyTop - 4, 8, 8);
  } else if (theme.headgear === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx - 18, bodyTop + 5);
    ctx.lineTo(cx - 21, bodyTop - 12);
    ctx.lineTo(cx - 9, bodyTop - 4);
    ctx.lineTo(cx, bodyTop - 17);
    ctx.lineTo(cx + 9, bodyTop - 4);
    ctx.lineTo(cx + 21, bodyTop - 12);
    ctx.lineTo(cx + 18, bodyTop + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, bodyTop - 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme.headgear === 'aqua_visor') {
    ctx.fillStyle = '#0284c7';
    roundedRect(ctx, cx - 22, bodyTop + 2, 44, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.ellipse(cx - 9, bodyTop + 7, 7, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, bodyTop + 7, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 11, bodyTop + 5, 2, 0, Math.PI * 2);
    ctx.arc(cx + 7, bodyTop + 5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme.headgear === 'violet_hood') {
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.moveTo(cx - 22, bodyTop + 12);
    ctx.quadraticCurveTo(cx - 14, bodyTop - 16, cx + 6, bodyTop - 14);
    ctx.lineTo(cx + 22, bodyTop + 10);
    ctx.quadraticCurveTo(cx, bodyTop + 2, cx - 22, bodyTop + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.arc(cx, bodyTop - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme.headgear === 'crimson_helm') {
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.arc(cx, bodyTop + 7, 21, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(cx - 4, bodyTop - 14);
    ctx.quadraticCurveTo(cx + 10, bodyTop - 22, cx + 18, bodyTop - 8);
    ctx.lineTo(cx + 4, bodyTop - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (theme.headgear === 'star_halo') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(cx, bodyTop - 9, 19, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    drawStarPath(ctx, cx, bodyTop - 13, 5, 7, 3.2);
    ctx.fill();
    ctx.stroke();
  }

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(120, 65, 22, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 13, bodyTop + 30);
  ctx.quadraticCurveTo(cx - 15, bodyTop + 35, cx - 12, bodyTop + 38);
  ctx.moveTo(cx + 13, bodyTop + 28);
  ctx.quadraticCurveTo(cx + 11, bodyTop + 34, cx + 14, bodyTop + 37);
  ctx.stroke();

  // Hero bandana / collar scarf + clasp
  ctx.fillStyle = theme.scarfColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundedRect(ctx, cx - bodyW / 2 - 1, bodyTop + (isCrouch ? 29 : 36), bodyW + 2, 9, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = theme.claspColor;
  ctx.beginPath();
  ctx.arc(cx + 1, bodyTop + (isCrouch ? 33.5 : 40.5), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crimson armor shoulder pauldrons
  if (outfitId === 'crimson' || outfitId === 'gold') {
    ctx.fillStyle = outfitId === 'gold' ? '#facc15' : '#94a3b8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx - 21, bodyTop + 40, 7, 5.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 21, bodyTop + 40, 7, 5.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Rosy friendly cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - 11, bodyTop + 27, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 13, bodyTop + 27, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes (including idle_look sideways glance & worried sweat drop!)
  const pupilShiftX = pose === 'idle_look' ? -2.8 : 1.8;
  if (pose === 'die') {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    [cx - 6, cx + 8].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 4, bodyTop + 17);
      ctx.lineTo(ex + 4, bodyTop + 25);
      ctx.moveTo(ex + 4, bodyTop + 17);
      ctx.lineTo(ex - 4, bodyTop + 25);
      ctx.stroke();
    });
  } else {
    [cx - 5.5, cx + 8.5].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(ex, bodyTop + 21, 6.8, pose === 'hurt' || pose === 'worried' ? 5.8 : pose === 'excited' ? 8.2 : 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX, bodyTop + 21.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX + 1.0, bodyTop + 19.6, pose === 'excited' ? 1.9 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Worried sweat drop
  if (pose === 'worried') {
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 21, bodyTop + 12);
    ctx.quadraticCurveTo(cx + 26, bodyTop + 22, cx + 21, bodyTop + 24);
    ctx.quadraticCurveTo(cx + 16, bodyTop + 22, cx + 21, bodyTop + 12);
    ctx.fill();
    ctx.stroke();
  }

  // Expressive eyebrows
  ctx.strokeStyle = '#5c3415';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (pose === 'attack' || pose === 'attack_fast' || pose === 'attack_overhead' || pose === 'spin1' || pose === 'spin2') {
    ctx.moveTo(cx - 12, bodyTop + 11);
    ctx.lineTo(cx - 1, bodyTop + 14.5);
    ctx.moveTo(cx + 15, bodyTop + 11);
    ctx.lineTo(cx + 4, bodyTop + 14.5);
  } else if (pose === 'crouch' || pose === 'dodge') {
    ctx.moveTo(cx - 11, bodyTop + 12);
    ctx.lineTo(cx - 1, bodyTop + 13.5);
    ctx.moveTo(cx + 14, bodyTop + 12);
    ctx.lineTo(cx + 4, bodyTop + 13.5);
  } else if (pose === 'hurt' || pose === 'worried') {
    ctx.moveTo(cx - 12, bodyTop + 14);
    ctx.lineTo(cx - 2, bodyTop + 11);
    ctx.moveTo(cx + 15, bodyTop + 14);
    ctx.lineTo(cx + 4, bodyTop + 11);
  } else if (pose === 'talk' || pose === 'excited') {
    ctx.moveTo(cx - 12, bodyTop + 9);
    ctx.quadraticCurveTo(cx - 6, bodyTop + 5, cx - 1, bodyTop + 11);
    ctx.moveTo(cx + 4, bodyTop + 12);
    ctx.quadraticCurveTo(cx + 9, bodyTop + 8, cx + 14, bodyTop + 12);
  } else {
    ctx.moveTo(cx - 11, bodyTop + 12);
    ctx.quadraticCurveTo(cx - 6, bodyTop + 8.5, cx - 1, bodyTop + 12);
    ctx.moveTo(cx + 4, bodyTop + 12);
    ctx.quadraticCurveTo(cx + 9, bodyTop + 8.5, cx + 14, bodyTop + 12);
  }
  ctx.stroke();

  // Joyful cartoon mouth
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  if (
    pose === 'celebrate' ||
    pose === 'excited' ||
    pose === 'jump' ||
    pose === 'talk' ||
    pose === 'attack' ||
    pose === 'attack_fast' ||
    pose === 'attack_overhead' ||
    pose === 'spin1' ||
    pose === 'spin2'
  ) {
    ctx.beginPath();
    ctx.arc(cx + 2, bodyTop + 29, pose === 'talk' ? 5.6 : 6.8, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(cx + 2, bodyTop + 33.2, 3.3, Math.PI, 0);
    ctx.fill();
  } else if (pose === 'hurt' || pose === 'die' || pose === 'worried') {
    ctx.beginPath();
    ctx.ellipse(cx + 2, bodyTop + 31, 4.8, pose === 'worried' ? 3.2 : 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx + 2, bodyTop + 27.5, 6.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Front arm & costume-matched wooden bat!
  ctx.save();
  ctx.translate(cx + 17, bodyTop + (isCrouch ? 30 : 40));
  const armAngle =
    pose === 'attack_overhead'
      ? -0.78
      : pose === 'attack_fast' || pose === 'spin1'
      ? -0.02
      : pose === 'spin2'
      ? 0.25
      : pose === 'attack'
      ? 0.14
      : pose === 'crouch' || pose === 'dodge'
      ? 0.35
      : pose === 'talk' || pose === 'climb2'
      ? -0.45
      : pose === 'celebrate' || pose === 'excited'
      ? -1.25
      : pose === 'jump' || pose === 'swim1'
      ? -0.75
      : pose === 'walk1' || pose === 'run1' || pose === 'swim2'
      ? -0.35
      : -0.22;
  ctx.rotate(armAngle);

  ctx.fillStyle = theme.legFront;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundedRect(ctx, -3, -5, 18, 10, 5);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(13, 0);
  const batRot =
    pose === 'attack_overhead'
      ? 0.92
      : pose === 'attack_fast' || pose === 'spin1' || pose === 'spin2'
      ? 0.0
      : pose === 'attack'
      ? 0.08
      : pose === 'crouch' || pose === 'dodge'
      ? -0.45
      : -1.05;
  ctx.rotate(batRot);
  ctx.fillStyle = theme.gripColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  roundedRect(ctx, -2, -4, 12, 8, 3);
  ctx.fill();
  ctx.stroke();
  const batGrad = ctx.createLinearGradient(8, -9, 8, 9);
  batGrad.addColorStop(0, theme.batStops[0]);
  batGrad.addColorStop(1, theme.batStops[1]);
  ctx.fillStyle = batGrad;
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(36, -9);
  ctx.arc(36, 0, 9, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved rune detail & glowing sapphire-cyan gem inset on classic Subhan hero bat
  if (outfitId === 'default') {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(27, -4.5);
    ctx.lineTo(33, 0);
    ctx.lineTo(27, 4.5);
    ctx.lineTo(21, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (pose === 'attack') {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(10, 0, 44, -0.95, 0.85);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, 0, 38, -0.8, 0.68);
    ctx.stroke();
  } else if (pose === 'attack_fast' || pose === 'spin1' || pose === 'spin2') {
    ctx.strokeStyle = pose === 'spin1' ? 'rgba(254, 240, 138, 0.95)' : 'rgba(125, 211, 252, 0.95)';
    ctx.lineWidth = pose.startsWith('spin') ? 8 : 6;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(48, -10);
    ctx.moveTo(6, 0);
    ctx.lineTo(54, 0);
    ctx.moveTo(-2, 10);
    ctx.lineTo(46, 10);
    ctx.stroke();
  } else if (pose === 'attack_overhead') {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.95)';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.arc(-2, -2, 48, -1.65, 0.55);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-2, -2, 40, -1.5, 0.45);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

function drawTungTung(scene: Phaser.Scene, key: string, pose: TungPose, outfitId: OutfitId = 'default'): void {
  const [canvas] = makeCanvas(HERO_CANVAS_W, HERO_CANVAS_H);
  renderSubbiPoseToCanvas(canvas, pose, outfitId);
  register(scene, key, canvas);
}

/**
 * Draws CLASSIC TUNG TUNG (Sahur Drum Legend) on a 112x112 canvas.
 * Distinct silhouette from Subhan: taller carved-teak cylindrical drum-log torso,
 * dark-walnut horizontal drum bands, bold mischievous toothy grin & slanted brows,
 * woven crimson-gold Sahur sash & sturdy sandals (boots locked at y=104),
 * wielding a heavy carved wooden Sahur drum-club bat.
 */
export function renderClassicTungTungToCanvas(canvas: HTMLCanvasElement, pose: TungPose): void {
  canvas.width = HERO_CANVAS_W;
  canvas.height = HERO_CANVAS_H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, HERO_CANVAS_W, HERO_CANVAS_H);
  ctx.save();
  ctx.translate(HERO_PAD_X, HERO_PAD_Y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const cx = 56;
  const isLand = pose === 'land';
  const isCrouch = pose === 'crouch' || pose === 'dodge';
  const bodyTop =
    isCrouch
      ? 40
      : isLand
      ? 21
      : pose === 'jump' || pose === 'excited'
      ? 12
      : pose === 'celebrate'
      ? 11
      : pose === 'walk1' || pose === 'run1' || pose === 'swim1'
      ? 14
      : pose === 'attack_overhead'
      ? 13
      : 16;
  const bodyH = isCrouch ? 48 : isLand ? 58 : 64;
  const bodyW = isCrouch ? 42 : isLand ? 38 : 34;
  const hipY = bodyTop + bodyH - 2;

  let backFootX = cx - 10;
  let frontFootX = cx + 10;
  let backFootY = 104;
  let frontFootY = 104;

  switch (pose) {
    case 'walk1': backFootX = cx - 18; frontFootX = cx + 16; backFootY = 102; frontFootY = 104; break;
    case 'walk2': backFootX = cx + 16; frontFootX = cx - 16; backFootY = 104; frontFootY = 102; break;
    case 'run1': backFootX = cx - 23; frontFootX = cx + 21; backFootY = 98; frontFootY = 103; break;
    case 'run2': backFootX = cx + 20; frontFootX = cx - 20; backFootY = 103; frontFootY = 98; break;
    case 'jump': backFootX = cx - 14; frontFootX = cx + 14; backFootY = 96; frontFootY = 92; break;
    case 'fall': backFootX = cx - 12; frontFootX = cx + 12; backFootY = 98; frontFootY = 100; break;
    case 'celebrate': backFootX = cx - 13; frontFootX = cx + 13; backFootY = 97; frontFootY = 97; break;
    case 'crouch': backFootX = cx - 17; frontFootX = cx + 17; backFootY = 104; frontFootY = 104; break;
    case 'attack_fast': backFootX = cx - 19; frontFootX = cx + 18; backFootY = 104; frontFootY = 104; break;
    case 'attack_overhead': backFootX = cx - 14; frontFootX = cx + 18; backFootY = 104; frontFootY = 104; break;
    case 'hurt': backFootX = cx - 14; frontFootX = cx + 11; backFootY = 102; frontFootY = 100; break;
    case 'die': backFootX = cx - 12; frontFootX = cx + 12; backFootY = 100; frontFootY = 100; break;
    case 'dodge': backFootX = cx - 22; frontFootX = cx + 14; backFootY = 102; frontFootY = 104; break;
    case 'swim1': backFootX = cx - 20; frontFootX = cx + 15; backFootY = 96; frontFootY = 102; break;
    case 'swim2': backFootX = cx + 14; frontFootX = cx - 19; backFootY = 102; frontFootY = 95; break;
    case 'climb1': backFootX = cx - 10; frontFootX = cx + 11; backFootY = 93; frontFootY = 103; break;
    case 'climb2': backFootX = cx - 11; frontFootX = cx + 10; backFootY = 103; frontFootY = 93; break;
    case 'spin1': backFootX = cx - 18; frontFootX = cx + 18; backFootY = 103; frontFootY = 103; break;
    case 'spin2': backFootX = cx + 12; frontFootX = cx - 12; backFootY = 100; frontFootY = 104; break;
    case 'excited': backFootX = cx - 14; frontFootX = cx + 14; backFootY = 97; frontFootY = 97; break;
  }

  // Sturdy carved teak legs + woven dark-leather Sahur sandals
  const drawSandalLeg = (hipX: number, footX: number, footY: number, isFront: boolean) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.9;
    ctx.fillStyle = isFront ? '#8f5526' : '#6f401b';
    ctx.beginPath();
    ctx.moveTo(hipX - 5.5, hipY - 2);
    ctx.lineTo(hipX + 5.5, hipY - 2);
    ctx.lineTo(footX + 5, footY - 7);
    ctx.lineTo(footX - 5, footY - 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sandal sole & leather straps
    ctx.fillStyle = '#3b1f0e';
    roundedRect(ctx, footX - 10, footY - 8.5, 24, 8.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(footX - 6, footY - 10, 14, 3.2);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(footX - 6, footY - 10.5);
    ctx.lineTo(footX + 6, footY - 7.5);
    ctx.stroke();
  };

  drawSandalLeg(cx - 8, backFootX, backFootY, false);
  drawSandalLeg(cx + 8, frontFootX, frontFootY, true);

  // Flowing trailing crimson-gold Sahur sash tail behind log
  const flowing = pose === 'run1' || pose === 'run2' || pose === 'dodge' || pose === 'spin1' || pose === 'spin2';
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx - 15, bodyTop + bodyH - 18);
  ctx.quadraticCurveTo(cx - (flowing ? 40 : 32), bodyTop + bodyH - 10, cx - (flowing ? 43 : 30), bodyTop + bodyH + 6);
  ctx.lineTo(cx - 16, bodyTop + bodyH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(cx - (flowing ? 40 : 28), bodyTop + bodyH + 2);
  ctx.lineTo(cx - (flowing ? 43 : 30), bodyTop + bodyH + 6);
  ctx.lineTo(cx - 21, bodyTop + bodyH + 1);
  ctx.lineTo(cx - 23, bodyTop + bodyH - 3);
  ctx.closePath();
  ctx.fill();

  // Back carved wooden arm
  ctx.save();
  ctx.fillStyle = '#75441c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  const backArmY = bodyTop + bodyH * 0.5;
  const backArmX = pose === 'celebrate' || pose === 'excited' ? cx - 28 : cx - 24;
  const backArmLift = pose === 'celebrate' || pose === 'excited' ? -18 : pose === 'jump' || pose === 'climb1' ? -12 : pose === 'run1' ? -5 : 4;
  roundedRect(ctx, backArmX, backArmY + backArmLift, 14, 10, 4.5);
  ctx.fill();
  ctx.stroke();
  // Hand brass bangle
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(backArmX + 2, backArmY + backArmLift + 1, 3.5, 8);
  ctx.restore();

  // Iconic taller carved-teak cylindrical Sahur drum body!
  const logGrad = ctx.createLinearGradient(cx - bodyW / 2, bodyTop, cx + bodyW / 2, bodyTop);
  logGrad.addColorStop(0, '#7a451c');
  logGrad.addColorStop(0.28, '#c58241');
  logGrad.addColorStop(0.55, '#ad6b30');
  logGrad.addColorStop(0.84, '#7d481e');
  logGrad.addColorStop(1, '#583012');
  ctx.fillStyle = logGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  roundedRect(ctx, cx - bodyW / 2, bodyTop, bodyW, bodyH, 12);
  ctx.fill();
  ctx.stroke();

  // Vertical teak grain striations & horizontal drum-carving grooves
  ctx.strokeStyle = 'rgba(58, 28, 8, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 10, bodyTop + 10);
  ctx.lineTo(cx - 11, bodyTop + bodyH - 8);
  ctx.moveTo(cx + 11, bodyTop + 12);
  ctx.lineTo(cx + 10, bodyTop + bodyH - 8);
  ctx.moveTo(cx - 3, bodyTop + 40);
  ctx.lineTo(cx - 3, bodyTop + bodyH - 14);
  ctx.stroke();

  // Top dark-walnut carved drum lip + warm specular gleam
  ctx.fillStyle = '#d99a5b';
  ctx.strokeStyle = '#502a0d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop + 5, bodyW * 0.44, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5e3210';
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop + 5, bodyW * 0.29, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved horizontal rim groove near forehead & lower drum hoop
  ctx.strokeStyle = '#47250c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - bodyW / 2 + 1, bodyTop + 11);
  ctx.quadraticCurveTo(cx, bodyTop + 14.5, cx + bodyW / 2 - 1, bodyTop + 11);
  ctx.moveTo(cx - bodyW / 2 + 1, bodyTop + bodyH - 8);
  ctx.quadraticCurveTo(cx, bodyTop + bodyH - 5, cx + bodyW / 2 - 1, bodyTop + bodyH - 8);
  ctx.stroke();

  // Specular edge highlight along left side of log
  ctx.fillStyle = 'rgba(254, 240, 200, 0.28)';
  roundedRect(ctx, cx - bodyW / 2 + 4, bodyTop + 14, 5, bodyH - 28, 3);
  ctx.fill();

  // Woven crimson-and-gold Sahur waist sash with brass medallion knot
  const sashY = bodyTop + bodyH - (isCrouch ? 19 : 22);
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  roundedRect(ctx, cx - bodyW / 2 - 1.5, sashY, bodyW + 3, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(cx - bodyW / 2 + 2, sashY + 5);
  ctx.lineTo(cx + bodyW / 2 - 2, sashY + 5);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, sashY + 5, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic mischievous wide eyes + heavy slanted Sahur brows!
  const eyeY = bodyTop + (isCrouch ? 19 : 24);
  const pupilShiftX = pose === 'idle_look' ? -2.6 : 1.8;
  if (pose === 'die') {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    [cx - 6.5, cx + 8.5].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 4, eyeY - 4);
      ctx.lineTo(ex + 4, eyeY + 4);
      ctx.moveTo(ex + 4, eyeY - 4);
      ctx.lineTo(ex - 4, eyeY + 4);
      ctx.stroke();
    });
  } else {
    [cx - 6, cx + 8].forEach((ex) => {
      ctx.fillStyle = '#fefce8';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 6.2, pose === 'hurt' ? 5.2 : 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX, eyeY + 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX + 1, eyeY - 1.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Heavy dark carved slanted eyebrows
  ctx.strokeStyle = '#2d1607';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  if (pose === 'hurt' || pose === 'worried') {
    ctx.moveTo(cx - 13, eyeY - 5);
    ctx.lineTo(cx - 2, eyeY - 8.5);
    ctx.moveTo(cx + 15, eyeY - 5);
    ctx.lineTo(cx + 4, eyeY - 8.5);
  } else {
    ctx.moveTo(cx - 13.5, eyeY - 10);
    ctx.lineTo(cx - 1.5, eyeY - 6.5);
    ctx.moveTo(cx + 15, eyeY - 10);
    ctx.lineTo(cx + 3.5, eyeY - 6.5);
  }
  ctx.stroke();

  // Iconic wide mischievous wooden-drum grin with gleaming white teeth!
  const mouthY = eyeY + 12.5;
  if (pose === 'hurt' || pose === 'die' || pose === 'worried') {
    ctx.fillStyle = '#450a0a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx + 1, mouthY + 2, 5.2, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 10.5, mouthY - 1);
    ctx.quadraticCurveTo(cx + 1, mouthY + 12, cx + 12.5, mouthY - 1);
    ctx.quadraticCurveTo(cx + 1, mouthY + 2, cx - 10.5, mouthY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright crisp grin teeth band
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(cx - 8.5, mouthY + 0.5);
    ctx.quadraticCurveTo(cx + 1, mouthY + 4.8, cx + 10.5, mouthY + 0.5);
    ctx.quadraticCurveTo(cx + 1, mouthY + 2.5, cx - 8.5, mouthY + 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Front arm + heavy carved wooden Sahur drum-club bat!
  ctx.save();
  ctx.translate(cx + 15, bodyTop + bodyH * 0.56);
  const armAngle =
    pose === 'attack_overhead'
      ? -0.82
      : pose === 'attack_fast' || pose === 'spin1'
      ? 0.02
      : pose === 'spin2'
      ? 0.28
      : pose === 'attack'
      ? 0.14
      : pose === 'crouch' || pose === 'dodge'
      ? 0.36
      : pose === 'celebrate' || pose === 'excited'
      ? -1.28
      : pose === 'jump'
      ? -0.78
      : pose === 'walk1' || pose === 'run1'
      ? -0.35
      : -0.24;
  ctx.rotate(armAngle);

  ctx.fillStyle = '#9c5f28';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  roundedRect(ctx, -3, -5, 18, 10, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(6, -5, 3.5, 10);

  ctx.save();
  ctx.translate(13, 0);
  const batRot =
    pose === 'attack_overhead'
      ? 0.92
      : pose === 'attack_fast' || pose === 'spin1' || pose === 'spin2'
      ? 0.0
      : pose === 'attack'
      ? 0.08
      : pose === 'crouch' || pose === 'dodge'
      ? -0.45
      : -1.06;
  ctx.rotate(batRot);

  // Red woven leather grip
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  roundedRect(ctx, -2, -4.5, 13, 9, 3);
  ctx.fill();
  ctx.stroke();

  // Heavy carved teak drum-club head with iron bands
  const clubGrad = ctx.createLinearGradient(8, -10.5, 8, 10.5);
  clubGrad.addColorStop(0, '#eab06e');
  clubGrad.addColorStop(0.5, '#b66e31');
  clubGrad.addColorStop(1, '#713c16');
  ctx.fillStyle = clubGrad;
  ctx.beginPath();
  ctx.moveTo(9, -4.5);
  ctx.lineTo(38, -10.5);
  ctx.arc(38, 0, 10.5, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(9, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass reinforcement rings on the Sahur club
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(28, -9.2, 4, 18.4);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(28, -9.2, 4, 18.4);

  if (pose === 'attack') {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.95)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(10, 0, 46, -0.95, 0.85);
    ctx.stroke();
  } else if (pose === 'attack_fast' || pose === 'spin1' || pose === 'spin2') {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.95)';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(50, -10);
    ctx.moveTo(6, 0);
    ctx.lineTo(56, 0);
    ctx.moveTo(-2, 10);
    ctx.lineTo(48, 10);
    ctx.stroke();
  } else if (pose === 'attack_overhead') {
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.96)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(-2, -2, 50, -1.65, 0.55);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

function drawClassicTungTung(scene: Phaser.Scene, key: string, pose: TungPose): void {
  const [canvas] = makeCanvas(HERO_CANVAS_W, HERO_CANVAS_H);
  renderClassicTungTungToCanvas(canvas, pose);
  register(scene, key, canvas);
}

type BoboDrawMood =
  | 'idle'
  | 'talk'
  | 'happy'
  | 'excited'
  | 'worried'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'scared'
  | 'curious'
  | 'blink';

interface BoboWingPalette {
  uStops: [string, string, string, string];
  lStops: [string, string, string];
  rim: string;
  vein: string;
  fleck: string;
}

const BOBO_WING_PALETTES: Record<BoboWingStyle, BoboWingPalette> = {
  classic: {
    uStops: ['rgba(14, 165, 233, 0.58)', 'rgba(45, 212, 191, 0.44)', 'rgba(165, 243, 252, 0.54)', 'rgba(224, 242, 254, 0.72)'],
    lStops: ['rgba(14, 165, 233, 0.52)', 'rgba(45, 212, 191, 0.38)', 'rgba(186, 230, 253, 0.62)'],
    rim: 'rgba(186, 230, 253, 0.92)',
    vein: 'rgba(224, 242, 254, 0.56)',
    fleck: 'rgba(255, 255, 255, 0.88)',
  },
  emerald: {
    uStops: ['rgba(5, 150, 105, 0.62)', 'rgba(16, 185, 129, 0.46)', 'rgba(110, 231, 183, 0.56)', 'rgba(209, 250, 229, 0.72)'],
    lStops: ['rgba(4, 120, 87, 0.54)', 'rgba(52, 211, 153, 0.42)', 'rgba(167, 243, 208, 0.65)'],
    rim: 'rgba(167, 243, 208, 0.94)',
    vein: 'rgba(236, 253, 245, 0.56)',
    fleck: 'rgba(254, 249, 195, 0.86)',
  },
  starlight: {
    uStops: ['rgba(217, 119, 6, 0.58)', 'rgba(251, 191, 36, 0.44)', 'rgba(254, 240, 138, 0.58)', 'rgba(255, 251, 235, 0.76)'],
    lStops: ['rgba(180, 83, 9, 0.52)', 'rgba(250, 204, 21, 0.4)', 'rgba(254, 249, 195, 0.68)'],
    rim: 'rgba(254, 240, 138, 0.96)',
    vein: 'rgba(255, 251, 235, 0.64)',
    fleck: 'rgba(255, 255, 255, 0.94)',
  },
  amethyst: {
    uStops: ['rgba(107, 33, 168, 0.62)', 'rgba(168, 85, 247, 0.46)', 'rgba(216, 180, 254, 0.56)', 'rgba(165, 243, 252, 0.7)'],
    lStops: ['rgba(88, 28, 135, 0.55)', 'rgba(192, 132, 252, 0.4)', 'rgba(186, 230, 253, 0.64)'],
    rim: 'rgba(233, 213, 255, 0.95)',
    vein: 'rgba(207, 250, 254, 0.55)',
    fleck: 'rgba(254, 240, 138, 0.88)',
  },
};

function createBoboUpperWingCanvas(style: BoboWingStyle): HTMLCanvasElement {
  const p = BOBO_WING_PALETTES[style];
  const [uc, uctx] = makeCanvas(78, 58);
  uctx.save();
  const uGrad = uctx.createLinearGradient(4, 42, 74, 8);
  uGrad.addColorStop(0, p.uStops[0]);
  uGrad.addColorStop(0.45, p.uStops[1]);
  uGrad.addColorStop(0.82, p.uStops[2]);
  uGrad.addColorStop(1, p.uStops[3]);
  uctx.fillStyle = uGrad;
  uctx.beginPath();
  uctx.moveTo(6, 42);
  uctx.bezierCurveTo(18, 12, 54, 2, 72, 10);
  uctx.bezierCurveTo(78, 18, 66, 36, 44, 43);
  uctx.bezierCurveTo(28, 48, 14, 47, 6, 42);
  uctx.closePath();
  uctx.fill();
  uctx.strokeStyle = p.rim;
  uctx.lineWidth = 2.0;
  uctx.stroke();
  uctx.strokeStyle = p.vein;
  uctx.lineWidth = 1.25;
  uctx.beginPath();
  uctx.moveTo(8, 40);
  uctx.quadraticCurveTo(32, 22, 68, 13);
  uctx.moveTo(18, 36);
  uctx.quadraticCurveTo(38, 30, 58, 25);
  uctx.moveTo(22, 41);
  uctx.quadraticCurveTo(35, 38, 48, 36);
  uctx.stroke();
  uctx.fillStyle = p.fleck;
  uctx.beginPath();
  uctx.arc(58, 16, 1.9, 0, Math.PI * 2);
  uctx.arc(46, 21, 1.3, 0, Math.PI * 2);
  uctx.arc(64, 22, 1.2, 0, Math.PI * 2);
  uctx.fill();
  uctx.restore();
  return uc;
}

function createBoboLowerWingCanvas(style: BoboWingStyle): HTMLCanvasElement {
  const p = BOBO_WING_PALETTES[style];
  const [lc, lctx] = makeCanvas(56, 44);
  lctx.save();
  const lGrad = lctx.createLinearGradient(4, 10, 50, 38);
  lGrad.addColorStop(0, p.lStops[0]);
  lGrad.addColorStop(0.55, p.lStops[1]);
  lGrad.addColorStop(1, p.lStops[2]);
  lctx.fillStyle = lGrad;
  lctx.beginPath();
  lctx.moveTo(6, 12);
  lctx.bezierCurveTo(22, 6, 46, 16, 50, 28);
  lctx.bezierCurveTo(48, 39, 28, 40, 14, 30);
  lctx.bezierCurveTo(8, 25, 6, 18, 6, 12);
  lctx.closePath();
  lctx.fill();
  lctx.strokeStyle = p.rim;
  lctx.lineWidth = 1.8;
  lctx.stroke();
  lctx.strokeStyle = p.vein;
  lctx.lineWidth = 1.1;
  lctx.beginPath();
  lctx.moveTo(8, 14);
  lctx.quadraticCurveTo(28, 22, 46, 28);
  lctx.moveTo(15, 22);
  lctx.quadraticCurveTo(26, 28, 36, 32);
  lctx.stroke();
  lctx.fillStyle = p.fleck;
  lctx.beginPath();
  lctx.arc(38, 28, 1.4, 0, Math.PI * 2);
  lctx.fill();
  lctx.restore();
  return lc;
}

function createBoboAccessoryCanvas(acc: BoboAccessory): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(116, 140);
  const cx = 58;
  const headY = 44;
  ctx.save();
  if (acc === 'moon_tiara') {
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#0f4c64';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, headY - 12, 16, Math.PI + 0.35, -0.35);
    ctx.quadraticCurveTo(cx, headY - 18, cx - 15, headY - 17.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crescent moon crest
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, headY - 26, 6.2, 0.25, Math.PI * 1.9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(cx + 2, headY - 27, 4.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'flower_crown') {
    const blossoms = [
      { x: cx - 15, y: headY - 17, c: '#f472b6' },
      { x: cx - 6, y: headY - 22, c: '#fef9c3' },
      { x: cx + 4, y: headY - 22, c: '#67e8f9' },
      { x: cx + 14, y: headY - 17, c: '#f9a8d4' },
    ];
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 19, headY - 14);
    ctx.quadraticCurveTo(cx, headY - 26, cx + 19, headY - 14);
    ctx.stroke();
    for (const b of blossoms) {
      ctx.fillStyle = b.c;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'crystal_bow') {
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#0f4c64';
    ctx.lineWidth = 1.8;
    // Left bow wing
    ctx.beginPath();
    ctx.moveTo(cx + 8, headY - 19);
    ctx.lineTo(cx - 4, headY - 28);
    ctx.lineTo(cx - 6, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right bow wing
    ctx.beginPath();
    ctx.moveTo(cx + 8, headY - 19);
    ctx.lineTo(cx + 22, headY - 26);
    ctx.lineTo(cx + 20, headY - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Center crystal knot
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(cx + 8, headY - 19, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  return c;
}

function drawBoboWingAssets(scene: Phaser.Scene): void {
  const styles: BoboWingStyle[] = ['classic', 'emerald', 'starlight', 'amethyst'];
  for (const st of styles) {
    const uc = createBoboUpperWingCanvas(st);
    const lc = createBoboLowerWingCanvas(st);
    register(scene, `bobo_wing_upper_${st}`, uc);
    register(scene, `bobo_wing_lower_${st}`, lc);
    if (st === 'classic') {
      register(scene, 'bobo_wing_upper', uc);
      register(scene, 'bobo_wing_lower', lc);
    }
  }

  const accessories: BoboAccessory[] = ['star_pin', 'moon_tiara', 'flower_crown', 'crystal_bow'];
  for (const acc of accessories) {
    register(scene, `bobo_acc_${acc}`, createBoboAccessoryCanvas(acc));
  }

  // Soft translucent cyan-turquoise fairy aura halo (tinted live per BoboAuraStyle)
  const [ac, actx] = makeCanvas(168, 168);
  const aGrad = actx.createRadialGradient(84, 84, 10, 84, 84, 80);
  aGrad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
  aGrad.addColorStop(0.38, 'rgba(224, 242, 254, 0.28)');
  aGrad.addColorStop(0.7, 'rgba(186, 230, 253, 0.1)');
  aGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  actx.fillStyle = aGrad;
  actx.fillRect(0, 0, 168, 168);
  register(scene, 'bobo_aura', ac);

  // Crisp 4-point magical sparkle mote
  const [sc, sctx] = makeCanvas(28, 28);
  sctx.save();
  const sGrad = sctx.createRadialGradient(14, 14, 1, 14, 14, 13);
  sGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  sGrad.addColorStop(0.45, 'rgba(224, 242, 254, 0.72)');
  sGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  sctx.fillStyle = sGrad;
  sctx.fillRect(0, 0, 28, 28);
  sctx.fillStyle = '#f0f9ff';
  drawStarPath(sctx, 14, 14, 4, 10, 2.6);
  sctx.fill();
  sctx.restore();
  register(scene, 'bobo_sparkle', sc);
}

function renderBoboBodyCanvas(canvas: HTMLCanvasElement, mood: BoboDrawMood): void {
  // Full-body luminous fairy canvas (116x140) — cleanly proportioned smaller than Subhan
  canvas.width = 116;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 116, 140);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const cx = 58;
  const headY = mood === 'sad' ? 47 : mood === 'curious' ? 45 : 44;
  const skinOutline = '#182436';

  ctx.save();
  if (mood === 'curious') {
    ctx.translate(cx, headY + 20);
    ctx.rotate(0.06);
    ctx.translate(-cx, -(headY + 20));
  }

  // ---- 1. BACK LAYER: Flowing magical hair + jaunty fairy ponytail curl ----
  const backHairGrad = ctx.createLinearGradient(cx - 26, 12, cx + 28, 86);
  backHairGrad.addColorStop(0, '#0284c7');
  backHairGrad.addColorStop(0.48, '#0891b2');
  backHairGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = backHairGrad;
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  // Side ponytail sweeping gracefully to the right
  ctx.beginPath();
  ctx.moveTo(cx + 12, headY - 14);
  ctx.bezierCurveTo(cx + 32, headY - 26, cx + 44, headY - 6, cx + 38, headY + 14);
  ctx.bezierCurveTo(cx + 34, headY + 24, cx + 22, headY + 20, cx + 26, headY + 10);
  ctx.bezierCurveTo(cx + 30, headY + 2, cx + 24, headY - 8, cx + 10, headY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flowing lower hair behind shoulders
  ctx.beginPath();
  ctx.moveTo(cx - 23, headY - 6);
  ctx.bezierCurveTo(cx - 32, headY + 16, cx - 26, headY + 34, cx - 14, headY + 36);
  ctx.quadraticCurveTo(cx, headY + 42, cx + 14, headY + 35);
  ctx.bezierCurveTo(cx + 27, headY + 30, cx + 30, headY + 10, cx + 22, headY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute ahoge / magical hair swirl tuft at top
  ctx.beginPath();
  ctx.moveTo(cx - 3, headY - 21);
  ctx.quadraticCurveTo(cx + 2, headY - 37, cx + 14, headY - 28);
  ctx.quadraticCurveTo(cx + 8, headY - 24, cx + 4, headY - 20);
  ctx.closePath();
  ctx.fillStyle = '#22d3ee';
  ctx.fill();
  ctx.stroke();

  // ---- 2. MAGICAL LITTLE LEGS & FAIRY SLIPPERS (graceful floating pose) ----
  const drawLeg = (hipX: number, kneeX: number, kneeY: number, footX: number, footY: number, angle: number) => {
    // Leg
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 7.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 99);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY);
    ctx.stroke();

    ctx.strokeStyle = '#f8e1d4';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(hipX, 99);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY);
    ctx.stroke();

    // Gold ankle ribbon
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(footX - 3.5, footY - 4);
    ctx.lineTo(footX + 3.5, footY - 3);
    ctx.stroke();

    // Cute curled-toe deep-teal fairy slipper
    ctx.save();
    ctx.translate(footX, footY + 1);
    ctx.rotate(angle);
    ctx.fillStyle = '#0f4c64';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.quadraticCurveTo(3, -5, 8.5, -1);
    ctx.quadraticCurveTo(10, 2, 5, 4);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.arc(4.5, -0.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (mood === 'excited' || mood === 'happy') {
    // Joyful kicked-up flying pose
    drawLeg(cx - 5, cx - 12, 111, cx - 16, 122, -0.35);
    drawLeg(cx + 6, cx + 10, 110, cx + 16, 123, 0.25);
  } else if (mood === 'sad' || mood === 'worried') {
    // Softly tucked legs
    drawLeg(cx - 4, cx - 7, 111, cx - 6, 123, 0.05);
    drawLeg(cx + 4, cx + 8, 112, cx + 9, 124, -0.05);
  } else {
    // Graceful mid-air fairy float
    drawLeg(cx - 4, cx - 10, 112, cx - 13, 125, -0.2);
    drawLeg(cx + 5, cx + 7, 110, cx + 11, 122, 0.16);
  }

  // ---- 3. NECK & SMALL MAGICAL ARMS ----
  // Neck
  ctx.fillStyle = '#f8dfd0';
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2;
  ctx.fillRect(cx - 3.5, headY + 17, 7, 10);

  const drawArm = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 6.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ex, ey, hx, hy);
    ctx.stroke();

    ctx.strokeStyle = '#fdeae0';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ex, ey, hx, hy);
    ctx.stroke();

    // Cute tiny rounded hand
    ctx.fillStyle = '#fff1e8';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  if (mood === 'excited' || mood === 'happy') {
    drawArm(cx - 10, 72, cx - 22, 65, cx - 27, 54);
    drawArm(cx + 10, 72, cx + 22, 65, cx + 27, 54);
  } else if (mood === 'angry') {
    // Determined hands-on-hips stance
    drawArm(cx - 10, 72, cx - 22, 79, cx - 15, 86);
    drawArm(cx + 10, 72, cx + 22, 79, cx + 15, 86);
  } else if (mood === 'scared') {
    drawArm(cx - 10, 72, cx - 20, 68, cx - 14, 59);
    drawArm(cx + 10, 72, cx + 20, 68, cx + 14, 59);
  } else if (mood === 'surprised') {
    drawArm(cx - 10, 72, cx - 24, 70, cx - 26, 62);
    drawArm(cx + 10, 72, cx + 24, 70, cx + 26, 62);
  } else if (mood === 'worried' || mood === 'sad') {
    drawArm(cx - 10, 72, cx - 15, 82, cx - 8, 86);
    drawArm(cx + 10, 72, cx + 15, 82, cx + 8, 86);
  } else if (mood === 'talk' || mood === 'curious') {
    drawArm(cx - 10, 72, cx - 19, 80, cx - 20, 88);
    drawArm(cx + 10, 72, cx + 22, 70, cx + 25, 62);
  } else {
    drawArm(cx - 10, 72, cx - 19, 80, cx - 22, 87);
    drawArm(cx + 10, 72, cx + 19, 80, cx + 22, 87);
  }

  // ---- 4. LAYERED PETAL-SKIRT FAIRY OUTFIT ----
  // Fluttering back petal layer
  const skirtGrad = ctx.createLinearGradient(cx, 82, cx, 108);
  skirtGrad.addColorStop(0, '#0f766e');
  skirtGrad.addColorStop(0.55, '#06b6d4');
  skirtGrad.addColorStop(1, '#67e8f9');
  ctx.fillStyle = skirtGrad;
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2.1;

  // Layered petals radiating from waist
  const petals = [
    { dx: -19, drop: 20, w: 10 },
    { dx: -10, drop: 25, w: 10 },
    { dx: 0, drop: 27, w: 11 },
    { dx: 10, drop: 25, w: 10 },
    { dx: 19, drop: 20, w: 10 },
  ];
  for (const p of petals) {
    ctx.beginPath();
    ctx.moveTo(cx + p.dx * 0.35, 83);
    ctx.quadraticCurveTo(cx + p.dx - p.w * 0.6, 94, cx + p.dx, 83 + p.drop);
    ctx.quadraticCurveTo(cx + p.dx + p.w * 0.6, 94, cx + p.dx * 0.35 + 4, 83);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Luminous soft cyan rim on petal tips
  ctx.strokeStyle = 'rgba(207, 250, 254, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 21, 100);
  ctx.quadraticCurveTo(cx - 10, 107, cx, 109);
  ctx.quadraticCurveTo(cx + 10, 107, cx + 21, 100);
  ctx.stroke();

  // Fitted sapphire-teal bodice
  const bodiceGrad = ctx.createLinearGradient(cx - 10, 68, cx + 10, 86);
  bodiceGrad.addColorStop(0, '#0284c7');
  bodiceGrad.addColorStop(0.55, '#0f766e');
  bodiceGrad.addColorStop(1, '#0e4f66');
  ctx.fillStyle = bodiceGrad;
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 69);
  ctx.quadraticCurveTo(cx, 66, cx + 10, 69);
  ctx.lineTo(cx + 11, 84);
  ctx.quadraticCurveTo(cx, 88, cx - 11, 84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate luminous collar trim
  ctx.strokeStyle = '#a5f3fc';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - 9, 70);
  ctx.quadraticCurveTo(cx, 75, cx + 9, 70);
  ctx.stroke();

  // Antique-gold waist sash + glowing turquoise gem
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - 11, 83);
  ctx.quadraticCurveTo(cx, 86.5, cx + 11, 83);
  ctx.stroke();
  ctx.fillStyle = '#67e8f9';
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.5;
  drawStarPath(ctx, cx, 84.5, 4, 5.2, 2.3);
  ctx.fill();
  ctx.stroke();

  // Small cute puffed shoulder sleeves
  [cx - 10, cx + 10].forEach((sx) => {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(sx, 71, 4.6, 4.2, sx < cx ? -0.3 : 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // ---- 5. HEAD & ADORABLE EXPRESSIVE FACE ----
  // Soft tiny pointed fairy ears peeking through hair
  [-1, 1].forEach((dir) => {
    ctx.fillStyle = '#f6d2be';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 20, headY + 1);
    ctx.lineTo(cx + dir * 27.5, headY - 3);
    ctx.lineTo(cx + dir * 21, headY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  const faceGrad = ctx.createRadialGradient(cx - 6, headY - 5, 3, cx, headY, 24);
  faceGrad.addColorStop(0, '#fff7f0');
  faceGrad.addColorStop(0.68, '#fbe2d2');
  faceGrad.addColorStop(1, '#eec6b0');
  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, headY + 2, 21.5, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft rosy cheeks (stronger when happy/excited/angry)
  const blushAlpha = mood === 'excited' || mood === 'happy' || mood === 'angry' ? 0.56 : 0.36;
  ctx.fillStyle = `rgba(244, 114, 182, ${blushAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx - 12.5, headY + 8.5, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 12.5, headY + 8.5, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered magical front hair bangs framing her face
  const frontHairGrad = ctx.createLinearGradient(cx - 20, headY - 22, cx + 20, headY + 6);
  frontHairGrad.addColorStop(0, '#38bdf8');
  frontHairGrad.addColorStop(0.45, '#06b6d4');
  frontHairGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = frontHairGrad;
  ctx.strokeStyle = skinOutline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 23, headY + 1);
  ctx.bezierCurveTo(cx - 25, headY - 19, cx - 10, headY - 25, cx, headY - 23);
  ctx.bezierCurveTo(cx + 14, headY - 24, cx + 25, headY - 16, cx + 23, headY + 2);
  // Curved sweet bangs
  ctx.quadraticCurveTo(cx + 18, headY - 8, cx + 12, headY - 6);
  ctx.quadraticCurveTo(cx + 8, headY - 12, cx + 3, headY - 4);
  ctx.quadraticCurveTo(cx - 3, headY - 12, cx - 8, headY - 5);
  ctx.quadraticCurveTo(cx - 16, headY - 9, cx - 23, headY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glossy luminous hair arc highlight
  ctx.strokeStyle = 'rgba(207, 250, 254, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, headY - 4, 15.5, Math.PI + 0.45, -0.52);
  ctx.stroke();

  // Side-hair wispy framing curls
  [-1, 1].forEach((dir) => {
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 21, headY - 5);
    ctx.quadraticCurveTo(cx + dir * 26, headY + 7, cx + dir * 20, headY + 18);
    ctx.quadraticCurveTo(cx + dir * 18, headY + 10, cx + dir * 19, headY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Glowing turquoise star-crystal hairpin on left temple
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#0f4c64';
  ctx.lineWidth = 1.4;
  drawStarPath(ctx, cx - 15, headY - 15, 4, 6.2, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a5f3fc';
  ctx.beginPath();
  ctx.arc(cx - 15, headY - 15, 2.0, 0, Math.PI * 2);
  ctx.fill();

  // ---- 6. LARGE EXPRESSIVE EYES & BROWS ----
  const drawEye = (ex: number, ey: number, side: -1 | 1) => {
    if (mood === 'happy') {
      // Joyful smiling curved eyes (^ ^)
      ctx.strokeStyle = skinOutline;
      ctx.lineWidth = 2.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 5.4, Math.PI + 0.18, -0.18);
      ctx.stroke();
      // Little eyelash flick
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex + side * 4.8, ey);
      ctx.lineTo(ex + side * 7.2, ey - 2.2);
      ctx.stroke();
      return;
    }

    if (mood === 'blink') {
      // Peaceful closed blinking lashes
      ctx.strokeStyle = skinOutline;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey - 1, 5.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex + side * 4.8, ey + 1);
      ctx.lineTo(ex + side * 6.8, ey + 2.6);
      ctx.stroke();
      return;
    }

    // Open jewel-like expressive fairy eye
    const rx = mood === 'surprised' || mood === 'scared' ? 5.8 : 5.6;
    const ry = mood === 'surprised' ? 7.6 : mood === 'scared' ? 7.0 : mood === 'excited' ? 6.9 : 6.4;
    const lookX = mood === 'curious' ? 1.8 : 0.4;
    const lookY = mood === 'sad' ? 1.2 : mood === 'excited' ? -0.4 : 0;

    // Eye white
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jewel-toned teal-sapphire iris gradient
    const irisR = mood === 'scared' ? 3.2 : mood === 'surprised' ? 3.5 : 4.2;
    const ix = ex + lookX;
    const iy = ey + lookY;
    const irisGrad = ctx.createRadialGradient(ix, iy + 1.5, 0.5, ix, iy, irisR + 0.5);
    irisGrad.addColorStop(0, '#67e8f9');
    irisGrad.addColorStop(0.55, '#0284c7');
    irisGrad.addColorStop(1, '#0c2d48');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ix, iy, irisR, irisR * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pupil
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(ix, iy - 0.2, irisR * 0.48, irisR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Special starry gleam inside excited eyes
    if (mood === 'excited') {
      ctx.fillStyle = '#fef9c3';
      drawStarPath(ctx, ix - 0.4, iy + 1.4, 4, 2.7, 1.1);
      ctx.fill();
    } else if (mood === 'sad') {
      // Soft glistening tear pool at bottom edge
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.beginPath();
      ctx.ellipse(ex, ey + ry - 1.4, 3.6, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual sparkling white catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ix - 1.5, iy - 2.3, 1.85, 0, Math.PI * 2);
    ctx.arc(ix + 1.7, iy + 1.6, 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Lush curved upper eyelash wing
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, rx + 0.2, Math.PI + 0.12, -0.12);
    ctx.stroke();
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(ex + side * (rx - 0.4), ey - 2.6);
    ctx.lineTo(ex + side * (rx + 2.8), ey - 4.8);
    ctx.stroke();
  };

  drawEye(cx - 8.2, headY + 2.2, -1);
  drawEye(cx + 8.2, headY + 2.2, 1);

  // Expressive delicate eyebrows
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  if (mood === 'angry') {
    ctx.beginPath();
    ctx.moveTo(cx - 13, headY - 7.5);
    ctx.lineTo(cx - 4.5, headY - 4.5);
    ctx.moveTo(cx + 13, headY - 7.5);
    ctx.lineTo(cx + 4.5, headY - 4.5);
    ctx.stroke();
  } else if (mood === 'worried' || mood === 'sad' || mood === 'scared') {
    ctx.beginPath();
    ctx.moveTo(cx - 13, headY - 5.2);
    ctx.lineTo(cx - 4.8, headY - 8.0);
    ctx.moveTo(cx + 13, headY - 5.2);
    ctx.lineTo(cx + 4.8, headY - 8.0);
    ctx.stroke();
  } else if (mood === 'surprised' || mood === 'excited') {
    ctx.beginPath();
    ctx.arc(cx - 8.2, headY - 6.5, 5, Math.PI + 0.45, -0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 8.2, headY - 6.5, 5, Math.PI + 0.45, -0.45);
    ctx.stroke();
  }

  // ---- 7. SWEET EXPRESSIVE MOUTH ----
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  if (mood === 'talk') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(cx, headY + 12.2, 4.0, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'excited') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(cx, headY + 10.6, 5.2, 0.05, Math.PI - 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'happy') {
    ctx.beginPath();
    ctx.arc(cx, headY + 9.8, 4.8, 0.18, Math.PI - 0.18);
    ctx.stroke();
  } else if (mood === 'worried') {
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, headY + 13);
    ctx.quadraticCurveTo(cx - 1.5, headY + 10.5, cx, headY + 12.6);
    ctx.quadraticCurveTo(cx + 1.5, headY + 14.5, cx + 4.5, headY + 12);
    ctx.stroke();
  } else if (mood === 'sad') {
    ctx.beginPath();
    ctx.arc(cx, headY + 16.5, 4.6, Math.PI + 0.35, -0.35);
    ctx.stroke();
  } else if (mood === 'angry') {
    ctx.beginPath();
    ctx.arc(cx, headY + 15.8, 4.2, Math.PI + 0.4, -0.4);
    ctx.stroke();
  } else if (mood === 'surprised' || mood === 'scared') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(cx, headY + 12.8, 3.1, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'curious') {
    ctx.beginPath();
    ctx.arc(cx + 0.5, headY + 12.2, 2.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // idle / blink gentle sweet smile
    ctx.beginPath();
    ctx.arc(cx, headY + 9.8, 4.0, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  // ---- 8. MOOD ACCENT MARKS ----
  if (mood === 'curious') {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#0f4c64';
    ctx.lineWidth = 1.2;
    drawStarPath(ctx, cx + 28, headY - 16, 4, 6.5, 2.4);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'scared' || mood === 'worried') {
    // Cool translucent sweat drop
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 22, headY - 14);
    ctx.quadraticCurveTo(cx + 26, headY - 6, cx + 22, headY - 4);
    ctx.quadraticCurveTo(cx + 18, headY - 6, cx + 22, headY - 14);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'sad') {
    // Tiny falling teardrop
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.ellipse(cx - 10, headY + 11.5, 1.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'angry') {
    // Cute feisty cross-spark mark
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx + 24, headY - 21);
    ctx.lineTo(cx + 28, headY - 17);
    ctx.moveTo(cx + 28, headY - 21);
    ctx.lineTo(cx + 24, headY - 17);
    ctx.stroke();
  } else if (mood === 'surprised') {
    // Delicate exclamation glint
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + 28, headY - 22);
    ctx.lineTo(cx + 28, headY - 12);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx + 28, headY - 7.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBobo(scene: Phaser.Scene, key: string, mood: BoboDrawMood): void {
  const [canvas] = makeCanvas(116, 140);
  renderBoboBodyCanvas(canvas, mood);
  register(scene, key, canvas);
}

const AURA_PREVIEW_RGBA: Record<BoboAuraStyle, [string, string, string]> = {
  cyan: ['rgba(56,189,248,0.45)', 'rgba(45,212,191,0.22)', '#a5f3fc'],
  gold: ['rgba(251,191,36,0.46)', 'rgba(254,240,138,0.22)', '#fef08a'],
  violet: ['rgba(168,85,247,0.48)', 'rgba(216,180,254,0.24)', '#d8b4fe'],
  aurora: ['rgba(45,212,191,0.48)', 'rgba(110,231,183,0.22)', '#99f6e4'],
};

export function renderBoboPreviewToCanvas(
  canvas: HTMLCanvasElement,
  wing: BoboWingStyle,
  accessory: BoboAccessory,
  aura: BoboAuraStyle,
  mood: 'idle' | 'happy' | 'excited' = 'happy',
  wingFlapAngle = 0
): void {
  const W = 190;
  const H = 180;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2 + 4;

  // Aura glow behind Bobo
  const [innerAura, midAura, sparkHex] = AURA_PREVIEW_RGBA[aura];
  const g = ctx.createRadialGradient(cx, cy - 6, 8, cx, cy - 6, 78);
  g.addColorStop(0, innerAura);
  g.addColorStop(0.5, midAura);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Flapping translucent wings
  const upperW = createBoboUpperWingCanvas(wing);
  const lowerW = createBoboLowerWingCanvas(wing);
  const tilt = Math.sin(wingFlapAngle) * 0.22;
  const spread = 0.78 + Math.cos(wingFlapAngle) * 0.16;

  // Lower right & left
  ctx.save();
  ctx.translate(cx + 8, cy + 8);
  ctx.rotate(-tilt * 0.75 + 0.12);
  ctx.scale(spread * 0.85, 0.85);
  ctx.drawImage(lowerW, -6, -12);
  ctx.restore();

  ctx.save();
  ctx.translate(cx - 8, cy + 8);
  ctx.scale(-spread * 0.85, 0.85);
  ctx.rotate(-tilt * 0.75 + 0.12);
  ctx.drawImage(lowerW, -6, -12);
  ctx.restore();

  // Upper right & left
  ctx.save();
  ctx.translate(cx + 6, cy + 2);
  ctx.rotate(tilt);
  ctx.scale(spread * 0.92, 0.92);
  ctx.drawImage(upperW, -6, -42);
  ctx.restore();

  ctx.save();
  ctx.translate(cx - 6, cy + 2);
  ctx.scale(-spread * 0.92, 0.92);
  ctx.rotate(tilt);
  ctx.drawImage(upperW, -6, -42);
  ctx.restore();

  // Bobo body + accessory overlay
  const [bodyC] = makeCanvas(116, 140);
  renderBoboBodyCanvas(bodyC, mood);
  ctx.drawImage(bodyC, cx - 58, cy - 70);

  if (accessory !== 'star_pin') {
    const accC = createBoboAccessoryCanvas(accessory);
    ctx.drawImage(accC, cx - 58, cy - 70);
  }

  // Orbiting sparkle motes
  ctx.fillStyle = sparkHex;
  const sparks = [
    { a: wingFlapAngle * 0.35 + 0.2, rx: 64, ry: 34, r: 4.5 },
    { a: wingFlapAngle * 0.35 + 2.1, rx: 56, ry: 48, r: 3.4 },
    { a: -wingFlapAngle * 0.28 + 4.1, rx: 68, ry: 28, r: 4.0 },
  ];
  for (const sp of sparks) {
    const sx = cx + Math.cos(sp.a) * sp.rx;
    const sy = cy - 4 + Math.sin(sp.a) * sp.ry;
    drawStarPath(ctx, sx, sy, 4, sp.r, sp.r * 0.34);
    ctx.fill();
  }
}

/**
 * Removes solid pitch-black #000000 backdrop from the hand-painted Shadow King full-body JPEG
 * using edge-flood BFS so his blackened obsidian armor & dark helm interior stay 100% solid!
 */
function buildShadowKingTransparentHD(scene: Phaser.Scene): HTMLCanvasElement | null {
  if (!scene.textures.exists('sk_fullbody_raw')) return null;
  const tex = scene.textures.get('sk_fullbody_raw');
  const srcImg = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
  if (!srcImg) return null;

  const W = 384;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.drawImage(srcImg, 0, 0, W, H);
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;

  const visited = new Uint8Array(W * H);
  const bgMask = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const isPureBg = (idx: number) => {
    const p = idx * 4;
    const maxC = Math.max(d[p], d[p + 1], d[p + 2]);
    return maxC <= 26;
  };

  const push = (x: number, y: number) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const idx = y * W + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isPureBg(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood-fill exclusively from outer borders
  for (let x = 0; x < W; x++) {
    push(x, 0);
    push(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    push(0, y);
    push(W - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % W;
    const y = (idx - x) / W;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  // Zero alpha on background and feather semi-dark edge smoke wisps smoothly
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    if (bgMask[i]) {
      d[p + 3] = 0;
    } else {
      const x = i % W;
      const y = (i - x) / W;
      const nearBg =
        (x > 0 && bgMask[i - 1]) ||
        (x < W - 1 && bgMask[i + 1]) ||
        (y > 0 && bgMask[i - W]) ||
        (y < H - 1 && bgMask[i + W]);
      if (nearBg) {
        const lum = Math.max(d[p], d[p + 1], d[p + 2]);
        if (lum < 64) {
          d[p + 3] = Math.round(((lum - 18) / 46) * 255);
          if (d[p + 3] < 0) d[p + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  register(scene, 'shadow_king_hd', canvas);
  return canvas;
}

function drawShadowKingFxAssets(scene: Phaser.Scene): void {
  // 1. Rotating dark arcane rune circle behind Shadow King during casting/summon
  {
    const [c, ctx] = makeCanvas(280, 280);
    const cx = 140;
    const cy = 140;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(126, 34, 206, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 102, 0, Math.PI * 2);
    ctx.stroke();
    // Inscribed hexagram & sigil spokes
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + t * (Math.PI / 3);
        const x = cx + Math.cos(a) * 100;
        const y = cy + Math.sin(a) * 100;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.fillStyle = '#e879f9';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110, i % 2 === 0 ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    register(scene, 'sk_rune_ring', c);
  }

  // 2. Soft billowing dark-violet shadow smoke plume
  {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(30, 10, 48, 0.72)');
    g.addColorStop(0.5, 'rgba(88, 28, 135, 0.34)');
    g.addColorStop(1, 'rgba(15, 5, 28, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    register(scene, 'sk_smoke_plume', c);
  }

  // 3. Piercing amethyst-white eye flare glint
  {
    const [c, ctx] = makeCanvas(48, 28);
    const g = ctx.createRadialGradient(24, 14, 1, 24, 14, 22);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    g.addColorStop(0.32, 'rgba(216, 180, 254, 0.85)');
    g.addColorStop(0.68, 'rgba(147, 51, 234, 0.32)');
    g.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 48, 28);
    register(scene, 'sk_eye_glow', c);
  }

  // 4. Void dark-magic orb
  {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 245, 255, 0.96)');
    g.addColorStop(0.3, 'rgba(192, 132, 252, 0.85)');
    g.addColorStop(0.68, 'rgba(88, 28, 135, 0.4)');
    g.addColorStop(1, 'rgba(15, 5, 28, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    register(scene, 'sk_void_orb', c);
  }

  // 5. Flowing tattered midnight cloak ribbon
  {
    const [c, ctx] = makeCanvas(96, 160);
    const grad = ctx.createLinearGradient(0, 0, 0, 156);
    grad.addColorStop(0, 'rgba(20, 12, 36, 0.92)');
    grad.addColorStop(0.62, 'rgba(46, 16, 76, 0.65)');
    grad.addColorStop(1, 'rgba(15, 6, 28, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(28, 4);
    ctx.quadraticCurveTo(8, 60, 18, 118);
    ctx.quadraticCurveTo(4, 146, 28, 156);
    ctx.quadraticCurveTo(44, 122, 62, 148);
    ctx.quadraticCurveTo(78, 108, 66, 56);
    ctx.quadraticCurveTo(82, 24, 58, 4);
    ctx.closePath();
    ctx.fill();
    register(scene, 'sk_cloak_ribbon', c);
  }

  // 6. Cursed violet shadow prison cage (used in Bobo kidnapping & rescue cutscenes!)
  {
    const [c, ctx] = makeCanvas(136, 166);
    const cx = 68;
    const g = ctx.createRadialGradient(cx, 84, 16, cx, 84, 66);
    g.addColorStop(0, 'rgba(88, 28, 135, 0.14)');
    g.addColorStop(0.75, 'rgba(126, 34, 206, 0.28)');
    g.addColorStop(1, 'rgba(192, 132, 252, 0.65)');
    ctx.fillStyle = g;
    roundedRect(ctx, 16, 16, 104, 134, 48);
    ctx.fill();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3.2;
    roundedRect(ctx, 16, 16, 104, 134, 48);
    ctx.stroke();

    // Dark obsidian wrought-iron curved bars
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 5;
    [-28, 0, 28].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox * 0.85, 22);
      ctx.quadraticCurveTo(cx + ox * 1.15, 84, cx + ox * 0.85, 146);
      ctx.stroke();
    });
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.6;
    [-28, 0, 28].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox * 0.85, 22);
      ctx.quadraticCurveTo(cx + ox * 1.15, 84, cx + ox * 0.85, 146);
      ctx.stroke();
    });
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, 84, 52, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    register(scene, 'sk_shadow_cage', c);
  }
}

function drawShadowKing(scene: Phaser.Scene, key: string, size = 128): void {
  // Always prefer the hand-painted alpha-keyed Shadow King HD artwork!
  const hdCanvas =
    scene.textures.exists('shadow_king_hd')
      ? (scene.textures.get('shadow_king_hd').getSourceImage() as HTMLCanvasElement)
      : buildShadowKingTransparentHD(scene);

  if (hdCanvas) {
    const [canvas, ctx] = makeCanvas(size, size);
    const scale = size / Math.max(hdCanvas.width, hdCanvas.height);
    const dw = hdCanvas.width * scale;
    const dh = hdCanvas.height * scale;
    ctx.drawImage(hdCanvas, (size - dw) / 2, (size - dh) / 2, dw, dh);
    register(scene, key, canvas);
    return;
  }

  // Fallback only if raw painting fails to load: richly shaded gothic armored monarch
  const [canvas, ctx] = makeCanvas(size, size);
  const s = size / 128;
  ctx.scale(s, s);
  const cx = 64;
  const cloakGrad = ctx.createLinearGradient(cx, 28, cx, 124);
  cloakGrad.addColorStop(0, '#181026');
  cloakGrad.addColorStop(0.55, '#2e104c');
  cloakGrad.addColorStop(1, 'rgba(15, 6, 28, 0.08)');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 28, 36);
  ctx.bezierCurveTo(cx - 56, 72, cx - 50, 108, cx - 36, 122);
  ctx.quadraticCurveTo(cx - 12, 108, cx, 124);
  ctx.quadraticCurveTo(cx + 16, 106, cx + 38, 122);
  ctx.bezierCurveTo(cx + 52, 104, cx + 56, 70, cx + 28, 36);
  ctx.closePath();
  ctx.fill();
  // Obsidian breastplate & spiked pauldrons
  const plateGrad = ctx.createLinearGradient(cx - 28, 36, cx + 28, 92);
  plateGrad.addColorStop(0, '#312e47');
  plateGrad.addColorStop(0.5, '#181826');
  plateGrad.addColorStop(1, '#3b0764');
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = '#6b21a8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 32, 42);
  ctx.lineTo(cx - 16, 36);
  ctx.lineTo(cx + 16, 36);
  ctx.lineTo(cx + 32, 42);
  ctx.lineTo(cx + 22, 86);
  ctx.lineTo(cx, 96);
  ctx.lineTo(cx - 22, 86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Hooded void head & jagged dark-iron crown
  ctx.fillStyle = '#090612';
  ctx.beginPath();
  ctx.ellipse(cx, 29, 15, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(cx - 15, 19);
  ctx.lineTo(cx - 19, 3);
  ctx.lineTo(cx - 8, 12);
  ctx.lineTo(cx, 0);
  ctx.lineTo(cx + 8, 12);
  ctx.lineTo(cx + 19, 3);
  ctx.lineTo(cx + 15, 19);
  ctx.closePath();
  ctx.fill();
  // Piercing glowing violet eyes
  ctx.fillStyle = '#e879f9';
  ctx.beginPath();
  ctx.ellipse(cx - 6, 28, 4, 2, 0.25, 0, Math.PI * 2);
  ctx.ellipse(cx + 6, 28, 4, 2, -0.25, 0, Math.PI * 2);
  ctx.fill();
  register(scene, key, canvas);
}

function drawEnemiesForWorld(scene: Phaser.Scene, worldId: WorldId): void {
  // Bespoke celestial star creatures exclusively for Secret World 6: Sitara Jheel!
  if (worldId === 6) {
    // Star Lantern Walker (glowing crystal-jelly star sprite)
    {
      const [c, ctx] = makeCanvas(62, 60);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      const g = ctx.createRadialGradient(31, 26, 4, 31, 30, 26);
      g.addColorStop(0, '#fef9c3');
      g.addColorStop(0.55, '#38bdf8');
      g.addColorStop(1, '#312e81');
      ctx.fillStyle = g;
      drawStarPath(ctx, 31, 29, 5, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(22, 49, 7, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(40, 49, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      [25, 37].forEach((ex) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(ex, 28, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(ex + 1, 26.8, 1.2, 0, Math.PI * 2);
        ctx.fill();
      });
      register(scene, 'enemy_walker_6', c);
    }
    // Moonstone Hopper Jumper
    {
      const [c, ctx] = makeCanvas(60, 60);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.moveTo(14, 48);
      ctx.lineTo(18, 20);
      ctx.lineTo(30, 8);
      ctx.lineTo(42, 20);
      ctx.lineTo(46, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      drawStarPath(ctx, 30, 20, 4, 8, 3.2);
      ctx.fill();
      [23, 37].forEach((ex) => {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(ex, 32, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(ex, 32, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      register(scene, 'enemy_jumper_6', c);
    }
    // Aurora Moth Flyer
    {
      const [c, ctx] = makeCanvas(72, 56);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.8;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.ellipse(16, 24, 15, 11, -0.35, 0, Math.PI * 2);
      ctx.ellipse(56, 24, 15, 11, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(14, 22, 3.8, 0, Math.PI * 2);
      ctx.arc(58, 22, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.ellipse(36, 28, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      [31, 41].forEach((ex) => {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ex, 26, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
      register(scene, 'enemy_flyer_6', c);
    }
    // Astral Sentinel Armored
    {
      const [c, ctx] = makeCanvas(64, 62);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#1e1b4b';
      roundedRect(ctx, 11, 18, 42, 32, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      [20, 32, 44].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx - 5, 19);
        ctx.lineTo(sx, 4);
        ctx.lineTo(sx + 5, 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.fillStyle = '#38bdf8';
      roundedRect(ctx, 18, 29, 28, 9, 4);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(26, 33.5, 3, 0, Math.PI * 2);
      ctx.arc(38, 33.5, 3, 0, Math.PI * 2);
      ctx.fill();
      register(scene, 'enemy_armored_6', c);
    }
    return;
  }

  const palettes: Record<WorldId, { body: string; dark: string; accent: string }> = {
    1: { body: '#ef4444', dark: '#b91c1c', accent: '#fde047' },
    2: { body: '#d97706', dark: '#92400e', accent: '#fde68a' },
    3: { body: '#38bdf8', dark: '#0369a1', accent: '#e0f2fe' },
    4: { body: '#ea580c', dark: '#9a3412', accent: '#fef08a' },
    5: { body: '#7c3aed', dark: '#4c1d95', accent: '#f0abfc' },
    6: { body: '#f59e0b', dark: '#b45309', accent: '#fef9c3' },
  };
  const pal = palettes[worldId];

  // Walker (classic cute grumpy mushroom-critter!)
  {
    const [canvas, ctx] = makeCanvas(60, 58);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(20, 49, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(40, 49, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stem belly
    ctx.fillStyle = '#fef3c7';
    roundedRect(ctx, 19, 30, 22, 18, 7);
    ctx.fill();
    ctx.stroke();
    // Cap dome
    ctx.fillStyle = pal.body;
    ctx.beginPath();
    ctx.moveTo(8, 34);
    ctx.quadraticCurveTo(10, 8, 30, 8);
    ctx.quadraticCurveTo(50, 8, 52, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Spots
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(19, 21, 4.5, 0, Math.PI * 2);
    ctx.arc(41, 20, 4, 0, Math.PI * 2);
    ctx.arc(30, 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    [24, 36].forEach((ex) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, 36, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 37, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(19, 30);
    ctx.lineTo(28, 33.5);
    ctx.moveTo(41, 30);
    ctx.lineTo(32, 33.5);
    ctx.stroke();
    register(scene, `enemy_walker_${worldId}`, canvas);
  }

  // Jumper
  {
    const [canvas, ctx] = makeCanvas(58, 58);
    ctx.fillStyle =
      worldId === 2 ? '#eab308' : worldId === 3 ? '#06b6d4' : worldId === 4 ? '#f97316' : worldId === 5 ? '#a855f7' : '#22c55e';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 46);
    ctx.quadraticCurveTo(10, 14, 29, 14);
    ctx.quadraticCurveTo(48, 14, 48, 46);
    ctx.quadraticCurveTo(29, 52, 10, 46);
    ctx.fill();
    ctx.stroke();
    [20, 38].forEach((ex) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, 16, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 16.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(29, 34, 7.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    register(scene, `enemy_jumper_${worldId}`, canvas);
  }

  // Flyer
  {
    const [canvas, ctx] = makeCanvas(68, 54);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(24, 24);
    ctx.quadraticCurveTo(3, 2, 8, 28);
    ctx.quadraticCurveTo(17, 34, 24, 28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44, 24);
    ctx.quadraticCurveTo(65, 2, 60, 28);
    ctx.quadraticCurveTo(51, 34, 44, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(34, 29, 15, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [28, 40].forEach((ex) => {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(ex, 27, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 27, 1.9, 0, Math.PI * 2);
      ctx.fill();
    });
    register(scene, `enemy_flyer_${worldId}`, canvas);
  }

  // Armored
  {
    const [canvas, ctx] = makeCanvas(62, 58);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(21, 49, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(41, 49, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    roundedRect(ctx, 10, 18, 42, 29, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    [21, 31, 41].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx - 5, 19);
      ctx.lineTo(sx, 5);
      ctx.lineTo(sx + 5, 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#0f172a';
    roundedRect(ctx, 17, 28, 28, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(25, 33, 3.2, 0, Math.PI * 2);
    ctx.arc(37, 33, 3.2, 0, Math.PI * 2);
    ctx.fill();
    register(scene, `enemy_armored_${worldId}`, canvas);
  }
}

function drawBosses(scene: Phaser.Scene): void {
  // 1. Grum
  {
    const [canvas, ctx] = makeCanvas(132, 132);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#78350f';
    roundedRect(ctx, 24, 24, 84, 94, 26);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(66, 28, 46, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [48, 84].forEach((ex) => {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex, 63, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 65, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(34, 47);
    ctx.lineTo(60, 55);
    ctx.moveTo(98, 47);
    ctx.lineTo(72, 55);
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    roundedRect(ctx, 44, 86, 44, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(52, 88, 8, 7);
    ctx.fillRect(72, 88, 8, 7);
    register(scene, 'boss_grum', canvas);
  }

  // 2. Sand Monster
  {
    const [canvas, ctx] = makeCanvas(132, 132);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(16, 118);
    ctx.quadraticCurveTo(18, 22, 66, 18);
    ctx.quadraticCurveTo(114, 22, 116, 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(30, 36, 72, 10);
    ctx.strokeRect(30, 36, 72, 10);
    [48, 84].forEach((ex) => {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(ex, 68, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(ex, 68, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#451a03';
    roundedRect(ctx, 42, 88, 48, 16, 7);
    ctx.fill();
    ctx.stroke();
    register(scene, 'boss_sand_monster', canvas);
  }

  // 3. Ice Beast
  {
    const [canvas, ctx] = makeCanvas(132, 132);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(32, 34);
    ctx.lineTo(14, 10);
    ctx.lineTo(44, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(100, 34);
    ctx.lineTo(118, 10);
    ctx.lineTo(88, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    roundedRect(ctx, 22, 22, 88, 94, 30);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    roundedRect(ctx, 34, 42, 64, 42, 16);
    ctx.fill();
    ctx.stroke();
    [50, 82].forEach((ex) => {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex, 60, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 60, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#e0f2fe';
    roundedRect(ctx, 46, 94, 40, 14, 5);
    ctx.fill();
    ctx.stroke();
    register(scene, 'boss_ice_beast', canvas);
  }

  // 4. Fire Dragon
  {
    const [canvas, ctx] = makeCanvas(144, 132);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(46, 56);
    ctx.lineTo(6, 20);
    ctx.lineTo(14, 70);
    ctx.lineTo(42, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(98, 56);
    ctx.lineTo(138, 20);
    ctx.lineTo(130, 70);
    ctx.lineTo(102, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    roundedRect(ctx, 34, 24, 76, 88, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(72, 84, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [56, 88].forEach((ex) => {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex, 48, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex, 48, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(72, 66, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    register(scene, 'boss_fire_dragon', canvas);
  }

  drawShadowKing(scene, 'boss_shadow_king', 136);

  // 6. Bespoke Celestial Star Guardian Boss for Secret World 6: Sitara Jheel!
  {
    const [canvas, ctx] = makeCanvas(148, 148);
    const cx = 74;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    // Radiant crystal wings
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cx - 22, 68);
    ctx.lineTo(8, 28);
    ctx.lineTo(22, 74);
    ctx.lineTo(10, 96);
    ctx.lineTo(cx - 20, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 22, 68);
    ctx.lineTo(140, 28);
    ctx.lineTo(126, 74);
    ctx.lineTo(138, 96);
    ctx.lineTo(cx + 20, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Golden celestial halo
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, 28, 36, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Indigo star-armor torso
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    const bGrad = ctx.createLinearGradient(cx, 30, cx, 128);
    bGrad.addColorStop(0, '#4f46e5');
    bGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bGrad;
    roundedRect(ctx, cx - 34, 34, 68, 88, 26);
    ctx.fill();
    ctx.stroke();
    // Glowing star chest core
    ctx.fillStyle = '#fef08a';
    drawStarPath(ctx, cx, 84, 5, 19, 8.5);
    ctx.fill();
    ctx.stroke();
    // Star mask eyes
    ctx.fillStyle = '#67e8f9';
    roundedRect(ctx, cx - 22, 49, 44, 15, 7);
    ctx.fill();
    ctx.stroke();
    [cx - 10, cx + 10].forEach((ex) => {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(ex, 56.5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Crown jewel
    ctx.fillStyle = '#facc15';
    drawStarPath(ctx, cx, 28, 5, 11, 5);
    ctx.fill();
    ctx.stroke();
    register(scene, 'boss_star_guardian', canvas);
  }
}

function drawTilesAndProps(scene: Phaser.Scene): void {
  for (const world of WORLD_LIST) {
    // Rich textured ground tile (World 6 gets its own carved glowing star-temple stone!)
    const [gCanvas, g] = makeCanvas(64, 64);
    if (world.id === 6) {
      g.fillStyle = '#1e1b4b';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#1b2436';
      roundedRect(g, 3, 24, 27, 16, 4);
      g.fill();
      roundedRect(g, 34, 24, 27, 16, 4);
      g.fill();
      roundedRect(g, 16, 44, 32, 16, 4);
      g.fill();
      g.fillStyle = '#d4b26a';
      drawStarPath(g, 32, 52, 4, 5, 2);
      g.fill();
      g.fillStyle = '#2d5a6c';
      g.fillRect(0, 0, 64, 15);
      g.fillStyle = '#5c91a1';
      g.fillRect(0, 2, 64, 4);
      g.fillStyle = '#8b7041';
      g.fillRect(0, 15, 64, 4);
      g.strokeStyle = OUTLINE;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, 1.3);
      g.lineTo(64, 1.3);
      g.stroke();
      register(scene, 'ground_6', gCanvas);
    } else {
      g.fillStyle = world.groundBody;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = world.groundAccent;
      roundedRect(g, 4, 26, 24, 14, 5);
      g.fill();
      roundedRect(g, 34, 32, 24, 13, 5);
      g.fill();
      roundedRect(g, 12, 46, 28, 13, 5);
      g.fill();
      g.fillStyle = 'rgba(203,213,225,0.08)';
      g.beginPath();
      g.ellipse(16, 30, 8, 2.5, 0, 0, Math.PI * 2);
      g.ellipse(46, 36, 8, 2.5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = world.groundTop;
      g.fillRect(0, 0, 64, 17);
      g.beginPath();
      for (let x = 0; x <= 64; x += 16) {
        g.arc(x + 8, 16, 8.5, 0, Math.PI);
      }
      g.fill();
      // Subtle rim highlight along walkable edge for clear visibility
      g.fillStyle = 'rgba(203,213,225,0.22)';
      g.fillRect(0, 2, 64, 3.5);
      if (world.id === 1) {
        // Subtle tiny moss tufts / muted wildflowers instead of bright cartoon dots
        g.fillStyle = '#477556';
        g.fillRect(11, 5, 3, 5);
        g.fillRect(15, 7, 2, 4);
        g.fillStyle = '#b9c4be';
        g.beginPath();
        g.arc(46, 11, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = OUTLINE;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, 1.3);
      g.lineTo(64, 1.3);
      g.stroke();
      register(scene, `ground_${world.id}`, gCanvas);
    }

    // Floating platform bridge (World 6 gets dark slate & antique gold rune bridge)
    const [pCanvas, p] = makeCanvas(144, 34);
    if (world.id === 6) {
      p.fillStyle = '#1e2538';
      p.strokeStyle = '#9c834c';
      p.lineWidth = 2.8;
      roundedRect(p, 2, 2, 140, 30, 10);
      p.fill();
      p.stroke();
      p.fillStyle = '#2f5d6e';
      roundedRect(p, 6, 5, 132, 9, 5);
      p.fill();
      p.fillStyle = '#c8aa68';
      [30, 72, 114].forEach((sx) => {
        drawStarPath(p, sx, 22, 4, 5, 2);
        p.fill();
      });
      register(scene, 'platform_6', pCanvas);
    } else {
      p.fillStyle = world.platformColor;
      p.strokeStyle = OUTLINE;
      p.lineWidth = 3;
      roundedRect(p, 2, 2, 140, 30, 9);
      p.fill();
      p.stroke();
      p.fillStyle = world.groundTop;
      roundedRect(p, 5, 4.5, 134, 10, 5);
      p.fill();
      // Subtle top rim highlight for crisp platform edge readability
      p.fillStyle = 'rgba(203,213,225,0.22)';
      p.fillRect(10, 5.5, 124, 2.5);
      p.strokeStyle = 'rgba(15,23,42,0.5)';
      p.lineWidth = 2;
      [38, 72, 106].forEach((sx) => {
        p.beginPath();
        p.moveTo(sx, 16);
        p.lineTo(sx, 30);
        p.stroke();
      });
      register(scene, `platform_${world.id}`, pCanvas);
    }

    // Moody atmospheric fantasy decorative trees / structures
    const [dCanvas, d] = makeCanvas(112, 140);
    d.strokeStyle = '#090d14';
    d.lineWidth = 2.6;
    if (world.id === 1) {
      // Ancient twilight pine/oak tree with deep forest greens
      d.fillStyle = '#3b291d';
      roundedRect(d, 46, 68, 20, 70, 6);
      d.fill();
      d.stroke();
      d.fillStyle = '#261a12';
      d.fillRect(57, 72, 7, 64);
      // Deep pine canopy layers
      d.fillStyle = '#183828';
      d.beginPath();
      d.arc(56, 56, 35, 0, Math.PI * 2);
      d.arc(29, 68, 22, 0, Math.PI * 2);
      d.arc(83, 68, 22, 0, Math.PI * 2);
      d.fill();
      d.stroke();
      // Subtle moonlit foliage edge
      d.fillStyle = '#28523c';
      d.beginPath();
      d.arc(46, 40, 15, 0, Math.PI * 2);
      d.arc(69, 46, 12, 0, Math.PI * 2);
      d.fill();
      // Tiny warm golden firefly glow nestled in branches
      d.fillStyle = 'rgba(232,193,104,0.75)';
      d.beginPath();
      d.arc(38, 66, 2.8, 0, Math.PI * 2);
      d.arc(74, 58, 2.2, 0, Math.PI * 2);
      d.fill();
    } else if (world.id === 2) {
      // Gnarled shadowy ancient cypress tree with hanging moss
      d.fillStyle = '#291f18';
      roundedRect(d, 44, 48, 24, 90, 7);
      d.fill();
      d.stroke();
      d.fillStyle = '#14302a';
      d.beginPath();
      d.moveTo(56, 14);
      d.lineTo(14, 72);
      d.lineTo(98, 72);
      d.closePath();
      d.fill();
      d.stroke();
      d.fillStyle = '#1c4239';
      d.beginPath();
      d.moveTo(56, 34);
      d.lineTo(22, 86);
      d.lineTo(90, 86);
      d.closePath();
      d.fill();
      d.stroke();
      // Hanging moss strands
      d.strokeStyle = '#316155';
      d.lineWidth = 2.4;
      [30, 44, 70, 82].forEach((mx) => {
        d.beginPath();
        d.moveTo(mx, 78);
        d.lineTo(mx, 102 + (mx % 10));
        d.stroke();
      });
    } else if (world.id === 3) {
      // Sunken dark stone column & muted deep-teal kelp
      d.fillStyle = '#1e2f3b';
      roundedRect(d, 40, 38, 32, 98, 5);
      d.fill();
      d.stroke();
      d.fillStyle = '#2a4252';
      roundedRect(d, 34, 30, 44, 14, 4);
      d.fill();
      d.stroke();
      d.strokeStyle = '#275966';
      d.lineWidth = 5;
      d.beginPath();
      d.moveTo(26, 136);
      d.quadraticCurveTo(18, 92, 34, 56);
      d.moveTo(86, 136);
      d.quadraticCurveTo(96, 98, 80, 66);
      d.stroke();
      // Subtle bioluminescent pearl tips
      d.fillStyle = 'rgba(94,234,212,0.55)';
      d.beginPath();
      d.arc(34, 56, 3.2, 0, Math.PI * 2);
      d.arc(80, 66, 2.8, 0, Math.PI * 2);
      d.fill();
    } else if (world.id === 4) {
      // Brooding volcanic slate spire with subtle ember crack
      d.fillStyle = '#2c2f3b';
      d.beginPath();
      d.moveTo(18, 136);
      d.lineTo(40, 30);
      d.lineTo(62, 66);
      d.lineTo(84, 26);
      d.lineTo(98, 136);
      d.closePath();
      d.fill();
      d.stroke();
      d.fillStyle = '#c25b2a';
      d.beginPath();
      d.arc(56, 108, 10, 0, Math.PI * 2);
      ctxDrawGlow(d, 56, 108, 18);
      d.fill();
    } else if (world.id === 6) {
      // Mysterious dark weeping willow tree with muted warm hanging lanterns
      d.fillStyle = '#1f2336';
      roundedRect(d, 44, 68, 24, 70, 9);
      d.fill();
      d.stroke();
      d.fillStyle = '#1b3d4a';
      d.beginPath();
      d.arc(56, 52, 36, 0, Math.PI * 2);
      d.arc(28, 66, 22, 0, Math.PI * 2);
      d.arc(84, 66, 22, 0, Math.PI * 2);
      d.fill();
      d.stroke();
      d.fillStyle = '#2c5c6b';
      d.beginPath();
      d.arc(46, 38, 14, 0, Math.PI * 2);
      d.fill();
      // Hanging warm amber lanterns
      [[24, 96], [56, 102], [88, 94]].forEach(([lx, ly]) => {
        d.strokeStyle = '#9e8244';
        d.lineWidth = 1.8;
        d.beginPath();
        d.moveTo(lx, 72);
        d.lineTo(lx, ly - 5);
        d.stroke();
        d.fillStyle = 'rgba(232,193,104,0.3)';
        d.beginPath();
        d.arc(lx, ly, 10, 0, Math.PI * 2);
        d.fill();
        d.fillStyle = '#e5be67';
        d.beginPath();
        d.arc(lx, ly, 4.8, 0, Math.PI * 2);
        d.fill();
      });
    } else {
      // Shadow Kingdom dark carved monolith with muted purple banner
      d.fillStyle = '#262938';
      roundedRect(d, 42, 18, 28, 118, 6);
      d.fill();
      d.stroke();
      d.fillStyle = '#4e2f6e';
      d.beginPath();
      d.moveTo(46, 32);
      d.lineTo(66, 32);
      d.lineTo(66, 86);
      d.lineTo(56, 70);
      d.lineTo(46, 86);
      d.closePath();
      d.fill();
      d.stroke();
    }
    register(scene, `deco_${world.id}`, dCanvas);
  }

  // Moody forest bush (deep forest green, no smiling cartoon eyes)
  {
    const [canvas, ctx] = makeCanvas(104, 52);
    ctx.fillStyle = '#193b2a';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(28, 36, 18, Math.PI, 0);
    ctx.arc(52, 26, 22, Math.PI, 0);
    ctx.arc(76, 36, 18, Math.PI, 0);
    ctx.lineTo(94, 46);
    ctx.lineTo(10, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#29573f';
    ctx.beginPath();
    ctx.arc(46, 22, 9, 0, Math.PI * 2);
    ctx.arc(26, 34, 6, 0, Math.PI * 2);
    ctx.fill();
    // Subtle deep-teal forest berries
    ctx.fillStyle = '#4f9aa3';
    ctx.beginPath();
    ctx.arc(42, 34, 2.2, 0, Math.PI * 2);
    ctx.arc(62, 31, 2.0, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'prop_bush', canvas);
  }

  // Subtle glowing wildflower & fern clump
  {
    const [canvas, ctx] = makeCanvas(56, 44);
    const stems = [
      { x: 14, h: 19, col: '#6d5e8a' },
      { x: 28, h: 26, col: '#5a9ca8' },
      { x: 42, h: 17, col: '#7d6e96' },
    ];
    for (const s of stems) {
      ctx.strokeStyle = '#1f4232';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(s.x, 42);
      ctx.lineTo(s.x, 42 - s.h);
      ctx.stroke();
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.6;
      ctx.fillStyle = s.col;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 4.2, 42 - s.h + Math.sin(a) * 4.2, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#c8aa68';
      ctx.beginPath();
      ctx.arc(s.x, 42 - s.h, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    register(scene, 'prop_flowers', canvas);
  }

  // Weathered wooden adventure signpost (->)
  {
    const [canvas, ctx] = makeCanvas(64, 72);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#3b291d';
    roundedRect(ctx, 26, 20, 12, 48, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c412d';
    ctx.beginPath();
    ctx.moveTo(8, 18);
    ctx.lineTo(48, 18);
    ctx.lineTo(60, 29);
    ctx.lineTo(48, 40);
    ctx.lineTo(8, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8b48a';
    ctx.beginPath();
    ctx.moveTo(22, 26);
    ctx.lineTo(40, 26);
    ctx.lineTo(40, 22);
    ctx.lineTo(48, 29);
    ctx.lineTo(40, 36);
    ctx.lineTo(40, 32);
    ctx.lineTo(22, 32);
    ctx.closePath();
    ctx.fill();
    register(scene, 'prop_sign', canvas);
  }

  // Atmospheric dark stone village cottage with warm amber windows
  {
    const [canvas, ctx] = makeCanvas(132, 120);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#3a3633';
    roundedRect(ctx, 26, 56, 80, 60, 6);
    ctx.fill();
    ctx.stroke();
    // Steep dark slate roof
    ctx.fillStyle = '#212a36';
    ctx.beginPath();
    ctx.moveTo(10, 62);
    ctx.lineTo(66, 8);
    ctx.lineTo(122, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle roof shingle ridges
    ctx.strokeStyle = '#334152';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 48);
    ctx.lineTo(104, 48);
    ctx.moveTo(46, 32);
    ctx.lineTo(86, 32);
    ctx.stroke();
    // Timber door & softly glowing amber windows
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#4a3222';
    roundedRect(ctx, 54, 78, 24, 38, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,180,84,0.28)';
    ctx.beginPath();
    ctx.arc(39, 80, 13, 0, Math.PI * 2);
    ctx.arc(93, 80, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b95c';
    ctx.beginPath();
    ctx.arc(39, 80, 7, 0, Math.PI * 2);
    ctx.arc(93, 80, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    register(scene, 'prop_cottage', canvas);
  }

  // Aged dark timber fence
  {
    const [canvas, ctx] = makeCanvas(128, 44);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#3f2e22';
    ctx.fillRect(6, 16, 116, 7);
    ctx.strokeRect(6, 16, 116, 7);
    ctx.fillRect(6, 29, 116, 7);
    ctx.strokeRect(6, 29, 116, 7);
    [16, 44, 72, 100].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, 42);
      ctx.lineTo(px, 12);
      ctx.lineTo(px + 8, 5);
      ctx.lineTo(px + 16, 12);
      ctx.lineTo(px + 16, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    register(scene, 'prop_fence', canvas);
  }

  // Dark weathered wooden crate block
  {
    const [canvas, ctx] = makeCanvas(56, 56);
    ctx.fillStyle = '#5c3e26';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 3;
    roundedRect(ctx, 2, 2, 52, 52, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#735032';
    roundedRect(ctx, 8, 8, 40, 40, 4);
    ctx.fill();
    ctx.strokeStyle = '#3b2615';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 10);
    ctx.lineTo(46, 46);
    ctx.moveTo(46, 10);
    ctx.lineTo(10, 46);
    ctx.stroke();
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 8, 8, 40, 40, 4);
    ctx.stroke();
    register(scene, 'block_break', canvas);
  }

  // Question / Mystery block (bold golden Mario-style!)
  {
    const [canvas, ctx] = makeCanvas(56, 56);
    const grad = ctx.createLinearGradient(0, 0, 0, 56);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, 52, 52, 9);
    ctx.fill();
    ctx.stroke();
    // Corner rivets
    ctx.fillStyle = '#92400e';
    [[10, 10], [46, 10], [10, 46], [46, 46]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.font = 'bold 34px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('?', 28, 30);
    ctx.fillText('?', 28, 30);
    register(scene, 'block_question', canvas);
  }

  // Used block
  {
    const [canvas, ctx] = makeCanvas(56, 56);
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, 52, 52, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    [[10, 10], [46, 10], [10, 46], [46, 46]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    register(scene, 'block_used', canvas);
  }

  // Atmospheric bounce mushroom (muted burgundy/violet cap, clearly visible)
  {
    const [canvas, ctx] = makeCanvas(58, 46);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#cfc5b4';
    roundedRect(ctx, 19, 23, 20, 21, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b4365';
    ctx.beginPath();
    ctx.arc(29, 24, 25, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e3d8c8';
    ctx.beginPath();
    ctx.arc(19, 14, 4.2, 0, Math.PI * 2);
    ctx.arc(38, 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'spring', canvas);
  }

  // Checkpoint lantern banner
  (['off', 'on'] as const).forEach((state) => {
    const [canvas, ctx] = makeCanvas(58, 100);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#64748b';
    roundedRect(ctx, 10, 12, 8, 84, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = state === 'on' ? '#438a6d' : '#3e4756';
    ctx.beginPath();
    ctx.moveTo(18, 16);
    ctx.lineTo(54, 31);
    ctx.lineTo(18, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (state === 'on') {
      ctx.fillStyle = '#e8c468';
      drawStarPath(ctx, 14, 10, 5, 10, 4.5);
      ctx.fill();
      ctx.stroke();
    }
    register(scene, `checkpoint_${state}`, canvas);
  });

  // Grand Finish Portal Gate (dark slate arch with mysterious deep-teal & amber portal)
  {
    const [canvas, ctx] = makeCanvas(140, 172);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 3.5;
    ctx.fillStyle = '#334155';
    roundedRect(ctx, 14, 48, 24, 120, 7);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 102, 48, 24, 120, 7);
    ctx.fill();
    ctx.stroke();
    const pGrad = ctx.createRadialGradient(70, 106, 6, 70, 106, 52);
    pGrad.addColorStop(0, '#f3d78a');
    pGrad.addColorStop(0.5, '#31768c');
    pGrad.addColorStop(1, '#1a2744');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(70, 108, 36, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b6f3b';
    roundedRect(ctx, 6, 32, 128, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8c468';
    drawStarPath(ctx, 70, 26, 5, 22, 10);
    ctx.fill();
    ctx.stroke();
    register(scene, 'finish_gate', canvas);
  }
}

function ctxDrawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, 'rgba(254,240,138,0.85)');
  g.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function drawCollectibles(scene: Phaser.Scene): void {
  // Shiny gold coin with shine glint
  {
    const [canvas, ctx] = makeCanvas(38, 38);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    const grad = ctx.createRadialGradient(14, 12, 2, 19, 19, 14.5);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.55, '#facc15');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(19, 19, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(19, 19, 8.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    roundedRect(ctx, 16.5, 13, 5, 12, 2);
    ctx.fill();
    register(scene, 'coin', canvas);
  }

  // Super Star
  {
    const [canvas, ctx] = makeCanvas(46, 46);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#fde047';
    drawStarPath(ctx, 23, 23, 5, 19, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(19, 21, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(27, 21, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'power_star', canvas);
  }

  // Speed Boost
  {
    const [canvas, ctx] = makeCanvas(46, 46);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(23, 23, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(25, 8);
    ctx.lineTo(13, 25);
    ctx.lineTo(23, 25);
    ctx.lineTo(19, 38);
    ctx.lineTo(33, 20);
    ctx.lineTo(23, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    register(scene, 'power_speed', canvas);
  }

  // Heart
  {
    const [canvas, ctx] = makeCanvas(46, 46);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(23, 38);
    ctx.bezierCurveTo(6, 27, 6, 12, 16, 12);
    ctx.bezierCurveTo(20, 12, 23, 17, 23, 19);
    ctx.bezierCurveTo(23, 17, 26, 12, 30, 12);
    ctx.bezierCurveTo(40, 12, 40, 27, 23, 38);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.arc(16, 18, 3, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'power_heart', canvas);
  }

  // Double Coin
  {
    const [canvas, ctx] = makeCanvas(46, 46);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(23, 23, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 18px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('x2', 23, 24);
    register(scene, 'power_double_coin', canvas);
  }

  // Moody overcast slate cloud
  {
    const [canvas, ctx] = makeCanvas(180, 82);
    ctx.fillStyle = 'rgba(30,41,59,0.58)';
    ctx.beginPath();
    ctx.arc(50, 50, 24, 0, Math.PI * 2);
    ctx.arc(88, 36, 30, 0, Math.PI * 2);
    ctx.arc(128, 48, 24, 0, Math.PI * 2);
    ctx.rect(50, 44, 78, 30);
    ctx.fill();
    ctx.fillStyle = 'rgba(100,116,139,0.34)';
    ctx.beginPath();
    ctx.arc(48, 44, 19, 0, Math.PI * 2);
    ctx.arc(86, 30, 25, 0, Math.PI * 2);
    ctx.arc(125, 42, 18, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'cloud', canvas);
  }

  // Firefly / twilight moth sprite
  {
    const [canvas, ctx] = makeCanvas(28, 24);
    ctx.fillStyle = 'rgba(232,193,104,0.32)';
    ctx.beginPath();
    ctx.arc(14, 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c468';
    ctx.beginPath();
    ctx.arc(14, 12, 3.6, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'butterfly', canvas);
  }

  // Particle dot
  {
    const [canvas, ctx] = makeCanvas(16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8, 8, 7, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'particle', canvas);
  }

  // Boss projectile orb
  {
    const [canvas, ctx] = makeCanvas(32, 32);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(16, 16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(16, 16, 5.5, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'projectile', canvas);
  }
}

function drawInteractiveProps(scene: Phaser.Scene): void {
  // Interactive breakable wooden treasure crate
  {
    const [c, ctx] = makeCanvas(52, 52);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#b45309';
    roundedRect(c.getContext('2d')!, 2, 2, 48, 48, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    roundedRect(ctx, 8, 8, 36, 36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 26);
    ctx.lineTo(44, 26);
    ctx.moveTo(26, 8);
    ctx.lineTo(26, 44);
    ctx.stroke();
    register(scene, 'crate_loot', c);
  }
  // Breakable terracotta coin pot (muted earthy clay)
  {
    const [c, ctx] = makeCanvas(44, 48);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#6e3824';
    ctx.beginPath();
    ctx.ellipse(22, 30, 16, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8c4b30';
    roundedRect(ctx, 13, 8, 18, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c8aa68';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(9, 28);
    ctx.lineTo(35, 28);
    ctx.stroke();
    register(scene, 'pot_coin', c);
  }
  // Floor pressure switch (off / on)
  (['off', 'on'] as const).forEach((st) => {
    const [c, ctx] = makeCanvas(64, 24);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#2d3748';
    roundedRect(ctx, 4, 12, 56, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st === 'on' ? '#438a6d' : '#a8444e';
    roundedRect(ctx, 12, st === 'on' ? 8 : 3, 40, st === 'on' ? 6 : 11, 4);
    ctx.fill();
    ctx.stroke();
    register(scene, `switch_${st}`, c);
  });
  // Locked stone/rune gate door
  {
    const [c, ctx] = makeCanvas(48, 148);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#222b38';
    roundedRect(ctx, 2, 2, 44, 144, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8444e';
    for (let y = 26; y <= 122; y += 32) {
      ctx.beginPath();
      ctx.arc(24, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    register(scene, 'door_locked', c);
  }
  // Cracked breakable secret wall
  {
    const [c, ctx] = makeCanvas(56, 128);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#3b4452';
    roundedRect(ctx, 2, 2, 52, 124, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c8aa68';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(18, 22);
    ctx.lineTo(32, 48);
    ctx.lineTo(20, 74);
    ctx.lineTo(38, 104);
    ctx.stroke();
    register(scene, 'wall_breakable', c);
  }
  // Timed floor spikes (retracted / active — crimson steel for high visibility)
  (['off', 'on'] as const).forEach((st) => {
    const [c, ctx] = makeCanvas(64, 34);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(0, 26, 64, 8);
    if (st === 'on') {
      ctx.fillStyle = '#b84242';
      [10, 24, 38, 52].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx - 7, 27);
        ctx.lineTo(sx, 3);
        ctx.lineTo(sx + 7, 27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = '#64748b';
      [10, 24, 38, 52].forEach((sx) => {
        ctx.fillRect(sx - 5, 22, 10, 5);
      });
    }
    register(scene, `trap_spikes_${st}`, c);
  });
  // Climbable weathered timber/vine ladder tile
  {
    const [c, ctx] = makeCanvas(44, 64);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#224734';
    ctx.fillRect(6, 0, 8, 64);
    ctx.fillRect(30, 0, 8, 64);
    ctx.fillStyle = '#6e4f32';
    [14, 34, 54].forEach((ry) => {
      roundedRect(ctx, 8, ry - 4, 28, 8, 3);
      ctx.fill();
      ctx.stroke();
    });
    register(scene, 'ladder_vine', c);
  }
  // Sitara Jheel atmospheric props: muted glowing lotus, weathered rune pillar, warm amber lantern
  {
    const [c, ctx] = makeCanvas(64, 36);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#1f505c';
    ctx.beginPath();
    ctx.ellipse(32, 26, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#73578a';
    [-10, 0, 10].forEach((ox, i) => {
      ctx.beginPath();
      ctx.ellipse(32 + ox, i === 1 ? 14 : 18, 7, 11, ox * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#d4b26a';
    ctx.beginPath();
    ctx.arc(32, 16, 4.2, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'prop_magic_lotus', c);
  }
  {
    const [c, ctx] = makeCanvas(56, 128);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#3b4657';
    roundedRect(ctx, 14, 18, 28, 106, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c6842';
    roundedRect(ctx, 8, 10, 40, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b89f63';
    drawStarPath(ctx, 28, 58, 5, 10, 4.5);
    ctx.fill();
    ctx.stroke();
    register(scene, 'prop_star_pillar', c);
  }
  {
    const [c, ctx] = makeCanvas(40, 62);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#212738';
    ctx.fillRect(17, 26, 6, 34);
    ctx.fillStyle = 'rgba(232,193,104,0.28)';
    ctx.beginPath();
    ctx.arc(20, 20, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5be67';
    ctx.beginPath();
    ctx.arc(20, 20, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#387687';
    drawStarPath(ctx, 20, 20, 4, 5, 2.2);
    ctx.fill();
    register(scene, 'prop_star_lantern', c);
  }
}

export function generateAllTextures(scene: Phaser.Scene): void {
  const poses: TungPose[] = [
    'idle',
    'idle_look',
    'walk1',
    'walk2',
    'run1',
    'run2',
    'jump',
    'fall',
    'land',
    'crouch',
    'dodge',
    'swim1',
    'swim2',
    'climb1',
    'climb2',
    'talk',
    'excited',
    'worried',
    'attack',
    'attack_fast',
    'attack_overhead',
    'spin1',
    'spin2',
    'hurt',
    'celebrate',
    'die',
  ];
  const outfits: OutfitId[] = ['default', 'emerald', 'gold', 'aqua', 'violet', 'crimson', 'starlight'];
  for (const oid of outfits) {
    for (const p of poses) {
      const texKey = oid === 'default' ? `subbi_${p}` : `subbi_${oid}_${p}`;
      drawTungTung(scene, texKey, p, oid);
    }
  }
  for (const p of poses) {
    drawClassicTungTung(scene, `tung_classic_${p}`, p);
  }
  drawBoboWingAssets(scene);
  const boboMoods: BoboDrawMood[] = [
    'idle',
    'talk',
    'happy',
    'excited',
    'worried',
    'sad',
    'angry',
    'surprised',
    'scared',
    'curious',
    'blink',
  ];
  for (const m of boboMoods) {
    drawBobo(scene, `bobo_${m}`, m);
  }
  drawShadowKingFxAssets(scene);
  buildShadowKingTransparentHD(scene);
  drawShadowKing(scene, 'shadow_king', 192);
  for (const world of WORLD_LIST) {
    drawEnemiesForWorld(scene, world.id);
  }
  drawBosses(scene);
  drawTilesAndProps(scene);
  drawInteractiveProps(scene);
  drawCollectibles(scene);
}
