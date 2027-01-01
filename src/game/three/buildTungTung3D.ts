import * as THREE from 'three';
import { createSahurSashTexture, createTeakWoodTextures } from './proceduralTextures.ts';

export interface TungTung3DHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, boboWorldPos: THREE.Vector3) => void;
  dispose: () => void;
}

const _lookDelta = new THREE.Vector3();
const _faceWorld = new THREE.Vector3();

/**
 * Builds a complete, premium stylized 3D model of the original CLASSIC TUNG TUNG
 * (Sahur Drum Legend) grounded flush at y = 0:
 * - Sculpted LatheGeometry carved-teak cylindrical drum-log torso with hollow walnut top rim
 * - Procedural teak wood albedo, bump & roughness PBR maps + subtle clearcoat finish
 * - Carved walnut horizontal drum hoops with antique-brass rivets
 * - Woven crimson-gold Sahur waist sash, brass medallion & gently fluttering cloth tails
 * - Expressive big blinking eyes, heavy sculpted slanted brows & wide mischievous grin with teeth
 * - Articulated wooden arms, brass wrist bangles, chunky sculpted hands with fingers/thumbs
 * - Tapered wooden legs & multi-part crimson-gold strapped leather Sahur sandals
 * - Heavy carved wooden Sahur drum-club bat with woven red grip & riveted brass rings
 */
export function buildTungTung3D(maxAnisotropy: number, isLowPower = false): TungTung3DHandle {
  const group = new THREE.Group();
  group.name = 'TungTung3DHero';

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Procedural PBR textures
  const bodyWoodTex = createTeakWoodTextures(maxAnisotropy, 108);
  const clubWoodTex = createTeakWoodTextures(maxAnisotropy, 319);
  const sashTex = track(createSahurSashTexture(maxAnisotropy));
  track(bodyWoodTex.map);
  track(bodyWoodTex.bumpMap);
  track(bodyWoodTex.roughnessMap);
  track(clubWoodTex.map);
  track(clubWoodTex.bumpMap);
  track(clubWoodTex.roughnessMap);

  // Materials with deliberate roughness/metalness contrast (>= 0.25 between adjacent parts)
  const teakMat = track(
    new THREE.MeshPhysicalMaterial({
      map: bodyWoodTex.map,
      bumpMap: bodyWoodTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: bodyWoodTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.22,
      clearcoatRoughness: 0.36,
    }),
  );

  const limbTeakMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa26029,
      map: clubWoodTex.map,
      bumpMap: clubWoodTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.66,
      metalness: 0.03,
      clearcoat: 0.14,
    }),
  );

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b1e0d,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );

  const drumHollowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b2812,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf0b438,
      roughness: 0.24,
      metalness: 0.92,
      emissive: new THREE.Color(0x6e4406),
      emissiveIntensity: 0.14,
    }),
  );

  const sashMat = track(
    new THREE.MeshPhysicalMaterial({
      map: sashTex,
      roughness: 0.82,
      metalness: 0.04,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xff9f9f),
      sheenRoughness: 0.68,
      side: THREE.DoubleSide,
    }),
  );

  const leatherDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2d170b,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  const crimsonStrapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.75,
      metalness: 0.05,
    }),
  );

  const scleraMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefbe8,
      roughness: 0.22,
      metalness: 0.0,
    }),
  );

  const pupilMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1220,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
    }),
  );

  const irisRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4a2914,
      roughness: 0.35,
    }),
  );

  const mouthCavityMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c1111,
      roughness: 0.8,
    }),
  );

  const teethMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfdf7d9,
      roughness: 0.28,
      metalness: 0.0,
    }),
  );

  const catchlightMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    }),
  );

  const clubWoodMat = track(
    new THREE.MeshPhysicalMaterial({
      map: clubWoodTex.map,
      bumpMap: clubWoodTex.bumpMap,
      bumpScale: 0.025,
      roughnessMap: clubWoodTex.roughnessMap,
      roughness: 0.56,
      metalness: 0.05,
      clearcoat: 0.28,
      clearcoatRoughness: 0.3,
    }),
  );

  // ---------------- LEGS & WOVEN SAHUR SANDALS (FLUSH AT Y = 0) ----------------
  const legsGroup = new THREE.Group();
  group.add(legsGroup);

  const buildLegAndSandal = (side: -1 | 1, stanceYaw: number, zOff: number) => {
    const legRoot = new THREE.Group();
    legRoot.position.set(side * 0.22, 0, zOff);
    legRoot.rotation.y = stanceYaw;

    // Multi-part Sahur sandal sole resting flush at y = 0
    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.115, -0.14);
    soleShape.quadraticCurveTo(-0.13, 0.08, -0.09, 0.21);
    soleShape.quadraticCurveTo(0, 0.26, 0.09, 0.21);
    soleShape.quadraticCurveTo(0.13, 0.08, 0.115, -0.14);
    soleShape.quadraticCurveTo(0, -0.18, -0.115, -0.14);

    const soleGeo = track(
      new THREE.ExtrudeGeometry(soleShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      }),
    );
    soleGeo.rotateX(Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, leatherDarkMat);
    sole.position.set(0, 0.067, 0.04); // Bottom sits accurately at y=0
    sole.castShadow = !isLowPower;
    sole.receiveShadow = true;
    legRoot.add(sole);

    // Carved foot base resting inside sandal
    const footGeo = track(new THREE.CapsuleGeometry(0.082, 0.12, 8, 14));
    const foot = new THREE.Mesh(footGeo, limbTeakMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.0, 1.0, 0.68);
    foot.position.set(0, 0.11, 0.08);
    foot.castShadow = !isLowPower;
    legRoot.add(foot);

    // Woven crimson cross-straps with antique gold edge trim
    const strapGeo = track(new THREE.TorusGeometry(0.105, 0.02, 8, 18, Math.PI));
    const strap1 = new THREE.Mesh(strapGeo, crimsonStrapMat);
    strap1.position.set(0, 0.095, 0.12);
    strap1.rotation.z = 0.06;
    strap1.rotation.y = 0.35;
    legRoot.add(strap1);

    const strap2 = new THREE.Mesh(strapGeo, crimsonStrapMat);
    strap2.position.set(0, 0.095, 0.12);
    strap2.rotation.y = -0.35;
    legRoot.add(strap2);

    const goldAnkleStrap = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.088, 0.013, 8, 18)),
      brassMat,
    );
    goldAnkleStrap.rotation.x = Math.PI / 2;
    goldAnkleStrap.position.set(0, 0.165, 0);
    legRoot.add(goldAnkleStrap);

    // Sturdy tapered carved-wood leg extending up into drum body
    const legGeo = track(new THREE.CylinderGeometry(0.095, 0.078, 0.48, 16));
    const leg = new THREE.Mesh(legGeo, limbTeakMat);
    leg.position.set(0, 0.36, 0);
    leg.castShadow = !isLowPower;
    leg.receiveShadow = true;
    legRoot.add(leg);

    // Subtle knee ring carving
    const kneeBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.088, 0.011, 6, 16)), walnutMat);
    kneeBand.rotation.x = Math.PI / 2;
    kneeBand.position.set(0, 0.35, 0);
    legRoot.add(kneeBand);

    legsGroup.add(legRoot);
    return legRoot;
  };

  buildLegAndSandal(-1, -0.22, -0.02);
  buildLegAndSandal(1, 0.18, 0.03);

  // ---------------- UPPER BODY / BREATHING TORSO ROOT ----------------
  const torsoRoot = new THREE.Group();
  torsoRoot.position.set(0, 0.52, 0);
  group.add(torsoRoot);

  // Sculpted LatheGeometry Sahur drum-log silhouette (subtle organic barrel swell + chamfered rims)
  const drumProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.39, 0.06),
    new THREE.Vector2(0.415, 0.22),
    new THREE.Vector2(0.432, 0.58),
    new THREE.Vector2(0.438, 0.96),
    new THREE.Vector2(0.422, 1.32),
    new THREE.Vector2(0.398, 1.44),
    new THREE.Vector2(0.36, 1.49),
    new THREE.Vector2(0.285, 1.495),
    new THREE.Vector2(0.26, 1.42),
    new THREE.Vector2(0.01, 1.41),
  ];
  const drumGeo = track(new THREE.LatheGeometry(drumProfile, 36));
  const drumMesh = new THREE.Mesh(drumGeo, teakMat);
  drumMesh.castShadow = !isLowPower;
  drumMesh.receiveShadow = true;
  torsoRoot.add(drumMesh);

  // Recessed dark-walnut hollowed top drum crown interior
  const hollowCap = new THREE.Mesh(track(new THREE.CircleGeometry(0.278, 28)), drumHollowMat);
  hollowCap.rotation.x = -Math.PI / 2;
  hollowCap.position.y = 1.425;
  torsoRoot.add(hollowCap);

  // Chamfered lighter rim highlight around crown top
  const crownRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.325, 0.022, 10, 32)), limbTeakMat);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = 1.48;
  torsoRoot.add(crownRim);

  // Carved dark-walnut horizontal drum hoops + brass studs
  const addDrumHoop = (y: number, radius: number, studCount: number) => {
    const hoop = new THREE.Mesh(track(new THREE.TorusGeometry(radius, 0.021, 10, 36)), walnutMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    torsoRoot.add(hoop);

    const studGeo = track(new THREE.SphereGeometry(0.019, 8, 8));
    for (let i = 0; i < studCount; i++) {
      const a = (i / studCount) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, brassMat);
      stud.position.set(Math.sin(a) * (radius + 0.015), y, Math.cos(a) * (radius + 0.015));
      torsoRoot.add(stud);
    }
  };
  addDrumHoop(0.11, 0.4, 10);
  addDrumHoop(1.33, 0.422, 10);

  // ---------------- WOVEN CRIMSON-GOLD SAHUR WAIST SASH ----------------
  const sashGeo = track(new THREE.CylinderGeometry(0.456, 0.45, 0.19, 36, 1, true));
  const sashBand = new THREE.Mesh(sashGeo, sashMat);
  sashBand.position.y = 0.28;
  sashBand.castShadow = !isLowPower;
  torsoRoot.add(sashBand);

  // Sculpted sash knot & brass medallion centered at waist front
  const knotRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.088, 0.026, 10, 20)), crimsonStrapMat);
  knotRing.position.set(0, 0.28, 0.458);
  torsoRoot.add(knotRing);

  const medallion = new THREE.Mesh(track(new THREE.CylinderGeometry(0.072, 0.072, 0.026, 20)), brassMat);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, 0.28, 0.478);
  torsoRoot.add(medallion);

  const medallionInner = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 16)), crimsonStrapMat);
  medallionInner.rotation.x = Math.PI / 2;
  medallionInner.position.set(0, 0.28, 0.482);
  torsoRoot.add(medallionInner);

  // Fluttering cloth sash tails trailing smoothly behind left-back side
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.32, 0.24, -0.26);
  torsoRoot.add(tailPivot);

  const makeTailRibbon = (len: number, width: number, curveX: number, curveZ: number) => {
    const geo = track(new THREE.PlaneGeometry(width, len, 4, 10));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t = 0.5 - py / len; // 0 at top -> 1 at bottom tip
      pos.setX(i, pos.getX(i) + curveX * t * t);
      pos.setZ(i, pos.getZ(i) + curveZ * t * t);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, sashMat);
    mesh.position.y = -len / 2;
    mesh.castShadow = !isLowPower;
    return mesh;
  };
  const tailA = makeTailRibbon(0.56, 0.145, -0.22, -0.18);
  const tailB = makeTailRibbon(0.42, 0.115, -0.09, -0.26);
  tailPivot.add(tailA, tailB);

  // ---------------- EXPRESSIVE CARVED FACE ----------------
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.94, 0.39);
  torsoRoot.add(faceGroup);

  const eyeSocketGeo = track(new THREE.SphereGeometry(0.112, 22, 18));
  const pupilGeo = track(new THREE.SphereGeometry(0.056, 16, 14));
  const irisRingGeo = track(new THREE.SphereGeometry(0.068, 16, 14));
  const lidGeo = track(new THREE.SphereGeometry(0.122, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const browGeo = track(new THREE.CapsuleGeometry(0.025, 0.165, 6, 12));
  const catchGeo = track(new THREE.SphereGeometry(0.017, 8, 8));

  const eyelids: THREE.Mesh[] = [];
  const pupilGroups: THREE.Group[] = [];
  const browMeshes: { mesh: THREE.Mesh; side: -1 | 1; baseRotZ: number }[] = [];

  [-1, 1].forEach((side) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.142, 0.08, 0.02);
    eyeGrp.rotation.y = side * 0.24;

    const sclera = new THREE.Mesh(eyeSocketGeo, scleraMat);
    sclera.scale.set(0.96, 1.12, 0.62);
    eyeGrp.add(sclera);

    const pGrp = new THREE.Group();
    const irisRing = new THREE.Mesh(irisRingGeo, irisRingMat);
    irisRing.position.set(0, 0, 0.052);
    irisRing.scale.set(0.95, 0.95, 0.38);
    pGrp.add(irisRing);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0, 0.064);
    pupil.scale.set(0.92, 0.96, 0.42);
    pGrp.add(pupil);

    const hi1 = new THREE.Mesh(catchGeo, catchlightMat);
    hi1.position.set(0.018, 0.026, 0.084);
    pGrp.add(hi1);

    const hi2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.009, 6, 6)), catchlightMat);
    hi2.position.set(-0.018, -0.02, 0.082);
    pGrp.add(hi2);

    eyeGrp.add(pGrp);
    pupilGroups.push(pGrp);

    // Carved-wood blinking upper eyelid
    const lid = new THREE.Mesh(lidGeo, teakMat);
    lid.scale.set(1.01, 1.13, 0.68);
    lid.rotation.x = -Math.PI * 0.56;
    eyeGrp.add(lid);
    eyelids.push(lid);

    // Signature heavy slanted carved-walnut eyebrow!
    const brow = new THREE.Mesh(browGeo, walnutMat);
    const baseRotZ = Math.PI / 2 - side * 0.26;
    brow.position.set(0, 0.145, 0.052);
    brow.rotation.z = baseRotZ;
    brow.rotation.x = 0.08;
    eyeGrp.add(brow);
    browMeshes.push({ mesh: brow, side: side as -1 | 1, baseRotZ });

    faceGroup.add(eyeGrp);
  });

  // Subtle carved wooden cheek ridge / smile dimples & cheeky wide grin with gleaming ivory teeth!
  const smileShape = new THREE.Shape();
  smileShape.moveTo(-0.185, 0.055);
  smileShape.quadraticCurveTo(0, -0.15, 0.185, 0.055);
  smileShape.quadraticCurveTo(0, -0.015, -0.185, 0.055);
  const smileCavityGeo = track(
    new THREE.ExtrudeGeometry(smileShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
    }),
  );
  smileCavityGeo.center();

  const teethShape = new THREE.Shape();
  teethShape.moveTo(-0.145, 0.04);
  teethShape.quadraticCurveTo(0, -0.055, 0.145, 0.04);
  teethShape.quadraticCurveTo(0, -0.004, -0.145, 0.04);
  const teethGeo = track(
    new THREE.ExtrudeGeometry(teethShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 1,
    }),
  );
  teethGeo.center();

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.155, 0.045);
  const cavity = new THREE.Mesh(smileCavityGeo, mouthCavityMat);
  cavity.scale.set(1, 0.92, 1);
  // Subtle curved wrap to hug drum cylinder
  const mouthCurveBend = (geo: THREE.BufferGeometry, radius: number) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setZ(i, z - (x * x) / (radius * 1.4));
    }
    geo.computeVertexNormals();
  };
  mouthCurveBend(smileCavityGeo, 0.44);
  mouthCurveBend(teethGeo, 0.44);
  const teeth = new THREE.Mesh(teethGeo, teethMat);
  teeth.position.set(0, 0.034, 0.018);
  mouthGroup.add(cavity, teeth);
  faceGroup.add(mouthGroup);

  // Sculpted wooden nose nub
  const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 12, 10)), limbTeakMat);
  nose.position.set(0, -0.045, 0.068);
  nose.scale.set(1.2, 0.85, 0.9);
  faceGroup.add(nose);

  // ---------------- ARTICULATED WOODEN ARMS, BRASS BANGLES & HANDS ----------------
  const buildHand = (parent: THREE.Group, curlGrip: boolean) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 14, 12)), limbTeakMat);
    palm.scale.set(1.0, 0.92, 1.05);
    palm.castShadow = !isLowPower;
    hand.add(palm);

    const fingerGeo = track(new THREE.CapsuleGeometry(0.02, 0.055, 5, 8));
    for (let f = 0; f < 4; f++) {
      const fg = new THREE.Mesh(fingerGeo, limbTeakMat);
      fg.position.set(-0.042 + f * 0.028, curlGrip ? -0.01 : -0.042, curlGrip ? 0.062 : 0.036);
      fg.rotation.x = curlGrip ? 1.25 : 0.35;
      hand.add(fg);
    }
    const thumb = new THREE.Mesh(fingerGeo, limbTeakMat);
    thumb.scale.setScalar(0.95);
    thumb.position.set(curlGrip ? -0.068 : 0.068, 0.015, 0.045);
    thumb.rotation.z = curlGrip ? -0.7 : 0.65;
    thumb.rotation.x = 0.55;
    hand.add(thumb);

    parent.add(hand);
    return hand;
  };

  // Left arm (relaxed confident akimbo / friendly gesture)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.42, 0.66, 0.02);
  torsoRoot.add(leftShoulder);

  const lBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.078, 12, 10)), limbTeakMat);
  leftShoulder.add(lBall);

  const armUpperGeo = track(new THREE.CapsuleGeometry(0.066, 0.2, 8, 14));
  const lUpper = new THREE.Mesh(armUpperGeo, limbTeakMat);
  lUpper.position.set(-0.085, -0.145, 0.02);
  lUpper.rotation.z = -0.5;
  lUpper.rotation.x = -0.12;
  lUpper.castShadow = !isLowPower;
  leftShoulder.add(lUpper);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(-0.175, -0.295, 0.04);
  leftShoulder.add(leftElbow);

  const lFore = new THREE.Mesh(armUpperGeo, limbTeakMat);
  lFore.scale.set(0.92, 0.88, 0.92);
  lFore.position.set(0.055, -0.1, 0.11);
  lFore.rotation.z = 0.52;
  lFore.rotation.x = -0.82;
  lFore.castShadow = !isLowPower;
  leftElbow.add(lFore);

  const lBangle = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.017, 10, 20)), brassMat);
  lBangle.position.set(0.095, -0.155, 0.175);
  lBangle.rotation.x = Math.PI / 2 - 0.8;
  lBangle.rotation.y = 0.35;
  leftElbow.add(lBangle);

  const lHand = buildHand(leftElbow, false);
  lHand.position.set(0.115, -0.185, 0.22);
  lHand.rotation.set(0.55, 0.2, 0.2);

  // Right arm (heroically holding his carved wooden Sahur drum-club bat!)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.42, 0.66, 0.04);
  torsoRoot.add(rightShoulder);

  const rBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.078, 12, 10)), limbTeakMat);
  rightShoulder.add(rBall);

  const rUpper = new THREE.Mesh(armUpperGeo, limbTeakMat);
  rUpper.position.set(0.085, -0.12, 0.08);
  rUpper.rotation.z = 0.42;
  rUpper.rotation.x = -0.58;
  rUpper.castShadow = !isLowPower;
  rightShoulder.add(rUpper);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0.165, -0.22, 0.19);
  rightShoulder.add(rightElbow);

  const rFore = new THREE.Mesh(armUpperGeo, limbTeakMat);
  rFore.scale.set(0.92, 0.9, 0.92);
  rFore.position.set(0.04, 0.06, 0.125);
  rFore.rotation.x = 1.15;
  rFore.rotation.z = -0.18;
  rFore.castShadow = !isLowPower;
  rightElbow.add(rFore);

  const rBangle = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.017, 10, 20)), brassMat);
  rBangle.position.set(0.072, 0.105, 0.22);
  rBangle.rotation.x = 0.42;
  rightElbow.add(rBangle);

  const rHand = buildHand(rightElbow, true);
  rHand.position.set(0.088, 0.125, 0.265);
  rHand.rotation.set(-0.1, 0.2, 0.28);

  // ---------------- HEROIC WOODEN SAHUR DRUM-CLUB BAT ----------------
  const batGroup = new THREE.Group();
  batGroup.position.set(0.095, 0.13, 0.265);
  // Confident heroic angle resting upward over right side
  batGroup.rotation.set(-0.42, -0.15, -0.52);
  rightElbow.add(batGroup);

  const batProfile = [
    new THREE.Vector2(0.0, -0.18),
    new THREE.Vector2(0.056, -0.175),
    new THREE.Vector2(0.046, -0.13),
    new THREE.Vector2(0.044, 0.16),
    new THREE.Vector2(0.056, 0.24),
    new THREE.Vector2(0.112, 0.56),
    new THREE.Vector2(0.138, 0.78),
    new THREE.Vector2(0.142, 0.92),
    new THREE.Vector2(0.118, 0.99),
    new THREE.Vector2(0.062, 1.035),
    new THREE.Vector2(0.0, 1.045),
  ];
  const batGeo = track(new THREE.LatheGeometry(batProfile, 26));
  const batMesh = new THREE.Mesh(batGeo, clubWoodMat);
  batMesh.castShadow = !isLowPower;
  batMesh.receiveShadow = true;
  batGroup.add(batMesh);

  // Red woven leather grip wrap
  const gripGeo = track(new THREE.CylinderGeometry(0.049, 0.048, 0.28, 18));
  const gripMesh = new THREE.Mesh(gripGeo, crimsonStrapMat);
  gripMesh.position.y = -0.02;
  batGroup.add(gripMesh);

  // Brass pommel cap
  const pommel = new THREE.Mesh(track(new THREE.SphereGeometry(0.062, 14, 12)), brassMat);
  pommel.scale.set(1, 0.65, 1);
  pommel.position.y = -0.175;
  batGroup.add(pommel);

  // Two riveted antique-brass reinforcement rings on the Sahur club head
  const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.125, 0.015, 10, 26)), brassMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.64;
  batGroup.add(ring1);

  const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.143, 0.016, 10, 26)), brassMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.84;
  batGroup.add(ring2);

  // Animation state
  let blinkTimer = 2.6;
  let blinkProgress = 0;
  let isBlinking = false;
  let headYaw = 0;
  let headPitch = 0;

  const update = (elapsed: number, dt: number, boboWorldPos: THREE.Vector3) => {
    // Natural confident breathing & subtle weight sway
    const breath = Math.sin(elapsed * 1.55);
    torsoRoot.position.y = 0.52 + breath * 0.018;
    torsoRoot.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.008);
    torsoRoot.rotation.z = Math.sin(elapsed * 0.78) * 0.022;

    // Gentle friendly glances: alternates warmly between viewer & Bobo!
    const glancePhase = Math.sin(elapsed * 0.42);
    const lookAtBobo = glancePhase > 0.35;

    faceGroup.getWorldPosition(_faceWorld);
    _lookDelta.copy(boboWorldPos).sub(_faceWorld);
    const boboYaw = THREE.MathUtils.clamp(Math.atan2(_lookDelta.x, Math.max(0.5, _lookDelta.z)), -0.26, 0.26);
    const boboPitch = THREE.MathUtils.clamp(-Math.atan2(_lookDelta.y, 1.5), -0.14, 0.14);

    const targetYaw = lookAtBobo ? boboYaw : 0.06 * Math.sin(elapsed * 0.65);
    const targetPitch = lookAtBobo ? boboPitch : 0.0;

    headYaw = THREE.MathUtils.damp(headYaw, targetYaw, 3.0, dt);
    headPitch = THREE.MathUtils.damp(headPitch, targetPitch, 3.0, dt);

    torsoRoot.rotation.y = headYaw * 0.55;
    pupilGroups.forEach((pg) => {
      pg.position.x = THREE.MathUtils.clamp(headYaw * 0.085, -0.024, 0.024);
      pg.position.y = THREE.MathUtils.clamp(-headPitch * 0.06, -0.016, 0.016);
    });

    // Subtle arm + wooden bat swagger motion
    leftShoulder.rotation.z = Math.sin(elapsed * 1.55) * 0.035;
    rightShoulder.rotation.x = Math.sin(elapsed * 1.55 + 0.4) * 0.04;
    batGroup.rotation.z = -0.52 + Math.sin(elapsed * 1.55 - 0.3) * 0.045;

    // Cloth sash tails gently rippling in the castle night breeze
    tailPivot.rotation.x = 0.2 + Math.sin(elapsed * 2.4) * 0.11;
    tailPivot.rotation.z = Math.sin(elapsed * 1.9 + 0.6) * 0.12;
    tailB.rotation.z = Math.sin(elapsed * 2.7 + 1.2) * 0.08;

    // Friendly brow & grin micro-expressions when glancing at Bobo
    const friendlyLift = lookAtBobo ? 0.018 : Math.max(0, Math.sin(elapsed * 0.9)) * 0.008;
    browMeshes.forEach(({ mesh, side, baseRotZ }) => {
      mesh.position.y = 0.145 + friendlyLift;
      mesh.rotation.z = baseRotZ + (lookAtBobo ? side * 0.08 : 0);
    });
    const grinWiden = lookAtBobo ? 0.07 : Math.max(0, Math.sin(elapsed * 0.7)) * 0.03;
    mouthGroup.scale.set(1 + grinWiden, 1 + grinWiden * 0.6, 1);

    // Natural blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0 && !isBlinking) {
      isBlinking = true;
      blinkProgress = 0;
    }
    let lidClose = 0;
    if (isBlinking) {
      blinkProgress += dt * 7.2;
      if (blinkProgress >= 2) {
        isBlinking = false;
        blinkTimer = 2.8 + (Math.sin(elapsed * 2.9) + 1) * 1.1;
        lidClose = 0;
      } else {
        lidClose = blinkProgress <= 1 ? blinkProgress : 2 - blinkProgress;
      }
    }
    eyelids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.56, 0.16, lidClose);
    });
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
