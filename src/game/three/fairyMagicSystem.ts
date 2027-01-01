import * as THREE from 'three';
import { createSoftGlowTexture, createSparkleSpriteTexture } from './proceduralTextures.ts';

export interface FairyWingShaderHandle {
  /** Updates wing flap angle (radians), atmospheric edge glow intensity (0..1.5), and shader time. */
  setFlap: (angleRad: number, glowIntensity: number, elapsed: number) => void;
  /** Number of meshes wired with verified wing vertices. */
  meshCount: number;
  /** Total vertices verified as true wing blades (arms/hands/body stay strictly 0). */
  wingVertexCount: number;
  /** Detected back direction along root Z (+1 or -1). */
  backSign: 1 | -1;
  /** True if at least one mesh had verified mirror-symmetric wing blades isolated safely. */
  hasVerifiedWings: boolean;
  dispose: () => void;
}

export interface FairyWingExclusionRig {
  bones: {
    hips: THREE.Object3D | null;
    spine: THREE.Object3D | null;
    chest: THREE.Object3D | null;
    neck: THREE.Object3D | null;
    head: THREE.Object3D | null;
    leftShoulder: THREE.Object3D | null;
    leftUpperArm: THREE.Object3D | null;
    leftForearm: THREE.Object3D | null;
    leftHand: THREE.Object3D | null;
    rightShoulder: THREE.Object3D | null;
    rightUpperArm: THREE.Object3D | null;
    rightForearm: THREE.Object3D | null;
    rightHand: THREE.Object3D | null;
    leftUpperLeg: THREE.Object3D | null;
    leftLowerLeg: THREE.Object3D | null;
    leftFoot: THREE.Object3D | null;
    rightUpperLeg: THREE.Object3D | null;
    rightLowerLeg: THREE.Object3D | null;
    rightFoot: THREE.Object3D | null;
    tails: THREE.Object3D[];
    hair: THREE.Object3D[];
  };
}

export interface FairyMagicFXHandle {
  update: (elapsed: number, dt: number, intensity: number, flapNorm: number) => void;
  dispose: () => void;
}

interface TorsoFrame {
  centerX: number;
  centerZ: number;
  minY: number;
  height: number;
  totalWidth: number;
  totalHalfWidth: number;
  totalDepth: number;
  torsoHalfWidth: number;
  torsoHalfDepth: number;
}

function normMeshName(s: string): string {
  return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

/**
 * Skips ONLY unambiguous standalone non-wing sub-part meshes (hands, arms, eyes, hair, shoes, etc.).
 * Combined single-mesh exports like "Bobo_Body", "Fairy_Body", "CharacterBody", or "Mesh_0"
 * are NEVER skipped by name so their actual wing geometry is always inspected properly.
 */
function isStandaloneNonWingMeshName(name: string): boolean {
  const n = normMeshName(name);
  if (!n) return false;
  // Never skip a mesh whose name explicitly mentions wing(s)
  if (/(^|_)(wings?|fairy_?wings?|butterfly_?wings?|angel_?wings?)(_|$|\d|l|r|left|right|bone|root|base|upper|lower|tip)/.test(n)) {
    return false;
  }
  return /(^|_)(arm|arms|forearm|elbow|hand|hands|wrist|palm|finger|fingers|thumb|leg|legs|thigh|calf|shin|knee|foot|feet|ankle|toe|toes|head|skull|face|eye|eyes|eyeball|iris|pupil|sclera|cornea|brow|brows|eyebrow|lash|lashes|eyelash|mouth|lip|lips|tongue|teeth|nose|ear|ears|neck|hair|hairs|bang|bangs|braid|ponytail|ahoge|dress|skirt|sleeve|sleeves|glove|gloves|ribbon|bow|shoe|shoes|boot|boots|sandal|collar|crown|tiara|wand|star_?pin)(_|$|\d)/.test(
    n,
  );
}

function isStrictWingMeshName(name: string): boolean {
  const n = normMeshName(name);
  if (!n || /swing|sway/.test(n)) return false;
  // Reject names that also clearly belong to arms/hands/head/hair/legs
  if (/(arm|forearm|elbow|hand|wrist|palm|finger|thumb|shoulder|clavicle|leg|thigh|calf|shin|knee|foot|ankle|toe|head|face|eye|brow|lash|mouth|jaw|hair|bang|braid|ponytail|dress|skirt|sleeve|glove|shoe|boot|bat|club|weapon)/.test(n)) {
    return false;
  }
  return /(^|_)(wings?|fairy_?wings?|butterfly_?wings?|angel_?wings?|upper_?wing|lower_?wing|wing_?l|wing_?r|wing_?left|wing_?right|l_?wing|r_?wing|left_?wing|right_?wing|wing_?(bone|root|base|main|mid|tip|outer|inner|top|bot))(_|$|\d)/.test(
    n,
  );
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1))));
  return sorted[idx];
}

/**
 * Computes bounds & estimates the fairy's TRUE torso frame STRICTLY in `root`-local space
 * (using `invRoot * mesh.matrixWorld`).
 *
 * CRITICAL: Never rely on a caller's world-space Box3 when `root` sits inside a normalized
 * parent (`normGroup.scale` / `normGroup.position`), because mismatched coordinate frames
 * break every vertex height/depth check and silently freeze the wings!
 */
function estimateTorsoFrame(root: THREE.Object3D): TorsoFrame {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const toRoot = new THREE.Matrix4();
  const v = new THREE.Vector3();

  // Pass 1: Exact root-local bounding box across all real character meshes
  const localBox = new THREE.Box3();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    if (mesh.name.includes('Sparkle') || mesh.name.includes('Glow')) return;
    meshes.push(mesh);
    const pos = mesh.geometry.attributes.position;
    toRoot.multiplyMatrices(invRoot, mesh.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 12000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
        localBox.expandByPoint(v);
      }
    }
  });

  if (localBox.isEmpty()) {
    return {
      centerX: 0,
      centerZ: 0,
      minY: 0,
      height: 1,
      totalWidth: 1,
      totalHalfWidth: 0.5,
      totalDepth: 0.5,
      torsoHalfWidth: 0.16,
      torsoHalfDepth: 0.12,
    };
  }

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  localBox.getSize(size);
  localBox.getCenter(center);

  const minY = localBox.min.y;
  const height = Math.max(size.y, 0.001);
  const totalWidth = Math.max(size.x, 0.001);
  const totalHalfWidth = totalWidth * 0.5;
  const totalDepth = Math.max(size.z, 0.001);

  // Pass 2: Central body column (legs/hips/waist/head) gives true torso X/Z even when
  // large butterfly wings flare far backward and pull the bounding box center backward!
  const bodyXs: number[] = [];
  const bodyZs: number[] = [];
  const coreZs: number[] = [];
  const chestXs: number[] = [];

  for (const mesh of meshes) {
    const pos = mesh.geometry.attributes.position;
    toRoot.multiplyMatrices(invRoot, mesh.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 8000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      const ny = (v.y - minY) / height;
      if (ny < 0.10 || ny > 0.96) continue;
      if (Math.abs(v.x - center.x) > totalHalfWidth * 0.25) continue;
      bodyXs.push(v.x);
      bodyZs.push(v.z);
      if (ny >= 0.42 && ny <= 0.72) {
        chestXs.push(Math.abs(v.x - center.x));
      }
      if ((ny >= 0.08 && ny <= 0.36) || (ny >= 0.76 && ny <= 0.94)) {
        if (Math.abs(v.x - center.x) <= totalHalfWidth * 0.22) {
          coreZs.push(v.z);
        }
      }
    }
  }

  bodyXs.sort((a, b) => a - b);
  bodyZs.sort((a, b) => a - b);
  coreZs.sort((a, b) => a - b);
  chestXs.sort((a, b) => a - b);

  const zSrc = coreZs.length >= 20 ? coreZs : bodyZs;
  const centerX = bodyXs.length >= 16 ? percentile(bodyXs, 0.5) : center.x;
  const centerZ = zSrc.length >= 16 ? percentile(zSrc, 0.5) : center.z;
  const zSpread = zSrc.length >= 16 ? percentile(zSrc, 0.88) - percentile(zSrc, 0.12) : totalDepth * 0.36;
  const torsoHalfDepth = Math.max(totalDepth * 0.08, Math.min(totalDepth * 0.34, zSpread * 0.55));
  const torsoHalfWidth = Math.max(
    totalHalfWidth * 0.16,
    Math.min(totalHalfWidth * 0.40, chestXs.length >= 12 ? percentile(chestXs, 0.82) * 1.02 : totalHalfWidth * 0.25),
  );

  return {
    centerX,
    centerZ,
    minY,
    height,
    totalWidth,
    totalHalfWidth,
    totalDepth,
    torsoHalfWidth,
    torsoHalfDepth,
  };
}

/**
 * Detects whether a fairy GLB's wings protrude behind +Z or -Z strictly in `root`-local space
 * relative to her TRUE torso center plane (immune to parent `normGroup` scale/position!).
 */
export function detectFairyBackSign(root: THREE.Object3D, _bounds?: THREE.Box3): 1 | -1 {
  const frame = estimateTorsoFrame(root);
  let posZWeight = 0;
  let negZWeight = 0;

  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const toRoot = new THREE.Matrix4();
  const normalMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    if (mesh.name.includes('Sparkle') || mesh.name.includes('Glow')) return;
    const pos = mesh.geometry.attributes.position;
    const nrm = mesh.geometry.attributes.normal;
    toRoot.multiplyMatrices(invRoot, mesh.matrixWorld);
    normalMat.getNormalMatrix(toRoot);

    const isNamedWing = isStrictWingMeshName(mesh.name);
    const step = Math.max(1, Math.floor(pos.count / 8000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      const ny = (v.y - frame.minY) / frame.height;
      if (!isNamedWing && (ny < 0.22 || ny > 0.99)) continue;
      const absX = Math.abs(v.x - frame.centerX);
      if (!isNamedWing && absX < frame.torsoHalfWidth * 1.05) continue;

      const dz = v.z - frame.centerZ;
      if (!isNamedWing && Math.abs(dz) < frame.torsoHalfDepth * 0.45) continue;

      let flatBonus = 1.0;
      if (nrm) {
        n.fromBufferAttribute(nrm, i).applyMatrix3(normalMat).normalize();
        flatBonus = 0.45 + Math.abs(n.z) * 1.1;
      }
      const w = (isNamedWing ? 4.0 : 1.0) * (absX / frame.totalHalfWidth) * flatBonus * Math.abs(dz);
      if (dz >= 0) posZWeight += w;
      else negZWeight += w;
    }
  });

  return posZWeight > negZWeight * 1.18 ? 1 : -1;
}

function buildExcludedBoneSet(rig?: FairyWingExclusionRig): Set<THREE.Object3D> {
  const excluded = new Set<THREE.Object3D>();
  if (!rig) return excluded;

  // Direct exclusion ONLY for trunk bones — wings, shoulders, and head are normally children of
  // Hips / Spine / Chest, so traversing trunk bones would wrongly lock true wing bones!
  const coreTrunk: Array<THREE.Object3D | null> = [
    rig.bones.hips,
    rig.bones.spine,
    rig.bones.chest,
  ];
  for (const b of coreTrunk) {
    if (b) excluded.add(b);
  }

  // Recursive subtree exclusion for limbs, hands (incl. fingers), head (incl. face/jaw/eyes),
  // legs/feet, hair, and tails so NO descendant bone can ever be touched by wing deformation.
  const subtrees: Array<THREE.Object3D | null> = [
    rig.bones.neck,
    rig.bones.head,
    rig.bones.leftShoulder,
    rig.bones.leftUpperArm,
    rig.bones.leftForearm,
    rig.bones.leftHand,
    rig.bones.rightShoulder,
    rig.bones.rightUpperArm,
    rig.bones.rightForearm,
    rig.bones.rightHand,
    rig.bones.leftUpperLeg,
    rig.bones.leftLowerLeg,
    rig.bones.leftFoot,
    rig.bones.rightUpperLeg,
    rig.bones.rightLowerLeg,
    rig.bones.rightFoot,
  ];
  for (const b of subtrees) {
    if (!b) continue;
    b.traverse((c) => excluded.add(c));
  }
  for (const h of rig.bones.hair) {
    h.traverse((c) => excluded.add(c));
  }
  for (const t of rig.bones.tails) {
    t.traverse((c) => excluded.add(c));
  }
  return excluded;
}

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Union-Find Disjoint Set for fast triangle connected-component (mesh island) isolation.
 */
class DisjointSet {
  parent: Int32Array;
  constructor(n: number) {
    this.parent = new Int32Array(n);
    for (let i = 0; i < n; i++) this.parent[i] = i;
  }
  find(x: number): number {
    let r = x;
    while (this.parent[r] !== r) r = this.parent[r];
    let cur = x;
    while (this.parent[cur] !== r) {
      const next = this.parent[cur];
      this.parent[cur] = r;
      cur = next;
    }
    return r;
  }
  union(a: number, b: number): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent[rb] = ra;
  }
}

interface IslandStat {
  count: number;
  boneLockedCount: number;
  minX: number;
  maxX: number;
  minAbsX: number;
  maxAbsX: number;
  minY: number;
  maxY: number;
  sumY: number;
  minZBack: number;
  maxZBack: number;
  sumZBack: number;
  sumAbsNZ: number;
}

interface MeshAnalysis {
  mesh: THREE.Mesh;
  toRoot: THREE.Matrix4;
  count: number;
  weights: Float32Array;
  boneLocked: Uint8Array;
  rX: Float32Array;
  rY: Float32Array;
  rZBack: Float32Array;
  absNrmZ: Float32Array | null;
  namedWingApplied: boolean;
  namedWingCount: number;
  dsu: DisjointSet | null;
  candidateIslands: Map<number, IslandStat>;
  largestIslandVerts: number;
}

function buildBoneLockedMask(
  mesh: THREE.Mesh,
  count: number,
  excludedBones: Set<THREE.Object3D>,
): Uint8Array {
  const boneLocked = new Uint8Array(count);
  const sm = mesh as THREE.SkinnedMesh;
  if (!sm.isSkinnedMesh || !sm.skeleton || excludedBones.size === 0) return boneLocked;
  const skinIdx = mesh.geometry.attributes.skinIndex;
  const skinW = mesh.geometry.attributes.skinWeight;
  if (!skinIdx || !skinW) return boneLocked;

  const skBones = sm.skeleton.bones;
  const badIndices = new Set<number>();
  for (let i = 0; i < skBones.length; i++) {
    if (excludedBones.has(skBones[i])) badIndices.add(i);
  }
  if (badIndices.size === 0) return boneLocked;

  for (let i = 0; i < count; i++) {
    let blockedWeight = 0;
    for (let k = 0; k < 4; k++) {
      const bi = skinIdx.getComponent(i, k);
      const bw = skinW.getComponent(i, k);
      if (bw > 0.001 && badIndices.has(bi)) blockedWeight += bw;
    }
    if (blockedWeight > 0.02) boneLocked[i] = 1;
  }
  return boneLocked;
}

function isPlausibleWingIsland(s: IslandStat, frame: TorsoFrame, hasNormals: boolean): boolean {
  if (s.count < 12) return false;
  // Never pick an island skinned to arm/hand/finger/head/hair/body bones
  if (s.boneLockedCount > s.count * 0.05) return false;

  const avgY = s.sumY / s.count;
  const avgZBack = s.sumZBack / s.count;
  const depthSpan = s.maxZBack - s.minZBack;
  const widthSpan = s.maxX - s.minX;
  const heightSpan = (s.maxY - s.minY) * frame.height;
  const majorSpan = Math.max(widthSpan, heightSpan, 0.001);
  const meanAbsNZ = hasNormals ? s.sumAbsNZ / s.count : 0.65;

  // Height covers tall fairy tips up to 1.00 and drooping lower butterfly lobes down to 0.14
  if (s.minY < 0.14 || s.maxY > 1.01 || avgY < 0.30 || avgY > 0.90) return false;

  // Must sit BEHIND the torso center plane (allows curved roots slightly near spine)
  if (s.minZBack < -frame.torsoHalfDepth * 0.35) return false;
  if (avgZBack < frame.torsoHalfDepth * 0.30) return false;

  // Must flare laterally outward beyond the torso core
  if (s.maxAbsX < frame.torsoHalfWidth * 1.06) return false;

  // Accept flat wings AND natural V-angled / curved butterfly fairy wings,
  // while rejecting tiny compact round hand/fist/hair-bun spheres
  const hasRealSize = widthSpan >= frame.totalWidth * 0.10 && heightSpan >= frame.height * 0.09;
  const isCompactRoundBlob =
    widthSpan < frame.totalWidth * 0.18 &&
    heightSpan < frame.height * 0.22 &&
    depthSpan / majorSpan > 0.65;
  if (isCompactRoundBlob) return false;
  const isBladeLike = meanAbsNZ >= 0.30 || depthSpan / majorSpan <= 0.75;
  return hasRealSize && isBladeLike;
}

function islandsMirrorPair(a: IslandStat, b: IslandStat, frame: TorsoFrame): boolean {
  // Overlap vertically (generous for stylized fairy wings)
  const yPad = 0.12;
  if (a.maxY + yPad < b.minY || b.maxY + yPad < a.minY) return false;
  // Overlap in mirrored lateral distance from spine
  const xPad = frame.totalHalfWidth * 0.18;
  if (a.maxAbsX + xPad < b.minAbsX || b.maxAbsX + xPad < a.minAbsX) return false;
  // Similar rear depth behind the torso
  const zA = a.sumZBack / a.count;
  const zB = b.sumZBack / b.count;
  if (Math.abs(zA - zB) > Math.max(frame.totalDepth * 0.28, 0.04)) return false;
  // Roughly comparable size (prevents a tiny hand matching a huge wing)
  const ratio = Math.min(a.count, b.count) / Math.max(a.count, b.count, 1);
  return ratio >= 0.22;
}

/**
 * Fallback for a single watertight/fused fairy mesh where wings are welded directly onto the torso.
 * Uses rear-of-torso clearance + relaxed curved-wing normal check + strict spatial & Z-depth
 * mirror symmetry (eliminates ANY single asymmetric rear-posed hand/arm while preserving BOTH wings!).
 */
function applyFusedSymmetricWingMask(a: MeshAnalysis, frame: TorsoFrame): number {
  const { count, boneLocked, rX, rY, rZBack, absNrmZ, weights } = a;
  const backClearance = Math.max(frame.torsoHalfDepth * 0.56, frame.totalDepth * 0.11);
  const lateralClearance = Math.max(frame.torsoHalfWidth * 1.04, frame.totalHalfWidth * 0.20);

  const GRID = 16;
  const binZMinL = new Float32Array(GRID * GRID).fill(1e9);
  const binZMaxL = new Float32Array(GRID * GRID).fill(-1e9);
  const binZMinR = new Float32Array(GRID * GRID).fill(1e9);
  const binZMaxR = new Float32Array(GRID * GRID).fill(-1e9);
  const occLeft = new Uint8Array(GRID * GRID);
  const occRight = new Uint8Array(GRID * GRID);
  const candidate = new Uint8Array(count);

  const binOf = (absX: number, ny: number) => {
    const gx = Math.max(0, Math.min(GRID - 1, Math.floor((absX / Math.max(frame.totalHalfWidth, 0.001)) * GRID)));
    const gy = Math.max(0, Math.min(GRID - 1, Math.floor(ny * GRID)));
    return gy * GRID + gx;
  };

  for (let i = 0; i < count; i++) {
    if (boneLocked[i]) continue;
    const ny = rY[i];
    const absX = Math.abs(rX[i]);
    const zb = rZBack[i];

    if (ny < 0.18 || ny > 0.99) continue;
    if (absX < lateralClearance) continue;
    if (zb < backClearance) continue;
    if (absNrmZ && absNrmZ[i] < 0.22) continue;

    candidate[i] = 1;
    const bi = binOf(absX, ny);
    if (rX[i] < 0) {
      occLeft[bi] = 1;
      if (zb < binZMinL[bi]) binZMinL[bi] = zb;
      if (zb > binZMaxL[bi]) binZMaxL[bi] = zb;
    } else {
      occRight[bi] = 1;
      if (zb < binZMinR[bi]) binZMinR[bi] = zb;
      if (zb > binZMaxR[bi]) binZMaxR[bi] = zb;
    }
  }

  const mirrorDepthTol = Math.max(frame.totalDepth * 0.18, 0.035);
  const hasMirrorWithDepth = (
    oppOcc: Uint8Array,
    oppZMin: Float32Array,
    oppZMax: Float32Array,
    gx: number,
    gy: number,
    zb: number,
  ): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      const yy = gy + dy;
      if (yy < 0 || yy >= GRID) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const xx = gx + dx;
        if (xx < 0 || xx >= GRID) continue;
        const ni = yy * GRID + xx;
        if (!oppOcc[ni]) continue;
        const oppMid = (oppZMin[ni] + oppZMax[ni]) * 0.5;
        if (Math.abs(zb - oppMid) <= mirrorDepthTol) return true;
      }
    }
    return false;
  };

  // Allow curved/V-angled fairy wing depth while rejecting full-depth torso blocks
  const maxBinThickness = frame.totalDepth * 0.48;
  const rampEnd = lateralClearance + frame.totalHalfWidth * 0.14;
  let leftVerts = 0;
  let rightVerts = 0;

  for (let i = 0; i < count; i++) {
    if (!candidate[i]) continue;
    const absX = Math.abs(rX[i]);
    const ny = rY[i];
    const zb = rZBack[i];
    const gx = Math.max(0, Math.min(GRID - 1, Math.floor((absX / Math.max(frame.totalHalfWidth, 0.001)) * GRID)));
    const gy = Math.max(0, Math.min(GRID - 1, Math.floor(ny * GRID)));
    const bi = gy * GRID + gx;

    const isLeft = rX[i] < 0;
    const sideSpan = isLeft ? binZMaxL[bi] - binZMinL[bi] : binZMaxR[bi] - binZMinR[bi];
    if (sideSpan > maxBinThickness) continue;

    // CRITICAL: Both spatial AND Z-depth mirror symmetry eliminate ANY single rear-posed hand/arm!
    const matched = isLeft
      ? hasMirrorWithDepth(occRight, binZMinR, binZMaxR, gx, gy, zb)
      : hasMirrorWithDepth(occLeft, binZMinL, binZMaxL, gx, gy, zb);
    if (!matched) continue;

    // Full smooth ramp from root seam to 1.0 across the entire wing blade so flapping is vivid!
    const w = smoothstepJS(lateralClearance, rampEnd, absX);
    if (w > 0.001) {
      weights[i] = w;
      if (isLeft) leftVerts += 1;
      else rightVerts += 1;
    }
  }

  if (leftVerts < 16 || rightVerts < 16) {
    weights.fill(0);
    return 0;
  }
  return leftVerts + rightVerts;
}

/**
 * Attaches a non-destructive GPU vertex shader wing-flapper and dark-fantasy
 * cyan/violet/silver wing-edge glow shimmer ONLY onto verified fairy wing vertices (`aWingWeight > 0`).
 *
 * Guarantees:
 * - Always computes torso & bounding frame strictly in `root`-local space (immune to `normGroup` scale/offset!).
 * - Pairs separate unnamed left/right wing meshes globally across the whole character.
 * - Handles 2-wing, 4-wing, curved/V-angled, AND single watertight fused fairy meshes (even named `Bobo_Body`).
 * - Keeps EVERY arm, hand, finger, shoulder, face, hair, torso, dress, and leg vertex locked at `0.0`.
 * - Restores full, delicate, unmistakably visible continuous fairy wing flapping with dynamic normal lighting.
 */
export function attachFairyWingShader(
  root: THREE.Object3D,
  _bounds?: THREE.Box3,
  precomputedBackSign?: 1 | -1,
  rig?: FairyWingExclusionRig,
): FairyWingShaderHandle {
  const frame = estimateTorsoFrame(root);
  const backSign: 1 | -1 = precomputedBackSign ?? detectFairyBackSign(root);
  const excludedBones = buildExcludedBoneSet(rig);

  // Shared live uniforms updated smoothly every frame (zero allocation!)
  const sharedFlap = { value: 0 };
  const sharedGlow = { value: 0.55 };
  const sharedTime = { value: 0 };

  const clonedMaterials: THREE.Material[] = [];
  const clonedGeometries: THREE.BufferGeometry[] = [];
  let meshCount = 0;
  let wingVertexCount = 0;

  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  // Pass 1: Analyze all eligible meshes in `root`-local space
  const analyses: MeshAnalysis[] = [];
  let globalHasLeftIsland = false;
  let globalHasRightIsland = false;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material || !mesh.geometry?.attributes.position) return;
    if (mesh.name.includes('Sparkle') || mesh.name.includes('Glow')) return;
    if (isStandaloneNonWingMeshName(mesh.name)) return;

    const geo = mesh.geometry;
    const posAttr = geo.attributes.position;
    const count = posAttr.count;
    if (count === 0) return;

    const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
    const weights = new Float32Array(count); // initialized to strict 0.0!
    const boneLocked = buildBoneLockedMask(mesh, count, excludedBones);

    // Fast path for unambiguously named wing meshes (still respecting boneLocked!)
    if (isStrictWingMeshName(mesh.name)) {
      let namedWingCount = 0;
      for (let i = 0; i < count; i++) {
        if (boneLocked[i] === 1) continue;
        v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
        const absX = Math.abs(v.x - frame.centerX);
        const w = smoothstepJS(frame.torsoHalfWidth * 0.25, frame.torsoHalfWidth * 0.78, absX);
        weights[i] = w;
        if (w > 0.001) namedWingCount += 1;
      }
      analyses.push({
        mesh,
        toRoot,
        count,
        weights,
        boneLocked,
        rX: new Float32Array(0),
        rY: new Float32Array(0),
        rZBack: new Float32Array(0),
        absNrmZ: null,
        namedWingApplied: namedWingCount > 0,
        namedWingCount,
        dsu: null,
        candidateIslands: new Map(),
        largestIslandVerts: count,
      });
      return;
    }

    const nrmAttr = geo.attributes.normal;
    normalMat.getNormalMatrix(toRoot);
    const rX = new Float32Array(count);
    const rY = new Float32Array(count);
    const rZBack = new Float32Array(count);
    const absNrmZ = nrmAttr ? new Float32Array(count) : null;

    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
      rX[i] = v.x - frame.centerX;
      rY[i] = (v.y - frame.minY) / frame.height;
      rZBack[i] = (v.z - frame.centerZ) * backSign;
      if (nrmAttr && absNrmZ) {
        n.fromBufferAttribute(nrmAttr, i).applyMatrix3(normalMat).normalize();
        absNrmZ[i] = Math.abs(n.z);
      }
    }

    // Welded connected-component (mesh island) detection — handles split UV seams cleanly!
    const MAX_ISLAND_VERTS = 250_000;
    let dsu: DisjointSet | null = null;
    const candidateIslands = new Map<number, IslandStat>();
    let largestIslandVerts = count;

    if (count <= MAX_ISLAND_VERTS) {
      const weldScale = 1000 / Math.max(frame.height, 0.001);
      const keyToRep = new Map<string, number>();
      dsu = new DisjointSet(count);

      for (let i = 0; i < count; i++) {
        const qx = Math.round(rX[i] * weldScale);
        const qy = Math.round(rY[i] * 1000);
        const qz = Math.round(rZBack[i] * weldScale);
        const key = `${qx}_${qy}_${qz}`;
        const prev = keyToRep.get(key);
        if (prev !== undefined) dsu.union(prev, i);
        else keyToRep.set(key, i);
      }

      const index = geo.index;
      const triCount = index ? Math.floor(index.count / 3) : Math.floor(count / 3);
      for (let t = 0; t < triCount; t++) {
        const ia = index ? index.getX(t * 3) : t * 3;
        const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
        if (ia < count && ib < count && ic < count) {
          dsu.union(ia, ib);
          dsu.union(ib, ic);
        }
      }

      const stats = new Map<number, IslandStat>();
      for (let i = 0; i < count; i++) {
        const rootId = dsu.find(i);
        let s = stats.get(rootId);
        const ax = Math.abs(rX[i]);
        if (!s) {
          s = {
            count: 0,
            boneLockedCount: 0,
            minX: rX[i],
            maxX: rX[i],
            minAbsX: ax,
            maxAbsX: ax,
            minY: rY[i],
            maxY: rY[i],
            sumY: 0,
            minZBack: rZBack[i],
            maxZBack: rZBack[i],
            sumZBack: 0,
            sumAbsNZ: 0,
          };
          stats.set(rootId, s);
        }
        s.count += 1;
        if (boneLocked[i]) s.boneLockedCount += 1;
        if (rX[i] < s.minX) s.minX = rX[i];
        if (rX[i] > s.maxX) s.maxX = rX[i];
        if (ax < s.minAbsX) s.minAbsX = ax;
        if (ax > s.maxAbsX) s.maxAbsX = ax;
        if (rY[i] < s.minY) s.minY = rY[i];
        if (rY[i] > s.maxY) s.maxY = rY[i];
        s.sumY += rY[i];
        if (rZBack[i] < s.minZBack) s.minZBack = rZBack[i];
        if (rZBack[i] > s.maxZBack) s.maxZBack = rZBack[i];
        s.sumZBack += rZBack[i];
        if (absNrmZ) s.sumAbsNZ += absNrmZ[i];
      }

      largestIslandVerts = 0;
      for (const [id, s] of stats) {
        if (s.count > largestIslandVerts) largestIslandVerts = s.count;
        if (isPlausibleWingIsland(s, frame, Boolean(absNrmZ))) {
          candidateIslands.set(id, s);
          if (s.minX < -frame.torsoHalfWidth * 0.72) globalHasLeftIsland = true;
          if (s.maxX > frame.torsoHalfWidth * 0.72) globalHasRightIsland = true;
        }
      }
    }

    analyses.push({
      mesh,
      toRoot,
      count,
      weights,
      boneLocked,
      rX,
      rY,
      rZBack,
      absNrmZ,
      namedWingApplied: false,
      namedWingCount: 0,
      dsu,
      candidateIslands,
      largestIslandVerts,
    });
  });

  // Pass 2: Assign weights to verified named wings OR globally mirror-paired wing islands
  // Every single-side candidate island MUST have a matching mirror partner on the opposite side
  // (overlapping in Y, |X|, rear Z, and vertex count) so an asymmetric rear hand stays strictly 0.0!
  const allLeftIslands: Array<{ a: MeshAnalysis; id: number; s: IslandStat }> = [];
  const allRightIslands: Array<{ a: MeshAnalysis; id: number; s: IslandStat }> = [];
  const verifiedIslandIds = new Map<MeshAnalysis, Set<number>>();

  const ensureSet = (a: MeshAnalysis) => {
    let set = verifiedIslandIds.get(a);
    if (!set) {
      set = new Set<number>();
      verifiedIslandIds.set(a, set);
    }
    return set;
  };

  if (globalHasLeftIsland && globalHasRightIsland) {
    for (const a of analyses) {
      if (a.namedWingApplied || !a.dsu) continue;
      for (const [id, s] of a.candidateIslands) {
        const spansLeft = s.minX < -frame.torsoHalfWidth * 0.72;
        const spansRight = s.maxX > frame.torsoHalfWidth * 0.72;
        if (spansLeft && spansRight) {
          // Single combined butterfly wing pair spanning both sides of the spine
          ensureSet(a).add(id);
        } else if (spansLeft) {
          allLeftIslands.push({ a, id, s });
        } else if (spansRight) {
          allRightIslands.push({ a, id, s });
        }
      }
    }
    for (const L of allLeftIslands) {
      for (const R of allRightIslands) {
        if (islandsMirrorPair(L.s, R.s, frame)) {
          ensureSet(L.a).add(L.id);
          ensureSet(R.a).add(R.id);
        }
      }
    }
  }

  const hingeIn = frame.torsoHalfWidth * 0.28;
  const hingeOut = frame.torsoHalfWidth * 0.78;
  const meshHitCounts = new Map<MeshAnalysis, number>();

  for (const a of analyses) {
    if (a.namedWingApplied) {
      meshHitCounts.set(a, a.namedWingCount);
      continue;
    }
    const kept = verifiedIslandIds.get(a);
    if (kept && kept.size > 0 && a.dsu) {
      let verts = 0;
      for (let i = 0; i < a.count; i++) {
        if (a.boneLocked[i]) continue;
        if (!kept.has(a.dsu.find(i))) continue;
        const w = smoothstepJS(hingeIn, hingeOut, Math.abs(a.rX[i]));
        a.weights[i] = w;
        if (w > 0.001) verts += 1;
      }
      if (verts > 0) meshHitCounts.set(a, verts);
    }
  }

  // Pass 3: If no named wings AND no globally paired wing islands matched,
  // run the strict symmetric fused-mesh detector on meshes containing the fairy body/wings.
  if (meshHitCounts.size === 0) {
    for (const a of analyses) {
      if (a.namedWingApplied || a.count < 64) continue;
      const verts = applyFusedSymmetricWingMask(a, frame);
      if (verts > 0) meshHitCounts.set(a, verts);
    }
  }

  const patchMaterial = (
    srcMat: THREE.Material,
    toRoot: THREE.Matrix4,
    toLocal: THREE.Matrix4,
  ): THREE.Material => {
    const mat = srcMat.clone();
    clonedMaterials.push(mat);

    const hasEmissive =
      (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial ||
      (mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial ||
      (mat as THREE.MeshLambertMaterial).isMeshLambertMaterial ||
      (mat as THREE.MeshPhongMaterial).isMeshPhongMaterial;

    mat.customProgramCacheKey = () => `subbi_fairy_wing_v4_${hasEmissive ? 'em' : 'basic'}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWingFlap = sharedFlap;
      shader.uniforms.uWingGlow = sharedGlow;
      shader.uniforms.uWingTime = sharedTime;
      shader.uniforms.uWingToRoot = { value: toRoot.clone() };
      shader.uniforms.uWingToLocal = { value: toLocal.clone() };
      shader.uniforms.uWingCenter = { value: new THREE.Vector3(frame.centerX, frame.minY, frame.centerZ) };
      shader.uniforms.uWingExtents = {
        value: new THREE.Vector3(frame.totalHalfWidth, frame.height, frame.totalDepth * 0.5),
      };
      shader.uniforms.uWingBackSign = { value: backSign };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute float aWingWeight;
uniform float uWingFlap;
uniform float uWingTime;
uniform mat4 uWingToRoot;
uniform mat4 uWingToLocal;
uniform vec3 uWingCenter;
uniform vec3 uWingExtents;
uniform float uWingBackSign;
varying float vFairyWingMask;`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
{
  float _fwNMask = clamp(aWingWeight, 0.0, 1.0);
  if (_fwNMask > 0.001) {
    vec3 _fwNPos = (uWingToRoot * vec4(position, 1.0)).xyz;
    float _fwNNx = (_fwNPos.x - uWingCenter.x) / max(uWingExtents.x, 0.001);
    float _fwNAbsX = abs(_fwNNx);
    float _fwNSide = _fwNNx >= 0.0 ? 1.0 : -1.0;
    float _fwNTip = smoothstep(0.24, 0.96, _fwNAbsX);
    float _fwNAng = ((uWingFlap * _fwNSide * uWingBackSign) + sin(uWingTime * 10.6 - _fwNAbsX * 2.4) * 0.065 * _fwNTip * _fwNSide) * _fwNMask;
    float _fwNC = cos(_fwNAng);
    float _fwNS = sin(_fwNAng);
    vec3 _fwRN = mat3(uWingToRoot) * objectNormal;
    vec3 _fwRotN = vec3(_fwRN.x * _fwNC - _fwRN.z * _fwNS, _fwRN.y, _fwRN.x * _fwNS + _fwRN.z * _fwNC);
    objectNormal = normalize(mat3(uWingToLocal) * _fwRotN);
  }
}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
{
  float _fwMask = clamp(aWingWeight, 0.0, 1.0);
  vFairyWingMask = _fwMask;
  if (_fwMask > 0.001) {
    vec3 _fwModel = (uWingToRoot * vec4(transformed, 1.0)).xyz;
    float _fwNx = (_fwModel.x - uWingCenter.x) / max(uWingExtents.x, 0.001);
    float _fwAbsX = abs(_fwNx);
    float _fwSide = _fwNx >= 0.0 ? 1.0 : -1.0;
    float _fwHingeX = uWingCenter.x + _fwSide * (uWingExtents.x * 0.14);
    float _fwHingeZ = uWingCenter.z + uWingBackSign * (uWingExtents.z * 0.08);
    // Rigid mirror-symmetric Y-axis wing beat around the back shoulder hinges + delicate tip wave
    float _fwTip = smoothstep(0.24, 0.96, _fwAbsX);
    float _fwAng = (uWingFlap * _fwSide * uWingBackSign) + sin(uWingTime * 10.6 - _fwAbsX * 2.4) * 0.065 * _fwTip * _fwSide;
    float _fwC = cos(_fwAng);
    float _fwS = sin(_fwAng);
    vec2 _fwRel = vec2(_fwModel.x - _fwHingeX, _fwModel.z - _fwHingeZ);
    vec2 _fwRot = vec2(
      _fwRel.x * _fwC - _fwRel.y * _fwS,
      _fwRel.x * _fwS + _fwRel.y * _fwC
    );
    vec3 _fwMoved = vec3(
      _fwHingeX + _fwRot.x,
      _fwModel.y + sin(uWingTime * 8.4 + _fwAbsX * 1.9) * 0.016 * uWingExtents.y * _fwTip,
      _fwHingeZ + _fwRot.y
    );
    vec3 _fwBlended = mix(_fwModel, _fwMoved, _fwMask);
    transformed = (uWingToLocal * vec4(_fwBlended, 1.0)).xyz;
  }
}`,
        );

      if (hasEmissive) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
uniform float uWingGlow;
uniform float uWingTime;
varying float vFairyWingMask;`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
{
  float _fwPulse = 0.5 + 0.5 * sin(uWingTime * 2.3);
  float _fwEdge = smoothstep(0.12, 0.88, vFairyWingMask);
  // Dark-fantasy cyan, mystic violet, and subtle silver wing-edge shimmer
  vec3 _fwCyanViolet = mix(vec3(0.09, 0.50, 0.72), vec3(0.40, 0.20, 0.68), 0.34 + 0.28 * _fwPulse);
  vec3 _fwTint = mix(_fwCyanViolet, vec3(0.68, 0.78, 0.92), smoothstep(0.55, 0.98, vFairyWingMask) * 0.28);
  totalEmissiveRadiance += _fwTint * _fwEdge * uWingGlow;
}`,
          );
      }
    };
    mat.needsUpdate = true;
    return mat;
  };

  for (const [a, hitVerts] of meshHitCounts) {
    // Clone geometry per-instance so cached GLTF geometries are NEVER mutated!
    const geoClone = a.mesh.geometry.clone();
    geoClone.setAttribute('aWingWeight', new THREE.BufferAttribute(a.weights, 1));
    a.mesh.geometry = geoClone;
    clonedGeometries.push(geoClone);

    const toLocal = a.toRoot.clone().invert();
    if (Array.isArray(a.mesh.material)) {
      a.mesh.material = a.mesh.material.map((m) => patchMaterial(m, a.toRoot, toLocal));
    } else {
      a.mesh.material = patchMaterial(a.mesh.material, a.toRoot, toLocal);
    }

    meshCount += 1;
    wingVertexCount += hitVerts;
  }

  return {
    meshCount,
    wingVertexCount,
    backSign,
    hasVerifiedWings: meshCount > 0 && wingVertexCount > 0,
    setFlap: (angleRad, glowIntensity, elapsed) => {
      sharedFlap.value = angleRad;
      sharedGlow.value = glowIntensity;
      sharedTime.value = elapsed;
    },
    dispose: () => {
      for (const m of clonedMaterials) m.dispose();
      for (const g of clonedGeometries) g.dispose();
      clonedMaterials.length = 0;
      clonedGeometries.length = 0;
    },
  };
}

const _fxWorldPos = new THREE.Vector3();

/**
 * Atmospheric dark-fantasy magical VFX suite around Bobo:
 * - Soft breathing ambient aura behind her torso (muted sapphire-cyan & mystic violet)
 * - Dual pulsing wing glow halos synced with her wing flap beat
 * - Low-intensity dynamic fairy PointLight illuminating nearby surfaces gently
 * - Crisp 4-point twinkling stars that fade in, sparkle, drift upward, and disappear
 * - Soft drifting fairy-dust bokeh motes
 * - Subtle fading world-space glowing motion trail following her real flight path
 */
export function createFairyMagicFX(
  host: THREE.Object3D,
  sceneHeight: number,
  backSign: 1 | -1 = -1,
  isLowPower = false,
): FairyMagicFXHandle {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'FairyMagicFX';
  host.add(fxGroup);

  const glowTex = createSoftGlowTexture();
  const starTex = createSparkleSpriteTexture();

  // 1. Soft breathing ambient aura halo behind her torso
  const auraMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(0x2d8bb8),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraSprite = new THREE.Sprite(auraMat);
  auraSprite.position.set(0, sceneHeight * 0.52, backSign * sceneHeight * 0.08);
  auraSprite.scale.setScalar(sceneHeight * 1.48);
  fxGroup.add(auraSprite);

  // Subtle violet outer mystic ring glow for depth against the dark castle sky
  const violetAuraMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(0x6d3fa8),
    transparent: true,
    opacity: 0.17,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const violetAura = new THREE.Sprite(violetAuraMat);
  violetAura.position.set(0, sceneHeight * 0.55, backSign * sceneHeight * 0.16);
  violetAura.scale.setScalar(sceneHeight * 1.95);
  fxGroup.add(violetAura);

  // 2. Left & Right wing glow halos synced with flap cadence
  const wingGlowLMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(0x38bdf8),
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wingGlowRMat = wingGlowLMat.clone();
  const wingGlowL = new THREE.Sprite(wingGlowLMat);
  const wingGlowR = new THREE.Sprite(wingGlowRMat);
  wingGlowL.position.set(-sceneHeight * 0.28, sceneHeight * 0.6, backSign * sceneHeight * 0.14);
  wingGlowR.position.set(sceneHeight * 0.28, sceneHeight * 0.6, backSign * sceneHeight * 0.14);
  wingGlowL.scale.set(sceneHeight * 0.85, sceneHeight * 0.72, 1);
  wingGlowR.scale.set(sceneHeight * 0.85, sceneHeight * 0.72, 1);
  fxGroup.add(wingGlowL);
  fxGroup.add(wingGlowR);

  // 3. Soft dynamic fairy PointLight (gentle cool teal-lavender glow, never garish)
  const fairyLight = new THREE.PointLight(0x67d2ef, 0.85, 3.6, 2);
  fairyLight.position.set(0, sceneHeight * 0.56, -backSign * sceneHeight * 0.18);
  fxGroup.add(fairyLight);

  // 4. Twinkling appearing/disappearing 4-point stars (custom alpha fade shader!)
  const starCount = isLowPower ? 14 : 24;
  const starPos = new Float32Array(starCount * 3);
  const starAlpha = new Float32Array(starCount);
  const starSize = new Float32Array(starCount);
  const starColor = new Float32Array(starCount * 3);
  const starSeeds: Array<{
    angle: number;
    radius: number;
    yBase: number;
    speed: number;
    lifePhase: number;
    lifeSpeed: number;
  }> = [];

  const cTeal = new THREE.Color(0x7dd3fc);
  const cViolet = new THREE.Color(0xc4b5fd);
  const cSilver = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const pick = i % 3;
    tmpCol.copy(pick === 0 ? cTeal : pick === 1 ? cViolet : cSilver);
    starColor[i * 3] = tmpCol.r;
    starColor[i * 3 + 1] = tmpCol.g;
    starColor[i * 3 + 2] = tmpCol.b;
    starSeeds.push({
      angle: Math.random() * Math.PI * 2,
      radius: sceneHeight * (0.28 + Math.random() * 0.42),
      yBase: sceneHeight * (0.12 + Math.random() * 0.86),
      speed: (0.22 + Math.random() * 0.45) * (i % 2 === 0 ? 1 : -1),
      lifePhase: Math.random(),
      lifeSpeed: 0.28 + Math.random() * 0.34,
    });
    starSize[i] = 14 + Math.random() * 14;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aAlpha', new THREE.BufferAttribute(starAlpha, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColor, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: starTex },
      uOpacity: { value: 0.9 },
    },
    vertexShader: `
attribute float aAlpha;
attribute float aSize;
attribute vec3 aColor;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vAlpha = aAlpha;
  vColor = aColor;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (3.2 / max(0.5, -mvPosition.z));
  gl_Position = projectionMatrix * mvPosition;
}`,
    fragmentShader: `
uniform sampler2D uMap;
uniform float uOpacity;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec4 tex = texture2D(uMap, gl_PointCoord);
  float a = tex.a * vAlpha * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * tex.rgb, a);
}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.name = 'FairyTwinklingStars';
  fxGroup.add(starPoints);

  // 5. Soft drifting atmospheric fairy-dust motes
  const dustCount = isLowPower ? 14 : 26;
  const dustPos = new Float32Array(dustCount * 3);
  const dustAlpha = new Float32Array(dustCount);
  const dustSize = new Float32Array(dustCount);
  const dustColor = new Float32Array(dustCount * 3);
  const dustSeeds: Array<{
    angle: number;
    radius: number;
    yOffset: number;
    phase: number;
    lifeSpeed: number;
  }> = [];

  for (let i = 0; i < dustCount; i++) {
    tmpCol.copy(i % 2 === 0 ? cTeal : cViolet).multiplyScalar(0.88);
    dustColor[i * 3] = tmpCol.r;
    dustColor[i * 3 + 1] = tmpCol.g;
    dustColor[i * 3 + 2] = tmpCol.b;
    dustSeeds.push({
      angle: Math.random() * Math.PI * 2,
      radius: sceneHeight * (0.2 + Math.random() * 0.56),
      yOffset: Math.random() * sceneHeight * 0.95,
      phase: Math.random(),
      lifeSpeed: 0.16 + Math.random() * 0.24,
    });
    dustSize[i] = 10 + Math.random() * 14;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aAlpha', new THREE.BufferAttribute(dustAlpha, 1));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
  dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustColor, 3));

  const dustMat = starMat.clone();
  dustMat.uniforms = {
    uMap: { value: glowTex },
    uOpacity: { value: 0.55 },
  };
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'FairyDustMotes';
  fxGroup.add(dustPoints);

  // 6. Subtle world-space fading motion trail (records fairy movement & renders in local space)
  const trailCount = isLowPower ? 12 : 20;
  const trailWorld = new Array(trailCount).fill(null).map(() => new THREE.Vector3());
  const trailAge = new Float32Array(trailCount).fill(99);
  const trailPos = new Float32Array(trailCount * 3);
  const trailAlpha = new Float32Array(trailCount);
  const trailSize = new Float32Array(trailCount).fill(18);
  const trailColor = new Float32Array(trailCount * 3);
  for (let i = 0; i < trailCount; i++) {
    tmpCol.copy(i % 2 === 0 ? cTeal : cViolet);
    trailColor[i * 3] = tmpCol.r;
    trailColor[i * 3 + 1] = tmpCol.g;
    trailColor[i * 3 + 2] = tmpCol.b;
  }

  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('aAlpha', new THREE.BufferAttribute(trailAlpha, 1));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSize, 1));
  trailGeo.setAttribute('aColor', new THREE.BufferAttribute(trailColor, 3));

  const trailMat = starMat.clone();
  trailMat.uniforms = {
    uMap: { value: glowTex },
    uOpacity: { value: 0.58 },
  };
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  trailPoints.name = 'FairyMotionTrail';
  fxGroup.add(trailPoints);

  let trailIdx = 0;
  let emitAccum = 0;
  let initializedTrail = false;
  const invHost = new THREE.Matrix4();
  const localPt = new THREE.Vector3();

  const update = (elapsed: number, dt: number, intensity: number, flapNorm: number) => {
    const safeIntensity = THREE.MathUtils.clamp(intensity, 0.25, 1.35);

    // Subtle breathing aura & wing halos synced to wing flap phase
    const breathe = 0.5 + 0.5 * Math.sin(elapsed * 1.9);
    const wingPulse = 0.5 + 0.5 * flapNorm;
    auraMat.opacity = (0.2 + breathe * 0.09) * safeIntensity;
    violetAuraMat.opacity = (0.12 + (1 - breathe) * 0.08) * safeIntensity;
    auraSprite.scale.setScalar(sceneHeight * (1.38 + breathe * 0.14));
    violetAura.scale.setScalar(sceneHeight * (1.82 + (1 - breathe) * 0.18));

    wingGlowLMat.opacity = (0.18 + wingPulse * 0.14) * safeIntensity;
    wingGlowRMat.opacity = wingGlowLMat.opacity;
    const wgScaleX = sceneHeight * (0.78 + wingPulse * 0.14);
    const wgScaleY = sceneHeight * (0.68 + wingPulse * 0.1);
    wingGlowL.scale.set(wgScaleX, wgScaleY, 1);
    wingGlowR.scale.set(wgScaleX, wgScaleY, 1);

    fairyLight.intensity = (0.65 + breathe * 0.28 + wingPulse * 0.12) * safeIntensity;

    // Update appearing/disappearing twinkling 4-point stars
    const spArr = starGeo.attributes.position.array as Float32Array;
    const saArr = starGeo.attributes.aAlpha.array as Float32Array;
    for (let i = 0; i < starCount; i++) {
      const s = starSeeds[i];
      const life = (elapsed * s.lifeSpeed + s.lifePhase) % 1;
      // Smooth bell fade-in & fade-out with subtle sparkle shimmer
      const env = Math.sin(life * Math.PI);
      const twinkle = 0.68 + 0.32 * Math.sin(elapsed * 7.5 + i * 2.1);
      const ang = s.angle + elapsed * s.speed;
      const rad = s.radius * (0.9 + Math.sin(elapsed * 0.9 + i) * 0.12);
      spArr[i * 3] = Math.cos(ang) * rad;
      spArr[i * 3 + 1] = s.yBase + life * sceneHeight * 0.28;
      spArr[i * 3 + 2] = Math.sin(ang) * (rad * 0.85) + backSign * sceneHeight * 0.06;
      saArr[i] = env * env * twinkle * safeIntensity;
    }
    starGeo.attributes.position.needsUpdate = true;
    starGeo.attributes.aAlpha.needsUpdate = true;

    // Update drifting atmospheric fairy dust
    const dpArr = dustGeo.attributes.position.array as Float32Array;
    const daArr = dustGeo.attributes.aAlpha.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      const s = dustSeeds[i];
      const life = (elapsed * s.lifeSpeed + s.phase) % 1;
      const env = Math.sin(life * Math.PI);
      const ang = s.angle + elapsed * 0.35 + life * 0.9;
      const rad = s.radius * (0.85 + life * 0.45);
      dpArr[i * 3] = Math.cos(ang) * rad;
      dpArr[i * 3 + 1] = s.yOffset + sceneHeight * 0.15 - life * sceneHeight * 0.24;
      dpArr[i * 3 + 2] = Math.sin(ang) * rad;
      daArr[i] = env * 0.72 * safeIntensity;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.aAlpha.needsUpdate = true;

    // Update world-space glowing motion trail (converted back into host local coordinates)
    host.updateMatrixWorld(true);
    _fxWorldPos.set(0, sceneHeight * 0.48, backSign * sceneHeight * 0.12).applyMatrix4(host.matrixWorld);
    if (!initializedTrail) {
      for (let i = 0; i < trailCount; i++) {
        trailWorld[i].copy(_fxWorldPos);
        trailAge[i] = 99;
      }
      initializedTrail = true;
    }

    emitAccum += dt;
    if (emitAccum >= 0.065) {
      emitAccum = 0;
      trailWorld[trailIdx].copy(_fxWorldPos);
      trailAge[trailIdx] = 0;
      trailIdx = (trailIdx + 1) % trailCount;
    }

    invHost.copy(host.matrixWorld).invert();
    const tpArr = trailGeo.attributes.position.array as Float32Array;
    const taArr = trailGeo.attributes.aAlpha.array as Float32Array;
    const tsArr = trailGeo.attributes.aSize.array as Float32Array;
    const maxAge = 1.25;
    for (let i = 0; i < trailCount; i++) {
      trailAge[i] += dt;
      const t = trailAge[i] / maxAge;
      if (t >= 1) {
        taArr[i] = 0;
        continue;
      }
      localPt.copy(trailWorld[i]).applyMatrix4(invHost);
      tpArr[i * 3] = localPt.x;
      tpArr[i * 3 + 1] = localPt.y + t * sceneHeight * 0.08;
      tpArr[i * 3 + 2] = localPt.z;
      const fade = (1 - t) * (1 - t);
      taArr[i] = fade * 0.65 * safeIntensity;
      tsArr[i] = 10 + fade * 16;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aAlpha.needsUpdate = true;
    trailGeo.attributes.aSize.needsUpdate = true;
  };

  const dispose = () => {
    if (fxGroup.parent) fxGroup.parent.remove(fxGroup);
    auraMat.dispose();
    violetAuraMat.dispose();
    wingGlowLMat.dispose();
    wingGlowRMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    trailGeo.dispose();
    trailMat.dispose();
    glowTex.dispose();
    starTex.dispose();
  };

  return { update, dispose };
}
