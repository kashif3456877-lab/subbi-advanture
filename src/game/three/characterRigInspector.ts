import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { CustomGlbSlot } from './customGlbStorage.ts';
import { detectFairyBackSign } from './fairyMagicSystem.ts';

export type RigStatus =
  | 'existing_rig'
  | 'multi_part'
  | 'preserved_idle'
  | 'static_pivot';

export interface MappedBones {
  root: THREE.Object3D | null;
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
  leftWings: THREE.Object3D[];
  rightWings: THREE.Object3D[];
  tails: THREE.Object3D[];
  hair: THREE.Object3D[];
  weapon: THREE.Object3D | null;
}

export interface MorphBinding {
  mesh: THREE.Mesh;
  index: number;
  name: string;
}

export interface MappedMorphs {
  blink: MorphBinding[];
  blinkLeft: MorphBinding[];
  blinkRight: MorphBinding[];
  smile: MorphBinding[];
  laugh: MorphBinding[];
  sad: MorphBinding[];
  angry: MorphBinding[];
  surprised: MorphBinding[];
  worried: MorphBinding[];
  mouthOpen: MorphBinding[];
}

export interface RigInspectionReport {
  slot: CustomGlbSlot;
  status: RigStatus;
  /** Human-readable honest label describing the exact rig detected or created. */
  statusLabel: string;
  originalBoneCount: number;
  activeBoneCount: number;
  skinnedMeshCount: number;
  meshCount: number;
  vertexCount: number;
  embeddedClips: string[];
  hasLeftWing: boolean;
  hasRightWing: boolean;
  hasWeapon: boolean;
  hasFaceMorphs: boolean;
  hasBlinkMorph: boolean;
  usesWingShader: boolean;
  wingBackSign: 1 | -1;
  mappedBoneNames: string[];
  notes: string[];
}

export interface BoundCharacterRig {
  root: THREE.Object3D;
  bones: MappedBones;
  morphs: MappedMorphs;
  restQuats: Map<THREE.Object3D, THREE.Quaternion>;
  restPositions: Map<THREE.Object3D, THREE.Vector3>;
  /** Extra Skeletons created at mount time (kept empty under non-destructive mode). */
  createdSkeletons: THREE.Skeleton[];
  /** Extra cloned geometries created at mount time (kept empty under non-destructive mode). */
  createdGeometries: THREE.BufferGeometry[];
  report: RigInspectionReport;
  /** True when the bat/weapon node was attached directly to the rightHand bone. */
  weaponAttachedToHand: boolean;
  /** True when GPU vertex-shader wing flapping should be attached for Bobo. */
  usesWingShader: boolean;
  /** Detected back direction along root Z (+1 or -1) for fairy wing hinge orientation. */
  wingBackSign: 1 | -1;
  bounds: THREE.Box3;
  height: number;
}

function emptyBones(): MappedBones {
  return {
    root: null,
    hips: null,
    spine: null,
    chest: null,
    neck: null,
    head: null,
    leftShoulder: null,
    leftUpperArm: null,
    leftForearm: null,
    leftHand: null,
    rightShoulder: null,
    rightUpperArm: null,
    rightForearm: null,
    rightHand: null,
    leftUpperLeg: null,
    leftLowerLeg: null,
    leftFoot: null,
    rightUpperLeg: null,
    rightLowerLeg: null,
    rightFoot: null,
    leftWings: [],
    rightWings: [],
    tails: [],
    hair: [],
    weapon: null,
  };
}

function emptyMorphs(): MappedMorphs {
  return {
    blink: [],
    blinkLeft: [],
    blinkRight: [],
    smile: [],
    laugh: [],
    sad: [],
    angry: [],
    surprised: [],
    worried: [],
    mouthOpen: [],
  };
}

function normName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

function sideOf(name: string): 'left' | 'right' | null {
  const n = normName(name);
  if (/(^|_)(l|left|lt)(_|$)/.test(n) || n.includes('left')) return 'left';
  if (/(^|_)(r|right|rt)(_|$)/.test(n) || n.includes('right')) return 'right';
  if (n.endsWith('_l') || n.endsWith('.l') || n.startsWith('l_')) return 'left';
  if (n.endsWith('_r') || n.endsWith('.r') || n.startsWith('r_')) return 'right';
  return null;
}

function isWeaponName(name: string): boolean {
  const n = normName(name);
  return /(bat|club|stick|weapon|mallet|hammer|mace|staff|sword|wand|paddle|drumstick|sahur)/.test(n);
}

function isNonWingLimbOrBodyName(name: string): boolean {
  const n = normName(name);
  return /(arm|forearm|elbow|hand|wrist|palm|finger|thumb|index|middle|ring|pinky|shoulder|clavicle|leg|thigh|calf|shin|knee|foot|ankle|toe|head|skull|face|eye|brow|lash|mouth|lip|jaw|nose|ear|neck|hair|bang|braid|ponytail|ahoge|torso|chest|spine|hips|pelvis|belly|waist|dress|skirt|sleeve|glove|ribbon|bow|shoe|boot|sandal|swing|sway|bat|club|weapon)/.test(
    n,
  );
}

function isWingName(name: string): boolean {
  const n = normName(name);
  if (!n || isNonWingLimbOrBodyName(n)) return false;
  return /(^|_)(wings?|fairy_?wings?|butterfly_?wings?|angel_?wings?|upper_?wing|lower_?wing|wing_?l|wing_?r|wing_?left|wing_?right|l_?wing|r_?wing|left_?wing|right_?wing|wing_?(bone|root|base|main|mid|tip|outer|inner|top|bot))(_|$|\d)/.test(
    n,
  );
}

function isDescendantOfAny(obj: THREE.Object3D, ancestors: Set<THREE.Object3D>): boolean {
  let cur = obj.parent;
  while (cur) {
    if (ancestors.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function subtreeContainsAny(root: THREE.Object3D, targets: Set<THREE.Object3D>): boolean {
  let found = false;
  root.traverse((child) => {
    if (child !== root && targets.has(child)) found = true;
  });
  return found;
}

function collectProtectedLimbNodes(bones: MappedBones, root: THREE.Object3D): Set<THREE.Object3D> {
  const protectedNodes = new Set<THREE.Object3D>();
  const seed: Array<THREE.Object3D | null> = [
    bones.head,
    bones.neck,
    bones.leftShoulder,
    bones.leftUpperArm,
    bones.leftForearm,
    bones.leftHand,
    bones.rightShoulder,
    bones.rightUpperArm,
    bones.rightForearm,
    bones.rightHand,
    bones.leftUpperLeg,
    bones.leftLowerLeg,
    bones.leftFoot,
    bones.rightUpperLeg,
    bones.rightLowerLeg,
    bones.rightFoot,
  ];
  for (const s of seed) {
    if (!s) continue;
    protectedNodes.add(s);
    // Include finger/hand/toe child bones under mapped limb nodes so none can ever be mistaken for a wing
    s.traverse((child) => {
      protectedNodes.add(child);
    });
  }
  // Also protect any node explicitly named like an arm, hand, finger, head, or hair
  root.traverse((obj) => {
    const n = normName(obj.name || '');
    if (
      n &&
      /(hand|wrist|palm|finger|thumb|forearm|elbow|upperarm|upper_arm|arm_l|arm_r|left_arm|right_arm|shoulder|clavicle|head|neck|face|eye|hair)/.test(
        n,
      ) &&
      !isWingName(obj.name || '')
    ) {
      protectedNodes.add(obj);
    }
  });
  return protectedNodes;
}

/**
 * Ensures NO wing node is an ancestor of an arm/hand/head/leg node (or child of one),
 * guaranteeing wing rotations can never drag Bobo's arms, hands, face, hair, or body.
 */
function sanitizeWingNodes(bones: MappedBones, root: THREE.Object3D): { removedCount: number } {
  const protectedNodes = collectProtectedLimbNodes(bones, root);
  let removedCount = 0;

  const filterList = (list: THREE.Object3D[]) =>
    list.filter((node) => {
      if (protectedNodes.has(node) || subtreeContainsAny(node, protectedNodes) || isDescendantOfAny(node, protectedNodes)) {
        removedCount += 1;
        return false;
      }
      return true;
    });

  bones.leftWings = filterList(bones.leftWings);
  bones.rightWings = filterList(bones.rightWings);
  return { removedCount };
}

/**
 * Inspects every SkinnedMesh on Bobo and removes any stray wing-bone influence
 * from vertices that also carry arm/hand/shoulder/head/neck/leg/foot weight.
 * Clones only the affected BufferGeometry so cached GLTF assets stay untouched.
 */
function stripWingBleedFromLimbs(
  root: THREE.Object3D,
  bones: MappedBones,
  createdGeometries: THREE.BufferGeometry[],
): number {
  const wingSet = new Set<THREE.Object3D>([...bones.leftWings, ...bones.rightWings]);
  if (wingSet.size === 0) return 0;

  const limbSet = collectProtectedLimbNodes(bones, root);
  // Also include spine/chest/hips so torso core stays rock-solid if badly weighted
  const bodyCoreSet = new Set<THREE.Object3D>([
    ...limbSet,
    ...(bones.hips ? [bones.hips] : []),
    ...(bones.spine ? [bones.spine] : []),
    ...(bones.chest ? [bones.chest] : []),
  ]);

  let fixedVertices = 0;

  root.traverse((obj) => {
    const sm = obj as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh || !sm.skeleton || !sm.geometry) return;
    const skinIdxAttr = sm.geometry.attributes.skinIndex;
    const skinWAttr = sm.geometry.attributes.skinWeight;
    if (!skinIdxAttr || !skinWAttr) return;

    const skBones = sm.skeleton.bones;
    const wingBoneIndices = new Set<number>();
    const limbBoneIndices = new Set<number>();
    const bodyCoreIndices = new Set<number>();

    for (let i = 0; i < skBones.length; i++) {
      const b = skBones[i];
      if (wingSet.has(b) || isDescendantOfAny(b, wingSet)) wingBoneIndices.add(i);
      if (limbSet.has(b) || isDescendantOfAny(b, limbSet)) limbBoneIndices.add(i);
      if (bodyCoreSet.has(b)) bodyCoreIndices.add(i);
    }
    if (wingBoneIndices.size === 0 || limbBoneIndices.size === 0) return;

    const count = skinIdxAttr.count;
    let needsClone = false;
    for (let v = 0; v < count; v++) {
      let wingW = 0;
      let limbW = 0;
      for (let k = 0; k < 4; k++) {
        const bi = skinIdxAttr.getComponent(v, k);
        const bw = skinWAttr.getComponent(v, k);
        if (bw <= 0.0001) continue;
        if (wingBoneIndices.has(bi)) wingW += bw;
        else if (limbBoneIndices.has(bi)) limbW += bw;
      }
      if (wingW > 0.001 && limbW > 0.02) {
        needsClone = true;
        break;
      }
    }
    if (!needsClone) return;

    const geo = sm.geometry.clone();
    createdGeometries.push(geo);
    const idxAttr = geo.attributes.skinIndex;
    const wAttr = geo.attributes.skinWeight;

    for (let v = 0; v < count; v++) {
      let wingW = 0;
      let limbW = 0;
      for (let k = 0; k < 4; k++) {
        const bi = idxAttr.getComponent(v, k);
        const bw = wAttr.getComponent(v, k);
        if (bw <= 0.0001) continue;
        if (wingBoneIndices.has(bi)) wingW += bw;
        else if (limbBoneIndices.has(bi)) limbW += bw;
      }
      if (wingW <= 0.001 || limbW <= 0.02) continue;

      // Strip ALL wing weight from this arm/hand/head/leg vertex & renormalize remaining weights
      let remSum = 0;
      for (let k = 0; k < 4; k++) {
        const bi = idxAttr.getComponent(v, k);
        if (wingBoneIndices.has(bi)) {
          wAttr.setComponent(v, k, 0);
        } else {
          remSum += wAttr.getComponent(v, k);
        }
      }
      if (remSum > 0.0001) {
        for (let k = 0; k < 4; k++) {
          wAttr.setComponent(v, k, wAttr.getComponent(v, k) / remSum);
        }
      } else {
        // Fallback: bind cleanly to dominant non-wing limb/body bone
        for (let k = 0; k < 4; k++) {
          const bi = idxAttr.getComponent(v, k);
          if (bodyCoreIndices.has(bi)) {
            wAttr.setComponent(v, k, 1);
            break;
          }
        }
      }
      fixedVertices += 1;
    }

    wAttr.needsUpdate = true;
    sm.geometry = geo;
  });

  return fixedVertices;
}

function assignSemanticNode(bones: MappedBones, obj: THREE.Object3D): void {
  const raw = obj.name || '';
  const n = normName(raw);
  if (!n) return;
  const side = sideOf(raw);

  // Check limbs, head, body, hair, dress BEFORE wings so no limb/hand can ever be misclassified!
  const isFinger = /(thumb|index|middle|ring|pinky|finger|metacarpal|phalanx)/.test(n);

  if (isWeaponName(raw) && !bones.weapon) {
    bones.weapon = obj;
    return;
  }

  if (/(hair|ponytail|bang|braid|ahoge)/.test(n)) {
    if (!bones.hair.includes(obj)) bones.hair.push(obj);
    return;
  }

  if (/(tail|sash|ribbon|cape|skirt)/.test(n)) {
    if (!bones.tails.includes(obj)) bones.tails.push(obj);
    return;
  }

  if (!bones.hips && /(hips|pelvis|hip|root_body)/.test(n)) {
    bones.hips = obj;
    return;
  }
  if (!bones.chest && /(chest|upper_spine|upperchest|spine2|spine_02|thorax|torso)/.test(n)) {
    bones.chest = obj;
    return;
  }
  if (!bones.spine && /(spine1|spine_01|spine|mid_body|abdomen|waist)/.test(n)) {
    bones.spine = obj;
    return;
  }
  if (!bones.neck && /neck/.test(n)) {
    bones.neck = obj;
    return;
  }
  if (!bones.head && /(head|skull|cranium)/.test(n) && !/(headtop|head_end|head_tip|head_nub)/.test(n)) {
    bones.head = obj;
    return;
  }

  if (side === 'left') {
    if (!bones.leftShoulder && /(shoulder|clavicle)/.test(n)) { bones.leftShoulder = obj; return; }
    if (
      !bones.leftUpperArm &&
      (/(upperarm|upper_arm|arm_upper|bicep)/.test(n) ||
        (/(arm)/.test(n) && !/(forearm|lowerarm|lower_arm|armature)/.test(n)))
    ) {
      bones.leftUpperArm = obj; return;
    }
    if (!bones.leftForearm && /(forearm|lowerarm|lower_arm|elbow)/.test(n)) { bones.leftForearm = obj; return; }
    if (!bones.leftHand && /(hand|wrist|palm)/.test(n) && !isFinger && !/handle/.test(n)) { bones.leftHand = obj; return; }
    if (!bones.leftUpperLeg && /(upleg|upperleg|upper_leg|thigh)/.test(n)) { bones.leftUpperLeg = obj; return; }
    if (
      !bones.leftLowerLeg &&
      (/(lowerleg|lower_leg|calf|shin|knee)/.test(n) ||
        (/leg/.test(n) && !/(upleg|upperleg|upper_leg)/.test(n)))
    ) {
      bones.leftLowerLeg = obj; return;
    }
    if (!bones.leftFoot && /(foot|ankle|shoe|sandal)/.test(n) && !/toe/.test(n)) { bones.leftFoot = obj; return; }
  } else if (side === 'right') {
    if (!bones.rightShoulder && /(shoulder|clavicle)/.test(n)) { bones.rightShoulder = obj; return; }
    if (
      !bones.rightUpperArm &&
      (/(upperarm|upper_arm|arm_upper|bicep)/.test(n) ||
        (/(arm)/.test(n) && !/(forearm|lowerarm|lower_arm|armature)/.test(n)))
    ) {
      bones.rightUpperArm = obj; return;
    }
    if (!bones.rightForearm && /(forearm|lowerarm|lower_arm|elbow)/.test(n)) { bones.rightForearm = obj; return; }
    if (!bones.rightHand && /(hand|wrist|palm)/.test(n) && !isFinger && !/handle/.test(n)) { bones.rightHand = obj; return; }
    if (!bones.rightUpperLeg && /(upleg|upperleg|upper_leg|thigh)/.test(n)) { bones.rightUpperLeg = obj; return; }
    if (
      !bones.rightLowerLeg &&
      (/(lowerleg|lower_leg|calf|shin|knee)/.test(n) ||
        (/leg/.test(n) && !/(upleg|upperleg|upper_leg)/.test(n)))
    ) {
      bones.rightLowerLeg = obj; return;
    }
    if (!bones.rightFoot && /(foot|ankle|shoe|sandal)/.test(n) && !/toe/.test(n)) { bones.rightFoot = obj; return; }
  }

  if (isWingName(raw)) {
    if (side === 'left') {
      if (!bones.leftWings.includes(obj)) bones.leftWings.push(obj);
    } else if (side === 'right') {
      if (!bones.rightWings.includes(obj)) bones.rightWings.push(obj);
    } else {
      if (obj.position.x < 0) bones.leftWings.push(obj);
      else bones.rightWings.push(obj);
    }
  }
}

function collectMorphs(root: THREE.Object3D): MappedMorphs {
  const morphs = emptyMorphs();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    for (const [rawName, index] of Object.entries(mesh.morphTargetDictionary)) {
      const n = normName(rawName);
      const binding: MorphBinding = { mesh, index, name: rawName };
      if (/(blink|eye_close|eyes_closed|eyelid)/.test(n)) {
        const s = sideOf(rawName);
        if (s === 'left') morphs.blinkLeft.push(binding);
        else if (s === 'right') morphs.blinkRight.push(binding);
        else morphs.blink.push(binding);
      } else if (/wink/.test(n)) {
        const s = sideOf(rawName);
        if (s === 'right') morphs.blinkRight.push(binding);
        else morphs.blinkLeft.push(binding);
      }
      if (/(laugh|grin|joy|chuckle)/.test(n)) morphs.laugh.push(binding);
      else if (/(smile|happy|cheer)/.test(n)) morphs.smile.push(binding);
      if (/(sad|frown|cry|tear|sorrow)/.test(n)) morphs.sad.push(binding);
      if (/(angry|mad|rage|brow_down)/.test(n)) morphs.angry.push(binding);
      if (/(surpris|shock|gasp|wide_eye|wow)/.test(n)) morphs.surprised.push(binding);
      if (/(worr|fear|scared|nervous)/.test(n)) morphs.worried.push(binding);
      if (/(mouth_open|jaw_open|talk|aa|ah|oh|vowel|viseme_aa|viseme_oh)/.test(n)) morphs.mouthOpen.push(binding);
    }
  });
  return morphs;
}

function recordRestPose(root: THREE.Object3D, bones: MappedBones): {
  restQuats: Map<THREE.Object3D, THREE.Quaternion>;
  restPositions: Map<THREE.Object3D, THREE.Vector3>;
} {
  const restQuats = new Map<THREE.Object3D, THREE.Quaternion>();
  const restPositions = new Map<THREE.Object3D, THREE.Vector3>();
  const save = (obj: THREE.Object3D | null) => {
    if (!obj) return;
    if (!restQuats.has(obj)) restQuats.set(obj, obj.quaternion.clone());
    if (!restPositions.has(obj)) restPositions.set(obj, obj.position.clone());
  };

  save(root);
  const singleKeys: (keyof MappedBones)[] = [
    'root',
    'hips',
    'spine',
    'chest',
    'neck',
    'head',
    'leftShoulder',
    'leftUpperArm',
    'leftForearm',
    'leftHand',
    'rightShoulder',
    'rightUpperArm',
    'rightForearm',
    'rightHand',
    'leftUpperLeg',
    'leftLowerLeg',
    'leftFoot',
    'rightUpperLeg',
    'rightLowerLeg',
    'rightFoot',
    'weapon',
  ];
  for (const k of singleKeys) {
    const val = bones[k];
    if (val && !Array.isArray(val)) save(val);
  }
  for (const w of bones.leftWings) save(w);
  for (const w of bones.rightWings) save(w);
  for (const t of bones.tails) save(t);
  for (const h of bones.hair) save(h);

  return { restQuats, restPositions };
}

function isDescendantOf(child: THREE.Object3D, ancestor: THREE.Object3D): boolean {
  let cur = child.parent;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

/**
 * Pure inspection of a freshly parsed raw GLTF (without mutating it) for metadata / reports.
 */
export function inspectRawGltfRig(gltf: GLTF, slot: CustomGlbSlot): RigInspectionReport {
  let boneCount = 0;
  let skinnedMeshCount = 0;
  let meshCount = 0;
  let vertexCount = 0;
  const bones = emptyBones();
  const morphs = collectMorphs(gltf.scene);

  gltf.scene.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      boneCount += 1;
    }
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      skinnedMeshCount += 1;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount += 1;
      vertexCount += mesh.geometry?.attributes.position?.count ?? 0;
    }
    assignSemanticNode(bones, obj);
  });

  if (slot === 'bobo') {
    sanitizeWingNodes(bones, gltf.scene);
  }

  const embeddedClips = gltf.animations.map((c, i) => (c.name?.trim() ? c.name.trim() : `Animation ${i + 1}`));
  const hasFaceMorphs =
    morphs.smile.length +
      morphs.laugh.length +
      morphs.sad.length +
      morphs.angry.length +
      morphs.surprised.length +
      morphs.worried.length +
      morphs.mouthOpen.length >
    0;
  const hasBlinkMorph = morphs.blink.length + morphs.blinkLeft.length + morphs.blinkRight.length > 0;
  const articulatedPartsCount =
    (bones.head ? 1 : 0) +
    (bones.chest || bones.spine ? 1 : 0) +
    (bones.leftUpperArm ? 1 : 0) +
    (bones.rightUpperArm ? 1 : 0);
  const hasMappedPart = articulatedPartsCount >= 2;

  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  const wingBackSign: 1 | -1 = slot === 'bobo' ? detectFairyBackSign(gltf.scene, bounds) : -1;
  const hasNamedWings = bones.leftWings.length > 0 || bones.rightWings.length > 0;
  const usesWingShader = slot === 'bobo' && !hasNamedWings;

  let status: RigStatus = 'preserved_idle';
  let statusLabel = 'Original GLB preserved (seamless idle animation)';
  const notes: string[] = [];

  if (skinnedMeshCount > 0 || boneCount > 0) {
    status = 'existing_rig';
    statusLabel = `Original GLB rig detected (${boneCount} bones)`;
    if (usesWingShader) {
      notes.push('No separate wing bones named — non-destructive GPU wing shader animates both wings smoothly.');
    }
  } else if (hasMappedPart && meshCount > 1) {
    status = 'multi_part';
    statusLabel = 'Multi-part mesh hierarchy (animated by node pivots)';
    if (usesWingShader) {
      notes.push('No separate wing meshes named — non-destructive GPU wing shader animates both wings smoothly.');
    }
  } else if (slot === 'bobo') {
    status = 'preserved_idle';
    statusLabel = 'Original fairy preserved (GPU wing flap + floating magic FX)';
    notes.push('Original geometry, face, and proportions are left completely intact; wings animate via non-destructive GPU shader.');
  } else {
    status = 'preserved_idle';
    statusLabel = 'Original GLB preserved (seamless breathing & weight-shift idle)';
    notes.push('No distorting auto-skinning applied so original silhouette and proportions stay 100% exact.');
  }

  const mappedBoneNames: string[] = [];
  for (const [k, v] of Object.entries(bones)) {
    if (Array.isArray(v)) {
      if (v.length > 0) mappedBoneNames.push(`${k}(${v.length})`);
    } else if (v) {
      mappedBoneNames.push(`${k}:${v.name || 'node'}`);
    }
  }

  return {
    slot,
    status,
    statusLabel,
    originalBoneCount: boneCount,
    activeBoneCount: boneCount,
    skinnedMeshCount,
    meshCount,
    vertexCount,
    embeddedClips,
    hasLeftWing: bones.leftWings.length > 0,
    hasRightWing: bones.rightWings.length > 0,
    hasWeapon: Boolean(bones.weapon),
    hasFaceMorphs,
    hasBlinkMorph,
    usesWingShader,
    wingBackSign,
    mappedBoneNames,
    notes,
  };
}

/**
 * Inspects AND binds a cloned GLB character root non-destructively:
 * - Uses existing skeleton/bones or multi-part node pivots when present.
 * - NEVER applies distorting box-based vertex skinning to unrigged meshes (guarantees
 *   Tung Tung and Bobo preserve 100% original geometry, textures, proportions, and orientation).
 * - Flags Bobo for GPU wing-shader flapping whenever no named wing bones/meshes are present.
 */
export function bindCharacterRig(
  clonedRoot: THREE.Object3D,
  animations: THREE.AnimationClip[],
  slot: CustomGlbSlot,
): BoundCharacterRig {
  clonedRoot.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(clonedRoot);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  const height = Math.max(size.y, 0.001);

  let boneCount = 0;
  let skinnedMeshCount = 0;
  let meshCount = 0;
  let vertexCount = 0;
  const bones = emptyBones();
  const morphs = collectMorphs(clonedRoot);
  const notes: string[] = [];

  clonedRoot.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) boneCount += 1;
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshCount += 1;
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount += 1;
      vertexCount += mesh.geometry?.attributes.position?.count ?? 0;
    }
    assignSemanticNode(bones, obj);
  });

  // Safety guard: ensure NO wing bone/node is attached to or contains an arm/hand/head/leg
  if (slot === 'bobo') {
    const { removedCount } = sanitizeWingNodes(bones, clonedRoot);
    if (removedCount > 0) {
      notes.push(`Ignored ${removedCount} ambiguous node(s) so arms, hands, and body stay fully separate from wings.`);
    }
  }

  const wingBackSign: 1 | -1 = slot === 'bobo' ? detectFairyBackSign(clonedRoot, bounds) : -1;
  const hasNamedWings = bones.leftWings.length > 0 || bones.rightWings.length > 0;
  const usesWingShader = slot === 'bobo' && !hasNamedWings;

  let status: RigStatus;
  let statusLabel: string;
  const activeBoneCount = boneCount;
  const createdSkeletons: THREE.Skeleton[] = [];
  const createdGeometries: THREE.BufferGeometry[] = [];
  let weaponAttachedToHand = false;

  // Strip stray wing-bone influence from any arm/hand/shoulder/head/leg vertices on cloned SkinnedMeshes
  if (slot === 'bobo' && skinnedMeshCount > 0 && hasNamedWings) {
    const fixedVerts = stripWingBleedFromLimbs(clonedRoot, bones, createdGeometries);
    if (fixedVerts > 0) {
      notes.push(`Removed stray wing-bone weight from ${fixedVerts} arm/hand/body vertices so hands stay 100% independent.`);
    }
  }

  const articulatedPartsCount =
    (bones.head ? 1 : 0) +
    (bones.chest || bones.spine ? 1 : 0) +
    (bones.leftUpperArm ? 1 : 0) +
    (bones.rightUpperArm ? 1 : 0);
  const hasMappedPart = articulatedPartsCount >= 2;

  bones.root = clonedRoot;

  if (skinnedMeshCount > 0 || boneCount > 0) {
    status = 'existing_rig';
    statusLabel = `Original GLB rig active (${boneCount} bones)`;

    // Ensure detected bat/weapon on Tung Tung stays attached to RightHand bone!
    if (slot === 'tung_tung' && bones.weapon && bones.rightHand && !isDescendantOf(bones.weapon, bones.rightHand)) {
      bones.rightHand.attach(bones.weapon);
      weaponAttachedToHand = true;
      notes.push(`Attached "${bones.weapon.name}" strictly to hand bone "${bones.rightHand.name}".`);
    } else if (slot === 'tung_tung' && bones.weapon && bones.rightHand) {
      weaponAttachedToHand = true;
    }

    if (usesWingShader) {
      notes.push('No separate wing bones named — non-destructive GPU wing shader animates both wings smoothly.');
    }
  } else if (hasMappedPart && meshCount > 1) {
    status = 'multi_part';
    statusLabel = 'Multi-part rig active (animated by mesh pivots)';
    if (slot === 'tung_tung' && bones.weapon && bones.rightHand && !isDescendantOf(bones.weapon, bones.rightHand)) {
      bones.rightHand.attach(bones.weapon);
      weaponAttachedToHand = true;
      notes.push(`Attached "${bones.weapon.name}" directly to hand node.`);
    }
    if (usesWingShader) {
      notes.push('No separate wing meshes named — non-destructive GPU wing shader animates both wings smoothly.');
    }
  } else if (slot === 'bobo') {
    status = 'preserved_idle';
    statusLabel = 'Original fairy preserved (GPU wing flap + magic FX)';
    notes.push('Original geometry, face, and proportions preserved untouched; wings animate smoothly via GPU vertex shader.');
  } else {
    status = 'preserved_idle';
    statusLabel = 'Original GLB preserved (seamless idle animation)';
    notes.push('Zero-distortion mode active: smooth grounded breathing, subtle weight shifts, and gentle head drift preserve exact proportions.');
  }

  const embeddedClips = animations.map((c, i) => (c.name?.trim() ? c.name.trim() : `Animation ${i + 1}`));
  const hasFaceMorphs =
    morphs.smile.length +
      morphs.laugh.length +
      morphs.sad.length +
      morphs.angry.length +
      morphs.surprised.length +
      morphs.worried.length +
      morphs.mouthOpen.length >
    0;
  const hasBlinkMorph = morphs.blink.length + morphs.blinkLeft.length + morphs.blinkRight.length > 0;
  if (!hasBlinkMorph) {
    notes.push('No eyelid blink morph targets detected in this GLB.');
  }

  const mappedBoneNames: string[] = [];
  for (const [k, v] of Object.entries(bones)) {
    if (Array.isArray(v)) {
      if (v.length > 0) mappedBoneNames.push(`${k}(${v.length})`);
    } else if (v && k !== 'root') {
      mappedBoneNames.push(`${k}:${v.name || 'node'}`);
    }
  }

  const { restQuats, restPositions } = recordRestPose(clonedRoot, bones);

  return {
    root: clonedRoot,
    bones,
    morphs,
    restQuats,
    restPositions,
    createdSkeletons,
    createdGeometries,
    weaponAttachedToHand,
    usesWingShader,
    wingBackSign,
    bounds,
    height,
    report: {
      slot,
      status,
      statusLabel,
      originalBoneCount: boneCount,
      activeBoneCount,
      skinnedMeshCount,
      meshCount,
      vertexCount,
      embeddedClips,
      hasLeftWing: bones.leftWings.length > 0,
      hasRightWing: bones.rightWings.length > 0,
      hasWeapon: Boolean(bones.weapon),
      hasFaceMorphs,
      hasBlinkMorph,
      usesWingShader,
      wingBackSign,
      mappedBoneNames,
      notes,
    },
  };
}
