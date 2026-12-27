export type GameMode =
  | 'title'
  | 'playing'
  | 'fighting'
  | 'metro'
  | 'shop'
  | 'transit'
  | 'wasted';

export type VehicleType = 'car' | 'auto' | 'bullet' | 'cycle' | 'truck';

export type WeaponId = 'fists' | 'katta' | 'pistol' | 'shotgun' | 'ak47';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  price: number;
  damage: number;
  fireRate: number; // shots per second
  range: number;
  spread: number;
  pellets: number;
  slot: number;
  tagline: string;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'fists',
    name: 'Fists',
    price: 0,
    damage: 18,
    fireRate: 2.2,
    range: 3.0,
    spread: 0,
    pellets: 1,
    slot: 1,
    tagline: 'Triggers Tekken street duels on hit',
  },
  {
    id: 'katta',
    name: 'Desi Katta',
    price: 3500,
    damage: 58,
    fireRate: 1.0,
    range: 46,
    spread: 0.045,
    pellets: 1,
    slot: 2,
    tagline: 'Heavy punch, raw Old Delhi steel',
  },
  {
    id: 'pistol',
    name: '9mm Pistol',
    price: 6000,
    damage: 34,
    fireRate: 3.2,
    range: 62,
    spread: 0.025,
    pellets: 1,
    slot: 3,
    tagline: 'Crisp semi-auto, reliable accuracy',
  },
  {
    id: 'shotgun',
    name: 'Pump Shotgun',
    price: 11000,
    damage: 22,
    fireRate: 1.15,
    range: 34,
    spread: 0.14,
    pellets: 6,
    slot: 4,
    tagline: 'Wide buckshot spread for gang crowds',
  },
  {
    id: 'ak47',
    name: 'AK-47',
    price: 18000,
    damage: 30,
    fireRate: 8.0,
    range: 78,
    spread: 0.04,
    pellets: 1,
    slot: 5,
    tagline: 'Rapid-fire heavy rifle',
  },
];

export interface VehicleSpec {
  type: VehicleType;
  label: string;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  mass: number;
  halfWidth: number;
  halfLength: number;
  hornType: 'car' | 'auto' | 'bullet' | 'cycle' | 'truck';
}

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  car: {
    type: 'car',
    label: 'Delhi Sedan',
    maxSpeed: 34,
    reverseSpeed: 12,
    accel: 19,
    brake: 30,
    turnRate: 2.3,
    mass: 1.4,
    halfWidth: 1.1,
    halfLength: 2.25,
    hornType: 'car',
  },
  auto: {
    type: 'auto',
    label: 'Auto-Rickshaw',
    maxSpeed: 24,
    reverseSpeed: 8,
    accel: 18,
    brake: 26,
    turnRate: 3.1,
    mass: 0.85,
    halfWidth: 0.82,
    halfLength: 1.45,
    hornType: 'auto',
  },
  bullet: {
    type: 'bullet',
    label: 'Royal Enfield Bullet',
    maxSpeed: 38,
    reverseSpeed: 6,
    accel: 24,
    brake: 28,
    turnRate: 3.0,
    mass: 0.55,
    halfWidth: 0.48,
    halfLength: 1.15,
    hornType: 'bullet',
  },
  cycle: {
    type: 'cycle',
    label: 'Hero Cycle',
    maxSpeed: 15,
    reverseSpeed: 4,
    accel: 14,
    brake: 22,
    turnRate: 3.4,
    mass: 0.25,
    halfWidth: 0.36,
    halfLength: 0.92,
    hornType: 'cycle',
  },
  truck: {
    type: 'truck',
    label: 'Tata Highway Truck',
    maxSpeed: 23,
    reverseSpeed: 9,
    accel: 10.5,
    brake: 18,
    turnRate: 1.55,
    mass: 4.5,
    halfWidth: 1.42,
    halfLength: 3.85,
    hornType: 'truck',
  },
};

export interface MonumentInfo {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  color: string;
  kind: 'monument' | 'bank' | 'gang' | 'park' | 'market';
}

export interface MetroStation {
  id: string;
  name: string;
  line: 'Yellow' | 'Blue' | 'Violet';
  lineColor: string;
  x: number;
  z: number;
  landmark: string;
}

export const MONUMENTS: MonumentInfo[] = [
  { id: 'cp', name: 'Connaught Place', subtitle: 'Central Circle', x: 0, z: 0, color: '#f4efe6', kind: 'monument' },
  { id: 'india_gate', name: 'India Gate', subtitle: 'Kartavya Path', x: 0, z: 112, color: '#d89b63', kind: 'monument' },
  { id: 'red_fort', name: 'Red Fort', subtitle: 'Lal Qila', x: 0, z: -118, color: '#b4493b', kind: 'monument' },
  { id: 'qutub', name: 'Qutub Minar', subtitle: 'Mehrauli Complex', x: -120, z: 96, color: '#c46a4a', kind: 'monument' },
  { id: 'lotus', name: 'Lotus Temple', subtitle: 'Kalkaji Gardens', x: 118, z: 96, color: '#f3f2ee', kind: 'monument' },
  { id: 'bank', name: 'State Bank of Dilli', subtitle: 'Vault Heist', x: 64, z: -18, color: '#f59e0b', kind: 'bank' },
  { id: 'gang', name: 'Yamuna Gang Lane', subtitle: 'Arms Dealer', x: 112, z: -96, color: '#ef4444', kind: 'gang' },
  { id: 'lodhi', name: 'Lodhi Garden', subtitle: 'Lovers Point', x: -72, z: 14, color: '#4d9b58', kind: 'park' },
  { id: 'bazaar', name: 'Chandni Chowk', subtitle: 'Old Delhi Market', x: -64, z: -86, color: '#eab308', kind: 'market' },
];

export const METRO_STATIONS: MetroStation[] = [
  {
    id: 'rajiv_chowk',
    name: 'Rajiv Chowk',
    line: 'Blue',
    lineColor: '#2563eb',
    x: -24,
    z: -36,
    landmark: 'Connaught Place & Bank',
  },
  {
    id: 'chandni_chowk',
    name: 'Chandni Chowk',
    line: 'Yellow',
    lineColor: '#eab308',
    x: -28,
    z: -102,
    landmark: 'Red Fort & Gang Lane',
  },
  {
    id: 'central_sec',
    name: 'Central Secretariat',
    line: 'Violet',
    lineColor: '#9333ea',
    x: -26,
    z: 88,
    landmark: 'India Gate & Lodhi Garden',
  },
  {
    id: 'qutub_stn',
    name: 'Qutub Minar',
    line: 'Yellow',
    lineColor: '#eab308',
    x: -96,
    z: 76,
    landmark: 'Mehrauli Monument',
  },
  {
    id: 'kalkaji',
    name: 'Kalkaji Mandir',
    line: 'Violet',
    lineColor: '#9333ea',
    x: 92,
    z: 72,
    landmark: 'Lotus Temple',
  },
];

export interface MiniMapEntity {
  x: number;
  z: number;
  kind: 'dog' | 'couple' | 'police' | 'gang' | 'vehicle';
}

export interface FightHudState {
  playerHp: number;
  playerMaxHp: number;
  playerName: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyName: string;
  enemyAttire: string;
  timer: number;
  combo: number;
  specialCharge: number; // 0 to 100
  banner: string | null; // e.g. 'ROUND 1', 'FIGHT!', 'KO!', 'UPPERCUT!'
  playerBlocking: boolean;
  enemyBlocking: boolean;
  rewardCash: number;
}

export interface ToastNotice {
  id: number;
  text: string;
  accent: 'gold' | 'green' | 'red' | 'blue';
}

export interface BankState {
  available: boolean;
  cooldownLeft: number;
  progress: number; // 0..1 while looting
}

export interface PlayerStats {
  banksLooted: number;
  dogsCaught: number;
  couplesFined: number;
  fightsWon: number;
}

export interface HudSnapshot {
  mode: GameMode;
  cash: number;
  health: number;
  maxHealth: number;
  wanted: number; // 0..3
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  currentVehicle: { label: string; speedKmh: number; type: VehicleType } | null;
  areaName: string;
  areaSubtitle: string;
  prompt: string | null;
  promptKey: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  entities: MiniMapEntity[];
  fight: FightHudState | null;
  bank: BankState;
  transitTarget: string | null;
  nearestStationId: string | null;
  muted: boolean;
  toast: ToastNotice | null;
  stats: PlayerStats;
}
