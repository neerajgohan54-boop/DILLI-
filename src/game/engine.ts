import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sound } from './audio';
import {
  AttireKind,
  CharacterParts,
  createCharacter,
  createDogMesh,
  createHeartMarker,
  createVehicleMesh,
  createWeaponMesh,
} from './entities';
import { createDelhiTextures, DelhiTextures } from './textures';
import {
  FightHudState,
  GameMode,
  HudSnapshot,
  METRO_STATIONS,
  MiniMapEntity,
  MONUMENTS,
  PlayerStats,
  ToastNotice,
  VEHICLE_SPECS,
  VehicleType,
  WeaponId,
  WEAPONS,
} from './types';
import { buildDelhiWorld, ColliderBox, WorldRefs } from './worldBuilder';

const STORAGE_KEY = 'dilli_heat_save_v1';

interface SaveData {
  cash: number;
  ownedWeapons: WeaponId[];
  stats: PlayerStats;
}

interface VehicleEntity {
  id: number;
  type: VehicleType;
  label: string;
  mesh: THREE.Group;
  wheels: THREE.Object3D[];
  riderSeatY: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  isParked: boolean;
  aiDir: number;
  aiAxis: 'x' | 'z';
  aiLane: number;
}

interface NpcEntity {
  id: number;
  name: string;
  attire: AttireKind;
  parts: CharacterParts;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  wanderTimer: number;
  targetYaw: number;
  angry: boolean;
  dead: boolean;
  respawnTimer: number;
  attackCooldown: number;
  walkPhase: number;
  homeX: number;
  homeZ: number;
  isDealer?: boolean;
}

interface DogEntity {
  id: number;
  group: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Mesh[];
  x: number;
  z: number;
  yaw: number;
  targetYaw: number;
  timer: number;
  caught: boolean;
  respawnTimer: number;
  runPhase: number;
}

interface CoupleEntity {
  id: number;
  group: THREE.Group;
  a: CharacterParts;
  b: CharacterParts;
  heart: THREE.Group;
  x: number;
  z: number;
  caught: boolean;
  fleeTimer: number;
  respawnTimer: number;
  baseX: number;
  baseZ: number;
}

interface TracerFX {
  line: THREE.Line;
  life: number;
}

interface SparkFX {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface CashDrop {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  amount: number;
  life: number;
}

interface ActiveFight {
  enemy: NpcEntity;
  originX: number;
  originZ: number;
  axisAngle: number; // Fighter line angle (player at -pos, enemy at +pos)
  playerPos: number; // signed distance from center (negative)
  enemyPos: number; // signed distance from center (positive)
  playerHp: number;
  enemyHp: number;
  timer: number;
  combo: number;
  comboDecay: number;
  specialCharge: number;
  playerAnim: 'idle' | 'jab' | 'kick' | 'uppercut' | 'hit' | 'block' | 'ko';
  playerAnimTimer: number;
  enemyAnim: 'idle' | 'jab' | 'kick' | 'hit' | 'block' | 'ko';
  enemyAnimTimer: number;
  playerBlocking: boolean;
  enemyBlocking: boolean;
  enemyAiTimer: number;
  hitStop: number;
  banner: string | null;
  bannerTimer: number;
  ended: boolean;
  endTimer: number;
  rewardCash: number;
}

const INDIAN_MALE_NAMES = [
  'Raju Bhai',
  'Vikramjeet',
  'Bunty Sharma',
  'Arjun Yadav',
  'Chintu Verma',
  'Deepak Chaudhary',
  'Guddu Pandit',
  'Karan Gill',
];
const INDIAN_FEMALE_NAMES = ['Priya', 'Pooja', 'Neha', 'Sunita', 'Kavita', 'Anjali'];
const GANG_NAMES = ['Rocky Bawana', 'Kala Jatheri', 'Tiger Najafgarh', 'Billa Old Dilli'];

// Pre-allocated math helpers to keep render loop GC-free
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DilliGameEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: DelhiTextures;
  private world: WorldRefs;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;

  // Game State
  private mode: GameMode = 'title';
  private cash = 4500;
  private health = 100;
  private maxHealth = 100;
  private wanted = 0;
  private wantedDecay = 0;
  private ownedWeapons: WeaponId[] = ['fists'];
  private equippedWeapon: WeaponId = 'fists';
  private stats: PlayerStats = {
    banksLooted: 0,
    dogsCaught: 0,
    couplesFined: 0,
    fightsWon: 0,
  };

  // Player
  private playerParts: CharacterParts;
  private playerWeaponMesh: THREE.Group | null = null;
  private playerX = 0;
  private playerZ = 42;
  private playerYaw = Math.PI;
  private playerWalkPhase = 0;
  private playerPunchTimer = 0;
  private currentVehicle: VehicleEntity | null = null;
  private fireCooldown = 0;
  private muzzleLight: THREE.PointLight;
  private muzzleTimer = 0;

  // Camera tracking
  private camYaw = Math.PI;
  private camPitch = 0.28;
  private cameraShake = 0;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Entities
  private vehicles: VehicleEntity[] = [];
  private npcs: NpcEntity[] = [];
  private dogs: DogEntity[] = [];
  private couples: CoupleEntity[] = [];
  private tracers: TracerFX[] = [];
  private sparks: SparkFX[] = [];
  private cashDrops: CashDrop[] = [];
  private fight: ActiveFight | null = null;

  // Bank Heist state
  private bankCooldown = 0;
  private bankProgress = 0;
  private bankLooting = false;

  // Transit state
  private transitTimer = 0;
  private transitTargetName: string | null = null;
  private transitDest: { x: number; z: number } | null = null;

  // Toast notifications
  private toast: ToastNotice | null = null;
  private toastSeq = 0;
  private toastTimer = 0;

  // Input state
  private keys = new Set<string>();
  private metroT = 0;

  // Context interaction
  private activeAction: (() => void) | null = null;
  private activePrompt: string | null = null;
  private activePromptKey: string | null = null;
  private nearestStationId: string | null = null;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.loadSave();

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Golden-hour Delhi Scene
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdcb98f);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xdcb98f, 0.0046);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.2, 650);

    // Studio procedural reflections for chrome, cars, marble, and glass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm Golden-Hour Lighting Rig (3-point outdoor setup)
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x705c49, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffdfa3, 2.2);
    sun.position.set(110, 145, 78);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 380;
    const d = 145;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x9bc4e8, 0.55);
    rim.position.set(-90, 55, -120);
    this.scene.add(rim);

    // Textures & World
    this.textures = createDelhiTextures(this.renderer);
    this.world = buildDelhiWorld(this.textures);
    this.scene.add(this.world.group);

    // Player
    this.playerParts = createCharacter('player', this.textures, 0);
    this.playerParts.group.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.playerParts.group);

    this.muzzleLight = new THREE.PointLight(0xffb703, 0, 12);
    this.scene.add(this.muzzleLight);

    // Populate Delhi!
    this.spawnVehicles();
    this.spawnNpcs();
    this.spawnDogs();
    this.spawnCouples();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHud();
    this.lastTime = performance.now();
    this.tick();
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<SaveData>;
      if (typeof data.cash === 'number' && data.cash >= 0) this.cash = data.cash;
      if (Array.isArray(data.ownedWeapons) && data.ownedWeapons.length > 0) {
        this.ownedWeapons = Array.from(new Set(['fists', ...data.ownedWeapons]));
      }
      if (data.stats) {
        this.stats = {
          banksLooted: data.stats.banksLooted || 0,
          dogsCaught: data.stats.dogsCaught || 0,
          couplesFined: data.stats.couplesFined || 0,
          fightsWon: data.stats.fightsWon || 0,
        };
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  private persistSave() {
    try {
      const data: SaveData = {
        cash: Math.round(this.cash),
        ownedWeapons: this.ownedWeapons,
        stats: this.stats,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  private notify(text: string, accent: ToastNotice['accent'] = 'gold') {
    this.toast = { id: ++this.toastSeq, text, accent };
    this.toastTimer = 3.2;
  }

  private spawnVehicles() {
    let vid = 1;
    const addVeh = (
      type: VehicleType,
      x: number,
      z: number,
      yaw: number,
      isParked: boolean,
      colorHex = 0xdc2626,
      aiAxis: 'x' | 'z' = 'z',
      aiDir = 1
    ) => {
      const built = createVehicleMesh(type, this.textures, colorHex);
      built.group.position.set(x, 0, z);
      built.group.rotation.y = yaw;
      this.scene.add(built.group);
      this.vehicles.push({
        id: vid++,
        type,
        label: VEHICLE_SPECS[type].label,
        mesh: built.group,
        wheels: built.wheels,
        riderSeatY: built.riderSeatY,
        x,
        z,
        yaw,
        speed: 0,
        steerAngle: 0,
        isParked,
        aiDir,
        aiAxis,
        aiLane: aiAxis === 'z' ? x : z,
      });
    };

    // Immediate Hero Lineup right near Player spawn (CP South exit leading to India Gate!)
    addVeh('bullet', -5.5, 48, Math.PI, true);
    addVeh('auto', 5.5, 46, Math.PI, true);
    addVeh('cycle', -8.8, 44, Math.PI * 0.75, true);
    addVeh('truck', 9.8, 56, Math.PI, true);
    addVeh('car', 5.8, 36, Math.PI, true, 0xf8fafc);

    // Parked vehicles at every major Delhi landmark
    addVeh('bullet', 54, -10, -Math.PI / 2, true); // Near State Bank getaway!
    addVeh('car', 56, -26, 0, true, 0xb91c1c);
    addVeh('auto', 16, 102, Math.PI, true); // India Gate
    addVeh('cycle', -16, 100, 0.5, true);
    addVeh('truck', 96, -86, Math.PI * 0.5, true); // Gang Lane
    addVeh('bullet', 102, -88, -Math.PI * 0.4, true);
    addVeh('auto', -18, -96, Math.PI * 0.5, true); // Red Fort
    addVeh('car', 102, 86, -Math.PI * 0.3, true, 0x2563eb); // Lotus Temple
    addVeh('bullet', -102, 86, 0.8, true); // Qutub Minar
    addVeh('cycle', -58, 12, 0.2, true); // Lodhi Garden

    // Live cruising Delhi traffic on boulevards
    const carColors = [0xe2e8f0, 0xdc2626, 0x1d4ed8, 0x0f766e, 0xd97706];
    addVeh('car', 3.6, -58, 0, false, carColors[0], 'z', 1);
    addVeh('auto', -3.6, 74, Math.PI, false, carColors[1], 'z', -1);
    addVeh('truck', -58, 3.6, Math.PI / 2, false, carColors[2], 'x', 1);
    addVeh('car', 64, -3.6, -Math.PI / 2, false, carColors[3], 'x', -1);
    addVeh('bullet', -86, -28, 0, false, carColors[4], 'z', 1);
    addVeh('auto', 86, 40, Math.PI, false, 0x15803d, 'z', -1);
    addVeh('car', -40, 88, Math.PI / 2, false, 0x94a3b8, 'x', 1);
    addVeh('auto', 42, -86, -Math.PI / 2, false, 0x15803d, 'x', -1);
  }

  private spawnNpcs() {
    let nid = 1;
    const addNpc = (
      attire: AttireKind,
      x: number,
      z: number,
      name: string,
      seed: number,
      isDealer = false
    ) => {
      const parts = createCharacter(attire, this.textures, seed);
      parts.group.position.set(x, 0, z);
      this.scene.add(parts.group);
      const hp = attire === 'gang' ? 125 : attire === 'police' ? 115 : 85;
      this.npcs.push({
        id: nid++,
        name,
        attire,
        parts,
        x,
        z,
        yaw: Math.random() * Math.PI * 2,
        hp,
        maxHp: hp,
        speed: attire === 'police' ? 5.8 : attire === 'gang' ? 5.0 : 2.3,
        wanderTimer: Math.random() * 4,
        targetYaw: Math.random() * Math.PI * 2,
        angry: false,
        dead: false,
        respawnTimer: 0,
        attackCooldown: 0,
        walkPhase: Math.random() * 6,
        homeX: x,
        homeZ: z,
        isDealer,
      });
    };

    // Arms Dealer inside Gang Lane stall
    addNpc('dealer', 112, -100, 'Ustad Rafiq (Arms Dealer)', 2, true);

    // Gang members patrolling Old Delhi Gang Territory
    [
      [104, -92],
      [118, -92],
      [108, -82],
      [120, -84],
    ].forEach(([gx, gz], i) => {
      addNpc('gang', gx, gz, GANG_NAMES[i % GANG_NAMES.length], i + 3);
    });

    // Delhi Police guards near State Bank & India Gate
    [
      [58, -8],
      [70, -8],
      [-10, 98],
    ].forEach(([px, pz], i) => {
      addNpc('police', px, pz, `Inspector Singh #${i + 1}`, i + 1);
    });

    // Civilians in authentic Kurta-Pajama & Saree across Delhi
    const spots: [number, number][] = [
      [-10, 50],
      [12, 48],
      [-14, 102],
      [14, 102],
      [-12, -98],
      [12, -96],
      [-64, -76],
      [-52, -80],
      [-62, 18],
      [-82, 10],
      [106, 80],
      [128, 78],
      [-106, 82],
      [-128, 78],
      [34, 16],
      [-34, -18],
      [18, -32],
      [-18, 32],
    ];
    spots.forEach(([x, z], i) => {
      const isWoman = i % 2 === 1;
      const attire: AttireKind = isWoman ? 'saree' : 'kurta';
      const name = isWoman
        ? INDIAN_FEMALE_NAMES[i % INDIAN_FEMALE_NAMES.length]
        : INDIAN_MALE_NAMES[i % INDIAN_MALE_NAMES.length];
      addNpc(attire, x, z, name, i);
    });
  }

  private spawnDogs() {
    const spots: [number, number][] = [
      [-12, 58],
      [14, 62],
      [-64, 24],
      [-78, 22],
      [10, -82],
      [-54, -72],
      [48, -28],
      [-104, 104],
      [104, 112],
      [28, 92],
    ];
    spots.forEach(([x, z], i) => {
      const built = createDogMesh(i);
      built.group.position.set(x, 0, z);
      this.scene.add(built.group);
      this.dogs.push({
        id: i + 1,
        group: built.group,
        tail: built.tail,
        legs: built.legs,
        x,
        z,
        yaw: Math.random() * Math.PI * 2,
        targetYaw: Math.random() * Math.PI * 2,
        timer: 1 + Math.random() * 2,
        caught: false,
        respawnTimer: 0,
        runPhase: Math.random() * 6,
      });
    });
  }

  private spawnCouples() {
    // Cozy parks & monument corners for playful "Chalan / Busted" comedy mechanic
    const spots: [number, number][] = [
      [-66, 20], // Lodhi Garden 1
      [-80, 6], // Lodhi Garden 2
      [-18, 106], // India Gate lawns
      [19, 108], // India Gate lawns
      [-16, -104], // Red Fort garden edge
      [104, 110], // Lotus Garden
      [-112, 108], // Qutub complex
      [12, 10], // CP Central Park
    ];
    spots.forEach(([x, z], i) => {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const a = createCharacter('kurta', this.textures, i + 1);
      const b = createCharacter('saree', this.textures, i + 4);
      a.group.position.set(-0.34, 0, 0);
      a.group.rotation.y = Math.PI / 2;
      b.group.position.set(0.34, 0, 0);
      b.group.rotation.y = -Math.PI / 2;
      const heart = createHeartMarker();
      heart.position.set(0, 2.35, 0);
      group.add(a.group, b.group, heart);
      this.scene.add(group);
      this.couples.push({
        id: i + 1,
        group,
        a,
        b,
        heart,
        x,
        z,
        caught: false,
        fleeTimer: 0,
        respawnTimer: 0,
        baseX: x,
        baseZ: z,
      });
    });
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleMouseDown = (e: MouseEvent) => {
    sound.unlock();
    if (e.button === 2) {
      this.draggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (e.button === 0) {
      if (this.mode === 'fighting') {
        this.performFightMove('jab');
      } else if (this.mode === 'playing') {
        this.performPrimaryAttack();
      }
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.draggingLook || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.005;
    this.camPitch = clamp(this.camPitch + dy * 0.0035, 0.14, 0.65);
  };

  private handleMouseUp = () => {
    this.draggingLook = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (this.keys.has(code)) return;
    this.keys.add(code);
    sound.unlock();

    if (this.mode === 'playing') {
      if (code === 'KeyE' && this.activeAction) {
        this.activeAction();
      } else if (code === 'KeyF' || code === 'KeyG') {
        this.performPrimaryAttack();
      } else if (code === 'KeyH') {
        if (this.currentVehicle) {
          sound.playHorn(this.currentVehicle.type);
        }
      } else if (code === 'Digit1') this.equipWeapon('fists');
      else if (code === 'Digit2') this.equipWeapon('katta');
      else if (code === 'Digit3') this.equipWeapon('pistol');
      else if (code === 'Digit4') this.equipWeapon('shotgun');
      else if (code === 'Digit5') this.equipWeapon('ak47');
    } else if (this.mode === 'fighting') {
      if (code === 'KeyJ' || code === 'KeyZ') this.performFightMove('jab');
      else if (code === 'KeyK' || code === 'KeyX') this.performFightMove('kick');
      else if (code === 'KeyL' || code === 'KeyC' || code === 'Space') this.performFightMove('uppercut');
      else if (code === 'KeyQ' || code === 'Escape') this.exitFight(false);
    } else if (this.mode === 'metro' || this.mode === 'shop') {
      if (code === 'Escape') this.closeModal();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // ── Public UI Controls ──────────────────────────────────────────────────────
  public startGame() {
    sound.unlock();
    sound.playMetroChime();
    this.mode = 'playing';
    this.camYaw = this.playerYaw;
    this.notify('Welcome to Dilli! Grab a Bullet, Auto, Truck or hit the Bank.', 'gold');
    this.pushHud();
  }

  public restartAfterWasted() {
    this.health = this.maxHealth;
    this.wanted = 0;
    this.wantedDecay = 0;
    this.playerX = 0;
    this.playerZ = 42;
    this.currentVehicle = null;
    this.playerParts.group.visible = true;
    this.playerParts.group.position.set(this.playerX, 0, this.playerZ);
    this.mode = 'playing';
    this.notify('Back on the streets of Connaught Place.', 'blue');
    this.pushHud();
  }

  public toggleMute(): boolean {
    const next = !sound.isMuted();
    sound.setMuted(next);
    this.pushHud();
    return next;
  }

  public closeModal() {
    if (this.mode === 'metro' || this.mode === 'shop') {
      this.mode = 'playing';
      this.pushHud();
    }
  }

  public equipWeapon(id: WeaponId) {
    if (!this.ownedWeapons.includes(id)) {
      this.notify('Visit Old Dilli Gang Lane to buy this weapon.', 'red');
      return;
    }
    this.equippedWeapon = id;
    if (this.playerWeaponMesh) {
      this.playerParts.weaponAnchor.remove(this.playerWeaponMesh);
      this.playerWeaponMesh = null;
    }
    if (id !== 'fists') {
      this.playerWeaponMesh = createWeaponMesh(id);
      this.playerParts.weaponAnchor.add(this.playerWeaponMesh);
    }
    this.pushHud();
  }

  public buyWeapon(id: WeaponId) {
    const def = WEAPONS.find((w) => w.id === id);
    if (!def) return;
    if (this.ownedWeapons.includes(id)) {
      this.equipWeapon(id);
      this.notify(`${def.name} equipped.`, 'blue');
      return;
    }
    if (this.cash < def.price) {
      this.notify(`Need ₹${def.price.toLocaleString()} for ${def.name}.`, 'red');
      return;
    }
    this.cash -= def.price;
    this.ownedWeapons.push(id);
    this.equipWeapon(id);
    sound.playCash();
    this.persistSave();
    this.notify(`Bought ${def.name}! Press ${def.slot} to equip.`, 'green');
    this.pushHud();
  }

  public travelToStation(stationId: string) {
    const st = METRO_STATIONS.find((s) => s.id === stationId);
    if (!st) return;
    sound.playMetroChime();
    this.mode = 'transit';
    this.transitTargetName = st.name;
    this.transitDest = { x: st.x, z: st.z + 6 };
    this.transitTimer = 1.65;
    if (this.currentVehicle) {
      this.currentVehicle = null;
      this.playerParts.group.visible = true;
    }
    this.pushHud();
  }

  public triggerFightAction(move: 'jab' | 'kick' | 'uppercut') {
    if (this.mode === 'fighting') this.performFightMove(move);
  }

  public fleeFight() {
    if (this.mode === 'fighting') this.exitFight(false);
  }

  public getVehicleAt(v: VehicleEntity) {
    this.enterVehicle(v);
  }

  private enterVehicle(v: VehicleEntity) {
    this.currentVehicle = v;
    v.isParked = true;
    const isOpen = v.type === 'bullet' || v.type === 'cycle' || v.type === 'auto';
    this.playerParts.group.visible = isOpen;
    sound.playHorn(v.type);
    this.notify(`Stole ${v.label}! [H] Horn · [E] Exit`, 'gold');
  }

  private exitVehicle() {
    const v = this.currentVehicle;
    if (!v) return;
    v.speed *= 0.25;
    this.playerX = v.x + Math.cos(v.yaw) * (VEHICLE_SPECS[v.type].halfWidth + 1.15);
    this.playerZ = v.z - Math.sin(v.yaw) * (VEHICLE_SPECS[v.type].halfWidth + 1.15);
    this.playerYaw = v.yaw;
    this.playerParts.group.position.set(this.playerX, 0, this.playerZ);
    this.playerParts.group.visible = true;
    this.currentVehicle = null;
  }

  // ── Collision Resolution ────────────────────────────────────────────────────
  private resolveWorldCollision(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let nx = x;
    let nz = z;
    let hit = false;
    // Soft outer world boundary (surrounded by dense neem tree belt)
    const dist = Math.hypot(nx, nz);
    const maxR = this.world.worldRadius - 14;
    if (dist > maxR) {
      const s = maxR / dist;
      nx *= s;
      nz *= s;
      hit = true;
    }

    for (let i = 0; i < this.world.colliders.length; i++) {
      const c: ColliderBox = this.world.colliders[i];
      const closestX = clamp(nx, c.minX, c.maxX);
      const closestZ = clamp(nz, c.minZ, c.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        hit = true;
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = radius - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          // Inside box edge fallback
          nx += radius;
        }
      }
    }
    return { x: nx, z: nz, hit };
  }

  // ── Combat & Guns ───────────────────────────────────────────────────────────
  private spawnSparks(x: number, y: number, z: number, color = 0xfbbf24, count = 8) {
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 9
        ),
        life: 0.25 + Math.random() * 0.22,
      });
    }
  }

  private spawnCashDrop(x: number, z: number, amount: number) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.18, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.4 })
    );
    mesh.position.set(x, 0.35, z);
    this.scene.add(mesh);
    this.cashDrops.push({ mesh, x, z, amount, life: 30 });
  }

  private performPrimaryAttack() {
    if (this.currentVehicle) {
      sound.playHorn(this.currentVehicle.type);
      return;
    }
    const def = WEAPONS.find((w) => w.id === this.equippedWeapon)!;
    if (this.fireCooldown > 0) return;
    this.fireCooldown = 1 / def.fireRate;

    if (def.id === 'fists') {
      // Melee swing — triggers Tekken 1v1 duel if connecting with an NPC!
      this.playerPunchTimer = 0.28;
      let hitNpc: NpcEntity | null = null;
      let bestDist = 3.2;
      for (const npc of this.npcs) {
        if (npc.dead || npc.isDealer) continue;
        const dist = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
        if (dist < bestDist) {
          bestDist = dist;
          hitNpc = npc;
        }
      }
      if (hitNpc) {
        hitNpc.angry = true;
        hitNpc.parts.angerIcon.visible = true;
        this.spawnSparks(hitNpc.x, 1.35, hitNpc.z, 0xfbbf24, 10);
        sound.playHit(true, false);
        this.startFight(hitNpc);
      } else {
        sound.playHit(false, true);
      }
      return;
    }

    // Gun shot!
    sound.playGunshot(def.id);
    this.cameraShake = Math.max(this.cameraShake, def.id === 'shotgun' ? 0.32 : 0.14);
    this.muzzleTimer = 0.06;
    const fx = this.playerX + Math.sin(this.playerYaw) * 0.9;
    const fz = this.playerZ + Math.cos(this.playerYaw) * 0.9;
    this.muzzleLight.position.set(fx, 1.4, fz);
    this.muzzleLight.intensity = 18;

    // Alert nearby NPCs & bump heat
    this.wanted = Math.min(3, Math.max(this.wanted, 1));
    this.wantedDecay = 18;

    for (let p = 0; p < def.pellets; p++) {
      const spreadYaw = this.playerYaw + (Math.random() - 0.5) * def.spread;
      const dx = Math.sin(spreadYaw);
      const dz = Math.cos(spreadYaw);
      let endX = fx + dx * def.range;
      let endZ = fz + dz * def.range;
      let closestT = def.range;
      let hitTarget: NpcEntity | null = null;

      for (const npc of this.npcs) {
        if (npc.dead || npc.isDealer) continue;
        const rx = npc.x - fx;
        const rz = npc.z - fz;
        const proj = rx * dx + rz * dz;
        if (proj < 0 || proj > closestT) continue;
        const perp = Math.abs(rx * dz - rz * dx);
        if (perp < 0.78) {
          closestT = proj;
          hitTarget = npc;
        }
      }

      if (hitTarget) {
        endX = fx + dx * closestT;
        endZ = fz + dz * closestT;
        hitTarget.hp -= def.damage;
        hitTarget.angry = true;
        hitTarget.parts.angerIcon.visible = true;
        this.spawnSparks(endX, 1.25, endZ, 0xef4444, 7);
        if (hitTarget.hp <= 0) {
          hitTarget.dead = true;
          hitTarget.respawnTimer = 20;
          hitTarget.parts.group.visible = false;
          const dropAmt = hitTarget.attire === 'gang' ? 1800 : hitTarget.attire === 'police' ? 1500 : 700;
          this.spawnCashDrop(hitTarget.x, hitTarget.z, dropAmt);
          this.notify(`Knocked down ${hitTarget.name}! Grab the cash.`, 'gold');
          if (hitTarget.attire === 'police') {
            this.wanted = Math.min(3, this.wanted + 1);
          }
        }
      }

      // Tracer line
      const pts = [new THREE.Vector3(fx, 1.38, fz), new THREE.Vector3(endX, 1.28, endZ)];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(lineGeo, lineMat);
      this.scene.add(line);
      this.tracers.push({ line, life: 0.08 });
    }
  }

  // ── Tekken-Style 1v1 Street Fight Mode ──────────────────────────────────────
  private startFight(enemy: NpcEntity) {
    if (this.mode === 'fighting') return;
    sound.playFightStart();
    this.mode = 'fighting';
    const axisAngle = Math.atan2(enemy.z - this.playerZ, enemy.x - this.playerX);
    const originX = (this.playerX + enemy.x) * 0.5;
    const originZ = (this.playerZ + enemy.z) * 0.5;
    this.playerParts.group.visible = true;
    enemy.parts.group.visible = true;

    const rewardCash = enemy.attire === 'gang' ? 3200 : enemy.attire === 'police' ? 2500 : 1200;

    this.fight = {
      enemy,
      originX,
      originZ,
      axisAngle,
      playerPos: -2.1,
      enemyPos: 2.1,
      playerHp: Math.max(40, this.health),
      enemyHp: enemy.maxHp,
      timer: 60,
      combo: 0,
      comboDecay: 0,
      specialCharge: 55,
      playerAnim: 'idle',
      playerAnimTimer: 0,
      enemyAnim: 'idle',
      enemyAnimTimer: 0,
      playerBlocking: false,
      enemyBlocking: false,
      enemyAiTimer: 0.9,
      hitStop: 0,
      banner: 'ROUND 1 — FIGHT!',
      bannerTimer: 1.35,
      ended: false,
      endTimer: 0,
      rewardCash,
    };
    this.syncFightTransforms();
    this.pushHud();
  }

  private performFightMove(move: 'jab' | 'kick' | 'uppercut') {
    const f = this.fight;
    if (!f || f.ended || f.playerAnimTimer > 0.08) return;
    if (move === 'uppercut' && f.specialCharge < 50) {
      move = 'kick';
    }
    if (move === 'uppercut') {
      f.specialCharge -= 50;
      f.playerPos = Math.min(f.enemyPos - 1.15, f.playerPos + 1.0);
    } else if (move === 'kick') {
      f.playerPos = Math.min(f.enemyPos - 1.15, f.playerPos + 0.55);
    } else {
      f.playerPos = Math.min(f.enemyPos - 1.05, f.playerPos + 0.28);
    }

    f.playerAnim = move;
    f.playerAnimTimer = move === 'jab' ? 0.24 : move === 'kick' ? 0.36 : 0.48;

    const gap = Math.abs(f.enemyPos - f.playerPos);
    const reach = move === 'uppercut' ? 2.8 : move === 'kick' ? 2.5 : 2.15;
    if (gap <= reach) {
      const blocked = f.enemyBlocking && move !== 'uppercut';
      const rawDmg = move === 'uppercut' ? 32 : move === 'kick' ? 18 : 11;
      const dmg = blocked ? Math.round(rawDmg * 0.25) : rawDmg;
      f.enemyHp = Math.max(0, f.enemyHp - dmg);
      f.specialCharge = Math.min(100, f.specialCharge + (blocked ? 6 : 16));
      f.hitStop = move === 'uppercut' ? 0.09 : move === 'kick' ? 0.06 : 0.035;
      this.cameraShake = move === 'uppercut' ? 0.45 : move === 'kick' ? 0.28 : 0.14;
      sound.playHit(move !== 'jab', blocked);

      const ex = f.originX + Math.cos(f.axisAngle) * f.enemyPos;
      const ez = f.originZ + Math.sin(f.axisAngle) * f.enemyPos;
      this.spawnSparks(ex, 1.35, ez, blocked ? 0x60a5fa : move === 'uppercut' ? 0xf97316 : 0xfbbf24, move === 'uppercut' ? 16 : 9);

      if (!blocked) {
        f.combo += 1;
        f.comboDecay = 2.0;
        f.enemyAnim = 'hit';
        f.enemyAnimTimer = move === 'uppercut' ? 0.42 : 0.22;
        f.enemyPos = Math.min(5.2, f.enemyPos + (move === 'uppercut' ? 1.4 : move === 'kick' ? 0.8 : 0.35));
        if (move === 'uppercut') {
          f.banner = 'UPPERCUT!';
          f.bannerTimer = 0.6;
        }
      }

      if (f.enemyHp <= 0) {
        f.ended = true;
        f.endTimer = 2.0;
        f.enemyAnim = 'ko';
        f.banner = 'K.O.!';
        f.bannerTimer = 2.2;
        sound.playKO();
      }
    } else {
      sound.playHit(false, true);
    }
  }

  private exitFight(playerWon: boolean) {
    const f = this.fight;
    if (!f) return;
    if (playerWon) {
      this.cash += f.rewardCash;
      this.stats.fightsWon += 1;
      sound.playCash();
      this.persistSave();
      f.enemy.dead = true;
      f.enemy.respawnTimer = 24;
      f.enemy.parts.group.visible = false;
      this.notify(`KO! Defeated ${f.enemy.name} (+₹${f.rewardCash.toLocaleString()})`, 'green');
      if (f.enemy.attire === 'police') {
        this.wanted = Math.min(3, this.wanted + 1);
        this.wantedDecay = 20;
      }
    } else {
      this.notify(`Left the fight with ${f.enemy.name}.`, 'blue');
    }
    this.health = Math.max(25, Math.round(f.playerHp));
    this.playerX = f.originX + Math.cos(f.axisAngle) * f.playerPos;
    this.playerZ = f.originZ + Math.sin(f.axisAngle) * f.playerPos;
    this.playerParts.torso.rotation.set(0, 0, 0);
    this.playerParts.leftArm.rotation.set(0, 0, 0);
    this.playerParts.rightArm.rotation.set(0, 0, 0);
    this.playerParts.leftLeg.rotation.set(0, 0, 0);
    this.playerParts.rightLeg.rotation.set(0, 0, 0);
    f.enemy.parts.torso.rotation.set(0, 0, 0);
    this.fight = null;
    this.mode = 'playing';
    this.pushHud();
  }

  private syncFightTransforms() {
    const f = this.fight;
    if (!f) return;
    const cos = Math.cos(f.axisAngle);
    const sin = Math.sin(f.axisAngle);
    const px = f.originX + cos * f.playerPos;
    const pz = f.originZ + sin * f.playerPos;
    const ex = f.originX + cos * f.enemyPos;
    const ez = f.originZ + sin * f.enemyPos;

    this.playerParts.group.position.set(px, f.playerAnim === 'uppercut' ? 0.45 * Math.sin((f.playerAnimTimer / 0.48) * Math.PI) : 0, pz);
    this.playerParts.group.rotation.y = Math.atan2(ex - px, ez - pz);

    f.enemy.parts.group.position.set(ex, f.enemyAnim === 'hit' ? 0.25 : 0, ez);
    f.enemy.parts.group.rotation.y = Math.atan2(px - ex, pz - ez);
    f.enemy.parts.angerIcon.visible = true;

    // Poses
    const animPose = (parts: CharacterParts, anim: string, t: number) => {
      parts.torso.rotation.set(0, 0, 0);
      parts.rightArm.rotation.set(0, 0, 0);
      parts.leftArm.rotation.set(0, 0, 0);
      parts.rightLeg.rotation.set(0, 0, 0);
      parts.leftLeg.rotation.set(0, 0, 0);
      if (anim === 'jab') {
        parts.rightArm.rotation.x = -1.55;
        parts.torso.rotation.y = -0.35;
      } else if (anim === 'kick') {
        parts.rightLeg.rotation.x = -1.45;
        parts.torso.rotation.x = -0.25;
      } else if (anim === 'uppercut') {
        parts.rightArm.rotation.x = -2.45;
        parts.torso.rotation.y = 0.4;
      } else if (anim === 'block') {
        parts.leftArm.rotation.x = -1.25;
        parts.rightArm.rotation.x = -1.25;
      } else if (anim === 'hit') {
        parts.torso.rotation.x = -0.45;
      } else if (anim === 'ko') {
        parts.torso.rotation.x = -1.45;
        parts.group.position.y = Math.max(-0.4, -0.4 + t * 0.1);
      } else {
        // Fighting guard bounce
        const bob = Math.sin(this.elapsed * 7) * 0.08;
        parts.leftArm.rotation.x = -0.9 + bob;
        parts.rightArm.rotation.x = -1.05 - bob;
      }
    };

    animPose(this.playerParts, f.playerBlocking && f.playerAnim === 'idle' ? 'block' : f.playerAnim, f.playerAnimTimer);
    animPose(f.enemy.parts, f.enemyBlocking && f.enemyAnim === 'idle' ? 'block' : f.enemyAnim, f.enemyAnimTimer);
  }

  private updateFight(dt: number) {
    const f = this.fight;
    if (!f) return;

    if (f.hitStop > 0) {
      f.hitStop -= dt;
      return;
    }

    if (f.bannerTimer > 0) {
      f.bannerTimer -= dt;
      if (f.bannerTimer <= 0 && !f.ended) f.banner = null;
    }

    if (f.ended) {
      f.endTimer -= dt;
      this.syncFightTransforms();
      if (f.endTimer <= 0) {
        if (f.enemyHp <= 0) {
          this.exitFight(true);
        } else {
          this.health = 0;
          this.fight = null;
          this.mode = 'wasted';
        }
      }
      return;
    }

    f.timer = Math.max(0, f.timer - dt);
    if (f.timer <= 0) {
      this.exitFight(f.playerHp >= f.enemyHp);
      return;
    }

    if (f.comboDecay > 0) {
      f.comboDecay -= dt;
      if (f.comboDecay <= 0) f.combo = 0;
    }

    f.specialCharge = Math.min(100, f.specialCharge + dt * 6);

    if (f.playerAnimTimer > 0) {
      f.playerAnimTimer -= dt;
      if (f.playerAnimTimer <= 0) f.playerAnim = 'idle';
    }
    if (f.enemyAnimTimer > 0) {
      f.enemyAnimTimer -= dt;
      if (f.enemyAnimTimer <= 0) f.enemyAnim = 'idle';
    }

    // Player step left/right (holding back acts as block!)
    const moveLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const moveRight = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    f.playerBlocking = moveLeft;
    if (f.playerAnim === 'idle') {
      if (moveLeft) f.playerPos = Math.max(-5.2, f.playerPos - 4.8 * dt);
      if (moveRight) f.playerPos = Math.min(f.enemyPos - 1.15, f.playerPos + 5.6 * dt);
    }

    // Enemy Tekken AI
    f.enemyAiTimer -= dt;
    const gap = f.enemyPos - f.playerPos;
    if (f.enemyAnim === 'idle') {
      if (gap > 2.2) {
        f.enemyPos -= 3.6 * dt;
        f.enemyBlocking = false;
      } else if (f.enemyAiTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.25) {
          f.enemyBlocking = true;
          f.enemyAiTimer = 0.65;
        } else {
          f.enemyBlocking = false;
          const isKick = roll > 0.65;
          f.enemyAnim = isKick ? 'kick' : 'jab';
          f.enemyAnimTimer = isKick ? 0.36 : 0.26;
          f.enemyAiTimer = f.enemy.attire === 'gang' ? 0.72 : 0.95;
          if (gap < 2.45) {
            const rawDmg = f.enemy.attire === 'gang' ? (isKick ? 14 : 9) : isKick ? 10 : 6;
            const dmg = f.playerBlocking ? Math.round(rawDmg * 0.25) : rawDmg;
            f.playerHp = Math.max(0, f.playerHp - dmg);
            sound.playHit(isKick, f.playerBlocking);
            this.cameraShake = f.playerBlocking ? 0.08 : 0.2;
            const px = f.originX + Math.cos(f.axisAngle) * f.playerPos;
            const pz = f.originZ + Math.sin(f.axisAngle) * f.playerPos;
            this.spawnSparks(px, 1.35, pz, f.playerBlocking ? 0x60a5fa : 0xef4444, 6);
            if (!f.playerBlocking) {
              f.playerAnim = 'hit';
              f.playerAnimTimer = 0.18;
            }
            if (f.playerHp <= 0) {
              f.ended = true;
              f.endTimer = 2.0;
              f.playerAnim = 'ko';
              f.banner = 'DEFEATED!';
              f.bannerTimer = 2.2;
              sound.playKO();
            }
          }
        }
      }
    }

    this.syncFightTransforms();

    // Cinematic side-scrolling Tekken camera!
    const mid = (f.playerPos + f.enemyPos) * 0.5;
    const mx = f.originX + Math.cos(f.axisAngle) * mid;
    const mz = f.originZ + Math.sin(f.axisAngle) * mid;
    const perpX = -Math.sin(f.axisAngle);
    const perpZ = Math.cos(f.axisAngle);
    const shake = (Math.random() - 0.5) * this.cameraShake;
    _vec3A.set(mx + perpX * 7.6 + shake, 2.35 + shake, mz + perpZ * 7.6);
    this.camera.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
    _vec3B.set(mx, 1.35, mz);
    this.camera.lookAt(_vec3B);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48, 8, dt);
    this.camera.updateProjectionMatrix();
  }

  // ── Main Frame Tick ─────────────────────────────────────────────────────────
  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.updateWorldAnimations(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) this.muzzleLight.intensity = 0;
    }
    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    if (this.mode === 'title') {
      // Sweeping golden-hour overview of Delhi landmarks & Metro
      const a = this.elapsed * 0.14;
      this.camera.position.set(Math.cos(a) * 68, 28 + Math.sin(a * 0.7) * 5, Math.sin(a) * 68 + 26);
      this.camera.lookAt(0, 6, 30);
    } else if (this.mode === 'transit') {
      this.transitTimer -= dt;
      // Show elevated Delhi Metro flying view during fast travel!
      const pt = this.world.metroCurve.getPoint(this.metroT);
      const ahead = this.world.metroCurve.getPoint((this.metroT + 0.04) % 1);
      this.camera.position.set(pt.x + 8, pt.y + 6, pt.z + 8);
      this.camera.lookAt(ahead.x, ahead.y, ahead.z);
      if (this.transitTimer <= 0 && this.transitDest) {
        this.playerX = this.transitDest.x;
        this.playerZ = this.transitDest.z;
        this.playerParts.group.position.set(this.playerX, 0, this.playerZ);
        this.mode = 'playing';
        this.notify(`Arrived at ${this.transitTargetName} Metro Station.`, 'blue');
        this.transitTargetName = null;
        this.transitDest = null;
        this.pushHud();
      }
    } else if (this.mode === 'fighting') {
      this.updateFight(dt);
    } else if (this.mode === 'playing') {
      this.updatePlayer(dt);
      this.updateTraffic(dt);
      this.updateNpcs(dt);
      this.updateDogs(dt);
      this.updateCouples(dt);
      this.updateBank(dt);
      this.updateCashDrops(dt);
      this.updateContextPrompt();
      this.updateCamera(dt);

      if (this.wanted > 0) {
        sound.playSirenTick(this.wanted);
        this.wantedDecay -= dt;
        if (this.wantedDecay <= 0) {
          this.wanted = Math.max(0, this.wanted - 1);
          this.wantedDecay = 16;
        }
      }
    }

    this.updateFX(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.09) {
      this.hudTimer = 0;
      this.pushHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateWorldAnimations(dt: number) {
    // Move the 4-car Delhi Metro train smoothly along the elevated viaduct
    this.metroT = (this.metroT + dt * 0.028) % 1;
    const pos = this.world.metroCurve.getPoint(this.metroT);
    const tangent = this.world.metroCurve.getTangent(this.metroT);
    this.world.metroTrain.position.set(pos.x, 10.65, pos.z);
    this.world.metroTrain.lookAt(pos.x + tangent.x, 10.65, pos.z + tangent.z);

    // Subtle waving tricolor flags
    this.world.tricolorFlags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(this.elapsed * 2.2 + idx) * 0.16;
    });

    // Flickering Amar Jawan Jyoti eternal flame
    const fs = 0.88 + Math.sin(this.elapsed * 14) * 0.15;
    this.world.flameMesh.scale.set(fs, 0.9 + Math.cos(this.elapsed * 17) * 0.18, fs);

    // Beacon visibility based on bank cooldown
    this.world.bankBeacon.visible = this.bankCooldown <= 0;
    this.world.bankVaultGlow.visible = this.bankCooldown <= 0;
    this.world.bankVaultGlow.rotation.y += dt * 1.1;
  }

  private updatePlayer(dt: number) {
    const forward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
                    (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const turn = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
                 (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    if (this.currentVehicle) {
      const v = this.currentVehicle;
      const spec = VEHICLE_SPECS[v.type];
      if (forward > 0) {
        v.speed = Math.min(spec.maxSpeed, v.speed + spec.accel * dt);
      } else if (forward < 0) {
        v.speed = Math.max(-spec.reverseSpeed, v.speed - spec.brake * dt);
      } else {
        v.speed *= Math.exp(-2.8 * dt);
        if (Math.abs(v.speed) < 0.08) v.speed = 0;
      }

      if (Math.abs(v.speed) > 0.35) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.yaw += turn * spec.turnRate * dirSign * dt * Math.min(1, Math.abs(v.speed) / 6);
      }

      const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
      const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
      const col = this.resolveWorldCollision(nx, nz, Math.max(spec.halfWidth, spec.halfLength * 0.65));
      v.x = col.x;
      v.z = col.z;
      if (col.hit) {
        v.speed *= -0.3;
        this.cameraShake = Math.min(0.35, Math.abs(v.speed) * 0.02);
      }

      v.mesh.position.set(v.x, 0, v.z);
      v.mesh.rotation.y = v.yaw;
      // Rotate wheels
      v.wheels.forEach((w) => {
        w.rotation.x += (v.speed * dt) / 0.42;
      });
      this.playerX = v.x;
      this.playerZ = v.z;
      this.playerYaw = v.yaw;
      this.camYaw = THREE.MathUtils.damp(this.camYaw, v.yaw, 5.5, dt);

      // Keep player visibly seated on open vehicles (Bullet, Hero Cycle, Auto)
      if (v.type === 'bullet' || v.type === 'cycle' || v.type === 'auto') {
        this.playerParts.group.visible = true;
        this.playerParts.group.position.set(v.x, v.riderSeatY - 0.55, v.z);
        this.playerParts.group.rotation.y = v.yaw;
        this.playerParts.leftLeg.rotation.x = -1.05;
        this.playerParts.rightLeg.rotation.x = -1.05;
        this.playerParts.leftArm.rotation.x = -0.95;
        this.playerParts.rightArm.rotation.x = -0.95;
      }

      sound.playEnginePulse(v.type, Math.abs(v.speed) / spec.maxSpeed);

      // Ramming NPCs makes them angry or knocks them flying!
      if (Math.abs(v.speed) > 6) {
        for (const npc of this.npcs) {
          if (npc.dead || npc.isDealer) continue;
          const dist = Math.hypot(npc.x - v.x, npc.z - v.z);
          if (dist < spec.halfWidth + 1.05) {
            npc.hp -= v.type === 'truck' ? 95 : 42;
            npc.angry = true;
            npc.parts.angerIcon.visible = true;
            this.spawnSparks(npc.x, 1.0, npc.z, 0xf59e0b, 8);
            sound.playHit(true, false);
            if (npc.hp <= 0) {
              npc.dead = true;
              npc.respawnTimer = 20;
              npc.parts.group.visible = false;
              this.spawnCashDrop(npc.x, npc.z, 650);
              this.wanted = Math.min(3, Math.max(this.wanted, 1));
              this.wantedDecay = 16;
            } else {
              npc.x += Math.sin(v.yaw) * 3.2;
              npc.z += Math.cos(v.yaw) * 3.2;
            }
          }
        }
      }
      return;
    }

    // On-foot movement relative to camera yaw
    const moveSpeed = sprint ? 11.4 : 6.8;
    let mx = 0;
    let mz = 0;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    const rx = Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);

    mx += fx * forward + rx * turn;
    mz += fz * forward + rz * turn;

    const moving = Math.hypot(mx, mz) > 0.1;
    if (moving) {
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      const targetYaw = Math.atan2(mx, mz);
      const diff = wrapAngle(targetYaw - this.playerYaw);
      this.playerYaw += diff * Math.min(1, dt * 12);

      const col = this.resolveWorldCollision(this.playerX + mx * moveSpeed * dt, this.playerZ + mz * moveSpeed * dt, 0.52);
      this.playerX = col.x;
      this.playerZ = col.z;
      this.playerWalkPhase += dt * (sprint ? 14 : 9);
    }

    // Animate player limbs
    const swing = moving ? Math.sin(this.playerWalkPhase) * (sprint ? 0.85 : 0.55) : 0;
    this.playerParts.leftLeg.rotation.x = swing;
    this.playerParts.rightLeg.rotation.x = -swing;
    this.playerParts.leftArm.rotation.x = -swing * 0.7;
    if (this.playerPunchTimer > 0) {
      this.playerPunchTimer -= dt;
      this.playerParts.rightArm.rotation.x = -1.65;
    } else if (this.equippedWeapon !== 'fists') {
      this.playerParts.rightArm.rotation.x = -1.25;
    } else {
      this.playerParts.rightArm.rotation.x = swing * 0.7;
    }

    this.playerParts.group.position.set(this.playerX, 0, this.playerZ);
    this.playerParts.group.rotation.y = this.playerYaw;
  }

  private updateTraffic(dt: number) {
    for (const v of this.vehicles) {
      if (v === this.currentVehicle || v.isParked) continue;
      const cruise = v.type === 'truck' ? 8.5 : v.type === 'auto' ? 10 : 12.5;
      if (v.aiAxis === 'z') {
        v.z += v.aiDir * cruise * dt;
        if (v.z > 142) v.z = -142;
        if (v.z < -142) v.z = 142;
        v.yaw = v.aiDir > 0 ? 0 : Math.PI;
      } else {
        v.x += v.aiDir * cruise * dt;
        if (v.x > 142) v.x = -142;
        if (v.x < -142) v.x = 142;
        v.yaw = v.aiDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      v.mesh.position.set(v.x, 0, v.z);
      v.mesh.rotation.y = v.yaw;
      v.wheels.forEach((w) => {
        w.rotation.x += (cruise * dt) / 0.42;
      });
    }
  }

  private updateNpcs(dt: number) {
    for (const npc of this.npcs) {
      if (npc.dead) {
        npc.respawnTimer -= dt;
        if (npc.respawnTimer <= 0) {
          npc.dead = false;
          npc.hp = npc.maxHp;
          npc.angry = false;
          npc.x = npc.homeX;
          npc.z = npc.homeZ;
          npc.parts.angerIcon.visible = false;
          npc.parts.group.visible = true;
        }
        continue;
      }

      if (npc.isDealer) {
        npc.parts.group.rotation.y = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        continue;
      }

      const distToPlayer = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
      const policeHostile = npc.attire === 'police' && this.wanted > 0 && distToPlayer < 45;
      const chasePlayer = (npc.angry && distToPlayer < 28) || policeHostile;

      if (chasePlayer && distToPlayer > 1.8) {
        const ang = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        npc.yaw = ang;
        const speed = npc.attire === 'police' ? 5.6 : 4.6;
        const col = this.resolveWorldCollision(
          npc.x + Math.sin(ang) * speed * dt,
          npc.z + Math.cos(ang) * speed * dt,
          0.45
        );
        npc.x = col.x;
        npc.z = col.z;
        npc.walkPhase += dt * 10;
        npc.parts.angerIcon.visible = true;
      } else if (chasePlayer && distToPlayer <= 2.1 && !this.currentVehicle) {
        npc.attackCooldown -= dt;
        if (npc.attackCooldown <= 0) {
          npc.attackCooldown = 1.1;
          this.health = Math.max(0, this.health - (npc.attire === 'police' ? 8 : 6));
          sound.playHit(false, false);
          this.cameraShake = 0.14;
          if (this.health <= 0) {
            this.mode = 'wasted';
          }
        }
      } else {
        npc.wanderTimer -= dt;
        if (npc.wanderTimer <= 0) {
          npc.wanderTimer = 2 + Math.random() * 4;
          const backToHome = Math.hypot(npc.x - npc.homeX, npc.z - npc.homeZ) > 16;
          npc.targetYaw = backToHome
            ? Math.atan2(npc.homeX - npc.x, npc.homeZ - npc.z)
            : Math.random() * Math.PI * 2;
        }
        const diff = wrapAngle(npc.targetYaw - npc.yaw);
        npc.yaw += diff * Math.min(1, dt * 3);
        const col = this.resolveWorldCollision(
          npc.x + Math.sin(npc.yaw) * 1.4 * dt,
          npc.z + Math.cos(npc.yaw) * 1.4 * dt,
          0.45
        );
        npc.x = col.x;
        npc.z = col.z;
        npc.walkPhase += dt * 4.5;
      }

      const swing = Math.sin(npc.walkPhase) * 0.45;
      npc.parts.leftLeg.rotation.x = swing;
      npc.parts.rightLeg.rotation.x = -swing;
      npc.parts.leftArm.rotation.x = -swing * 0.7;
      npc.parts.rightArm.rotation.x = swing * 0.7;
      npc.parts.angerIcon.rotation.y += dt * 3;
      npc.parts.group.position.set(npc.x, 0, npc.z);
      npc.parts.group.rotation.y = npc.yaw;
    }
  }

  private updateDogs(dt: number) {
    for (const dog of this.dogs) {
      if (dog.caught) {
        dog.respawnTimer -= dt;
        if (dog.respawnTimer <= 0) {
          dog.caught = false;
          dog.group.visible = true;
        }
        continue;
      }
      dog.timer -= dt;
      if (dog.timer <= 0) {
        dog.timer = 1.4 + Math.random() * 2.5;
        dog.targetYaw = Math.random() * Math.PI * 2;
      }
      const dist = Math.hypot(dog.x - this.playerX, dog.z - this.playerZ);
      let spd = 2.6;
      if (dist < 10) {
        // Playfully scamper away from player so catching feels lively!
        dog.targetYaw = Math.atan2(dog.x - this.playerX, dog.z - this.playerZ);
        spd = 5.2;
      }
      const diff = wrapAngle(dog.targetYaw - dog.yaw);
      dog.yaw += diff * Math.min(1, dt * 6);
      const col = this.resolveWorldCollision(
        dog.x + Math.sin(dog.yaw) * spd * dt,
        dog.z + Math.cos(dog.yaw) * spd * dt,
        0.4
      );
      dog.x = col.x;
      dog.z = col.z;
      dog.runPhase += dt * spd * 3.2;
      dog.legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(dog.runPhase + (i % 2 === 0 ? 0 : Math.PI)) * 0.55;
      });
      dog.tail.rotation.z = Math.sin(this.elapsed * 14 + dog.id) * 0.45;
      dog.group.position.set(dog.x, 0, dog.z);
      dog.group.rotation.y = dog.yaw;
    }
  }

  private updateCouples(dt: number) {
    for (const c of this.couples) {
      if (c.caught) {
        c.fleeTimer -= dt;
        if (c.fleeTimer > 0) {
          c.a.group.position.x -= dt * 3.2;
          c.b.group.position.x += dt * 3.2;
          c.a.group.rotation.y = -Math.PI / 2;
          c.b.group.rotation.y = Math.PI / 2;
        } else {
          c.group.visible = false;
        }
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.caught = false;
          c.group.visible = true;
          c.heart.visible = true;
          c.a.group.position.set(-0.34, 0, 0);
          c.b.group.position.set(0.34, 0, 0);
          c.a.group.rotation.y = Math.PI / 2;
          c.b.group.rotation.y = -Math.PI / 2;
        }
        continue;
      }
      // Subtle romantic sway + floating pulsing heart scale
      c.heart.position.y = 2.3 + Math.sin(this.elapsed * 3.2 + c.id) * 0.16;
      c.heart.rotation.y += dt * 1.4;
      const sway = Math.sin(this.elapsed * 2 + c.id) * 0.06;
      c.a.torso.rotation.x = 0.14 + sway;
      c.b.torso.rotation.x = 0.14 - sway;
    }
  }

  private updateBank(dt: number) {
    if (this.bankCooldown > 0) {
      this.bankCooldown = Math.max(0, this.bankCooldown - dt);
      this.bankLooting = false;
      this.bankProgress = 0;
      return;
    }
    if (this.bankLooting) {
      const dist = Math.hypot(this.playerX - 64, this.playerZ - -11.8);
      if (dist > 6.5) {
        this.bankLooting = false;
        this.bankProgress = 0;
        this.notify('Moved away from vault — heist cancelled.', 'red');
        return;
      }
      this.bankProgress += dt / 2.2;
      if (this.bankProgress >= 1) {
        const haul = 18000 + Math.floor(Math.random() * 7500);
        this.cash += haul;
        this.stats.banksLooted += 1;
        this.bankCooldown = 45;
        this.bankLooting = false;
        this.bankProgress = 0;
        this.wanted = 2;
        this.wantedDecay = 28;
        sound.playCash();
        this.persistSave();
        this.notify(`BANK LOOTED! +₹${haul.toLocaleString()} — Escape Dilli Police!`, 'gold');
        // Nearby police immediately turn hostile
        for (const npc of this.npcs) {
          if (npc.attire === 'police') {
            npc.angry = true;
            npc.parts.angerIcon.visible = true;
          }
        }
      }
    }
  }

  private updateCashDrops(dt: number) {
    for (let i = this.cashDrops.length - 1; i >= 0; i--) {
      const drop = this.cashDrops[i];
      drop.life -= dt;
      drop.mesh.rotation.y += dt * 2.5;
      drop.mesh.position.y = 0.35 + Math.sin(this.elapsed * 4 + i) * 0.1;
      if (Math.hypot(this.playerX - drop.x, this.playerZ - drop.z) < 2.2) {
        this.cash += drop.amount;
        sound.playCash();
        this.persistSave();
        this.notify(`+₹${drop.amount.toLocaleString()} collected`, 'green');
        this.scene.remove(drop.mesh);
        this.cashDrops.splice(i, 1);
      } else if (drop.life <= 0) {
        this.scene.remove(drop.mesh);
        this.cashDrops.splice(i, 1);
      }
    }
  }

  private updateFX(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vel.y -= 18 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.scale.setScalar(Math.max(0.01, sp.life * 3));
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
      }
    }
  }

  private updateContextPrompt() {
    this.activeAction = null;
    this.activePrompt = null;
    this.activePromptKey = null;
    this.nearestStationId = null;

    if (this.currentVehicle) {
      this.activePromptKey = 'E';
      this.activePrompt = `Exit ${this.currentVehicle.label}`;
      this.activeAction = () => this.exitVehicle();
      return;
    }

    // 1. Metro stations
    for (const st of METRO_STATIONS) {
      if (Math.hypot(this.playerX - st.x, this.playerZ - st.z) < 5.5) {
        this.nearestStationId = st.id;
        this.activePromptKey = 'E';
        this.activePrompt = `Enter ${st.name} Metro`;
        this.activeAction = () => {
          sound.playMetroChime();
          this.mode = 'metro';
          this.pushHud();
        };
        return;
      }
    }

    // 2. State Bank of Dilli vault
    if (Math.hypot(this.playerX - 64, this.playerZ - -11.8) < 5.5) {
      if (this.bankCooldown <= 0) {
        this.activePromptKey = 'E';
        this.activePrompt = this.bankLooting ? 'Looting Bank Vault…' : 'Loot State Bank Vault';
        this.activeAction = () => {
          this.bankLooting = true;
          this.notify('Cracking the vault — hold position!', 'gold');
        };
        return;
      }
    }

    // 3. Old Delhi Gang Arms Shop
    if (Math.hypot(this.playerX - 112, this.playerZ - -99.5) < 5.8) {
      this.activePromptKey = 'E';
      this.activePrompt = 'Open Gang Arms Shop';
      this.activeAction = () => {
        this.mode = 'shop';
        this.pushHud();
      };
      return;
    }

    // 4. Catch Stray Dogs
    for (const dog of this.dogs) {
      if (dog.caught) continue;
      if (Math.hypot(this.playerX - dog.x, this.playerZ - dog.z) < 3.6) {
        this.activePromptKey = 'E';
        this.activePrompt = 'Catch Stray Dog (+₹1,200)';
        this.activeAction = () => {
          dog.caught = true;
          dog.respawnTimer = 28;
          dog.group.visible = false;
          const reward = 1000 + Math.floor(Math.random() * 550);
          this.cash += reward;
          this.stats.dogsCaught += 1;
          sound.playDogBark();
          sound.playCash();
          this.persistSave();
          this.notify(`Dog rescued! MCD Bounty +₹${reward.toLocaleString()}`, 'green');
        };
        return;
      }
    }

    // 5. Catch Couples Making Out (Chalan / Fine)
    for (const c of this.couples) {
      if (c.caught) continue;
      if (Math.hypot(this.playerX - c.x, this.playerZ - c.z) < 4.2) {
        this.activePromptKey = 'E';
        this.activePrompt = 'Bust Couple & Collect Fine';
        this.activeAction = () => {
          c.caught = true;
          c.fleeTimer = 2.4;
          c.respawnTimer = 32;
          c.heart.visible = false;
          const fine = 1400 + Math.floor(Math.random() * 1200);
          this.cash += fine;
          this.stats.couplesFined += 1;
          sound.playCoupleChalan();
          this.persistSave();
          this.notify(`Busted! Chalan collected +₹${fine.toLocaleString()}`, 'gold');
        };
        return;
      }
    }

    // 6. Steal Nearby Vehicle
    let bestVeh: VehicleEntity | null = null;
    let bestDist = 4.2;
    for (const v of this.vehicles) {
      const dist = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestVeh = v;
      }
    }
    if (bestVeh) {
      this.activePromptKey = 'E';
      this.activePrompt = `Steal ${bestVeh.label}`;
      this.activeAction = () => this.enterVehicle(bestVeh!);
      return;
    }

    // 7. Challenge NPC to Tekken Fight
    for (const npc of this.npcs) {
      if (npc.dead || npc.isDealer) continue;
      if (Math.hypot(this.playerX - npc.x, this.playerZ - npc.z) < 3.4) {
        this.activePromptKey = 'F';
        this.activePrompt = `Fight ${npc.name} (Tekken Duel)`;
        return;
      }
    }
  }

  private updateCamera(dt: number) {
    const inVeh = !!this.currentVehicle;
    const dist = inVeh ? (this.currentVehicle!.type === 'truck' ? 14.5 : 9.4) : 7.8;
    const height = inVeh ? (this.currentVehicle!.type === 'truck' ? 6.2 : 3.9) : 3.4;

    const targetFov = inVeh
      ? 62 + Math.min(14, Math.abs(this.currentVehicle!.speed) * 0.42)
      : 60;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;

    _vec3A.set(
      this.playerX - Math.sin(this.camYaw) * dist + shakeX,
      height + Math.sin(this.camPitch) * 2.2 + shakeY,
      this.playerZ - Math.cos(this.camYaw) * dist
    );
    this.camera.position.lerp(_vec3A, 1 - Math.exp(-8.5 * dt));

    _vec3C.set(this.playerX, inVeh ? 1.8 : 1.5, this.playerZ);
    this.camera.lookAt(_vec3C);
  }

  private getCurrentArea(): { name: string; subtitle: string } {
    let best = MONUMENTS[0];
    let bestD = Infinity;
    for (const m of MONUMENTS) {
      const d = Math.hypot(this.playerX - m.x, this.playerZ - m.z);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return { name: best.name, subtitle: best.subtitle };
  }

  private pushHud() {
    const area = this.getCurrentArea();
    const entities: MiniMapEntity[] = [];

    for (const d of this.dogs) {
      if (!d.caught) entities.push({ x: d.x, z: d.z, kind: 'dog' });
    }
    for (const c of this.couples) {
      if (!c.caught) entities.push({ x: c.x, z: c.z, kind: 'couple' });
    }
    for (const n of this.npcs) {
      if (n.dead) continue;
      if (n.attire === 'police') entities.push({ x: n.x, z: n.z, kind: 'police' });
      else if (n.attire === 'gang') entities.push({ x: n.x, z: n.z, kind: 'gang' });
    }
    for (const v of this.vehicles) {
      if (v !== this.currentVehicle) entities.push({ x: v.x, z: v.z, kind: 'vehicle' });
    }

    let fightHud: FightHudState | null = null;
    if (this.fight) {
      fightHud = {
        playerHp: this.fight.playerHp,
        playerMaxHp: this.maxHealth,
        playerName: 'YOU',
        enemyHp: this.fight.enemyHp,
        enemyMaxHp: this.fight.enemy.maxHp,
        enemyName: this.fight.enemy.name,
        enemyAttire: this.fight.enemy.attire,
        timer: Math.ceil(this.fight.timer),
        combo: this.fight.combo,
        specialCharge: Math.round(this.fight.specialCharge),
        banner: this.fight.banner,
        playerBlocking: this.fight.playerBlocking,
        enemyBlocking: this.fight.enemyBlocking,
        rewardCash: this.fight.rewardCash,
      };
    }

    this.onHud({
      mode: this.mode,
      cash: Math.round(this.cash),
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      wanted: this.wanted,
      equippedWeapon: this.equippedWeapon,
      ownedWeapons: [...this.ownedWeapons],
      currentVehicle: this.currentVehicle
        ? {
            label: this.currentVehicle.label,
            speedKmh: Math.round(Math.abs(this.currentVehicle.speed) * 3.6),
            type: this.currentVehicle.type,
          }
        : null,
      areaName: area.name,
      areaSubtitle: area.subtitle,
      prompt: this.activePrompt,
      promptKey: this.activePromptKey,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      entities,
      fight: fightHud,
      bank: {
        available: this.bankCooldown <= 0,
        cooldownLeft: Math.ceil(this.bankCooldown),
        progress: this.bankProgress,
      },
      transitTarget: this.transitTargetName,
      nearestStationId: this.nearestStationId,
      muted: sound.isMuted(),
      toast: this.toast,
      stats: { ...this.stats },
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.handleMouseDown);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
