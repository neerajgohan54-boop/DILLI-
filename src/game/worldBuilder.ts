import * as THREE from 'three';
import { DelhiTextures } from './textures';
import { METRO_STATIONS } from './types';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface WorldRefs {
  group: THREE.Group;
  colliders: ColliderBox[];
  metroTrain: THREE.Group;
  metroCurve: THREE.CatmullRomCurve3;
  tricolorFlags: THREE.Mesh[];
  bankBeacon: THREE.Mesh;
  bankVaultGlow: THREE.Mesh;
  gangBeacon: THREE.Mesh;
  flameMesh: THREE.Mesh;
  stationBeacons: THREE.Mesh[];
  worldRadius: number;
}

function addBoxCollider(
  colliders: ColliderBox[],
  cx: number,
  cz: number,
  w: number,
  d: number,
  height = 10
) {
  colliders.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    height,
  });
}

function createIndianFlag(width: number, height: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ff9933';
  ctx.fillRect(0, 0, 180, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 40, 180, 40);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 80, 180, 40);
  // Ashoka Chakra
  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(90, 60, 14, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(90, 60);
    ctx.lineTo(90 + Math.cos(a) * 14, 60 + Math.sin(a) * 14);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(width, height, 10, 4);
  geo.translate(width / 2, 0, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  return new THREE.Mesh(geo, mat);
}

function createLotusPetalGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-2.6, 0);
  shape.quadraticCurveTo(-4.8, 5.5, -2.5, 11.5);
  shape.quadraticCurveTo(0, 15.6, 0, 15.8);
  shape.quadraticCurveTo(0, 15.6, 2.5, 11.5);
  shape.quadraticCurveTo(4.8, 5.5, 2.6, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.15,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  geo.translate(0, 7.6, 0);
  return geo;
}

export function buildDelhiWorld(textures: DelhiTextures): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const tricolorFlags: THREE.Mesh[] = [];
  const stationBeacons: THREE.Mesh[] = [];
  const worldRadius = 178;

  // Shared PBR Materials
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.94,
    metalness: 0,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.88,
    metalness: 0.04,
  });
  const laneMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xcabfb0,
    roughness: 0.9,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    roughness: 0.82,
    metalness: 0.02,
  });
  const redFortMat = new THREE.MeshStandardMaterial({
    map: textures.redFortStone,
    roughness: 0.86,
    metalness: 0.02,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    roughness: 0.28,
    metalness: 0.06,
  });
  const darkMarbleMat = new THREE.MeshStandardMaterial({
    color: 0x3f3c38,
    roughness: 0.45,
    metalness: 0.12,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e8ca8,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a430,
    roughness: 0.26,
    metalness: 0.88,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    roughness: 0.88,
    metalness: 0.05,
  });
  const cpMat = new THREE.MeshStandardMaterial({
    map: textures.cpFacade,
    roughness: 0.78,
  });

  // ── 1. Vast Ground Plane extending beyond horizon ───────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);

  // Subtle sandy outer ring beyond the city
  const outerDirt = new THREE.Mesh(
    new THREE.RingGeometry(195, 520, 48),
    new THREE.MeshStandardMaterial({ color: 0x9b8e6f, roughness: 0.96 })
  );
  outerDirt.rotation.x = -Math.PI / 2;
  outerDirt.position.y = 0.01;
  group.add(outerDirt);

  // ── 2. Delhi Road Network (Offset on Y >= 0.03 to avoid Z-fighting) ─────────
  const roadW = 14;
  const addRoad = (x: number, z: number, len: number, width: number, horizontal: boolean) => {
    const geo = new THREE.PlaneGeometry(horizontal ? len : width, horizontal ? width : len);
    const mesh = new THREE.Mesh(geo, asphaltMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.04, z);
    mesh.receiveShadow = true;
    group.add(mesh);

    // Side curbs
    const curbOffset = width / 2 + 0.6;
    const curbGeo = new THREE.BoxGeometry(horizontal ? len : 1.2, 0.14, horizontal ? 1.2 : len);
    [-1, 1].forEach((side) => {
      const curb = new THREE.Mesh(curbGeo, sidewalkMat);
      curb.position.set(
        horizontal ? x : x + side * curbOffset,
        0.07,
        horizontal ? z + side * curbOffset : z
      );
      curb.receiveShadow = true;
      group.add(curb);
    });

    // Dashed yellow divider line
    const dashCount = Math.floor(len / 8);
    const dashGeo = new THREE.PlaneGeometry(horizontal ? 3.5 : 0.24, horizontal ? 0.24 : 3.5);
    for (let i = 0; i < dashCount; i++) {
      const pos = -len / 2 + 4 + i * 8;
      if (Math.hypot(horizontal ? x + pos : x, horizontal ? z : z + pos) < 34) continue;
      const d = new THREE.Mesh(dashGeo, laneMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(horizontal ? x + pos : x, 0.06, horizontal ? z : z + pos);
      group.add(d);
    }
  };

  // Main Cross Boulevards
  addRoad(0, 0, 320, roadW, false); // Kartavya Path / North-South
  addRoad(0, 0, 320, roadW, true); // East-West Ring Road
  // Outer avenues connecting monuments
  addRoad(0, 88, 280, 11, true); // South avenue (Qutub - India Gate - Lotus)
  addRoad(0, -86, 280, 11, true); // Old Delhi Road (Chandni Chowk - Red Fort - Gang)
  addRoad(-86, 0, 220, 11, false); // West avenue (Qutub - Lodhi - Bazaar)
  addRoad(86, 0, 220, 11, false); // East avenue (Lotus - Bank - Gang)

  // Connaught Place Outer Circle Road
  const cpRoad = new THREE.Mesh(new THREE.RingGeometry(24, 37, 48), asphaltMat);
  cpRoad.rotation.x = -Math.PI / 2;
  cpRoad.position.y = 0.05;
  cpRoad.receiveShadow = true;
  group.add(cpRoad);

  // CP Inner Park Lawn
  const cpPark = new THREE.Mesh(new THREE.CircleGeometry(23.5, 40), grassMat);
  cpPark.rotation.x = -Math.PI / 2;
  cpPark.position.y = 0.08;
  cpPark.receiveShadow = true;
  group.add(cpPark);

  // CP Outer Marble Walk
  const cpWalk = new THREE.Mesh(new THREE.RingGeometry(22.2, 24.2, 48), sidewalkMat);
  cpWalk.rotation.x = -Math.PI / 2;
  cpWalk.position.y = 0.09;
  group.add(cpWalk);

  // ── 3. CONNAUGHT PLACE (CP) Central Ring Colonnade ──────────────────────────
  const cpGroup = new THREE.Group();
  const cpSegments = 8;
  for (let i = 0; i < cpSegments; i++) {
    const angle = (i / cpSegments) * Math.PI * 2 + Math.PI / 8;
    // Leave clean road openings on the 4 cardinal directions by placing blocks at diagonals & mid-arcs
    const r = 42;
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    const block = new THREE.Mesh(new THREE.BoxGeometry(16.5, 9.5, 7.5), cpMat);
    block.position.set(bx, 4.75, bz);
    block.rotation.y = -angle + Math.PI / 2;
    block.castShadow = true;
    block.receiveShadow = true;
    cpGroup.add(block);

    // Roof parapet trim
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.9, 8.1), marbleMat);
    parapet.position.set(bx, 9.9, bz);
    parapet.rotation.y = -angle + Math.PI / 2;
    cpGroup.add(parapet);

    addBoxCollider(colliders, bx, bz, 11.5, 11.5, 10);
  }
  // Central Park Tricolor Flagpole (iconic CP landmark!)
  const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.2, 12), marbleMat);
  poleBase.position.y = 0.6;
  cpGroup.add(poleBase);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 24, 10),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.85, roughness: 0.25 })
  );
  pole.position.y = 12.5;
  pole.castShadow = true;
  cpGroup.add(pole);
  const cpFlag = createIndianFlag(8.5, 5.2);
  cpFlag.position.set(0.18, 21.8, 0);
  cpGroup.add(cpFlag);
  tricolorFlags.push(cpFlag);
  group.add(cpGroup);

  // ── 4. INDIA GATE & KARTAVYA PATH (z = +112) ───────────────────────────────
  const igGroup = new THREE.Group();
  igGroup.position.set(0, 0, 112);

  // Plaza paving
  const igPlaza = new THREE.Mesh(new THREE.CylinderGeometry(24, 25, 0.3, 32), sandstoneMat);
  igPlaza.position.y = 0.15;
  igPlaza.receiveShadow = true;
  igGroup.add(igPlaza);

  // Left & Right Sandstone Piers
  const pierGeo = new THREE.BoxGeometry(5.6, 20, 6.2);
  const leftPier = new THREE.Mesh(pierGeo, sandstoneMat);
  leftPier.position.set(-6.4, 10, 0);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  igGroup.add(leftPier);

  const rightPier = new THREE.Mesh(pierGeo, sandstoneMat);
  rightPier.position.set(6.4, 10, 0);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  igGroup.add(rightPier);

  // Arch Lintel & Vaulted Crown
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(19.2, 6.2, 6.4), sandstoneMat);
  archTop.position.set(0, 18.6, 0);
  archTop.castShadow = true;
  igGroup.add(archTop);

  const archCurve = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 1.35, 10, 20, Math.PI),
    sandstoneMat
  );
  archCurve.position.set(0, 13.0, 0);
  archCurve.scale.set(1, 1.1, 2.35);
  igGroup.add(archCurve);

  // Stepped Crown Cornices
  const cornice1 = new THREE.Mesh(new THREE.BoxGeometry(20.6, 1.4, 7.6), sandstoneMat);
  cornice1.position.set(0, 22.3, 0);
  cornice1.castShadow = true;
  igGroup.add(cornice1);

  const cornice2 = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.8, 6.0), sandstoneMat);
  cornice2.position.set(0, 23.9, 0);
  cornice2.castShadow = true;
  igGroup.add(cornice2);

  const crownBowl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.2, 2.2, 16), darkMarbleMat);
  crownBowl.position.set(0, 25.8, 0);
  igGroup.add(crownBowl);

  // Amar Jawan Jyoti eternal flame
  const jyotiPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), darkMarbleMat);
  jyotiPlinth.position.set(0, 0.7, 0);
  igGroup.add(jyotiPlinth);
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.5, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a })
  );
  flameMesh.position.set(0, 2.2, 0);
  igGroup.add(flameMesh);
  const jyotiLight = new THREE.PointLight(0xff7b00, 12, 18, 1.6);
  jyotiLight.position.set(0, 2.6, 0);
  igGroup.add(jyotiLight);

  // Flanking Reflecting Pools on Kartavya Path
  [-15, 15].forEach((px) => {
    const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 36), sandstoneMat);
    poolFrame.position.set(px, 0.18, -36);
    igGroup.add(poolFrame);
    const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 34.4), waterMat);
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(px, 0.38, -36);
    igGroup.add(poolWater);
  });

  group.add(igGroup);
  addBoxCollider(colliders, -6.4, 112, 5.8, 6.4, 22);
  addBoxCollider(colliders, 6.4, 112, 5.8, 6.4, 22);

  // ── 5. RED FORT (Lal Qila) (z = -118) ──────────────────────────────────────
  const rfGroup = new THREE.Group();
  rfGroup.position.set(0, 0, -118);

  // Main red sandstone rampart wall (left + right + rear)
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(24, 11, 7), redFortMat);
  wallLeft.position.set(-18, 5.5, 6);
  wallLeft.castShadow = true;
  wallLeft.receiveShadow = true;
  rfGroup.add(wallLeft);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(24, 11, 7), redFortMat);
  wallRight.position.set(18, 5.5, 6);
  wallRight.castShadow = true;
  wallRight.receiveShadow = true;
  rfGroup.add(wallRight);

  // Lahori Gate centerpiece
  const gateBase = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 9), redFortMat);
  gateBase.position.set(0, 7.5, 6.8);
  gateBase.castShadow = true;
  rfGroup.add(gateBase);

  const gateArchVoid = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 8.2, 9.4),
    new THREE.MeshStandardMaterial({ color: 0x1b1210, roughness: 0.95 })
  );
  gateArchVoid.position.set(0, 4.1, 6.8);
  rfGroup.add(gateArchVoid);

  // Battlement Merlons along top
  for (let mx = -28; mx <= 28; mx += 3.2) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.2), redFortMat);
    merlon.position.set(mx, 11.7, 9.2);
    rfGroup.add(merlon);
  }

  // Twin Octagonal Towers with White Marble Chhatri Domes
  [-11, 11].forEach((tx) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 16, 8), redFortMat);
    tower.position.set(tx, 8, 8.5);
    tower.castShadow = true;
    rfGroup.add(tower);

    const chhatriBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.8, 8), marbleMat);
    chhatriBase.position.set(tx, 17.2, 8.5);
    rfGroup.add(chhatriBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.9, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      marbleMat
    );
    dome.position.set(tx, 18.6, 8.5);
    dome.castShadow = true;
    rfGroup.add(dome);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.1, 8), goldMat);
    finial.position.set(tx, 21.8, 8.5);
    rfGroup.add(finial);
  });

  // Tricolor flag atop Lahori Gate
  const rfPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 9, 8),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.85 })
  );
  rfPole.position.set(0, 19.5, 7.2);
  rfGroup.add(rfPole);
  const rfFlag = createIndianFlag(6.0, 3.6);
  rfFlag.position.set(0.14, 22.0, 7.2);
  rfGroup.add(rfFlag);
  tricolorFlags.push(rfFlag);

  group.add(rfGroup);
  addBoxCollider(colliders, -18, -112, 24, 7.4, 14);
  addBoxCollider(colliders, 18, -112, 24, 7.4, 14);
  addBoxCollider(colliders, -6.5, -111, 5.5, 9, 16);
  addBoxCollider(colliders, 6.5, -111, 5.5, 9, 16);

  // ── 6. QUTUB MINAR (x = -120, z = +96) ─────────────────────────────────────
  const qmGroup = new THREE.Group();
  qmGroup.position.set(-120, 0, 96);

  const qmPlaza = new THREE.Mesh(new THREE.CylinderGeometry(19, 20, 0.35, 28), sandstoneMat);
  qmPlaza.position.y = 0.18;
  qmPlaza.receiveShadow = true;
  qmGroup.add(qmPlaza);

  // 5 tapering fluted storeys
  const storeys = [
    { h: 11, r1: 4.9, r2: 4.1, mat: redFortMat },
    { h: 9.5, r1: 4.0, r2: 3.3, mat: sandstoneMat },
    { h: 8.5, r1: 3.2, r2: 2.55, mat: redFortMat },
    { h: 7.0, r1: 2.45, r2: 1.95, mat: marbleMat },
    { h: 6.2, r1: 1.85, r2: 1.35, mat: marbleMat },
  ];
  let currY = 0.35;
  storeys.forEach((s, i) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(s.r2, s.r1, s.h, 16), s.mat);
    shaft.position.y = currY + s.h / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    qmGroup.add(shaft);
    currY += s.h;
    if (i < 4) {
      const balcony = new THREE.Mesh(
        new THREE.CylinderGeometry(s.r2 + 0.85, s.r2 + 0.25, 0.9, 16),
        marbleMat
      );
      balcony.position.y = currY;
      balcony.castShadow = true;
      qmGroup.add(balcony);
    }
  });
  const qmCap = new THREE.Mesh(new THREE.SphereGeometry(1.38, 12, 8), marbleMat);
  qmCap.position.y = currY;
  qmGroup.add(qmCap);

  // Alai Darwaza Gate
  const alai = new THREE.Mesh(new THREE.BoxGeometry(8.5, 8, 8.5), redFortMat);
  alai.position.set(13, 4, 4);
  alai.castShadow = true;
  qmGroup.add(alai);
  const alaiDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    marbleMat
  );
  alaiDome.position.set(13, 8, 4);
  qmGroup.add(alaiDome);

  group.add(qmGroup);
  addBoxCollider(colliders, -120, 96, 10.5, 10.5, 45);
  addBoxCollider(colliders, -107, 100, 8.5, 8.5, 10);

  // ── 7. LOTUS TEMPLE (x = +118, z = +96) ────────────────────────────────────
  const ltGroup = new THREE.Group();
  ltGroup.position.set(118, 0, 96);

  // Outer reflecting pool
  const ltPool = new THREE.Mesh(new THREE.CylinderGeometry(23, 24, 0.4, 24), marbleMat);
  ltPool.position.y = 0.2;
  ltGroup.add(ltPool);
  const ltWater = new THREE.Mesh(new THREE.CylinderGeometry(21.2, 21.2, 0.46, 24), waterMat);
  ltWater.position.y = 0.22;
  ltGroup.add(ltWater);

  // Central podium
  const ltPodium = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 2.2, 18), marbleMat);
  ltPodium.position.y = 1.1;
  ltPodium.receiveShadow = true;
  ltGroup.add(ltPodium);

  // 3 concentric rings of sculptural curved Lotus petals
  const petalGeo = createLotusPetalGeometry();
  const ringConfigs = [
    { count: 9, radius: 9.2, tilt: 0.72, scale: 0.72, rotOff: 0 },
    { count: 9, radius: 6.4, tilt: 0.42, scale: 0.92, rotOff: Math.PI / 9 },
    { count: 9, radius: 3.4, tilt: 0.14, scale: 1.05, rotOff: 0 },
  ];
  ringConfigs.forEach((rc) => {
    for (let i = 0; i < rc.count; i++) {
      const a = (i / rc.count) * Math.PI * 2 + rc.rotOff;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(a) * rc.radius, 2.0, Math.sin(a) * rc.radius);
      pivot.rotation.y = -a + Math.PI / 2;
      const petal = new THREE.Mesh(petalGeo, marbleMat);
      petal.rotation.x = rc.tilt;
      petal.scale.set(rc.scale * 0.95, rc.scale, rc.scale);
      petal.castShadow = true;
      petal.receiveShadow = true;
      pivot.add(petal);
      ltGroup.add(pivot);
    }
  });

  // Walk bridges
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 11), marbleMat);
    bridge.position.set(Math.cos(a) * 18, 0.42, Math.sin(a) * 18);
    bridge.rotation.y = -a + Math.PI / 2;
    ltGroup.add(bridge);
  });

  group.add(ltGroup);
  addBoxCollider(colliders, 118, 96, 18, 18, 18);

  // ── 8. STATE BANK OF DILLI (Lootable Heist Building, x = 64, z = -18) ──────
  const bankGroup = new THREE.Group();
  bankGroup.position.set(64, 0, -18);

  const bankPlinth = new THREE.Mesh(new THREE.BoxGeometry(20, 1.0, 16), marbleMat);
  bankPlinth.position.y = 0.5;
  bankPlinth.receiveShadow = true;
  bankGroup.add(bankPlinth);

  const bankHall = new THREE.Mesh(new THREE.BoxGeometry(17.5, 10.5, 12), marbleMat);
  bankHall.position.set(0, 6.2, -1.5);
  bankHall.castShadow = true;
  bankHall.receiveShadow = true;
  bankGroup.add(bankHall);

  // Classical front pillars
  for (let px = -7; px <= 7; px += 2.8) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 10, 12), marbleMat);
    col.position.set(px, 6.0, 5.2);
    col.castShadow = true;
    bankGroup.add(col);
  }

  // Golden roof trim & sign
  const bankRoof = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.8, 14.8), goldMat);
  bankRoof.position.set(0, 12.1, -0.5);
  bankRoof.castShadow = true;
  bankGroup.add(bankRoof);

  const bankSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 3.5),
    new THREE.MeshBasicMaterial({ map: textures.bankSign })
  );
  bankSignMesh.position.set(0, 12.1, 7.0);
  bankGroup.add(bankSignMesh);

  // Vault glowing loot ring in front entrance
  const bankVaultGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72 })
  );
  bankVaultGlow.position.set(0, 1.06, 6.2);
  bankGroup.add(bankVaultGlow);

  // Tall golden light beacon so players spot the bank across Delhi
  const bankBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.1, 28, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  bankBeacon.position.set(0, 14, 6.2);
  bankGroup.add(bankBeacon);

  group.add(bankGroup);
  addBoxCollider(colliders, 64, -19.5, 17.5, 12, 14);

  // ── 9. OLD DELHI GANG LANE & ARMS DEALER (x = 112, z = -96) ────────────────
  const gangGroup = new THREE.Group();
  gangGroup.position.set(112, 0, -96);

  // Gritty sandstone compound floor
  const gangFloor = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x5c4b40, roughness: 0.96 })
  );
  gangFloor.position.y = 0.12;
  gangFloor.receiveShadow = true;
  gangGroup.add(gangFloor);

  // Corner brick walls
  const gWallMat = new THREE.MeshStandardMaterial({ map: textures.redFortStone, roughness: 0.95 });
  const backW = new THREE.Mesh(new THREE.BoxGeometry(28, 6, 1.5), gWallMat);
  backW.position.set(0, 3, -11.5);
  backW.castShadow = true;
  gangGroup.add(backW);

  const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6, 18), gWallMat);
  sideW.position.set(13.5, 3, -2);
  sideW.castShadow = true;
  gangGroup.add(sideW);

  // Arms Dealer Stall
  const stallRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.45, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
  );
  stallRoof.position.set(0, 4.4, -7.2);
  stallRoof.rotation.x = 0.12;
  stallRoof.castShadow = true;
  gangGroup.add(stallRoof);

  [-3.8, 3.8].forEach((sx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 4.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.9 })
    );
    post.position.set(sx, 2.25, -5.0);
    gangGroup.add(post);
  });

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.25, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x452c1b, roughness: 0.88 })
  );
  counter.position.set(0, 0.65, -5.6);
  counter.castShadow = true;
  gangGroup.add(counter);

  // Gang Arms Sign
  const gangSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 2.4),
    new THREE.MeshBasicMaterial({ map: textures.gangSign })
  );
  gangSignMesh.position.set(0, 5.6, -4.6);
  gangGroup.add(gangSignMesh);

  // Crates & barrels for authentic gang turf feel
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92 });
  [
    [-9, -6, 2],
    [-8, -3.5, 1.6],
    [8.5, -5, 2.2],
  ].forEach(([cx, cz, s]) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    crate.position.set(cx, s / 2, cz);
    crate.rotation.y = Math.random() * 0.5;
    crate.castShadow = true;
    gangGroup.add(crate);
  });

  const gangBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.0, 24, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  gangBeacon.position.set(0, 12, -2.2);
  gangGroup.add(gangBeacon);

  group.add(gangGroup);
  addBoxCollider(colliders, 112, -107.5, 28, 2, 7);
  addBoxCollider(colliders, 125.5, -98, 2, 18, 7);
  addBoxCollider(colliders, 112, -101.6, 7.6, 2.4, 2);

  // ── 10. CHANDNI CHOWK BAZAAR (x = -64, z = -86) ────────────────────────────
  const bazaarColors = [0xf59e0b, 0xef4444, 0xec4899, 0x3b82f6, 0xeab308];
  const awningMat = new THREE.MeshStandardMaterial({ map: textures.bazaarAwning, roughness: 0.88 });
  for (let i = 0; i < 4; i++) {
    const bx = -76 + i * 10;
    const bz = -98;
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 7.5, 7.5),
      new THREE.MeshStandardMaterial({ color: bazaarColors[i % bazaarColors.length], roughness: 0.84 })
    );
    shop.position.set(bx, 3.75, bz);
    shop.castShadow = true;
    group.add(shop);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.25, 3.2), awningMat);
    awning.position.set(bx, 3.4, bz + 5.1);
    awning.rotation.x = 0.28;
    group.add(awning);
    addBoxCollider(colliders, bx, bz, 8.6, 7.6, 8);
  }

  // ── 11. LODHI GARDEN (x = -72, z = +14) ────────────────────────────────────
  const lgGroup = new THREE.Group();
  lgGroup.position.set(-72, 0, 14);
  const tombBase = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 9.5), sandstoneMat);
  tombBase.position.y = 2.6;
  tombBase.castShadow = true;
  lgGroup.add(tombBase);
  const tombDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    sandstoneMat
  );
  tombDome.position.y = 5.2;
  tombDome.castShadow = true;
  lgGroup.add(tombDome);
  group.add(lgGroup);
  addBoxCollider(colliders, -72, 14, 9.8, 9.8, 9);

  // ── 12. DELHI METRO ELEVATED VIADUCT, STATIONS & ANIMATED TRAIN ────────────
  const metroCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-24, 10.5, -36),
      new THREE.Vector3(-28, 10.5, -102),
      new THREE.Vector3(-68, 10.5, -62),
      new THREE.Vector3(-96, 10.5, 76),
      new THREE.Vector3(-26, 10.5, 88),
      new THREE.Vector3(92, 10.5, 72),
      new THREE.Vector3(64, 10.5, -48),
    ],
    true,
    'catmullrom',
    0.45
  );

  // Concrete Elevated Viaduct Track Bed
  const railTube = new THREE.TubeGeometry(metroCurve, 140, 2.15, 6, true);
  railTube.scale(1, 0.38, 1);
  const viaduct = new THREE.Mesh(railTube, concreteMat);
  viaduct.position.y = 6.2; // Tube scaled Y by 0.38 -> 10.5 * 0.38 + 6.2 = 10.19
  viaduct.castShadow = true;
  viaduct.receiveShadow = true;
  group.add(viaduct);

  // Concrete T-Piers supporting the viaduct
  const pierCount = 26;
  for (let i = 0; i < pierCount; i++) {
    const pt = metroCurve.getPoint(i / pierCount);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 9.8, 8), concreteMat);
    pillar.position.set(pt.x, 4.9, pt.z);
    pillar.castShadow = true;
    group.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 2.2), concreteMat);
    cap.position.set(pt.x, 9.6, pt.z);
    group.add(cap);
  }

  // Metro Station Ground Entrances
  METRO_STATIONS.forEach((st) => {
    const stGroup = new THREE.Group();
    stGroup.position.set(st.x, 0, st.z);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.35, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.7 })
    );
    base.position.y = 0.18;
    stGroup.add(base);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.65, 5.6),
      new THREE.MeshStandardMaterial({ color: st.lineColor, roughness: 0.42, metalness: 0.3 })
    );
    roof.position.y = 4.2;
    roof.castShadow = true;
    stGroup.add(roof);

    [-2.8, 2.8].forEach((px) => {
      [-1.8, 1.8].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 0.35), concreteMat);
        post.position.set(px, 2.1, pz);
        stGroup.add(post);
      });
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.45),
      new THREE.MeshBasicMaterial({ map: textures.metroSign, side: THREE.DoubleSide })
    );
    sign.position.set(0, 5.2, 2.4);
    stGroup.add(sign);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.65, 16, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: st.lineColor,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beacon.position.set(0, 8, 0);
    stGroup.add(beacon);
    stationBeacons.push(beacon);

    group.add(stGroup);
  });

  // Animated 4-car Silver & Blue/Yellow Delhi Metro Train
  const metroTrain = new THREE.Group();
  const trainMetalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.24,
  });
  const trainStripeMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
  const trainWindowMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const trainHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  for (let c = 0; c < 4; c++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 9.2), trainMetalMat);
    body.position.y = 1.6;
    car.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.35, 9.24), trainStripeMat);
    stripe.position.y = 1.05;
    car.add(stripe);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.72, 8.2), trainWindowMat);
    winBand.position.y = 1.95;
    car.add(winBand);
    if (c === 0) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.12), trainHeadlightMat);
      hl.position.set(0, 1.0, 4.64);
      car.add(hl);
    }
    car.position.z = (1.5 - c) * 9.8;
    metroTrain.add(car);
  }
  group.add(metroTrain);

  // ── 13. Instanced Delhi Trees (Neem & Ashoka) + Perimeter Groves ────────────
  const treePositions: { x: number; z: number; scale: number }[] = [];
  // Avenue trees flanking Kartavya Path
  for (let z = 48; z <= 96; z += 12) {
    treePositions.push({ x: -12.5, z, scale: 1.05 });
    treePositions.push({ x: 12.5, z, scale: 1.05 });
  }
  // Lodhi Garden lush cluster
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
    const r = 13 + (i % 4) * 5.2;
    treePositions.push({
      x: -72 + Math.cos(a) * r,
      z: 14 + Math.sin(a) * r,
      scale: 0.9 + (i % 3) * 0.22,
    });
  }
  // Inner CP Park trees
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    treePositions.push({ x: Math.cos(a) * 14, z: Math.sin(a) * 14, scale: 0.95 });
  }
  // Lotus Garden ring
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    treePositions.push({ x: 118 + Math.cos(a) * 32, z: 96 + Math.sin(a) * 32, scale: 1.1 });
  }
  // Natural dense outer perimeter tree belt (no artificial indoor wall!)
  for (let i = 0; i < 95; i++) {
    const a = (i / 95) * Math.PI * 2;
    const r = 166 + (i % 5) * 9;
    treePositions.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      scale: 1.2 + (i % 4) * 0.25,
    });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.6, 7);
  trunkGeo.translate(0, 1.8, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.95 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.6, 1);
  canopyGeo.translate(0, 4.9, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const treePalette = [0x2f6a34, 0x3f7d3a, 0x4b873d, 0x2c5e31, 0x5d8d3c];

  treePositions.forEach((tp, idx) => {
    const s = tp.scale;
    dummy.position.set(tp.x, 0, tp.z);
    dummy.rotation.y = (idx * 1.7) % (Math.PI * 2);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopies.setMatrixAt(idx, dummy.matrix);
    cColor.setHex(treePalette[idx % treePalette.length]);
    canopies.setColorAt(idx, cColor);
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  group.add(trunks, canopies);

  // ── 14. Ambient City Buildings (warm Delhi skyline framing districts) ──────
  const bldgColors = [0xdfd5c5, 0xcab89d, 0xd8a882, 0xc4b7a6, 0xeadfce];
  const fillerCoords: [number, number, number, number, number][] = [
    [-58, -42, 16, 12, 14],
    [-112, -40, 18, 16, 16],
    [52, -62, 18, 14, 14],
    [122, -42, 16, 14, 16],
    [58, 36, 18, 14, 14],
    [124, 34, 16, 18, 15],
    [-124, 38, 16, 15, 16],
    [-58, 60, 14, 10, 12],
    [58, 122, 18, 14, 14],
    [-56, 128, 16, 12, 14],
  ];
  fillerCoords.forEach(([x, z, w, h, d], i) => {
    const bMat = new THREE.MeshStandardMaterial({
      color: bldgColors[i % bldgColors.length],
      roughness: 0.85,
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
    const roofRim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5),
      new THREE.MeshStandardMaterial({ color: 0xa6947d, roughness: 0.9 })
    );
    roofRim.position.set(x, h + 0.35, z);
    group.add(roofRim);
    addBoxCollider(colliders, x, z, w, d, h);
  });

  // Distant horizon ridges fading into golden haze
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8d8370, roughness: 0.98 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(46 + (i % 3) * 18, 22 + (i % 4) * 9, 7), hillMat);
    hill.position.set(Math.cos(a) * 290, 9, Math.sin(a) * 290);
    group.add(hill);
  }

  // ── 15. Classic Delhi Streetlamps along boulevards ──────────────────────────
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, metalness: 0.7, roughness: 0.4 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
  for (let p = -120; p <= 120; p += 30) {
    if (Math.abs(p) < 30) continue;
    [
      [9.5, p],
      [-9.5, p],
      [p, 9.5],
      [p, -9.5],
    ].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.2, 6), lampPoleMat);
      pole.position.set(lx, 3.1, lz);
      group.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), lampBulbMat);
      bulb.position.set(lx, 6.3, lz);
      group.add(bulb);
    });
  }

  return {
    group,
    colliders,
    metroTrain,
    metroCurve,
    tricolorFlags,
    bankBeacon,
    bankVaultGlow,
    gangBeacon,
    flameMesh,
    stationBeacons,
    worldRadius,
  };
}
