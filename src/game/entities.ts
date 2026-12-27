import * as THREE from 'three';
import { DelhiTextures } from './textures';
import { VehicleType } from './types';

export interface CharacterParts {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  weaponAnchor: THREE.Group;
  angerIcon: THREE.Mesh;
}

export type AttireKind =
  | 'player'
  | 'kurta'
  | 'saree'
  | 'police'
  | 'gang'
  | 'dealer';

const SKIN_TONES = [0x8d5524, 0xa06436, 0xb67b4d, 0x7b481f, 0xc68652];
const KURTA_COLORS = [0xf59e0b, 0x0ea5e9, 0xf4efe6, 0x10b981, 0x6366f1, 0xea580c];
const SAREE_COLORS = [0xdb2777, 0x059669, 0x2563eb, 0xdc2626, 0x9333ea, 0xd97706];
const TURBAN_COLORS = [0xdc2626, 0xf59e0b, 0x2563eb, 0xfafafa];

export function createCharacter(
  attire: AttireKind,
  textures: DelhiTextures,
  seed = 0
): CharacterParts {
  const group = new THREE.Group();
  const skinColor = SKIN_TONES[seed % SKIN_TONES.length];
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const darkHairMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.85 });

  let topColor = 0x1e293b;
  let bottomColor = 0x334155;
  let accentColor = 0xf59e0b;

  if (attire === 'player') {
    topColor = 0x991b1b; // Crisp maroon Delhi jacket/kurta
    bottomColor = 0x1e293b; // Dark jeans
    accentColor = 0xf59e0b;
  } else if (attire === 'kurta') {
    topColor = KURTA_COLORS[seed % KURTA_COLORS.length];
    bottomColor = 0xf5f0e6; // White pajama
    accentColor = TURBAN_COLORS[seed % TURBAN_COLORS.length];
  } else if (attire === 'saree') {
    topColor = SAREE_COLORS[seed % SAREE_COLORS.length];
    bottomColor = topColor;
    accentColor = 0xfbbf24; // Gold saree border
  } else if (attire === 'police') {
    topColor = 0x9e8b5c; // Dilli Police khaki
    bottomColor = 0x8d7b4f;
    accentColor = 0x272017;
  } else if (attire === 'gang') {
    topColor = 0x1f1d1d; // Dark vest over kurta
    bottomColor = 0x2f2523;
    accentColor = 0xef4444; // Red bandana
  } else if (attire === 'dealer') {
    topColor = 0x450a0a;
    bottomColor = 0x1c1917;
    accentColor = 0xfbbf24;
  }

  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.78 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: bottomColor, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 });

  // Grounded contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Legs (articulated from hip)
  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.72, 8), bottomMat);
    thigh.position.y = -0.36;
    thigh.castShadow = true;
    leg.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.29), shoeMat);
    shoe.position.set(0, -0.76, 0.05);
    leg.add(shoe);
    return leg;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  group.add(leftLeg, rightLeg);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.82;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.3), topMat);
  chest.position.y = 0.32;
  chest.castShadow = true;
  torso.add(chest);

  // Attire-specific layered garments
  if (attire === 'kurta' || attire === 'player') {
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.32), topMat);
    hem.position.y = 0.0;
    torso.add(hem);
    if (attire === 'player') {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.33), accentMat);
      collar.position.y = 0.62;
      torso.add(collar);
    }
  } else if (attire === 'saree') {
    // Flowing saree skirt wrap
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.37, 0.82, 10), topMat);
    skirt.position.y = -0.32;
    skirt.castShadow = true;
    torso.add(skirt);
    // Gold border trim
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.09, 10), accentMat);
    trim.position.y = -0.68;
    torso.add(trim);
    // Draped dupatta / pallu sash across torso
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.34), accentMat);
    sash.position.set(0.02, 0.36, 0.01);
    sash.rotation.z = 0.55;
    torso.add(sash);
  } else if (attire === 'police') {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.34), accentMat);
    belt.position.y = 0.08;
    torso.add(belt);
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 })
    );
    badge.position.set(0.14, 0.44, 0.16);
    torso.add(badge);
  } else if (attire === 'gang' || attire === 'dealer') {
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.025, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 })
    );
    chain.position.set(0, 0.56, 0.15);
    chain.rotation.x = Math.PI * 0.3;
    torso.add(chain);
  }
  group.add(torso);

  // Arms
  const makeArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 0.58, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.36, 8), topMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.28, 8), skinMat);
    forearm.position.y = -0.45;
    arm.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), skinMat);
    hand.position.y = -0.6;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  torso.add(leftArm, rightArm);

  // Weapon mount on right hand
  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0, -0.58, 0.14);
  rightArm.add(weaponAnchor);

  if (attire === 'police') {
    // Delhi Police lathi baton
    const lathi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 })
    );
    lathi.rotation.x = Math.PI / 2;
    lathi.position.z = 0.28;
    weaponAnchor.add(lathi);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skinMat);
  skull.position.y = 0.16;
  skull.castShadow = true;
  head.add(skull);

  // Hair / Headgear
  if (attire === 'kurta' && seed % 2 === 0) {
    // Colorful Indian Pagri Turban
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accentMat);
    turban.position.set(0, 0.25, -0.02);
    turban.scale.set(1.08, 0.78, 1.05);
    head.add(turban);
  } else if (attire === 'police') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.12, 10), topMat);
    cap.position.y = 0.31;
    head.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.2), accentMat);
    brim.position.set(0, 0.26, 0.14);
    head.add(brim);
  } else if (attire === 'gang' || attire === 'dealer') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), darkHairMat);
    hair.position.y = 0.18;
    head.add(hair);
    const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.08, 12), accentMat);
    bandana.position.y = 0.25;
    head.add(bandana);
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.075, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.15 })
    );
    shades.position.set(0, 0.18, 0.18);
    head.add(shades);
  } else if (attire === 'player') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), darkHairMat);
    hair.position.y = 0.19;
    head.add(hair);
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.07, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.95, roughness: 0.1 })
    );
    shades.position.set(0, 0.17, 0.18);
    head.add(shades);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.218, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), darkHairMat);
    hair.position.y = 0.18;
    head.add(hair);
    if (attire === 'saree') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), darkHairMat);
      bun.position.set(0, 0.16, -0.2);
      head.add(bun);
    }
  }

  torso.add(head);

  // Floating Anger Indicator (hidden unless NPC is provoked)
  const angerIcon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  angerIcon.position.set(0, 2.35, 0);
  angerIcon.visible = false;
  group.add(angerIcon);

  return { group, leftArm, rightArm, leftLeg, rightLeg, torso, head, weaponAnchor, angerIcon };
}

export function createWeaponMesh(weaponId: string): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.8 });
  if (weaponId === 'katta') {
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.42), steel);
    barrel.position.set(0, 0, 0.18);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.1), wood);
    grip.position.set(0, -0.1, 0.0);
    grip.rotation.x = 0.3;
    g.add(barrel, grip);
  } else if (weaponId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.34), steel);
    slide.position.set(0, 0, 0.14);
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 })
    );
    grip.position.set(0, -0.1, 0.02);
    g.add(slide, grip);
  } else if (weaponId === 'shotgun') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.36);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.38), wood);
    stock.position.set(0, -0.02, -0.08);
    g.add(barrel, stock);
  } else if (weaponId === 'ak47') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.56), steel);
    body.position.set(0, 0, 0.22);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, 0.62);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.1), steel);
    mag.position.set(0, -0.14, 0.28);
    mag.rotation.x = 0.25;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.32), wood);
    stock.position.set(0, -0.01, -0.18);
    g.add(body, barrel, mag, stock);
  }
  return g;
}

export function createVehicleMesh(
  type: VehicleType,
  textures: DelhiTextures,
  colorHex = 0xdc2626
): { group: THREE.Group; wheels: THREE.Object3D[]; riderSeatY: number } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.16,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f2937,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const makeWheel = (r: number, w: number, x: number, y: number, z: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.03, 8), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, hub);
    group.add(wg);
    wheels.push(wg);
  };

  let riderSeatY = 0.8;

  // Ground shadow blob
  const sx = type === 'truck' ? 3.5 : type === 'car' ? 2.9 : type === 'auto' ? 2.2 : 1.4;
  const sz = type === 'truck' ? 8.2 : type === 'car' ? 5.0 : type === 'auto' ? 3.4 : 2.5;
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sz),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  group.add(sh);

  if (type === 'auto') {
    // Classic Delhi Green & Yellow Auto-Rickshaw
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48, metalness: 0.2 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.52, metalness: 0.15 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 2.5), greenMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    group.add(chassis);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.85), greenMat);
    nose.position.set(0, 0.78, 1.05);
    nose.castShadow = true;
    group.add(nose);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.12), glassMat);
    windshield.position.set(0, 1.42, 0.92);
    windshield.rotation.x = -0.18;
    group.add(windshield);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 2.38), yellowMat);
    canopy.position.set(0, 1.92, -0.08);
    canopy.castShadow = true;
    group.add(canopy);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.05, 0.16), yellowMat);
    backWall.position.set(0, 1.32, -1.16);
    group.add(backWall);

    [
      [-0.66, 0.86],
      [0.66, 0.86],
      [-0.66, -1.1],
      [0.66, -1.1],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), chromeMat);
      p.position.set(px, 1.35, pz);
      group.add(p);
    });

    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), headLightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.84, 1.5);
    group.add(hl);

    // 3 wheels
    makeWheel(0.32, 0.18, 0, 0.32, 1.12);
    makeWheel(0.32, 0.2, -0.74, 0.32, -0.82);
    makeWheel(0.32, 0.2, 0.74, 0.32, -0.82);
    riderSeatY = 0.6;
  } else if (type === 'bullet') {
    // Iconic Royal Enfield Bullet 350 cruiser
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x171717,
      metalness: 0.75,
      roughness: 0.22,
      clearcoat: 1.0,
    });
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.88), bodyMat);
    tank.position.set(0, 0.96, 0.25);
    tank.castShadow = true;
    group.add(tank);

    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.09, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xd9a430, metalness: 0.9, roughness: 0.2 })
    );
    badge.position.set(0, 0.98, 0.25);
    group.add(badge);

    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.78),
      new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.75 })
    );
    seat.position.set(0, 0.84, -0.45);
    group.add(seat);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.4, 1.3), bodyMat);
    frame.position.set(0, 0.6, 0);
    group.add(frame);

    // Chrome exhaust silencer
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.35, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.24, 0.46, -0.35);
    group.add(exhaust);

    // Front forks & wide handlebars
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), chromeMat);
    fork.position.set(0, 0.78, 0.8);
    fork.rotation.x = -0.32;
    group.add(fork);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.86, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.18, 0.62);
    group.add(handlebar);

    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.16, 12), headLightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 1.0, 0.88);
    group.add(hl);

    makeWheel(0.42, 0.14, 0, 0.42, 0.92);
    makeWheel(0.42, 0.16, 0, 0.42, -0.82);
    riderSeatY = 0.86;
  } else if (type === 'cycle') {
    // Classic Hero Cycle Roadster
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.4 });
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), frameMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(0, 0.82, 0.02);
    group.add(topBar);

    const downBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 6), frameMat);
    downBar.rotation.x = Math.PI * 0.25;
    downBar.position.set(0, 0.56, 0.28);
    group.add(downBar);

    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 6), chromeMat);
    seatPost.position.set(0, 0.78, -0.25);
    group.add(seatPost);

    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.09, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.85 })
    );
    saddle.position.set(0, 1.02, -0.28);
    group.add(saddle);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 6), chromeMat);
    stem.position.set(0, 0.85, 0.52);
    group.add(stem);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.62, 6), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.14, 0.48);
    group.add(bar);

    const basket = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.5 })
    );
    basket.position.set(0, 0.92, 0.68);
    group.add(basket);

    // Thin roadster wheels
    const makeThinWheel = (z: number) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0.42, z);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.036, 8, 18), tireMat);
      rim.rotation.y = Math.PI / 2;
      wg.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 6), chromeMat);
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);
      group.add(wg);
      wheels.push(wg);
    };
    makeThinWheel(0.76);
    makeThinWheel(-0.72);
    riderSeatY = 0.92;
  } else if (type === 'truck') {
    // Iconic Decorated Indian Tata Highway Truck ("HORN OK PLEASE")
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.25 });
    const trimBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.45, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 })
    );
    chassis.position.y = 0.78;
    group.add(chassis);

    // Decorated Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.35, 2.1), cabMat);
    cab.position.set(0, 2.05, 2.45);
    cab.castShadow = true;
    group.add(cab);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.48, 0.65), trimBlue);
    crown.position.set(0, 3.38, 2.95);
    group.add(crown);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.88, 0.14), glassMat);
    windshield.position.set(0, 2.52, 3.52);
    group.add(windshield);

    // Massive Cargo Box
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.75, 4.95), cargoMat);
    cargo.position.set(0, 2.38, -1.25);
    cargo.castShadow = true;
    group.add(cargo);

    const tarpTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.78, 0.45, 5.0),
      new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.82 })
    );
    tarpTop.position.set(0, 3.85, -1.25);
    group.add(tarpTop);

    // Painted "HORN OK PLEASE" back door panel
    const backArt = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.45),
      new THREE.MeshStandardMaterial({ map: textures.truckBack, roughness: 0.65 })
    );
    backArt.rotation.y = Math.PI;
    backArt.position.set(0, 2.35, -3.76);
    group.add(backArt);

    // Dual headlights & taillights
    [-0.9, 0.9].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.1), headLightMat);
      hl.position.set(lx, 1.32, 3.53);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.1), tailLightMat);
      tl.position.set(lx, 1.05, -3.76);
      group.add(tl);
    });

    // 6 heavy tires
    makeWheel(0.56, 0.34, -1.24, 0.56, 2.38);
    makeWheel(0.56, 0.34, 1.24, 0.56, 2.38);
    makeWheel(0.56, 0.42, -1.22, 0.56, -0.75);
    makeWheel(0.56, 0.42, 1.22, 0.56, -0.75);
    makeWheel(0.56, 0.42, -1.22, 0.56, -2.28);
    makeWheel(0.56, 0.42, 1.22, 0.56, -2.28);
    riderSeatY = 1.65;
  } else {
    // Delhi Sedan Car (metallic clearcoat PBR)
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 4.35), paintMat);
    body.position.y = 0.68;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.66, 2.18), paintMat);
    cabin.position.set(0, 1.32, -0.18);
    cabin.castShadow = true;
    group.add(cabin);

    const windows = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.48, 1.92), glassMat);
    windows.position.set(0, 1.31, -0.18);
    group.add(windows);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.22, 4.46), chromeMat);
    bumper.position.y = 0.42;
    group.add(bumper);

    [-0.68, 0.68].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), headLightMat);
      hl.position.set(lx, 0.78, 2.2);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.08), tailLightMat);
      tl.position.set(lx, 0.78, -2.2);
      group.add(tl);
    });

    makeWheel(0.38, 0.24, -0.98, 0.38, 1.36);
    makeWheel(0.38, 0.24, 0.98, 0.38, 1.36);
    makeWheel(0.38, 0.24, -0.98, 0.38, -1.36);
    makeWheel(0.38, 0.24, 0.98, 0.38, -1.36);
    riderSeatY = 0.6;
  }

  return { group, wheels, riderSeatY };
}

export function createDogMesh(seed: number): {
  group: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Mesh[];
} {
  const coats = [0xc28a52, 0x8b5a2b, 0xd4a373, 0x5c3c24, 0xe6ccb2];
  const mat = new THREE.MeshStandardMaterial({ color: coats[seed % coats.length], roughness: 0.9 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.5 });

  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.88), mat);
  body.position.set(0, 0.48, 0);
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), mat);
  head.position.set(0, 0.72, 0.44);
  head.castShadow = true;
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), mat);
  snout.position.set(0, 0.66, 0.66);
  group.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), noseMat);
  nose.position.set(0, 0.69, 0.78);
  group.add(nose);

  [-0.14, 0.14].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.1), mat);
    ear.position.set(ex, 0.86, 0.38);
    ear.rotation.z = ex < 0 ? 0.35 : -0.35;
    group.add(ear);
  });

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.42, 6), mat);
  tail.position.set(0, 0.68, -0.48);
  tail.rotation.x = -0.65;
  group.add(tail);

  const legs: THREE.Mesh[] = [];
  [
    [-0.14, 0.3],
    [0.14, 0.3],
    [-0.14, -0.3],
    [0.14, -0.3],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), mat);
    leg.position.set(lx, 0.17, lz);
    leg.castShadow = true;
    group.add(leg);
    legs.push(leg);
  });

  // Subtle amber rescue marker ring underneath stray dogs so players spot them
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 18),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  return { group, tail, legs };
}

export function createHeartMarker(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.12);
  shape.bezierCurveTo(0, 0.28, -0.24, 0.28, -0.24, 0.08);
  shape.bezierCurveTo(-0.24, -0.08, 0, -0.22, 0, -0.3);
  shape.bezierCurveTo(0, -0.22, 0.24, -0.08, 0.24, 0.08);
  shape.bezierCurveTo(0.24, 0.28, 0, 0.28, 0, 0.12);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(1.35);
  g.add(mesh);
  return g;
}
