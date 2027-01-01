import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  bindCharacterRig,
  type RigInspectionReport,
} from './characterRigInspector.ts';
import {
  createCharacterAnimator,
  type AnyCharAnimState,
} from './characterAnimationSystem.ts';
import {
  attachFairyWingShader,
  type FairyWingShaderHandle,
} from './fairyMagicSystem.ts';
import {
  getCustomGlbBlob,
  getCustomGlbMeta,
  type CustomGlbMeta,
  type CustomGlbSlot,
  type CustomGlbTransform,
} from './customGlbStorage.ts';

export interface ParsedGlbStats {
  meshCount: number;
  triangleCount: number;
  animations: string[];
}

export interface LoadedGlbEntry {
  slot: CustomGlbSlot;
  meta: CustomGlbMeta;
  gltf: GLTF;
  stats: ParsedGlbStats;
  /** Shared normalized center-bottom offset & scale to hit target height cleanly. */
  baseScale: number;
  baseOffset: THREE.Vector3;
  refCount: number;
}

export interface MountedCustomGlb {
  root: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  animations: THREE.AnimationClip[];
  activeClipName: string | null;
  rigReport: RigInspectionReport;
  stats: ParsedGlbStats;
  meta: CustomGlbMeta;
  playAnimation: (name: string | null, fadeSec?: number) => void;
  setAnimState: (state: AnyCharAnimState, options?: { force?: boolean; loop?: boolean }) => void;
  getAnimState: () => AnyCharAnimState;
  setLookTarget: (worldPos: THREE.Vector3 | null) => void;
  setPaused: (paused: boolean) => void;
  applyTransform: (transform: CustomGlbTransform) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

const cache = new Map<CustomGlbSlot, LoadedGlbEntry>();
const inFlight = new Map<CustomGlbSlot, { updatedAt: number; promise: Promise<LoadedGlbEntry | null> }>();

export function getDracoDecoderPath(): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}draco/gltf/`;
}

let dracoLoader: DRACOLoader | null = null;
let gltfLoader: GLTFLoader | null = null;

function ensureGltfLoader(): { loader: GLTFLoader; draco: DRACOLoader } {
  if (!dracoLoader) {
    dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(getDracoDecoderPath());
    dracoLoader.setWorkerLimit(Math.min(4, Math.max(1, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2)));
  }
  if (!gltfLoader) {
    gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
  }
  return { loader: gltfLoader, draco: dracoLoader };
}

/**
 * Resets the reusable GLTFLoader + DRACOLoader pair (e.g. if a decoder fetch failed
 * transiently, so DRACOLoader does not keep returning a cached rejected promise).
 */
function resetGltfLoader(): void {
  if (dracoLoader) {
    dracoLoader.dispose();
    dracoLoader = null;
  }
  gltfLoader = null;
}

/**
 * Initializes the DRACOLoader decoder path and preloads the local Draco WASM/JS
 * worker libraries before uploading or decoding compressed .glb models.
 */
export function preloadDracoDecoder(): void {
  const { draco } = ensureGltfLoader();
  draco.preload();
}

function isDecoderInitError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('draco_wasm_wrapper') ||
    lower.includes('draco_decoder') ||
    lower.includes('failed to fetch') ||
    lower.includes('http 404') ||
    lower.includes('404') ||
    lower.includes('networkerror')
  );
}

export function formatGlbParseError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('no dracoloader instance')) {
    return new Error(
      'Draco decoder was not initialized before loading this compressed .glb model. Please refresh and try again.',
    );
  }
  if (lower.includes('ext_meshopt_compression') || lower.includes('meshopt')) {
    return new Error(
      'This .glb uses Meshopt compression, which is not supported yet. Please re-export it as a standard or Draco-compressed .glb.',
    );
  }
  if (lower.includes('khr_texture_basisu') || lower.includes('ktx2') || lower.includes('no ktx2loader')) {
    return new Error(
      'This .glb uses KTX2/Basis compressed textures, which are not supported yet. Please re-export with embedded PNG, JPEG, or WebP textures.',
    );
  }
  if (isDecoderInitError(raw)) {
    return new Error(
      'Could not load the Draco decoder files (/draco/gltf/). Check your connection or reload the page and try again.',
    );
  }
  if (lower.includes('draco') || lower.includes('decode')) {
    return new Error(
      `Failed to decode Draco-compressed mesh data in this .glb file. The file may be corrupted or exported with an unsupported Draco option. (${raw})`,
    );
  }
  if (
    lower.includes('unexpected token') ||
    lower.includes('json') ||
    lower.includes('unsupported gltf') ||
    lower.includes('invalid typed array') ||
    lower.includes('rangeerror') ||
    lower.includes('offset is outside') ||
    lower.includes('unexpected end of')
  ) {
    return new Error(
      'This .glb file is corrupted or incomplete (invalid glTF 2.0 structure). Please re-export the model and try again.',
    );
  }
  return new Error(
    raw
      ? `Could not load this .glb model: ${raw}`
      : 'GLTFLoader failed to parse the .glb file. Make sure it is a valid glTF 2.0 binary model.',
  );
}

function inspectModelStats(root: THREE.Object3D, animations: THREE.AnimationClip[]): ParsedGlbStats {
  let meshCount = 0;
  let triangleCount = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      meshCount += 1;
      const geo = mesh.geometry;
      if (geo.index) {
        triangleCount += Math.floor(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangleCount += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });
  return {
    meshCount,
    triangleCount,
    animations: animations.map((c, i) => (c.name && c.name.trim() ? c.name.trim() : `Animation ${i + 1}`)),
  };
}

function disposeObjectTreeResources(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();

  const texKeys = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
    'aoMap',
    'alphaMap',
    'bumpMap',
    'displacementMap',
    'specularMap',
    'envMap',
    'lightMap',
    'clearcoatMap',
    'clearcoatNormalMap',
    'clearcoatRoughnessMap',
    'sheenColorMap',
    'sheenRoughnessMap',
  ] as const;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
        seenGeo.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of mats) {
        if (!seenMat.has(m)) {
          seenMat.add(m);
          const rec = m as unknown as Record<string, unknown>;
          for (const key of texKeys) {
            const val = rec[key];
            if (val && val instanceof THREE.Texture && !seenTex.has(val)) {
              seenTex.add(val);
              val.dispose();
            }
          }
          m.dispose();
        }
      }
    }
  });
}

function computeNormalization(root: THREE.Object3D, targetHeight: number): { baseScale: number; baseOffset: THREE.Vector3 } {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) {
    return { baseScale: 1, baseOffset: new THREE.Vector3(0, 0, 0) };
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const safeH = Math.max(size.y, 0.001);
  const safeMax = Math.max(size.x, size.y, size.z, 0.001);
  // Fit nicely so very tall or very wide models stay within camera framing
  const scale = Math.min(targetHeight / safeH, (targetHeight * 1.45) / safeMax);
  // Ground bottom-center cleanly at (0, 0, 0)
  const offset = new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale);
  return { baseScale: scale, baseOffset: offset };
}

/**
 * Parses a Blob / File once via Three.js GLTFLoader (with local DRACOLoader configured)
 * using a temporary ObjectURL (revoked immediately after parse so large GLB blobs are not leaked in RAM).
 */
export async function parseGlbBlob(
  blob: Blob,
  onProgress?: (pct: number, stage: string) => void,
): Promise<{ gltf: GLTF; stats: ParsedGlbStats }> {
  const { loader } = ensureGltfLoader();
  const url = URL.createObjectURL(blob);
  try {
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.load(
        url,
        (result) => resolve(result),
        (xhr) => {
          if (xhr.total > 0) {
            const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
            onProgress?.(pct, `Reading 3D model data (${pct}%)...`);
          }
        },
        (err) => {
          const msg = err instanceof Error ? err.message : String(err ?? '');
          if (isDecoderInitError(msg)) {
            resetGltfLoader();
          }
          reject(formatGlbParseError(err));
        },
      );
    });

    // Preserve all original embedded materials, textures, colors, skeletons, and animations;
    // only ensure crisp shadows & default envMapIntensity if omitted.
    gltf.scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          if ('envMapIntensity' in m) {
            const std = m as THREE.MeshStandardMaterial;
            if (std.envMapIntensity === undefined) std.envMapIntensity = 1.0;
          }
        }
      }
    });

    const stats = inspectModelStats(gltf.scene, gltf.animations);
    if (stats.meshCount === 0) {
      disposeObjectTreeResources(gltf.scene);
      throw new Error(
        'This .glb file contains no 3D meshes to display. Please export a model with mesh geometry.',
      );
    }
    return { gltf, stats };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Evicts any cached GPU assets for a slot immediately (e.g. on Replace or Remove).
 * If a mounted view still references the old entry, marks it detached and disposes when released.
 */
const retiredEntries: LoadedGlbEntry[] = [];

export function evictCustomGlb(slot: CustomGlbSlot): void {
  inFlight.delete(slot);
  const existing = cache.get(slot);
  if (!existing) return;
  cache.delete(slot);
  if (existing.refCount <= 0) {
    disposeObjectTreeResources(existing.gltf.scene);
  } else {
    retiredEntries.push(existing);
  }
}

function flushRetired(): void {
  for (let i = retiredEntries.length - 1; i >= 0; i--) {
    const entry = retiredEntries[i];
    if (entry.refCount <= 0) {
      disposeObjectTreeResources(entry.gltf.scene);
      retiredEntries.splice(i, 1);
    }
  }
}

export async function loadCustomGlbEntry(
  slot: CustomGlbSlot,
  onProgress?: (pct: number, stage: string) => void,
): Promise<LoadedGlbEntry | null> {
  const meta = await getCustomGlbMeta(slot);
  if (!meta) {
    evictCustomGlb(slot);
    return null;
  }

  const cached = cache.get(slot);
  if (cached && cached.meta.updatedAt === meta.updatedAt) {
    // Refresh metadata (animation selection / transforms) without re-parsing binary GLB
    cached.meta = meta;
    return cached;
  }

  const flying = inFlight.get(slot);
  if (flying && flying.updatedAt === meta.updatedAt) {
    return flying.promise;
  }

  const promise = (async (): Promise<LoadedGlbEntry | null> => {
    try {
      onProgress?.(10, 'Loading stored model...');
      const blob = await getCustomGlbBlob(slot);
      if (!blob) return null;
      const { gltf, stats } = await parseGlbBlob(blob, onProgress);

      // Re-check meta in case user replaced/removed while parsing
      const latestMeta = await getCustomGlbMeta(slot);
      if (!latestMeta || latestMeta.updatedAt !== meta.updatedAt) {
        disposeObjectTreeResources(gltf.scene);
        return null;
      }

      const norm = computeNormalization(gltf.scene, 1.0);
      const entry: LoadedGlbEntry = {
        slot,
        meta: latestMeta,
        gltf,
        stats,
        baseScale: norm.baseScale,
        baseOffset: norm.baseOffset,
        refCount: 0,
      };
      evictCustomGlb(slot);
      cache.set(slot, entry);
      onProgress?.(100, 'Ready');
      return entry;
    } finally {
      if (inFlight.get(slot)?.updatedAt === meta.updatedAt) {
        inFlight.delete(slot);
      }
    }
  })();

  inFlight.set(slot, { updatedAt: meta.updatedAt, promise });
  return promise;
}

/**
 * Acquires a mounted, independently animated instance of the user's custom GLB model.
 * Shares GPU geometries & textures with the slot cache to avoid duplicating huge GLB files in RAM.
 */
export async function acquireMountedCustomGlb(
  slot: CustomGlbSlot,
  targetHeight: number,
  enableShadows: boolean,
  onProgress?: (pct: number, stage: string) => void,
  isLowPower = false,
): Promise<MountedCustomGlb | null> {
  const entry = await loadCustomGlbEntry(slot, onProgress);
  if (!entry) return null;

  entry.refCount += 1;

  // Use SkeletonUtils.clone so skeletal rigs / SkinnedMesh bones bind cleanly to the clone!
  const cloned = SkeletonUtils.clone(entry.gltf.scene);
  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = enableShadows;
      mesh.receiveShadow = enableShadows;
    }
  });

  // Normalize group fits exactly `targetHeight` tall with bottom-center at (0, 0, 0)
  const normGroup = new THREE.Group();
  normGroup.scale.setScalar(entry.baseScale * targetHeight);
  normGroup.position.copy(entry.baseOffset).multiplyScalar(targetHeight);
  normGroup.add(cloned);

  const root = new THREE.Group();
  root.name = `CustomGLB_${slot}`;
  root.add(normGroup);

  // Inspect existing rig non-destructively (zero geometry distortion on unrigged Tung Tung & Bobo!)
  const rig = bindCharacterRig(cloned, entry.gltf.animations, slot);

  // Attach non-destructive GPU vertex-shader wing flapper for Bobo when no named wing bones exist
  // (uses strict torso-frame, mesh-island, symmetry, and limb-bone exclusion so arms/hands NEVER move with wings!)
  const wingShader: FairyWingShaderHandle | null =
    slot === 'bobo' && rig.usesWingShader
      ? attachFairyWingShader(cloned, rig.bounds, rig.wingBackSign, rig)
      : null;

  // Atmospheric magic VFX host scaled cleanly around character height
  const sparkleHost = new THREE.Group();
  sparkleHost.scale.setScalar(targetHeight);
  root.add(sparkleHost);

  // Animations (preserves all original skeletal & morph clips!)
  const animations = entry.gltf.animations;
  const mixer = animations.length > 0 ? new THREE.AnimationMixer(cloned) : null;
  let currentAction: THREE.AnimationAction | null = null;
  let activeClipName: string | null = null;
  let paused = false;

  const findClip = (name: string | null): THREE.AnimationClip | null => {
    if (animations.length === 0) return null;
    if (!name) return animations[0];
    const idx = entry.stats.animations.indexOf(name);
    if (idx >= 0) return animations[idx];
    return THREE.AnimationClip.findByName(animations, name) ?? animations[0];
  };

  const playClipInstance = (clip: THREE.AnimationClip, fadeSec = 0.28) => {
    if (!mixer) return;
    const nextAction = mixer.clipAction(clip);
    nextAction.reset();
    nextAction.paused = paused;
    nextAction.setEffectiveWeight(1);
    nextAction.setEffectiveTimeScale(1);
    nextAction.play();
    if (currentAction && currentAction !== nextAction) {
      currentAction.crossFadeTo(nextAction, fadeSec, false);
    }
    currentAction = nextAction;
    activeClipName = clip.name?.trim() || entry.stats.animations[animations.indexOf(clip)] || null;
  };

  const playAnimation = (name: string | null, fadeSec = 0.25) => {
    const clip = findClip(name);
    if (clip) playClipInstance(clip, fadeSec);
  };

  if (animations.length > 0) {
    playAnimation(entry.meta.selectedAnimation ?? entry.stats.animations[0] ?? null, 0.01);
  }

  // Attach full character animation state machine (continuous wing flap, magic VFX, blink, expressions, seamless idle)
  const animator = createCharacterAnimator(
    rig,
    mixer,
    animations,
    sparkleHost,
    (matchedClip) => {
      if (matchedClip) playClipInstance(matchedClip, 0.28);
    },
    { wingShader, isLowPower },
  );

  const applyTransform = (t: CustomGlbTransform) => {
    root.scale.setScalar(THREE.MathUtils.clamp(t.scale, 0.1, 5));
    root.rotation.set(
      THREE.MathUtils.degToRad(t.rotX),
      THREE.MathUtils.degToRad(t.rotY),
      THREE.MathUtils.degToRad(t.rotZ),
    );
    root.position.set(t.posX, t.posY, t.posZ);
  };
  applyTransform(entry.meta.transform);

  const setPaused = (p: boolean) => {
    paused = p;
    if (currentAction) currentAction.paused = p;
  };

  const update = (dt: number) => {
    if (!paused) {
      if (mixer) mixer.update(dt);
      animator.update(dt);
    }
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    animator.dispose();
    wingShader?.dispose();
    if (mixer) {
      mixer.stopAllAction();
      mixer.uncacheRoot(cloned);
    }
    for (const sk of rig.createdSkeletons) sk.dispose();
    for (const geo of rig.createdGeometries) geo.dispose();
    entry.refCount = Math.max(0, entry.refCount - 1);
    flushRetired();
  };

  return {
    root,
    model: cloned,
    mixer,
    animations,
    get activeClipName() {
      return activeClipName;
    },
    rigReport: rig.report,
    stats: entry.stats,
    meta: entry.meta,
    playAnimation,
    setAnimState: (st, opts) => animator.setState(st, opts),
    getAnimState: () => animator.getState(),
    setLookTarget: (pos) => animator.setLookTarget(pos),
    setPaused,
    applyTransform,
    update,
    dispose,
  };
}

/**
 * Seeds a freshly validated & persisted GLTF directly into the slot cache so
 * large 100–512 MB files do not need to be parsed a second time for preview or Main Menu.
 */
export function seedCustomGlbEntry(
  slot: CustomGlbSlot,
  meta: CustomGlbMeta,
  gltf: GLTF,
  stats: ParsedGlbStats,
): void {
  const norm = computeNormalization(gltf.scene, 1.0);
  evictCustomGlb(slot);
  cache.set(slot, {
    slot,
    meta,
    gltf,
    stats,
    baseScale: norm.baseScale,
    baseOffset: norm.baseOffset,
    refCount: 0,
  });
}

/**
 * Releases cached GLB entry immediately when no longer needed (e.g. cleanup helper).
 */
export function disposeAllCustomGlbCaches(): void {
  for (const slot of Array.from(cache.keys())) {
    evictCustomGlb(slot);
  }
  flushRetired();
}
