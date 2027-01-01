import * as THREE from 'three';
import type { BoboWingStyle } from '../GameConfig.ts';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface WoodTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates hand-carved lacquered teak wood textures (albedo, bump, roughness)
 * with vertical organic grain fibers, subtle dark walnut streaks, knots, and
 * warm top-to-bottom shading for Tung Tung's cylindrical drum body and bat.
 */
export function createTeakWoodTextures(maxAnisotropy: number, seed = 42): WoodTextureSet {
  const w = 512;
  const h = 512;
  const rand = seededRandom(seed);

  const colorC = document.createElement('canvas');
  colorC.width = w;
  colorC.height = h;
  const cCtx = colorC.getContext('2d')!;

  const bumpC = document.createElement('canvas');
  bumpC.width = w;
  bumpC.height = h;
  const bCtx = bumpC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = w;
  roughC.height = h;
  const rCtx = roughC.getContext('2d')!;

  // Rich carved-teak base gradient (warmer center, deeper walnut edges)
  const baseGrad = cCtx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#8d5324');
  baseGrad.addColorStop(0.18, '#b87236');
  baseGrad.addColorStop(0.5, '#c47e3e');
  baseGrad.addColorStop(0.84, '#9b5c28');
  baseGrad.addColorStop(1, '#6f3e19');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#8c8c8c';
  rCtx.fillRect(0, 0, w, h);

  // Vertical flowing teak grain bands
  for (let i = 0; i < 160; i++) {
    const xBase = rand() * w;
    const width = 1.2 + rand() * 5.2;
    const dark = rand() > 0.36;
    const phase = rand() * Math.PI * 2;
    const amp = 2 + rand() * 6;
    const freq = 0.008 + rand() * 0.015;

    cCtx.strokeStyle = dark
      ? `rgba(68, 34, 10, ${0.12 + rand() * 0.28})`
      : `rgba(232, 174, 106, ${0.1 + rand() * 0.22})`;
    cCtx.lineWidth = width;
    cCtx.beginPath();

    bCtx.strokeStyle = dark ? 'rgba(65,65,65,0.35)' : 'rgba(195,195,195,0.28)';
    bCtx.lineWidth = Math.max(1, width * 0.7);
    bCtx.beginPath();

    rCtx.strokeStyle = dark ? 'rgba(165,165,165,0.3)' : 'rgba(105,105,105,0.25)';
    rCtx.lineWidth = width;
    rCtx.beginPath();

    for (let y = 0; y <= h; y += 16) {
      const x = xBase + Math.sin(y * freq + phase) * amp;
      if (y === 0) {
        cCtx.moveTo(x, y);
        bCtx.moveTo(x, y);
        rCtx.moveTo(x, y);
      } else {
        cCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
        rCtx.lineTo(x, y);
      }
    }
    cCtx.stroke();
    bCtx.stroke();
    rCtx.stroke();
  }

  // Subtle carved wood knots
  for (let k = 0; k < 4; k++) {
    const kx = 60 + rand() * (w - 120);
    const ky = 90 + rand() * (h - 180);
    const rx = 10 + rand() * 14;
    const ry = 22 + rand() * 24;
    for (let ring = 4; ring >= 1; ring--) {
      const s = ring / 4;
      cCtx.strokeStyle = `rgba(62, 30, 10, ${0.14 + (1 - s) * 0.28})`;
      cCtx.lineWidth = 2.2;
      cCtx.beginPath();
      cCtx.ellipse(kx, ky, rx * s, ry * s, 0, 0, Math.PI * 2);
      cCtx.stroke();

      bCtx.strokeStyle = `rgba(50,50,50,${0.25 + (1 - s) * 0.3})`;
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.ellipse(kx, ky, rx * s, ry * s, 0, 0, Math.PI * 2);
      bCtx.stroke();
    }
  }

  // Fine horizontal lathe-carving micro-grooves
  for (let y = 0; y < h; y += 4) {
    if (rand() > 0.55) {
      cCtx.fillStyle = `rgba(48, 22, 6, ${0.03 + rand() * 0.05})`;
      cCtx.fillRect(0, y, w, 1.2);
      bCtx.fillStyle = `rgba(95,95,95,${0.08 + rand() * 0.1})`;
      bCtx.fillRect(0, y, w, 1.2);
    }
  }

  return {
    map: finalizeTexture(colorC, true, maxAnisotropy),
    bumpMap: finalizeTexture(bumpC, false, maxAnisotropy),
    roughnessMap: finalizeTexture(roughC, false, maxAnisotropy),
  };
}

/**
 * Woven crimson-gold Sahur sash fabric texture.
 */
export function createSahurSashTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#6b1111');
  g.addColorStop(0.2, '#a31b1b');
  g.addColorStop(0.5, '#b92222');
  g.addColorStop(0.8, '#8f1717');
  g.addColorStop(1, '#580d0d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal cloth weave
  ctx.strokeStyle = 'rgba(255, 210, 175, 0.06)';
  ctx.lineWidth = 2;
  for (let i = -h; i < w + h; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
  }

  // Gold embroidered upper/lower borders
  ctx.fillStyle = '#e5a934';
  ctx.fillRect(0, 10, w, 9);
  ctx.fillRect(0, h - 19, w, 9);
  ctx.fillStyle = '#f6d06b';
  ctx.fillRect(0, 13, w, 2.5);
  ctx.fillRect(0, h - 16, w, 2.5);

  // Geometric gold diamond motif across center band
  ctx.strokeStyle = '#f2bf49';
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(245, 190, 66, 0.35)';
  for (let x = 16; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - 14);
    ctx.lineTo(x + 12, h / 2);
    ctx.lineTo(x, h / 2 + 14);
    ctx.lineTo(x - 12, h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  return finalizeTexture(c, true, maxAnisotropy, 2, 1);
}

/**
 * Dark mossy gothic castle masonry albedo + bump map.
 */
export function createCastleStoneTextures(
  maxAnisotropy: number,
  repeatX = 2,
  repeatY = 2,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const rand = seededRandom(1337);

  const colorC = document.createElement('canvas');
  colorC.width = w;
  colorC.height = h;
  const cCtx = colorC.getContext('2d')!;

  const bumpC = document.createElement('canvas');
  bumpC.width = w;
  bumpC.height = h;
  const bCtx = bumpC.getContext('2d')!;

  cCtx.fillStyle = '#0d1822';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#262626';
  bCtx.fillRect(0, 0, w, h);

  const rows = 8;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = w / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      const pad = 4;
      const shade = 28 + Math.floor(rand() * 24);
      const teal = 40 + Math.floor(rand() * 24);
      const blue = 52 + Math.floor(rand() * 26);

      cCtx.fillStyle = `rgb(${shade}, ${teal}, ${blue})`;
      cCtx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);

      // Highlight bevel edge on top/left of stone
      cCtx.fillStyle = 'rgba(130, 175, 195, 0.09)';
      cCtx.fillRect(bx + pad, by + pad, colW - pad * 2, 4);

      // Subtle teal moss patches
      if (rand() > 0.62) {
        cCtx.fillStyle = `rgba(26, 78, 72, ${0.22 + rand() * 0.2})`;
        cCtx.beginPath();
        cCtx.ellipse(
          bx + rand() * colW,
          by + rowH - 8,
          12 + rand() * 22,
          5 + rand() * 9,
          0,
          0,
          Math.PI * 2,
        );
        cCtx.fill();
      }

      const bShade = 155 + Math.floor(rand() * 65);
      bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      bCtx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);
    }
  }

  return {
    map: finalizeTexture(colorC, true, maxAnisotropy, repeatX, repeatY),
    bumpMap: finalizeTexture(bumpC, false, maxAnisotropy, repeatX, repeatY),
  };
}

export interface WingTexturePalette {
  stops: [string, string, string, string];
  rim: string;
  vein: string;
  emissive: string;
  auraHex: number;
}

export const WING_3D_PALETTES: Record<BoboWingStyle, WingTexturePalette> = {
  classic: {
    stops: ['#0369a1', '#06b6d4', '#67e8f9', '#e0f2fe'],
    rim: '#cffafe',
    vein: '#f0f9ff',
    emissive: '#0ea5e9',
    auraHex: 0x38bdf8,
  },
  emerald: {
    stops: ['#047857', '#10b981', '#6ee7b7', '#d1fae5'],
    rim: '#a7f3d0',
    vein: '#ecfdf5',
    emissive: '#10b981',
    auraHex: 0x34d399,
  },
  starlight: {
    stops: ['#b45309', '#f59e0b', '#fde047', '#fffbeb'],
    rim: '#fef08a',
    vein: '#fffbeb',
    emissive: '#f59e0b',
    auraHex: 0xfbbf24,
  },
  amethyst: {
    stops: ['#6b21a8', '#a855f7', '#d8b4fe', '#bae6fd'],
    rim: '#e9d5ff',
    vein: '#f5f3ff',
    emissive: '#a855f7',
    auraHex: 0xc084fc,
  },
};

/**
 * Generates iridescent veined fairy wing textures with alpha feathering & sparkles.
 */
export function createFairyWingTexture(
  style: BoboWingStyle,
  isUpper: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const p = WING_3D_PALETTES[style];
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const g = ctx.createLinearGradient(0, isUpper ? h : 0, w, isUpper ? 0 : h);
  g.addColorStop(0, p.stops[0]);
  g.addColorStop(0.35, p.stops[1]);
  g.addColorStop(0.75, p.stops[2]);
  g.addColorStop(1, p.stops[3]);

  ctx.save();
  ctx.beginPath();
  if (isUpper) {
    ctx.moveTo(12, 186);
    ctx.bezierCurveTo(38, 62, 168, 12, 236, 48);
    ctx.bezierCurveTo(256, 86, 214, 166, 134, 198);
    ctx.bezierCurveTo(78, 218, 30, 210, 12, 186);
  } else {
    ctx.moveTo(14, 62);
    ctx.bezierCurveTo(78, 32, 196, 82, 216, 148);
    ctx.bezierCurveTo(208, 206, 118, 216, 56, 164);
    ctx.bezierCurveTo(26, 136, 12, 96, 14, 62);
  }
  ctx.closePath();

  ctx.globalAlpha = 0.78;
  ctx.fillStyle = g;
  ctx.fill();

  // Luminous rim outline
  ctx.globalAlpha = 0.96;
  ctx.strokeStyle = p.rim;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Delicate translucent gossamer veins
  ctx.globalAlpha = 0.68;
  ctx.strokeStyle = p.vein;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (isUpper) {
    ctx.moveTo(18, 180);
    ctx.quadraticCurveTo(106, 102, 224, 60);
    ctx.moveTo(46, 166);
    ctx.quadraticCurveTo(128, 128, 198, 112);
    ctx.moveTo(64, 186);
    ctx.quadraticCurveTo(122, 162, 166, 158);
    ctx.moveTo(86, 132);
    ctx.quadraticCurveTo(132, 84, 188, 54);
  } else {
    ctx.moveTo(20, 72);
    ctx.quadraticCurveTo(108, 114, 202, 150);
    ctx.moveTo(52, 116);
    ctx.quadraticCurveTo(106, 148, 158, 174);
  }
  ctx.stroke();

  // Shimmering fairy dust flecks near outer wingtip
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = '#ffffff';
  const flecks = isUpper
    ? [
        [192, 68, 5],
        [162, 92, 3.5],
        [214, 96, 3.2],
        [142, 136, 3],
      ]
    : [
        [168, 142, 4.2],
        [140, 158, 3],
        [182, 168, 2.8],
      ];
  for (const [fx, fy, fr] of flecks) {
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return finalizeTexture(c, true, maxAnisotropy);
}

/**
 * Generates crisp soft radial contact shadow texture for grounding characters.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(2, 6, 14, 0.85)');
  g.addColorStop(0.55, 'rgba(2, 6, 14, 0.4)');
  g.addColorStop(1, 'rgba(2, 6, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft glowing 4-point star sparkle sprite for Bobo's fairy dust & atmospheric motes.
 */
export function createSparkleSpriteTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(224,248,255,0.85)');
  g.addColorStop(0.65, 'rgba(125,211,252,0.22)');
  g.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 22 : 5.5;
    const a = (i * Math.PI) / 4;
    const px = s / 2 + Math.cos(a) * r;
    const py = s / 2 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft glowing round bokeh mote texture for fireflies & moonlight dust.
 */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,250,235,0.7)');
  g.addColorStop(0.7, 'rgba(200,230,255,0.16)');
  g.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic cratered full-moon surface texture.
 */
export function createMoonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const s = 256;
  const rand = seededRandom(777);
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(s * 0.42, s * 0.4, 8, s / 2, s / 2, s / 2);
  g.addColorStop(0, '#f2f9fc');
  g.addColorStop(0.65, '#cfe3ee');
  g.addColorStop(1, '#8fb2c9');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 36; i++) {
    const cx = rand() * s;
    const cy = rand() * s;
    const r = 6 + rand() * 24;
    ctx.fillStyle = `rgba(92, 126, 152, ${0.08 + rand() * 0.14})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, true, maxAnisotropy);
}

/**
 * Soft gradient plane texture for volumetric moonbeam shafts.
 */
export function createMoonbeamTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0, 'rgba(148, 210, 232, 0)');
  hGrad.addColorStop(0.32, 'rgba(165, 224, 240, 0.24)');
  hGrad.addColorStop(0.5, 'rgba(205, 242, 250, 0.36)');
  hGrad.addColorStop(0.68, 'rgba(165, 224, 240, 0.24)');
  hGrad.addColorStop(1, 'rgba(148, 210, 232, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  // Fade top and bottom gently
  ctx.globalCompositeOperation = 'destination-in';
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgba(255,255,255,0)');
  vGrad.addColorStop(0.18, 'rgba(255,255,255,0.9)');
  vGrad.addColorStop(0.68, 'rgba(255,255,255,0.48)');
  vGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an iris canvas texture for expressive stylized 3D eyes (Bobo).
 */
export function createFairyIrisTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, '#072a49');
  g.addColorStop(0.32, '#0369a1');
  g.addColorStop(0.68, '#06b6d4');
  g.addColorStop(1, '#67e8f9');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris sheen
  ctx.strokeStyle = 'rgba(207, 250, 254, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(s / 2 + Math.cos(a) * 18, s / 2 + Math.sin(a) * 18);
    ctx.lineTo(s / 2 + Math.cos(a) * 52, s / 2 + Math.sin(a) * 52);
    ctx.stroke();
  }

  // Deep crisp pupil
  ctx.fillStyle = '#061224';
  ctx.beginPath();
  ctx.arc(s / 2, s / 2 - 2, 26, 0, Math.PI * 2);
  ctx.fill();

  // Large sparkling catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(s / 2 - 14, s / 2 - 18, 12, 14, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s / 2 + 16, s / 2 + 14, 7, 0, Math.PI * 2);
  ctx.fill();

  // Soft lower crescent glow
  ctx.fillStyle = 'rgba(186, 250, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(s / 2, s / 2 + 28, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, true, maxAnisotropy);
}
