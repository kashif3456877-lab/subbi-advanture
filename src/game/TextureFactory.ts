import Phaser from 'phaser';
import type { WorldId } from './GameConfig.ts';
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
type TungPose =
  | 'idle'
  | 'walk1'
  | 'walk2'
  | 'run1'
  | 'run2'
  | 'jump'
  | 'fall'
  | 'land'
  | 'crouch'
  | 'talk'
  | 'attack'
  | 'attack_fast'
  | 'attack_overhead'
  | 'hurt'
  | 'celebrate'
  | 'die';

function drawTungTung(scene: Phaser.Scene, key: string, pose: TungPose): void {
  const [canvas, ctx] = makeCanvas(112, 112);
  const cx = 56;
  const isLand = pose === 'land';
  const isCrouch = pose === 'crouch';
  const bodyTop =
    isCrouch
      ? 46
      : pose === 'land'
      ? 28
      : pose === 'jump'
      ? 20
      : pose === 'celebrate'
      ? 19
      : pose === 'walk1' || pose === 'run1'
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
  }

  const drawBoot = (hipX: number, footX: number, footY: number, isFront: boolean) => {
    // Leg stalk
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = isFront ? '#a86b32' : '#854f22';
    ctx.beginPath();
    ctx.moveTo(hipX - 5, hipY - 2);
    ctx.lineTo(hipX + 5, hipY - 2);
    ctx.lineTo(footX + 5, footY - 9);
    ctx.lineTo(footX - 5, footY - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chunky cartoon red & white sneaker boot
    ctx.fillStyle = isFront ? '#ef4444' : '#dc2626';
    roundedRect(ctx, footX - 10, footY - 12, 24, 12, 6);
    ctx.fill();
    ctx.stroke();
    // White sole stripe
    ctx.fillStyle = '#ffffff';
    roundedRect(ctx, footX - 9, footY - 4.5, 22, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    // Toe highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(footX + 7, footY - 9, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawBoot(cx - 8, backFootX, backFootY, false);
  drawBoot(cx + 8, frontFootX, frontFootY, true);

  // Back arm (holding little fist for balance)
  ctx.save();
  ctx.fillStyle = '#995c27';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  const backArmY = bodyTop + 31;
  const backArmX = pose === 'celebrate' ? cx - 29 : pose === 'jump' ? cx - 28 : cx - 24;
  const backArmLift = pose === 'celebrate' ? -18 : pose === 'jump' ? -12 : pose === 'run1' ? -6 : 4;
  roundedRect(ctx, backArmX, backArmY + backArmLift, 14, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Flowing scarf tail behind neck
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 16, bodyTop + 39);
  ctx.quadraticCurveTo(
    cx - 32,
    bodyTop + (pose === 'run1' || pose === 'run2' ? 35 : 43),
    cx - 36,
    bodyTop + (pose === 'run1' || pose === 'run2' ? 46 : 53)
  );
  ctx.lineTo(cx - 21, bodyTop + 50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic upright oak-wood body (Tung Tung!)
  const bodyGrad = ctx.createLinearGradient(cx - bodyW / 2, bodyTop, cx + bodyW / 2, bodyTop);
  bodyGrad.addColorStop(0, '#c27e3d');
  bodyGrad.addColorStop(0.38, '#ebb26f');
  bodyGrad.addColorStop(0.7, '#d6924e');
  bodyGrad.addColorStop(1, '#9c5f28');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  roundedRect(ctx, cx - bodyW / 2, bodyTop, bodyW, bodyH, 18);
  ctx.fill();
  ctx.stroke();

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

  // Little bouncing green sprout leaf on top of head!
  ctx.fillStyle = '#4ade80';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx + 1, bodyTop + 3);
  ctx.quadraticCurveTo(cx + 10, bodyTop - 16, cx + 21, bodyTop - 7);
  ctx.quadraticCurveTo(cx + 12, bodyTop + 4, cx + 1, bodyTop + 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(cx + 1, bodyTop + 3);
  ctx.quadraticCurveTo(cx - 6, bodyTop - 10, cx - 12, bodyTop - 4);
  ctx.quadraticCurveTo(cx - 4, bodyTop + 4, cx + 1, bodyTop + 3);
  ctx.fill();
  ctx.stroke();

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(120, 65, 22, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 13, bodyTop + 30);
  ctx.quadraticCurveTo(cx - 15, bodyTop + 37, cx - 12, bodyTop + 43);
  ctx.moveTo(cx + 13, bodyTop + 28);
  ctx.quadraticCurveTo(cx + 11, bodyTop + 36, cx + 14, bodyTop + 42);
  ctx.stroke();

  // Bright red hero bandana scarf + shiny gold clasp
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundedRect(ctx, cx - bodyW / 2 - 1, bodyTop + 37, bodyW + 2, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(cx + 1, bodyTop + 42, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy friendly cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - 11, bodyTop + 27, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 13, bodyTop + 27, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes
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
      ctx.ellipse(ex, bodyTop + 21, 6.8, pose === 'hurt' ? 5.2 : 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + 1.8, bodyTop + 21.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 2.8, bodyTop + 19.6, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Expressive eyebrows
  ctx.strokeStyle = '#5c3415';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (pose === 'attack' || pose === 'attack_fast' || pose === 'attack_overhead') {
    ctx.moveTo(cx - 12, bodyTop + 11);
    ctx.lineTo(cx - 1, bodyTop + 14.5);
    ctx.moveTo(cx + 15, bodyTop + 11);
    ctx.lineTo(cx + 4, bodyTop + 14.5);
  } else if (pose === 'crouch') {
    ctx.moveTo(cx - 11, bodyTop + 12);
    ctx.lineTo(cx - 1, bodyTop + 13.5);
    ctx.moveTo(cx + 14, bodyTop + 12);
    ctx.lineTo(cx + 4, bodyTop + 13.5);
  } else if (pose === 'hurt') {
    ctx.moveTo(cx - 12, bodyTop + 14);
    ctx.lineTo(cx - 2, bodyTop + 11);
    ctx.moveTo(cx + 15, bodyTop + 14);
    ctx.lineTo(cx + 4, bodyTop + 11);
  } else if (pose === 'talk') {
    ctx.moveTo(cx - 12, bodyTop + 9);
    ctx.quadraticCurveTo(cx - 6, bodyTop + 5, cx - 1, bodyTop + 11);
    ctx.moveTo(cx + 4, bodyTop + 12);
    ctx.quadraticCurveTo(cx + 9, bodyTop + 9, cx + 14, bodyTop + 12);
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
    pose === 'jump' ||
    pose === 'talk' ||
    pose === 'attack' ||
    pose === 'attack_fast' ||
    pose === 'attack_overhead'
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
  } else if (pose === 'hurt' || pose === 'die') {
    ctx.beginPath();
    ctx.ellipse(cx + 2, bodyTop + 31, 4.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx + 2, bodyTop + 27.5, 6.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Front arm & iconic chunky wooden bat!
  ctx.save();
  ctx.translate(cx + 17, bodyTop + (isCrouch ? 30 : 40));
  const armAngle =
    pose === 'attack_overhead'
      ? -0.78
      : pose === 'attack_fast'
      ? -0.02
      : pose === 'attack'
      ? 0.14
      : pose === 'crouch'
      ? 0.35
      : pose === 'talk'
      ? -0.45
      : pose === 'celebrate'
      ? -1.25
      : pose === 'jump'
      ? -0.75
      : pose === 'walk1' || pose === 'run1'
      ? -0.35
      : -0.22;
  ctx.rotate(armAngle);

  // Wooden arm
  ctx.fillStyle = '#be7c3e';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundedRect(ctx, -3, -5, 18, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Iconic Wooden Bat
  ctx.save();
  ctx.translate(13, 0);
  const batRot =
    pose === 'attack_overhead'
      ? 0.92
      : pose === 'attack_fast'
      ? 0.0
      : pose === 'attack'
      ? 0.08
      : pose === 'crouch'
      ? -0.45
      : -1.05;
  ctx.rotate(batRot);
  // Grip tape
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  roundedRect(ctx, -2, -4, 12, 8, 3);
  ctx.fill();
  ctx.stroke();
  // Bat barrel
  const batGrad = ctx.createLinearGradient(8, -9, 8, 9);
  batGrad.addColorStop(0, '#f7cf86');
  batGrad.addColorStop(1, '#b56a29');
  ctx.fillStyle = batGrad;
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(36, -9);
  ctx.arc(36, 0, 9, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp glowing swing swoosh tailored to each attack move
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
  } else if (pose === 'attack_fast') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.95)';
    ctx.lineWidth = 6;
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

  register(scene, key, canvas);
}

function drawBobo(
  scene: Phaser.Scene,
  key: string,
  mood: 'idle' | 'talk' | 'happy' | 'worried'
): void {
  const [canvas, ctx] = makeCanvas(72, 72);
  const cx = 36;
  const cy = 38;

  // Cute fluttering wings
  ctx.fillStyle = '#bae6fd';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(cx - 21, cy + 2, 9, 5.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 21, cy + 2, 9, 5.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheerful tuft
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 19);
  ctx.quadraticCurveTo(cx + 2, cy - 34, cx + 10, cy - 20);
  ctx.quadraticCurveTo(cx + 3, cy - 16, cx - 4, cy - 19);
  ctx.fill();
  ctx.stroke();

  // Soft glossy sky-blue fluffy body
  const grad = ctx.createRadialGradient(cx - 7, cy - 8, 3, cx, cy, 22);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 20, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx - 11, cy + 5, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 11, cy + 5, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (mood === 'happy') {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    [cx - 7, cx + 7].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, cy - 1, 4.5, Math.PI, 0);
      ctx.stroke();
    });
  } else {
    [cx - 7, cx + 7].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ex, cy - 2, 5.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + 0.6, cy - 1.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 1.8, cy - 3.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Mouth
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = '#be123c';
  ctx.lineWidth = 2.4;
  if (mood === 'talk') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'worried') {
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 4.8, Math.PI + 0.3, -0.3);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 5.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  register(scene, key, canvas);
}

function drawShadowKing(scene: Phaser.Scene, key: string, size = 128): void {
  const [canvas, ctx] = makeCanvas(size, size);
  const s = size / 128;
  ctx.scale(s, s);
  const cx = 64;

  ctx.fillStyle = '#3b0764';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 24, 42);
  ctx.lineTo(cx - 46, 114);
  ctx.quadraticCurveTo(cx - 20, 102, cx, 118);
  ctx.quadraticCurveTo(cx + 22, 104, cx + 46, 114);
  ctx.lineTo(cx + 24, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6d28d9';
  ctx.beginPath();
  ctx.moveTo(cx - 18, 44);
  ctx.lineTo(cx - 28, 104);
  ctx.lineTo(cx + 28, 104);
  ctx.lineTo(cx + 18, 44);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1e1b4b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, 46, 23, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#581c87';
  ctx.beginPath();
  ctx.moveTo(cx - 32, 50);
  ctx.lineTo(cx - 18, 66);
  ctx.lineTo(cx + 18, 66);
  ctx.lineTo(cx + 32, 50);
  ctx.lineTo(cx + 22, 42);
  ctx.lineTo(cx - 22, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(cx - 20, 32);
  ctx.lineTo(cx - 24, 12);
  ctx.lineTo(cx - 10, 22);
  ctx.lineTo(cx, 6);
  ctx.lineTo(cx + 10, 22);
  ctx.lineTo(cx + 24, 12);
  ctx.lineTo(cx + 20, 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c084fc';
  ctx.beginPath();
  ctx.arc(cx, 24, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(cx - 14, 42);
  ctx.lineTo(cx - 3, 45);
  ctx.lineTo(cx - 11, 50);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 14, 42);
  ctx.lineTo(cx + 3, 45);
  ctx.lineTo(cx + 11, 50);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx + 36, 98);
  ctx.lineTo(cx + 42, 34);
  ctx.stroke();
  ctx.fillStyle = '#a855f7';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx + 42, 30, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  register(scene, key, canvas);
}

function drawEnemiesForWorld(scene: Phaser.Scene, worldId: WorldId): void {
  const palettes: Record<WorldId, { body: string; dark: string; accent: string }> = {
    1: { body: '#ef4444', dark: '#b91c1c', accent: '#fde047' },
    2: { body: '#d97706', dark: '#92400e', accent: '#fde68a' },
    3: { body: '#38bdf8', dark: '#0369a1', accent: '#e0f2fe' },
    4: { body: '#ea580c', dark: '#9a3412', accent: '#fef08a' },
    5: { body: '#7c3aed', dark: '#4c1d95', accent: '#f0abfc' },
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
}

function drawTilesAndProps(scene: Phaser.Scene): void {
  for (const world of WORLD_LIST) {
    // Rich textured ground tile
    const [gCanvas, g] = makeCanvas(64, 64);
    g.fillStyle = world.groundBody;
    g.fillRect(0, 0, 64, 64);
    // Layered warm earth pebbles / bricks
    g.fillStyle = world.groundAccent;
    roundedRect(g, 4, 26, 24, 14, 5);
    g.fill();
    roundedRect(g, 34, 32, 24, 13, 5);
    g.fill();
    roundedRect(g, 12, 46, 28, 13, 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.13)';
    g.beginPath();
    g.ellipse(16, 30, 8, 2.5, 0, 0, Math.PI * 2);
    g.ellipse(46, 36, 8, 2.5, 0, 0, Math.PI * 2);
    g.fill();

    // Lush overhanging turf cap
    g.fillStyle = world.groundTop;
    g.fillRect(0, 0, 64, 17);
    g.beginPath();
    for (let x = 0; x <= 64; x += 16) {
      g.arc(x + 8, 16, 8.5, 0, Math.PI);
    }
    g.fill();
    // Bright sunlit top edge highlight
    g.fillStyle = 'rgba(255,255,255,0.34)';
    g.fillRect(0, 2, 64, 5);
    // Tiny flowers in Green Valley grass!
    if (world.id === 1) {
      g.fillStyle = '#fde047';
      g.beginPath();
      g.arc(14, 11, 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(46, 13, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    // Crisp top ink outline
    g.strokeStyle = OUTLINE;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(0, 1.3);
    g.lineTo(64, 1.3);
    g.stroke();
    register(scene, `ground_${world.id}`, gCanvas);

    // Riveted wooden bridge / floating platform
    const [pCanvas, p] = makeCanvas(144, 34);
    p.fillStyle = world.platformColor;
    p.strokeStyle = OUTLINE;
    p.lineWidth = 3;
    roundedRect(p, 2, 2, 140, 30, 10);
    p.fill();
    p.stroke();
    p.fillStyle = world.groundTop;
    roundedRect(p, 5, 4.5, 134, 11, 6);
    p.fill();
    // Plank seams & rivets
    p.strokeStyle = 'rgba(30,41,59,0.45)';
    p.lineWidth = 2;
    [38, 72, 106].forEach((sx) => {
      p.beginPath();
      p.moveTo(sx, 16);
      p.lineTo(sx, 30);
      p.stroke();
    });
    register(scene, `platform_${world.id}`, pCanvas);

    // Detailed cartoon decorative tree / prop
    const [dCanvas, d] = makeCanvas(112, 140);
    d.strokeStyle = OUTLINE;
    d.lineWidth = 3.2;
    if (world.id === 1) {
      // Shaded oak trunk
      d.fillStyle = '#8b5a2b';
      roundedRect(d, 44, 70, 24, 68, 7);
      d.fill();
      d.stroke();
      d.fillStyle = '#6f431d';
      d.fillRect(58, 73, 7, 62);
      // Lush multi-layer canopy
      d.fillStyle = '#16a34a';
      d.beginPath();
      d.arc(56, 56, 36, 0, Math.PI * 2);
      d.arc(28, 66, 24, 0, Math.PI * 2);
      d.arc(84, 66, 24, 0, Math.PI * 2);
      d.fill();
      d.stroke();
      // Sunlit leaf highlights
      d.fillStyle = '#4ade80';
      d.beginPath();
      d.arc(46, 40, 16, 0, Math.PI * 2);
      d.arc(70, 46, 13, 0, Math.PI * 2);
      d.fill();
      // Cute red apples!
      d.fillStyle = '#ef4444';
      [[34, 62], [68, 60], [52, 74]].forEach(([ax, ay]) => {
        d.beginPath();
        d.arc(ax, ay, 5, 0, Math.PI * 2);
        d.fill();
        d.stroke();
      });
    } else if (world.id === 2) {
      d.fillStyle = '#16a34a';
      roundedRect(d, 46, 24, 20, 112, 10);
      d.fill();
      d.stroke();
      roundedRect(d, 22, 52, 26, 14, 7);
      d.fill();
      d.stroke();
      roundedRect(d, 22, 34, 14, 26, 7);
      d.fill();
      d.stroke();
      roundedRect(d, 64, 62, 26, 14, 7);
      d.fill();
      d.stroke();
      roundedRect(d, 76, 42, 14, 26, 7);
      d.fill();
      d.stroke();
    } else if (world.id === 3) {
      d.fillStyle = '#78350f';
      d.fillRect(48, 104, 16, 32);
      d.strokeRect(48, 104, 16, 32);
      d.fillStyle = '#0ea5e9';
      for (let i = 0; i < 3; i++) {
        d.beginPath();
        d.moveTo(56, 16 + i * 26);
        d.lineTo(18 + i * 4, 66 + i * 20);
        d.lineTo(94 - i * 4, 66 + i * 20);
        d.closePath();
        d.fill();
        d.stroke();
      }
      d.fillStyle = '#f8fafc';
      d.beginPath();
      d.moveTo(56, 16);
      d.lineTo(40, 38);
      d.lineTo(72, 38);
      d.closePath();
      d.fill();
    } else if (world.id === 4) {
      d.fillStyle = '#57534e';
      d.beginPath();
      d.moveTo(18, 136);
      d.lineTo(40, 32);
      d.lineTo(62, 66);
      d.lineTo(84, 28);
      d.lineTo(98, 136);
      d.closePath();
      d.fill();
      d.stroke();
      d.fillStyle = '#fb923c';
      d.beginPath();
      d.arc(56, 108, 12, 0, Math.PI * 2);
      ctxDrawGlow(d, 56, 108, 18);
      d.fill();
    } else {
      d.fillStyle = '#475569';
      roundedRect(d, 42, 18, 28, 118, 6);
      d.fill();
      d.stroke();
      d.fillStyle = '#9333ea';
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

  // Cheerful cartoon bush (for Green Valley richness!)
  {
    const [canvas, ctx] = makeCanvas(104, 52);
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(28, 36, 18, Math.PI, 0);
    ctx.arc(52, 26, 22, Math.PI, 0);
    ctx.arc(76, 36, 18, Math.PI, 0);
    ctx.lineTo(94, 46);
    ctx.lineTo(10, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(46, 22, 9, 0, Math.PI * 2);
    ctx.arc(26, 34, 6, 0, Math.PI * 2);
    ctx.fill();
    // Tiny smiling eyes on classic bush!
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(46, 34, 2.2, 0, Math.PI * 2);
    ctx.arc(58, 34, 2.2, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'prop_bush', canvas);
  }

  // Colorful cartoon flower clump
  {
    const [canvas, ctx] = makeCanvas(56, 44);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    const stems = [
      { x: 14, h: 20, col: '#f43f5e' },
      { x: 28, h: 28, col: '#facc15' },
      { x: 42, h: 18, col: '#f472b6' },
    ];
    for (const s of stems) {
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x, 42);
      ctx.lineTo(s.x, 42 - s.h);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.fillStyle = s.col;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 5, 42 - s.h + Math.sin(a) * 5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(s.x, 42 - s.h, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    register(scene, 'prop_flowers', canvas);
  }

  // Wooden adventure signpost (->)
  {
    const [canvas, ctx] = makeCanvas(64, 72);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#8b5a2b';
    roundedRect(ctx, 26, 20, 12, 48, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d99a56';
    ctx.beginPath();
    ctx.moveTo(8, 18);
    ctx.lineTo(48, 18);
    ctx.lineTo(60, 29);
    ctx.lineTo(48, 40);
    ctx.lineTo(8, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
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

  // Cozy village mushroom cottage
  {
    const [canvas, ctx] = makeCanvas(132, 120);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.fillStyle = '#fef3c7';
    roundedRect(ctx, 26, 56, 80, 60, 12);
    ctx.fill();
    ctx.stroke();
    // Roof
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(10, 62);
    ctx.quadraticCurveTo(66, -2, 122, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(44, 42, 8, 0, Math.PI * 2);
    ctx.arc(84, 38, 7, 0, Math.PI * 2);
    ctx.arc(64, 24, 6, 0, Math.PI * 2);
    ctx.fill();
    // Door & window
    ctx.fillStyle = '#8b5a2b';
    roundedRect(ctx, 54, 78, 24, 38, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(39, 80, 8, 0, Math.PI * 2);
    ctx.arc(93, 80, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    register(scene, 'prop_cottage', canvas);
  }

  // Wooden picket fence
  {
    const [canvas, ctx] = makeCanvas(128, 44);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, 16, 116, 7);
    ctx.strokeRect(6, 16, 116, 7);
    ctx.fillRect(6, 29, 116, 7);
    ctx.strokeRect(6, 29, 116, 7);
    [16, 44, 72, 100].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, 42);
      ctx.lineTo(px, 12);
      ctx.lineTo(px + 8, 4);
      ctx.lineTo(px + 16, 12);
      ctx.lineTo(px + 16, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    register(scene, 'prop_fence', canvas);
  }

  // Breakable crate block
  {
    const [canvas, ctx] = makeCanvas(56, 56);
    ctx.fillStyle = '#d08b43';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, 52, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5a965';
    roundedRect(ctx, 8, 8, 40, 40, 4);
    ctx.fill();
    ctx.strokeStyle = '#7f4921';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(10, 10);
    ctx.lineTo(46, 46);
    ctx.moveTo(46, 10);
    ctx.lineTo(10, 46);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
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

  // Spring bounce mushroom
  {
    const [canvas, ctx] = makeCanvas(58, 46);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#fef3c7';
    roundedRect(ctx, 19, 23, 20, 21, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(29, 24, 25, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(19, 14, 4.5, 0, Math.PI * 2);
    ctx.arc(38, 15, 5, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'spring', canvas);
  }

  // Checkpoint flag
  (['off', 'on'] as const).forEach((state) => {
    const [canvas, ctx] = makeCanvas(58, 100);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#cbd5e1';
    roundedRect(ctx, 10, 12, 8, 84, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = state === 'on' ? '#22c55e' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(18, 16);
    ctx.lineTo(54, 31);
    ctx.lineTo(18, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (state === 'on') {
      ctx.fillStyle = '#fde047';
      drawStarPath(ctx, 14, 10, 5, 11, 5);
      ctx.fill();
      ctx.stroke();
    }
    register(scene, `checkpoint_${state}`, canvas);
  });

  // Grand Finish Star Gate
  {
    const [canvas, ctx] = makeCanvas(140, 172);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#f8fafc';
    roundedRect(ctx, 14, 48, 24, 120, 8);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 102, 48, 24, 120, 8);
    ctx.fill();
    ctx.stroke();
    const pGrad = ctx.createRadialGradient(70, 106, 8, 70, 106, 52);
    pGrad.addColorStop(0, '#fef08a');
    pGrad.addColorStop(0.55, '#38bdf8');
    pGrad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(70, 108, 36, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    roundedRect(ctx, 6, 32, 128, 26, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    drawStarPath(ctx, 70, 26, 5, 24, 11);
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

  // Fluffy multi-tone sunlit cloud
  {
    const [canvas, ctx] = makeCanvas(180, 82);
    ctx.fillStyle = 'rgba(224,242,254,0.92)';
    ctx.beginPath();
    ctx.arc(50, 50, 24, 0, Math.PI * 2);
    ctx.arc(88, 36, 30, 0, Math.PI * 2);
    ctx.arc(128, 48, 24, 0, Math.PI * 2);
    ctx.rect(50, 44, 78, 30);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(48, 46, 20, 0, Math.PI * 2);
    ctx.arc(86, 32, 26, 0, Math.PI * 2);
    ctx.arc(125, 44, 19, 0, Math.PI * 2);
    ctx.fill();
    register(scene, 'cloud', canvas);
  }

  // Butterfly sprite
  {
    const [canvas, ctx] = makeCanvas(28, 24);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(9, 10, 6, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(19, 10, 6, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(13, 6, 2, 12);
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

export function generateAllTextures(scene: Phaser.Scene): void {
  const poses: TungPose[] = [
    'idle',
    'walk1',
    'walk2',
    'run1',
    'run2',
    'jump',
    'fall',
    'land',
    'crouch',
    'talk',
    'attack',
    'attack_fast',
    'attack_overhead',
    'hurt',
    'celebrate',
    'die',
  ];
  for (const p of poses) {
    drawTungTung(scene, `subbi_${p}`, p);
  }
  const boboMoods = ['idle', 'talk', 'happy', 'worried'] as const;
  for (const m of boboMoods) {
    drawBobo(scene, `bobo_${m}`, m);
  }
  drawShadowKing(scene, 'shadow_king', 128);
  for (const world of WORLD_LIST) {
    drawEnemiesForWorld(scene, world.id);
  }
  drawBosses(scene);
  drawTilesAndProps(scene);
  drawCollectibles(scene);
}
