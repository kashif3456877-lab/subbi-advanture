import * as THREE from 'three';
import {
  createCastleStoneTextures,
  createMoonbeamTexture,
  createMoonTexture,
  createSoftGlowTexture,
} from './proceduralTextures.ts';

export interface CastleEnvironmentHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Builds a cinematic, atmospheric dark-fantasy moonlit castle environment:
 * - Curved mossy ancient stone terrace balcony where Tung Tung stands flush at y = 0
 * - Carved balustrade parapet & 2 warm flickering stone braziers framing the vista
 * - Dramatic multi-tower Gothic castle rising from the misty valley with warm glowing arched windows
 * - Natural mountain ridge perimeter & instanced dark pine silhouettes fading into FogExp2
 * - Cratered full moon, soft halo, rotating volumetric moonbeam shafts, low mist banks & fireflies
 */
export function buildCastleEnvironment(
  maxAnisotropy: number,
  isLowPower = false,
): CastleEnvironmentHandle {
  const group = new THREE.Group();
  group.name = 'DarkFantasyCastleEnvironment';

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Stone textures
  const terraceTex = createCastleStoneTextures(maxAnisotropy, 3, 3);
  const castleTex = createCastleStoneTextures(maxAnisotropy, 2, 4);
  track(terraceTex.map);
  track(terraceTex.bumpMap);
  track(castleTex.map);
  track(castleTex.bumpMap);

  const terraceFloorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b5362,
      map: terraceTex.map,
      bumpMap: terraceTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.08,
    }),
  );

  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x263847,
      map: castleTex.map,
      bumpMap: castleTex.bumpMap,
      bumpScale: 0.035,
      roughness: 0.9,
      metalness: 0.06,
    }),
  );

  const castleBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x162533,
      map: castleTex.map,
      bumpMap: castleTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.92,
      metalness: 0.05,
    }),
  );

  const slateRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0e1d2b,
      roughness: 0.72,
      metalness: 0.16,
    }),
  );

  const glowingWindowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf7be63,
    }),
  );

  const glowingCyanWindowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
    }),
  );

  const ironMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d232b,
      roughness: 0.42,
      metalness: 0.86,
    }),
  );

  const mountainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b1622,
      roughness: 0.96,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const treeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0c2128,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );

  // ---------------- ANCIENT STONE TERRACE OVERLOOK (TOP AT Y = 0) ----------------
  const terraceGeo = track(new THREE.CylinderGeometry(5.6, 5.2, 2.6, 40));
  const terrace = new THREE.Mesh(terraceGeo, terraceFloorMat);
  terrace.position.set(0.6, -1.3, -0.4);
  terrace.receiveShadow = true;
  group.add(terrace);

  // Raised stone outer lip ring around terrace
  const lipGeo = track(new THREE.TorusGeometry(5.52, 0.18, 12, 44));
  const lip = new THREE.Mesh(lipGeo, stoneMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.set(0.6, -0.06, -0.4);
  lip.receiveShadow = true;
  group.add(lip);

  // Inner carved arcane compass ring flush slightly above y = 0.008 (polygonOffset to prevent Z-fighting)
  const runeRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: new THREE.Color(0x0d9488),
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.4,
      transparent: true,
      opacity: 0.38,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const runeRing = new THREE.Mesh(track(new THREE.RingGeometry(1.18, 1.24, 48)), runeRingMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.set(1.25, 0.008, 0.15);
  group.add(runeRing);

  // Back curved balustrade pillars (framing background behind the characters)
  const pillarGeo = track(new THREE.BoxGeometry(0.46, 1.22, 0.46));
  const capGeo = track(new THREE.BoxGeometry(0.6, 0.14, 0.6));
  const balusterAngles = [-2.65, -2.18, -1.72, -1.26, -0.82, -0.38];
  balusterAngles.forEach((ang, i) => {
    const px = 0.6 + Math.cos(ang) * 5.15;
    const pz = -0.4 + Math.sin(ang) * 5.15;
    const p = new THREE.Mesh(pillarGeo, stoneMat);
    p.position.set(px, 0.61, pz);
    p.rotation.y = -ang;
    p.receiveShadow = true;
    p.castShadow = !isLowPower;
    group.add(p);

    const cap = new THREE.Mesh(capGeo, stoneMat);
    cap.position.set(px, 1.26, pz);
    cap.rotation.y = -ang;
    group.add(cap);

    // Connect stone rail between pillars
    if (i < balusterAngles.length - 1) {
      const nAng = balusterAngles[i + 1];
      const nx = 0.6 + Math.cos(nAng) * 5.15;
      const nz = -0.4 + Math.sin(nAng) * 5.15;
      const dx = nx - px;
      const dz = nz - pz;
      const len = Math.hypot(dx, dz);
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.22, 0.28)), stoneMat);
      rail.position.set((px + nx) / 2, 0.72, (pz + nz) / 2);
      rail.rotation.y = -Math.atan2(dz, dx);
      rail.receiveShadow = true;
      group.add(rail);
    }
  });

  // Two warm flickering wrought-iron stone braziers framing the heroes
  const flameLights: THREE.PointLight[] = [];
  const flameMeshes: THREE.Mesh[] = [];
  const addBrazier = (x: number, z: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(x, 0, z);

    const pedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.36, 0.92, 8)), stoneMat);
    pedestal.position.y = 0.46;
    bGrp.add(pedestal);

    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.22, 0.32, 10)), ironMat);
    bowl.position.y = 1.08;
    bGrp.add(bowl);

    const coal = new THREE.Mesh(
      track(new THREE.DodecahedronGeometry(0.26, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x3b1208,
          emissive: new THREE.Color(0xd97706),
          emissiveIntensity: 0.75,
          roughness: 0.9,
        }),
      ),
    );
    coal.position.y = 1.24;
    coal.scale.set(1.1, 0.52, 1.1);
    bGrp.add(coal);

    const flame = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.21, 0.62, 10)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.88,
        }),
      ),
    );
    flame.position.y = 1.56;
    bGrp.add(flame);
    flameMeshes.push(flame);

    const innerFlame = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.11, 0.38, 8)),
      track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
    );
    innerFlame.position.y = 1.46;
    bGrp.add(innerFlame);

    const pLight = new THREE.PointLight(0xffab40, 2.8, 12, 2);
    pLight.position.set(0, 1.85, 0);
    bGrp.add(pLight);
    flameLights.push(pLight);

    group.add(bGrp);
  };

  addBrazier(4.05, -2.15);
  addBrazier(-1.75, -2.45);

  // ---------------- ANCIENT GOTHIC CASTLE IN THE DISTANCE ----------------
  const castleRoot = new THREE.Group();
  castleRoot.position.set(1.8, -5.2, -26);
  group.add(castleRoot);

  // Rocky castle crag peak
  const crag = new THREE.Mesh(track(new THREE.ConeGeometry(16, 15, 9)), mountainMat);
  crag.scale.set(1.3, 1.0, 0.85);
  crag.position.set(0, 0.2, 0);
  castleRoot.add(crag);

  const addTower = (
    x: number,
    yBase: number,
    z: number,
    radius: number,
    height: number,
    roofH: number,
    winRows = 2,
    cyan = false,
  ) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(x, yBase, z);

    const body = new THREE.Mesh(
      track(new THREE.CylinderGeometry(radius * 0.94, radius * 1.08, height, 12)),
      castleBodyMat,
    );
    body.position.y = height / 2;
    tGrp.add(body);

    // Battlement corbel collar
    const topCollar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(radius * 1.12, radius * 0.96, 0.7, 12)),
      stoneMat,
    );
    topCollar.position.y = height;
    tGrp.add(topCollar);

    // Tall pointed slate spire roof
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(radius * 1.24, roofH, 12)), slateRoofMat);
    roof.position.y = height + 0.3 + roofH / 2;
    tGrp.add(roof);

    // Subtle glowing arched tower windows
    const wMat = cyan ? glowingCyanWindowMat : glowingWindowMat;
    const winGeo = track(new THREE.PlaneGeometry(radius * 0.36, radius * 0.72));
    for (let r = 0; r < winRows; r++) {
      const wy = height * (0.36 + r * 0.34);
      const win = new THREE.Mesh(winGeo, wMat);
      win.position.set(0, wy, radius * 0.98 + 0.05);
      tGrp.add(win);
    }

    castleRoot.add(tGrp);
  };

  // Main towering keep & flanking gothic turrets
  addTower(0, 3.8, -2.0, 3.2, 16.5, 9.2, 3, false);
  addTower(-5.8, 3.2, 0.4, 2.0, 12.2, 7.2, 2, false);
  addTower(5.6, 3.2, -0.5, 2.2, 13.5, 7.8, 2, true);
  addTower(-9.4, 2.2, 2.5, 1.45, 9.2, 5.4, 1, false);
  addTower(9.2, 2.0, 1.8, 1.55, 9.8, 5.8, 1, false);

  // Connecting curtain walls & glowing gate arch
  const wallLeft = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 7.2, 1.8)), castleBodyMat);
  wallLeft.position.set(-3.4, 6.2, 0.6);
  castleRoot.add(wallLeft);

  const wallRight = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 7.6, 1.8)), castleBodyMat);
  wallRight.position.set(3.2, 6.4, 0.2);
  castleRoot.add(wallRight);

  const gateLight = new THREE.Mesh(track(new THREE.PlaneGeometry(2.1, 3.1)), glowingWindowMat);
  gateLight.position.set(0, 5.2, 1.3);
  castleRoot.add(gateLight);

  // Distant receding stone arched bridge toward the castle
  const bridgeDeck = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.6, 18)), stoneMat);
  bridgeDeck.position.set(1.2, -2.2, -13);
  bridgeDeck.rotation.y = -0.05;
  group.add(bridgeDeck);

  // ---------------- NATURAL MOUNTAIN RIDGES & INSTANCED PINE GROVE ----------------
  const ridgeDefs = [
    [-28, -9, -34, 18, 22, 12],
    [-14, -10, -40, 16, 20, 10],
    [16, -9, -42, 20, 24, 12],
    [31, -8, -32, 18, 22, 14],
    [-34, -8, -14, 14, 18, 14],
    [34, -8, -12, 14, 18, 14],
  ];
  const mGeo = track(new THREE.ConeGeometry(1, 1, 7));
  ridgeDefs.forEach(([x, y, z, sx, sy, sz]) => {
    const m = new THREE.Mesh(mGeo, mountainMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = x * 0.13;
    group.add(m);
  });

  // Distant dark pine forest using InstancedMesh (per-instance scale & tint variation)
  const treeCount = isLowPower ? 26 : 48;
  const pineGeo = track(new THREE.ConeGeometry(0.95, 4.4, 7));
  const pineInst = new THREE.InstancedMesh(pineGeo, treeMat, treeCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (6.2 + ((i * 3.17) % 24));
    const tz = -5 - ((i * 4.83) % 26);
    const scale = 0.8 + ((i * 0.29) % 1.0);
    dummy.position.set(tx, -3.5 + scale * 1.1, tz);
    dummy.rotation.y = i * 1.2;
    dummy.scale.set(scale * 0.85, scale * 1.2, scale * 0.85);
    dummy.updateMatrix();
    pineInst.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.51 + ((i * 0.03) % 0.05), 0.38, 0.07 + ((i * 0.017) % 0.05));
    pineInst.setColorAt(i, color);
  }
  pineInst.instanceMatrix.needsUpdate = true;
  if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
  pineInst.computeBoundingSphere();
  group.add(pineInst);

  // ---------------- FULL MOON, GLOW HALO & VOLUMETRIC MOONBEAMS ----------------
  const moonTex = track(createMoonTexture(maxAnisotropy));
  const moonMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(4.4, 40)),
    track(new THREE.MeshBasicMaterial({ map: moonTex, fog: false })),
  );
  moonMesh.position.set(5.4, 13.8, -46);
  group.add(moonMesh);

  const glowTex = track(createSoftGlowTexture());
  const moonHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x99d6e8,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  moonHalo.scale.set(22, 22, 1);
  moonHalo.position.set(5.4, 13.8, -46.5);
  group.add(moonHalo);

  // Soft angled volumetric moonbeam light shafts behind the characters
  const beamTex = track(createMoonbeamTexture());
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  const beams: THREE.Mesh[] = [];
  const beamConfigs = [
    { x: 2.2, y: 5.5, z: -14, w: 6.5, h: 20, rz: -0.26 },
    { x: 5.5, y: 6.2, z: -18, w: 8.2, h: 22, rz: -0.3 },
    { x: -1.8, y: 5.8, z: -16, w: 5.4, h: 19, rz: -0.22 },
  ];
  beamConfigs.forEach((b) => {
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(b.w, b.h)), beamMat);
    m.position.set(b.x, b.y, b.z);
    m.rotation.z = b.rz;
    group.add(m);
    beams.push(m);
  });

  // ---------------- DRIFTING ATMOSPHERIC VALLEY MIST ----------------
  const mistMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x164e63,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  const mistBanks: { sprite: THREE.Sprite; baseX: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < (isLowPower ? 5 : 9); i++) {
    const s = new THREE.Sprite(mistMat);
    const bx = -14 + i * 4.2;
    s.position.set(bx, -2.1 + (i % 2) * 0.9, -9 - (i % 3) * 4.5);
    s.scale.set(16 + (i % 3) * 5, 6.2, 1);
    group.add(s);
    mistBanks.push({ sprite: s, baseX: bx, speed: 0.28 + (i % 3) * 0.1, phase: i * 1.4 });
  }

  // ---------------- FLOATING MAGICAL PARTICLES & FIREFLIES ----------------
  const fireflyCount = isLowPower ? 32 : 68;
  const fPos = new Float32Array(fireflyCount * 3);
  const fSeeds: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < fireflyCount; i++) {
    const fx = -7 + ((i * 2.71) % 16);
    const fy = 0.2 + ((i * 0.89) % 5.6);
    const fz = -9 + ((i * 1.93) % 11.5);
    fSeeds.push({ x: fx, y: fy, z: fz, speed: 0.45 + (i % 5) * 0.14, phase: i * 0.97 });
    fPos[i * 3] = fx;
    fPos[i * 3 + 1] = fy;
    fPos[i * 3 + 2] = fz;
  }
  const fGeo = track(new THREE.BufferGeometry());
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xfde68a,
      size: 0.22,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  const fireflies = new THREE.Points(fGeo, fMat);
  fireflies.frustumCulled = false;
  group.add(fireflies);

  // Faint cool cyan dust motes floating in moonlight
  const dustCount = isLowPower ? 28 : 56;
  const dPos = new Float32Array(dustCount * 3);
  const dSeeds: { x: number; y: number; z: number; phase: number }[] = [];
  for (let i = 0; i < dustCount; i++) {
    const dx = -8 + ((i * 3.11) % 18);
    const dy = 0.4 + ((i * 1.13) % 7.5);
    const dz = -12 + ((i * 2.37) % 14);
    dSeeds.push({ x: dx, y: dy, z: dz, phase: i * 1.3 });
    dPos[i * 3] = dx;
    dPos[i * 3 + 1] = dy;
    dPos[i * 3 + 2] = dz;
  }
  const dGeo = track(new THREE.BufferGeometry());
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      size: 0.14,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  const dust = new THREE.Points(dGeo, dMat);
  dust.frustumCulled = false;
  group.add(dust);

  const update = (elapsed: number, _dt: number) => {
    // Flickering warm brazier firelight
    for (let i = 0; i < flameLights.length; i++) {
      const f = Math.sin(elapsed * 9.5 + i * 2.1) * 0.25 + Math.sin(elapsed * 16.2 + i) * 0.12;
      flameLights[i].intensity = 2.6 + f * 0.9;
      flameMeshes[i].scale.set(1 + f * 0.08, 1 + f * 0.18, 1 + f * 0.08);
    }

    // Subtle volumetric moonbeam breathing
    beamMat.opacity = 0.115 + Math.sin(elapsed * 0.55) * 0.025;
    runeRingMat.opacity = 0.3 + Math.sin(elapsed * 1.4) * 0.08;

    // Gentle valley mist drift
    for (const m of mistBanks) {
      m.sprite.position.x = m.baseX + Math.sin(elapsed * m.speed + m.phase) * 2.2;
    }

    // Drifting amber fireflies
    const fa = fGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < fireflyCount; i++) {
      const s = fSeeds[i];
      fa[i * 3] = s.x + Math.sin(elapsed * s.speed + s.phase) * 0.55;
      fa[i * 3 + 1] = s.y + Math.sin(elapsed * (s.speed * 1.2) + s.phase) * 0.42;
      fa[i * 3 + 2] = s.z + Math.cos(elapsed * s.speed * 0.8 + s.phase) * 0.35;
    }
    fGeo.attributes.position.needsUpdate = true;

    // Slow rising cool moonlight dust
    const da = dGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      const s = dSeeds[i];
      da[i * 3] = s.x + Math.sin(elapsed * 0.25 + s.phase) * 0.35;
      da[i * 3 + 1] = ((s.y + elapsed * 0.16) % 7.5) + 0.3;
      da[i * 3 + 2] = s.z;
    }
    dGeo.attributes.position.needsUpdate = true;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
