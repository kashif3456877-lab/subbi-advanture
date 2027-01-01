import * as THREE from 'three';
import type { BoboAccessory, BoboAuraStyle, BoboWingStyle } from '../GameConfig.ts';
import {
  createFairyIrisTexture,
  createFairyWingTexture,
  WING_3D_PALETTES,
} from './proceduralTextures.ts';
import { createFairyMagicFX } from './fairyMagicSystem.ts';

export interface Bobo3DHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, lookTargetWorld: THREE.Vector3) => void;
  applyStyle: (wing: BoboWingStyle, accessory: BoboAccessory, aura: BoboAuraStyle) => void;
  dispose: () => void;
}

const AURA_COLORS: Record<BoboAuraStyle, number> = {
  cyan: 0x38bdf8,
  gold: 0xfbbf24,
  violet: 0xa855f7,
  aurora: 0x2dd4bf,
};

const _targetLocal = new THREE.Vector3();
const _headWorld = new THREE.Vector3();

/**
 * Builds a complete, adorable stylized 3D full-body fairy model for BOBO:
 * - Blue sculpted hair with curved bangs, cheek locks, sweeping ponytail & ahoge swirl
 * - Cute youthful face, rosy pink cheeks, big expressive blinking eyes & smiling mouth
 * - Translucent veined turquoise iridescent wings (4 articulated wings)
 * - Sapphire-teal fitted bodice, puffed sleeves, gold sash with star gem & layered petal skirt
 * - Articulated arms, hands, bent flying legs, gold ankle ribbons & curled fairy slippers
 * - Live customization sync for wing style, hair accessory, and aura sparkles
 */
export function buildBobo3D(maxAnisotropy: number, isLowPower = false): Bobo3DHandle {
  const group = new THREE.Group();
  group.name = 'Bobo3DFairy';

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Materials
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfde4d6,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.35,
      sheenColor: new THREE.Color(0xffd4c2),
      sheenRoughness: 0.72,
    }),
  );

  const cheekMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );

  const hairMainMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      emissive: new THREE.Color(0x0369a1),
      emissiveIntensity: 0.14,
    }),
  );

  const hairDeepMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.38,
      metalness: 0.06,
      clearcoat: 0.34,
      clearcoatRoughness: 0.35,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.12,
    }),
  );

  const hairLightMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.3,
      metalness: 0.1,
      clearcoat: 0.48,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 0.22,
    }),
  );

  const bodiceMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e7490,
      roughness: 0.36,
      metalness: 0.18,
      sheen: 0.65,
      sheenColor: new THREE.Color(0x67e8f9),
    }),
  );

  const petalOuterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      roughness: 0.3,
      metalness: 0.12,
      sheen: 0.72,
      sheenColor: new THREE.Color(0xcffafe),
      emissive: new THREE.Color(0x0891b2),
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide,
    }),
  );

  const petalInnerMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      roughness: 0.26,
      metalness: 0.16,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.26,
      side: THREE.DoubleSide,
    }),
  );

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.26,
      metalness: 0.88,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.15,
    }),
  );

  const slipperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f4c64,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );

  const gemMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    }),
  );

  const irisTex = track(createFairyIrisTexture(maxAnisotropy));
  const irisMat = track(
    new THREE.MeshBasicMaterial({
      map: irisTex,
    }),
  );
  const scleraMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefefe,
      roughness: 0.25,
      metalness: 0.0,
    }),
  );
  const lashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x101c30,
      roughness: 0.45,
      metalness: 0.05,
    }),
  );
  const mouthMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb94b66,
      roughness: 0.45,
    }),
  );

  // Body tilt & bob container
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.0;
  group.add(bodyRoot);

  // Soft atmospheric cyan rim glow emitted gently by Bobo herself
  const auraLight = new THREE.PointLight(0x67d2ef, 0.95, 4.2, 2);
  auraLight.position.set(0, 0.28, 0.22);
  bodyRoot.add(auraLight);

  // ---------------- TORSO & LAYERED PETAL FAIRY OUTFIT ----------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.22, 0);
  bodyRoot.add(torsoGroup);

  const bodiceProfile = [
    new THREE.Vector2(0.01, -0.11),
    new THREE.Vector2(0.115, -0.105),
    new THREE.Vector2(0.095, -0.02),
    new THREE.Vector2(0.118, 0.1),
    new THREE.Vector2(0.085, 0.16),
    new THREE.Vector2(0.04, 0.17),
    new THREE.Vector2(0.01, 0.17),
  ];
  const bodiceGeo = track(new THREE.LatheGeometry(bodiceProfile, 24));
  const bodice = new THREE.Mesh(bodiceGeo, bodiceMat);
  bodice.castShadow = !isLowPower;
  torsoGroup.add(bodice);

  // Luminous scalloped collar trim
  const collarGeo = track(new THREE.TorusGeometry(0.095, 0.016, 10, 24));
  const collar = new THREE.Mesh(collarGeo, petalInnerMat);
  collar.rotation.x = Math.PI / 2 - 0.12;
  collar.position.set(0, 0.135, 0.006);
  torsoGroup.add(collar);

  // Antique-gold waist belt + glowing star gem
  const beltGeo = track(new THREE.TorusGeometry(0.105, 0.017, 10, 24));
  const belt = new THREE.Mesh(beltGeo, goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, -0.068, 0);
  torsoGroup.add(belt);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 0.046 : 0.018;
    const a = (i * Math.PI) / 4;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const waistGemGeo = track(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
  );
  waistGemGeo.center();
  const waistGem = new THREE.Mesh(waistGemGeo, gemMat);
  waistGem.position.set(0, -0.068, 0.118);
  torsoGroup.add(waistGem);

  // Sculpted curved fairy petal skirt (2 overlapping tiers)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(-0.085, -0.075, -0.065, -0.2);
  petalShape.quadraticCurveTo(0, -0.32, 0, -0.33);
  petalShape.quadraticCurveTo(0, -0.32, 0.065, -0.2);
  petalShape.quadraticCurveTo(0.085, -0.075, 0, 0);
  const petalGeo = track(
    new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 1,
    }),
  );

  const skirtGroup = new THREE.Group();
  skirtGroup.position.set(0, -0.065, 0);
  torsoGroup.add(skirtGroup);

  const petals: THREE.Group[] = [];
  const outerCount = 8;
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const mesh = new THREE.Mesh(petalGeo, i % 2 === 0 ? petalOuterMat : bodiceMat);
    mesh.position.set(0, 0.015, 0.088);
    mesh.rotation.x = -0.52;
    mesh.castShadow = !isLowPower;
    pivot.add(mesh);
    skirtGroup.add(pivot);
    petals.push(pivot);
  }
  const innerCount = 6;
  for (let i = 0; i < innerCount; i++) {
    const a = (i / innerCount) * Math.PI * 2 + 0.25;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const mesh = new THREE.Mesh(petalGeo, petalInnerMat);
    mesh.scale.set(0.76, 0.72, 0.8);
    mesh.position.set(0, 0.025, 0.098);
    mesh.rotation.x = -0.68;
    pivot.add(mesh);
    skirtGroup.add(pivot);
    petals.push(pivot);
  }

  // Cute puffed sleeves
  const sleeveGeo = track(new THREE.SphereGeometry(0.058, 16, 14));
  const leftSleeve = new THREE.Mesh(sleeveGeo, hairLightMat);
  leftSleeve.position.set(-0.135, 0.115, 0);
  leftSleeve.scale.set(1.05, 0.92, 1.0);
  torsoGroup.add(leftSleeve);
  const rightSleeve = leftSleeve.clone();
  rightSleeve.position.x = 0.135;
  torsoGroup.add(rightSleeve);

  // ---------------- ARMS & CUTE HANDS ----------------
  const armGeo = track(new THREE.CapsuleGeometry(0.026, 0.11, 6, 12));
  const handGeo = track(new THREE.SphereGeometry(0.032, 12, 10));

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.145, 0.105, 0);
    const upper = new THREE.Mesh(armGeo, skinMat);
    upper.position.set(side * 0.045, -0.055, 0.02);
    upper.rotation.z = side * 0.65;
    upper.rotation.x = -0.2;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.095, -0.105, 0.035);
    const fore = new THREE.Mesh(armGeo, skinMat);
    fore.scale.set(0.88, 0.86, 0.88);
    fore.position.set(side * 0.025, -0.04, 0.035);
    fore.rotation.z = side * 0.45;
    fore.rotation.x = -0.65;
    elbow.add(fore);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(side * 0.045, -0.075, 0.072);
    elbow.add(hand);

    shoulder.add(elbow);
    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ---------------- GRACEFUL FLOATING LEGS & FAIRY SLIPPERS ----------------
  const thighGeo = track(new THREE.CapsuleGeometry(0.032, 0.115, 6, 12));
  const calfGeo = track(new THREE.CapsuleGeometry(0.025, 0.115, 6, 12));
  const ankletGeo = track(new THREE.TorusGeometry(0.03, 0.007, 8, 16));
  const slipperGeo = track(new THREE.SphereGeometry(0.038, 12, 10));
  const slipperTipGeo = track(new THREE.ConeGeometry(0.022, 0.055, 10));
  const gemTipGeo = track(new THREE.SphereGeometry(0.011, 8, 8));

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.055, -0.115, 0);

    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.set(0, -0.08, 0);
    thigh.castShadow = !isLowPower;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.155, 0.005);

    const calf = new THREE.Mesh(calfGeo, skinMat);
    calf.position.set(0, -0.078, -0.01);
    calf.rotation.x = 0.12;
    knee.add(calf);

    const anklet = new THREE.Mesh(ankletGeo, goldMat);
    anklet.rotation.x = Math.PI / 2;
    anklet.position.set(0, -0.145, -0.014);
    knee.add(anklet);

    const slipper = new THREE.Group();
    slipper.position.set(0, -0.175, 0.006);
    const shoeBase = new THREE.Mesh(slipperGeo, slipperMat);
    shoeBase.scale.set(0.85, 0.65, 1.38);
    slipper.add(shoeBase);
    const toeCurl = new THREE.Mesh(slipperTipGeo, slipperMat);
    toeCurl.position.set(0, 0.014, 0.064);
    toeCurl.rotation.x = Math.PI / 2 - 0.55;
    slipper.add(toeCurl);
    const toeGem = new THREE.Mesh(gemTipGeo, gemMat);
    toeGem.position.set(0, 0.024, 0.088);
    slipper.add(toeGem);
    knee.add(slipper);

    hip.add(knee);
    torsoGroup.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // ---------------- TRANSLUCENT IRIDESCENT FAIRY WINGS ----------------
  const wingsRoot = new THREE.Group();
  wingsRoot.position.set(0, 0.065, -0.105);
  torsoGroup.add(wingsRoot);

  const upperWingShape = new THREE.Shape();
  upperWingShape.moveTo(0, 0);
  upperWingShape.bezierCurveTo(0.12, 0.24, 0.36, 0.34, 0.54, 0.24);
  upperWingShape.bezierCurveTo(0.62, 0.14, 0.48, -0.02, 0.28, -0.06);
  upperWingShape.bezierCurveTo(0.14, -0.08, 0.04, -0.05, 0, 0);

  const createCurvedWingGeo = (isUpper: boolean, side: -1 | 1) => {
    const w = isUpper ? 0.56 : 0.38;
    const h = isUpper ? 0.44 : 0.3;
    const geo = track(new THREE.PlaneGeometry(w, h, 8, 6));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      // Shift inner hinge to x=0
      const nx = (px / w + 0.5) * w;
      const camber = Math.sin((nx / w) * Math.PI) * 0.036 + Math.sin((py / h + 0.5) * Math.PI) * 0.015;
      pos.setXYZ(i, side * nx, py + (isUpper ? 0.09 : -0.07), -camber);
    }
    geo.computeVertexNormals();
    return geo;
  };

  let upperWingTex = createFairyWingTexture('classic', true, maxAnisotropy);
  let lowerWingTex = createFairyWingTexture('classic', false, maxAnisotropy);

  const upperWingMat = track(
    new THREE.MeshPhysicalMaterial({
      map: upperWingTex,
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
      metalness: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.35,
      emissive: new THREE.Color(WING_3D_PALETTES.classic.emissive),
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const lowerWingMat = track(
    new THREE.MeshPhysicalMaterial({
      map: lowerWingTex,
      transparent: true,
      opacity: 0.86,
      roughness: 0.14,
      metalness: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      emissive: new THREE.Color(WING_3D_PALETTES.classic.emissive),
      emissiveIntensity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const wingLUpper = new THREE.Group();
  const wingRUpper = new THREE.Group();
  const wingLLower = new THREE.Group();
  const wingRLower = new THREE.Group();

  const uL = new THREE.Mesh(createCurvedWingGeo(true, -1), upperWingMat);
  uL.renderOrder = 3;
  wingLUpper.add(uL);
  wingLUpper.position.set(-0.04, 0.04, 0);
  wingLUpper.rotation.z = -0.1;

  const uR = new THREE.Mesh(createCurvedWingGeo(true, 1), upperWingMat);
  uR.renderOrder = 3;
  wingRUpper.add(uR);
  wingRUpper.position.set(0.04, 0.04, 0);
  wingRUpper.rotation.z = 0.1;

  const lL = new THREE.Mesh(createCurvedWingGeo(false, -1), lowerWingMat);
  lL.renderOrder = 2;
  wingLLower.add(lL);
  wingLLower.position.set(-0.035, -0.02, -0.012);
  wingLLower.rotation.z = 0.12;

  const lR = new THREE.Mesh(createCurvedWingGeo(false, 1), lowerWingMat);
  lR.renderOrder = 2;
  wingRLower.add(lR);
  wingRLower.position.set(0.035, -0.02, -0.012);
  wingRLower.rotation.z = -0.12;

  wingsRoot.add(wingLUpper, wingRUpper, wingLLower, wingRLower);

  // ---------------- NECK, HEAD, FACE & EXPRESSIONS ----------------
  const neckGeo = track(new THREE.CylinderGeometry(0.042, 0.048, 0.075, 14));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.185, 0);
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.365, 0.01);
  torsoGroup.add(headGroup);

  // Adorable slightly-rounded cute youthful fairy head
  const headGeo = track(new THREE.SphereGeometry(0.205, 32, 24));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(1.06, 0.96, 0.98);
  headMesh.castShadow = !isLowPower;
  headGroup.add(headMesh);

  // Soft pointed fairy ears
  const earGeo = track(new THREE.ConeGeometry(0.036, 0.105, 12));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.228, -0.005, -0.02);
    ear.rotation.z = -side * (Math.PI / 2 - 0.24);
    ear.rotation.y = side * -0.22;
    headGroup.add(ear);
  });

  // Cute little button nose
  const noseGeo = track(new THREE.SphereGeometry(0.018, 12, 10));
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -0.036, 0.198);
  nose.scale.set(1.0, 0.85, 0.85);
  headGroup.add(nose);

  // Rosy pink cheeks
  const cheekGeo = track(new THREE.SphereGeometry(0.042, 12, 10));
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(side * 0.118, -0.058, 0.162);
    cheek.scale.set(1.25, 0.72, 0.38);
    headGroup.add(cheek);
  });

  // Big expressive anime-fairy eyes with blinking eyelids
  const eyeSocketGeo = track(new THREE.SphereGeometry(0.06, 20, 16));
  const irisGeo = track(new THREE.CircleGeometry(0.05, 24));
  const lashArcGeo = track(new THREE.TorusGeometry(0.058, 0.0105, 8, 20, Math.PI * 0.88));
  const eyelidGeo = track(new THREE.SphereGeometry(0.064, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const browGeo = track(new THREE.CapsuleGeometry(0.009, 0.05, 4, 8));

  const eyelids: THREE.Mesh[] = [];
  const irisGroups: THREE.Group[] = [];

  [-1, 1].forEach((side) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.088, 0.004, 0.165);
    eyeGrp.rotation.y = side * 0.24;

    const sclera = new THREE.Mesh(eyeSocketGeo, scleraMat);
    sclera.scale.set(0.95, 1.08, 0.48);
    eyeGrp.add(sclera);

    const irisHolder = new THREE.Group();
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0, -0.002, 0.032);
    iris.scale.set(0.94, 1.06, 1);
    irisHolder.add(iris);
    eyeGrp.add(irisHolder);
    irisGroups.push(irisHolder);

    // Dark curved upper eyelashes
    const lash = new THREE.Mesh(lashArcGeo, lashMat);
    lash.position.set(0, 0.01, 0.025);
    lash.rotation.z = Math.PI * 0.06;
    eyeGrp.add(lash);

    // Smooth skin eyelid that pivots down during blinks
    const lid = new THREE.Mesh(eyelidGeo, skinMat);
    lid.scale.set(0.99, 1.06, 0.56);
    lid.rotation.x = -Math.PI * 0.56;
    eyeGrp.add(lid);
    eyelids.push(lid);

    // Delicate expressive eyebrow
    const brow = new THREE.Mesh(browGeo, hairDeepMat);
    brow.position.set(0, 0.084, 0.026);
    brow.rotation.z = Math.PI / 2 - side * 0.14;
    eyeGrp.add(brow);

    headGroup.add(eyeGrp);
  });

  // Cute sweet smiling mouth (scales gently wider during joyful moments)
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, 0.012, 0),
    new THREE.Vector3(0, -0.016, 0.012),
    new THREE.Vector3(0.042, 0.012, 0),
  ]);
  const mouthGeo = track(new THREE.TubeGeometry(smileCurve, 16, 0.0075, 8, false));
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
  mouthMesh.position.set(0, -0.095, 0.184);
  headGroup.add(mouthMesh);

  // ---------------- SCULPTED BLUE FAIRY HAIR ----------------
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  // Main hair dome wrapping back & crown
  const hairCapGeo = track(
    new THREE.SphereGeometry(0.222, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.62),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMainMat);
  hairCap.scale.set(1.06, 1.0, 1.03);
  hairCap.position.set(0, 0.02, -0.015);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = !isLowPower;
  hairGroup.add(hairCap);

  // Flowing back hair volume cascading down past shoulders
  const backHairCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, -0.14),
    new THREE.Vector3(0, -0.02, -0.22),
    new THREE.Vector3(0, -0.19, -0.21),
    new THREE.Vector3(0, -0.32, -0.15),
  ]);
  const backHairGeo = track(new THREE.TubeGeometry(backHairCurve, 14, 0.145, 14, false));
  const backHair = new THREE.Mesh(backHairGeo, hairDeepMat);
  backHair.scale.set(1.18, 1.0, 0.65);
  hairGroup.add(backHair);

  // Curved layered front bangs framing forehead
  const bangAngles = [-0.62, -0.32, -0.04, 0.24, 0.56];
  bangAngles.forEach((ang, idx) => {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(ang) * 0.11, 0.21, 0.08),
      new THREE.Vector3(Math.sin(ang) * 0.175, 0.135, 0.175),
      new THREE.Vector3(Math.sin(ang) * (idx === 2 ? 0.02 : 0.19), 0.055 + (idx === 2 ? 0.02 : 0), 0.188),
    ]);
    const bGeo = track(new THREE.TubeGeometry(bangCurve, 10, idx % 2 === 0 ? 0.044 : 0.038, 10, false));
    const bang = new THREE.Mesh(bGeo, idx % 2 === 0 ? hairLightMat : hairMainMat);
    bang.scale.set(1.1, 1.0, 0.72);
    hairGroup.add(bang);
  });

  // Wispy framing side cheek locks
  [-1, 1].forEach((side) => {
    const lockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.185, 0.09, 0.055),
      new THREE.Vector3(side * 0.228, -0.05, 0.085),
      new THREE.Vector3(side * 0.185, -0.21, 0.09),
    ]);
    const lockGeo = track(new THREE.TubeGeometry(lockCurve, 12, 0.042, 10, false));
    const lock = new THREE.Mesh(lockGeo, hairMainMat);
    hairGroup.add(lock);
  });

  // Sweeping jaunty fairy side-ponytail!
  const ponytailRoot = new THREE.Group();
  ponytailRoot.position.set(0.145, 0.145, -0.08);
  const ponyTieGeo = track(new THREE.TorusGeometry(0.046, 0.015, 10, 18));
  const ponyTie = new THREE.Mesh(ponyTieGeo, goldMat);
  ponyTie.rotation.y = Math.PI / 2;
  ponytailRoot.add(ponyTie);

  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, 0, 0),
    new THREE.Vector3(0.16, 0.08, -0.05),
    new THREE.Vector3(0.28, -0.06, -0.1),
    new THREE.Vector3(0.24, -0.24, -0.12),
    new THREE.Vector3(0.16, -0.34, -0.09),
  ]);
  const ponyGeo = track(new THREE.TubeGeometry(ponyCurve, 18, 0.068, 12, false));
  // Taper tip of ponytail gracefully
  const pPos = ponyGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const py = pPos.getY(i);
    if (py < -0.1) {
      const t = THREE.MathUtils.clamp((-py - 0.1) / 0.28, 0, 0.85);
      pPos.setX(i, pPos.getX(i) * (1 - t * 0.15) + 0.16 * (t * 0.15));
    }
  }
  ponyGeo.computeVertexNormals();
  const ponytail = new THREE.Mesh(ponyGeo, hairMainMat);
  ponytailRoot.add(ponytail);
  hairGroup.add(ponytailRoot);

  // Playful cyan ahoge hair swirl tuft on top
  const ahogeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, 0.21, 0.02),
    new THREE.Vector3(0.02, 0.31, 0.01),
    new THREE.Vector3(0.11, 0.34, 0.0),
    new THREE.Vector3(0.145, 0.28, -0.01),
  ]);
  const ahogeGeo = track(new THREE.TubeGeometry(ahogeCurve, 14, 0.018, 8, false));
  const ahoge = new THREE.Mesh(ahogeGeo, hairLightMat);
  hairGroup.add(ahoge);

  // Hair gloss band arc
  const sheenBandGeo = track(new THREE.TorusGeometry(0.185, 0.014, 8, 24, Math.PI * 0.55));
  const sheenBand = new THREE.Mesh(
    sheenBandGeo,
    track(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.42,
      }),
    ),
  );
  sheenBand.position.set(0, 0.085, 0.075);
  sheenBand.rotation.x = 0.72;
  sheenBand.rotation.z = Math.PI * 0.22;
  hairGroup.add(sheenBand);

  // ---------------- SWAPPABLE HAIR ACCESSORIES ----------------
  const accStarPin = new THREE.Group();
  const starPinMesh = new THREE.Mesh(waistGemGeo, track(goldMat.clone()));
  starPinMesh.scale.setScalar(1.35);
  starPinMesh.position.set(-0.15, 0.14, 0.155);
  starPinMesh.rotation.z = 0.28;
  starPinMesh.rotation.y = -0.5;
  const starPinCore = new THREE.Mesh(gemTipGeo, gemMat);
  starPinCore.position.set(-0.155, 0.14, 0.168);
  accStarPin.add(starPinMesh, starPinCore);

  const accMoonTiara = new THREE.Group();
  const tiaraBand = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.185, 0.012, 8, 24, Math.PI)),
    goldMat,
  );
  tiaraBand.position.set(0, 0.14, 0.04);
  tiaraBand.rotation.x = -0.35;
  const crescent = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.052, 0.014, 10, 20, Math.PI * 1.45)),
    gemMat,
  );
  crescent.position.set(0, 0.255, 0.115);
  crescent.rotation.z = 0.4;
  accMoonTiara.add(tiaraBand, crescent);

  const accFlowerCrown = new THREE.Group();
  const vine = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.195, 0.012, 8, 24, Math.PI)),
    track(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.6 })),
  );
  vine.position.set(0, 0.14, 0.03);
  vine.rotation.x = -0.35;
  accFlowerCrown.add(vine);
  const flowerColors = [0xf472b6, 0xfef08a, 0x67e8f9, 0xf9a8d4, 0xfffbeb];
  const flowerGeo = track(new THREE.SphereGeometry(0.03, 10, 8));
  flowerColors.forEach((hex, idx) => {
    const a = 0.42 + (idx / 4) * (Math.PI - 0.84);
    const f = new THREE.Mesh(
      flowerGeo,
      track(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: new THREE.Color(hex),
          emissiveIntensity: 0.28,
          roughness: 0.4,
        }),
      ),
    );
    f.position.set(Math.cos(a) * 0.195, 0.16 + Math.sin(a) * 0.08, 0.08 + Math.sin(a) * 0.09);
    accFlowerCrown.add(f);
  });

  const accCrystalBow = new THREE.Group();
  const bowL = new THREE.Mesh(track(new THREE.ConeGeometry(0.048, 0.12, 4)), gemMat);
  bowL.position.set(0.085, 0.22, 0.11);
  bowL.rotation.z = Math.PI / 2 - 0.2;
  const bowR = bowL.clone();
  bowR.position.x = 0.19;
  bowR.rotation.z = -(Math.PI / 2 + 0.2);
  const bowKnot = new THREE.Mesh(track(new THREE.SphereGeometry(0.025, 10, 10)), goldMat);
  bowKnot.position.set(0.138, 0.215, 0.122);
  accCrystalBow.add(bowL, bowR, bowKnot);

  hairGroup.add(accStarPin, accMoonTiara, accFlowerCrown, accCrystalBow);

  // ---------------- ATMOSPHERIC DARK-FANTASY FAIRY MAGIC FX ----------------
  const fxHost = new THREE.Group();
  fxHost.position.set(0, -0.34, -0.02);
  bodyRoot.add(fxHost);
  const fairyFX = createFairyMagicFX(fxHost, 1.08, -1, isLowPower);

  // Live style application
  let currentWing: BoboWingStyle = 'classic';
  const applyStyle = (wing: BoboWingStyle, accessory: BoboAccessory, aura: BoboAuraStyle) => {
    if (wing !== currentWing) {
      currentWing = wing;
      const prevU = upperWingTex;
      const prevL = lowerWingTex;
      upperWingTex = createFairyWingTexture(wing, true, maxAnisotropy);
      lowerWingTex = createFairyWingTexture(wing, false, maxAnisotropy);
      upperWingMat.map = upperWingTex;
      lowerWingMat.map = lowerWingTex;
      const pal = WING_3D_PALETTES[wing];
      upperWingMat.emissive.set(pal.emissive);
      lowerWingMat.emissive.set(pal.emissive);
      upperWingMat.needsUpdate = true;
      lowerWingMat.needsUpdate = true;
      prevU.dispose();
      prevL.dispose();
    }
    accStarPin.visible = accessory === 'star_pin';
    accMoonTiara.visible = accessory === 'moon_tiara';
    accFlowerCrown.visible = accessory === 'flower_crown';
    accCrystalBow.visible = accessory === 'crystal_bow';

    const auraColor = AURA_COLORS[aura] ?? AURA_COLORS.cyan;
    auraLight.color.setHex(auraColor);
  };
  applyStyle('classic', 'star_pin', 'cyan');

  // Animation state
  let blinkTimer = 1.8;
  let blinkProgress = 0; // 0 = open, 1 = closed
  let isBlinking = false;
  let headYaw = 0;
  let headPitch = 0;
  let wingPhase = 0;

  const update = (elapsed: number, dt: number, lookTargetWorld: THREE.Vector3) => {
    // Graceful gentle figure-8 hovering & subtle fairy banking
    const hoverY = Math.sin(elapsed * 1.95) * 0.08 + Math.sin(elapsed * 3.9) * 0.014;
    const hoverX = Math.sin(elapsed * 1.05) * 0.042;
    bodyRoot.position.y = hoverY;
    bodyRoot.position.x = hoverX;
    bodyRoot.rotation.z = Math.sin(elapsed * 1.05 + 0.5) * 0.055;
    bodyRoot.rotation.x = Math.sin(elapsed * 1.55) * 0.032;

    // Continuous smooth dual-pair wing fluttering with subtle natural cadence ebb/flow (no jumps!)
    const cadenceMod = 0.9 + 0.16 * Math.sin(elapsed * 0.85) + 0.08 * Math.sin(elapsed * 1.8 + 0.9);
    wingPhase += dt * 11.2 * cadenceMod;
    const flapBase = Math.sin(wingPhase) * 0.9 + Math.sin(wingPhase * 2 - 0.5) * 0.1;
    const flapLag = Math.sin(wingPhase - 0.55) * 0.9 + Math.sin(wingPhase * 2 - 1.0) * 0.1;
    wingLUpper.rotation.y = -0.36 - flapBase * 0.38;
    wingRUpper.rotation.y = 0.36 + flapBase * 0.38;
    wingLLower.rotation.y = -0.3 - flapLag * 0.32;
    wingRLower.rotation.y = 0.3 + flapLag * 0.32;
    // Soft wing emissive breath synced with flap beat
    const wingPulse = 0.5 + 0.5 * flapBase;
    upperWingMat.emissiveIntensity = 0.44 + wingPulse * 0.24;
    lowerWingMat.emissiveIntensity = 0.38 + wingPulse * 0.2;

    // Subtle skirt petal float breeze
    for (let i = 0; i < petals.length; i++) {
      petals[i].rotation.x = Math.sin(elapsed * 3.1 + i * 0.8) * 0.045;
    }

    // Ponytail soft follow-sway
    ponytailRoot.rotation.z = Math.sin(elapsed * 2.2 - 0.6) * 0.095;
    ponytailRoot.rotation.y = Math.sin(elapsed * 1.5) * 0.08;

    // Cute gentle arm gestures & floating bent legs
    leftArm.shoulder.rotation.z = Math.sin(elapsed * 1.8) * 0.12 - 0.08;
    leftArm.elbow.rotation.z = Math.sin(elapsed * 2.2) * 0.08;
    rightArm.shoulder.rotation.z = -Math.sin(elapsed * 1.8 + 0.7) * 0.12 + 0.22;
    rightArm.shoulder.rotation.x = -0.18 + Math.sin(elapsed * 1.6) * 0.1;

    leftLeg.hip.rotation.x = 0.22 + Math.sin(elapsed * 2.0) * 0.1;
    leftLeg.knee.rotation.x = 0.36 + Math.sin(elapsed * 2.0 - 0.5) * 0.14;
    rightLeg.hip.rotation.x = -0.04 + Math.sin(elapsed * 2.0 + Math.PI) * 0.1;
    rightLeg.knee.rotation.x = 0.26 + Math.sin(elapsed * 2.0 + Math.PI - 0.5) * 0.12;

    // Warm friendly head & eye tracking toward Tung Tung / player
    headGroup.getWorldPosition(_headWorld);
    _targetLocal.copy(lookTargetWorld).sub(_headWorld);
    const desiredYaw = THREE.MathUtils.clamp(Math.atan2(_targetLocal.x, _targetLocal.z), -0.52, 0.52);
    const desiredPitch = THREE.MathUtils.clamp(-Math.atan2(_targetLocal.y, Math.hypot(_targetLocal.x, _targetLocal.z)), -0.22, 0.22);

    headYaw = THREE.MathUtils.damp(headYaw, desiredYaw, 4.2, dt);
    headPitch = THREE.MathUtils.damp(headPitch, desiredPitch, 4.2, dt);
    headGroup.rotation.y = headYaw;
    headGroup.rotation.x = headPitch + Math.sin(elapsed * 1.3) * 0.03;

    // Subtle iris eye dart
    irisGroups.forEach((ig) => {
      ig.position.x = THREE.MathUtils.clamp(desiredYaw * 0.018, -0.01, 0.01);
      ig.position.y = THREE.MathUtils.clamp(-desiredPitch * 0.012, -0.006, 0.006);
    });

    // Natural blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0 && !isBlinking) {
      isBlinking = true;
      blinkProgress = 0;
    }
    let lidClose = 0;
    if (isBlinking) {
      blinkProgress += dt * 7.5;
      if (blinkProgress >= 2) {
        isBlinking = false;
        blinkTimer = 2.4 + Math.sin(elapsed * 3.7) * 0.9 + 0.9;
        lidClose = 0;
      } else {
        lidClose = blinkProgress <= 1 ? blinkProgress : 2 - blinkProgress;
      }
    }
    eyelids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.56, 0.14, lidClose);
    });

    // Occasional extra-happy wider smile
    const smileBoost = Math.max(0, Math.sin(elapsed * 0.78)) * 0.24;
    mouthMesh.scale.set(1 + smileBoost, 1 + smileBoost * 0.9, 1);

    // Subtle aura breathing
    auraLight.intensity = 0.78 + Math.sin(elapsed * 2.1) * 0.18 + wingPulse * 0.14;

    // Atmospheric dark-fantasy aura, wing halos, twinkling stars, fairy dust & fading trail
    fairyFX.update(elapsed, dt, 0.92, flapBase);
  };

  const dispose = () => {
    fairyFX.dispose();
    upperWingTex.dispose();
    lowerWingTex.dispose();
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, applyStyle, dispose };
}
