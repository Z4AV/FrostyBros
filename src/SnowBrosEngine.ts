import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WorldMapController, WorldMapSnapshot } from './WorldMapScene';

// ============================================================================
// CONFIGURACIÓN DE MODELOS EXTERNOS (.GLB / .GLTF)
// ----------------------------------------------------------------------------
// Por defecto usamos modelos procedurales 3D compuestos (cero errores 404).
// Si colocas tus propios archivos .glb en `public/models/`, puedes activar
// `USE_EXTERNAL_GLB_MODELS = true` o probarlos en vivo desde el juego.
// ============================================================================
export const USE_EXTERNAL_GLB_MODELS = false;
export const EXTERNAL_MODEL_PATHS = {
  player: '/models/player.glb',
  enemyRed: '/models/enemy_red.glb',
  enemyBlue: '/models/enemy_blue.glb',
} as const;

export type ElementalHeroId = 'snow' | 'water' | 'electric' | 'wind';
export type GameMode = 'arcade' | 'story';
export type CameraMode = 'dynamic' | 'arcade';
export type GamePhase =
  | 'title'
  | 'worldMap'
  | 'storyIntro'
  | 'playing'
  | 'paused'
  | 'levelClear'
  | 'gameOver'
  | 'victory';
export type CustomModelTarget = 'player' | 'enemyRed' | 'enemyBlue';

export interface HeroDefinition {
  id: ElementalHeroId;
  name: string;
  elementLabel: string;
  abilityTitle: string;
  tagline: string;
  speed: number;
  jumpVy: number;
  gravityScale: number;
  fireCooldown: number;
  projSpeed: number;
  projLife: number;
  projScale: number;
  extraStun: number;
  primaryHex: string;
  accentHex: string;
  scarfHex: string;
  projHex: number;
  projEmissiveHex: number;
  ballHex: number;
}

export const HERO_ROSTER: HeroDefinition[] = [
  {
    id: 'snow',
    name: 'Frosty',
    elementLabel: 'Nieve',
    abilityTitle: 'Bola de Nieve Clásica',
    tagline: 'Congela enemigos en bolas sólidas para empujar, usar de escalón y lanzar con Espacio.',
    speed: 7.5,
    jumpVy: 11.1,
    gravityScale: 1.0,
    fireCooldown: 0.21,
    projSpeed: 13.2,
    projLife: 0.42,
    projScale: 1.0,
    extraStun: 0,
    primaryHex: '#2563eb',
    accentHex: '#f8fafc',
    scarfHex: '#ef4444',
    projHex: 0xffffff,
    projEmissiveHex: 0xbae6fd,
    ballHex: 0xf0f9ff,
  },
  {
    id: 'water',
    name: 'Aqua',
    elementLabel: 'Agua',
    abilityTitle: 'Torrente Fluido Veloz',
    tagline: 'Encierra en agua; al lanzar con Espacio fluye por bloques, cascadas y arrastra enemigos.',
    speed: 8.2,
    jumpVy: 11.05,
    gravityScale: 1.0,
    fireCooldown: 0.19,
    projSpeed: 15.8,
    projLife: 0.52,
    projScale: 1.12,
    extraStun: 0.2,
    primaryHex: '#0891b2',
    accentHex: '#67e8f9',
    scarfHex: '#0369a1',
    projHex: 0x7dd3fc,
    projEmissiveHex: 0x06b6d4,
    ballHex: 0x38bdf8,
  },
  {
    id: 'electric',
    name: 'Volt',
    elementLabel: 'Eléctrico',
    abilityTitle: 'Imán de Truenos Creciente',
    tagline: 'Envuelve en rayos; al lanzar con Espacio crece, atrae como imán y se van juntos.',
    speed: 8.4,
    jumpVy: 11.05,
    gravityScale: 1.0,
    fireCooldown: 0.15,
    projSpeed: 14.8,
    projLife: 0.40,
    projScale: 0.96,
    extraStun: 0.9,
    primaryHex: '#eab308',
    accentHex: '#fef08a',
    scarfHex: '#1e293b',
    projHex: 0xfef08a,
    projEmissiveHex: 0xf59e0b,
    ballHex: 0xfacc15,
  },
  {
    id: 'wind',
    name: 'Aero',
    elementLabel: 'Viento',
    abilityTitle: 'Remolino Ciclónico',
    tagline: 'Lanza ráfagas que forman un remolino veloz sin gravedad; succiona enemigos en espiral.',
    speed: 7.9,
    jumpVy: 11.9,
    gravityScale: 0.88,
    fireCooldown: 0.21,
    projSpeed: 14.0,
    projLife: 0.46,
    projScale: 1.22,
    extraStun: 0.25,
    primaryHex: '#059669',
    accentHex: '#a7f3d0',
    scarfHex: '#f97316',
    projHex: 0xa7f3d0,
    projEmissiveHex: 0x10b981,
    ballHex: 0x34d399,
  },
];

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  heroId: ElementalHeroId;
  score: number;
  highScore: number;
  lives: number;
  level: number;
  maxLevels: number;
  levelName: string;
  chapterTitle: string | null;
  storyText: string | null;
  enemiesRemaining: number;
  comboCount: number;
  speedBoost: boolean;
  powerSnow: boolean;
  rangeBoost: boolean;
  giantBoost: boolean;
  giantSeconds: number | null;
  cameraMode: CameraMode;
  muted: boolean;
  bannerText: string | null;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    defeatedSeconds: number | null;
  } | null;
  bonusRainSeconds: number | null;
  towerClimb: {
    progressPct: number;
    atSummit: boolean;
  } | null;
  timerSeconds: number | null;
  ghostActive: boolean;
  worldMap: WorldMapSnapshot | null;
  customModelsLoaded: Record<CustomModelTarget, boolean>;
}

interface PlatformDef {
  x: number;
  y: number;
  yLeft?: number;
  yRight?: number;
  width: number;
  depth: number;
  isFloor?: boolean;
}

type EnemyKind =
  | 'red'
  | 'blue'
  | 'flame'
  | 'pyroDrop'
  | 'armored'
  | 'ninja'
  | 'monkey'
  | 'yellowMonkey'
  | 'blueBird'
  | 'quadFire';
type BossKind = 'demon' | 'storm' | 'titan';

interface BossConfig {
  kind: BossKind;
  name: string;
  maxHp: number;
  x: number;
  y: number;
}

interface LevelDef {
  name: string;
  theme: 'desert' | 'jungle' | 'ice' | 'glacial';
  chapterTitle?: string;
  storyText?: string;
  isTowerClimb?: boolean;
  towerScrollSpeed?: number;
  towerTopY?: number;
  towerCeilingY?: number;
  towerPuzzleFloors?: Array<{ y: number; spawnY: number; x: number; type: EnemyKind }>;
  platforms: PlatformDef[];
  spawns: Array<{ x: number; y: number; type: EnemyKind; dir: 1 | -1 }>;
  boss?: BossConfig;
}

interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBuffer: number;
  dropThroughTimer: number;
  shootCooldown: number;
  invincibleTimer: number;
  speedTimer: number;
  powerTimer: number;
  rangeTimer: number;
  giantTimer: number;
  giantScale: number;
  walkCycle: number;
  squashY: number;
  flipAngle: number;
  isFlipping: boolean;
  mesh: THREE.Group;
  shadow: THREE.Mesh;
  mixer: THREE.AnimationMixer | null;
}

interface EnemyState {
  id: number;
  type: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  freezeLevel: 0 | 1 | 2 | 3 | 4;
  captureElement: ElementalHeroId;
  thawTimer: number;
  state: 'patrol' | 'frozen' | 'rolling' | 'capturedByChain' | 'draggedByWater' | 'dead';
  chainLeaderId: number | null;
  chainOffsetAngle: number;
  electricRadiusScale: number;
  waterCascadePlunge: boolean;
  rollBounces: number;
  rollAge: number;
  comboKills: number;
  launchId: number | null;
  specialMode:
    | 'none'
    | 'ninjaWindup'
    | 'ninjaDash'
    | 'monkeyWindup'
    | 'monkeyTornado'
    | 'yellowWindup'
    | 'yellowFireBreath'
    | 'birdTakeoff'
    | 'birdSkyPass'
    | 'birdDescend'
    | 'quadWindup';
  specialTimer: number;
  specialDirX: number;
  specialDirY: number;
  birdEggsRemaining: number;
  birdEggTimer: number;
  birdSkyY: number;
  tornadoMesh: THREE.Group | null;
  flameBreathGroup: THREE.Group | null;
  ninjaSlashGroup: THREE.Group | null;
  quadRuneGroup: THREE.Group | null;
  parachuting: boolean;
  parachuteMesh: THREE.Group | null;
  hp: number;
  maxHp: number;
  hitCooldown: number;
  lastHitRollId: number | null;
  hpPips: THREE.Mesh[];
  aiJumpCooldown: number;
  attackCooldown: number;
  walkCycle: number;
  mesh: THREE.Group;
  bodyVisual: THREE.Group;
  snowCrust: THREE.Mesh;
  snowBall: THREE.Mesh;
  auraRing: THREE.Mesh;
  shadow: THREE.Mesh;
  mixer: THREE.AnimationMixer | null;
}

interface GhostChaserState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  mesh: THREE.Group;
  light: THREE.PointLight;
}

interface BossState {
  kind: BossKind;
  name: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  actionTimer: number;
  spawnTimer: number;
  hitFlashTimer: number;
  defeatedTimer: number;
  lastHudSec: number;
  defeatRollSign: 1 | -1;
  mesh: THREE.Group;
  shadow: THREE.Mesh;
}

interface SnowProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  power: number;
  extraStun: number;
  bigVolume: boolean;
  yellowBoost: boolean;
  element: ElementalHeroId;
  mesh: THREE.Mesh;
}

interface EnemyHazard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: boolean;
  style: 'fire' | 'ice' | 'egg';
  age: number;
  maxAge: number;
  mesh: THREE.Object3D;
}

interface PickupItem {
  x: number;
  y: number;
  vy: number;
  kind: 'gem' | 'speed' | 'power' | 'range' | 'giant' | 'bill';
  age: number;
  swayPhase: number;
  mesh: THREE.Group;
}

interface BurstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  scale: number;
  gravityScale?: number;
  rotSpeedX?: number;
  rotSpeedY?: number;
  rotSpeedZ?: number;
  growRate?: number;
  mesh: THREE.Mesh;
}

interface WaterStreamTrail {
  points: Array<{ x: number; y: number; vx: number; vy: number }>;
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  uvs: Float32Array;
  material: THREE.ShaderMaterial;
}

interface ElectricRig {
  arcLines: THREE.LineSegments;
  arcGeo: THREE.BufferGeometry;
  arcPositions: Float32Array;
  arcColors: Float32Array;
  arcMat: THREE.LineBasicMaterial;
  trailPoints: Array<{ x: number; y: number }>;
  trailMesh: THREE.Mesh;
  trailGeo: THREE.BufferGeometry;
  trailPositions: Float32Array;
  trailUvs: Float32Array;
  trailMat: THREE.ShaderMaterial;
  jitterTimer: number;
}

interface WindVortexRig {
  funnelMesh: THREE.Mesh;
  funnelGeo: THREE.CylinderGeometry;
  funnelMat: THREE.ShaderMaterial;
  helixLines: THREE.LineSegments;
  helixGeo: THREE.BufferGeometry;
  helixPositions: Float32Array;
  helixColors: Float32Array;
  helixMat: THREE.LineBasicMaterial;
  trailPoints: Array<{ x: number; y: number }>;
  trailMesh: THREE.Mesh;
  trailGeo: THREE.BufferGeometry;
  trailPositions: Float32Array;
  trailUvs: Float32Array;
  trailMat: THREE.ShaderMaterial;
}

const ARENA_HALF_W = 10.4;
const ARENA_CEILING_Y = 12.6;
const GRAVITY = -35;
const PLAYER_HALF_W = 0.48;
const PLAYER_HEIGHT = 1.45;
const ENEMY_HALF_W = 0.52;
const SNOWBALL_RADIUS = 0.76;
const FROZEN_SPHERE_TOP_H = SNOWBALL_RADIUS * 1.92;
const ROLL_SPEED = 14.8;
const ELECTRIC_MAGNET_RADIUS = 3.1;
const WIND_SUCTION_RADIUS = 3.25;
const HIGH_SCORE_STORAGE_KEY = 'frosty_bros_3d_highscore';

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _starColor = new THREE.Color();
const _starColorB = new THREE.Color();
const _scaleVec = new THREE.Vector3();
const _euler = new THREE.Euler();

function getPlatformYAt(plat: PlatformDef, x: number): number {
  const yL = plat.yLeft ?? plat.y;
  const yR = plat.yRight ?? plat.y;
  if (yL === yR) return yL;
  const left = plat.x - plat.width * 0.5;
  const t = THREE.MathUtils.clamp((x - left) / plat.width, 0, 1);
  return yL + (yR - yL) * t;
}

function getPlatformSlope(plat: PlatformDef): number {
  const yL = plat.yLeft ?? plat.y;
  const yR = plat.yRight ?? plat.y;
  return (yR - yL) / plat.width;
}

// ============================================================================
// CONSTRUCTOR COMPARTIDO DEL MODELO DE HÉROE (USADO EN JUEGO Y EN VIEWFRAME)
// ============================================================================
export function createHeroModelGroup(hero: HeroDefinition): {
  group: THREE.Group;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
} {
  const root = new THREE.Group();
  const flipPivot = new THREE.Group();
  flipPivot.name = 'FlipPivot';
  flipPivot.position.y = 0.74;
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = -0.74;
  flipPivot.add(bodyRoot);
  root.add(flipPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // PBR Material Palette with distinct roughness & metalness contrast
  const mainMat = new THREE.MeshStandardMaterial({
    color: hero.primaryHex,
    roughness: 0.62,
    metalness: 0.08,
  });
  const mainDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hero.primaryHex).multiplyScalar(0.58),
    roughness: 0.55,
    metalness: 0.16,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: hero.accentHex,
    roughness: 0.34,
    metalness: 0.14,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: hero.id === 'electric' ? 0xfbbf24 : hero.id === 'wind' ? 0xd97706 : 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.82,
  });
  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.65,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: hero.scarfHex,
    roughness: 0.74,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffdbb5,
    roughness: 0.58,
    metalness: 0.02,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    roughness: 0.65,
    metalness: 0.0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x172033,
    roughness: 0.42,
    metalness: 0.22,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.82,
    metalness: 0.08,
  });
  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.22,
    metalness: 0.2,
  });
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: hero.projEmissiveHex,
    emissive: hero.projEmissiveHex,
    emissiveIntensity: 0.38,
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: hero.projHex,
    emissive: hero.projEmissiveHex,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const visorGlassMat = new THREE.MeshPhysicalMaterial({
    color: hero.projHex,
    emissive: hero.projEmissiveHex,
    emissiveIntensity: 0.32,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.78,
  });

  materials.push(
    mainMat,
    mainDarkMat,
    trimMat,
    alloyMat,
    darkAlloyMat,
    scarfMat,
    skinMat,
    cheekMat,
    bootMat,
    soleMat,
    eyeSocketMat,
    irisMat,
    glintMat,
    coreMat,
    visorGlassMat
  );

  // 1) Articulated Boots (LegL / LegR pivoted at hip y = 0.34 for natural stride)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.13, -0.15);
  soleShape.lineTo(0.13, -0.15);
  soleShape.quadraticCurveTo(0.16, 0.04, 0.12, 0.21);
  soleShape.quadraticCurveTo(0.0, 0.27, -0.12, 0.21);
  soleShape.quadraticCurveTo(-0.16, 0.04, -0.13, -0.15);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  soleGeo.rotateX(Math.PI / 2);

  const bootUpperGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.135, 0.02),
      new THREE.Vector2(0.125, 0.14),
      new THREE.Vector2(0.115, 0.25),
      new THREE.Vector2(0.14, 0.28),
      new THREE.Vector2(0.105, 0.3),
    ],
    14
  );
  const toeCapGeo = new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const bootCuffGeo = new THREE.TorusGeometry(0.125, 0.032, 8, 16);
  const kneePadGeo = new THREE.SphereGeometry(0.075, 10, 8);
  geometries.push(soleGeo, bootUpperGeo, toeCapGeo, bootCuffGeo, kneePadGeo);

  const buildLeg = (side: -1 | 1, name: string): THREE.Group => {
    const leg = new THREE.Group();
    leg.name = name;
    leg.position.set(side * 0.19, 0.34, 0.02);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.26, 0.01);

    const upper = new THREE.Mesh(bootUpperGeo, bootMat);
    upper.position.set(0, -0.28, -0.01);

    const toeCap = new THREE.Mesh(toeCapGeo, alloyMat);
    toeCap.scale.set(1.02, 0.78, 1.2);
    toeCap.position.set(0, -0.24, 0.11);

    const cuff = new THREE.Mesh(bootCuffGeo, trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.04, -0.01);

    const knee = new THREE.Mesh(kneePadGeo, darkAlloyMat);
    knee.scale.set(1.0, 0.85, 0.65);
    knee.position.set(0, -0.08, 0.1);

    leg.add(sole, upper, toeCap, cuff, knee);
    return leg;
  };

  bodyRoot.add(buildLeg(-1, 'LegL'), buildLeg(1, 'LegR'));

  // 2) Sculpted Winter Tunic / Armor Torso (LatheGeometry + Beveled Plastron & Belt)
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.42, 0.02),
      new THREE.Vector2(0.45, 0.11),
      new THREE.Vector2(0.41, 0.25),
      new THREE.Vector2(0.36, 0.44),
      new THREE.Vector2(0.33, 0.58),
      new THREE.Vector2(0.24, 0.64),
    ],
    18
  );
  const hemTrimGeo = new THREE.TorusGeometry(0.42, 0.055, 10, 22);
  const beltGeo = new THREE.CylinderGeometry(0.395, 0.405, 0.1, 18);

  const plastronShape = new THREE.Shape();
  plastronShape.moveTo(-0.22, -0.18);
  plastronShape.lineTo(0.22, -0.18);
  plastronShape.lineTo(0.26, 0.12);
  plastronShape.lineTo(0.14, 0.21);
  plastronShape.lineTo(-0.14, 0.21);
  plastronShape.lineTo(-0.26, 0.12);
  plastronShape.closePath();
  const plastronGeo = new THREE.ExtrudeGeometry(plastronShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
  });

  const buckleShape = new THREE.Shape();
  buckleShape.moveTo(-0.095, -0.065);
  buckleShape.lineTo(0.095, -0.065);
  buckleShape.lineTo(0.12, 0);
  buckleShape.lineTo(0.095, 0.065);
  buckleShape.lineTo(-0.095, 0.065);
  buckleShape.lineTo(-0.12, 0);
  buckleShape.closePath();
  const buckleGeo = new THREE.ExtrudeGeometry(buckleShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  const chestGemGeo = new THREE.OctahedronGeometry(0.075, 0);
  const chestRingGeo = new THREE.TorusGeometry(0.095, 0.018, 8, 16);

  const torso = new THREE.Mesh(torsoGeo, mainMat);
  torso.position.y = 0.22;

  const hemTrim = new THREE.Mesh(hemTrimGeo, trimMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.26;

  const belt = new THREE.Mesh(beltGeo, darkAlloyMat);
  belt.position.y = 0.43;

  const buckle = new THREE.Mesh(buckleGeo, alloyMat);
  buckle.position.set(0, 0.43, 0.39);

  const plastron = new THREE.Mesh(plastronGeo, mainDarkMat);
  plastron.position.set(0, 0.62, 0.27);
  plastron.rotation.x = -0.14;

  const chestRing = new THREE.Mesh(chestRingGeo, alloyMat);
  chestRing.position.set(0, 0.66, 0.36);

  const chestGem = new THREE.Mesh(chestGemGeo, coreMat);
  chestGem.position.set(0, 0.66, 0.37);

  bodyRoot.add(torso, hemTrim, belt, buckle, plastron, chestRing, chestGem);
  geometries.push(torsoGeo, hemTrimGeo, beltGeo, plastronGeo, buckleGeo, chestGemGeo, chestRingGeo);

  // 3) Ribbed Collar & Flowing Curved Scarf Tail
  const scarfCollarGeo = new THREE.TorusGeometry(0.285, 0.088, 10, 20);
  const scarfCollar = new THREE.Mesh(scarfCollarGeo, scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.y = 0.84;

  const scarfKnotGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const scarfKnot = new THREE.Mesh(scarfKnotGeo, scarfMat);
  scarfKnot.position.set(-0.2, 0.82, -0.2);

  const scarfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 0.81, -0.21),
    new THREE.Vector3(-0.34, 0.72, -0.35),
    new THREE.Vector3(-0.39, 0.56, -0.49),
    new THREE.Vector3(-0.31, 0.42, -0.58),
  ]);
  const scarfTailGeo = new THREE.TubeGeometry(scarfCurve, 14, 0.055, 8, false);
  const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfTail.name = 'ScarfTail';

  bodyRoot.add(scarfCollar, scarfKnot, scarfTail);
  geometries.push(scarfCollarGeo, scarfKnotGeo, scarfTailGeo);

  // 4) Sculpted Head & Expressive Multi-Layer Face
  const headGeo = new THREE.SphereGeometry(0.325, 20, 16);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.scale.set(1.03, 0.98, 0.99);
  head.position.y = 1.1;

  const cheekGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
  cheekL.scale.set(1.15, 0.65, 0.55);
  cheekL.position.set(-0.18, 1.04, 0.25);
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat);
  cheekR.scale.set(1.15, 0.65, 0.55);
  cheekR.position.set(0.18, 1.04, 0.25);

  const noseGeo = new THREE.SphereGeometry(0.044, 10, 8);
  const nose = new THREE.Mesh(noseGeo, cheekMat);
  nose.scale.set(1.1, 0.85, 1.0);
  nose.position.set(0, 1.08, 0.325);

  const eyeSocketGeo = new THREE.SphereGeometry(0.064, 12, 10);
  const irisGeo = new THREE.SphereGeometry(0.048, 12, 10);
  const glintGeo = new THREE.SphereGeometry(0.02, 8, 6);
  const browGeo = new THREE.CapsuleGeometry(0.019, 0.085, 4, 8);

  const makeEye = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.115, 1.13, 0.278);
    const socket = new THREE.Mesh(eyeSocketGeo, eyeSocketMat);
    socket.scale.set(0.86, 1.24, 0.65);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(0.84, 1.15, 0.65);
    iris.position.set(0, -0.006, 0.015);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * 0.016, 0.028, 0.036);

    const brow = new THREE.Mesh(browGeo, mainDarkMat);
    brow.rotation.z = Math.PI / 2 - side * 0.22;
    brow.position.set(0, 0.095, 0.015);

    g.add(socket, iris, glint, brow);
    return g;
  };

  bodyRoot.add(head, cheekL, cheekR, nose, makeEye(-1), makeEye(1));
  geometries.push(headGeo, cheekGeo, noseGeo, eyeSocketGeo, irisGeo, glintGeo, browGeo);

  // 5) Articulated Arms, Pauldrons & Armored Gauntlets
  const pauldronGeo = new THREE.SphereGeometry(0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const pauldronTrimGeo = new THREE.TorusGeometry(0.135, 0.022, 8, 16);
  const sleeveGeo = new THREE.CapsuleGeometry(0.082, 0.16, 6, 10);
  const cuffGeo = new THREE.CylinderGeometry(0.095, 0.085, 0.07, 12);
  const gloveGeo = new THREE.SphereGeometry(0.105, 12, 10);
  const thumbGeo = new THREE.CapsuleGeometry(0.035, 0.045, 4, 8);
  geometries.push(pauldronGeo, pauldronTrimGeo, sleeveGeo, cuffGeo, gloveGeo, thumbGeo);

  const buildArm = (side: -1 | 1, name: string): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(side * 0.4, 0.74, 0.02);
    arm.rotation.z = -side * 0.32;

    const pauldron = new THREE.Mesh(pauldronGeo, alloyMat);
    pauldron.rotation.z = -side * 0.35;
    pauldron.position.set(side * 0.01, 0.04, 0);

    const pauldronTrim = new THREE.Mesh(pauldronTrimGeo, trimMat);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = side * 0.35;
    pauldronTrim.position.set(side * 0.01, 0.03, 0);

    const sleeve = new THREE.Mesh(sleeveGeo, mainMat);
    sleeve.position.set(side * 0.02, -0.1, 0.01);

    const cuff = new THREE.Mesh(cuffGeo, darkAlloyMat);
    cuff.position.set(side * 0.03, -0.2, 0.02);

    const glove = new THREE.Mesh(gloveGeo, trimMat);
    glove.scale.set(0.95, 1.05, 1.08);
    glove.position.set(side * 0.03, -0.28, 0.03);

    const thumb = new THREE.Mesh(thumbGeo, trimMat);
    thumb.position.set(-side * 0.06, -0.26, 0.07);
    thumb.rotation.z = side * 0.6;

    arm.add(pauldron, pauldronTrim, sleeve, cuff, glove, thumb);

    if (hero.id === 'water') {
      const armFinShape = new THREE.Shape();
      armFinShape.moveTo(0, -0.09);
      armFinShape.lineTo(0.12, -0.02);
      armFinShape.lineTo(0.02, 0.12);
      armFinShape.closePath();
      const armFinGeo = new THREE.ExtrudeGeometry(armFinShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      const armFin = new THREE.Mesh(armFinGeo, coreMat);
      armFin.rotation.y = side * Math.PI * 0.5;
      armFin.position.set(side * 0.09, -0.17, -0.02);
      arm.add(armFin);
      geometries.push(armFinGeo);
    }

    return arm;
  };

  bodyRoot.add(buildArm(-1, 'ArmL'), buildArm(1, 'ArmR'));

  // 6) Elemental Backpack Rig + Hero-Specific Signature Armor & Headgear
  const harnessGeo = new THREE.BoxGeometry(0.42, 0.34, 0.1);
  const harness = new THREE.Mesh(harnessGeo, darkAlloyMat);
  harness.position.set(0, 0.59, -0.34);
  bodyRoot.add(harness);
  geometries.push(harnessGeo);

  if (hero.id === 'snow') {
    // Frosty: Fur-trimmed Arctic Hood Hat + Fluffy Pom-Pom + Cryo Pressure Tank
    const hatGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.35, 0.0),
        new THREE.Vector2(0.32, 0.14),
        new THREE.Vector2(0.24, 0.28),
        new THREE.Vector2(0.13, 0.42),
        new THREE.Vector2(0.03, 0.5),
      ],
      16
    );
    const hat = new THREE.Mesh(hatGeo, mainMat);
    hat.position.set(0, 1.24, -0.02);
    hat.rotation.x = -0.18;

    const furBrimGeo = new THREE.TorusGeometry(0.32, 0.082, 10, 22);
    const furBrim = new THREE.Mesh(furBrimGeo, trimMat);
    furBrim.rotation.x = Math.PI / 2 - 0.1;
    furBrim.position.set(0, 1.25, -0.01);

    const emblemGeo = new THREE.OctahedronGeometry(0.065, 0);
    const emblem = new THREE.Mesh(emblemGeo, coreMat);
    emblem.position.set(0, 1.28, 0.34);

    const pomGeo = new THREE.SphereGeometry(0.125, 14, 12);
    const pom = new THREE.Mesh(pomGeo, trimMat);
    pom.position.set(0, 1.67, -0.12);

    const tankGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.44, 14);
    const tank = new THREE.Mesh(tankGeo, trimMat);
    tank.position.set(0, 0.59, -0.44);

    const tankCapGeo = new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const tankCap = new THREE.Mesh(tankCapGeo, alloyMat);
    tankCap.position.set(0, 0.81, -0.44);

    const tankCoreGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.12, 14);
    const tankCore = new THREE.Mesh(tankCoreGeo, coreMat);
    tankCore.position.set(0, 0.6, -0.44);

    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.78, -0.44),
      new THREE.Vector3(0.24, 0.78, -0.35),
      new THREE.Vector3(0.26, 0.68, -0.18),
    ]);
    const pipeGeo = new THREE.TubeGeometry(pipeCurve, 10, 0.026, 8, false);
    const pipe = new THREE.Mesh(pipeGeo, alloyMat);

    bodyRoot.add(hat, furBrim, emblem, pom, tank, tankCap, tankCore, pipe);
    geometries.push(hatGeo, furBrimGeo, emblemGeo, pomGeo, tankGeo, tankCapGeo, tankCoreGeo, pipeGeo);
  } else if (hero.id === 'water') {
    // Aqua: Clearcoat Hydro-Helmet + Swept Dorsal Fin + Curved Visor + Twin Hydro-Tanks
    const helmetMat = new THREE.MeshPhysicalMaterial({
      color: hero.primaryHex,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    materials.push(helmetMat);

    const hoodGeo = new THREE.SphereGeometry(0.355, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const hood = new THREE.Mesh(hoodGeo, helmetMat);
    hood.position.set(0, 1.13, -0.01);
    hood.rotation.x = -0.12;

    const rimBandGeo = new THREE.TorusGeometry(0.34, 0.036, 8, 22);
    const rimBand = new THREE.Mesh(rimBandGeo, alloyMat);
    rimBand.rotation.x = Math.PI / 2 - 0.12;
    rimBand.position.set(0, 1.21, -0.01);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(-0.08, 0.28, -0.26, 0.36);
    finShape.quadraticCurveTo(-0.18, 0.12, -0.22, -0.08);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    const fin = new THREE.Mesh(finGeo, trimMat);
    fin.rotation.y = Math.PI / 2;
    fin.position.set(-0.018, 1.32, 0.05);

    const visorGeo = new THREE.CylinderGeometry(0.355, 0.355, 0.15, 18, 1, true, -Math.PI * 0.32, Math.PI * 0.64);
    const visor = new THREE.Mesh(visorGeo, visorGlassMat);
    visor.position.set(0, 1.15, 0.01);

    const tankGeo = new THREE.CapsuleGeometry(0.095, 0.28, 6, 12);
    const tankL = new THREE.Mesh(tankGeo, visorGlassMat);
    tankL.position.set(-0.13, 0.6, -0.44);
    const tankR = new THREE.Mesh(tankGeo, visorGlassMat);
    tankR.position.set(0.13, 0.6, -0.44);

    const tankRingGeo = new THREE.TorusGeometry(0.1, 0.02, 8, 14);
    const ringL = new THREE.Mesh(tankRingGeo, alloyMat);
    ringL.rotation.x = Math.PI / 2;
    ringL.position.set(-0.13, 0.68, -0.44);
    const ringR = new THREE.Mesh(tankRingGeo, alloyMat);
    ringR.rotation.x = Math.PI / 2;
    ringR.position.set(0.13, 0.68, -0.44);

    bodyRoot.add(hood, rimBand, fin, visor, tankL, tankR, ringL, ringR);
    geometries.push(hoodGeo, rimBandGeo, finGeo, visorGeo, tankGeo, tankRingGeo);
  } else if (hero.id === 'electric') {
    // Volt: Conductive Aero-Helm + Jagged Beveled Lightning Crests + Twin Tesla Coils
    const helmMat = new THREE.MeshPhysicalMaterial({
      color: hero.primaryHex,
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    materials.push(helmMat);

    const helmetGeo = new THREE.SphereGeometry(0.35, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const helmet = new THREE.Mesh(helmetGeo, helmMat);
    helmet.position.set(0, 1.14, -0.01);

    const crestBandGeo = new THREE.CylinderGeometry(0.355, 0.355, 0.08, 18);
    const crestBand = new THREE.Mesh(crestBandGeo, darkAlloyMat);
    crestBand.position.set(0, 1.24, 0);

    const boltShape = new THREE.Shape();
    boltShape.moveTo(0, 0);
    boltShape.lineTo(0.08, 0.18);
    boltShape.lineTo(0.01, 0.19);
    boltShape.lineTo(0.11, 0.41);
    boltShape.lineTo(-0.07, 0.21);
    boltShape.lineTo(0.0, 0.19);
    boltShape.closePath();
    const boltGeo = new THREE.ExtrudeGeometry(boltShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });

    const boltL = new THREE.Mesh(boltGeo, coreMat);
    boltL.position.set(-0.26, 1.24, -0.02);
    boltL.rotation.z = 0.36;
    boltL.rotation.y = -0.35;
    const boltR = new THREE.Mesh(boltGeo, coreMat);
    boltR.position.set(0.26, 1.24, -0.02);
    boltR.rotation.z = -0.36;
    boltR.rotation.y = 0.35;

    const earPodGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12);
    const earL = new THREE.Mesh(earPodGeo, alloyMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.34, 1.14, 0.02);
    const earR = new THREE.Mesh(earPodGeo, alloyMat);
    earR.rotation.z = Math.PI / 2;
    earR.position.set(0.34, 1.14, 0.02);

    // Twin Tesla Coils on backpack
    const coilCoreGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.42, 12);
    const coilRingGeo = new THREE.TorusGeometry(0.11, 0.02, 8, 16);
    const coilOrbGeo = new THREE.SphereGeometry(0.07, 10, 10);
    for (const side of [-1, 1]) {
      const core = new THREE.Mesh(coilCoreGeo, darkAlloyMat);
      core.position.set(side * 0.14, 0.62, -0.44);
      const r1 = new THREE.Mesh(coilRingGeo, alloyMat);
      r1.rotation.x = Math.PI / 2;
      r1.position.set(side * 0.14, 0.64, -0.44);
      const r2 = new THREE.Mesh(coilRingGeo, alloyMat);
      r2.rotation.x = Math.PI / 2;
      r2.position.set(side * 0.14, 0.74, -0.44);
      const orb = new THREE.Mesh(coilOrbGeo, coreMat);
      orb.position.set(side * 0.14, 0.87, -0.44);
      bodyRoot.add(core, r1, r2, orb);
    }

    bodyRoot.add(helmet, crestBand, boltL, boltR, earL, earR);
    geometries.push(helmetGeo, crestBandGeo, boltGeo, earPodGeo, coilCoreGeo, coilRingGeo, coilOrbGeo);
  } else {
    // Aero: Sky-Captain Aviator Cap + Clearcoat Brass Goggles + Swept Aero Glider Wings & Twin Turbines
    const capGeo = new THREE.SphereGeometry(0.352, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, mainMat);
    cap.position.set(0, 1.13, -0.02);
    cap.rotation.x = -0.15;

    const strapGeo = new THREE.TorusGeometry(0.335, 0.035, 8, 22);
    const strap = new THREE.Mesh(strapGeo, darkAlloyMat);
    strap.rotation.x = Math.PI / 2 - 0.12;
    strap.position.set(0, 1.24, 0);

    const goggleFrameGeo = new THREE.TorusGeometry(0.095, 0.024, 8, 16);
    const goggleLensGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.032, 14);
    goggleLensGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(goggleFrameGeo, alloyMat);
      frame.position.set(side * 0.125, 1.29, 0.295);
      frame.rotation.y = side * 0.22;
      frame.rotation.x = -0.22;
      const lens = new THREE.Mesh(goggleLensGeo, visorGlassMat);
      lens.position.copy(frame.position);
      lens.rotation.copy(frame.rotation);
      bodyRoot.add(frame, lens);
    }

    // Swept Glider Wings (ExtrudeGeometry) + Dual Jet Turbines
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.06);
    wingShape.lineTo(0.46, 0.22);
    wingShape.lineTo(0.38, 0.04);
    wingShape.lineTo(0.28, -0.02);
    wingShape.lineTo(0.16, -0.09);
    wingShape.lineTo(0, -0.07);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    const turbGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.34, 12);
    const nozzleGeo = new THREE.CylinderGeometry(0.075, 0.055, 0.08, 12);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, trimMat);
      wing.position.set(side * 0.12, 0.69, -0.39);
      wing.scale.x = side;
      wing.rotation.y = -side * 0.32;
      wing.rotation.z = side * 0.12;

      const turb = new THREE.Mesh(turbGeo, alloyMat);
      turb.position.set(side * 0.13, 0.62, -0.43);
      const nozzle = new THREE.Mesh(nozzleGeo, coreMat);
      nozzle.position.set(side * 0.13, 0.42, -0.43);
      bodyRoot.add(wing, turb, nozzle);
    }

    bodyRoot.add(cap, strap);
    geometries.push(capGeo, strapGeo, goggleFrameGeo, goggleLensGeo, wingGeo, turbGeo, nozzleGeo);
  }

  root.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  return { group: root, disposables: { geometries, materials } };
}

const LEVELS: LevelDef[] = [
  // ==========================================================================
  // ISLA 1: DESIERTO DORADO (NIVELES 1–10 + JEFE 1 EN NV. 11)
  // ==========================================================================
  {
    name: 'Sendero de Dunas',
    theme: 'desert',
    chapterTitle: 'Isla 1 · Desierto Dorado',
    storyText:
      '¡La aventura comienza bajo el sol abrasador del Desierto Dorado! Sube por las rampas de arenisca, congela a tus enemigos y lánzalos en cadena por las 3 islas del reino.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -3.2, y: 1.9, yLeft: 2.5, yRight: 1.3, width: 13.0, depth: 2.2 },
      { x: 3.2, y: 4.1, yLeft: 3.5, yRight: 4.7, width: 13.0, depth: 2.2 },
      { x: -3.2, y: 6.3, yLeft: 6.9, yRight: 5.7, width: 12.6, depth: 2.2 },
      { x: 2.8, y: 8.5, yLeft: 7.9, yRight: 9.1, width: 11.4, depth: 2.2 },
    ],
    spawns: [
      { x: -6.5, y: 0, type: 'red', dir: 1 },
      { x: 6.5, y: 0, type: 'red', dir: -1 },
      { x: -4.8, y: 2.1, type: 'red', dir: 1 },
      { x: 4.8, y: 4.3, type: 'red', dir: -1 },
      { x: -4.5, y: 6.5, type: 'blue', dir: 1 },
      { x: 3.5, y: 8.6, type: 'red', dir: -1 },
    ],
  },
  {
    name: 'Oasis Escalonado',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.2, y: 1.85, yLeft: 2.4, yRight: 1.3, width: 8.4, depth: 2.2 },
      { x: 6.2, y: 1.85, yLeft: 1.3, yRight: 2.4, width: 8.4, depth: 2.2 },
      { x: 0, y: 3.7, width: 8.4, depth: 2.2 },
      { x: -5.8, y: 5.6, yLeft: 6.2, yRight: 5.0, width: 8.4, depth: 2.2 },
      { x: 5.8, y: 5.6, yLeft: 5.0, yRight: 6.2, width: 8.4, depth: 2.2 },
      { x: 0, y: 7.7, width: 9.4, depth: 2.2 },
      { x: 0, y: 9.4, width: 5.8, depth: 2.2 },
    ],
    spawns: [
      { x: -5.8, y: 0, type: 'red', dir: 1 },
      { x: 5.8, y: 0, type: 'red', dir: -1 },
      { x: -6.2, y: 2.0, type: 'red', dir: 1 },
      { x: 6.2, y: 2.0, type: 'blue', dir: -1 },
      { x: 0, y: 3.7, type: 'blue', dir: 1 },
      { x: -5.8, y: 5.8, type: 'ninja', dir: 1 },
      { x: 5.8, y: 5.8, type: 'blue', dir: -1 },
      { x: 0, y: 9.4, type: 'flame', dir: -1 },
    ],
  },
  {
    name: 'Templo del Sol',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -5.5, y: 1.9, yLeft: 1.3, yRight: 2.5, width: 9.4, depth: 2.2 },
      { x: 5.5, y: 1.9, yLeft: 2.5, yRight: 1.3, width: 9.4, depth: 2.2 },
      { x: 0, y: 3.9, width: 7.6, depth: 2.2 },
      { x: -7.2, y: 5.4, width: 5.6, depth: 2.2 },
      { x: 7.2, y: 5.4, width: 5.6, depth: 2.2 },
      { x: 0, y: 6.9, yLeft: 6.3, yRight: 7.5, width: 9.8, depth: 2.2 },
      { x: -5.8, y: 8.8, width: 6.2, depth: 2.2 },
      { x: 5.8, y: 8.8, width: 6.2, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'red', dir: 1 },
      { x: 7.5, y: 0, type: 'ninja', dir: -1 },
      { x: -4.5, y: 2.0, type: 'red', dir: 1 },
      { x: 4.5, y: 2.0, type: 'blue', dir: -1 },
      { x: 0, y: 3.9, type: 'flame', dir: 1 },
      { x: -7.2, y: 5.4, type: 'blue', dir: 1 },
      { x: 7.2, y: 5.4, type: 'ninja', dir: -1 },
      { x: 0, y: 7.0, type: 'blue', dir: 1 },
    ],
  },
  {
    name: 'Balcón de la Esfinge',
    theme: 'desert',
    chapterTitle: 'Desafío · Pisos Inalcanzables',
    storyText:
      '¡Cuidado! Algunos pisos altos del desierto son imposibles de alcanzar con un salto normal. Encierra a un enemigo debajo del borde, súbete sobre su esfera y salta para ascender.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.2, y: 1.6, width: 7.6, depth: 2.2 },
      { x: 6.2, y: 1.6, width: 7.6, depth: 2.2 },
      { x: 0, y: 4.45, width: 11.4, depth: 2.2 },
      { x: -6.4, y: 6.2, width: 6.4, depth: 2.2 },
      { x: 6.4, y: 6.2, width: 6.4, depth: 2.2 },
      { x: 0, y: 8.0, width: 8.8, depth: 2.2 },
    ],
    spawns: [
      { x: -6.0, y: 0, type: 'red', dir: 1 },
      { x: 6.0, y: 0, type: 'blue', dir: -1 },
      { x: -6.2, y: 1.6, type: 'red', dir: 1 },
      { x: 6.2, y: 1.6, type: 'ninja', dir: -1 },
      { x: 0, y: 4.45, type: 'flame', dir: 1 },
      { x: -6.4, y: 6.2, type: 'blue', dir: 1 },
      { x: 6.4, y: 6.2, type: 'pyroDrop', dir: -1 },
      { x: 0, y: 8.0, type: 'armored', dir: -1 },
    ],
  },
  {
    name: 'Dunas Quebradas',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 13.8, depth: 2.2 },
      { x: -7.0, y: 3.4, yLeft: 4.0, yRight: 2.8, width: 6.2, depth: 2.2 },
      { x: 7.0, y: 3.4, yLeft: 2.8, yRight: 4.0, width: 6.2, depth: 2.2 },
      { x: 0, y: 5.3, width: 8.2, depth: 2.2 },
      { x: -6.8, y: 7.0, width: 5.4, depth: 2.2 },
      { x: 6.8, y: 7.0, width: 5.4, depth: 2.2 },
      { x: 0, y: 8.7, width: 7.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'ninja', dir: 1 },
      { x: 7.5, y: 0, type: 'monkey', dir: -1 },
      { x: -3.5, y: 1.65, type: 'blue', dir: 1 },
      { x: 3.5, y: 1.65, type: 'flame', dir: -1 },
      { x: -7.0, y: 3.6, type: 'flame', dir: 1 },
      { x: 7.0, y: 3.6, type: 'ninja', dir: -1 },
      { x: 0, y: 5.3, type: 'armored', dir: 1 },
      { x: 0, y: 8.7, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Altar del Escarabajo',
    theme: 'desert',
    chapterTitle: 'Enemigo Secundario · Demonio Ígneo',
    storyText:
      '¡Peligro en el Nivel 6! Aparece el primer Guardián Ígneo de 2 vidas: es inmune a tus disparos normales y dispara 4 bolas de fuego en 4 ejes. ¡Lánzale enemigos encerrados para derrotarlo!',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.2, y: 1.65, width: 7.4, depth: 2.2 },
      { x: 6.2, y: 1.65, width: 7.4, depth: 2.2 },
      { x: 0, y: 3.3, width: 10.6, depth: 2.2 },
      { x: -7.4, y: 5.0, width: 4.8, depth: 2.2 },
      { x: 7.4, y: 5.0, width: 4.8, depth: 2.2 },
      { x: -4.2, y: 6.7, width: 6.4, depth: 2.2 },
      { x: 4.2, y: 6.7, width: 6.4, depth: 2.2 },
      { x: 0, y: 8.4, width: 7.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.2, y: 0, type: 'red', dir: 1 },
      { x: 7.2, y: 0, type: 'blue', dir: -1 },
      { x: -6.2, y: 1.65, type: 'ninja', dir: 1 },
      { x: 6.2, y: 1.65, type: 'blue', dir: -1 },
      { x: 0, y: 3.3, type: 'quadFire', dir: 1 },
      { x: -4.2, y: 6.7, type: 'flame', dir: 1 },
      { x: 4.2, y: 6.7, type: 'monkey', dir: -1 },
      { x: 0, y: 8.4, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Torres del Espejismo',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 11.0, depth: 2.2 },
      { x: -6.8, y: 4.45, width: 6.0, depth: 2.2 },
      { x: 6.8, y: 4.45, width: 6.0, depth: 2.2 },
      { x: 0, y: 6.2, width: 8.6, depth: 2.2 },
      { x: -6.4, y: 8.0, width: 5.6, depth: 2.2 },
      { x: 6.4, y: 8.0, width: 5.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.4, y: 0, type: 'ninja', dir: 1 },
      { x: 7.4, y: 0, type: 'monkey', dir: -1 },
      { x: -3.0, y: 1.65, type: 'blue', dir: 1 },
      { x: 3.0, y: 1.65, type: 'red', dir: -1 },
      { x: -6.8, y: 4.45, type: 'flame', dir: 1 },
      { x: 6.8, y: 4.45, type: 'armored', dir: -1 },
      { x: 0, y: 6.2, type: 'ninja', dir: 1 },
      { x: -6.4, y: 8.0, type: 'pyroDrop', dir: 1 },
      { x: 6.4, y: 8.0, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Cañón del Chacal',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -7.0, y: 1.65, width: 5.4, depth: 2.2 },
      { x: 7.0, y: 1.65, width: 5.4, depth: 2.2 },
      { x: -2.6, y: 3.3, width: 6.2, depth: 2.2 },
      { x: 5.2, y: 4.4, width: 5.8, depth: 2.2 },
      { x: -6.6, y: 5.4, width: 5.4, depth: 2.2 },
      { x: 0, y: 6.8, width: 8.4, depth: 2.2 },
      { x: -6.6, y: 8.4, width: 4.8, depth: 2.2 },
      { x: 6.6, y: 8.4, width: 4.8, depth: 2.2 },
    ],
    spawns: [
      { x: -6.5, y: 0, type: 'ninja', dir: 1 },
      { x: 6.5, y: 0, type: 'monkey', dir: -1 },
      { x: -7.0, y: 1.65, type: 'flame', dir: 1 },
      { x: 7.0, y: 1.65, type: 'armored', dir: -1 },
      { x: -2.6, y: 3.3, type: 'ninja', dir: 1 },
      { x: 5.2, y: 4.4, type: 'monkey', dir: -1 },
      { x: 0, y: 6.8, type: 'armored', dir: 1 },
      { x: -6.6, y: 8.4, type: 'pyroDrop', dir: 1 },
      { x: 6.6, y: 8.4, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Obelisco Roto',
    theme: 'desert',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -5.4, y: 1.75, yLeft: 2.2, yRight: 1.3, width: 7.6, depth: 2.2 },
      { x: 5.4, y: 1.75, yLeft: 1.3, yRight: 2.2, width: 7.6, depth: 2.2 },
      { x: 0, y: 4.65, width: 10.6, depth: 2.2 },
      { x: -6.8, y: 6.35, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 6.35, width: 5.8, depth: 2.2 },
      { x: 0, y: 8.15, width: 7.6, depth: 2.2 },
    ],
    spawns: [
      { x: -6.8, y: 0, type: 'monkey', dir: 1 },
      { x: 6.8, y: 0, type: 'blue', dir: -1 },
      { x: -5.4, y: 1.85, type: 'ninja', dir: 1 },
      { x: 5.4, y: 1.85, type: 'red', dir: -1 },
      { x: 0, y: 4.65, type: 'armored', dir: 1 },
      { x: -6.8, y: 6.35, type: 'flame', dir: 1 },
      { x: 6.8, y: 6.35, type: 'flame', dir: -1 },
      { x: 0, y: 8.15, type: 'pyroDrop', dir: 1 },
    ],
  },
  // NIVEL 10: TORRE DE ASCENSO VERTICAL CONTRA RELOJ (ANTES DEL JEFE 1)
  {
    name: 'Gran Pirámide Dorada · Ascenso',
    theme: 'desert',
    chapterTitle: 'Ascenso a la Fortaleza de Ignis',
    storyText:
      '¡Fuego vivo y lava fundida ascienden desde el fondo quemando todo a su paso! Escala piso a piso por la Gran Pirámide, baja cuando lo necesites sin tocar la lava y derrota a los guardianes de la cima.',
    isTowerClimb: true,
    towerScrollSpeed: 1.08,
    towerTopY: 28.8,
    towerCeilingY: 38.0,
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -5.6, y: 1.6, width: 7.0, depth: 2.2 },
      { x: 6.0, y: 1.6, width: 6.2, depth: 2.2 },
      { x: 0.4, y: 3.2, width: 7.4, depth: 2.2 },
      { x: -6.8, y: 4.8, yLeft: 5.2, yRight: 4.4, width: 6.2, depth: 2.2 },
      { x: 6.8, y: 4.8, yLeft: 4.4, yRight: 5.2, width: 6.2, depth: 2.2 },
      { x: -1.8, y: 6.4, width: 4.8, depth: 2.2 },
      { x: 4.4, y: 6.4, width: 4.4, depth: 2.2 },
      { x: -7.2, y: 8.0, width: 4.8, depth: 2.2 },
      { x: 7.2, y: 8.0, width: 4.8, depth: 2.2 },
      { x: 0, y: 9.6, width: 8.8, depth: 2.2 },
      { x: -6.2, y: 11.2, width: 5.8, depth: 2.2 },
      { x: 6.2, y: 11.2, width: 5.8, depth: 2.2 },
      { x: -0.4, y: 12.8, yLeft: 12.4, yRight: 13.2, width: 7.4, depth: 2.2 },
      { x: -7.4, y: 14.4, width: 4.6, depth: 2.2 },
      { x: 7.4, y: 14.4, width: 4.6, depth: 2.2 },
      { x: -2.4, y: 16.0, width: 5.0, depth: 2.2 },
      { x: 3.6, y: 16.0, width: 4.8, depth: 2.2 },
      { x: 0, y: 17.6, width: 8.0, depth: 2.2 },
      { x: -6.8, y: 19.2, yLeft: 19.6, yRight: 18.8, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 19.2, yLeft: 18.8, yRight: 19.6, width: 5.8, depth: 2.2 },
      { x: 0, y: 20.8, width: 6.8, depth: 2.2 },
      { x: -6.6, y: 22.4, width: 5.0, depth: 2.2 },
      { x: 6.6, y: 22.4, width: 5.0, depth: 2.2 },
      { x: -2.0, y: 24.0, width: 4.6, depth: 2.2 },
      { x: 4.6, y: 24.0, width: 4.6, depth: 2.2 },
      { x: -7.0, y: 25.6, width: 5.0, depth: 2.2 },
      { x: 7.0, y: 25.6, width: 5.0, depth: 2.2 },
      { x: 0, y: 27.2, width: 8.2, depth: 2.2 },
      // Cámara de la cima
      { x: 0, y: 28.8, width: 20.8, depth: 2.6, isFloor: true },
      { x: -6.4, y: 30.4, width: 6.0, depth: 2.2 },
      { x: 6.4, y: 30.4, width: 6.0, depth: 2.2 },
      { x: 0, y: 32.0, width: 8.2, depth: 2.2 },
      { x: -5.8, y: 33.6, width: 5.0, depth: 2.2 },
      { x: 5.8, y: 33.6, width: 5.0, depth: 2.2 },
    ],
    spawns: [
      { x: -5.6, y: 1.6, type: 'red', dir: 1 },
      { x: 6.0, y: 1.6, type: 'blue', dir: -1 },
      { x: -6.8, y: 4.9, type: 'ninja', dir: 1 },
      { x: 6.8, y: 4.9, type: 'flame', dir: -1 },
      { x: -7.2, y: 8.0, type: 'monkey', dir: 1 },
      { x: 7.2, y: 8.0, type: 'ninja', dir: -1 },
      { x: -6.2, y: 11.2, type: 'armored', dir: 1 },
      { x: 6.2, y: 11.2, type: 'blue', dir: -1 },
      { x: -7.4, y: 14.4, type: 'pyroDrop', dir: 1 },
      { x: 7.4, y: 14.4, type: 'ninja', dir: -1 },
      { x: 0, y: 17.6, type: 'monkey', dir: 1 },
      { x: 6.8, y: 19.3, type: 'flame', dir: -1 },
      { x: 0, y: 20.8, type: 'armored', dir: -1 },
      { x: -2.0, y: 24.0, type: 'ninja', dir: 1 },
      { x: 4.6, y: 24.0, type: 'pyroDrop', dir: -1 },
      // Guardianes de la cámara final
      { x: -6.5, y: 28.8, type: 'ninja', dir: 1 },
      { x: 6.5, y: 28.8, type: 'monkey', dir: -1 },
      { x: -6.4, y: 30.4, type: 'armored', dir: 1 },
      { x: 6.4, y: 30.4, type: 'flame', dir: -1 },
      { x: 0, y: 32.0, type: 'pyroDrop', dir: 1 },
    ],
  },
  // NIVEL 11: JEFE 1
  {
    name: 'Fortaleza de Ignis',
    theme: 'desert',
    chapterTitle: 'Jefe 1 · Ignis, Rey Demonio',
    storyText:
      '¡Primer Gran Jefe en el piso 11! Ignis custodia el corazón del Desierto Dorado. Encierra a sus súbditos y lánzalos contra él. Al derrotarlo caerá rendido 33 segundos para farmear puntos.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.2, y: 1.9, yLeft: 2.5, yRight: 1.3, width: 7.8, depth: 2.2 },
      { x: 6.2, y: 1.9, yLeft: 1.3, yRight: 2.5, width: 7.8, depth: 2.2 },
      { x: 0, y: 3.7, width: 9.2, depth: 2.2 },
      { x: -7.2, y: 5.4, width: 5.8, depth: 2.2 },
      { x: 7.2, y: 5.4, width: 5.8, depth: 2.2 },
    ],
    spawns: [
      { x: -6.4, y: 2.0, type: 'red', dir: 1 },
      { x: 6.4, y: 2.0, type: 'red', dir: -1 },
    ],
    boss: {
      kind: 'demon',
      name: 'Ignis, Rey Demonio',
      maxHp: 6,
      x: 0,
      y: 3.7,
    },
  },

  // ==========================================================================
  // ISLA 2: JUNGLA ESMERALDA (NIVELES 12–21 + JEFE 2 EN NV. 22)
  // ==========================================================================
  {
    name: 'Puertas de la Selva',
    theme: 'jungle',
    chapterTitle: 'Isla 2 · Jungla Esmeralda',
    storyText:
      '¡Ignis cayó y desembarcas en la Jungla Esmeralda! Templos antiguos cubiertos de lianas y changos amarillos que escupen llamaradas en 4 ejes te aguardan camino a Vortex.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 9.6, depth: 2.2 },
      { x: -7.2, y: 3.0, yLeft: 3.8, yRight: 2.2, width: 6.0, depth: 2.2 },
      { x: 7.2, y: 3.0, yLeft: 2.2, yRight: 3.8, width: 6.0, depth: 2.2 },
      { x: 0, y: 4.7, width: 10.8, depth: 2.2 },
      { x: -6.8, y: 6.4, yLeft: 5.8, yRight: 7.0, width: 6.6, depth: 2.2 },
      { x: 6.8, y: 6.4, yLeft: 7.0, yRight: 5.8, width: 6.6, depth: 2.2 },
      { x: 0, y: 8.2, width: 7.0, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'ninja', dir: 1 },
      { x: 7.5, y: 0, type: 'monkey', dir: -1 },
      { x: -2.5, y: 1.65, type: 'yellowMonkey', dir: 1 },
      { x: 2.5, y: 1.65, type: 'flame', dir: -1 },
      { x: 0, y: 4.7, type: 'armored', dir: 1 },
      { x: -6.5, y: 6.4, type: 'pyroDrop', dir: 1 },
      { x: 6.5, y: 6.4, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 8.2, type: 'monkey', dir: 1 },
    ],
  },
  {
    name: 'Copa Inalcanzable',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.4, y: 1.65, width: 6.6, depth: 2.2 },
      { x: 6.4, y: 1.65, width: 6.6, depth: 2.2 },
      { x: 0, y: 3.3, width: 10.6, depth: 2.2 },
      { x: 0, y: 6.15, width: 11.4, depth: 2.2 },
      { x: -6.4, y: 7.9, width: 5.8, depth: 2.2 },
      { x: 6.4, y: 7.9, width: 5.8, depth: 2.2 },
    ],
    spawns: [
      { x: -6.5, y: 0, type: 'monkey', dir: 1 },
      { x: 6.5, y: 0, type: 'blue', dir: -1 },
      { x: -6.4, y: 1.65, type: 'ninja', dir: 1 },
      { x: 6.4, y: 1.65, type: 'armored', dir: -1 },
      { x: -2.8, y: 3.3, type: 'yellowMonkey', dir: 1 },
      { x: 2.8, y: 3.3, type: 'flame', dir: -1 },
      { x: 0, y: 6.15, type: 'yellowMonkey', dir: 1 },
      { x: -6.4, y: 7.9, type: 'pyroDrop', dir: 1 },
      { x: 6.4, y: 7.9, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Ruinas del Jaguar',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -4.8, y: 2.0, yLeft: 1.3, yRight: 2.7, width: 9.0, depth: 2.2 },
      { x: 4.8, y: 2.0, yLeft: 2.7, yRight: 1.3, width: 9.0, depth: 2.2 },
      { x: -8.0, y: 4.0, width: 4.6, depth: 2.2 },
      { x: 8.0, y: 4.0, width: 4.6, depth: 2.2 },
      { x: 0, y: 3.9, width: 7.4, depth: 2.2 },
      { x: -3.8, y: 5.8, yLeft: 5.1, yRight: 6.5, width: 7.6, depth: 2.2 },
      { x: 3.8, y: 5.8, yLeft: 6.5, yRight: 5.1, width: 7.6, depth: 2.2 },
      { x: 0, y: 7.9, width: 7.2, depth: 2.2 },
    ],
    spawns: [
      { x: -6.5, y: 0, type: 'ninja', dir: 1 },
      { x: 6.5, y: 0, type: 'ninja', dir: -1 },
      { x: -4.8, y: 2.1, type: 'yellowMonkey', dir: 1 },
      { x: 4.8, y: 2.1, type: 'monkey', dir: -1 },
      { x: -8.0, y: 4.0, type: 'flame', dir: 1 },
      { x: 8.0, y: 4.0, type: 'flame', dir: -1 },
      { x: -3.6, y: 5.9, type: 'armored', dir: 1 },
      { x: 3.6, y: 5.9, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 7.9, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Santuario Suspendido',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 2.75, width: 12.8, depth: 2.2 },
      { x: -6.4, y: 4.45, width: 6.8, depth: 2.2 },
      { x: 6.4, y: 4.45, width: 6.8, depth: 2.2 },
      { x: 0, y: 6.2, width: 10.2, depth: 2.2 },
      { x: -6.8, y: 8.0, width: 5.2, depth: 2.2 },
      { x: 6.8, y: 8.0, width: 5.2, depth: 2.2 },
    ],
    spawns: [
      { x: -7.2, y: 0, type: 'red', dir: 1 },
      { x: 0, y: 0, type: 'ninja', dir: 1 },
      { x: 7.2, y: 0, type: 'yellowMonkey', dir: -1 },
      { x: -3.0, y: 2.75, type: 'monkey', dir: 1 },
      { x: 3.0, y: 2.75, type: 'flame', dir: -1 },
      { x: -6.4, y: 4.45, type: 'yellowMonkey', dir: 1 },
      { x: 6.4, y: 4.45, type: 'armored', dir: -1 },
      { x: -6.8, y: 8.0, type: 'pyroDrop', dir: 1 },
      { x: 6.8, y: 8.0, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Laberinto de Lianas',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.8, y: 1.65, width: 5.6, depth: 2.2 },
      { x: 0, y: 1.65, width: 4.8, depth: 2.2 },
      { x: 6.8, y: 1.65, width: 5.6, depth: 2.2 },
      { x: -4.4, y: 3.35, width: 6.2, depth: 2.2 },
      { x: 4.4, y: 3.35, width: 6.2, depth: 2.2 },
      { x: 0, y: 5.0, width: 6.4, depth: 2.2 },
      { x: -6.8, y: 6.65, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 6.65, width: 5.8, depth: 2.2 },
      { x: 0, y: 8.3, width: 10.8, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'ninja', dir: 1 },
      { x: 7.5, y: 0, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 1.65, type: 'monkey', dir: 1 },
      { x: -4.4, y: 3.35, type: 'flame', dir: 1 },
      { x: 4.4, y: 3.35, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 5.0, type: 'armored', dir: 1 },
      { x: -6.8, y: 6.65, type: 'monkey', dir: 1 },
      { x: 6.8, y: 6.65, type: 'monkey', dir: -1 },
      { x: 0, y: 8.3, type: 'pyroDrop', dir: 1 },
    ],
  },
  {
    name: 'Trono del Guardián Ígneo',
    theme: 'jungle',
    chapterTitle: 'Segundo Enemigo Secundario · Nivel 17',
    storyText:
      '¡Emboscada en el Templo de la Selva! El segundo Guardián Ígneo de 2 vidas protege el santuario con descargas de 4 bolas de fuego en 4 ejes. ¡Golpéalo dos veces lanzando enemigos!',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.8, y: 1.7, yLeft: 2.1, yRight: 1.3, width: 6.8, depth: 2.2 },
      { x: 0, y: 2.1, width: 5.2, depth: 2.2 },
      { x: 6.8, y: 1.7, yLeft: 1.3, yRight: 2.1, width: 6.8, depth: 2.2 },
      { x: -4.0, y: 3.7, width: 6.0, depth: 2.2 },
      { x: 4.0, y: 3.7, width: 6.0, depth: 2.2 },
      { x: 0, y: 5.4, width: 9.8, depth: 2.2 },
      { x: -6.8, y: 7.1, width: 5.6, depth: 2.2 },
      { x: 6.8, y: 7.1, width: 5.6, depth: 2.2 },
    ],
    spawns: [
      { x: -6.5, y: 0, type: 'monkey', dir: 1 },
      { x: 6.5, y: 0, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 2.1, type: 'ninja', dir: 1 },
      { x: -4.0, y: 3.7, type: 'armored', dir: 1 },
      { x: 4.0, y: 3.7, type: 'ninja', dir: -1 },
      { x: 0, y: 5.4, type: 'quadFire', dir: -1 },
      { x: -6.8, y: 7.1, type: 'pyroDrop', dir: 1 },
      { x: 6.8, y: 7.1, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Cascada del Abismo',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 2.75, width: 11.2, depth: 2.2 },
      { x: -6.6, y: 4.45, width: 6.4, depth: 2.2 },
      { x: 6.6, y: 4.45, width: 6.4, depth: 2.2 },
      { x: 0, y: 7.3, width: 10.6, depth: 2.2 },
      { x: -6.8, y: 8.85, width: 4.8, depth: 2.2 },
      { x: 6.8, y: 8.85, width: 4.8, depth: 2.2 },
    ],
    spawns: [
      { x: -7.0, y: 0, type: 'red', dir: 1 },
      { x: 7.0, y: 0, type: 'ninja', dir: -1 },
      { x: -2.8, y: 2.75, type: 'yellowMonkey', dir: 1 },
      { x: 2.8, y: 2.75, type: 'blue', dir: -1 },
      { x: -6.6, y: 4.45, type: 'flame', dir: 1 },
      { x: 6.6, y: 4.45, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 7.3, type: 'monkey', dir: 1 },
      { x: -6.8, y: 8.85, type: 'pyroDrop', dir: 1 },
      { x: 6.8, y: 8.85, type: 'pyroDrop', dir: -1 },
    ],
  },
  {
    name: 'Cámara de Esmeralda',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 11.4, depth: 2.2 },
      { x: -6.8, y: 3.2, width: 6.2, depth: 2.2 },
      { x: 6.8, y: 3.2, width: 6.2, depth: 2.2 },
      { x: 0, y: 4.8, width: 8.8, depth: 2.2 },
      { x: -6.2, y: 6.4, yLeft: 7.0, yRight: 5.8, width: 7.4, depth: 2.2 },
      { x: 6.2, y: 6.4, yLeft: 5.8, yRight: 7.0, width: 7.4, depth: 2.2 },
      { x: 0, y: 8.2, width: 8.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.8, y: 0, type: 'flame', dir: 1 },
      { x: 7.8, y: 0, type: 'ninja', dir: -1 },
      { x: 0, y: 1.65, type: 'yellowMonkey', dir: 1 },
      { x: -6.8, y: 3.2, type: 'armored', dir: 1 },
      { x: 6.8, y: 3.2, type: 'yellowMonkey', dir: -1 },
      { x: 0, y: 4.8, type: 'monkey', dir: -1 },
      { x: -6.2, y: 6.5, type: 'pyroDrop', dir: 1 },
      { x: 6.2, y: 6.5, type: 'pyroDrop', dir: -1 },
      { x: 0, y: 8.2, type: 'armored', dir: 1 },
    ],
  },
  {
    name: 'Ziggurat Perdido',
    theme: 'jungle',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 9.2, depth: 2.2 },
      { x: -6.8, y: 3.3, width: 6.2, depth: 2.2 },
      { x: 6.8, y: 3.3, width: 6.2, depth: 2.2 },
      { x: -6.8, y: 6.15, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 6.15, width: 5.8, depth: 2.2 },
      { x: 0, y: 7.9, width: 10.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'monkey', dir: 1 },
      { x: 7.5, y: 0, type: 'ninja', dir: -1 },
      { x: 0, y: 1.65, type: 'yellowMonkey', dir: 1 },
      { x: -6.8, y: 3.3, type: 'flame', dir: 1 },
      { x: 6.8, y: 3.3, type: 'armored', dir: -1 },
      { x: -6.8, y: 6.15, type: 'pyroDrop', dir: 1 },
      { x: 6.8, y: 6.15, type: 'yellowMonkey', dir: -1 },
      { x: -2.4, y: 7.9, type: 'monkey', dir: 1 },
      { x: 2.4, y: 7.9, type: 'ninja', dir: -1 },
    ],
  },
  // NIVEL 21: TORRE DE ASCENSO VERTICAL CONTRA RELOJ (MÁS ALTA, CAÍDAS DIRECTAS Y PISOS INALCANZABLES)
  {
    name: 'Antesala del Huracán · Abismo de la Selva',
    theme: 'jungle',
    chapterTitle: 'Ascenso al Templo de Vortex',
    storyText:
      '¡Un cañón vertical mucho más alto y devorado desde abajo por lava ardiente! Hay abismos con caída directa al suelo y terrazas inaccesibles donde deberás congelar un enemigo para trepar antes de que te alcance el fuego.',
    isTowerClimb: true,
    towerScrollSpeed: 1.26,
    towerTopY: 40.0,
    towerCeilingY: 49.5,
    towerPuzzleFloors: [
      { y: 15.45, spawnY: 12.8, x: -1.8, type: 'blue' },
      { y: 29.45, spawnY: 26.8, x: 1.8, type: 'red' },
    ],
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -7.0, y: 1.6, width: 4.8, depth: 2.2 },
      { x: 7.0, y: 1.6, width: 4.8, depth: 2.2 },
      { x: -2.4, y: 3.15, width: 3.8, depth: 2.2 },
      { x: 2.4, y: 3.15, width: 3.8, depth: 2.2 },
      { x: 0, y: 4.75, yLeft: 4.35, yRight: 5.15, width: 6.2, depth: 2.2 },
      // Cañón derecho sobre vacío directo
      { x: 6.6, y: 6.4, width: 4.4, depth: 2.2 },
      { x: 1.2, y: 8.0, width: 4.0, depth: 2.2 },
      { x: -5.4, y: 9.6, yLeft: 10.0, yRight: 9.2, width: 5.2, depth: 2.2 },
      { x: -7.8, y: 11.2, width: 3.8, depth: 2.2 },
      // Base de lugar inalcanzable 1 (gap +2.65 hacia 15.45)
      { x: -1.8, y: 12.8, width: 9.6, depth: 2.2 },
      { x: 0.2, y: 15.45, width: 7.4, depth: 2.2 },
      { x: 6.8, y: 17.05, yLeft: 16.65, yRight: 17.45, width: 4.6, depth: 2.2 },
      { x: 1.6, y: 18.7, width: 3.6, depth: 2.2 },
      { x: -4.2, y: 20.3, width: 3.6, depth: 2.2 },
      { x: -8.0, y: 21.9, width: 3.6, depth: 2.2 },
      { x: -2.4, y: 23.5, yLeft: 23.1, yRight: 23.9, width: 4.6, depth: 2.2 },
      { x: 3.8, y: 25.2, width: 4.0, depth: 2.2 },
      // Base de lugar inalcanzable 2 (gap +2.65 hacia 29.45)
      { x: 1.8, y: 26.8, width: 10.0, depth: 2.2 },
      { x: -0.4, y: 29.45, width: 7.0, depth: 2.2 },
      { x: -6.8, y: 31.05, yLeft: 31.45, yRight: 30.65, width: 4.6, depth: 2.2 },
      { x: -1.6, y: 32.7, width: 3.6, depth: 2.2 },
      { x: 4.4, y: 34.3, width: 3.8, depth: 2.2 },
      { x: 7.6, y: 35.9, width: 3.8, depth: 2.2 },
      { x: 1.8, y: 37.5, yLeft: 37.9, yRight: 37.1, width: 5.0, depth: 2.2 },
      { x: -4.2, y: 38.9, width: 4.6, depth: 2.2 },
      // Cámara de la cima
      { x: 0, y: 40.0, width: 20.8, depth: 2.6, isFloor: true },
      { x: -6.8, y: 41.6, yLeft: 42.1, yRight: 41.1, width: 6.0, depth: 2.2 },
      { x: 6.8, y: 41.6, yLeft: 41.1, yRight: 42.1, width: 6.0, depth: 2.2 },
      { x: 0, y: 43.2, width: 7.8, depth: 2.2 },
      { x: -5.8, y: 44.8, width: 4.6, depth: 2.2 },
      { x: 5.8, y: 44.8, width: 4.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.0, y: 1.6, type: 'blue', dir: 1 },
      { x: 7.0, y: 1.6, type: 'ninja', dir: -1 },
      { x: 0, y: 4.85, type: 'yellowMonkey', dir: 1 },
      { x: 6.6, y: 6.4, type: 'flame', dir: -1 },
      { x: -5.4, y: 9.7, type: 'armored', dir: 1 },
      { x: -3.2, y: 12.8, type: 'blue', dir: 1 },
      { x: 0.4, y: 12.8, type: 'ninja', dir: -1 },
      { x: 0.2, y: 15.45, type: 'yellowMonkey', dir: 1 },
      { x: 6.8, y: 17.15, type: 'pyroDrop', dir: -1 },
      { x: -4.2, y: 20.3, type: 'ninja', dir: 1 },
      { x: -2.4, y: 23.6, type: 'armored', dir: 1 },
      { x: 3.8, y: 25.2, type: 'flame', dir: -1 },
      { x: -0.8, y: 26.8, type: 'red', dir: 1 },
      { x: 3.6, y: 26.8, type: 'monkey', dir: -1 },
      { x: -0.4, y: 29.45, type: 'yellowMonkey', dir: 1 },
      { x: -6.8, y: 31.15, type: 'armored', dir: 1 },
      { x: 4.4, y: 34.3, type: 'pyroDrop', dir: -1 },
      { x: 1.8, y: 37.6, type: 'monkey', dir: -1 },
      // Guardianes de la cámara final
      { x: -7.2, y: 40.0, type: 'ninja', dir: 1 },
      { x: 7.2, y: 40.0, type: 'yellowMonkey', dir: -1 },
      { x: -6.8, y: 41.7, type: 'armored', dir: 1 },
      { x: 6.8, y: 41.7, type: 'flame', dir: -1 },
      { x: 0, y: 43.2, type: 'monkey', dir: 1 },
      { x: -5.8, y: 44.8, type: 'pyroDrop', dir: 1 },
      { x: 5.8, y: 44.8, type: 'pyroDrop', dir: -1 },
    ],
  },
  // NIVEL 22: JEFE 2
  {
    name: 'Santuario de la Tormenta',
    theme: 'jungle',
    chapterTitle: 'Jefe 2 · Vortex, Señor de la Tormenta',
    storyText:
      '¡Segundo Gran Jefe en el piso 22! Vortex domina los vientos sobre el templo de la jungla. Esquiva sus descargas, lanza esferas contra él y farmea puntos cuando caiga rendido.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.8, y: 1.85, yLeft: 2.4, yRight: 1.3, width: 6.8, depth: 2.2 },
      { x: 6.8, y: 1.85, yLeft: 1.3, yRight: 2.4, width: 6.8, depth: 2.2 },
      { x: 0, y: 3.5, width: 8.8, depth: 2.2 },
      { x: -7.2, y: 5.2, width: 5.6, depth: 2.2 },
      { x: 7.2, y: 5.2, width: 5.6, depth: 2.2 },
      { x: 0, y: 6.9, width: 8.4, depth: 2.2 },
    ],
    spawns: [
      { x: -6.8, y: 2.0, type: 'blue', dir: 1 },
      { x: 6.8, y: 2.0, type: 'blue', dir: -1 },
    ],
    boss: {
      kind: 'storm',
      name: 'Vortex, Señor de la Tormenta',
      maxHp: 8,
      x: 0,
      y: 6.9,
    },
  },

  // ==========================================================================
  // ISLA 3: MONTAÑAS DE NIEVE CON AURORA BOREAL Y TRUENOS (NV. 23–32 + JEFE FINAL NV. 33)
  // ==========================================================================
  {
    name: 'Cumbres del Trueno',
    theme: 'ice',
    chapterTitle: 'Isla 3 · Montañas Boreales del Trueno',
    storyText:
      '¡Vortex ha caído! Has llegado a las Montañas de Nieve bajo la Aurora Boreal, tormentas eléctricas y pájaros azules que sobrevuelan arrojando huevos desde lo alto.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.6, y: 1.65, width: 6.4, depth: 2.2 },
      { x: 0, y: 1.65, width: 4.8, depth: 2.2 },
      { x: 6.6, y: 1.65, width: 6.4, depth: 2.2 },
      { x: -3.8, y: 3.4, yLeft: 4.0, yRight: 2.8, width: 7.4, depth: 2.2 },
      { x: 3.8, y: 3.4, yLeft: 2.8, yRight: 4.0, width: 7.4, depth: 2.2 },
      { x: 0, y: 5.2, width: 10.6, depth: 2.2 },
      { x: -6.4, y: 6.9, width: 6.0, depth: 2.2 },
      { x: 6.4, y: 6.9, width: 6.0, depth: 2.2 },
      { x: 0, y: 8.6, width: 7.8, depth: 2.2 },
    ],
    spawns: [
      { x: -6.6, y: 0, type: 'ninja', dir: 1 },
      { x: 6.6, y: 0, type: 'monkey', dir: -1 },
      { x: 0, y: 1.65, type: 'armored', dir: 1 },
      { x: -3.8, y: 3.5, type: 'flame', dir: 1 },
      { x: 3.8, y: 3.5, type: 'flame', dir: -1 },
      { x: 0, y: 5.2, type: 'ninja', dir: -1 },
      { x: -6.4, y: 6.9, type: 'pyroDrop', dir: 1 },
      { x: 6.4, y: 6.9, type: 'pyroDrop', dir: -1 },
      { x: -2.4, y: 8.6, type: 'blueBird', dir: 1 },
      { x: 2.4, y: 8.6, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Glaciar Fracturado',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 2.75, width: 13.0, depth: 2.2 },
      { x: -6.6, y: 4.45, yLeft: 5.0, yRight: 3.9, width: 6.4, depth: 2.2 },
      { x: 6.6, y: 4.45, yLeft: 3.9, yRight: 5.0, width: 6.4, depth: 2.2 },
      { x: 0, y: 6.2, width: 9.2, depth: 2.2 },
      { x: -6.0, y: 8.0, width: 5.4, depth: 2.2 },
      { x: 6.0, y: 8.0, width: 5.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'monkey', dir: 1 },
      { x: 0, y: 0, type: 'blue', dir: 1 },
      { x: 7.5, y: 0, type: 'ninja', dir: -1 },
      { x: -2.8, y: 2.75, type: 'flame', dir: 1 },
      { x: 2.8, y: 2.75, type: 'armored', dir: -1 },
      { x: -6.6, y: 4.6, type: 'monkey', dir: 1 },
      { x: 6.6, y: 4.6, type: 'ninja', dir: -1 },
      { x: -6.0, y: 8.0, type: 'pyroDrop', dir: 1 },
      { x: 5.6, y: 8.0, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Desfiladero Boreal',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -3.4, y: 1.65, width: 12.2, depth: 2.2 },
      { x: 3.4, y: 3.3, width: 12.2, depth: 2.2 },
      { x: -3.4, y: 5.0, width: 12.2, depth: 2.2 },
      { x: 3.4, y: 6.7, width: 12.2, depth: 2.2 },
      { x: 0, y: 8.4, width: 11.0, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'ninja', dir: 1 },
      { x: 7.5, y: 0, type: 'monkey', dir: -1 },
      { x: -3.4, y: 1.65, type: 'flame', dir: 1 },
      { x: 3.4, y: 3.3, type: 'ninja', dir: -1 },
      { x: 7.0, y: 3.3, type: 'armored', dir: -1 },
      { x: -3.4, y: 5.0, type: 'monkey', dir: 1 },
      { x: 3.4, y: 6.7, type: 'pyroDrop', dir: -1 },
      { x: -4.2, y: 8.4, type: 'blueBird', dir: 1 },
      { x: 4.2, y: 8.4, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Agujas de Escarcha',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 14.0, depth: 2.2 },
      { x: -6.8, y: 3.35, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 3.35, width: 5.8, depth: 2.2 },
      { x: -6.6, y: 6.2, width: 5.6, depth: 2.2 },
      { x: 6.6, y: 6.2, width: 5.6, depth: 2.2 },
      { x: 0, y: 7.9, width: 10.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.2, y: 0, type: 'monkey', dir: 1 },
      { x: 7.2, y: 0, type: 'ninja', dir: -1 },
      { x: -3.5, y: 1.65, type: 'armored', dir: 1 },
      { x: 3.5, y: 1.65, type: 'blue', dir: -1 },
      { x: -6.8, y: 3.35, type: 'flame', dir: 1 },
      { x: 6.8, y: 3.35, type: 'ninja', dir: -1 },
      { x: -6.6, y: 6.2, type: 'pyroDrop', dir: 1 },
      { x: 6.6, y: 6.2, type: 'pyroDrop', dir: -1 },
      { x: 0, y: 7.9, type: 'blueBird', dir: 1 },
    ],
  },
  {
    name: 'Bastión del Demonio Solar',
    theme: 'ice',
    chapterTitle: 'Tercer Enemigo Secundario · Nivel 27',
    storyText:
      '¡El último Guardián Ígneo de 2 vidas resiste en el Nivel 27! No puedes congelarlo: esquiva sus 4 bolas de fuego en 4 ejes y derríbalo lanzándole 2 enemigos atrapados.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -7.4, y: 1.65, width: 5.2, depth: 2.2 },
      { x: 0, y: 1.65, width: 6.0, depth: 2.2 },
      { x: 7.4, y: 1.65, width: 5.2, depth: 2.2 },
      { x: -4.0, y: 3.3, width: 6.4, depth: 2.2 },
      { x: 4.0, y: 3.3, width: 6.4, depth: 2.2 },
      { x: 0, y: 5.0, width: 9.8, depth: 2.2 },
      { x: -6.8, y: 6.65, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 6.65, width: 5.8, depth: 2.2 },
      { x: 0, y: 8.3, width: 8.8, depth: 2.2 },
    ],
    spawns: [
      { x: -7.4, y: 0, type: 'ninja', dir: 1 },
      { x: 7.4, y: 0, type: 'ninja', dir: -1 },
      { x: 0, y: 1.65, type: 'monkey', dir: 1 },
      { x: -4.0, y: 3.3, type: 'flame', dir: 1 },
      { x: 4.0, y: 3.3, type: 'armored', dir: -1 },
      { x: 0, y: 5.0, type: 'quadFire', dir: 1 },
      { x: -6.8, y: 6.65, type: 'pyroDrop', dir: 1 },
      { x: 6.8, y: 6.65, type: 'pyroDrop', dir: -1 },
      { x: -3.2, y: 8.3, type: 'blueBird', dir: 1 },
    ],
  },
  {
    name: 'Puente de Relámpagos',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 3.8, y: 1.9, yLeft: 1.3, yRight: 2.5, width: 12.2, depth: 2.2 },
      { x: -6.6, y: 3.3, width: 5.8, depth: 2.2 },
      { x: 2.4, y: 4.8, yLeft: 4.2, yRight: 5.4, width: 11.4, depth: 2.2 },
      { x: -6.6, y: 6.2, width: 5.8, depth: 2.2 },
      { x: 1.8, y: 7.7, yLeft: 7.2, yRight: 8.2, width: 12.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.0, y: 0, type: 'ninja', dir: 1 },
      { x: 7.0, y: 0, type: 'monkey', dir: -1 },
      { x: 3.8, y: 2.0, type: 'flame', dir: -1 },
      { x: -6.6, y: 3.3, type: 'ninja', dir: 1 },
      { x: 2.4, y: 4.9, type: 'monkey', dir: -1 },
      { x: -6.6, y: 6.2, type: 'pyroDrop', dir: 1 },
      { x: 1.8, y: 7.8, type: 'armored', dir: 1 },
      { x: -6.2, y: 6.2, type: 'blueBird', dir: 1 },
      { x: 5.2, y: 8.05, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Abismo de Cristal',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.6, y: 1.65, width: 6.6, depth: 2.2 },
      { x: 6.6, y: 1.65, width: 6.6, depth: 2.2 },
      { x: 0, y: 3.25, width: 8.6, depth: 2.2 },
      { x: -6.4, y: 5.0, width: 6.6, depth: 2.2 },
      { x: 6.4, y: 5.0, width: 6.6, depth: 2.2 },
      { x: 0, y: 7.9, width: 11.2, depth: 2.2 },
    ],
    spawns: [
      { x: -7.0, y: 0, type: 'monkey', dir: 1 },
      { x: 7.0, y: 0, type: 'ninja', dir: -1 },
      { x: -6.6, y: 1.65, type: 'flame', dir: 1 },
      { x: 6.6, y: 1.65, type: 'flame', dir: -1 },
      { x: 0, y: 3.25, type: 'ninja', dir: 1 },
      { x: -6.4, y: 5.0, type: 'monkey', dir: 1 },
      { x: 6.4, y: 5.0, type: 'armored', dir: -1 },
      { x: -3.8, y: 7.9, type: 'blueBird', dir: 1 },
      { x: 3.8, y: 7.9, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Fortaleza Ártica',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: 0, y: 1.65, width: 15.8, depth: 2.2 },
      { x: -5.2, y: 3.3, width: 7.4, depth: 2.2 },
      { x: 5.2, y: 3.3, width: 7.4, depth: 2.2 },
      { x: -8.0, y: 4.9, width: 4.4, depth: 2.2 },
      { x: 0, y: 4.9, width: 7.2, depth: 2.2 },
      { x: 8.0, y: 4.9, width: 4.4, depth: 2.2 },
      { x: -4.8, y: 6.6, width: 6.6, depth: 2.2 },
      { x: 4.8, y: 6.6, width: 6.6, depth: 2.2 },
      { x: 0, y: 8.3, width: 8.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.5, y: 0, type: 'ninja', dir: 1 },
      { x: 7.5, y: 0, type: 'monkey', dir: -1 },
      { x: -4.0, y: 1.65, type: 'ninja', dir: 1 },
      { x: 4.0, y: 1.65, type: 'armored', dir: -1 },
      { x: -5.2, y: 3.3, type: 'flame', dir: 1 },
      { x: 5.2, y: 3.3, type: 'flame', dir: -1 },
      { x: 0, y: 4.9, type: 'monkey', dir: 1 },
      { x: -4.8, y: 6.6, type: 'pyroDrop', dir: 1 },
      { x: 4.8, y: 6.6, type: 'pyroDrop', dir: -1 },
      { x: -2.8, y: 8.3, type: 'blueBird', dir: 1 },
      { x: 2.8, y: 8.3, type: 'blueBird', dir: -1 },
    ],
  },
  {
    name: 'Torre de la Aurora',
    theme: 'ice',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -5.8, y: 2.75, width: 7.6, depth: 2.2 },
      { x: 5.8, y: 2.75, width: 7.6, depth: 2.2 },
      { x: 0, y: 4.45, width: 10.6, depth: 2.2 },
      { x: -6.4, y: 7.3, width: 6.0, depth: 2.2 },
      { x: 6.4, y: 7.3, width: 6.0, depth: 2.2 },
      { x: 0, y: 8.85, width: 7.6, depth: 2.2 },
    ],
    spawns: [
      { x: -7.2, y: 0, type: 'monkey', dir: 1 },
      { x: 7.2, y: 0, type: 'ninja', dir: -1 },
      { x: -5.8, y: 2.75, type: 'blue', dir: 1 },
      { x: 5.8, y: 2.75, type: 'armored', dir: -1 },
      { x: -2.0, y: 4.45, type: 'flame', dir: 1 },
      { x: 2.0, y: 4.45, type: 'monkey', dir: -1 },
      { x: -6.4, y: 7.3, type: 'pyroDrop', dir: 1 },
      { x: 6.4, y: 7.3, type: 'pyroDrop', dir: -1 },
      { x: 0, y: 8.85, type: 'blueBird', dir: -1 },
    ],
  },
  // NIVEL 32: TORRE EXTREMA DEL ABISMO BOREAL (MÁS ALTA Y DIFÍCIL, CON 3 LUGARES INALCANZABLES Y CAÍDAS DIRECTAS AL SUELO)
  {
    name: 'Antesala del Titán · Aguja del Abismo',
    theme: 'ice',
    chapterTitle: 'Ascenso al Trono Boreal',
    storyText:
      '¡La escalada más extrema del juego sobre un mar de fuego ascendente! Islas diminutas sobre caídas directas y 3 portales inaccesibles donde deberás congelar enemigos para trepar antes de que la lava consuma la torre.',
    isTowerClimb: true,
    towerScrollSpeed: 1.38,
    towerTopY: 52.8,
    towerCeilingY: 62.5,
    towerPuzzleFloors: [
      { y: 13.85, spawnY: 11.2, x: 0.4, type: 'blue' },
      { y: 27.75, spawnY: 25.1, x: -0.4, type: 'red' },
      { y: 41.6, spawnY: 38.95, x: 0, type: 'blue' },
    ],
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      // Tramo 1: Islas estrechas con vacío central directo al suelo
      { x: -7.8, y: 1.6, width: 3.8, depth: 2.2 },
      { x: 7.8, y: 1.6, width: 3.8, depth: 2.2 },
      { x: -2.4, y: 3.2, width: 3.4, depth: 2.2 },
      { x: 2.4, y: 3.2, width: 3.4, depth: 2.2 },
      { x: -7.6, y: 4.8, yLeft: 5.2, yRight: 4.4, width: 4.0, depth: 2.2 },
      { x: -2.2, y: 6.4, width: 3.2, depth: 2.2 },
      { x: 3.6, y: 8.0, width: 3.4, depth: 2.2 },
      { x: 7.8, y: 9.6, yLeft: 9.2, yRight: 10.0, width: 3.8, depth: 2.2 },
      // Base de lugar inalcanzable 1 (gap +2.65 hacia 13.85)
      { x: 0.4, y: 11.2, width: 9.2, depth: 2.2 },
      { x: -0.6, y: 13.85, width: 6.6, depth: 2.2 },
      // Tramo 2: Zig-zag sobre pozo abismal directo
      { x: -7.4, y: 15.45, width: 3.8, depth: 2.2 },
      { x: -2.0, y: 17.05, yLeft: 16.65, yRight: 17.45, width: 3.6, depth: 2.2 },
      { x: 3.8, y: 18.65, width: 3.4, depth: 2.2 },
      { x: 8.0, y: 20.25, width: 3.4, depth: 2.2 },
      { x: 2.6, y: 21.85, yLeft: 22.25, yRight: 21.45, width: 3.8, depth: 2.2 },
      { x: -3.2, y: 23.5, width: 3.4, depth: 2.2 },
      // Base de lugar inalcanzable 2 (gap +2.65 hacia 27.75)
      { x: -0.4, y: 25.1, width: 9.2, depth: 2.2 },
      { x: 0.4, y: 27.75, width: 6.6, depth: 2.2 },
      // Tramo 3: Cornisas heladas inclinadas con caída directa
      { x: 7.2, y: 29.35, width: 3.8, depth: 2.2 },
      { x: 1.8, y: 30.95, width: 3.4, depth: 2.2 },
      { x: -4.0, y: 32.55, yLeft: 32.95, yRight: 32.15, width: 3.8, depth: 2.2 },
      { x: -8.0, y: 34.15, width: 3.4, depth: 2.2 },
      { x: -2.4, y: 35.75, width: 3.4, depth: 2.2 },
      { x: 3.4, y: 37.35, yLeft: 36.95, yRight: 37.75, width: 3.8, depth: 2.2 },
      // Base de lugar inalcanzable 3 (gap +2.65 hacia 41.6)
      { x: 0, y: 38.95, width: 9.2, depth: 2.2 },
      { x: 0, y: 41.6, width: 6.8, depth: 2.2 },
      // Tramo 4: Sprint final al santuario superior
      { x: -6.8, y: 43.2, width: 3.8, depth: 2.2 },
      { x: -1.4, y: 44.8, width: 3.4, depth: 2.2 },
      { x: 4.4, y: 46.4, yLeft: 46.8, yRight: 46.0, width: 3.8, depth: 2.2 },
      { x: 7.8, y: 48.0, width: 3.6, depth: 2.2 },
      { x: 2.2, y: 49.6, width: 3.8, depth: 2.2 },
      { x: -3.4, y: 51.2, width: 4.6, depth: 2.2 },
      // Cámara de la cima
      { x: 0, y: 52.8, width: 20.8, depth: 2.6, isFloor: true },
      { x: -6.8, y: 54.4, yLeft: 54.9, yRight: 53.9, width: 5.8, depth: 2.2 },
      { x: 6.8, y: 54.4, yLeft: 53.9, yRight: 54.9, width: 5.8, depth: 2.2 },
      { x: 0, y: 56.0, width: 7.6, depth: 2.2 },
      { x: -6.0, y: 57.6, width: 4.4, depth: 2.2 },
      { x: 6.0, y: 57.6, width: 4.4, depth: 2.2 },
    ],
    spawns: [
      { x: -7.8, y: 1.6, type: 'ninja', dir: 1 },
      { x: 7.8, y: 1.6, type: 'monkey', dir: -1 },
      { x: -7.6, y: 4.9, type: 'armored', dir: 1 },
      { x: 3.6, y: 8.0, type: 'flame', dir: -1 },
      { x: 7.8, y: 9.6, type: 'blueBird', dir: -1 },
      { x: -1.6, y: 11.2, type: 'blue', dir: 1 },
      { x: 2.6, y: 11.2, type: 'ninja', dir: -1 },
      { x: -0.6, y: 13.85, type: 'monkey', dir: 1 },
      { x: -2.0, y: 17.15, type: 'pyroDrop', dir: 1 },
      { x: 8.0, y: 20.25, type: 'ninja', dir: -1 },
      { x: 2.6, y: 21.95, type: 'armored', dir: -1 },
      { x: -2.6, y: 25.1, type: 'red', dir: 1 },
      { x: 2.2, y: 25.1, type: 'monkey', dir: -1 },
      { x: 0.4, y: 27.75, type: 'flame', dir: 1 },
      { x: 7.2, y: 29.35, type: 'ninja', dir: -1 },
      { x: -4.0, y: 32.65, type: 'armored', dir: 1 },
      { x: 3.4, y: 37.45, type: 'pyroDrop', dir: -1 },
      { x: -2.4, y: 38.95, type: 'blue', dir: 1 },
      { x: 2.4, y: 38.95, type: 'ninja', dir: -1 },
      { x: 0, y: 41.6, type: 'monkey', dir: 1 },
      { x: -6.8, y: 43.2, type: 'armored', dir: 1 },
      { x: 4.4, y: 46.5, type: 'ninja', dir: -1 },
      { x: 2.2, y: 49.6, type: 'monkey', dir: 1 },
      // Guardianes de la cámara final
      { x: -7.4, y: 52.8, type: 'ninja', dir: 1 },
      { x: 7.4, y: 52.8, type: 'ninja', dir: -1 },
      { x: -6.8, y: 54.5, type: 'monkey', dir: 1 },
      { x: 6.8, y: 54.5, type: 'armored', dir: -1 },
      { x: 0, y: 56.0, type: 'flame', dir: 1 },
      { x: -6.0, y: 57.6, type: 'pyroDrop', dir: 1 },
      { x: 6.0, y: 57.6, type: 'pyroDrop', dir: -1 },
      { x: 0, y: 56.0, type: 'blueBird', dir: -1 },
    ],
  },
  // NIVEL 33: ÚLTIMO JEFE
  {
    name: 'Trono Boreal',
    theme: 'glacial',
    chapterTitle: 'Último Jefe · El Titán Boreal',
    storyText:
      '¡Piso 33 — El Combate Final bajo la Aurora Boreal y los Truenos! Derrota al Titán Boreal lanzando esferas contra su coraza y aprovecha los 33 segundos finales para farmear puntos.',
    platforms: [
      { x: 0, y: 0, width: 22.0, depth: 3.4, isFloor: true },
      { x: -6.6, y: 1.9, yLeft: 2.5, yRight: 1.3, width: 7.0, depth: 2.2 },
      { x: 6.6, y: 1.9, yLeft: 1.3, yRight: 2.5, width: 7.0, depth: 2.2 },
      { x: 0, y: 3.6, width: 8.4, depth: 2.2 },
      { x: -7.2, y: 5.3, width: 5.4, depth: 2.2 },
      { x: 7.2, y: 5.3, width: 5.4, depth: 2.2 },
      { x: 0, y: 7.0, width: 9.6, depth: 2.2 },
    ],
    spawns: [
      { x: -6.8, y: 2.0, type: 'blue', dir: 1 },
      { x: 6.8, y: 2.0, type: 'blue', dir: -1 },
    ],
    boss: {
      kind: 'titan',
      name: 'Titán Boreal',
      maxHp: 10,
      x: 0,
      y: 7.0,
    },
  },
];

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.12
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public jump(): void {
    this.playTone(270, 640, 0.14, 'square', 0.08);
  }

  public shoot(heroId: ElementalHeroId): void {
    if (heroId === 'electric') {
      this.playTone(940, 310, 0.06, 'sawtooth', 0.07);
    } else if (heroId === 'water') {
      this.playTone(390, 720, 0.09, 'sine', 0.09);
    } else if (heroId === 'wind') {
      this.playTone(320, 560, 0.11, 'triangle', 0.08);
    } else {
      this.playTone(540, 220, 0.08, 'triangle', 0.09);
    }
  }

  public freezeHit(level: number, element: ElementalHeroId): void {
    if (element === 'electric') {
      this.playTone(620 + level * 150, 290, 0.09, 'sawtooth', 0.09);
    } else if (element === 'water') {
      this.playTone(320 + level * 120, 580 + level * 120, 0.11, 'sine', 0.11);
    } else {
      const base = 360 + level * 140;
      this.playTone(base, base + 220, 0.11, 'sine', 0.11);
    }
  }

  public kick(element: ElementalHeroId): void {
    if (element === 'wind') {
      this.playTone(420, 980, 0.16, 'triangle', 0.11);
    } else if (element === 'electric') {
      this.playTone(760, 210, 0.15, 'sawtooth', 0.12);
    } else if (element === 'water') {
      this.playTone(260, 110, 0.24, 'sine', 0.14);
      this.playTone(480, 180, 0.22, 'triangle', 0.08);
    } else {
      this.playTone(180, 95, 0.14, 'sawtooth', 0.12);
      this.playTone(420, 740, 0.1, 'triangle', 0.08);
    }
  }

  public bossHit(): void {
    this.playTone(140, 65, 0.28, 'sawtooth', 0.16);
    this.playTone(520, 260, 0.22, 'square', 0.1);
  }

  public crush(combo: number): void {
    const pitch = 440 * Math.pow(1.15, Math.min(combo, 6));
    this.playTone(pitch, pitch * 1.5, 0.16, 'square', 0.1);
  }

  public pickup(): void {
    this.playTone(580, 1120, 0.18, 'triangle', 0.12);
  }

  public hurt(): void {
    this.playTone(260, 75, 0.34, 'sawtooth', 0.14);
  }

  public levelClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.03, 0.18, 'triangle', 0.11), idx * 90);
    });
  }

  public eggDrop(): void {
    this.playTone(680, 290, 0.12, 'sine', 0.08);
  }

  public eggCrack(): void {
    this.playTone(460, 140, 0.11, 'triangle', 0.09);
    this.playTone(920, 380, 0.07, 'square', 0.05);
  }

  public fireBreath(): void {
    this.playTone(175, 92, 0.36, 'sawtooth', 0.09);
    this.playTone(340, 140, 0.28, 'triangle', 0.06);
  }

  public tornadoStart(): void {
    this.playTone(210, 620, 0.24, 'triangle', 0.09);
  }

  public ghostSpawn(): void {
    this.playTone(190, 82, 0.55, 'sawtooth', 0.13);
    setTimeout(() => this.playTone(310, 140, 0.45, 'sine', 0.1), 160);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

// ============================================================================
// MOTOR PRINCIPAL DE FROSTY BROS 3D
// ============================================================================
export class SnowBrosEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onContextError: (lost: boolean) => void;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private audio = new ArcadeAudio();
  private gltfLoader = new GLTFLoader();
  private customTemplates: Partial<Record<CustomModelTarget, { group: THREE.Group; clips: THREE.AnimationClip[] }>> = {};

  private worldGroup = new THREE.Group();
  private levelGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private snowParticles!: THREE.InstancedMesh;
  private snowData: Array<{ x: number; y: number; z: number; speed: number; phase: number; scale: number }> = [];

  private disposableTextures: THREE.Texture[] = [];
  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];

  private platformStoneMat!: THREE.MeshStandardMaterial;
  private platformSnowTopMat!: THREE.MeshStandardMaterial;
  private iceTrimMat!: THREE.MeshPhysicalMaterial;
  private contactShadowTex!: THREE.CanvasTexture;
  private projectileGeo!: THREE.SphereGeometry;
  private dropletGeo!: THREE.SphereGeometry;
  private sparkGeo!: THREE.BoxGeometry;
  private windGustGeo!: THREE.BoxGeometry;
  private waterDropCyanMat!: THREE.MeshBasicMaterial;
  private waterDropFoamMat!: THREE.MeshBasicMaterial;
  private sparkGoldMat!: THREE.MeshBasicMaterial;
  private sparkCyanMat!: THREE.MeshBasicMaterial;
  private windMintMat!: THREE.MeshBasicMaterial;
  private windWhiteMat!: THREE.MeshBasicMaterial;
  private hazardGeo!: THREE.SphereGeometry;
  private hazardFireMat!: THREE.MeshStandardMaterial;
  private fireHazardShaderMat!: THREE.ShaderMaterial;
  private hazardIceMat!: THREE.MeshPhysicalMaterial;
  private hazardIceCoreMat!: THREE.MeshBasicMaterial;
  private hazardIceLanceGeo!: THREE.LatheGeometry;
  private hazardIceCoreGeo!: THREE.OctahedronGeometry;
  private hazardFireCoreGeo!: THREE.SphereGeometry;
  private hazardFireShellGeo!: THREE.OctahedronGeometry;
  private hazardFireTailGeo!: THREE.ConeGeometry;
  private hazardEggShellGeo!: THREE.LatheGeometry;
  private hazardEggHalfGeo!: THREE.SphereGeometry;
  private hazardFireCoreMat!: THREE.MeshBasicMaterial;
  private hazardFireTailMat!: THREE.MeshBasicMaterial;
  private hazardEggShellMat!: THREE.MeshPhysicalMaterial;
  private hazardEggYolkMat!: THREE.MeshBasicMaterial;
  private tornadoOuterGeo!: THREE.LatheGeometry;
  private tornadoInnerGeo!: THREE.LatheGeometry;
  private tornadoRibbonGeo1!: THREE.TubeGeometry;
  private tornadoRibbonGeo2!: THREE.TubeGeometry;
  private tornadoDustRingGeo!: THREE.RingGeometry;
  private tornadoOuterShaderMat!: THREE.ShaderMaterial;
  private tornadoInnerShaderMat!: THREE.ShaderMaterial;
  private tornadoRibbonMat!: THREE.MeshBasicMaterial;
  private tornadoDustRingMat!: THREE.MeshBasicMaterial;
  private flameBreathOuterGeo!: THREE.LatheGeometry;
  private flameBreathInnerGeo!: THREE.LatheGeometry;
  private flameBreathMuzzleGeo!: THREE.RingGeometry;
  private flameBreathShaderMat!: THREE.ShaderMaterial;
  private flameBreathInnerMat!: THREE.MeshBasicMaterial;
  private flameBreathMuzzleMat!: THREE.MeshBasicMaterial;
  private featherGeo!: THREE.ConeGeometry;
  private featherWhiteMat!: THREE.MeshBasicMaterial;
  private featherBlueMat!: THREE.MeshBasicMaterial;
  private shockRingGeo!: THREE.RingGeometry;
  private ninjaSlashGeo!: THREE.ConeGeometry;
  private ninjaGlintGeo!: THREE.OctahedronGeometry;
  private ninjaSlashMat!: THREE.MeshBasicMaterial;
  private ninjaGlintMat!: THREE.MeshBasicMaterial;
  private quadBeamGeo!: THREE.CylinderGeometry;
  private quadBeamMat!: THREE.MeshBasicMaterial;
  private parachuteCanopyGeo!: THREE.SphereGeometry;
  private parachuteBandGeo!: THREE.TorusGeometry;
  private parachuteCordGeo!: THREE.CylinderGeometry;
  private parachuteCanopyMat!: THREE.MeshStandardMaterial;
  private parachuteStripeMat!: THREE.MeshStandardMaterial;
  private parachuteCordMat!: THREE.MeshStandardMaterial;
  private towerLavaSurfaceGeo!: THREE.PlaneGeometry;
  private towerLavaCurtainGeo!: THREE.PlaneGeometry;
  private towerFireRibbonGeo!: THREE.PlaneGeometry;
  private towerLavaFluidShaderMat!: THREE.ShaderMaterial;
  private towerLiveFireShaderMat!: THREE.ShaderMaterial;
  private towerLavaGroup: THREE.Group | null = null;
  private towerLavaLight: THREE.PointLight | null = null;

  private projMats!: Record<ElementalHeroId, THREE.MeshStandardMaterial>;
  private crustMats!: Record<ElementalHeroId, THREE.MeshStandardMaterial>;
  private sphereMats!: Record<ElementalHeroId, THREE.Material>;
  private snowTex!: THREE.CanvasTexture;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private skyDomeMat!: THREE.ShaderMaterial;
  private backdropGroundMat!: THREE.MeshStandardMaterial;
  private pillarMat!: THREE.MeshStandardMaterial;
  private frameTrimMat!: THREE.MeshStandardMaterial;
  private cloudMat!: THREE.MeshStandardMaterial;
  private starMat!: THREE.PointsMaterial;
  private ambientFlakeMat!: THREE.MeshBasicMaterial;
  private desertIslandGroup!: THREE.Group;
  private jungleIslandGroup!: THREE.Group;
  private iceIslandGroup!: THREE.Group;
  private activeIslandTheme: LevelDef['theme'] = 'desert';
  private driftingClouds: Array<{ mesh: THREE.Group; speed: number; baseY: number; phase: number }> = [];
  private swayingProps: Array<{ mesh: THREE.Object3D; baseRotZ: number; speed: number; amp: number; phase: number }> = [];
  private floatingProps: Array<{
    mesh: THREE.Object3D;
    baseY: number;
    amp: number;
    speed: number;
    rotSpeed: number;
    phase: number;
  }> = [];
  private pulseMaterials: Array<{
    mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
    baseIntensity: number;
    speed: number;
    phase: number;
  }> = [];
  private lightningBolts: THREE.Group[] = [];
  private skyLightningMat: THREE.MeshBasicMaterial | null = null;
  private skyLightningTimer = 2.6;
  private thunderBoltBurst = 0;

  private waterShaderUniforms: Array<{ uTime: { value: number } }> = [];
  private vfxShaderUniforms: Array<{ uTime: { value: number } }> = [];
  private waterTrails = new Map<number, WaterStreamTrail>();
  private electricRigs = new Map<number, ElectricRig>();
  private windRigs = new Map<number, WindVortexRig>();

  private phase: GamePhase = 'title';
  private mode: GameMode = 'arcade';
  private selectedHero: HeroDefinition = HERO_ROSTER[0];
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private levelIndex = 0;
  private comboCount = 0;
  private cameraMode: CameraMode = 'dynamic';
  private bannerText: string | null = null;
  private phaseTimer = 0;
  private shakeIntensity = 0;

  private currentPlatforms: PlatformDef[] = [];
  private player!: PlayerState;
  private enemies: EnemyState[] = [];
  private boss: BossState | null = null;
  private ghost: GhostChaserState | null = null;
  private levelTimeRemaining = 180;
  private levelTimerHudSec = 180;
  private projectiles: SnowProjectile[] = [];
  private hazards: EnemyHazard[] = [];
  private pickups: PickupItem[] = [];
  private particles: BurstParticle[] = [];
  private nextEnemyId = 1;
  private levelTotalInitialEnemies = 0;
  private singleThrowBroken = false;
  private currentLaunchId = 0;
  private launchKillCounts = new Map<number, number>();
  private bonusRainTimer = 0;
  private bonusRainHudSec = 0;
  private bonusRainTriggered = false;
  private quadHelperTimer = 0;
  private towerScrollY = 0;
  private towerMaxScrollY = 0;
  private towerScrollGrace = 0;
  private towerSummitReached = false;
  private towerPendingSpawns: Array<{ x: number; y: number; type: EnemyKind; dir: 1 | -1 }> = [];
  private towerHudPct = -1;
  private towerPuzzleTimer = 0;
  private giantHudSec = 0;
  private giantVisualActive = false;
  private playerGlowMats: Array<{
    mat: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    baseEmissive: THREE.Color;
    baseIntensity: number;
  }> = [];
  private giantAuraGroup!: THREE.Group;
  private giantPlasmaMat!: THREE.ShaderMaterial;
  private giantGroundStarMat!: THREE.ShaderMaterial;
  private giantRibbonMats: THREE.MeshBasicMaterial[] = [];
  private giantStarTwinkles: THREE.Group[] = [];
  private giantLight!: THREE.PointLight;
  private starSparkGeo!: THREE.OctahedronGeometry;
  private starSparkMats: THREE.MeshBasicMaterial[] = [];

  private keys = new Set<string>();
  private virtualInput = { left: false, right: false, jump: false, shoot: false, down: false };
  private prevJumpPressed = false;
  private prevDownPressed = false;

  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private handleMapPointerMoveBound: (e: PointerEvent) => void;
  private handleMapPointerDownBound: (e: PointerEvent) => void;
  private handleMapPointerUpBound: (e: PointerEvent) => void;
  private mapPointerDownPos: { x: number; y: number } | null = null;
  private worldMap!: WorldMapController;
  private resizeObserver: ResizeObserver | null = null;
  private cameraAspectZBoost = 0;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onContextError: (lost: boolean) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextError = onContextError;

    try {
      const saved = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      this.highScore = 0;
    }

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#13223b');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2('#13223b', 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 160);
    this.camera.position.set(0, 6.2, 23.5);
    this.camera.lookAt(0, 5.2, 0);

    this.scene.add(this.worldGroup);
    this.scene.add(this.levelGroup);
    this.scene.add(this.actorsGroup);
    this.scene.add(this.fxGroup);

    this.setupLighting();
    this.initMaterials();
    this.buildAlpineBackdrop();
    this.initAmbientSnowfall();
    this.createPlayer();
    this.loadLevel(0);

    const levelMetas = LEVELS.map((lvl, idx) => ({
      level: idx + 1,
      island: (idx < 11 ? 1 : idx < 22 ? 2 : 3) as 1 | 2 | 3,
      name: lvl.name,
      isBoss: Boolean(lvl.boss),
    }));
    this.worldMap = new WorldMapController(
      this.renderer,
      this.scene.environment,
      levelMetas,
      this.selectedHero,
      () => this.emitHud(),
      (isJump) => {
        if (isJump) this.audio.jump();
        else this.audio.pickup();
      }
    );
    this.worldMap.resize(width, height);

    if (USE_EXTERNAL_GLB_MODELS) {
      this.tryAutoloadExternalModels();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleKeyUpBound = this.handleKeyUp.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.onContextError(true);
    };
    this.handleContextRestoredBound = () => {
      this.onContextError(false);
    };
    this.handleMapPointerMoveBound = (e: PointerEvent) => {
      if (this.phase !== 'worldMap') return;
      const over = this.worldMap.handlePointerMove(e.clientX, e.clientY, this.renderer.domElement);
      this.renderer.domElement.style.cursor = over ? 'pointer' : 'default';
    };
    this.handleMapPointerDownBound = (e: PointerEvent) => {
      if (this.phase !== 'worldMap') return;
      this.mapPointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this.handleMapPointerUpBound = (e: PointerEvent) => {
      if (this.phase !== 'worldMap') return;
      const down = this.mapPointerDownPos;
      this.mapPointerDownPos = null;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 22) return;
      const res = this.worldMap.handlePointerClick(e.clientX, e.clientY, this.renderer.domElement);
      if (res.clickedLevel !== null && !res.unlocked) {
        this.bannerText = `Completa el nivel ${res.clickedLevel - 1} para desbloquear el ${res.clickedLevel}`;
        this.emitHud();
      } else if (res.unlocked) {
        this.bannerText = null;
        this.emitHud();
      }
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('orientationchange', this.handleResizeBound);
    document.addEventListener('fullscreenchange', this.handleResizeBound);
    document.addEventListener('webkitfullscreenchange', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.addEventListener('pointermove', this.handleMapPointerMoveBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handleMapPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.handleMapPointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.handleResize();

    this.emitHud();
    this.startLoop();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x1e293b, 0.9);
    this.hemiLight.position.set(0, 28, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.95);
    this.keyLight.position.set(10, 22, 14);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 52;
    this.keyLight.shadow.camera.left = -14;
    this.keyLight.shadow.camera.right = 14;
    this.keyLight.shadow.camera.top = 16;
    this.keyLight.shadow.camera.bottom = -4;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
    this.rimLight.position.set(-14, 12, -10);
    this.scene.add(this.rimLight);
  }

  private initMaterials(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const stoneCanvas = document.createElement('canvas');
    stoneCanvas.width = 256;
    stoneCanvas.height = 256;
    const sctx = stoneCanvas.getContext('2d')!;
    sctx.fillStyle = '#9aa5b5';
    sctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      const offset = row % 2 === 0 ? 0 : 64;
      for (let col = -1; col < 3; col++) {
        const x = col * 128 + offset;
        const shade = 168 + ((row * 7 + col * 13) & 23);
        sctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
        sctx.fillRect(x + 3, y + 3, 122, 58);
        sctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        sctx.fillRect(x + 4, y + 4, 120, 6);
        sctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        sctx.fillRect(x + 4, y + 54, 120, 6);
      }
    }
    const stoneTex = new THREE.CanvasTexture(stoneCanvas);
    stoneTex.colorSpace = THREE.SRGBColorSpace;
    stoneTex.wrapS = THREE.RepeatWrapping;
    stoneTex.wrapT = THREE.RepeatWrapping;
    stoneTex.anisotropy = maxAniso;
    this.disposableTextures.push(stoneTex);

    this.platformStoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0x3b5d8a,
      roughness: 0.72,
      metalness: 0.14,
    });
    this.disposableMaterials.push(this.platformStoneMat);

    const snowCanvas = document.createElement('canvas');
    snowCanvas.width = 128;
    snowCanvas.height = 128;
    const nctx = snowCanvas.getContext('2d')!;
    nctx.fillStyle = '#f8fafc';
    nctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 180; i++) {
      const px = (i * 47) % 128;
      const py = (i * 83) % 128;
      nctx.fillStyle = i % 3 === 0 ? '#e2e8f0' : '#ffffff';
      nctx.fillRect(px, py, 3, 3);
    }
    this.snowTex = new THREE.CanvasTexture(snowCanvas);
    this.snowTex.colorSpace = THREE.SRGBColorSpace;
    this.snowTex.wrapS = THREE.RepeatWrapping;
    this.snowTex.wrapT = THREE.RepeatWrapping;
    this.snowTex.anisotropy = maxAniso;
    this.disposableTextures.push(this.snowTex);

    this.platformSnowTopMat = new THREE.MeshStandardMaterial({
      map: this.snowTex,
      color: 0xf8fbff,
      roughness: 0.42,
      metalness: 0.06,
    });
    this.disposableMaterials.push(this.platformSnowTopMat);

    this.iceTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.9,
    });
    this.disposableMaterials.push(this.iceTrimMat);

    const shCanvas = document.createElement('canvas');
    shCanvas.width = 64;
    shCanvas.height = 64;
    const shCtx = shCanvas.getContext('2d')!;
    const grad = shCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(5, 12, 24, 0.55)');
    grad.addColorStop(1, 'rgba(5, 12, 24, 0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 64, 64);
    this.contactShadowTex = new THREE.CanvasTexture(shCanvas);
    this.disposableTextures.push(this.contactShadowTex);

    this.projectileGeo = new THREE.SphereGeometry(0.24, 12, 10);
    this.dropletGeo = new THREE.SphereGeometry(0.11, 8, 6);
    this.sparkGeo = new THREE.BoxGeometry(0.055, 0.28, 0.055);
    this.windGustGeo = new THREE.BoxGeometry(0.28, 0.055, 0.055);
    this.hazardGeo = new THREE.SphereGeometry(0.28, 16, 14);
    this.hazardFireCoreGeo = new THREE.SphereGeometry(0.18, 10, 8);
    this.hazardFireShellGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.hazardFireTailGeo = new THREE.ConeGeometry(0.26, 0.92, 14, 1, true);
    this.hazardFireTailGeo.rotateZ(Math.PI / 2);
    this.hazardFireTailGeo.translate(-0.42, 0, 0);

    // Lanza de hielo cristalina multi-faceta
    const icePts = [
      new THREE.Vector2(0.0, -0.44),
      new THREE.Vector2(0.14, -0.14),
      new THREE.Vector2(0.22, 0.05),
      new THREE.Vector2(0.1, 0.28),
      new THREE.Vector2(0.0, 0.48),
    ];
    this.hazardIceLanceGeo = new THREE.LatheGeometry(icePts, 6);
    this.hazardIceLanceGeo.rotateZ(-Math.PI / 2);
    this.hazardIceCoreGeo = new THREE.OctahedronGeometry(0.14, 0);

    // Huevo 3D realista con perfil anatómico LatheGeometry y cáscara moteada pintada
    const eggPts = [
      new THREE.Vector2(0.0, -0.27),
      new THREE.Vector2(0.12, -0.245),
      new THREE.Vector2(0.2, -0.16),
      new THREE.Vector2(0.23, -0.05),
      new THREE.Vector2(0.215, 0.07),
      new THREE.Vector2(0.165, 0.2),
      new THREE.Vector2(0.09, 0.3),
      new THREE.Vector2(0.0, 0.35),
    ];
    this.hazardEggShellGeo = new THREE.LatheGeometry(eggPts, 20);
    this.hazardEggHalfGeo = new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);

    const eggCanvas = document.createElement('canvas');
    eggCanvas.width = 128;
    eggCanvas.height = 128;
    const ectx = eggCanvas.getContext('2d')!;
    const eggGrad = ectx.createLinearGradient(0, 0, 0, 128);
    eggGrad.addColorStop(0, '#fffdf5');
    eggGrad.addColorStop(0.55, '#fef6e0');
    eggGrad.addColorStop(1, '#f5e6c4');
    ectx.fillStyle = eggGrad;
    ectx.fillRect(0, 0, 128, 128);
    for (let s = 0; s < 34; s++) {
      const sx = (s * 43 + 11) % 120 + 4;
      const sy = (s * 67 + 17) % 108 + 10;
      const sr = 2.2 + (s % 4) * 1.4;
      ectx.fillStyle = s % 3 === 0 ? 'rgba(56, 189, 248, 0.68)' : s % 3 === 1 ? 'rgba(14, 165, 233, 0.45)' : 'rgba(217, 119, 6, 0.28)';
      ectx.beginPath();
      ectx.ellipse(sx, sy, sr * 1.25, sr * 0.85, (s * 0.7) % Math.PI, 0, Math.PI * 2);
      ectx.fill();
    }
    const eggTex = new THREE.CanvasTexture(eggCanvas);
    eggTex.colorSpace = THREE.SRGBColorSpace;
    eggTex.wrapS = THREE.RepeatWrapping;
    eggTex.anisotropy = maxAniso;
    this.disposableTextures.push(eggTex);

    // Tornado volumétrico AAA para el Mono Azul
    const tornOuterPts = [
      new THREE.Vector2(0.24, 0.04),
      new THREE.Vector2(0.32, 0.36),
      new THREE.Vector2(0.5, 0.82),
      new THREE.Vector2(0.78, 1.38),
      new THREE.Vector2(1.06, 1.88),
      new THREE.Vector2(1.22, 2.2),
    ];
    this.tornadoOuterGeo = new THREE.LatheGeometry(tornOuterPts, 28);
    const tornInnerPts = [
      new THREE.Vector2(0.14, 0.06),
      new THREE.Vector2(0.21, 0.44),
      new THREE.Vector2(0.34, 0.96),
      new THREE.Vector2(0.54, 1.54),
      new THREE.Vector2(0.74, 2.1),
    ];
    this.tornadoInnerGeo = new THREE.LatheGeometry(tornInnerPts, 22);

    const makeHelixTube = (phaseOffset: number, radiusScale: number, tubeR: number): THREE.TubeGeometry => {
      const pts: THREE.Vector3[] = [];
      const steps = 32;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const ang = u * Math.PI * 2 * 2.5 + phaseOffset;
        const r = (0.24 + Math.pow(u, 1.15) * 0.94) * radiusScale;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.08 + u * 2.08, Math.sin(ang) * r));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, tubeR, 6, false);
    };
    this.tornadoRibbonGeo1 = makeHelixTube(0, 1.0, 0.042);
    this.tornadoRibbonGeo2 = makeHelixTube(Math.PI, 0.86, 0.032);
    this.tornadoDustRingGeo = new THREE.RingGeometry(0.22, 0.98, 24);
    this.tornadoDustRingGeo.rotateX(-Math.PI / 2);

    // Aliento de fuego direccional volumétrico (4 ejes) para el Chango Amarillo
    const breathOuterPts = [
      new THREE.Vector2(0.08, 0.0),
      new THREE.Vector2(0.24, 0.42),
      new THREE.Vector2(0.46, 1.15),
      new THREE.Vector2(0.64, 2.05),
      new THREE.Vector2(0.56, 2.85),
      new THREE.Vector2(0.18, 3.35),
      new THREE.Vector2(0.0, 3.45),
    ];
    this.flameBreathOuterGeo = new THREE.LatheGeometry(breathOuterPts, 22);
    this.flameBreathOuterGeo.rotateZ(-Math.PI / 2);

    const breathInnerPts = [
      new THREE.Vector2(0.06, 0.0),
      new THREE.Vector2(0.18, 0.45),
      new THREE.Vector2(0.28, 1.1),
      new THREE.Vector2(0.22, 1.78),
      new THREE.Vector2(0.0, 2.25),
    ];
    this.flameBreathInnerGeo = new THREE.LatheGeometry(breathInnerPts, 16);
    this.flameBreathInnerGeo.rotateZ(-Math.PI / 2);

    this.flameBreathMuzzleGeo = new THREE.RingGeometry(0.14, 0.36, 18);
    this.flameBreathMuzzleGeo.rotateY(Math.PI / 2);

    this.featherGeo = new THREE.ConeGeometry(0.08, 0.3, 4);
    this.featherGeo.scale(1.0, 1.0, 0.28);
    this.shockRingGeo = new THREE.RingGeometry(0.26, 0.44, 24);
    this.shockRingGeo.rotateX(-Math.PI / 2);

    this.ninjaSlashGeo = new THREE.ConeGeometry(0.32, 1.35, 8, 1, true);
    this.ninjaSlashGeo.rotateZ(Math.PI / 2);
    this.ninjaGlintGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.quadBeamGeo = new THREE.CylinderGeometry(0.06, 0.14, 1.35, 8, 1, true);

    this.parachuteCanopyGeo = new THREE.SphereGeometry(0.86, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
    this.parachuteBandGeo = new THREE.TorusGeometry(0.84, 0.045, 6, 20);
    this.parachuteCordGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.25, 5);

    const sharedTimeUniform = { uTime: { value: 0 } };
    this.vfxShaderUniforms.push(sharedTimeUniform);

    const fbmGlsl = `
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise2d(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2d(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }
    `;

    this.tornadoOuterShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        void main() {
          vUv = uv;
          float swirl = uv.y * 14.0 - uTime * 16.0 + uv.x * 6.28318;
          vec3 displaced = position + normal * (sin(swirl) * (0.03 + uv.y * 0.085));
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        ${fbmGlsl}
        void main() {
          vec2 flowUv = vec2(vUv.x * 5.0 + vUv.y * 3.8 - uTime * 4.2, vUv.y * 3.6 - uTime * 2.4);
          float streaks = fbm(flowUv);
          float wisps = fbm(flowUv * 1.9 + vec2(-uTime * 2.1, uTime * 1.3));
          float fresnel = pow(1.0 - abs(vNormalView.z), 1.45);
          float band = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float alpha = clamp((streaks * 0.65 + wisps * 0.45 + fresnel * 0.35) * band * 0.92, 0.0, 0.9);
          vec3 deepWind = vec3(0.06, 0.48, 0.88);
          vec3 mistCyan = vec3(0.45, 0.88, 0.99);
          vec3 frostFoam = vec3(0.95, 0.99, 1.0);
          vec3 col = mix(deepWind, mistCyan, streaks);
          col = mix(col, frostFoam, smoothstep(0.55, 0.9, wisps + fresnel * 0.35));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.tornadoInnerShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          float wave = sin(uv.y * 18.0 - uTime * 22.0 + uv.x * 12.566) * 0.035;
          vec3 displaced = position + normal * wave;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        ${fbmGlsl}
        void main() {
          vec2 st = vec2(vUv.x * 4.0 + vUv.y * 5.0 - uTime * 6.0, vUv.y * 4.2 - uTime * 3.2);
          float n = fbm(st);
          float band = smoothstep(0.02, 0.2, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
          float alpha = smoothstep(0.28, 0.82, n) * band * 0.72;
          vec3 col = mix(vec3(0.22, 0.78, 1.0), vec3(1.0, 1.0, 1.0), smoothstep(0.45, 0.85, n));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.tornadoRibbonMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.tornadoDustRingMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.fireHazardShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        void main() {
          vUv = uv;
          float pulse = sin(position.x * 10.0 + uTime * 18.0) * cos(position.y * 10.0 - uTime * 15.0) * 0.028;
          vec3 displaced = position + normal * pulse;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        ${fbmGlsl}
        void main() {
          float n = fbm(vUv * 4.5 + vec2(-uTime * 3.4, uTime * 2.1));
          float rim = pow(1.0 - abs(vNormalView.z), 1.35);
          vec3 core = vec3(1.0, 0.97, 0.68);
          vec3 mid = vec3(1.0, 0.45, 0.05);
          vec3 edge = vec3(0.88, 0.08, 0.02);
          vec3 col = mix(core, mid, smoothstep(0.25, 0.75, n + rim * 0.35));
          col = mix(col, edge, smoothstep(0.55, 1.0, rim + n * 0.25));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.flameBreathShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        void main() {
          vUv = uv;
          float flicker = sin(uv.y * 10.0 - uTime * 28.0 + uv.x * 6.28318) * (0.02 + uv.y * 0.09);
          vec3 displaced = position + normal * flicker;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        ${fbmGlsl}
        void main() {
          vec2 st = vec2(vUv.x * 4.0, vUv.y * 3.4 - uTime * 6.8);
          float n = fbm(st);
          float licks = fbm(st * 2.1 + vec2(1.4, -uTime * 4.0));
          float tipFade = 1.0 - smoothstep(0.52, 0.98, vUv.y + (n - 0.5) * 0.36);
          float mouthFade = smoothstep(0.0, 0.07, vUv.y);
          float rim = 0.55 + 0.45 * abs(vNormalView.z);
          float alpha = clamp((n * 0.72 + licks * 0.42) * tipFade * mouthFade * rim * 1.15, 0.0, 0.95);
          vec3 whiteHot = vec3(1.0, 0.98, 0.75);
          vec3 orangeFlame = vec3(1.0, 0.46, 0.04);
          vec3 crimsonTip = vec3(0.92, 0.11, 0.02);
          vec3 col = mix(whiteHot, orangeFlame, smoothstep(0.05, 0.52, vUv.y + (1.0 - licks) * 0.25));
          col = mix(col, crimsonTip, smoothstep(0.48, 0.95, vUv.y));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.flameBreathInnerMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.flameBreathMuzzleMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.hazardFireMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 1.05,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    this.hazardFireCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
    });
    this.hazardFireTailMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.hazardIceMat = new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.88,
      roughness: 0.1,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.88,
    });
    this.hazardIceCoreMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
    });
    this.hazardEggShellMat = new THREE.MeshPhysicalMaterial({
      map: eggTex,
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    });
    this.hazardEggYolkMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
    });
    this.featherWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide });
    this.featherBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    this.ninjaSlashMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ninjaGlintMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.quadBeamMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.parachuteCanopyMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.22,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    this.parachuteStripeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    this.parachuteCordMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.6,
    });

    // =========================================================================
    // FLUJO DE LAVA FUNDIDA Y FUEGO VIVO ASCENDENTE (Niveles de Torre 10, 21, 32)
    // =========================================================================
    const lavaWaveGlsl = `
      float lavaWave(float x, float z, float t) {
        return sin(x * 0.68 + t * 2.15) * 0.085
             + cos(x * 1.45 - t * 3.1 + z * 0.9) * 0.055
             + sin(x * 2.6 + z * 1.4 + t * 4.2) * 0.025;
      }
    `;

    this.towerLavaSurfaceGeo = new THREE.PlaneGeometry(21.8, 4.5, 56, 12);
    this.towerLavaSurfaceGeo.rotateX(-Math.PI / 2);

    this.towerLavaCurtainGeo = new THREE.PlaneGeometry(21.8, 16.0, 56, 18);
    this.towerLavaCurtainGeo.translate(0, -8.0, 0);

    this.towerFireRibbonGeo = new THREE.PlaneGeometry(21.8, 1.45, 64, 10);
    this.towerFireRibbonGeo.translate(0, 0.62, 0);

    this.towerLavaFluidShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        ${lavaWaveGlsl}
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Tanto la superficie (y == 0) como el borde superior de la cortina (y == 0) comparten la misma ola
          float crestMask = smoothstep(-0.35, 0.02, pos.y);
          pos.y += lavaWave(pos.x, pos.z, uTime) * crestMask;
          vLocalPos = pos;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        ${fbmGlsl}
        void main() {
          vec2 flowUv = vec2(vLocalPos.x * 0.24 + uTime * 0.14, vLocalPos.y * 0.34 - uTime * 0.38 + vLocalPos.z * 0.26);
          vec2 warp = vec2(fbm(flowUv * 1.5), fbm(flowUv * 1.5 + vec2(4.2, -1.9)));
          float magma = fbm(flowUv * 2.2 + warp * 1.35 + vec2(0.0, -uTime * 0.24));
          float cells = fbm(flowUv * 4.4 - warp * 1.15 + vec2(uTime * 0.12, -uTime * 0.48));
          float crestGlow = smoothstep(-1.8, 0.12, vLocalPos.y);
          float heat = clamp(magma * 0.72 + cells * 0.45 + crestGlow * 0.36, 0.0, 1.0);

          vec3 crust = vec3(0.24, 0.03, 0.01);
          vec3 moltenRed = vec3(0.86, 0.16, 0.02);
          vec3 moltenOrange = vec3(1.0, 0.46, 0.05);
          vec3 whiteHot = vec3(1.0, 0.92, 0.56);

          vec3 col = mix(crust, moltenRed, smoothstep(0.22, 0.52, heat));
          col = mix(col, moltenOrange, smoothstep(0.48, 0.78, heat));
          col = mix(col, whiteHot, smoothstep(0.76, 0.98, heat));
          // Oscurece levemente hacia las profundidades para enfatizar que la lava arde desde abajo
          float depthFade = mix(0.58, 1.12, smoothstep(-10.0, 0.1, vLocalPos.y));
          gl_FragColor = vec4(col * depthFade, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    this.towerLiveFireShaderMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedTimeUniform.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        ${lavaWaveGlsl}
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = lavaWave(pos.x, pos.z, uTime);
          pos.y += wave * (1.0 - uv.y * 0.45);
          // Ondulación lateral viva conforme sube la flama sin tapar la vista frontal
          pos.z += sin(pos.x * 1.3 + uTime * 5.6 + uv.y * 4.2) * (0.14 * uv.y);
          pos.x += cos(uv.y * 5.0 - uTime * 7.2 + pos.x * 0.8) * (0.09 * uv.y);
          vLocalPos = pos;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        ${fbmGlsl}
        void main() {
          vec2 uv1 = vec2(vLocalPos.x * 0.48 + sin(vUv.y * 4.0 - uTime * 3.2) * 0.16, vUv.y * 2.15 - uTime * 2.75);
          vec2 uv2 = vec2(vLocalPos.x * 0.92 - uTime * 0.28, vUv.y * 3.4 - uTime * 4.1);
          float n1 = fbm(uv1);
          float n2 = fbm(uv2);
          float tongues = n1 * 0.65 + n2 * 0.45;
          // Se desvanece suavemente a transparente mucho antes del tope para nunca tapar la cámara
          float edgeMask = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.16, vUv.y) * pow(max(0.0, 1.0 - vUv.y), 1.65);
          float flame = smoothstep(0.32 + vUv.y * 0.36, 0.84, tongues) * vertFade * edgeMask;

          vec3 baseOrange = vec3(1.0, 0.32, 0.02);
          vec3 goldCore = vec3(1.0, 0.72, 0.12);
          vec3 hotTip = vec3(1.0, 0.96, 0.68);
          vec3 col = mix(baseOrange, goldCore, smoothstep(0.25, 0.68, tongues));
          col = mix(col, hotTip, smoothstep(0.68, 0.95, tongues) * (1.0 - vUv.y * 0.75));
          gl_FragColor = vec4(col, clamp(flame * 0.92, 0.0, 0.9));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.disposableGeometries.push(
      this.hazardFireCoreGeo,
      this.hazardFireShellGeo,
      this.hazardFireTailGeo,
      this.hazardIceLanceGeo,
      this.hazardIceCoreGeo,
      this.hazardEggShellGeo,
      this.hazardEggHalfGeo,
      this.tornadoOuterGeo,
      this.tornadoInnerGeo,
      this.tornadoRibbonGeo1,
      this.tornadoRibbonGeo2,
      this.tornadoDustRingGeo,
      this.flameBreathOuterGeo,
      this.flameBreathInnerGeo,
      this.flameBreathMuzzleGeo,
      this.featherGeo,
      this.shockRingGeo,
      this.ninjaSlashGeo,
      this.ninjaGlintGeo,
      this.quadBeamGeo,
      this.parachuteCanopyGeo,
      this.parachuteBandGeo,
      this.parachuteCordGeo,
      this.towerLavaSurfaceGeo,
      this.towerLavaCurtainGeo,
      this.towerFireRibbonGeo
    );
    this.disposableMaterials.push(
      this.hazardFireMat,
      this.fireHazardShaderMat,
      this.hazardFireCoreMat,
      this.hazardFireTailMat,
      this.hazardIceMat,
      this.hazardIceCoreMat,
      this.hazardEggShellMat,
      this.hazardEggYolkMat,
      this.tornadoOuterShaderMat,
      this.tornadoInnerShaderMat,
      this.tornadoRibbonMat,
      this.tornadoDustRingMat,
      this.flameBreathShaderMat,
      this.flameBreathInnerMat,
      this.flameBreathMuzzleMat,
      this.featherWhiteMat,
      this.featherBlueMat,
      this.ninjaSlashMat,
      this.ninjaGlintMat,
      this.quadBeamMat,
      this.parachuteCanopyMat,
      this.parachuteStripeMat,
      this.parachuteCordMat,
      this.towerLavaFluidShaderMat,
      this.towerLiveFireShaderMat
    );

    const waterProjMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });
    this.attachLiquidWaterShader(waterProjMat, 0.045, 16.0, 'proj');

    const electricProjMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.12,
      metalness: 0.25,
    });
    this.attachElectricPlasmaShader(electricProjMat, 0.05, 32.0, 'eproj');

    const windProjMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x10b981,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    this.attachWindVortexShader(windProjMat, 0.05, 24.0, 'wproj');

    this.projMats = {
      snow: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 0.5, roughness: 0.2 }),
      water: waterProjMat,
      electric: electricProjMat,
      wind: windProjMat,
    };

    const waterCrustMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.68,
    });
    this.attachLiquidWaterShader(waterCrustMat, 0.055, 10.5, 'crust');

    const electricCrustMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      roughness: 0.15,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.attachElectricPlasmaShader(electricCrustMat, 0.06, 26.0, 'ecrust');

    const windCrustMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.58,
      roughness: 0.2,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.attachWindVortexShader(windCrustMat, 0.06, 18.0, 'wcrust');

    this.crustMats = {
      snow: new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.52, transparent: true, opacity: 0.88 }),
      water: waterCrustMat,
      electric: electricCrustMat,
      wind: windCrustMat,
    };

    const waterSphereMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.48,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.attachLiquidWaterShader(waterSphereMat, 0.085, 13.0, 'sphere');

    const electricSphereMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.attachElectricPlasmaShader(electricSphereMat, 0.08, 30.0, 'esphere');

    const windSphereMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.68,
      roughness: 0.16,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.attachWindVortexShader(windSphereMat, 0.075, 22.0, 'wsphere');

    this.sphereMats = {
      snow: new THREE.MeshStandardMaterial({ map: this.snowTex, color: 0xf0f9ff, roughness: 0.35, metalness: 0.08 }),
      water: waterSphereMat,
      electric: electricSphereMat,
      wind: windSphereMat,
    };

    this.disposableGeometries.push(this.projectileGeo, this.dropletGeo, this.sparkGeo, this.windGustGeo, this.hazardGeo);
    this.waterDropCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    this.waterDropFoamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.92 });
    this.sparkGoldMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkCyanMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.windMintMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.windWhiteMat = new THREE.MeshBasicMaterial({
      color: 0xecfdf5,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposableMaterials.push(
      this.hazardFireMat,
      this.hazardIceMat,
      this.waterDropCyanMat,
      this.waterDropFoamMat,
      this.sparkGoldMat,
      this.sparkCyanMat,
      this.windMintMat,
      this.windWhiteMat,
      ...Object.values(this.projMats),
      ...Object.values(this.crustMats),
      ...Object.values(this.sphereMats)
    );
  }

  private attachWindVortexShader(
    mat: THREE.MeshStandardMaterial,
    amp: number,
    speed: number,
    tag: string
  ): void {
    mat.customProgramCacheKey = () => `wind_vortex_${tag}`;
    mat.onBeforeCompile = (shader) => {
      const uTime = { value: this.clock.elapsedTime };
      shader.uniforms.uTime = uTime;
      this.waterShaderUniforms.push({ uTime });

      shader.vertexShader =
        `uniform float uTime;\nvarying vec3 vWindLocalPos;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float twistAng = position.y * 4.2 - uTime * ${speed.toFixed(2)};
          float cs = cos(twistAng * 0.14);
          float sn = sin(twistAng * 0.14);
          transformed.xz = mat2(cs, -sn, sn, cs) * transformed.xz;
          float puff = sin(position.y * 9.0 - uTime * ${(speed * 1.15).toFixed(2)} + atan(position.z, position.x) * 3.0);
          transformed += normal * (puff * ${amp.toFixed(4)});
          vWindLocalPos = transformed;`
        );

      shader.fragmentShader =
        `uniform float uTime;\nvarying vec3 vWindLocalPos;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float swirlAng = atan(vWindLocalPos.z, vWindLocalPos.x);
          float spiralA = sin(swirlAng * 3.0 + vWindLocalPos.y * 8.5 - uTime * ${(speed * 0.9).toFixed(2)});
          float spiralB = cos(swirlAng * 2.0 - vWindLocalPos.y * 6.0 + uTime * ${(speed * 0.7).toFixed(2)});
          float gustBand = smoothstep(0.18, 0.94, (spiralA * 0.6 + spiralB * 0.4) * 0.5 + 0.5);
          vec3 deepEmerald = vec3(0.04, 0.54, 0.42);
          vec3 mintSwirl = vec3(0.38, 0.96, 0.78);
          vec3 airMist = vec3(0.92, 1.0, 0.97);
          diffuseColor.rgb = mix(deepEmerald, mintSwirl, gustBand);
          diffuseColor.rgb = mix(diffuseColor.rgb, airMist, smoothstep(0.76, 0.98, gustBand) * 0.8);`
        );
    };
  }

  private attachElectricPlasmaShader(
    mat: THREE.MeshStandardMaterial,
    amp: number,
    speed: number,
    tag: string
  ): void {
    mat.customProgramCacheKey = () => `electric_plasma_${tag}`;
    mat.onBeforeCompile = (shader) => {
      const uTime = { value: this.clock.elapsedTime };
      shader.uniforms.uTime = uTime;
      this.waterShaderUniforms.push({ uTime });

      shader.vertexShader =
        `uniform float uTime;\nvarying vec3 vElecLocalPos;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float j1 = sin(position.x * 16.0 + uTime * ${speed.toFixed(2)}) * cos(position.y * 14.0 - uTime * ${(speed * 0.88).toFixed(2)});
          float j2 = sin((position.y - position.z) * 20.0 + uTime * ${(speed * 1.35).toFixed(2)});
          transformed += normal * ((j1 + j2 * 0.6) * ${amp.toFixed(4)});
          vElecLocalPos = transformed;`
        );

      shader.fragmentShader =
        `uniform float uTime;\nvarying vec3 vElecLocalPos;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float arcA = abs(sin(vElecLocalPos.x * 14.0 + uTime * 26.0 + sin(vElecLocalPos.y * 16.0 - uTime * 21.0) * 1.4));
          float arcB = abs(cos(vElecLocalPos.y * 15.0 - uTime * 24.0 + vElecLocalPos.z * 12.0));
          float bolt = smoothstep(0.72, 0.98, max(arcA, arcB));
          vec3 plasmaBlue = vec3(0.14, 0.52, 1.0);
          vec3 thunderGold = vec3(1.0, 0.84, 0.14);
          vec3 whiteCore = vec3(0.96, 0.99, 1.0);
          diffuseColor.rgb = mix(plasmaBlue, thunderGold, arcA * 0.78 + 0.22);
          diffuseColor.rgb = mix(diffuseColor.rgb, whiteCore, bolt * 0.92);`
        );
    };
  }

  private attachLiquidWaterShader(
    mat: THREE.MeshPhysicalMaterial,
    waveAmp: number,
    waveSpeed: number,
    tag: string
  ): void {
    mat.customProgramCacheKey = () => `liquid_water_${tag}`;
    mat.onBeforeCompile = (shader) => {
      const uTime = { value: this.clock.elapsedTime };
      shader.uniforms.uTime = uTime;
      this.waterShaderUniforms.push({ uTime });

      shader.vertexShader =
        `uniform float uTime;\nvarying vec3 vWaterLocalPos;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float w1 = sin(position.x * 7.2 + uTime * ${waveSpeed.toFixed(2)}) * cos(position.y * 5.8 - uTime * ${(waveSpeed * 0.85).toFixed(2)});
          float w2 = sin((position.y + position.z) * 9.5 - uTime * ${(waveSpeed * 1.3).toFixed(2)});
          transformed += normal * ((w1 + w2 * 0.55) * ${waveAmp.toFixed(4)});
          vWaterLocalPos = transformed;`
        );

      shader.fragmentShader =
        `uniform float uTime;\nvarying vec3 vWaterLocalPos;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float c1 = sin(vWaterLocalPos.x * 9.5 - uTime * 11.5 + vWaterLocalPos.y * 6.5);
          float c2 = cos(vWaterLocalPos.y * 11.0 + uTime * 9.0 - vWaterLocalPos.z * 8.5);
          float caustic = smoothstep(0.08, 0.95, (c1 * 0.5 + c2 * 0.5) * 0.5 + 0.5);
          vec3 deepWater = vec3(0.02, 0.44, 0.84);
          vec3 brightAqua = vec3(0.24, 0.88, 1.0);
          vec3 whiteFoam = vec3(0.92, 0.99, 1.0);
          diffuseColor.rgb = mix(deepWater, brightAqua, caustic * 0.88);
          diffuseColor.rgb = mix(diffuseColor.rgb, whiteFoam, smoothstep(0.74, 0.97, caustic) * 0.72);`
        );
    };
  }

  private createContactShadow(radius = 0.65): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    const mat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    this.disposableGeometries.push(geo);
    this.disposableMaterials.push(mat);
    return mesh;
  }

  private buildAlpineBackdrop(): void {
    // 1) Domo Celestial Procedural con Gradiente y Bandas Dobles de Aurora Boreal / Sol / Canopy
    const skyGeo = new THREE.SphereGeometry(92, 28, 18);
    this.skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uZenith: { value: new THREE.Color('#132c52') },
        uHorizon: { value: new THREE.Color('#d97706') },
        uAurora: { value: new THREE.Color('#fde68a') },
        uAurora2: { value: new THREE.Color('#f59e0b') },
        uAuroraAmp: { value: 0.45 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform float uTime;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uAurora;
        uniform vec3 uAurora2;
        uniform float uAuroraAmp;
        void main() {
          float h = clamp(vWorldDir.y * 1.45 + 0.12, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.72));

          float wave1 = sin(vWorldDir.x * 5.2 + uTime * 0.55 + sin(vWorldDir.z * 3.0) * 1.4);
          float wave2 = cos(vWorldDir.x * 9.6 - uTime * 0.75);
          float bandMask = smoothstep(0.04, 0.34, vWorldDir.y) * smoothstep(0.82, 0.24, vWorldDir.y);
          float ribbon1 = smoothstep(0.12, 0.95, (wave1 * 0.62 + wave2 * 0.38) * 0.5 + 0.5);
          float ribbon2 = smoothstep(0.2, 0.96, (sin(vWorldDir.x * 7.4 - uTime * 0.48 + 1.4) * 0.55 + cos(vWorldDir.z * 4.5 + uTime * 0.6) * 0.45) * 0.5 + 0.5);
          col += uAurora * (bandMask * ribbon1 * uAuroraAmp);
          col += uAurora2 * (bandMask * ribbon2 * uAuroraAmp * 0.75);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.waterShaderUniforms.push({ uTime: this.skyDomeMat.uniforms.uTime });
    const skyDome = new THREE.Mesh(skyGeo, this.skyDomeMat);
    skyDome.position.set(0, 4, -10);
    this.worldGroup.add(skyDome);
    this.disposableGeometries.push(skyGeo);
    this.disposableMaterials.push(this.skyDomeMat);

    // 2) Campo de Estrellas Distantes Centelleantes
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.35;
      const dist = 48 + Math.random() * 24;
      starPos[i * 3] = Math.sin(ang) * dist;
      starPos[i * 3 + 1] = 4 + Math.random() * 34;
      starPos[i * 3 + 2] = -Math.cos(ang) * dist - 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.42,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, this.starMat);
    this.worldGroup.add(stars);
    this.disposableGeometries.push(starGeo);
    this.disposableMaterials.push(this.starMat);

    // 3) Nubes Estilizadas Flotantes en Parallax
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x334155,
      emissiveIntensity: 0.25,
      roughness: 0.88,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
    });
    this.disposableMaterials.push(this.cloudMat);
    const puffGeo = new THREE.SphereGeometry(1.0, 10, 8);
    this.disposableGeometries.push(puffGeo);

    for (let i = 0; i < 10; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const m = new THREE.Mesh(puffGeo, this.cloudMat);
        const s = 0.85 + ((j === 1 ? 0.55 : 0.1) + (i % 2) * 0.15);
        m.scale.set(s * 1.45, s * 0.65, s * 0.85);
        m.position.set((j - (puffs - 1) * 0.5) * 1.4, j === 1 ? 0.35 : 0, (j % 2) * 0.25);
        cg.add(m);
      }
      const baseY = 9.5 + (i % 4) * 2.2;
      cg.position.set(-40 + i * 8.6, baseY, -22 - (i % 3) * 8);
      const scale = 0.95 + (i % 3) * 0.35;
      cg.scale.setScalar(scale);
      this.worldGroup.add(cg);
      this.driftingClouds.push({
        mesh: cg,
        speed: 0.55 + (i % 4) * 0.28,
        baseY,
        phase: i * 0.9,
      });
    }

    // 4) Suelo Extendido & Marco Arquitectónico Abierto de la Arena
    const groundGeo = new THREE.PlaneGeometry(170, 110);
    this.backdropGroundMat = new THREE.MeshStandardMaterial({
      color: 0x162b4a,
      emissive: 0x071224,
      emissiveIntensity: 0.2,
      roughness: 0.88,
      metalness: 0.06,
    });
    const ground = new THREE.Mesh(groundGeo, this.backdropGroundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.35, -14);
    ground.receiveShadow = true;
    this.worldGroup.add(ground);
    this.disposableGeometries.push(groundGeo);
    this.disposableMaterials.push(this.backdropGroundMat);

    this.pillarMat = new THREE.MeshStandardMaterial({
      color: 0x2b4568,
      roughness: 0.68,
      metalness: 0.18,
    });
    this.frameTrimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.55,
    });
    this.disposableMaterials.push(this.pillarMat, this.frameTrimMat);

    const colGeo = new THREE.BoxGeometry(1.45, 14.2, 2.8);
    const plinthGeo = new THREE.BoxGeometry(1.9, 0.85, 3.3);
    const capGeo = new THREE.BoxGeometry(1.8, 0.52, 3.15);
    const sconceGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.32, 8);
    const crystalGeo = new THREE.OctahedronGeometry(0.58, 0);
    const ringGeo = new THREE.TorusGeometry(0.74, 0.055, 8, 20);
    this.disposableGeometries.push(colGeo, plinthGeo, capGeo, sconceGeo, crystalGeo, ringGeo);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Group();
      const col = new THREE.Mesh(colGeo, this.pillarMat);
      col.position.y = 7.0;
      col.castShadow = true;
      col.receiveShadow = true;

      const plinth = new THREE.Mesh(plinthGeo, this.frameTrimMat);
      plinth.position.y = 0.25;

      const cap = new THREE.Mesh(capGeo, this.platformSnowTopMat);
      cap.position.y = 14.3;

      const crystal = new THREE.Mesh(crystalGeo, this.iceTrimMat);
      crystal.position.y = 15.35;
      this.floatingProps.push({
        mesh: crystal,
        baseY: 15.35,
        amp: 0.2,
        speed: 2.2,
        rotSpeed: 1.4 * side,
        phase: side * 0.8,
      });

      const ring = new THREE.Mesh(ringGeo, this.frameTrimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 15.35;

      for (const h of [3.5, 7.6, 11.4]) {
        const sconce = new THREE.Mesh(sconceGeo, this.iceTrimMat);
        sconce.position.set(-side * 0.82, h, 0.8);
        pillar.add(sconce);
      }

      pillar.add(col, plinth, cap, crystal, ring);
      pillar.position.set(side * (ARENA_HALF_W + 0.78), 0, 0);
      this.worldGroup.add(pillar);
    }

    // Balaustrada baja trasera que deja el horizonte 100% visible detrás de las plataformas
    const parapetGeo = new THREE.BoxGeometry(22.4, 0.65, 0.55);
    const parapet = new THREE.Mesh(parapetGeo, this.pillarMat);
    parapet.position.set(0, 0.02, -2.05);
    const parapetTrimGeo = new THREE.BoxGeometry(22.6, 0.14, 0.68);
    const parapetTrim = new THREE.Mesh(parapetTrimGeo, this.frameTrimMat);
    parapetTrim.position.set(0, 0.36, -2.05);
    this.worldGroup.add(parapet, parapetTrim);
    this.disposableGeometries.push(parapetGeo, parapetTrimGeo);

    // ========================================================================
    // ISLA 1: DESIERTO DORADO (Pirámides, dunas, palmeras, cactus y obeliscos solares)
    // ========================================================================
    this.desertIslandGroup = new THREE.Group();
    this.worldGroup.add(this.desertIslandGroup);

    const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.85, flatShading: true });
    const duneMat = new THREE.MeshStandardMaterial({ color: 0xe6b467, roughness: 0.9 });
    const goldCapMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.78,
    });
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x784b26, roughness: 0.88 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.65, flatShading: true });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
    const oasisMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.25,
    });
    this.disposableMaterials.push(
      sandstoneMat,
      duneMat,
      goldCapMat,
      palmTrunkMat,
      palmLeafMat,
      cactusMat,
      sunOrbMat,
      oasisMat
    );

    const pyramids = [
      { x: -24, z: -26, r: 13, h: 17 },
      { x: -6, z: -32, r: 16, h: 22 },
      { x: 13, z: -28, r: 14, h: 19 },
      { x: 28, z: -22, r: 11, h: 15 },
    ];
    for (const p of pyramids) {
      const pg = new THREE.Group();
      const bodyGeo = new THREE.ConeGeometry(p.r, p.h, 4);
      const body = new THREE.Mesh(bodyGeo, sandstoneMat);
      body.rotation.y = Math.PI / 4;
      body.position.y = p.h * 0.46 - 0.35;
      const capGeo = new THREE.ConeGeometry(p.r * 0.24, p.h * 0.24, 4);
      const cap = new THREE.Mesh(capGeo, goldCapMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.y = p.h * 0.84 - 0.35;
      pg.add(body, cap);
      pg.position.set(p.x, 0, p.z);
      this.desertIslandGroup.add(pg);
      this.disposableGeometries.push(bodyGeo, capGeo);
    }

    const duneGeo = new THREE.SphereGeometry(9, 16, 10);
    const oasisGeo = new THREE.CircleGeometry(6.5, 24);
    const obeliskGeo = new THREE.CylinderGeometry(0.45, 0.78, 7.5, 4);
    const palmSegGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.35, 7);
    const frondGeo = new THREE.ConeGeometry(0.45, 2.2, 5);
    const cactusBodyGeo = new THREE.CylinderGeometry(0.24, 0.26, 2.5, 8);
    const cactusArmGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.95, 7);
    const sunRingGeo = new THREE.TorusGeometry(1.4, 0.1, 8, 24);
    this.disposableGeometries.push(duneGeo, oasisGeo, obeliskGeo, palmSegGeo, frondGeo, cactusBodyGeo, cactusArmGeo, sunRingGeo);

    for (let i = 0; i < 6; i++) {
      const dune = new THREE.Mesh(duneGeo, duneMat);
      dune.scale.set(2.2, 0.36 + (i % 2) * 0.14, 1.1);
      dune.position.set(-34 + i * 13.5, -0.5, -14 - (i % 3) * 4.5);
      this.desertIslandGroup.add(dune);
    }

    const oasis = new THREE.Mesh(oasisGeo, oasisMat);
    oasis.rotation.x = -Math.PI / 2;
    oasis.scale.set(1.9, 0.85, 1);
    oasis.position.set(0, -0.31, -10.5);
    this.desertIslandGroup.add(oasis);

    for (const ox of [-14.5, 14.5]) {
      const ob = new THREE.Mesh(obeliskGeo, sandstoneMat);
      ob.position.set(ox, 3.4, -14.5);
      ob.rotation.y = Math.PI / 4;
      const sunRing = new THREE.Mesh(sunRingGeo, goldCapMat);
      sunRing.position.set(ox, 8.3, -14.5);
      this.desertIslandGroup.add(ob, sunRing);
      this.floatingProps.push({
        mesh: sunRing,
        baseY: 8.3,
        amp: 0.35,
        speed: 1.8,
        rotSpeed: 1.2 * Math.sign(ox),
        phase: ox * 0.2,
      });
    }

    for (let i = 0; i < 10; i++) {
      const palm = new THREE.Group();
      for (let s = 0; s < 3; s++) {
        const seg = new THREE.Mesh(palmSegGeo, palmTrunkMat);
        seg.position.set(s * 0.14, 0.65 + s * 1.18, 0);
        seg.rotation.z = -s * 0.12;
        palm.add(seg);
      }
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(frondGeo, palmLeafMat);
        const ang = (f / 6) * Math.PI * 2;
        frond.position.set(0.35 + Math.cos(ang) * 0.9, 3.85, Math.sin(ang) * 0.9);
        frond.rotation.z = -Math.cos(ang) * 1.15;
        frond.rotation.x = Math.sin(ang) * 1.15;
        palm.add(frond);
      }
      const px = -24 + i * 5.4 + (i % 2 === 0 ? -0.4 : 0.6);
      const pz = -8.2 - (i % 3) * 3.4;
      palm.position.set(px, -0.35, pz);
      palm.scale.setScalar(0.78 + (i % 3) * 0.22);
      this.desertIslandGroup.add(palm);
      this.swayingProps.push({
        mesh: palm,
        baseRotZ: 0,
        speed: 1.4 + (i % 3) * 0.3,
        amp: 0.055,
        phase: i * 0.8,
      });
    }

    for (let i = 0; i < 8; i++) {
      const cactus = new THREE.Group();
      const main = new THREE.Mesh(cactusBodyGeo, cactusMat);
      main.position.y = 1.25;
      const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
      armL.position.set(-0.42, 1.55, 0);
      armL.rotation.z = 0.55;
      const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
      armR.position.set(0.42, 1.3, 0);
      armR.rotation.z = -0.55;
      cactus.add(main, armL, armR);
      cactus.position.set(-21 + i * 6.0, -0.35, -6.2 - (i % 2) * 2.4);
      cactus.scale.setScalar(0.75 + (i % 3) * 0.18);
      this.desertIslandGroup.add(cactus);
    }

    this.pulseMaterials.push({ mat: goldCapMat, baseIntensity: 0.55, speed: 2.5, phase: 0.3 });

    // ========================================================================
    // ISLA 2: JUNGLA ESMERALDA (Templos mayas, cascada selvática, canopy y luciérnagas)
    // ========================================================================
    this.jungleIslandGroup = new THREE.Group();
    this.jungleIslandGroup.visible = false;
    this.worldGroup.add(this.jungleIslandGroup);

    const templeStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b5344, roughness: 0.85, flatShading: true });
    const templeMossMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72, flatShading: true });
    const jadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      clearcoat: 1.0,
    });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.74, flatShading: true });
    const jungleTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const jungleFallMat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.62 });
    const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d, transparent: true, opacity: 0.9 });
    this.disposableMaterials.push(
      templeStoneMat,
      templeMossMat,
      jadeMat,
      canopyMat,
      jungleTrunkMat,
      jungleFallMat,
      fireflyMat
    );

    const ziggurats = [
      { x: -22, z: -26, s: 1.3 },
      { x: 0, z: -31, s: 1.65 },
      { x: 22, z: -25, s: 1.3 },
    ];
    const zigTier1Geo = new THREE.BoxGeometry(11, 4.2, 9);
    const zigTier2Geo = new THREE.BoxGeometry(7.8, 3.8, 6.4);
    const zigTier3Geo = new THREE.BoxGeometry(4.6, 3.4, 4.0);
    const zigGemGeo = new THREE.OctahedronGeometry(1.1, 0);
    const jungleTrunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 5.2, 7);
    const jungleLeafDomeGeo = new THREE.DodecahedronGeometry(2.3, 0);
    const jungleFallGeo = new THREE.BoxGeometry(2.2, 13.5, 0.45);
    const fernLeafGeo = new THREE.ConeGeometry(0.55, 2.0, 5);
    const fireflyGeo = new THREE.SphereGeometry(0.22, 8, 8);
    this.disposableGeometries.push(
      zigTier1Geo,
      zigTier2Geo,
      zigTier3Geo,
      zigGemGeo,
      jungleTrunkGeo,
      jungleLeafDomeGeo,
      jungleFallGeo,
      fernLeafGeo,
      fireflyGeo
    );

    for (let i = 0; i < ziggurats.length; i++) {
      const z = ziggurats[i];
      const zg = new THREE.Group();
      const t1 = new THREE.Mesh(zigTier1Geo, templeStoneMat);
      t1.position.y = 1.8;
      const t2 = new THREE.Mesh(zigTier2Geo, templeMossMat);
      t2.position.y = 5.6;
      const t3 = new THREE.Mesh(zigTier3Geo, templeStoneMat);
      t3.position.y = 9.0;
      const gem = new THREE.Mesh(zigGemGeo, jadeMat);
      gem.position.y = 12.2;
      zg.add(t1, t2, t3, gem);
      zg.position.set(z.x, 0, z.z);
      zg.scale.setScalar(z.s);
      this.jungleIslandGroup.add(zg);
      this.floatingProps.push({
        mesh: gem,
        baseY: 12.2,
        amp: 0.35,
        speed: 1.9,
        rotSpeed: 1.2,
        phase: i * 1.4,
      });
    }

    for (const fx of [-11.5, 11.5]) {
      const jFall = new THREE.Mesh(jungleFallGeo, jungleFallMat);
      jFall.position.set(fx, 6.2, -19.5);
      this.jungleIslandGroup.add(jFall);
    }
    this.pulseMaterials.push({ mat: jungleFallMat, baseIntensity: 0.62, speed: 3.6, phase: 0.5 });

    for (let i = 0; i < 16; i++) {
      const tree = new THREE.Group();
      const tr = new THREE.Mesh(jungleTrunkGeo, jungleTrunkMat);
      tr.position.y = 2.4;
      const dome1 = new THREE.Mesh(jungleLeafDomeGeo, canopyMat);
      dome1.position.set(0, 5.2, 0);
      dome1.scale.set(1.25, 0.72, 1.1);
      const dome2 = new THREE.Mesh(jungleLeafDomeGeo, templeMossMat);
      dome2.position.set(0.9 * (i % 2 === 0 ? 1 : -1), 4.6, 0.3);
      dome2.scale.set(0.85, 0.62, 0.85);
      tree.add(tr, dome1, dome2);
      tree.position.set(-28 + i * 3.7, -0.35, -8.5 - (i % 4) * 3.0);
      tree.scale.setScalar(0.82 + (i % 3) * 0.25);
      this.jungleIslandGroup.add(tree);
      this.swayingProps.push({
        mesh: tree,
        baseRotZ: 0,
        speed: 1.2 + (i % 3) * 0.25,
        amp: 0.04,
        phase: i * 0.65,
      });
    }

    for (let i = 0; i < 12; i++) {
      const fern = new THREE.Group();
      for (let f = 0; f < 5; f++) {
        const leaf = new THREE.Mesh(fernLeafGeo, templeMossMat);
        const a = (f / 5) * Math.PI * 2;
        leaf.position.set(Math.cos(a) * 0.55, 0.7, Math.sin(a) * 0.55);
        leaf.rotation.z = -Math.cos(a) * 0.85;
        leaf.rotation.x = Math.sin(a) * 0.85;
        fern.add(leaf);
      }
      fern.position.set(-22 + i * 4.0, -0.35, -5.8 - (i % 2) * 1.8);
      this.jungleIslandGroup.add(fern);
    }

    for (let i = 0; i < 12; i++) {
      const fly = new THREE.Mesh(fireflyGeo, fireflyMat);
      const baseY = 2.2 + (i % 5) * 2.1;
      fly.position.set(-18 + i * 3.3, baseY, -7.5 - (i % 3) * 3.2);
      this.jungleIslandGroup.add(fly);
      this.floatingProps.push({
        mesh: fly,
        baseY,
        amp: 0.75,
        speed: 2.2 + (i % 3) * 0.4,
        rotSpeed: 1.5,
        phase: i * 0.9,
      });
    }
    this.pulseMaterials.push({ mat: jadeMat, baseIntensity: 0.95, speed: 2.7, phase: 0.2 });

    // ========================================================================
    // ISLA 3: MONTAÑAS DE NIEVE CON AURORA BOREAL Y TRUENOS EN EL CIELO
    // ========================================================================
    this.iceIslandGroup = new THREE.Group();
    this.iceIslandGroup.visible = false;
    this.worldGroup.add(this.iceIslandGroup);

    const icePeakMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.9, flatShading: true });
    const iceCapMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.52, flatShading: true });
    const pineWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.88 });
    const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.75, flatShading: true });
    const pineSnowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48, flatShading: true });
    const iceCrystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    });
    const waterfallMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6 });
    const runeRingMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const boltMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      fog: false,
    });
    this.skyLightningMat = new THREE.MeshBasicMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      fog: false,
    });
    this.disposableMaterials.push(
      icePeakMat,
      iceCapMat,
      pineWoodMat,
      pineLeafMat,
      pineSnowMat,
      iceCrystalMat,
      waterfallMat,
      runeRingMat,
      boltMat,
      this.skyLightningMat
    );

    const lightningFlashGeo = new THREE.PlaneGeometry(118, 52);
    this.disposableGeometries.push(lightningFlashGeo);
    const flashPlane = new THREE.Mesh(lightningFlashGeo, this.skyLightningMat);
    flashPlane.position.set(0, 14, -46);
    this.iceIslandGroup.add(flashPlane);

    // Rayos 3D ramificados detrás de las montañas nevadas
    const boltSegGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.6, 6);
    this.disposableGeometries.push(boltSegGeo);
    for (let b = 0; b < 4; b++) {
      const boltGroup = new THREE.Group();
      const bx = -18 + b * 12;
      let curX = 0;
      let curY = 23;
      for (let s = 0; s < 5; s++) {
        const seg = new THREE.Mesh(boltSegGeo, boltMat);
        const dx = (s % 2 === 0 ? 1 : -1) * (1.1 + (b % 2) * 0.4);
        const dy = -3.1;
        seg.position.set(curX + dx * 0.5, curY + dy * 0.5, 0);
        seg.rotation.z = Math.atan2(dx, -dy);
        boltGroup.add(seg);
        if (s === 2) {
          const branch = new THREE.Mesh(boltSegGeo, boltMat);
          branch.scale.set(0.65, 0.72, 0.65);
          branch.position.set(curX - dx * 0.6, curY - 1.2, 0);
          branch.rotation.z = -0.65 * Math.sign(dx);
          boltGroup.add(branch);
        }
        curX += dx;
        curY += dy;
      }
      boltGroup.position.set(bx, 0, -29 - (b % 2) * 5);
      boltGroup.visible = false;
      this.iceIslandGroup.add(boltGroup);
      this.lightningBolts.push(boltGroup);
    }

    const icePeaks = [
      { x: -26, z: -24, r: 12, h: 21 },
      { x: -11, z: -31, r: 15, h: 27 },
      { x: 6, z: -28, r: 13.5, h: 24 },
      { x: 24, z: -22, r: 12, h: 21 },
      { x: -35, z: -15, r: 10, h: 16 },
      { x: 35, z: -15, r: 10, h: 17 },
      { x: -3, z: -20, r: 8.5, h: 14 },
      { x: 14, z: -19, r: 8, h: 13 },
    ];
    for (const p of icePeaks) {
      const mg = new THREE.Group();
      const bGeo = new THREE.ConeGeometry(p.r, p.h, 6);
      const b = new THREE.Mesh(bGeo, icePeakMat);
      b.position.y = p.h * 0.5 - 0.35;
      const cGeo = new THREE.ConeGeometry(p.r * 0.44, p.h * 0.44, 6);
      const c = new THREE.Mesh(cGeo, iceCapMat);
      c.position.y = p.h * 0.8 - 0.35;
      mg.add(b, c);
      mg.position.set(p.x, 0, p.z);
      this.iceIslandGroup.add(mg);
      this.disposableGeometries.push(bGeo, cGeo);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.9, 6);
    const tier1Geo = new THREE.ConeGeometry(0.95, 1.5, 6);
    const tier2Geo = new THREE.ConeGeometry(0.72, 1.3, 6);
    const tierCapGeo = new THREE.ConeGeometry(0.5, 0.85, 6);
    const shardGeo = new THREE.OctahedronGeometry(0.75, 0);
    const fallGeo = new THREE.BoxGeometry(1.4, 11.5, 0.35);
    const runeRingGeo = new THREE.TorusGeometry(2.1, 0.1, 8, 28);
    this.disposableGeometries.push(trunkGeo, tier1Geo, tier2Geo, tierCapGeo, shardGeo, fallGeo, runeRingGeo);

    for (let i = 0; i < 18; i++) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, pineWoodMat);
      trunk.position.y = 0.45;
      const t1 = new THREE.Mesh(tier1Geo, pineLeafMat);
      t1.position.y = 1.4;
      const t2 = new THREE.Mesh(tier2Geo, pineLeafMat);
      t2.position.y = 2.25;
      const cap = new THREE.Mesh(tierCapGeo, pineSnowMat);
      cap.position.y = 2.95;
      tree.add(trunk, t1, t2, cap);
      const tx = -28 + i * 3.3 + (i % 2 === 0 ? 0.5 : -0.5);
      const tz = -7.5 - (i % 4) * 3.2;
      tree.position.set(tx, -0.35, tz);
      tree.scale.setScalar(0.85 + (i % 3) * 0.28);
      this.iceIslandGroup.add(tree);
      this.swayingProps.push({
        mesh: tree,
        baseRotZ: 0,
        speed: 1.8 + (i % 4) * 0.3,
        amp: 0.055,
        phase: i * 0.7,
      });
    }

    for (const side of [-1, 1]) {
      const fall = new THREE.Mesh(fallGeo, waterfallMat);
      fall.position.set(side * 15.5, 5.2, -16.5);
      this.iceIslandGroup.add(fall);
    }
    this.pulseMaterials.push({ mat: waterfallMat, baseIntensity: 0.58, speed: 3.4, phase: 0 });

    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(shardGeo, iceCrystalMat);
      const baseY = 3.2 + (i % 3) * 2.9;
      shard.position.set(-16 + i * 6.4, baseY, -10.5 - (i % 2) * 3.5);
      shard.scale.set(0.65, 1.35, 0.65);
      this.iceIslandGroup.add(shard);
      this.floatingProps.push({
        mesh: shard,
        baseY,
        amp: 0.42,
        speed: 1.5 + (i % 3) * 0.3,
        rotSpeed: 0.85 * (i % 2 === 0 ? 1 : -1),
        phase: i * 1.1,
      });
    }

    for (let i = 0; i < 3; i++) {
      const rg = new THREE.Group();
      const r1 = new THREE.Mesh(runeRingGeo, runeRingMat);
      const r2 = new THREE.Mesh(runeRingGeo, iceCapMat);
      r2.scale.setScalar(0.72);
      r2.rotation.x = Math.PI / 3;
      rg.add(r1, r2);
      const baseY = 8.2 + (i % 2) * 3.4;
      rg.position.set(-14 + i * 14, baseY, -22);
      this.iceIslandGroup.add(rg);
      this.floatingProps.push({
        mesh: rg,
        baseY,
        amp: 0.35,
        speed: 1.3,
        rotSpeed: 0.65 * (i % 2 === 0 ? 1 : -1),
        phase: i * 1.6,
      });
    }
    this.pulseMaterials.push({ mat: runeRingMat, baseIntensity: 1.35, speed: 2.8, phase: 0.2 });
  }

  private initAmbientSnowfall(): void {
    const count = 120;
    const flakeGeo = new THREE.OctahedronGeometry(0.08, 0);
    this.ambientFlakeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 });
    this.snowParticles = new THREE.InstancedMesh(flakeGeo, this.ambientFlakeMat, count);
    this.snowParticles.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      this.snowData.push({
        x: (Math.random() - 0.5) * 32,
        y: Math.random() * 18,
        z: (Math.random() - 0.5) * 14 - 2,
        speed: 1.2 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        scale: 0.6 + Math.random() * 0.9,
      });
    }
    this.scene.add(this.snowParticles);
    this.disposableGeometries.push(flakeGeo);
    this.disposableMaterials.push(this.ambientFlakeMat);
  }

  private buildEnemyProceduralModel(type: EnemyKind): THREE.Group {
    const root = new THREE.Group();
    const palette: Record<
      EnemyKind,
      { body: number; secondary: number; accent: number; eyeEmit: number; rough: number; metal: number }
    > = {
      red: { body: 0xe11d48, secondary: 0x9f1239, accent: 0xfbbf24, eyeEmit: 0xfef08a, rough: 0.42, metal: 0.18 },
      blue: { body: 0x0284c7, secondary: 0x0c4a6e, accent: 0x67e8f9, eyeEmit: 0xe0f2fe, rough: 0.34, metal: 0.28 },
      flame: { body: 0xc2410c, secondary: 0x450a0a, accent: 0xfacc15, eyeEmit: 0xfdba74, rough: 0.38, metal: 0.24 },
      pyroDrop: { body: 0x6d28d9, secondary: 0x3b0764, accent: 0xf97316, eyeEmit: 0xfef08a, rough: 0.4, metal: 0.2 },
      armored: { body: 0x475569, secondary: 0x1e293b, accent: 0xf43f5e, eyeEmit: 0xfca5a5, rough: 0.2, metal: 0.85 },
      ninja: { body: 0x0f172a, secondary: 0x1e293b, accent: 0xdc2626, eyeEmit: 0xfef08a, rough: 0.68, metal: 0.12 },
      monkey: { body: 0x1d4ed8, secondary: 0xbae6fd, accent: 0x38bdf8, eyeEmit: 0xe0f2fe, rough: 0.56, metal: 0.1 },
      yellowMonkey: { body: 0xf59e0b, secondary: 0xfef3c7, accent: 0xef4444, eyeEmit: 0xfef08a, rough: 0.54, metal: 0.1 },
      blueBird: { body: 0x2563eb, secondary: 0xf8fafc, accent: 0xf59e0b, eyeEmit: 0xbae6fd, rough: 0.44, metal: 0.12 },
      quadFire: { body: 0x7f1d1d, secondary: 0x1c1917, accent: 0xf97316, eyeEmit: 0xfef08a, rough: 0.24, metal: 0.72 },
    };
    const pal = palette[type];

    const bodyMat = new THREE.MeshStandardMaterial({
      color: pal.body,
      roughness: pal.rough,
      metalness: pal.metal,
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: pal.secondary,
      roughness: Math.min(0.88, pal.rough + 0.12),
      metalness: pal.metal * 0.65,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      emissive: pal.accent,
      emissiveIntensity: type === 'flame' || type === 'quadFire' ? 0.55 : 0.22,
      roughness: 0.22,
      metalness: 0.48,
      clearcoat: 0.6,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.35, metalness: 0.35 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: pal.eyeEmit,
      emissiveIntensity: 0.72,
      roughness: 0.15,
    });
    this.disposableMaterials.push(bodyMat, secondaryMat, accentMat, darkMat, eyeWhiteMat);

    // ========================================================================
    // ARQUETIPO ESPECIAL: PÁJARO AZUL VOLADOR (ISLA 3)
    // ========================================================================
    if (type === 'blueBird') {
      const featherMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.24,
        roughness: 0.32,
        clearcoat: 0.4,
      });
      this.disposableMaterials.push(featherMat);

      const torsoGeo = new THREE.SphereGeometry(0.42, 16, 14);
      const torso = new THREE.Mesh(torsoGeo, bodyMat);
      torso.scale.set(0.95, 0.92, 1.32);
      torso.position.set(0, 0.74, -0.04);

      const chestGeo = new THREE.SphereGeometry(0.35, 14, 12);
      const chest = new THREE.Mesh(chestGeo, secondaryMat);
      chest.scale.set(0.88, 0.78, 1.05);
      chest.position.set(0, 0.64, 0.16);

      const headGeo = new THREE.SphereGeometry(0.3, 14, 12);
      const head = new THREE.Mesh(headGeo, bodyMat);
      head.position.set(0, 1.04, 0.32);

      const crestGeo = new THREE.ConeGeometry(0.085, 0.32, 6);
      const crestA = new THREE.Mesh(crestGeo, featherMat);
      crestA.position.set(0, 1.36, 0.22);
      crestA.rotation.x = -0.58;
      const crestB = new THREE.Mesh(crestGeo, featherMat);
      crestB.scale.setScalar(0.78);
      crestB.position.set(0, 1.28, 0.1);
      crestB.rotation.x = -0.82;

      const beakGeo = new THREE.ConeGeometry(0.11, 0.36, 8);
      const beak = new THREE.Mesh(beakGeo, accentMat);
      beak.position.set(0, 1.0, 0.68);
      beak.rotation.x = Math.PI * 0.52;

      const eyeGeo = new THREE.SphereGeometry(0.085, 10, 8);
      const pupilGeo = new THREE.SphereGeometry(0.042, 8, 6);
      const browGeo = new THREE.BoxGeometry(0.14, 0.045, 0.08);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
        eye.position.set(side * 0.15, 1.09, 0.52);
        const pupil = new THREE.Mesh(pupilGeo, darkMat);
        pupil.position.set(side * 0.16, 1.09, 0.59);
        const brow = new THREE.Mesh(browGeo, featherMat);
        brow.position.set(side * 0.16, 1.18, 0.53);
        brow.rotation.z = side * -0.28;
        root.add(eye, pupil, brow);
      }

      // Alas articuladas grandes (WingL / WingR) con doble capa de plumas
      const wingMainGeo = new THREE.BoxGeometry(0.74, 0.09, 0.38);
      const wingTipGeo = new THREE.BoxGeometry(0.42, 0.07, 0.28);
      const wingL = new THREE.Group();
      wingL.name = 'WingL';
      wingL.position.set(-0.34, 0.88, 0.02);
      const wL1 = new THREE.Mesh(wingMainGeo, bodyMat);
      wL1.position.set(-0.34, 0, 0);
      const wL2 = new THREE.Mesh(wingTipGeo, featherMat);
      wL2.position.set(-0.68, -0.02, -0.05);
      wL2.rotation.y = 0.22;
      wingL.add(wL1, wL2);

      const wingR = new THREE.Group();
      wingR.name = 'WingR';
      wingR.position.set(0.34, 0.88, 0.02);
      const wR1 = new THREE.Mesh(wingMainGeo, bodyMat);
      wR1.position.set(0.34, 0, 0);
      const wR2 = new THREE.Mesh(wingTipGeo, featherMat);
      wR2.position.set(0.68, -0.02, -0.05);
      wR2.rotation.y = -0.22;
      wingR.add(wR1, wR2);

      // Abanico de cola
      const tailGroup = new THREE.Group();
      tailGroup.name = 'Tail';
      tailGroup.position.set(0, 0.76, -0.56);
      const tailFeatherGeo = new THREE.BoxGeometry(0.18, 0.06, 0.44);
      for (let f = -1; f <= 1; f++) {
        const tf = new THREE.Mesh(tailFeatherGeo, f === 0 ? bodyMat : featherMat);
        tf.position.set(f * 0.14, 0, -0.16);
        tf.rotation.y = f * -0.28;
        tf.rotation.x = 0.22;
        tailGroup.add(tf);
      }

      // Patas / garras recogidas
      const legGeo = new THREE.CylinderGeometry(0.04, 0.035, 0.26, 6);
      const talonGeo = new THREE.ConeGeometry(0.065, 0.14, 5);
      const legL = new THREE.Group();
      legL.name = 'LegL';
      legL.position.set(-0.14, 0.28, 0.04);
      const legLShaft = new THREE.Mesh(legGeo, accentMat);
      const legLClaw = new THREE.Mesh(talonGeo, accentMat);
      legLClaw.position.set(0, -0.14, 0.04);
      legLClaw.rotation.x = Math.PI * 0.6;
      legL.add(legLShaft, legLClaw);

      const legR = new THREE.Group();
      legR.name = 'LegR';
      legR.position.set(0.14, 0.28, 0.04);
      const legRShaft = new THREE.Mesh(legGeo, accentMat);
      const legRClaw = new THREE.Mesh(talonGeo, accentMat);
      legRClaw.position.set(0, -0.14, 0.04);
      legRClaw.rotation.x = Math.PI * 0.6;
      legR.add(legRShaft, legRClaw);

      root.add(torso, chest, head, crestA, crestB, beak, wingL, wingR, tailGroup, legL, legR);
      this.disposableGeometries.push(
        torsoGeo,
        chestGeo,
        headGeo,
        crestGeo,
        beakGeo,
        eyeGeo,
        pupilGeo,
        browGeo,
        wingMainGeo,
        wingTipGeo,
        tailFeatherGeo,
        legGeo,
        talonGeo
      );
      root.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      return root;
    }

    // ========================================================================
    // BASE ARTICULADA AAA PARA ENEMIGOS TERRESTRES Y VOLADORES
    // ========================================================================
    const bootGeo = new THREE.BoxGeometry(0.24, 0.19, 0.36);
    const toeGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const cuffGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.09, 10);
    const buildFoot = (name: string, xPos: number): THREE.Group => {
      const fg = new THREE.Group();
      fg.name = name;
      fg.position.set(xPos, 0.1, 0.04);
      const boot = new THREE.Mesh(bootGeo, darkMat);
      const toe = new THREE.Mesh(toeGeo, secondaryMat);
      toe.scale.set(1.05, 0.72, 1.18);
      toe.position.set(0, -0.02, 0.16);
      const cuff = new THREE.Mesh(cuffGeo, accentMat);
      cuff.position.set(0, 0.12, -0.02);
      fg.add(boot, toe, cuff);
      return fg;
    };
    const footL = buildFoot('LegL', -0.21);
    const footR = buildFoot('LegR', 0.21);

    const torsoGeo = new THREE.SphereGeometry(0.46, 18, 14);
    const body = new THREE.Mesh(torsoGeo, bodyMat);
    body.scale.set(type === 'armored' ? 1.15 : type === 'ninja' ? 0.94 : 1.02, 1.08, 0.94);
    body.position.y = 0.64;

    const chestPlateGeo = new THREE.SphereGeometry(0.36, 14, 12);
    const chestPlate = new THREE.Mesh(chestPlateGeo, secondaryMat);
    chestPlate.scale.set(0.9, 0.84, 0.56);
    chestPlate.position.set(0, 0.62, 0.24);

    const beltGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.13, 18);
    const belt = new THREE.Mesh(beltGeo, darkMat);
    belt.position.y = 0.44;
    const buckleGeo = new THREE.BoxGeometry(0.18, 0.16, 0.12);
    const buckle = new THREE.Mesh(buckleGeo, accentMat);
    buckle.position.set(0, 0.44, 0.44);

    // Brazos articulados con hombrera + puño/guantelete
    const armUpperGeo = new THREE.CapsuleGeometry(0.095, 0.24, 6, 10);
    const fistGeo = new THREE.SphereGeometry(0.13, 10, 8);
    const shoulderGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const buildArm = (name: string, side: -1 | 1): THREE.Group => {
      const ag = new THREE.Group();
      ag.name = name;
      ag.position.set(side * 0.49, 0.72, 0.04);
      ag.rotation.z = side * -0.38;
      const sh = new THREE.Mesh(shoulderGeo, type === 'armored' || type === 'quadFire' ? accentMat : secondaryMat);
      sh.scale.set(1.05, 0.86, 1.05);
      const limb = new THREE.Mesh(armUpperGeo, bodyMat);
      limb.position.y = -0.16;
      const fist = new THREE.Mesh(fistGeo, type === 'monkey' || type === 'yellowMonkey' ? secondaryMat : accentMat);
      fist.position.set(0, -0.32, 0.04);
      ag.add(sh, limb, fist);
      return ag;
    };
    const armL = buildArm('ArmL', -1);
    const armR = buildArm('ArmR', 1);

    // Ojos expresivos + cejas marcadas
    const eyeGeo = new THREE.SphereGeometry(0.105, 10, 8);
    const pupilGeo = new THREE.SphereGeometry(0.048, 8, 6);
    const browGeo = new THREE.BoxGeometry(0.16, 0.055, 0.09);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eye.position.set(side * 0.16, 0.78, 0.4);
      const pupil = new THREE.Mesh(pupilGeo, darkMat);
      pupil.position.set(side * 0.16, 0.78, 0.48);
      const brow = new THREE.Mesh(browGeo, darkMat);
      brow.position.set(side * 0.16, 0.89, 0.41);
      brow.rotation.z = side * -0.26;
      root.add(eye, pupil, brow);
    }

    root.add(footL, footR, body, chestPlate, belt, buckle, armL, armR);
    this.disposableGeometries.push(
      bootGeo,
      toeGeo,
      cuffGeo,
      torsoGeo,
      chestPlateGeo,
      beltGeo,
      buckleGeo,
      armUpperGeo,
      fistGeo,
      shoulderGeo,
      eyeGeo,
      pupilGeo,
      browGeo
    );

    // ========================================================================
    // DETALLES ÚNICOS POR ARQUETIPO DE ENEMIGO
    // ========================================================================
    if (type === 'red') {
      const hornGeo = new THREE.ConeGeometry(0.11, 0.38, 8);
      const fangGeo = new THREE.ConeGeometry(0.04, 0.12, 5);
      const ridgeGeo = new THREE.ConeGeometry(0.08, 0.24, 6);
      const tailGeo = new THREE.TorusGeometry(0.24, 0.045, 6, 14, Math.PI * 1.25);

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, accentMat);
        horn.position.set(side * 0.26, 1.15, 0.02);
        horn.rotation.z = side * -0.42;
        horn.rotation.x = 0.16;
        const fang = new THREE.Mesh(fangGeo, eyeWhiteMat);
        fang.position.set(side * 0.1, 0.59, 0.43);
        root.add(horn, fang);
      }
      for (let r = 0; r < 3; r++) {
        const spike = new THREE.Mesh(ridgeGeo, accentMat);
        spike.position.set(0, 1.05 - r * 0.18, -0.38 - r * 0.04);
        spike.rotation.x = -0.95;
        root.add(spike);
      }
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.name = 'Tail';
      tail.position.set(0, 0.46, -0.45);
      tail.rotation.y = Math.PI / 2;
      root.add(tail);
      this.disposableGeometries.push(hornGeo, fangGeo, ridgeGeo, tailGeo);
    } else if (type === 'blue') {
      const visorGeo = new THREE.BoxGeometry(0.56, 0.18, 0.14);
      const finGeo = new THREE.ConeGeometry(0.11, 0.48, 6);
      const coreGeo = new THREE.OctahedronGeometry(0.16, 0);
      const tailBoltGeo = new THREE.BoxGeometry(0.09, 0.38, 0.08);

      const visor = new THREE.Mesh(visorGeo, accentMat);
      visor.position.set(0, 0.78, 0.4);
      const core = new THREE.Mesh(coreGeo, accentMat);
      core.name = 'Core';
      core.position.set(0, 0.58, 0.44);
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, accentMat);
        fin.position.set(side * 0.28, 1.12, -0.14);
        fin.rotation.z = side * -0.58;
        fin.rotation.x = -0.62;
        root.add(fin);
      }
      const tail = new THREE.Mesh(tailBoltGeo, accentMat);
      tail.name = 'Tail';
      tail.position.set(0, 0.52, -0.48);
      tail.rotation.x = 0.85;
      root.add(visor, core, tail);
      this.disposableGeometries.push(visorGeo, finGeo, coreGeo, tailBoltGeo);
    } else if (type === 'flame') {
      const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      this.disposableMaterials.push(flameCoreMat);
      const crestGeo = new THREE.ConeGeometry(0.18, 0.48, 6);
      const sideFlameGeo = new THREE.ConeGeometry(0.11, 0.34, 5);
      const collarGeo = new THREE.TorusGeometry(0.42, 0.075, 8, 18);
      const coreGeo = new THREE.OctahedronGeometry(0.18, 0);

      const flameGroup = new THREE.Group();
      flameGroup.name = 'FlameCrest';
      flameGroup.position.set(0, 1.18, -0.02);
      const cMain = new THREE.Mesh(crestGeo, accentMat);
      const cInner = new THREE.Mesh(sideFlameGeo, flameCoreMat);
      cInner.position.set(0, -0.02, 0.06);
      const cL = new THREE.Mesh(sideFlameGeo, accentMat);
      cL.position.set(-0.16, -0.08, -0.05);
      cL.rotation.z = 0.45;
      const cR = new THREE.Mesh(sideFlameGeo, accentMat);
      cR.position.set(0.16, -0.08, -0.05);
      cR.rotation.z = -0.45;
      flameGroup.add(cMain, cInner, cL, cR);

      const collar = new THREE.Mesh(collarGeo, accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.94;
      const chestCore = new THREE.Mesh(coreGeo, flameCoreMat);
      chestCore.name = 'Core';
      chestCore.position.set(0, 0.62, 0.42);
      root.add(flameGroup, collar, chestCore);
      this.disposableGeometries.push(crestGeo, sideFlameGeo, collarGeo, coreGeo);
    } else if (type === 'pyroDrop') {
      const wingMembraneGeo = new THREE.BoxGeometry(0.56, 0.26, 0.05);
      const wingSpurGeo = new THREE.ConeGeometry(0.065, 0.24, 5);
      const hornGeo = new THREE.ConeGeometry(0.09, 0.34, 6);

      const wingL = new THREE.Group();
      wingL.name = 'WingL';
      wingL.position.set(-0.4, 0.88, -0.18);
      const mL = new THREE.Mesh(wingMembraneGeo, accentMat);
      mL.position.set(-0.28, 0.04, 0);
      mL.rotation.z = 0.25;
      const sL = new THREE.Mesh(wingSpurGeo, darkMat);
      sL.position.set(-0.56, 0.2, 0);
      sL.rotation.z = -0.5;
      wingL.add(mL, sL);

      const wingR = new THREE.Group();
      wingR.name = 'WingR';
      wingR.position.set(0.4, 0.88, -0.18);
      const mR = new THREE.Mesh(wingMembraneGeo, accentMat);
      mR.position.set(0.28, 0.04, 0);
      mR.rotation.z = -0.25;
      const sR = new THREE.Mesh(wingSpurGeo, darkMat);
      sR.position.set(0.56, 0.2, 0);
      sR.rotation.z = 0.5;
      wingR.add(mR, sR);

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, accentMat);
        horn.position.set(side * 0.22, 1.18, 0.02);
        horn.rotation.z = side * -0.36;
        root.add(horn);
      }
      root.add(wingL, wingR);
      this.disposableGeometries.push(wingMembraneGeo, wingSpurGeo, hornGeo);
    } else if (type === 'armored') {
      const helmGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.42, 14);
      const visorGeo = new THREE.BoxGeometry(0.58, 0.16, 0.24);
      const plumeGeo = new THREE.BoxGeometry(0.14, 0.34, 0.56);
      const shieldGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8);

      const helm = new THREE.Mesh(helmGeo, bodyMat);
      helm.position.set(0, 0.96, 0);
      const visor = new THREE.Mesh(visorGeo, accentMat);
      visor.position.set(0, 0.88, 0.34);
      const plume = new THREE.Mesh(plumeGeo, accentMat);
      plume.position.set(0, 1.24, -0.05);
      const shield = new THREE.Mesh(shieldGeo, secondaryMat);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(-0.56, 0.62, 0.22);
      shield.rotation.z = 0.35;
      root.add(helm, visor, plume, shield);
      this.disposableGeometries.push(helmGeo, visorGeo, plumeGeo, shieldGeo);
    } else if (type === 'ninja') {
      const bandGeo = new THREE.TorusGeometry(0.42, 0.075, 8, 18);
      const plateGeo = new THREE.BoxGeometry(0.26, 0.13, 0.06);
      const scarfTailGeo = new THREE.BoxGeometry(0.12, 0.42, 0.06);
      const bladeGeo = new THREE.BoxGeometry(0.075, 1.02, 0.045);
      const hiltGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8);

      const band = new THREE.Mesh(bandGeo, accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.94;
      const foreheadPlate = new THREE.Mesh(plateGeo, eyeWhiteMat);
      foreheadPlate.position.set(0, 0.94, 0.44);

      const scarfGroup = new THREE.Group();
      scarfGroup.name = 'ScarfTail';
      scarfGroup.position.set(0, 0.92, -0.42);
      const tL = new THREE.Mesh(scarfTailGeo, accentMat);
      tL.position.set(-0.14, -0.1, -0.1);
      tL.rotation.set(0.68, 0, 0.3);
      const tR = new THREE.Mesh(scarfTailGeo, accentMat);
      tR.position.set(0.14, -0.1, -0.1);
      tR.rotation.set(0.68, 0, -0.3);
      scarfGroup.add(tL, tR);

      for (const s of [-1, 1]) {
        const blade = new THREE.Mesh(bladeGeo, eyeWhiteMat);
        blade.position.set(s * 0.08, 0.88, -0.44);
        blade.rotation.z = s * -0.58;
        const hilt = new THREE.Mesh(hiltGeo, accentMat);
        hilt.position.set(s * -0.22, 1.32, -0.44);
        hilt.rotation.z = s * -0.58;
        root.add(blade, hilt);
      }
      root.add(band, foreheadPlate, scarfGroup);
      this.disposableGeometries.push(bandGeo, plateGeo, scarfTailGeo, bladeGeo, hiltGeo);
    } else if (type === 'monkey' || type === 'yellowMonkey') {
      // Mono AAA (Azul tornado en todo el juego / Chango Amarillo escupe-fuego en Isla 2)
      const isYellow = type === 'yellowMonkey';
      const earGeo = new THREE.SphereGeometry(0.18, 12, 10);
      const innerEarGeo = new THREE.SphereGeometry(0.11, 10, 8);
      const snoutGeo = new THREE.SphereGeometry(0.24, 12, 10);
      const maneGeo = new THREE.ConeGeometry(0.12, 0.34, 6);
      const tailGeo = new THREE.TorusGeometry(0.28, 0.055, 8, 16, Math.PI * 1.55);
      const ringGeo = new THREE.TorusGeometry(0.14, 0.032, 6, 14);

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, bodyMat);
        ear.position.set(side * 0.46, 0.86, 0.02);
        const inner = new THREE.Mesh(innerEarGeo, secondaryMat);
        inner.position.set(side * 0.47, 0.86, 0.1);
        root.add(ear, inner);
      }

      const snout = new THREE.Mesh(snoutGeo, secondaryMat);
      snout.scale.set(1.18, 0.84, 0.92);
      snout.position.set(0, 0.66, 0.42);

      // Penacho en la cabeza
      const maneCenter = new THREE.Mesh(maneGeo, accentMat);
      maneCenter.position.set(0, 1.24, 0.04);
      const maneBack = new THREE.Mesh(maneGeo, bodyMat);
      maneBack.scale.setScalar(0.85);
      maneBack.position.set(0, 1.18, -0.14);
      maneBack.rotation.x = -0.45;

      // Cola ágil enroscada
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.name = 'Tail';
      tail.position.set(0, 0.56, -0.52);
      tail.rotation.y = Math.PI / 2;

      // Aro elemental en la espalda (tornado celeste / corona de fuego en chango amarillo)
      const windRing = new THREE.Mesh(ringGeo, accentMat);
      windRing.name = 'WindRing';
      windRing.scale.setScalar(isYellow ? 1.55 : 1.75);
      windRing.position.set(0, 0.72, -0.34);

      if (isYellow) {
        const mouthGlowGeo = new THREE.SphereGeometry(0.085, 8, 8);
        const mouthGlow = new THREE.Mesh(mouthGlowGeo, eyeWhiteMat);
        mouthGlow.position.set(0, 0.62, 0.62);
        root.add(mouthGlow);
        this.disposableGeometries.push(mouthGlowGeo);
      }

      root.add(snout, maneCenter, maneBack, tail, windRing);
      this.disposableGeometries.push(earGeo, innerEarGeo, snoutGeo, maneGeo, tailGeo, ringGeo);
    } else if (type === 'quadFire') {
      // Enemigo secundario de 2 vidas: Demonio Piroclástico AAA con cañones de 4 ejes
      root.scale.setScalar(1.22);
      const fireCoreMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.45,
        roughness: 0.14,
        clearcoat: 1.0,
      });
      this.disposableMaterials.push(fireCoreMat);

      const crownHornGeo = new THREE.ConeGeometry(0.14, 0.48, 6);
      const crestGeo = new THREE.OctahedronGeometry(0.24, 0);
      const pauldronGeo = new THREE.ConeGeometry(0.24, 0.46, 5);
      const emitterRingGeo = new THREE.TorusGeometry(0.6, 0.06, 8, 22);
      const orbGeo = new THREE.OctahedronGeometry(0.15, 0);
      const nozzleGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8);

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(crownHornGeo, fireCoreMat);
        horn.position.set(side * 0.28, 1.24, 0.02);
        horn.rotation.z = side * -0.45;
        const pauldron = new THREE.Mesh(pauldronGeo, accentMat);
        pauldron.position.set(side * 0.56, 0.96, 0);
        pauldron.rotation.z = side * -0.76;
        root.add(horn, pauldron);
      }

      const chestCore = new THREE.Mesh(crestGeo, fireCoreMat);
      chestCore.name = 'Core';
      chestCore.position.set(0, 0.64, 0.45);

      const emitterRingGroup = new THREE.Group();
      emitterRingGroup.name = 'QuadRing';
      emitterRingGroup.position.set(0, 0.72, -0.2);
      const emitterRing = new THREE.Mesh(emitterRingGeo, accentMat);
      emitterRingGroup.add(emitterRing);

      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2;
        const orb = new THREE.Mesh(orbGeo, fireCoreMat);
        orb.position.set(Math.cos(ang) * 0.6, Math.sin(ang) * 0.6, 0);
        const nozzle = new THREE.Mesh(nozzleGeo, darkMat);
        nozzle.position.set(Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, 0);
        nozzle.rotation.z = ang - Math.PI / 2;
        emitterRingGroup.add(orb, nozzle);
      }

      root.add(chestCore, emitterRingGroup);
      this.disposableGeometries.push(crownHornGeo, crestGeo, pauldronGeo, emitterRingGeo, orbGeo, nozzleGeo);
    }

    root.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return root;
  }

  private buildParachuteRig(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'ParachuteRig';

    const canopy = new THREE.Mesh(this.parachuteCanopyGeo, this.parachuteCanopyMat);
    canopy.position.y = 2.05;
    canopy.castShadow = true;

    const band = new THREE.Mesh(this.parachuteBandGeo, this.parachuteStripeMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.92;

    const crown = new THREE.Mesh(this.hazardFireCoreGeo, this.parachuteStripeMat);
    crown.scale.setScalar(0.85);
    crown.position.y = 2.9;

    grp.add(canopy, band, crown);

    const offsets = [
      [-0.64, 0.36],
      [0.64, 0.36],
      [-0.64, -0.36],
      [0.64, -0.36],
    ];
    for (const [cx, cz] of offsets) {
      const cord = new THREE.Mesh(this.parachuteCordGeo, this.parachuteCordMat);
      cord.position.set(cx * 0.55, 1.38, cz * 0.55);
      cord.rotation.z = Math.atan2(cx, 1.15);
      cord.rotation.x = -Math.atan2(cz, 1.15);
      grp.add(cord);
    }
    return grp;
  }

  private buildRealisticTornadoGroup(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'RealisticTornado';

    const outerFunnel = new THREE.Mesh(this.tornadoOuterGeo, this.tornadoOuterShaderMat);
    outerFunnel.name = 'TornadoOuter';

    const innerFunnel = new THREE.Mesh(this.tornadoInnerGeo, this.tornadoInnerShaderMat);
    innerFunnel.name = 'TornadoInner';

    const ribbon1 = new THREE.Mesh(this.tornadoRibbonGeo1, this.tornadoRibbonMat);
    ribbon1.name = 'TornadoRibbon1';

    const ribbon2 = new THREE.Mesh(this.tornadoRibbonGeo2, this.tornadoRibbonMat);
    ribbon2.name = 'TornadoRibbon2';

    const dustRing = new THREE.Mesh(this.tornadoDustRingGeo, this.tornadoDustRingMat);
    dustRing.name = 'TornadoDustRing';
    dustRing.position.y = 0.06;

    grp.add(outerFunnel, innerFunnel, ribbon1, ribbon2, dustRing);
    return grp;
  }

  private buildFlameBreathGroup(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'FlameBreathRig';

    const outerCone = new THREE.Mesh(this.flameBreathOuterGeo, this.flameBreathShaderMat);
    outerCone.name = 'BreathOuter';

    const innerCore = new THREE.Mesh(this.flameBreathInnerGeo, this.flameBreathInnerMat);
    innerCore.name = 'BreathInner';

    const muzzleRing = new THREE.Mesh(this.flameBreathMuzzleGeo, this.flameBreathMuzzleMat);
    muzzleRing.name = 'BreathMuzzle';
    muzzleRing.position.x = 0.14;

    grp.add(outerCone, innerCore, muzzleRing);
    grp.visible = false;
    return grp;
  }

  private buildNinjaSlashRig(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'NinjaSlashRig';

    const slashAura = new THREE.Mesh(this.ninjaSlashGeo, this.ninjaSlashMat);
    slashAura.name = 'NinjaSlashCone';
    slashAura.position.set(0, 0.68, -0.34);
    slashAura.rotation.y = Math.PI / 2;

    const glint = new THREE.Mesh(this.ninjaGlintGeo, this.ninjaGlintMat);
    glint.name = 'NinjaGlint';
    glint.position.set(0, 0.88, 0.56);

    grp.add(slashAura, glint);
    grp.visible = false;
    return grp;
  }

  private buildQuadRuneRig(): THREE.Group {
    const grp = new THREE.Group();
    grp.name = 'QuadRuneRig';
    grp.position.set(0, 0.72, 0.08);

    const dirs: Array<[number, number, number]> = [
      [0.75, 0, Math.PI / 2],
      [-0.75, 0, Math.PI / 2],
      [0, 0.75, 0],
      [0, -0.75, 0],
    ];
    for (const [bx, by, rotZ] of dirs) {
      const beam = new THREE.Mesh(this.quadBeamGeo, this.quadBeamMat);
      beam.position.set(bx, by, 0);
      beam.rotation.z = rotZ;
      grp.add(beam);
    }

    const core = new THREE.Mesh(this.ninjaGlintGeo, this.hazardFireCoreMat);
    core.scale.setScalar(1.8);
    grp.add(core);
    grp.visible = false;
    return grp;
  }

  private buildGhostModel(): { group: THREE.Group; light: THREE.PointLight } {
    const root = new THREE.Group();

    const shroudMat = new THREE.MeshPhysicalMaterial({
      color: 0x8b5cf6,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.88,
    });
    const skullMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xc4b5fd,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposableMaterials.push(shroudMat, skullMat, eyeMat, wispMat);

    const cloakGeo = new THREE.ConeGeometry(0.68, 1.55, 16, 1, true);
    const hoodGeo = new THREE.SphereGeometry(0.52, 16, 14);
    const faceGeo = new THREE.SphereGeometry(0.36, 14, 12);
    const tailDropGeo = new THREE.ConeGeometry(0.16, 0.46, 8);
    const eyeGeo = new THREE.OctahedronGeometry(0.1, 0);
    const grinGeo = new THREE.BoxGeometry(0.28, 0.08, 0.08);
    const clawGeo = new THREE.ConeGeometry(0.11, 0.52, 7);
    const wispGeo = new THREE.OctahedronGeometry(0.14, 0);
    const haloGeo = new THREE.TorusGeometry(0.84, 0.045, 6, 24);
    this.disposableGeometries.push(cloakGeo, hoodGeo, faceGeo, tailDropGeo, eyeGeo, grinGeo, clawGeo, wispGeo, haloGeo);

    const cloak = new THREE.Mesh(cloakGeo, shroudMat);
    cloak.position.y = 0.78;
    const hood = new THREE.Mesh(hoodGeo, shroudMat);
    hood.position.set(0, 1.32, 0.02);
    const face = new THREE.Mesh(faceGeo, skullMat);
    face.position.set(0, 1.24, 0.22);

    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(tailDropGeo, shroudMat);
      fin.position.set(Math.cos(ang) * 0.5, 0.14, Math.sin(ang) * 0.5);
      fin.rotation.x = Math.PI;
      root.add(fin);
    }

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.13, 1.29, 0.54);
      const claw = new THREE.Mesh(clawGeo, skullMat);
      claw.name = side < 0 ? 'ArmL' : 'ArmR';
      claw.position.set(side * 0.54, 0.94, 0.24);
      claw.rotation.x = Math.PI * 0.42;
      claw.rotation.z = side * -0.22;
      root.add(eye, claw);
    }

    const grin = new THREE.Mesh(grinGeo, eyeMat);
    grin.position.set(0, 1.09, 0.52);

    const halo = new THREE.Mesh(haloGeo, wispMat);
    halo.name = 'GhostHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.95;

    for (let w = 0; w < 3; w++) {
      const wisp = new THREE.Mesh(wispGeo, wispMat);
      wisp.name = `GhostWisp${w}`;
      const ang = (w / 3) * Math.PI * 2;
      wisp.position.set(Math.cos(ang) * 0.95, 0.95, Math.sin(ang) * 0.95);
      root.add(wisp);
    }

    const light = new THREE.PointLight(0xa855f7, 3.6, 8.5, 1.4);
    light.position.set(0, 1.15, 0.4);
    root.add(cloak, hood, face, grin, halo, light);
    return { group: root, light };
  }

  private buildBossProceduralModel(kind: BossKind): THREE.Group {
    const root = new THREE.Group();
    const isDemon = kind === 'demon';
    const isStorm = kind === 'storm';

    const hullMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x7f1d1d : isStorm ? 0x3b0764 : 0x0c4a6e,
      roughness: 0.34,
      metalness: 0.42,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0xf59e0b : isStorm ? 0x2dd4bf : 0xbae6fd,
      roughness: 0.2,
      metalness: 0.78,
    });
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: isDemon ? 0xfef08a : isStorm ? 0xf5f3ff : 0xe0f2fe,
      emissive: isDemon ? 0xf97316 : isStorm ? 0xa855f7 : 0x38bdf8,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 });
    this.disposableMaterials.push(hullMat, armorMat, coreMat, darkMat);

    // Botas blindadas con garras
    const bootGeo = new THREE.BoxGeometry(0.62, 0.4, 0.86);
    const greaveGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.56, 8);
    const clawGeo = new THREE.ConeGeometry(0.08, 0.26, 5);
    for (const side of [-1, 1]) {
      const footG = new THREE.Group();
      const boot = new THREE.Mesh(bootGeo, darkMat);
      boot.position.y = 0.2;
      const greave = new THREE.Mesh(greaveGeo, armorMat);
      greave.position.set(0, 0.55, -0.05);
      footG.add(boot, greave);
      for (const cx of [-0.16, 0, 0.16]) {
        const claw = new THREE.Mesh(clawGeo, armorMat);
        claw.rotation.x = Math.PI / 2;
        claw.position.set(cx, 0.12, 0.5);
        footG.add(claw);
      }
      footG.position.set(side * 0.56, 0, 0.06);
      root.add(footG);
    }

    // Torso esculpido con LatheGeometry + coraza pectoral + núcleo elemental
    const torsoProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.95, 0.05),
      new THREE.Vector2(0.84, 0.5),
      new THREE.Vector2(1.18, 1.1),
      new THREE.Vector2(1.24, 1.48),
      new THREE.Vector2(0.88, 1.72),
      new THREE.Vector2(0.0, 1.74),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoProfile, 16);
    const torso = new THREE.Mesh(torsoGeo, hullMat);
    torso.position.y = 0.65;
    torso.scale.set(1.06, 1.0, 0.84);

    const beltGeo = new THREE.TorusGeometry(0.92, 0.14, 10, 20);
    const belt = new THREE.Mesh(beltGeo, armorMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.92;
    belt.scale.set(1.05, 0.85, 1);

    const chestPlateGeo = new THREE.BoxGeometry(1.65, 0.72, 0.42);
    const chestPlate = new THREE.Mesh(chestPlateGeo, armorMat);
    chestPlate.position.set(0, 1.72, 0.72);

    const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.name = 'BossCore';
    core.position.set(0, 1.72, 0.98);

    const coreRingGeo = new THREE.TorusGeometry(0.56, 0.075, 8, 22);
    const coreRing = new THREE.Mesh(coreRingGeo, armorMat);
    coreRing.position.set(0, 1.72, 0.96);

    // Cabeza blindada + visor/ojos brillantes + cuernos curvados TubeGeometry
    const headGroup = new THREE.Group();
    headGroup.name = 'BossHead';
    headGroup.position.set(0, 2.74, 0.08);

    const helmGeo = new THREE.DodecahedronGeometry(0.68, 1);
    const helm = new THREE.Mesh(helmGeo, hullMat);
    helm.scale.set(1.12, 0.95, 1.0);

    const jawGeo = new THREE.BoxGeometry(0.88, 0.34, 0.76);
    const jaw = new THREE.Mesh(jawGeo, armorMat);
    jaw.position.set(0, -0.34, 0.18);

    const eyeGeo = new THREE.BoxGeometry(0.28, 0.14, 0.14);
    const eyeL = new THREE.Mesh(eyeGeo, coreMat);
    eyeL.position.set(-0.26, 0.08, 0.62);
    eyeL.rotation.z = -0.18;
    const eyeR = new THREE.Mesh(eyeGeo, coreMat);
    eyeR.position.set(0.26, 0.08, 0.62);
    eyeR.rotation.z = 0.18;

    headGroup.add(helm, jaw, eyeL, eyeR);

    for (const side of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.48, 0.32, 0.0),
        new THREE.Vector3(side * 0.88, 0.75, -0.08),
        new THREE.Vector3(side * 0.96, 1.24, 0.18),
      ]);
      const hornGeo = new THREE.TubeGeometry(hornCurve, 10, 0.12, 8, false);
      const horn = new THREE.Mesh(hornGeo, armorMat);
      headGroup.add(horn);
      this.disposableGeometries.push(hornGeo);
    }

    // Hombreras monumentales + brazos acorazados articulados
    const pauldronGeo = new THREE.DodecahedronGeometry(0.56, 0);
    const spikeGeo = new THREE.ConeGeometry(0.14, 0.58, 6);
    const armUpperGeo = new THREE.CapsuleGeometry(0.24, 0.56, 6, 8);
    const gauntletGeo = new THREE.BoxGeometry(0.52, 0.68, 0.56);

    for (const side of [-1, 1]) {
      const sh = new THREE.Group();
      const pMesh = new THREE.Mesh(pauldronGeo, armorMat);
      pMesh.scale.set(1.15, 0.82, 1.0);
      const sp1 = new THREE.Mesh(spikeGeo, coreMat);
      sp1.position.set(side * 0.18, 0.52, 0);
      sp1.rotation.z = -side * 0.45;
      sh.add(pMesh, sp1);
      sh.position.set(side * 1.38, 2.08, 0);
      root.add(sh);

      const armG = new THREE.Group();
      armG.name = side === -1 ? 'BossArmL' : 'BossArmR';
      const upper = new THREE.Mesh(armUpperGeo, hullMat);
      upper.position.y = -0.36;
      const gaunt = new THREE.Mesh(gauntletGeo, armorMat);
      gaunt.position.set(0, -0.84, 0.12);
      armG.add(upper, gaunt);
      armG.position.set(side * 1.44, 1.88, 0.08);
      armG.rotation.z = side * 0.2;
      root.add(armG);
    }

    root.add(torso, belt, chestPlate, core, coreRing, headGroup);
    this.disposableGeometries.push(
      bootGeo,
      greaveGeo,
      clawGeo,
      torsoGeo,
      beltGeo,
      chestPlateGeo,
      coreGeo,
      coreRingGeo,
      helmGeo,
      jawGeo,
      eyeGeo,
      pauldronGeo,
      spikeGeo,
      armUpperGeo,
      gauntletGeo
    );

    if (isDemon) {
      // Alas demoníacas biseladas + cola dracónica ardiente
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.lineTo(1.85, 1.25);
      wingShape.lineTo(1.55, 0.25);
      wingShape.lineTo(1.1, -0.55);
      wingShape.lineTo(0.45, -0.2);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      for (const side of [-1, 1]) {
        const wPivot = new THREE.Group();
        wPivot.name = side === -1 ? 'BossWingL' : 'BossWingR';
        const wing = new THREE.Mesh(wingGeo, hullMat);
        if (side === -1) wing.scale.x = -1;
        wPivot.add(wing);
        wPivot.position.set(side * 0.55, 1.9, -0.65);
        root.add(wPivot);
      }

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.72, -0.78),
        new THREE.Vector3(0, 0.45, -1.45),
        new THREE.Vector3(0.28, 0.85, -1.95),
      ]);
      const tailGeo = new THREE.TubeGeometry(tailCurve, 10, 0.13, 8, false);
      const tail = new THREE.Mesh(tailGeo, hullMat);
      const tipGeo = new THREE.ConeGeometry(0.22, 0.48, 4);
      const tip = new THREE.Mesh(tipGeo, coreMat);
      tip.position.set(0.28, 1.05, -2.02);
      tip.rotation.x = -0.6;
      root.add(tail, tip);
      this.disposableGeometries.push(wingGeo, tailGeo, tipGeo);
    } else if (isStorm) {
      // Alas de tormenta multi-filo + aureola rúnica giratoria
      const featherShape = new THREE.Shape();
      featherShape.moveTo(0, 0);
      featherShape.lineTo(2.05, 0.95);
      featherShape.lineTo(1.7, 0.15);
      featherShape.lineTo(2.1, -0.25);
      featherShape.lineTo(0.85, -0.55);
      featherShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(featherShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      for (const side of [-1, 1]) {
        const wPivot = new THREE.Group();
        wPivot.name = side === -1 ? 'BossWingL' : 'BossWingR';
        const wing = new THREE.Mesh(wingGeo, armorMat);
        if (side === -1) wing.scale.x = -1;
        wPivot.add(wing);
        wPivot.position.set(side * 0.62, 2.02, -0.62);
        root.add(wPivot);
      }

      const haloGroup = new THREE.Group();
      haloGroup.name = 'BossHalo';
      haloGroup.position.set(0, 2.48, -0.78);
      const halo1Geo = new THREE.TorusGeometry(1.18, 0.09, 8, 28);
      const halo1 = new THREE.Mesh(halo1Geo, coreMat);
      const halo2Geo = new THREE.TorusGeometry(0.86, 0.065, 8, 24);
      const halo2 = new THREE.Mesh(halo2Geo, armorMat);
      haloGroup.add(halo1, halo2);
      root.add(haloGroup);
      this.disposableGeometries.push(wingGeo, halo1Geo, halo2Geo);
    } else {
      // Titán Boreal: Corona glacial real biselada + cristales dorsales de glaciar
      const crownShape = new THREE.Shape();
      crownShape.moveTo(-0.62, 0);
      crownShape.lineTo(-0.56, 0.72);
      crownShape.lineTo(-0.28, 0.35);
      crownShape.lineTo(0, 0.95);
      crownShape.lineTo(0.28, 0.35);
      crownShape.lineTo(0.56, 0.72);
      crownShape.lineTo(0.62, 0);
      crownShape.closePath();
      const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      crownGeo.center();
      const crown = new THREE.Mesh(crownGeo, coreMat);
      crown.position.set(0, 0.92, 0.08);
      headGroup.add(crown);

      const backShardGeo = new THREE.OctahedronGeometry(0.45, 0);
      for (const sx of [-0.62, 0, 0.62]) {
        const shard = new THREE.Mesh(backShardGeo, coreMat);
        shard.scale.set(0.75, sx === 0 ? 2.2 : 1.65, 0.75);
        shard.position.set(sx, 2.38, -0.72);
        shard.rotation.z = -sx * 0.42;
        shard.rotation.x = -0.25;
        root.add(shard);
      }
      this.disposableGeometries.push(crownGeo, backShardGeo);
    }

    root.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return root;
  }

  private normalizeGlbModel(rawScene: THREE.Object3D, targetHeight: number): THREE.Group {
    const wrapper = new THREE.Group();
    const box = new THREE.Box3().setFromObject(rawScene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxAxis = Math.max(size.y, 0.001);
    const scale = targetHeight / maxAxis;
    rawScene.scale.multiplyScalar(scale);

    rawScene.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(rawScene);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    rawScene.position.x -= scaledCenter.x;
    rawScene.position.z -= scaledCenter.z;
    rawScene.position.y -= scaledBox.min.y;

    rawScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    wrapper.add(rawScene);
    return wrapper;
  }

  private tryAutoloadExternalModels(): void {
    const targets: CustomModelTarget[] = ['player', 'enemyRed', 'enemyBlue'];
    targets.forEach((target) => {
      const url = EXTERNAL_MODEL_PATHS[target];
      this.gltfLoader.load(
        url,
        (gltf) => {
          const height = target === 'player' ? PLAYER_HEIGHT : 1.3;
          const normalized = this.normalizeGlbModel(gltf.scene, height);
          this.customTemplates[target] = { group: normalized, clips: gltf.animations || [] };
          this.applyCustomTemplate(target);
        },
        undefined,
        () => {}
      );
    });
  }

  public async loadCustomModelFromFile(target: CustomModelTarget, file: File): Promise<void> {
    const buffer = await file.arrayBuffer();
    return new Promise((resolve, reject) => {
      this.gltfLoader.parse(
        buffer,
        '',
        (gltf) => {
          const height = target === 'player' ? PLAYER_HEIGHT : 1.3;
          const normalized = this.normalizeGlbModel(gltf.scene, height);
          this.customTemplates[target] = { group: normalized, clips: gltf.animations || [] };
          this.applyCustomTemplate(target);
          this.emitHud();
          resolve();
        },
        (err) => reject(err)
      );
    });
  }

  private applyCustomTemplate(target: CustomModelTarget): void {
    const tpl = this.customTemplates[target];
    if (!tpl) return;

    if (target === 'player' && this.player) {
      const oldPos = this.player.mesh.position.clone();
      const oldRotY = this.player.mesh.rotation.y;
      this.actorsGroup.remove(this.player.mesh);

      const newMesh = tpl.group.clone(true);
      newMesh.position.copy(oldPos);
      newMesh.rotation.y = oldRotY;
      this.actorsGroup.add(newMesh);
      this.player.mesh = newMesh;
      this.player.mixer = this.createIdleMixer(newMesh, tpl.clips);
      this.cachePlayerGlowMaterials();
    } else {
      const wantType = target === 'enemyRed' ? 'red' : 'blue';
      for (const enemy of this.enemies) {
        if (enemy.type !== wantType) continue;
        enemy.mesh.remove(enemy.bodyVisual);
        const clone = tpl.group.clone(true);
        enemy.bodyVisual = clone;
        enemy.mesh.add(clone);
        enemy.mixer = this.createIdleMixer(clone, tpl.clips);
      }
    }
  }

  private createIdleMixer(model: THREE.Group, clips: THREE.AnimationClip[]): THREE.AnimationMixer | null {
    if (!clips || clips.length === 0) return null;
    const mixer = new THREE.AnimationMixer(model);
    const clip = clips.find((c) => /run|walk|idle/i.test(c.name)) || clips[0];
    mixer.clipAction(clip).play();
    return mixer;
  }

  private cachePlayerGlowMaterials(): void {
    this.playerGlowMats = [];
    this.giantVisualActive = false;
    if (!this.player) return;
    const seen = new Set<THREE.MeshStandardMaterial>();
    this.player.mesh.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && !seen.has(m)) {
          seen.add(m);
          this.playerGlowMats.push({
            mat: m,
            baseColor: m.color.clone(),
            baseEmissive: m.emissive.clone(),
            baseIntensity: m.emissiveIntensity,
          });
        }
      }
    });
  }

  private ensureGiantAuraRig(): void {
    if (this.giantAuraGroup) return;
    const group = new THREE.Group();
    group.visible = false;

    // 1) Envoltura Fresnel de Plasma Estelar de cuerpo completo (desde los pies y=0 hasta arriba de la cabeza y=1.9)
    const plasmaVert = `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vLocalY;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float hNorm = clamp((pos.y + 0.96) / 1.92, 0.0, 1.0);
        // Ondulación orgánica ascendente suave en la parte superior
        float ripple = sin(pos.y * 5.2 - uTime * 9.0 + pos.x * 3.5) * 0.045 * hNorm;
        pos.x += ripple;
        pos.z += cos(pos.y * 4.8 - uTime * 8.2 + pos.z * 3.5) * 0.045 * hNorm;
        vLocalY = hNorm;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const plasmaFrag = `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vLocalY;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.95);
        float ang = vUv.x * 6.2831853;
        vec2 p = vec2(cos(ang), sin(ang)) * 1.9;
        float n1 = noise(p + vec2(0.0, vLocalY * 3.5 - uTime * 4.2));
        float n2 = noise(p * 2.2 + vec2(n1 * 1.4, vLocalY * 5.8 - uTime * 6.0));
        float plasma = n1 * 0.55 + n2 * 0.45;

        float bottomFade = smoothstep(0.0, 0.14, vLocalY);
        float topTaper = smoothstep(1.0, 0.42, vLocalY);
        float rimGlow = fresnel * (0.65 + plasma * 0.95) * bottomFade * (0.45 + topTaper * 0.65);

        vec3 col = mix(uColorA, uColorB, clamp(plasma * 1.15 + vLocalY * 0.35, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.98, 0.85), smoothstep(0.68, 1.0, fresnel));

        float alpha = clamp(rimGlow * 1.15, 0.0, 0.88);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `;

    // 2) Anillo de rayos estelares exactamente en los pies (y = 0.04)
    const groundVert = `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const groundFrag = `
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;

      void main() {
        float r = length(vLocalPos.xy);
        float a = atan(vLocalPos.y, vLocalPos.x);
        float rays = 0.5 + 0.5 * sin(a * 10.0 - uTime * 6.5);
        float pulse = 0.5 + 0.5 * sin(r * 14.0 - uTime * 10.0);
        float ring = smoothstep(0.18, 0.45, r) * smoothstep(1.25, 0.62, r);
        float intensity = ring * (0.45 + rays * 0.45 + pulse * 0.25);

        vec3 col = mix(uColorA, uColorB, rays);
        col = mix(col, vec3(1.0, 0.98, 0.82), smoothstep(0.75, 1.0, intensity));
        float alpha = clamp(intensity * 0.95, 0.0, 0.92);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * 1.3, alpha);
      }
    `;

    const plasmaGeo = new THREE.CapsuleGeometry(0.68, 0.58, 16, 28);
    const plasmaMat = new THREE.ShaderMaterial({
      vertexShader: plasmaVert,
      fragmentShader: plasmaFrag,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x2dd4bf) },
        uColorB: { value: new THREE.Color(0xfef08a) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    });
    const plasmaMesh = new THREE.Mesh(plasmaGeo, plasmaMat);
    plasmaMesh.position.y = 0.92;
    plasmaMesh.scale.set(1.04, 1.06, 1.04);

    const groundGeo = new THREE.RingGeometry(0.15, 1.24, 48);
    const groundMat = new THREE.ShaderMaterial({
      vertexShader: groundVert,
      fragmentShader: groundFrag,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xfef08a) },
        uColorB: { value: new THREE.Color(0x2dd4bf) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = 0.04;

    // 3) Dos cintas helicoidales luminosas que suben desde los pies hasta arriba de la cabeza
    this.giantRibbonMats = [];
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const pts: THREE.Vector3[] = [];
      const phaseOffset = rIdx * Math.PI;
      const steps = 28;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const angle = phaseOffset + u * Math.PI * 3.4;
        const rad = 0.86 * (1.0 - u * 0.36) + Math.sin(u * Math.PI) * 0.14;
        pts.push(new THREE.Vector3(Math.cos(angle) * rad, 0.08 + u * 1.72, Math.sin(angle) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.032, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: rIdx === 0 ? 0xfef08a : 0x2dd4bf,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      group.add(tubeMesh);
      this.giantRibbonMats.push(tubeMat);
      this.disposableGeometries.push(tubeGeo);
      this.disposableMaterials.push(tubeMat);
    }

    // 4) Destellos de estrellas de 4 puntas orbitando cuerpo completo
    const spikeGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.giantStarTwinkles = [];
    for (let i = 0; i < 6; i++) {
      const twinkleGroup = new THREE.Group();
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const vertSpike = new THREE.Mesh(spikeGeo, sMat);
      vertSpike.scale.set(0.32, 1.55, 0.32);
      const horizSpike = new THREE.Mesh(spikeGeo, sMat);
      horizSpike.scale.set(1.55, 0.32, 0.32);
      twinkleGroup.add(vertSpike, horizSpike);
      group.add(twinkleGroup);
      this.giantStarTwinkles.push(twinkleGroup);
      this.disposableMaterials.push(sMat);
    }

    const light = new THREE.PointLight(0xfef08a, 0, 12.5);
    light.position.set(0, 0.95, 1.4);

    this.starSparkGeo = new THREE.OctahedronGeometry(0.08, 0);
    const sparkPalette = [0xfef08a, 0x2dd4bf, 0x38bdf8, 0xf472b6, 0xffffff];
    this.starSparkMats = sparkPalette.map((hex) => {
      const m = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      this.disposableMaterials.push(m);
      return m;
    });

    group.add(plasmaMesh, groundMesh, light);
    this.fxGroup.add(group);
    this.disposableGeometries.push(plasmaGeo, groundGeo, spikeGeo, this.starSparkGeo);
    this.disposableMaterials.push(plasmaMat, groundMat);

    this.giantAuraGroup = group;
    this.giantPlasmaMat = plasmaMat;
    this.giantGroundStarMat = groundMat;
    this.giantLight = light;
  }

  private createPlayer(): void {
    const tpl = this.customTemplates.player;
    let mesh: THREE.Group;
    if (tpl) {
      mesh = tpl.group.clone(true);
    } else {
      const built = createHeroModelGroup(this.selectedHero);
      mesh = built.group;
      this.disposableGeometries.push(...built.disposables.geometries);
      this.disposableMaterials.push(...built.disposables.materials);
    }
    const shadow = this.createContactShadow(0.62);
    this.actorsGroup.add(mesh, shadow);

    this.player = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBuffer: 0,
      dropThroughTimer: 0,
      shootCooldown: 0,
      invincibleTimer: 2.0,
      speedTimer: 0,
      powerTimer: 0,
      rangeTimer: 0,
      giantTimer: 0,
      giantScale: 1.0,
      walkCycle: 0,
      squashY: 1,
      flipAngle: 0,
      isFlipping: false,
      mesh,
      shadow,
      mixer: tpl ? this.createIdleMixer(mesh, tpl.clips) : null,
    };
    this.cachePlayerGlowMaterials();
    this.ensureGiantAuraRig();
  }

  private rebuildPlayerAppearance(): void {
    if (!this.player) return;
    if (!this.customTemplates.player) {
      const pos = this.player.mesh.position.clone();
      const rotY = this.player.mesh.rotation.y;
      this.actorsGroup.remove(this.player.mesh);
      const built = createHeroModelGroup(this.selectedHero);
      built.group.position.copy(pos);
      built.group.rotation.y = rotY;
      this.actorsGroup.add(built.group);
      this.player.mesh = built.group;
      this.disposableGeometries.push(...built.disposables.geometries);
      this.disposableMaterials.push(...built.disposables.materials);
      this.cachePlayerGlowMaterials();
    }
  }

  private clearLevelObjects(): void {
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    for (const e of this.enemies) {
      if (e.flameBreathGroup) this.fxGroup.remove(e.flameBreathGroup);
      this.actorsGroup.remove(e.mesh, e.shadow);
    }
    this.enemies = [];

    if (this.boss) {
      this.actorsGroup.remove(this.boss.mesh, this.boss.shadow);
      this.boss = null;
    }

    for (const p of this.projectiles) {
      this.fxGroup.remove(p.mesh);
    }
    this.projectiles = [];

    for (const h of this.hazards) {
      this.fxGroup.remove(h.mesh);
    }
    this.hazards = [];

    for (const item of this.pickups) {
      this.fxGroup.remove(item.mesh);
    }
    this.pickups = [];

    for (const id of Array.from(this.waterTrails.keys())) {
      this.disposeWaterTrail(id);
    }
    for (const id of Array.from(this.electricRigs.keys())) {
      this.disposeElectricRig(id);
    }
    for (const id of Array.from(this.windRigs.keys())) {
      this.disposeWindRig(id);
    }
    if (this.towerLavaGroup) {
      this.fxGroup.remove(this.towerLavaGroup);
      this.towerLavaGroup = null;
      this.towerLavaLight = null;
    }
    this.clearGhost();
  }

  private applyThemeAtmosphere(theme: LevelDef['theme'], isBoss = false): void {
    this.activeIslandTheme = theme;
    const palette: Record<
      LevelDef['theme'],
      {
        skyFog: string;
        zenith: string;
        horizon: string;
        aurora: string;
        aurora2: string;
        auroraAmp: number;
        ground: number;
        groundEmissive: number;
        pillar: number;
        frameTrim: number;
        stone: number;
        snowTop: number;
        trim: number;
        trimEmissive: number;
        cloud: number;
        cloudEmissive: number;
        hemiSky: number;
        hemiGround: number;
        keyColor: number;
        rimColor: number;
        flake: number;
      }
    > = {
      desert: {
        skyFog: '#3d2214',
        zenith: '#162c52',
        horizon: '#d97706',
        aurora: '#fde68a',
        aurora2: '#f59e0b',
        auroraAmp: 0.28,
        ground: 0x7c4a1d,
        groundEmissive: 0x2b1305,
        pillar: 0x8c5321,
        frameTrim: 0xfbbf24,
        stone: 0x9e5f2b,
        snowTop: 0xfef08a,
        trim: 0xf59e0b,
        trimEmissive: 0xb45309,
        cloud: 0xfef3c7,
        cloudEmissive: 0x78350f,
        hemiSky: 0xfde68a,
        hemiGround: 0x451a03,
        keyColor: 0xfff7ed,
        rimColor: 0xf59e0b,
        flake: 0xfde68a,
      },
      jungle: {
        skyFog: '#0c261f',
        zenith: '#051914',
        horizon: '#145341',
        aurora: '#4ade80',
        aurora2: '#2dd4bf',
        auroraAmp: 0.4,
        ground: 0x133828,
        groundEmissive: 0x051c12,
        pillar: 0x2b4a3a,
        frameTrim: 0x34d399,
        stone: 0x3b5949,
        snowTop: 0x86efac,
        trim: 0x34d399,
        trimEmissive: 0x059669,
        cloud: 0xd1fae5,
        cloudEmissive: 0x064e3b,
        hemiSky: 0x6ee7b7,
        hemiGround: 0x052e16,
        keyColor: 0xf0fdf4,
        rimColor: 0x10b981,
        flake: 0xd9f99d,
      },
      ice: {
        skyFog: '#0e1f3d',
        zenith: '#060f26',
        horizon: '#164e63',
        aurora: '#34d399',
        aurora2: '#a855f7',
        auroraAmp: 0.78,
        ground: 0x162f52,
        groundEmissive: 0x071426,
        pillar: 0x2b4b75,
        frameTrim: 0x93c5fd,
        stone: 0x3b5f8f,
        snowTop: 0xf1f7ff,
        trim: 0x5eead4,
        trimEmissive: 0x0284c7,
        cloud: 0xcbd5e1,
        cloudEmissive: 0x1e293b,
        hemiSky: 0xa5d8ff,
        hemiGround: 0x1e293b,
        keyColor: 0xfff3db,
        rimColor: 0x2dd4bf,
        flake: 0xe0f2fe,
      },
      glacial: {
        skyFog: '#081b2e',
        zenith: '#030817',
        horizon: '#0f766e',
        aurora: '#5eead4',
        aurora2: '#c084fc',
        auroraAmp: 0.95,
        ground: 0x102a42,
        groundEmissive: 0x062c2b,
        pillar: 0x264b6e,
        frameTrim: 0xfde047,
        stone: 0x2e5478,
        snowTop: 0xecfeff,
        trim: 0xfde047,
        trimEmissive: 0x14b8a6,
        cloud: 0xccfbf1,
        cloudEmissive: 0x115e59,
        hemiSky: 0x99f6e4,
        hemiGround: 0x0f172a,
        keyColor: 0xfef9c3,
        rimColor: 0x2dd4bf,
        flake: 0xfef08a,
      },
    };

    const p = palette[theme];
    (this.scene.background as THREE.Color).set(p.skyFog);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(p.skyFog);
    }

    if (this.skyDomeMat) {
      this.skyDomeMat.uniforms.uZenith.value.set(p.zenith);
      this.skyDomeMat.uniforms.uHorizon.value.set(p.horizon);
      this.skyDomeMat.uniforms.uAurora.value.set(p.aurora);
      this.skyDomeMat.uniforms.uAurora2.value.set(p.aurora2);
      this.skyDomeMat.uniforms.uAuroraAmp.value = p.auroraAmp + (isBoss ? 0.2 : 0);
    }
    if (this.backdropGroundMat) {
      this.backdropGroundMat.color.setHex(p.ground);
      this.backdropGroundMat.emissive.setHex(p.groundEmissive);
    }
    if (this.pillarMat) this.pillarMat.color.setHex(p.pillar);
    if (this.frameTrimMat) this.frameTrimMat.color.setHex(p.frameTrim);
    if (this.platformStoneMat) this.platformStoneMat.color.setHex(p.stone);
    if (this.platformSnowTopMat) this.platformSnowTopMat.color.setHex(p.snowTop);
    if (this.iceTrimMat) {
      this.iceTrimMat.color.setHex(p.trim);
      this.iceTrimMat.emissive.setHex(p.trimEmissive);
      this.iceTrimMat.emissiveIntensity = isBoss ? 0.68 : 0.35;
    }
    if (this.cloudMat) {
      this.cloudMat.color.setHex(p.cloud);
      this.cloudMat.emissive.setHex(p.cloudEmissive);
    }
    if (this.ambientFlakeMat) {
      this.ambientFlakeMat.color.setHex(p.flake);
    }
    if (this.hemiLight) {
      this.hemiLight.color.setHex(p.hemiSky);
      this.hemiLight.groundColor.setHex(p.hemiGround);
    }
    if (this.keyLight) {
      this.keyLight.color.setHex(p.keyColor);
    }
    if (this.rimLight) {
      this.rimLight.color.setHex(isBoss ? 0xf43f5e : p.rimColor);
      this.rimLight.intensity = isBoss ? 1.35 : 0.95;
    }

    if (this.desertIslandGroup) {
      this.desertIslandGroup.visible = theme === 'desert';
    }
    if (this.jungleIslandGroup) {
      this.jungleIslandGroup.visible = theme === 'jungle';
    }
    if (this.iceIslandGroup) {
      this.iceIslandGroup.visible = theme === 'ice' || theme === 'glacial';
    }
  }

  private loadLevel(index: number): void {
    this.clearLevelObjects();
    this.levelIndex = Math.min(index, LEVELS.length - 1);
    const def = LEVELS[this.levelIndex];
    this.currentPlatforms = def.platforms;
    this.applyThemeAtmosphere(def.theme, Boolean(def.boss));

    for (const plat of def.platforms) {
      const pGroup = new THREE.Group();
      const baseH = plat.isFloor ? 0.55 : 0.38;
      const yL = plat.yLeft ?? plat.y;
      const yR = plat.yRight ?? plat.y;
      const dy = yR - yL;
      const length = Math.hypot(plat.width, dy);
      const angle = Math.atan2(dy, plat.width);

      const stoneGeo = new THREE.BoxGeometry(length, baseH, plat.depth);
      const stone = new THREE.Mesh(stoneGeo, this.platformStoneMat);
      stone.position.y = -baseH * 0.5 - 0.06;
      stone.castShadow = !plat.isFloor;
      stone.receiveShadow = true;

      const snowTopGeo = new THREE.BoxGeometry(length + 0.08, 0.14, plat.depth + 0.08);
      const snowTop = new THREE.Mesh(snowTopGeo, this.platformSnowTopMat);
      snowTop.position.y = -0.05;
      snowTop.receiveShadow = true;

      const trimGeo = new THREE.BoxGeometry(length + 0.12, 0.06, 0.08);
      const trim = new THREE.Mesh(trimGeo, this.iceTrimMat);
      trim.position.set(0, -0.14, plat.depth * 0.5 + 0.02);

      pGroup.add(stone, snowTop, trim);
      pGroup.position.set(plat.x, (yL + yR) * 0.5, 0);
      pGroup.rotation.z = angle;
      this.levelGroup.add(pGroup);
      this.disposableGeometries.push(stoneGeo, snowTopGeo, trimGeo);
    }

    this.towerScrollY = def.isTowerClimb ? -2.2 : 0;
    this.towerScrollGrace = def.isTowerClimb ? 2.8 : 0;
    this.towerSummitReached = false;
    this.towerPendingSpawns = [];
    this.towerHudPct = def.isTowerClimb ? 0 : -1;
    this.towerPuzzleTimer = 0;
    const topY = def.towerTopY ?? 28.8;
    this.towerMaxScrollY = def.isTowerClimb ? Math.max(0, topY - 0.72) : 0;

    if (def.isTowerClimb) {
      // Muros laterales altos y balizas de altura para acompañar la escalada vertical de la torre
      const ceilH = (def.towerCeilingY ?? 39) + 6;
      const extH = Math.max(8, ceilH - 13.6);
      const extColGeo = new THREE.BoxGeometry(1.45, extH, 2.8);
      const rungGeo = new THREE.BoxGeometry(0.42, 0.22, 0.42);
      this.disposableGeometries.push(extColGeo, rungGeo);

      for (const side of [-1, 1]) {
        const extCol = new THREE.Mesh(extColGeo, this.pillarMat);
        extCol.position.set(side * (ARENA_HALF_W + 0.78), 13.6 + extH * 0.5, 0);
        extCol.castShadow = true;
        extCol.receiveShadow = true;
        this.levelGroup.add(extCol);

        for (let hy = 15.5; hy < ceilH - 2; hy += 4.2) {
          const sconce = new THREE.Mesh(rungGeo, this.iceTrimMat);
          sconce.position.set(side * (ARENA_HALF_W - 0.02), hy, 0.78);
          this.levelGroup.add(sconce);
        }
      }

      // Arco luminoso que señala la Cámara de la Cima
      const archPillarGeo = new THREE.BoxGeometry(0.65, 5.4, 0.65);
      const archBeamGeo = new THREE.BoxGeometry(20.6, 0.55, 0.72);
      const beaconGeo = new THREE.OctahedronGeometry(0.62, 0);
      this.disposableGeometries.push(archPillarGeo, archBeamGeo, beaconGeo);

      const archL = new THREE.Mesh(archPillarGeo, this.frameTrimMat);
      archL.position.set(-9.9, topY + 2.7, -1.75);
      const archR = new THREE.Mesh(archPillarGeo, this.frameTrimMat);
      archR.position.set(9.9, topY + 2.7, -1.75);
      const archBeam = new THREE.Mesh(archBeamGeo, this.iceTrimMat);
      archBeam.position.set(0, topY + 5.45, -1.75);
      const beacon = new THREE.Mesh(beaconGeo, this.iceTrimMat);
      beacon.position.set(0, topY + 6.35, -1.75);
      this.levelGroup.add(archL, archR, archBeam, beacon);

      // Mar de lava fundida y lenguas de fuego vivo ascendentes (siempre debajo de la cámara para no tapar la visión)
      const lavaGroup = new THREE.Group();
      const surfaceMesh = new THREE.Mesh(this.towerLavaSurfaceGeo, this.towerLavaFluidShaderMat);
      const frontCurtain = new THREE.Mesh(this.towerLavaCurtainGeo, this.towerLavaFluidShaderMat);
      frontCurtain.position.set(0, 0, 2.22);
      const backCurtain = new THREE.Mesh(this.towerLavaCurtainGeo, this.towerLavaFluidShaderMat);
      backCurtain.position.set(0, 0, -2.22);
      backCurtain.rotation.y = Math.PI;

      const frontFire = new THREE.Mesh(this.towerFireRibbonGeo, this.towerLiveFireShaderMat);
      frontFire.position.set(0, 0, 1.82);
      frontFire.scale.set(1, 0.76, 1);

      const midFire = new THREE.Mesh(this.towerFireRibbonGeo, this.towerLiveFireShaderMat);
      midFire.position.set(0, 0, 0.25);
      midFire.rotation.y = Math.PI;
      midFire.scale.set(1, 1.02, 1);

      const backFire = new THREE.Mesh(this.towerFireRibbonGeo, this.towerLiveFireShaderMat);
      backFire.position.set(0, 0, -1.35);
      backFire.scale.set(1, 1.15, 1);

      const lavaLight = new THREE.PointLight(0xff5a00, 4.0, 18, 1.45);
      lavaLight.position.set(0, 1.35, 2.2);

      lavaGroup.add(surfaceMesh, frontCurtain, backCurtain, frontFire, midFire, backFire, lavaLight);
      lavaGroup.position.set(0, this.towerScrollY, 0);
      this.fxGroup.add(lavaGroup);
      this.towerLavaGroup = lavaGroup;
      this.towerLavaLight = lavaLight;
    }

    this.player.x = 0;
    this.player.y = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.grounded = true;
    this.player.flipAngle = 0;
    this.player.isFlipping = false;
    this.player.invincibleTimer = 2.0;
    // La poción Verde Aqua (Gigante) dura máximo 33s y se desactiva al terminar el nivel
    this.player.giantTimer = 0;
    this.player.giantScale = 1.0;
    this.giantHudSec = 0;
    this.resetGiantVisuals();

    if (this.camera) {
      this.camera.position.set(0, 6.1, 23.5);
      this.camera.lookAt(0, 5.3, 0);
    }
    if (this.keyLight) {
      this.keyLight.position.set(10, 22, 14);
      this.keyLight.target.position.set(0, 5, 0);
      this.keyLight.target.updateMatrixWorld();
    }

    if (def.isTowerClimb) {
      const sorted = [...def.spawns].sort((a, b) => a.y - b.y);
      for (const sp of sorted) {
        if (sp.y <= 11.8) {
          this.spawnEnemy(sp.x, sp.y, sp.type, sp.dir, 1.0);
        } else {
          this.towerPendingSpawns.push(sp);
        }
      }
    } else {
      for (let sIdx = 0; sIdx < def.spawns.length; sIdx++) {
        const sp = def.spawns[sIdx];
        const dropY = def.boss ? 10.6 + (sIdx % 2) * 1.1 : sp.y;
        this.spawnEnemy(sp.x, dropY, sp.type, sp.dir, 1.0, Boolean(def.boss));
      }
    }

    if (def.boss) {
      const mesh = this.buildBossProceduralModel(def.boss.kind);
      const shadow = this.createContactShadow(1.35);
      this.actorsGroup.add(mesh, shadow);
      this.boss = {
        kind: def.boss.kind,
        name: def.boss.name,
        hp: def.boss.maxHp,
        maxHp: def.boss.maxHp,
        x: def.boss.x,
        y: def.boss.y,
        vx: 2.2,
        vy: 0,
        facing: -1,
        grounded: true,
        actionTimer: 2.2,
        spawnTimer: 4.0,
        hitFlashTimer: 0,
        defeatedTimer: 0,
        lastHudSec: 0,
        defeatRollSign: 1,
        mesh,
        shadow,
      };
    }

    this.levelTotalInitialEnemies = def.boss || def.isTowerClimb ? 0 : def.spawns.length;
    this.singleThrowBroken = false;
    this.currentLaunchId = 0;
    this.launchKillCounts.clear();
    this.bonusRainTimer = 0;
    this.bonusRainHudSec = 0;
    this.bonusRainTriggered = false;
    this.quadHelperTimer = 0;
    this.levelTimeRemaining = 180;
    this.levelTimerHudSec = 180;
    this.clearGhost();

    this.comboCount = 0;
    this.bannerText = def.boss ? `Jefe · ${def.boss.name}` : `Nivel ${this.levelIndex + 1} · ${def.name}`;
    setTimeout(() => {
      if (!this.disposed && this.phase === 'playing') {
        this.bannerText = null;
        this.emitHud();
      }
    }, 2000);
  }

  private spawnEnemy(
    x: number,
    y: number,
    type: EnemyKind,
    dir: 1 | -1,
    speedScale: number,
    withParachute = false
  ): void {
    const group = new THREE.Group();
    const tplKey: CustomModelTarget | null = type === 'red' ? 'enemyRed' : type === 'blue' ? 'enemyBlue' : null;
    const tpl = tplKey ? this.customTemplates[tplKey] : undefined;
    const bodyVisual = tpl ? tpl.group.clone(true) : this.buildEnemyProceduralModel(type);
    group.add(bodyVisual);

    let parachuteMesh: THREE.Group | null = null;
    if (withParachute) {
      parachuteMesh = this.buildParachuteRig();
      group.add(parachuteMesh);
    }

    const crustGeo = new THREE.DodecahedronGeometry(0.68, 1);
    const snowCrust = new THREE.Mesh(crustGeo, this.crustMats.snow);
    snowCrust.position.y = 0.65;
    snowCrust.visible = false;
    group.add(snowCrust);

    const ballGeo = new THREE.SphereGeometry(SNOWBALL_RADIUS, 18, 14);
    const snowBall = new THREE.Mesh(ballGeo, this.sphereMats.snow);
    snowBall.position.y = SNOWBALL_RADIUS;
    snowBall.castShadow = true;
    snowBall.receiveShadow = true;
    snowBall.visible = false;
    group.add(snowBall);

    const auraGeo = new THREE.TorusGeometry(SNOWBALL_RADIUS * 1.15, 0.065, 6, 22);
    const auraMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.88 });
    const auraRing = new THREE.Mesh(auraGeo, auraMat);
    auraRing.position.y = SNOWBALL_RADIUS;
    auraRing.visible = false;
    group.add(auraRing);

    let tornadoMesh: THREE.Group | null = null;
    if (type === 'monkey') {
      tornadoMesh = this.buildRealisticTornadoGroup();
      tornadoMesh.visible = false;
      group.add(tornadoMesh);
    }

    let flameBreathGroup: THREE.Group | null = null;
    if (type === 'yellowMonkey') {
      flameBreathGroup = this.buildFlameBreathGroup();
      this.fxGroup.add(flameBreathGroup);
    }

    let ninjaSlashGroup: THREE.Group | null = null;
    if (type === 'ninja') {
      ninjaSlashGroup = this.buildNinjaSlashRig();
      group.add(ninjaSlashGroup);
    }

    let quadRuneGroup: THREE.Group | null = null;
    if (type === 'quadFire') {
      quadRuneGroup = this.buildQuadRuneRig();
      group.add(quadRuneGroup);
    }

    const hpPips: THREE.Mesh[] = [];
    if (type === 'quadFire') {
      const pipGeo = new THREE.OctahedronGeometry(0.14, 0);
      this.disposableGeometries.push(pipGeo);
      for (let p = 0; p < 2; p++) {
        const pipMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        this.disposableMaterials.push(pipMat);
        const pip = new THREE.Mesh(pipGeo, pipMat);
        pip.position.set((p - 0.5) * 0.42, 1.82, 0);
        group.add(pip);
        hpPips.push(pip);
      }
    }

    const shadow = this.createContactShadow(type === 'quadFire' ? 0.78 : 0.6);
    this.actorsGroup.add(group, shadow);
    this.disposableGeometries.push(crustGeo, ballGeo, auraGeo);
    this.disposableMaterials.push(auraMat);

    const baseSpeed =
      (type === 'blue' || type === 'monkey'
        ? 4.4
        : type === 'blueBird'
          ? 4.3
          : type === 'ninja'
            ? 3.8
            : type === 'yellowMonkey'
              ? 3.55
              : type === 'armored'
                ? 3.5
                : type === 'quadFire'
                  ? 2.65
                  : type === 'flame' || type === 'pyroDrop'
                    ? 3.1
                    : 2.95) * speedScale;
    const maxHp = type === 'quadFire' ? 2 : 1;
    const surfBelow = type === 'blueBird' ? this.findSurfaceBelow(x, y + 0.1) : y;
    const birdStartsInAir = type === 'blueBird' && !withParachute && y - surfBelow > 0.45;
    const initialBirdSkyY = Math.max(8.8, y);

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      x,
      y,
      vx: dir * baseSpeed,
      vy: withParachute ? -2.35 : 0,
      facing: dir,
      grounded: !withParachute && !birdStartsInAir,
      freezeLevel: 0,
      captureElement: this.selectedHero.id,
      thawTimer: 0,
      state: 'patrol',
      chainLeaderId: null,
      chainOffsetAngle: 0,
      electricRadiusScale: 1.0,
      waterCascadePlunge: false,
      rollBounces: 0,
      rollAge: 0,
      comboKills: 0,
      launchId: null,
      specialMode: birdStartsInAir ? 'birdSkyPass' : 'none',
      specialTimer: birdStartsInAir ? 3.2 : 0,
      specialDirX: dir,
      specialDirY: 0,
      birdEggsRemaining: birdStartsInAir ? 1 + Math.floor(Math.random() * 3) : 0,
      birdEggTimer: birdStartsInAir ? 0.55 : 0,
      birdSkyY: initialBirdSkyY,
      tornadoMesh,
      flameBreathGroup,
      ninjaSlashGroup,
      quadRuneGroup,
      parachuting: withParachute,
      parachuteMesh,
      hp: maxHp,
      maxHp,
      hitCooldown: 0,
      lastHitRollId: null,
      hpPips,
      aiJumpCooldown: 1.5 + Math.random() * 2.5,
      attackCooldown:
        type === 'quadFire'
          ? 2.2
          : type === 'blueBird'
            ? 1.1 + Math.random() * 1.3
            : 1.8 + Math.random() * 1.6,
      walkCycle: Math.random() * 6,
      mesh: group,
      bodyVisual,
      snowCrust,
      snowBall,
      auraRing,
      shadow,
      mixer: tpl ? this.createIdleMixer(bodyVisual, tpl.clips) : null,
    });
  }

  public selectHero(heroId: ElementalHeroId): void {
    const found = HERO_ROSTER.find((h) => h.id === heroId);
    if (!found) return;
    this.selectedHero = found;
    this.rebuildPlayerAppearance();
    this.worldMap?.syncHeroIfNeeded(found);
    this.emitHud();
  }

  public openWorldMap(heroId?: ElementalHeroId): void {
    if (heroId) {
      const found = HERO_ROSTER.find((h) => h.id === heroId);
      if (found) {
        this.selectedHero = found;
        this.rebuildPlayerAppearance();
      }
    }
    this.clearGhost();
    this.mode = 'story';
    this.phase = 'worldMap';
    this.bannerText = null;
    this.renderer.domElement.style.cursor = 'default';
    this.worldMap.syncHeroIfNeeded(this.selectedHero);
    this.handleResize();
    this.clock.getDelta();
    this.emitHud();
  }

  public worldMapStep(delta: -1 | 1): void {
    if (this.phase !== 'worldMap') return;
    const moved = this.worldMap.stepDirection(delta);
    if (!moved && delta > 0) {
      const snap = this.worldMap.getSnapshot();
      if (snap.currentLevel < LEVELS.length) {
        this.bannerText = `Completa el nivel ${snap.currentLevel} para avanzar`;
        this.emitHud();
      }
    } else if (moved) {
      this.bannerText = null;
      this.emitHud();
    }
  }

  public worldMapToggleOverview(): void {
    if (this.phase !== 'worldMap') return;
    this.worldMap.toggleOverviewCamera();
  }

  public worldMapPlayCurrent(): void {
    if (this.phase !== 'worldMap') return;
    const idx = this.worldMap.getCurrentLevelIndex();
    this.renderer.domElement.style.cursor = 'default';
    this.startGame('story', this.selectedHero.id, idx, true);
  }

  public async loadWorldMapIslandGlb(
    island: 1 | 2 | 3,
    file: File
  ): Promise<{ foundNodes: number[] }> {
    return this.worldMap.loadIslandGlbFromFile(island, file);
  }

  public startGame(
    mode: GameMode,
    heroId?: ElementalHeroId,
    startLevel = 0,
    keepStoryScore = false
  ): void {
    if (heroId) {
      const found = HERO_ROSTER.find((h) => h.id === heroId);
      if (found) {
        this.selectedHero = found;
        this.rebuildPlayerAppearance();
      }
    }
    this.mode = mode;
    if (!keepStoryScore) {
      this.score = 0;
    }
    this.lives = 3;
    this.comboCount = 0;
    this.player.speedTimer = 0;
    this.player.powerTimer = 0;
    this.player.rangeTimer = 0;
    this.player.giantTimer = 0;
    this.player.giantScale = 1.0;
    this.giantHudSec = 0;
    this.resetGiantVisuals();
    this.renderer.domElement.style.cursor = 'default';
    this.loadLevel(startLevel);

    const def = LEVELS[this.levelIndex];
    if (mode === 'story' && def.storyText) {
      this.phase = 'storyIntro';
    } else {
      this.phase = 'playing';
    }
    this.emitHud();
  }

  public continueStory(): void {
    if (this.phase === 'storyIntro') {
      this.phase = 'playing';
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.bannerText = null;
    this.renderer.domElement.style.cursor = 'default';
    if (this.player) {
      this.player.speedTimer = 0;
      this.player.powerTimer = 0;
      this.player.rangeTimer = 0;
      this.player.giantTimer = 0;
      this.player.giantScale = 1.0;
    }
    this.giantHudSec = 0;
    this.resetGiantVisuals();
    this.loadLevel(0);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'dynamic' ? 'arcade' : 'dynamic';
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.muted = !this.audio.muted;
    this.emitHud();
  }

  public setVirtualInput(key: keyof typeof this.virtualInput, active: boolean): void {
    this.virtualInput[key] = active;
  }

  public clearVirtualInputs(): void {
    this.virtualInput.left = false;
    this.virtualInput.right = false;
    this.virtualInput.jump = false;
    this.virtualInput.shoot = false;
    this.virtualInput.down = false;
  }

  public forceResize(): void {
    this.handleResize();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.phase !== 'title') e.preventDefault();
    }
    if (this.phase === 'worldMap') {
      if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowUp' || code === 'KeyW') {
        this.worldMapStep(1);
        return;
      }
      if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowDown' || code === 'KeyS') {
        this.worldMapStep(-1);
        return;
      }
      if (code === 'Enter' || code === 'Space') {
        this.worldMapPlayCurrent();
        return;
      }
      if (code === 'Escape') {
        this.returnToTitle();
        return;
      }
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (code === 'Enter') {
      if (this.phase === 'storyIntro') {
        this.continueStory();
        return;
      }
      if (this.phase === 'gameOver' || this.phase === 'victory') {
        if (this.mode === 'story') {
          this.openWorldMap(this.selectedHero.id);
        } else {
          this.startGame(this.mode, this.selectedHero.id, 0);
        }
        return;
      }
    }
    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private isLeftPressed(): boolean {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.virtualInput.left;
  }

  private isRightPressed(): boolean {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.virtualInput.right;
  }

  private isJumpPressed(): boolean {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.virtualInput.jump;
  }

  private isDownPressed(): boolean {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.virtualInput.down;
  }

  private isShootPressed(): boolean {
    return (
      this.keys.has('Space') ||
      this.keys.has('KeyJ') ||
      this.keys.has('KeyZ') ||
      this.keys.has('KeyK') ||
      this.virtualInput.shoot
    );
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      if (this.phase === 'worldMap') {
        this.worldMap.update(dt, elapsed);
        this.renderer.render(this.worldMap.scene, this.worldMap.camera);
        if (this.isSoftwareGl) {
          this.afterDraw(tick);
        } else {
          this.frameId = requestAnimationFrame(tick);
        }
        return;
      }

      for (let i = 0; i < this.waterShaderUniforms.length; i++) {
        this.waterShaderUniforms[i].uTime.value = elapsed;
      }
      for (let i = 0; i < this.vfxShaderUniforms.length; i++) {
        this.vfxShaderUniforms[i].uTime.value = elapsed;
      }

      this.updateBackdrop(dt);
      this.updateAmbientSnow(dt);

      if (this.phase === 'playing') {
        this.updateTowerClimb(dt);
        this.updatePlayer(dt);
        this.updateProjectiles(dt);
        this.updateEnemies(dt);
        this.updateBoss(dt);
        this.updateHazards(dt);
        this.updatePickups(dt);

        if (this.bonusRainTimer <= 0 && !(this.boss && this.boss.hp <= 0)) {
          if (this.levelTimeRemaining > 0) {
            this.levelTimeRemaining = Math.max(0, this.levelTimeRemaining - dt);
            const secLeft = Math.ceil(this.levelTimeRemaining);
            if (secLeft !== this.levelTimerHudSec) {
              this.levelTimerHudSec = secLeft;
              this.emitHud();
            }
            if (this.levelTimeRemaining <= 0 && !this.ghost) {
              this.spawnGhostChaser();
            }
          }
        }
        this.updateGhost(dt);

        if (this.bonusRainTimer > 0) {
          this.bonusRainTimer = Math.max(0, this.bonusRainTimer - dt);
          const secLeft = Math.ceil(this.bonusRainTimer);
          if (secLeft !== this.bonusRainHudSec) {
            this.bonusRainHudSec = secLeft;
            this.emitHud();
          }
        }
        this.checkLevelClear();
      } else if (this.phase === 'levelClear') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          const clearedNumber = this.levelIndex + 1;
          const nextIdx = this.levelIndex + 1;
          if (this.mode === 'story') {
            this.worldMap.markLevelCleared(clearedNumber);
            if (nextIdx >= LEVELS.length) {
              this.phase = 'victory';
              this.bannerText = '¡Reino Liberado!';
              this.emitHud();
            } else {
              this.phase = 'worldMap';
              this.bannerText =
                clearedNumber === 11 || clearedNumber === 22
                  ? `¡Isla ${clearedNumber === 11 ? 2 : 3} desbloqueada!`
                  : `¡Nivel ${clearedNumber + 1} desbloqueado!`;
              this.emitHud();
            }
          } else if (nextIdx >= LEVELS.length) {
            this.phase = 'victory';
            this.bannerText = '¡Reino Liberado!';
            this.emitHud();
          } else {
            this.loadLevel(nextIdx);
            this.phase = 'playing';
            this.emitHud();
          }
        }
      }

      this.updateParticles(dt);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTowerClimb(dt: number): void {
    const def = LEVELS[this.levelIndex];
    if (!def?.isTowerClimb) return;

    const topY = def.towerTopY ?? 28.8;
    const baseSpeed = def.towerScrollSpeed ?? 1.2;
    if (this.towerScrollGrace > 0) {
      this.towerScrollGrace = Math.max(0, this.towerScrollGrace - dt);
      if (this.towerScrollY < -0.85) {
        this.towerScrollY = Math.min(-0.85, this.towerScrollY + 0.48 * dt);
      }
    } else if (this.towerScrollY < this.towerMaxScrollY) {
      const climbRate = this.player.y >= topY - 0.35 ? Math.max(baseSpeed, 2.2) : baseSpeed;
      this.towerScrollY = Math.min(this.towerMaxScrollY, this.towerScrollY + climbRate * dt);
    }

    if (this.towerLavaGroup) {
      this.towerLavaGroup.position.y = this.towerScrollY;
      if (this.towerLavaLight) {
        const t = this.clock.elapsedTime;
        this.towerLavaLight.position.x = THREE.MathUtils.clamp(this.player.x * 0.45, -7.2, 7.2);
        this.towerLavaLight.intensity = 3.6 + Math.sin(t * 11.3) * 0.7 + Math.sin(t * 23.7) * 0.45;
      }
      this.spawnLavaEmbers(this.towerScrollY, dt);
    }

    let spawnedAny = false;
    while (this.towerPendingSpawns.length > 0) {
      const next = this.towerPendingSpawns[0];
      const atTopLock = this.towerScrollY >= this.towerMaxScrollY - 0.5 || this.player.y >= topY - 1.2;
      const viewTop = Math.max(this.towerScrollY, this.player.y) + 13.8;
      if (!atTopLock && next.y > viewTop) break;
      this.towerPendingSpawns.shift();
      this.spawnEnemy(next.x, next.y, next.type, next.dir, 1.0);
      this.spawnBurst(next.x, next.y + 0.75, 0, 10, 0x38bdf8, 3.8);
      spawnedAny = true;
    }

    if (!this.towerSummitReached && this.player.y >= topY - 0.4) {
      this.towerSummitReached = true;
      this.bannerText = '¡Cima Alcanzada! ¡Derrota a los guardianes!';
      setTimeout(() => {
        if (!this.disposed && this.phase === 'playing') {
          this.bannerText = null;
          this.emitHud();
        }
      }, 2600);
      spawnedAny = true;
    }

    if (def.towerPuzzleFloors && def.towerPuzzleFloors.length > 0) {
      const activePz = def.towerPuzzleFloors.find(
        (pz) => Math.abs(this.player.y - pz.spawnY) < 1.25 && pz.spawnY >= this.towerScrollY - 0.15
      );
      if (activePz) {
        const hasHelper = this.enemies.some(
          (e) =>
            e.state !== 'dead' &&
            e.type !== 'quadFire' &&
            Math.abs(e.y - activePz.spawnY) < 1.35
        );
        if (!hasHelper) {
          this.towerPuzzleTimer += dt;
          if (this.towerPuzzleTimer >= 1.55) {
            this.towerPuzzleTimer = 0;
            this.spawnEnemy(activePz.x, activePz.spawnY + 0.35, activePz.type, activePz.x >= 0 ? -1 : 1, 1.0);
            this.spawnBurst(activePz.x, activePz.spawnY + 0.85, 0, 12, 0x38bdf8, 4.2);
            spawnedAny = true;
          }
        } else {
          this.towerPuzzleTimer = 0;
        }
      } else {
        this.towerPuzzleTimer = 0;
      }
    }

    const pct = Math.round(THREE.MathUtils.clamp((this.player.y / topY) * 100, 0, 100));
    if (spawnedAny || pct !== this.towerHudPct) {
      this.towerHudPct = pct;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const hero = this.selectedHero;
    const prevBuffMask =
      (p.speedTimer > 0 ? 1 : 0) |
      (p.powerTimer > 0 ? 2 : 0) |
      (p.rangeTimer > 0 ? 4 : 0) |
      (p.giantTimer > 0 ? 8 : 0);

    if (p.invincibleTimer > 0) p.invincibleTimer = Math.max(0, p.invincibleTimer - dt);
    // Pociones Roja, Azul y Amarilla son infinitas hasta perder una vida; Verde Aqua (Gigante) dura 33s o hasta acabar el nivel
    if (p.giantTimer > 0) p.giantTimer = Math.max(0, p.giantTimer - dt);
    if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);
    if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);

    const currBuffMask =
      (p.speedTimer > 0 ? 1 : 0) |
      (p.powerTimer > 0 ? 2 : 0) |
      (p.rangeTimer > 0 ? 4 : 0) |
      (p.giantTimer > 0 ? 8 : 0);
    const giantSecLeft = p.giantTimer > 0 ? Math.ceil(p.giantTimer) : 0;
    if (currBuffMask !== prevBuffMask || giantSecLeft !== this.giantHudSec) {
      this.giantHudSec = giantSecLeft;
      this.emitHud();
    }

    const targetGiantScale = p.giantTimer > 0 ? 2.12 : 1.0;
    p.giantScale = THREE.MathUtils.damp(p.giantScale, targetGiantScale, 11, dt);

    let moveDir = 0;
    if (this.isLeftPressed()) moveDir -= 1;
    if (this.isRightPressed()) moveDir += 1;

    // Poción Roja: aumenta la velocidad del personaje
    const maxSpeed = hero.speed + (p.speedTimer > 0 ? 3.8 : 0);
    const targetVx = moveDir * maxSpeed;
    const accel = p.grounded ? 45 : 30;
    p.vx = THREE.MathUtils.damp(p.vx, targetVx, accel * 0.35, dt);
    if (Math.abs(moveDir) > 0) {
      p.facing = moveDir > 0 ? 1 : -1;
    }

    const jumpNow = this.isJumpPressed();
    const jumpJustPressed = jumpNow && !this.prevJumpPressed;
    this.prevJumpPressed = jumpNow;

    const downNow = this.isDownPressed();
    const downJustPressed = downNow && !this.prevDownPressed;
    this.prevDownPressed = downNow;

    if (p.grounded) {
      p.coyoteTimer = 0.09;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (jumpJustPressed) {
      p.jumpBuffer = 0.11;
    } else {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    if (downJustPressed && p.grounded && p.y > 0.1) {
      p.dropThroughTimer = 0.24;
      p.grounded = false;
      p.y -= 0.12;
      p.vy = -2.2;
    }

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = hero.jumpVy;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      p.squashY = 1.24;
      p.isFlipping = true;
      p.flipAngle = 0;
      this.audio.jump();
      this.spawnBurst(p.x, p.y + 0.1, 0, 5, hero.projHex, 2.2);
    }

    if (this.isShootPressed() && p.shootCooldown <= 0) {
      this.fireElementalShot();
      const baseCd = hero.fireCooldown;
      // Poción Amarilla: x2 de velocidad al disparar con Space
      p.shootCooldown = p.rangeTimer > 0 ? baseCd * 0.5 : baseCd;
    }

    const prevY = p.y;
    p.vy += GRAVITY * hero.gravityScale * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const boundHalfW = PLAYER_HALF_W * (p.giantTimer > 0 ? 1.65 : 1.0);
    if (p.x < -ARENA_HALF_W + boundHalfW) {
      p.x = -ARENA_HALF_W + boundHalfW;
      p.vx = 0;
    } else if (p.x > ARENA_HALF_W - boundHalfW) {
      p.x = ARENA_HALF_W - boundHalfW;
      p.vx = 0;
    }

    // Colisión horizontal sólida y empuje de esferas congeladas (cuando no eres Gigante; si eres Gigante las aplastas al contacto)
    if (p.giantTimer <= 0) {
      const sideMinDist = SNOWBALL_RADIUS + PLAYER_HALF_W * 0.72;
      for (const e of this.enemies) {
        if (e.state !== 'frozen' || e.freezeLevel !== 4) continue;
        if (p.y < e.y + FROZEN_SPHERE_TOP_H - 0.16 && p.y + PLAYER_HEIGHT > e.y + 0.15) {
          const dx = e.x - p.x;
          if (Math.abs(dx) < sideMinDist) {
            const pushDir: 1 | -1 = dx >= 0 ? 1 : -1;
            const pushingInto = (pushDir === 1 && this.isRightPressed()) || (pushDir === -1 && this.isLeftPressed());
            if (pushingInto) {
              const pushSpeed = Math.max(4.6, Math.abs(p.vx));
              e.x += pushDir * pushSpeed * dt;
              e.x = THREE.MathUtils.clamp(e.x, -ARENA_HALF_W + SNOWBALL_RADIUS, ARENA_HALF_W - SNOWBALL_RADIUS);
              e.snowBall.rotation.z -= pushDir * 4.2 * dt;
              e.thawTimer = Math.max(e.thawTimer, 5.0);
              e.mesh.position.x = e.x;
            }
            p.x = e.x - pushDir * sideMinDist;
            if (!pushingInto && p.vx * pushDir > 0) {
              p.vx = 0;
            }
          }
        }
      }
    }

    const wasGrounded = p.grounded;
    p.grounded = false;
    if (p.vy <= 0) {
      let bestSurfY = -Infinity;
      for (const plat of this.currentPlatforms) {
        if (!plat.isFloor && p.dropThroughTimer > 0) continue;
        const left = plat.x - plat.width * 0.5;
        const right = plat.x + plat.width * 0.5;
        if (p.x + PLAYER_HALF_W * 0.7 > left && p.x - PLAYER_HALF_W * 0.7 < right) {
          const surfY = getPlatformYAt(plat, p.x);
          const snapTol = wasGrounded ? 0.28 : 0.15;
          if (prevY >= surfY - snapTol && p.y <= surfY + (wasGrounded ? 0.18 : 0.02)) {
            if (surfY > bestSurfY) bestSurfY = surfY;
          }
        }
      }

      // También permite pararse encima de enemigos encerrados y usarlos como plataforma (si no eres Gigante)
      if (p.dropThroughTimer <= 0 && p.giantTimer <= 0) {
        for (const e of this.enemies) {
          if (e.state !== 'frozen' || e.freezeLevel !== 4) continue;
          if (Math.abs(p.x - e.x) < SNOWBALL_RADIUS + PLAYER_HALF_W * 0.48) {
            const sphereTopY = e.y + FROZEN_SPHERE_TOP_H;
            const snapTol = wasGrounded ? 0.30 : 0.18;
            if (prevY >= sphereTopY - snapTol && p.y <= sphereTopY + (wasGrounded ? 0.20 : 0.05)) {
              if (sphereTopY > bestSurfY) {
                bestSurfY = sphereTopY;
                e.thawTimer = Math.max(e.thawTimer, 5.0);
              }
            }
          }
        }
      }

      if (bestSurfY > -Infinity) {
        p.y = bestSurfY;
        p.vy = 0;
        p.grounded = true;
        if (!wasGrounded) p.squashY = 0.82;
      }
    }

    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
      p.grounded = true;
    }

    const activeLvl = LEVELS[this.levelIndex];
    if (activeLvl?.isTowerClimb && this.towerScrollY > -0.15 && p.y <= this.towerScrollY + 0.14) {
      this.audio.fireBreath();
      this.spawnBurst(p.x, this.towerScrollY + 0.35, 0, 16, 0xf97316, 5.4);
      this.spawnShockwaveRing(p.x, this.towerScrollY + 0.18, 0xf97316, 1.45);
      this.damagePlayer();
      return;
    }

    if (p.grounded) {
      if (p.isFlipping) {
        p.isFlipping = false;
        if (p.flipAngle > Math.PI) {
          p.flipAngle -= Math.PI * 2;
        }
      }
      p.flipAngle = THREE.MathUtils.damp(p.flipAngle, 0, 24, dt);
    } else if (p.isFlipping) {
      p.flipAngle += dt * ((Math.PI * 2) / 0.46);
      if (p.flipAngle >= Math.PI * 2) {
        p.flipAngle = 0;
        p.isFlipping = false;
      }
    }

    p.squashY = THREE.MathUtils.damp(p.squashY, 1, 14, dt);
    const invSquashXZ = 1 / Math.sqrt(Math.max(0.6, p.squashY));
    p.mesh.position.set(p.x, p.y, 0);
    p.mesh.scale.set(invSquashXZ * p.giantScale, p.squashY * p.giantScale, invSquashXZ * p.giantScale);
    const targetRotY = p.facing === 1 ? Math.PI * 0.45 : -Math.PI * 0.45;
    p.mesh.rotation.y = THREE.MathUtils.damp(p.mesh.rotation.y, targetRotY, 18, dt);

    const flipPivot = p.mesh.getObjectByName('FlipPivot');
    if (flipPivot) {
      flipPivot.rotation.x = p.flipAngle;
    }

    p.mesh.visible = p.invincibleTimer > 0 ? Math.floor(p.invincibleTimer * 16) % 2 === 0 : true;

    if (p.mixer) {
      p.mixer.update(dt);
    } else {
      if (Math.abs(p.vx) > 0.6 && p.grounded) {
        p.walkCycle += dt * Math.abs(p.vx) * 2.2;
      } else {
        p.walkCycle = 0;
      }
      const swing = Math.sin(p.walkCycle) * 0.42;
      const legL = p.mesh.getObjectByName('LegL');
      const legR = p.mesh.getObjectByName('LegR');
      const armL = p.mesh.getObjectByName('ArmL');
      const armR = p.mesh.getObjectByName('ArmR');
      const scarfTail = p.mesh.getObjectByName('ScarfTail');

      if (!p.grounded && p.isFlipping) {
        if (legL) {
          legL.position.z = 0.08;
          legL.rotation.x = -0.65;
        }
        if (legR) {
          legR.position.z = 0.08;
          legR.rotation.x = -0.65;
        }
        if (armL) armL.rotation.x = -0.95;
        if (armR) armR.rotation.x = -0.95;
      } else {
        if (legL) {
          legL.position.z = 0.02 + swing * 0.14;
          legL.rotation.x = -swing * 0.62;
        }
        if (legR) {
          legR.position.z = 0.02 - swing * 0.14;
          legR.rotation.x = swing * 0.62;
        }
        if (armL) armL.rotation.x = -swing * 1.05;
        if (armR) armR.rotation.x = swing * 1.05;
      }
      if (scarfTail) {
        const flutterSpeed = p.grounded ? 8 : 16;
        const flutterAmp = Math.min(0.24, Math.abs(p.vx) * 0.022 + (p.grounded ? 0.04 : 0.14));
        scarfTail.rotation.x = Math.sin(this.clock.elapsedTime * flutterSpeed) * flutterAmp;
      }
    }

    const groundY = this.findSurfaceBelow(p.x, p.y);
    const dist = Math.max(0, p.y - groundY);
    p.shadow.position.set(p.x, groundY + 0.03, 0);
    const shScale = Math.max(0.35, 1 - dist * 0.14) * p.giantScale;
    p.shadow.scale.set(shScale, shScale, 1);

    this.updateGiantVisuals(dt);
  }

  private resetGiantVisuals(): void {
    if (this.giantAuraGroup) {
      this.giantAuraGroup.visible = false;
    }
    if (this.giantLight) {
      this.giantLight.intensity = 0;
    }
    if (this.giantVisualActive) {
      for (const entry of this.playerGlowMats) {
        entry.mat.color.copy(entry.baseColor);
        entry.mat.emissive.copy(entry.baseEmissive);
        entry.mat.emissiveIntensity = entry.baseIntensity;
      }
      this.giantVisualActive = false;
    }
  }

  private updateGiantVisuals(dt: number): void {
    const p = this.player;
    if (!p || p.giantTimer <= 0) {
      this.resetGiantVisuals();
      return;
    }

    this.giantVisualActive = true;
    const t = performance.now() * 0.001;
    const flashRate = p.giantTimer < 5.0 ? 4.0 : 2.2;
    const hueA = (t * flashRate) % 1;
    const hueB = (hueA + 0.38) % 1;
    _starColor.setHSL(hueA, 0.96, 0.6);
    _starColorB.setHSL(hueB, 0.96, 0.62);
    const pulse = 0.72 + Math.sin(t * 24) * 0.24;

    // Brillo resplandor tipo Estrella de Mario sobre el modelo completo
    for (const entry of this.playerGlowMats) {
      entry.mat.emissive.copy(_starColor);
      entry.mat.emissiveIntensity = pulse;
      entry.mat.color.copy(entry.baseColor).lerp(_starColor, 0.42);
    }

    if (this.giantAuraGroup) {
      this.giantAuraGroup.visible = true;
      // Anclado exactamente en los pies (p.y) y escalado 1:1 con el cuerpo gigante
      this.giantAuraGroup.position.set(p.x, p.y, 0);
      this.giantAuraGroup.scale.setScalar(p.giantScale);
      this.giantAuraGroup.rotation.y += dt * 2.4;

      this.giantPlasmaMat.uniforms.uTime.value = t;
      this.giantPlasmaMat.uniforms.uColorA.value.copy(_starColor);
      this.giantPlasmaMat.uniforms.uColorB.value.copy(_starColorB);

      this.giantGroundStarMat.uniforms.uTime.value = t;
      this.giantGroundStarMat.uniforms.uColorA.value.copy(_starColor);
      this.giantGroundStarMat.uniforms.uColorB.value.copy(_starColorB);

      if (this.giantRibbonMats[0]) this.giantRibbonMats[0].color.copy(_starColor);
      if (this.giantRibbonMats[1]) this.giantRibbonMats[1].color.copy(_starColorB);

      for (let i = 0; i < this.giantStarTwinkles.length; i++) {
        const star = this.giantStarTwinkles[i];
        const angle = t * 3.8 + (i * Math.PI * 2) / this.giantStarTwinkles.length;
        const heightFrac = (i / this.giantStarTwinkles.length + t * 0.45) % 1;
        const yPos = 0.16 + heightFrac * 1.62;
        const rad = 0.76 + Math.sin(heightFrac * Math.PI) * 0.28;
        star.position.set(Math.cos(angle) * rad, yPos, Math.sin(angle) * rad);
        star.rotation.z = t * 4.5 + i;
        star.rotation.y = -this.giantAuraGroup.rotation.y;
        const tw = 0.65 + Math.sin(t * 16 + i * 2.1) * 0.45;
        star.scale.setScalar(Math.max(0.25, tw));
      }

      this.giantLight.color.copy(_starColor);
      this.giantLight.intensity = 4.8 + Math.sin(t * 20) * 1.4;
    }

    if (this.starSparkGeo && this.starSparkMats.length > 0 && Math.random() < 0.75) {
      const mat = this.starSparkMats[Math.floor(Math.random() * this.starSparkMats.length)];
      const mesh = new THREE.Mesh(this.starSparkGeo, mat);
      const ex = p.x + (Math.random() - 0.5) * 1.9;
      const ey = p.y + 0.18 + Math.random() * (PLAYER_HEIGHT * p.giantScale * 0.95);
      const ez = (Math.random() - 0.5) * 1.1;
      mesh.position.set(ex, ey, ez);
      this.fxGroup.add(mesh);
      this.particles.push({
        x: ex,
        y: ey,
        z: ez,
        vx: (Math.random() - 0.5) * 2.0,
        vy: 1.8 + Math.random() * 2.8,
        vz: (Math.random() - 0.5) * 1.5,
        age: 0,
        maxAge: 0.42 + Math.random() * 0.34,
        scale: 0.75 + Math.random() * 0.85,
        gravityScale: -0.32,
        mesh,
      });
    }
  }

  private fireElementalShot(): void {
    const p = this.player;
    const hero = this.selectedHero;

    // Si estamos justo frente a un enemigo completamente encerrado al mismo nivel, Space lo lanza con la habilidad!
    for (const enemy of this.enemies) {
      if (enemy.state !== 'frozen' || enemy.freezeLevel !== 4) continue;
      if (Math.abs(p.y - enemy.y) < 1.05) {
        const dx = enemy.x - p.x;
        if (Math.abs(dx) < 1.55 && dx * p.facing >= -0.45) {
          this.launchCapturedSphere(enemy, p.facing);
          return;
        }
      }
    }

    // Poción Azul: expande el volumen de la habilidad (solo 2 tiros para encerrar)
    const isBlue = p.powerTimer > 0;
    // Poción Amarilla: alcance más lejos y velocidad de disparo x2
    const isYellow = p.rangeTimer > 0;
    const mesh = new THREE.Mesh(this.projectileGeo, this.projMats[hero.id]);
    const spawnX = p.x + p.facing * (0.58 * p.giantScale);
    const spawnY = p.y + 0.78 * p.giantScale;
    mesh.position.set(spawnX, spawnY, 0);
    mesh.scale.setScalar(hero.projScale * (isBlue ? 1.62 : 1.0));
    this.fxGroup.add(mesh);

    this.projectiles.push({
      x: spawnX,
      y: spawnY,
      vx: p.facing * (hero.projSpeed * (isYellow ? 1.45 : 1.0)),
      vy: (hero.id === 'electric' ? 0.6 : hero.id === 'wind' ? 3.2 : hero.id === 'water' ? 1.1 : 2.0) * (isYellow ? 1.15 : 1.0),
      age: 0,
      maxAge: hero.projLife * (isYellow ? 1.65 : 1.0),
      power: isBlue ? 2 : 1,
      extraStun: hero.extraStun,
      bigVolume: isBlue,
      yellowBoost: isYellow,
      element: hero.id,
      mesh,
    });

    this.audio.shoot(hero.id);
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.age += dt;
      const gravScale = proj.yellowBoost ? 0.56 : 1.0;
      if (proj.element === 'electric') {
        proj.vy -= 3 * gravScale * dt;
        if (Math.random() < 0.65) {
          this.spawnElectricSparks(proj.x, proj.y, 1, 2.6);
        }
      } else if (proj.element === 'wind') {
        proj.vy = Math.sin(proj.age * 22) * 3.8 + 1.4;
        if (Math.random() < 0.55) {
          this.spawnWindGusts(proj.x, proj.y, 1, 2.8);
        }
      } else if (proj.element === 'water') {
        // El chorro de agua fluye con gravedad suave y suelta gotas líquidas
        proj.vy -= 17 * gravScale * dt;
        if (Math.random() < 0.55) {
          this.spawnWaterSplash(proj.x, proj.y, 1, 1.9, false);
        }
      } else {
        proj.vy -= 14 * gravScale * dt;
      }
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.mesh.position.set(proj.x, proj.y, 0);
      const volMult = proj.bigVolume ? 1.62 : 1.0;
      if (proj.element === 'water') {
        proj.mesh.scale.set(1.35 * volMult, 0.85 * volMult, 0.95 * volMult);
        proj.mesh.rotation.z = Math.atan2(proj.vy, proj.vx);
      } else if (proj.element === 'electric') {
        proj.mesh.scale.set(1.85 * volMult, 0.42 * volMult, 0.42 * volMult);
        proj.mesh.rotation.z = Math.sin(proj.age * 70) * 0.42;
      } else if (proj.element === 'wind') {
        const spin = proj.age * 24;
        proj.mesh.scale.set(1.45 * volMult, (0.95 + Math.sin(spin) * 0.18) * volMult, 1.45 * volMult);
        proj.mesh.rotation.y = spin;
        proj.mesh.rotation.z = Math.atan2(proj.vy, proj.vx) * 0.35 + Math.cos(spin) * 0.25;
      } else {
        proj.mesh.scale.setScalar(volMult);
        proj.mesh.rotation.z += dt * 12;
      }

      let remove = proj.age >= proj.maxAge || Math.abs(proj.x) > ARENA_HALF_W || (proj.element === 'water' && proj.y <= 0.05);
      if (proj.element === 'water' && proj.y <= 0.05) {
        this.spawnWaterSplash(proj.x, 0.12, 5, 3.2, true);
      }

      if (!remove) {
        const hitDx = proj.bigVolume ? 1.18 : 0.82;
        const hitDy = proj.bigVolume ? 1.14 : 0.84;
        for (const enemy of this.enemies) {
          if (
            enemy.state === 'dead' ||
            enemy.state === 'rolling' ||
            enemy.state === 'capturedByChain' ||
            enemy.state === 'draggedByWater'
          ) {
            continue;
          }
          const dx = Math.abs(proj.x - enemy.x);
          const dy = Math.abs(proj.y - (enemy.y + 0.68));
          if (dx < hitDx && dy < hitDy) {
            if (enemy.type === 'quadFire') {
              // Enemigo secundario inatrapable: solo recibe daño lanzándole enemigos congelados
              this.spawnBurst(proj.x, proj.y, 0, 7, 0xf97316, 3.6);
              this.audio.freezeHit(1, proj.element);
              remove = true;
              break;
            }
            if (enemy.specialMode === 'monkeyTornado' && enemy.freezeLevel === 0) {
              // El tornado del mono azul desvía los disparos normales mientras gira
              this.spawnWindGusts(proj.x, proj.y, 6, 4.2);
              remove = true;
              break;
            }
            if (enemy.state === 'frozen' && enemy.freezeLevel === 4) {
              this.launchCapturedSphere(enemy, proj.vx >= 0 ? 1 : -1);
            } else {
              this.hitEnemyWithElement(enemy, proj.power, proj.extraStun, proj.element);
            }
            if (proj.element === 'water') {
              this.spawnWaterSplash(proj.x, proj.y, 7, 3.4, true);
            } else if (proj.element === 'electric') {
              this.spawnElectricSparks(proj.x, proj.y, 8, 4.2);
            } else if (proj.element === 'wind') {
              this.spawnWindGusts(proj.x, proj.y, 9, 4.5);
            } else {
              this.spawnBurst(proj.x, proj.y, 0, 6, this.selectedHero.projHex, 2.7);
            }
            remove = true;
            break;
          }
        }
      }

      if (!remove && this.boss) {
        const isDefeated = this.boss.hp <= 0 && this.boss.defeatedTimer > 0;
        const dx = Math.abs(proj.x - this.boss.x);
        const hitCenterY = isDefeated ? this.boss.y + 0.72 : this.boss.y + 1.4;
        const dy = Math.abs(proj.y - hitCenterY);
        const hitW = isDefeated ? 1.85 : 1.25;
        const hitH = isDefeated ? 1.25 : 1.5;
        if (dx < hitW && dy < hitH) {
          if (isDefeated) {
            const farmPts = this.player.powerTimer > 0 ? 350 : 250;
            this.addScore(farmPts);
            this.boss.hitFlashTimer = 0.16;
            this.audio.freezeHit(4, proj.element);
            if (proj.element === 'water') {
              this.spawnWaterSplash(proj.x, proj.y, 9, 4.4, true);
            } else if (proj.element === 'electric') {
              this.spawnElectricSparks(proj.x, proj.y, 10, 5.0);
            } else if (proj.element === 'wind') {
              this.spawnWindGusts(proj.x, proj.y, 10, 5.2);
            } else {
              this.spawnBurst(proj.x, proj.y, 0, 9, this.selectedHero.projHex, 3.8);
            }
          } else {
            this.addScore(15);
            this.spawnBurst(proj.x, proj.y, 0, 5, this.selectedHero.projHex, 2.4);
          }
          remove = true;
        }
      }

      if (remove) {
        this.fxGroup.remove(proj.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private hitEnemyWithElement(
    enemy: EnemyState,
    power: number,
    extraStun: number,
    element: ElementalHeroId
  ): void {
    enemy.captureElement = element;
    enemy.specialMode = 'none';
    enemy.specialTimer = 0;
    if (enemy.tornadoMesh) enemy.tornadoMesh.visible = false;
    if (enemy.flameBreathGroup) enemy.flameBreathGroup.visible = false;
    if (enemy.ninjaSlashGroup) enemy.ninjaSlashGroup.visible = false;
    if (enemy.quadRuneGroup) enemy.quadRuneGroup.visible = false;
    if (enemy.parachuting) {
      enemy.parachuting = false;
      if (enemy.parachuteMesh) enemy.parachuteMesh.visible = false;
      enemy.mesh.rotation.z = 0;
      this.spawnBurst(enemy.x, enemy.y + 1.4, 0, 6, 0xf8fafc, 3.0);
    }
    // Normalmente son 4 tiros (0->1->2->3->4) para encerrar y el 5to colisiona/dispara; con Poción Azul (power=2) son 2 tiros (0->2->4) y el 3ro dispara
    const effectivePower = power >= 2 ? 2 : 1;
    if (enemy.freezeLevel < 4) {
      enemy.freezeLevel = Math.min(4, enemy.freezeLevel + effectivePower) as 0 | 1 | 2 | 3 | 4;
      enemy.thawTimer = (enemy.freezeLevel === 4 ? 10.0 : 4.0) + extraStun;
      if (element === 'water' && enemy.freezeLevel < 4) {
        // El agua también empuja ligeramente hacia abajo/atrás al impactar
        enemy.vy = Math.min(enemy.vy, -3.5);
      }
      if (enemy.freezeLevel === 4) {
        enemy.state = 'frozen';
        enemy.vx = 0;
        this.addScore(150);
      } else {
        this.addScore(35);
      }
      this.audio.freezeHit(enemy.freezeLevel, element);
      this.updateEnemyCaptureVisuals(enemy);
    } else {
      enemy.thawTimer = 10.0;
    }
  }

  private updateEnemyCaptureVisuals(enemy: EnemyState): void {
    const fl = enemy.freezeLevel;
    const el = enemy.captureElement;
    enemy.snowCrust.material = this.crustMats[el];
    enemy.snowBall.material = this.sphereMats[el];

    const auraMat = enemy.auraRing.material as THREE.MeshBasicMaterial;
    if (el === 'electric') auraMat.color.setHex(0xfef08a);
    else if (el === 'water') auraMat.color.setHex(0x67e8f9);
    else if (el === 'wind') auraMat.color.setHex(0xa7f3d0);

    if (fl === 0) {
      enemy.bodyVisual.visible = true;
      enemy.snowCrust.visible = false;
      enemy.snowBall.visible = false;
      enemy.auraRing.visible = false;
      enemy.snowBall.scale.setScalar(1);
      this.disposeElectricRig(enemy.id);
      this.disposeWindRig(enemy.id);
    } else if (fl < 4) {
      enemy.bodyVisual.visible = true;
      enemy.snowCrust.visible = true;
      const s = 0.58 + fl * 0.22;
      enemy.snowCrust.scale.set(s, s * 0.92, s);
      enemy.snowBall.visible = false;
      enemy.auraRing.visible = false;
      if (el === 'electric') {
        this.ensureElectricRig(enemy);
        this.disposeWindRig(enemy.id);
      } else if (el === 'wind') {
        this.ensureWindRig(enemy);
        this.disposeElectricRig(enemy.id);
      } else {
        this.disposeElectricRig(enemy.id);
        this.disposeWindRig(enemy.id);
      }
    } else {
      enemy.bodyVisual.visible = el !== 'snow';
      enemy.bodyVisual.scale.setScalar(el === 'snow' ? 1 : 0.72);
      enemy.snowCrust.visible = false;
      enemy.snowBall.visible = true;
      enemy.snowBall.scale.setScalar(enemy.electricRadiusScale);
      enemy.auraRing.visible = false;
      if (el === 'electric') {
        this.ensureElectricRig(enemy);
        this.disposeWindRig(enemy.id);
      } else if (el === 'wind') {
        this.ensureWindRig(enemy);
        this.disposeElectricRig(enemy.id);
      } else {
        this.disposeElectricRig(enemy.id);
        this.disposeWindRig(enemy.id);
      }
    }
  }

  // ==========================================================================
  // IA DE ENEMIGOS Y FÍSICAS ELEMENTALES ÚNICAS
  // ==========================================================================
  private updateEnemies(dt: number): void {
    const t = this.clock.elapsedTime;
    const hasEnemyAtPlayerHeight = this.enemies.some(
      (other) => other.state !== 'dead' && Math.abs(other.y - this.player.y) < 1.35
    );

    if (!this.boss) {
      const hasQuadAlive = this.enemies.some((e) => e.state !== 'dead' && e.type === 'quadFire');
      const hasCatchableAlive = this.enemies.some((e) => e.state !== 'dead' && e.type !== 'quadFire');
      if (hasQuadAlive && !hasCatchableAlive) {
        this.quadHelperTimer += dt;
        if (this.quadHelperTimer >= 2.6) {
          this.quadHelperTimer = 0;
          const side: 1 | -1 = Math.random() < 0.5 ? -1 : 1;
          const helperType: EnemyKind = this.levelIndex >= 16 ? 'blue' : 'red';
          this.spawnEnemy(side * 7.4, 8.8, helperType, side === -1 ? 1 : -1, 1.0);
          this.spawnBurst(side * 7.4, 9.2, 0, 10, 0x38bdf8, 3.5);
        }
      } else {
        this.quadHelperTimer = 0;
      }
    }

    const activeDef = LEVELS[this.levelIndex];
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.state === 'dead') continue;
      if (
        activeDef?.isTowerClimb &&
        e.type !== 'blueBird' &&
        this.towerScrollY > -0.1 &&
        e.y < this.towerScrollY - 0.15 &&
        e.y < (activeDef.towerTopY ?? 28.8) - 0.6
      ) {
        e.state = 'dead';
        if (e.flameBreathGroup) this.fxGroup.remove(e.flameBreathGroup);
        this.disposeWaterTrail(e.id);
        this.disposeElectricRig(e.id);
        this.disposeWindRig(e.id);
        this.actorsGroup.remove(e.mesh, e.shadow);
        this.spawnBurst(e.x, this.towerScrollY + 0.25, 0, 8, 0xf97316, 3.6);
        continue;
      }
      if (e.hitCooldown > 0) {
        e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      }

      if (e.state === 'capturedByChain') {
        const leader = this.enemies.find((other) => other.id === e.chainLeaderId);
        if (!leader || leader.state !== 'rolling') {
          this.killEnemy(e);
          continue;
        }
        if (leader.captureElement === 'wind') {
          const coneT = 0.2 + ((t * 0.85 + e.chainOffsetAngle * 0.17) % 0.8);
          const orbitR = 0.34 + coneT * 0.76;
          const angle = t * 17 + e.chainOffsetAngle;
          e.x = leader.x + Math.cos(angle) * orbitR;
          e.y = leader.y - 0.1 + coneT * 1.45;
          e.mesh.position.set(e.x, e.y, Math.sin(angle) * orbitR * 0.75);
          e.mesh.rotation.y += dt * 16;
          e.mesh.rotation.z = Math.sin(angle) * 0.28;
          e.shadow.position.set(e.x, this.findSurfaceBelow(e.x, e.y) + 0.03, 0);
          this.updateWindRig(e, dt, false);
        } else {
          const orbitR = 0.78 * leader.electricRadiusScale;
          const angle = t * 11 + e.chainOffsetAngle;
          e.x = leader.x + Math.cos(angle) * orbitR;
          e.y = leader.y + Math.sin(angle) * (0.55 * leader.electricRadiusScale);
          e.mesh.position.set(e.x, e.y, Math.sin(angle * 0.7) * 0.45);
          e.mesh.rotation.y += dt * 10;
          e.shadow.position.set(e.x, this.findSurfaceBelow(e.x, e.y) + 0.03, 0);
          this.updateElectricRig(e, dt, false, null);
        }
        continue;
      }

      if (e.state === 'draggedByWater') {
        const leader = this.enemies.find((other) => other.id === e.chainLeaderId);
        if (!leader || leader.state !== 'rolling') {
          this.killEnemy(e);
          continue;
        }
        // Flota y gira arrastrado dentro de la corriente del río/cascada
        const trail = this.waterTrails.get(leader.id);
        let targetX = leader.x - Math.sign(leader.vx || 1) * 0.55;
        let targetY = leader.y + 0.25;
        if (trail && trail.points.length > 2) {
          const idx = Math.min(trail.points.length - 1, Math.max(1, Math.round(e.chainOffsetAngle)));
          targetX = trail.points[idx].x;
          targetY = trail.points[idx].y + 0.22 + Math.sin(t * 14 + e.id) * 0.12;
        }
        e.x = THREE.MathUtils.damp(e.x, targetX, 20, dt);
        e.y = THREE.MathUtils.damp(e.y, targetY, 20, dt);
        e.mesh.position.set(e.x, e.y, Math.sin(t * 9 + e.id) * 0.16);
        e.mesh.rotation.z += dt * 9;
        e.shadow.position.set(e.x, this.findSurfaceBelow(e.x, e.y) + 0.03, 0);
        continue;
      }

      if (e.state === 'rolling') {
        this.updateRollingElementSphere(e, dt);
        continue;
      }

      if (e.freezeLevel > 0) {
        e.thawTimer -= dt;
        if (e.thawTimer <= 0) {
          e.freezeLevel = Math.max(0, e.freezeLevel - 1) as 0 | 1 | 2 | 3 | 4;
          e.thawTimer = e.freezeLevel > 0 ? 3.2 : 0;
          if (e.freezeLevel < 4) {
            e.state = 'patrol';
            e.bodyVisual.scale.setScalar(1);
            e.electricRadiusScale = 1.0;
            const spd =
              e.type === 'blue' || e.type === 'monkey'
                ? 4.4
                : e.type === 'blueBird'
                  ? 4.25
                  : e.type === 'ninja'
                    ? 3.8
                    : e.type === 'yellowMonkey'
                      ? 3.55
                      : e.type === 'armored'
                        ? 3.5
                        : 3.0;
            if (Math.abs(e.vx) < 0.2) e.vx = e.facing * spd;
          }
          this.updateEnemyCaptureVisuals(e);
        }
      }

      const freezeFactor = e.freezeLevel === 0 ? 1 : e.freezeLevel === 1 ? 0.5 : e.freezeLevel === 2 ? 0.2 : 0;
      const baseSpeed =
        e.type === 'blue' || e.type === 'monkey'
          ? 4.4
          : e.type === 'blueBird'
            ? 4.25
            : e.type === 'ninja'
              ? 3.8
              : e.type === 'yellowMonkey'
                ? 3.55
                : e.type === 'armored'
                  ? 3.5
                  : e.type === 'quadFire'
                    ? 2.65
                    : 3.0;

      if (e.freezeLevel > 0) {
        e.specialMode = 'none';
        e.specialTimer = 0;
        if (e.tornadoMesh) e.tornadoMesh.visible = false;
        if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
        if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
        if (e.quadRuneGroup) e.quadRuneGroup.visible = false;
      }

      const isFlyingBird =
        e.type === 'blueBird' &&
        e.freezeLevel === 0 &&
        !e.parachuting &&
        (e.specialMode === 'birdTakeoff' || e.specialMode === 'birdSkyPass' || e.specialMode === 'birdDescend');

      if (e.parachuting) {
        // Súbdito descendiendo en paracaídas desde la parte superior del escenario de Jefe
        e.x = THREE.MathUtils.clamp(
          e.x + Math.sin(t * 2.6 + e.id) * 1.45 * dt,
          -ARENA_HALF_W + ENEMY_HALF_W,
          ARENA_HALF_W - ENEMY_HALF_W
        );
        e.facing = this.player.x >= e.x ? 1 : -1;
        e.vy = -2.35;
        e.mesh.rotation.z = Math.sin(t * 2.6 + e.id) * 0.14;
      } else if (e.freezeLevel < 3) {
        if (Math.abs(e.vx) < 0.1 && e.specialMode === 'none') e.vx = e.facing * baseSpeed;

        // ==================================================================
        // HABILIDAD ESPECIAL 1: NINJA NEGRO — DESTELLO Y CORTE VELOZ
        // ==================================================================
        if (e.type === 'ninja' && e.freezeLevel === 0) {
          if (e.specialMode === 'ninjaWindup') {
            e.specialTimer -= dt;
            e.facing = this.player.x >= e.x ? 1 : -1;
            if (e.ninjaSlashGroup) {
              e.ninjaSlashGroup.visible = true;
              const cone = e.ninjaSlashGroup.getObjectByName('NinjaSlashCone');
              const glint = e.ninjaSlashGroup.getObjectByName('NinjaGlint');
              if (cone) cone.visible = false;
              if (glint) {
                glint.visible = true;
                glint.scale.setScalar(0.9 + Math.sin(t * 45) * 0.45);
                glint.rotation.z = t * 14;
              }
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'ninjaDash';
              e.specialTimer = 0.58;
              e.vx = e.facing * 13.8;
              this.spawnBurst(e.x, e.y + 0.65, 0, 10, 0xdc2626, 4.6);
              this.spawnShockwaveRing(e.x, e.y + 0.08, 0xef4444, 1.35);
            }
          } else if (e.specialMode === 'ninjaDash') {
            e.specialTimer -= dt;
            e.x += e.vx * dt;
            if (e.ninjaSlashGroup) {
              e.ninjaSlashGroup.visible = true;
              const cone = e.ninjaSlashGroup.getObjectByName('NinjaSlashCone');
              const glint = e.ninjaSlashGroup.getObjectByName('NinjaGlint');
              if (cone) {
                cone.visible = true;
                cone.scale.set(1.0 + Math.sin(t * 40) * 0.14, 1.0, 1.0);
              }
              if (glint) glint.visible = false;
            }
            if (Math.random() < 0.72) {
              this.spawnBurst(e.x - e.facing * 0.35, e.y + 0.6, 0, 1, Math.random() < 0.5 ? 0xef4444 : 0x111827, 2.5);
            }
            if (e.x < -ARENA_HALF_W + ENEMY_HALF_W) {
              e.x = -ARENA_HALF_W + ENEMY_HALF_W;
              e.specialTimer = 0;
            } else if (e.x > ARENA_HALF_W - ENEMY_HALF_W) {
              e.x = ARENA_HALF_W - ENEMY_HALF_W;
              e.specialTimer = 0;
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'none';
              if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
              e.vx = e.facing * baseSpeed;
              e.attackCooldown = 2.0 + Math.random() * 1.4;
            }
          } else {
            if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
            const desiredVx = Math.sign(e.vx) * baseSpeed;
            e.x += desiredVx * dt;
            e.facing = desiredVx >= 0 ? 1 : -1;
            if (e.grounded) {
              e.attackCooldown -= dt;
              if (
                e.attackCooldown <= 0 &&
                Math.abs(this.player.y - e.y) < 1.25 &&
                Math.abs(this.player.x - e.x) < 10.5
              ) {
                e.specialMode = 'ninjaWindup';
                e.specialTimer = 0.28;
                e.facing = this.player.x >= e.x ? 1 : -1;
                e.vx = e.facing * 0.2;
                this.spawnBurst(e.x, e.y + 0.85, 0, 5, 0xfef08a, 3.0);
              }
            }
          }
        } else if (e.type === 'monkey' && e.freezeLevel === 0) {
          // ==================================================================
          // HABILIDAD ESPECIAL 2: MONO AZUL — TRANSFORMACIÓN EN TORNADO VOLUMÉTRICO AAA
          // ==================================================================
          if (e.specialMode === 'monkeyWindup') {
            e.specialTimer -= dt;
            if (Math.random() < 0.55) {
              this.spawnWindGusts(e.x, e.y + 0.7, 2, 2.8);
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'monkeyTornado';
              e.specialTimer = 2.6;
              if (e.tornadoMesh) e.tornadoMesh.visible = true;
              this.audio.tornadoStart();
              this.spawnShockwaveRing(e.x, e.y + 0.08, 0x38bdf8, 1.85);
              this.spawnWindGusts(e.x, e.y + 0.85, 16, 5.4);
            }
          } else if (e.specialMode === 'monkeyTornado') {
            e.specialTimer -= dt;
            const chaseDir: 1 | -1 = this.player.x >= e.x ? 1 : -1;
            e.vx = THREE.MathUtils.damp(e.vx, chaseDir * 7.6, 5.5, dt);
            e.x += e.vx * dt;
            e.facing = e.vx >= 0 ? 1 : -1;
            if (e.grounded && (this.player.y > e.y + 1.1 || Math.random() < 0.04)) {
              e.vy = 14.5;
              e.grounded = false;
              this.spawnShockwaveRing(e.x, e.y + 0.08, 0xbae6fd, 1.3);
            }
            if (Math.random() < 0.8) {
              this.spawnWindGusts(e.x + (Math.random() - 0.5) * 0.9, e.y + 0.35 + Math.random() * 1.4, 2, 4.2);
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'none';
              if (e.tornadoMesh) e.tornadoMesh.visible = false;
              e.vx = e.facing * baseSpeed;
              e.attackCooldown = 2.8 + Math.random() * 1.8;
            }
          } else {
            const desiredVx = Math.sign(e.vx) * baseSpeed;
            e.x += desiredVx * dt;
            e.facing = desiredVx >= 0 ? 1 : -1;
            e.attackCooldown -= dt;
            if (e.attackCooldown <= 0 && e.grounded) {
              e.specialMode = 'monkeyWindup';
              e.specialTimer = 0.45;
              e.vy = 5.0;
              e.grounded = false;
            }
          }
        } else if (e.type === 'yellowMonkey' && e.freezeLevel === 0) {
          // ==================================================================
          // ISLA 2: CHANGO AMARILLO — ESCUPE ALIENTO DE FUEGO A CORTO ALCANCE (4 EJES)
          // ==================================================================
          if (e.specialMode === 'yellowWindup') {
            e.specialTimer -= dt;
            e.vx = 0;
            if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
            if (Math.random() < 0.65) {
              this.spawnBurst(e.x + e.specialDirX * 0.4, e.y + 0.66 + e.specialDirY * 0.4, 0.05, 1, 0xf97316, 2.4);
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'yellowFireBreath';
              e.specialTimer = 0.85;
              this.audio.fireBreath();
              this.spawnBurst(e.x + e.specialDirX * 0.45, e.y + 0.66 + e.specialDirY * 0.45, 0.05, 8, 0xfef08a, 4.0);
            }
          } else if (e.specialMode === 'yellowFireBreath') {
            e.specialTimer -= dt;
            e.vx = 0;
            const mouthX = e.x + e.specialDirX * 0.42;
            const mouthY = e.y + 0.66 + e.specialDirY * 0.42;
            const elapsedBreath = 0.85 - e.specialTimer;
            const rampIn = Math.min(1, elapsedBreath * 7.5);
            const rampOut = Math.min(1, Math.max(0, e.specialTimer) * 6.5);
            const jetLenScale = Math.max(0.15, Math.min(rampIn, rampOut));

            if (e.flameBreathGroup) {
              e.flameBreathGroup.visible = true;
              e.flameBreathGroup.position.set(mouthX, mouthY, 0.06);
              e.flameBreathGroup.rotation.z = Math.atan2(e.specialDirY, e.specialDirX);
              const pulseY = 0.94 + Math.sin(t * 42 + e.id) * 0.14;
              e.flameBreathGroup.scale.set(jetLenScale, pulseY, pulseY);
            }

            if (Math.random() < 0.85) {
              this.spawnFlameBreathEmbers(mouthX, mouthY, e.specialDirX, e.specialDirY, jetLenScale);
            }

            // Daño en el alcance del aliento de fuego (3.35 unidades en la dirección fijada)
            const reach = 3.35 * jetLenScale;
            const px = this.player.x;
            const py = this.player.y + 0.65 * this.player.giantScale;
            const relX = px - mouthX;
            const relY = py - mouthY;
            const along = relX * e.specialDirX + relY * e.specialDirY;
            const perp = Math.abs(relX * -e.specialDirY + relY * e.specialDirX);
            const coneHalfW = 0.62 + Math.max(0, along / 3.35) * 0.28;
            if (along > -0.2 && along < reach && perp < coneHalfW) {
              if (this.player.giantTimer > 0) {
                if (Math.random() < 0.35) {
                  this.spawnBurst(px, py, 0, 2, 0x2dd4bf, 3.4);
                }
              } else if (this.player.invincibleTimer <= 0) {
                this.damagePlayer();
              }
            }

            if (e.specialTimer <= 0) {
              e.specialMode = 'none';
              if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
              e.vx = e.facing * baseSpeed;
              e.attackCooldown = 1.9 + Math.random() * 1.15;
            }
          } else {
            if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
            const desiredVx = Math.sign(e.vx || e.facing) * baseSpeed;
            e.x += desiredVx * dt;
            e.facing = desiredVx >= 0 ? 1 : -1;
            e.attackCooldown -= dt;
            const pdx = this.player.x - e.x;
            const pdy = this.player.y + 0.55 - (e.y + 0.66);
            const distToPlayer = Math.hypot(pdx, pdy);
            if (e.attackCooldown <= 0 && e.grounded && distToPlayer < 5.2) {
              e.specialMode = 'yellowWindup';
              e.specialTimer = 0.26;
              e.vx = 0;
              if (Math.abs(pdx) >= Math.abs(pdy)) {
                e.specialDirX = pdx >= 0 ? 1 : -1;
                e.specialDirY = 0;
                e.facing = e.specialDirX as 1 | -1;
              } else {
                e.specialDirX = 0;
                e.specialDirY = pdy >= 0 ? 1 : -1;
                e.facing = pdx >= 0 ? 1 : -1;
              }
              this.spawnBurst(e.x + e.specialDirX * 0.3, e.y + 0.66 + e.specialDirY * 0.3, 0, 6, 0xfacc15, 3.2);
            }
          }
        } else if (e.type === 'blueBird' && e.freezeLevel === 0) {
          // ==================================================================
          // ISLA 3: PÁJARO AZUL — DESPEGA AL CIELO, CRUZA L↔R SOLTANDO 1-3 HUEVOS Y ATERRIZA
          // ==================================================================
          if (e.specialMode === 'birdTakeoff') {
            e.specialTimer -= dt;
            e.vx = 0;
            e.y += dt * 4.6;
            e.grounded = false;
            if (Math.random() < 0.45) {
              this.spawnFeathers(e.x, e.y + 0.45, 1, 3.2);
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'birdSkyPass';
              const flyDir: 1 | -1 = e.x >= 0 ? -1 : 1;
              e.facing = flyDir;
              e.vx = flyDir * (baseSpeed * 1.42);
              e.birdEggsRemaining = 1 + Math.floor(Math.random() * 3);
              e.birdEggTimer = 0.45 + Math.random() * 0.28;
              e.specialTimer = 2.4 + e.birdEggsRemaining * 0.55;
            }
          } else if (e.specialMode === 'birdSkyPass') {
            e.specialTimer -= dt;
            const desiredSkySpeed = Math.sign(e.vx || e.facing) * (baseSpeed * 1.42);
            e.vx = desiredSkySpeed;
            e.x += desiredSkySpeed * dt;
            e.facing = desiredSkySpeed >= 0 ? 1 : -1;
            const hoverTarget = e.birdSkyY + Math.sin(t * 3.4 + e.id) * 0.42;
            e.y = THREE.MathUtils.damp(e.y, hoverTarget, 5.5, dt);
            e.vy = 0;
            e.grounded = false;

            if (e.x < -ARENA_HALF_W + ENEMY_HALF_W) {
              e.x = -ARENA_HALF_W + ENEMY_HALF_W;
              e.vx = Math.abs(desiredSkySpeed);
              e.facing = 1;
            } else if (e.x > ARENA_HALF_W - ENEMY_HALF_W) {
              e.x = ARENA_HALF_W - ENEMY_HALF_W;
              e.vx = -Math.abs(desiredSkySpeed);
              e.facing = -1;
            }

            if (e.birdEggsRemaining > 0) {
              e.birdEggTimer -= dt;
              if (e.birdEggTimer <= 0 && Math.abs(e.y - e.birdSkyY) < 1.9) {
                e.birdEggsRemaining--;
                e.birdEggTimer = 0.56 + Math.random() * 0.34;
                this.spawnHazard(e.x, e.y - 0.18, e.vx * 0.12, -1.65, true, 'egg');
                this.audio.eggDrop();
                this.spawnFeathers(e.x, e.y - 0.08, 4, 2.6);
                this.spawnBurst(e.x, e.y - 0.12, 0, 5, 0xfefce8, 2.2);
              }
            } else if (e.specialTimer > 0.48) {
              e.specialTimer = 0.48;
            }

            if (e.specialTimer <= 0) {
              e.specialMode = 'birdDescend';
              e.specialTimer = 4.0;
              e.vx = e.facing * (baseSpeed * 0.85);
            }
          } else if (e.specialMode === 'birdDescend') {
            e.specialTimer -= dt;
            const glideVx = Math.sign(e.vx || e.facing) * (baseSpeed * 0.85);
            e.x += glideVx * dt;
            e.facing = glideVx >= 0 ? 1 : -1;
            e.vy = -4.9;
            const prevBirdY = e.y;
            e.y += e.vy * dt;

            if (e.x < -ARENA_HALF_W + ENEMY_HALF_W) {
              e.x = -ARENA_HALF_W + ENEMY_HALF_W;
              e.vx = Math.abs(glideVx);
              e.facing = 1;
            } else if (e.x > ARENA_HALF_W - ENEMY_HALF_W) {
              e.x = ARENA_HALF_W - ENEMY_HALF_W;
              e.vx = -Math.abs(glideVx);
              e.facing = -1;
            }

            let landedSurfY: number | null = null;
            for (const plat of this.currentPlatforms) {
              const left = plat.x - plat.width * 0.5;
              const right = plat.x + plat.width * 0.5;
              if (e.x + ENEMY_HALF_W * 0.6 > left && e.x - ENEMY_HALF_W * 0.6 < right) {
                const surfY = getPlatformYAt(plat, e.x);
                if (prevBirdY >= surfY - 0.18 && e.y <= surfY + 0.05) {
                  landedSurfY = surfY;
                  break;
                }
              }
            }
            if (landedSurfY === null && e.y <= 0) {
              landedSurfY = 0;
            }
            if (landedSurfY !== null || e.specialTimer <= 0) {
              if (landedSurfY !== null) e.y = landedSurfY;
              e.vy = 0;
              e.grounded = true;
              e.specialMode = 'none';
              e.vx = e.facing * baseSpeed;
              e.attackCooldown = 1.6 + Math.random() * 1.5;
              this.spawnFeathers(e.x, e.y + 0.45, 7, 3.2);
              this.spawnShockwaveRing(e.x, e.y + 0.06, 0xe0f2fe, 1.0);
            }
          } else {
            // Patrulla sobre plataforma antes de volver a despegar hacia el cielo
            const desiredVx = Math.sign(e.vx || e.facing) * baseSpeed;
            e.x += desiredVx * dt;
            e.facing = desiredVx >= 0 ? 1 : -1;
            if (e.grounded) {
              e.attackCooldown -= dt;
              if (e.attackCooldown <= 0) {
                e.specialMode = 'birdTakeoff';
                e.specialTimer = 0.34;
                const ceilCap = (activeDef?.towerCeilingY ?? ARENA_CEILING_Y) - 1.4;
                const rawSky = activeDef?.isTowerClimb
                  ? Math.max(e.y + 4.2, this.camera ? this.camera.position.y + 3.6 : e.y + 4.2)
                  : Math.max(e.y + 3.2, 8.85);
                e.birdSkyY = Math.min(ceilCap, rawSky);
                e.vx = 0;
                e.grounded = false;
                this.spawnFeathers(e.x, e.y + 0.55, 10, 4.4);
                this.spawnShockwaveRing(e.x, e.y + 0.06, 0x38bdf8, 1.15);
              }
            }
          }
        } else if (e.type === 'quadFire' && e.freezeLevel === 0) {
          // ==================================================================
          // HABILIDAD ESPECIAL 3: DEMONIO DE 4 EJES — CARGA RÚNICA Y 4 COMETAS EN CRUZ
          // ==================================================================
          if (e.specialMode === 'quadWindup') {
            e.specialTimer -= dt;
            e.vx = 0;
            if (e.quadRuneGroup) {
              e.quadRuneGroup.visible = true;
              const chargeFrac = THREE.MathUtils.clamp(e.specialTimer / 0.52, 0, 1);
              e.quadRuneGroup.scale.setScalar(0.55 + chargeFrac * 0.9);
              e.quadRuneGroup.rotation.z += dt * 5.0;
            }
            if (Math.random() < 0.65) {
              this.spawnBurst(e.x, e.y + 0.72, 0, 2, 0xf97316, 3.4);
            }
            if (e.specialTimer <= 0) {
              e.specialMode = 'none';
              if (e.quadRuneGroup) e.quadRuneGroup.visible = false;
              e.vx = e.facing * baseSpeed;
              e.attackCooldown = 2.6 + Math.random() * 1.1;
              this.spawnHazard(e.x + 0.65, e.y + 0.72, 6.8, 0, false, 'fire');
              this.spawnHazard(e.x - 0.65, e.y + 0.72, -6.8, 0, false, 'fire');
              this.spawnHazard(e.x, e.y + 1.25, 0, 6.8, false, 'fire');
              this.spawnHazard(e.x, e.y + 0.25, 0, -6.8, false, 'fire');
              this.spawnShockwaveRing(e.x, e.y + 0.1, 0xf97316, 2.0);
              this.spawnBurst(e.x, e.y + 0.72, 0, 16, 0xfef08a, 5.2);
            }
          } else {
            if (e.quadRuneGroup) e.quadRuneGroup.visible = false;
            const desiredVx = Math.sign(e.vx || e.facing) * baseSpeed;
            e.x += desiredVx * dt;
            e.facing = desiredVx >= 0 ? 1 : -1;
            e.attackCooldown -= dt;
            if (e.attackCooldown <= 0 && e.grounded) {
              e.specialMode = 'quadWindup';
              e.specialTimer = 0.52;
              e.vx = 0;
              this.spawnBurst(e.x, e.y + 0.72, 0, 8, 0xfef08a, 3.6);
            }
          }
        } else {
          if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
          if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
          if (e.quadRuneGroup) e.quadRuneGroup.visible = false;
          const desiredVx = Math.sign(e.vx) * baseSpeed * freezeFactor;
          e.x += desiredVx * dt;
          e.facing = desiredVx >= 0 ? 1 : -1;
        }

        if (!isFlyingBird) {
          if (e.x < -ARENA_HALF_W + ENEMY_HALF_W) {
            e.x = -ARENA_HALF_W + ENEMY_HALF_W;
            e.vx = Math.abs(e.specialMode === 'ninjaDash' ? 13.8 : baseSpeed);
            if (e.specialMode === 'ninjaDash') {
              e.specialMode = 'none';
              if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
              e.attackCooldown = 2.0;
            }
          } else if (e.x > ARENA_HALF_W - ENEMY_HALF_W) {
            e.x = ARENA_HALF_W - ENEMY_HALF_W;
            e.vx = -Math.abs(e.specialMode === 'ninjaDash' ? 13.8 : baseSpeed);
            if (e.specialMode === 'ninjaDash') {
              e.specialMode = 'none';
              if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
              e.attackCooldown = 2.0;
            }
          }
        }

        e.aiJumpCooldown -= dt;
        if (
          !isFlyingBird &&
          e.type !== 'blueBird' &&
          e.grounded &&
          e.freezeLevel === 0 &&
          e.specialMode === 'none' &&
          e.aiJumpCooldown <= 0
        ) {
          e.aiJumpCooldown =
            e.type === 'blue' || e.type === 'monkey' ? 1.8 + Math.random() * 1.8 : 3.2 + Math.random() * 2.5;
          if (this.player.y > e.y + 1.2 || Math.random() < 0.35) {
            e.vy = 15.0;
            e.grounded = false;
            if (e.type === 'blue') {
              this.spawnElectricSparks(e.x, e.y + 0.25, 6, 3.8);
            }
          }
        }

        // Enemigo 'flame': lanza fuego horizontal en su piso con llamarada inicial
        if (e.type === 'flame' && e.freezeLevel === 0 && e.grounded) {
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 3.0 + Math.random() * 2.0;
            if (Math.abs(this.player.y - e.y) < 1.8) {
              const dir: 1 | -1 = this.player.x >= e.x ? 1 : -1;
              e.facing = dir;
              this.spawnHazard(e.x + dir * 0.65, e.y + 0.65, dir * 6.8, 0, false, 'fire');
              this.spawnBurst(e.x + dir * 0.55, e.y + 0.65, 0, 7, 0xfef08a, 3.4);
              this.spawnBurst(e.x + dir * 0.4, e.y + 0.72, 0, 4, 0x334155, 2.0);
            }
          }
        }

        // Enemigo 'pyroDrop': deja caer brasas y lanza bombas de magma HACIA ABAJO
        if (e.type === 'pyroDrop' && e.freezeLevel === 0) {
          if (Math.random() < 0.14) {
            this.spawnBurst(e.x, e.y + 0.45, 0, 1, 0xf97316, 1.4);
          }
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 2.6 + Math.random() * 1.8;
            if (this.player.y < e.y + 0.5) {
              const horiz = THREE.MathUtils.clamp((this.player.x - e.x) * 0.5, -2.5, 2.5);
              this.spawnHazard(e.x, e.y + 0.2, horiz, -7.8, false, 'fire');
              this.spawnBurst(e.x, e.y + 0.2, 0, 7, 0xfb923c, 3.2);
            }
          }
        }
      }

      const prevY = e.y;
      let landedPlat: PlatformDef | null = null;
      if (e.parachuting) {
        e.y += e.vy * dt;
        for (const plat of this.currentPlatforms) {
          const left = plat.x - plat.width * 0.5;
          const right = plat.x + plat.width * 0.5;
          if (e.x + ENEMY_HALF_W * 0.6 > left && e.x - ENEMY_HALF_W * 0.6 < right) {
            const surfY = getPlatformYAt(plat, e.x);
            if (prevY >= surfY - 0.22 && e.y <= surfY + 0.04) {
              e.y = surfY;
              e.vy = 0;
              e.grounded = true;
              landedPlat = plat;
              break;
            }
          }
        }
        if (e.y <= 0) {
          e.y = 0;
          e.vy = 0;
          e.grounded = true;
        }
        if (landedPlat || e.y <= 0) {
          e.parachuting = false;
          if (e.parachuteMesh) e.parachuteMesh.visible = false;
          e.mesh.rotation.z = 0;
          this.spawnBurst(e.x, e.y + 1.5, 0, 8, 0xf8fafc, 3.4);
        }
      } else if (!isFlyingBird) {
        const wasGrounded = e.grounded;
        e.vy += GRAVITY * dt;
        e.y += e.vy * dt;

        if (e.vy <= 0) {
          for (const plat of this.currentPlatforms) {
            const left = plat.x - plat.width * 0.5;
            const right = plat.x + plat.width * 0.5;
            if (e.x + ENEMY_HALF_W * 0.6 > left && e.x - ENEMY_HALF_W * 0.6 < right) {
              const surfY = getPlatformYAt(plat, e.x);
              const tol = wasGrounded ? 0.42 : 0.16;
              if (prevY >= surfY - tol && e.y <= surfY + (wasGrounded ? 0.18 : 0.02)) {
                e.y = surfY;
                e.vy = 0;
                e.grounded = true;
                landedPlat = plat;
                break;
              }
            }
          }
        }
        if (!landedPlat && e.vy !== 0) e.grounded = false;
        if (e.y < 0) {
          e.y = 0;
          e.vy = 0;
          e.grounded = true;
        }
        if (!wasGrounded && e.grounded && e.freezeLevel === 0) {
          if (e.type === 'armored') {
            this.spawnShockwaveRing(e.x, e.y + 0.06, 0x94a3b8, 1.45);
            this.spawnBurst(e.x, e.y + 0.15, 0, 7, 0xfbbf24, 3.6);
          } else if (e.type === 'red') {
            this.spawnBurst(e.x, e.y + 0.12, 0, 4, 0xfde68a, 2.2);
          } else if (e.type === 'pyroDrop') {
            this.spawnBurst(e.x, e.y + 0.12, 0, 6, 0xf97316, 2.8);
          } else if (e.type === 'blue') {
            this.spawnElectricSparks(e.x, e.y + 0.18, 5, 3.0);
          }
        }
      }

      if (landedPlat && !landedPlat.isFloor && e.freezeLevel === 0 && !e.parachuting && !isFlyingBird) {
        const left = landedPlat.x - landedPlat.width * 0.5 + 0.35;
        const right = landedPlat.x + landedPlat.width * 0.5 - 0.35;
        const shouldDescend =
          e.type !== 'blueBird' &&
          ((!hasEnemyAtPlayerHeight && this.player.y < e.y - 0.8) ||
            (e.specialMode === 'monkeyTornado' && this.player.y < e.y - 0.6));
        if (!shouldDescend) {
          if (e.x <= left && e.vx < 0 && (this.player.y >= e.y - 0.5 || Math.random() < 0.65 || e.specialMode === 'ninjaDash' || e.type === 'blueBird')) {
            e.x = left;
            if (e.specialMode === 'ninjaDash') {
              e.specialMode = 'none';
              if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
              e.attackCooldown = 2.0;
            }
            e.vx = baseSpeed;
          } else if (e.x >= right && e.vx > 0 && (this.player.y >= e.y - 0.5 || Math.random() < 0.65 || e.specialMode === 'ninjaDash' || e.type === 'blueBird')) {
            e.x = right;
            if (e.specialMode === 'ninjaDash') {
              e.specialMode = 'none';
              if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
              e.attackCooldown = 2.0;
            }
            e.vx = -baseSpeed;
          }
        }
      }

      let shakeX = 0;
      if (e.freezeLevel === 4 && e.thawTimer < 2.2) {
        shakeX = Math.sin(e.thawTimer * 38) * 0.08;
      } else if (
        e.specialMode === 'monkeyWindup' ||
        e.specialMode === 'quadWindup' ||
        e.specialMode === 'yellowWindup'
      ) {
        shakeX = Math.sin(t * 50) * 0.09;
      }
      e.mesh.position.set(e.x + shakeX, e.y, 0);
      if (!e.parachuting) {
        e.mesh.rotation.z = 0;
      }

      if (e.type === 'quadFire') {
        const qRing = e.bodyVisual.getObjectByName('QuadRing');
        if (qRing) {
          qRing.rotation.z += dt * (e.specialMode === 'quadWindup' ? 14 : e.hp === 1 ? 6.5 : 2.8);
        }
        for (let pIdx = 0; pIdx < e.hpPips.length; pIdx++) {
          const pip = e.hpPips[pIdx];
          if (pip.visible) {
            pip.rotation.y += dt * 4.5;
            pip.position.y = 1.82 + Math.sin(t * 5 + pIdx * 1.5) * 0.06;
          }
        }
      }

      if (e.freezeLevel < 4) {
        const wingL = e.bodyVisual.getObjectByName('WingL');
        const wingR = e.bodyVisual.getObjectByName('WingR');
        if (wingL && wingR) {
          const wingRate = e.type === 'blueBird' ? (isFlyingBird ? 22 : 10) : 11;
          const wingAmp = e.type === 'blueBird' && isFlyingBird ? 0.72 : 0.45;
          const flap = Math.sin(t * wingRate + e.id) * wingAmp * freezeFactor;
          wingL.rotation.z = 0.25 + flap;
          wingR.rotation.z = -0.25 - flap;
        }
        const tail = e.bodyVisual.getObjectByName('Tail');
        if (tail) {
          tail.rotation.z = Math.sin(t * 7 + e.id) * 0.24 * freezeFactor;
        }
        const windRing = e.bodyVisual.getObjectByName('WindRing');
        if (windRing) {
          windRing.rotation.z += dt * (e.specialMode === 'yellowWindup' || e.specialMode === 'yellowFireBreath' ? 14 : 3.2) * freezeFactor;
        }
        const flameCrest = e.bodyVisual.getObjectByName('FlameCrest');
        if (flameCrest) {
          flameCrest.scale.y = 1.0 + Math.sin(t * 14 + e.id) * 0.14;
        }
        const scarfTail = e.bodyVisual.getObjectByName('ScarfTail');
        if (scarfTail) {
          scarfTail.rotation.x = Math.sin(t * 12 + e.id) * 0.22;
        }
      }

      if (e.captureElement === 'electric' && e.freezeLevel > 0) {
        this.updateElectricRig(e, dt, false, null);
      } else if (e.captureElement === 'wind' && e.freezeLevel > 0) {
        this.updateWindRig(e, dt, false);
      } else if (e.auraRing.visible) {
        e.auraRing.rotation.x = t * 5;
        e.auraRing.rotation.y = t * 7;
      }

      if (e.specialMode === 'monkeyTornado' && e.freezeLevel === 0) {
        e.mesh.rotation.y += dt * 22;
        if (e.tornadoMesh) {
          e.tornadoMesh.visible = true;
          const outer = e.tornadoMesh.getObjectByName('TornadoOuter');
          const inner = e.tornadoMesh.getObjectByName('TornadoInner');
          const rib1 = e.tornadoMesh.getObjectByName('TornadoRibbon1');
          const rib2 = e.tornadoMesh.getObjectByName('TornadoRibbon2');
          const dust = e.tornadoMesh.getObjectByName('TornadoDustRing');
          if (outer) outer.rotation.y -= dt * 14;
          if (inner) inner.rotation.y += dt * 22;
          if (rib1) rib1.rotation.y -= dt * 28;
          if (rib2) rib2.rotation.y -= dt * 34;
          if (dust) {
            dust.rotation.z += dt * 18;
            const dScale = 0.92 + Math.sin(t * 24) * 0.16;
            dust.scale.setScalar(dScale);
          }
          const pulse = 0.94 + Math.sin(t * 26) * 0.08;
          e.tornadoMesh.scale.set(pulse, 1.02 + Math.cos(t * 18) * 0.05, pulse);
        }
      } else if (e.freezeLevel < 4) {
        if (e.tornadoMesh) e.tornadoMesh.visible = false;
        const targetRotY = e.facing === 1 ? Math.PI * 0.42 : -Math.PI * 0.42;
        e.mesh.rotation.y = THREE.MathUtils.damp(e.mesh.rotation.y, targetRotY, 14, dt);
        if (e.mixer) {
          e.mixer.update(dt * freezeFactor);
        } else {
          const animSpd = e.specialMode === 'ninjaDash' ? 12.0 : Math.abs(baseSpeed);
          e.walkCycle += dt * animSpd * 2.2 * freezeFactor;
          const swing = Math.sin(e.walkCycle) * 0.35;
          const legL = e.bodyVisual.getObjectByName('LegL');
          const legR = e.bodyVisual.getObjectByName('LegR');
          if (legL) legL.position.z = 0.04 + swing * 0.22;
          if (legR) legR.position.z = 0.04 - swing * 0.22;
        }
      } else {
        if (e.tornadoMesh) e.tornadoMesh.visible = false;
        e.mesh.rotation.y = 0;
      }

      const gY = this.findSurfaceBelow(e.x, e.y);
      e.shadow.position.set(e.x, gY + 0.03, 0);
      const sc = Math.max(0.35, 1 - Math.max(0, e.y - gY) * 0.14);
      e.shadow.scale.set(sc, sc, 1);

      const isGiant = this.player.giantTimer > 0;
      const dx = Math.abs(this.player.x - e.x);
      const dy = Math.abs(this.player.y + 0.6 * this.player.giantScale - (e.y + 0.6));
      const hitW = (e.specialMode === 'monkeyTornado' ? 1.05 : 0.85) + (isGiant ? 0.68 : 0);
      const hitH = (e.specialMode === 'monkeyTornado' ? 1.25 : 0.95) + (isGiant ? 0.78 : 0);
      if (dx < hitW && dy < hitH) {
        if (isGiant) {
          if (e.type === 'quadFire') {
            // Al enemigo secundario de 2 vidas solo se le daña lanzándole un enemigo congelado
            const pushDir: 1 | -1 = e.x >= this.player.x ? 1 : -1;
            e.vx = pushDir * 5.2;
            e.vy = Math.max(e.vy, 5.5);
            e.grounded = false;
            if (e.hitCooldown <= 0) {
              e.hitCooldown = 0.35;
              this.spawnBurst(e.x, e.y + 0.75, 0, 10, 0xf97316, 4.4);
            }
            continue;
          }
          // Poción Verde Aqua: al ser Gigante derrota a cualquier enemigo al tocarlo (excepto jefes)
          if (e.state === 'patrol' || e.state === 'frozen') {
            this.addScore(600);
            this.spawnBurst(e.x, e.y + 0.75, 0, 20, 0x2dd4bf, 6.2);
            this.audio.bossHit();
            this.killEnemy(e);
            continue;
          }
        } else if (e.freezeLevel === 0 && this.player.invincibleTimer <= 0) {
          this.damagePlayer();
        }
      }
    }
  }

  private launchCapturedSphere(e: EnemyState, dir: 1 | -1, inheritedLaunchId?: number): void {
    e.state = 'rolling';
    e.specialMode = 'none';
    e.specialTimer = 0;
    if (e.tornadoMesh) e.tornadoMesh.visible = false;
    if (e.flameBreathGroup) e.flameBreathGroup.visible = false;
    if (e.ninjaSlashGroup) e.ninjaSlashGroup.visible = false;
    if (e.quadRuneGroup) e.quadRuneGroup.visible = false;
    e.rollBounces = 0;
    e.rollAge = 0;
    e.comboKills = 0;
    if (inheritedLaunchId !== undefined) {
      e.launchId = inheritedLaunchId;
    } else {
      this.currentLaunchId += 1;
      e.launchId = this.currentLaunchId;
      this.launchKillCounts.set(e.launchId, 0);
    }
    const el = e.captureElement;

    if (el === 'wind') {
      const upwardBias = 0.45 + Math.random() * 0.75;
      const speed = 23.2;
      const len = Math.hypot(dir, upwardBias);
      e.vx = (dir / len) * speed;
      e.vy = (upwardBias / len) * speed;
      e.auraRing.visible = false;
      const wRig = this.ensureWindRig(e);
      wRig.trailPoints = [{ x: e.x, y: e.y }];
      wRig.trailMesh.visible = true;
      this.spawnWindGusts(e.x, e.y + 0.7, 16, 6.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (el === 'water') {
      // AGUA: ola torrencial veloz que fluye por bloques, rampas y cae en cascada en los bordes
      e.waterCascadePlunge = false;
      e.vx = dir * 17.8;
      e.vy = 0;
      e.auraRing.visible = false;
      this.createWaterStreamTrail(e);
      this.spawnWaterSplash(e.x, e.y + 0.55, 16, 5.8, true);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (el === 'electric') {
      e.electricRadiusScale = 1.05;
      e.vx = dir * 15.8;
      e.vy = 1.6;
      e.auraRing.visible = false;
      const rig = this.ensureElectricRig(e);
      rig.trailPoints = [{ x: e.x, y: e.y }];
      rig.trailMesh.visible = true;
      this.spawnElectricSparks(e.x, e.y + 0.6, 16, 5.8);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else {
      e.vx = dir * ROLL_SPEED;
      e.vy = 2.4;
      this.spawnBurst(e.x, e.y + 0.6, 0, 10, 0xffffff, 4.0);
    }

    this.audio.kick(el);
  }

  private ensureElectricRig(e: EnemyState): ElectricRig {
    const existing = this.electricRigs.get(e.id);
    if (existing) return existing;

    const MAX_SEGS = 140;
    const arcPositions = new Float32Array(MAX_SEGS * 2 * 3);
    const arcColors = new Float32Array(MAX_SEGS * 2 * 3);
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    arcGeo.setAttribute('color', new THREE.BufferAttribute(arcColors, 3));
    arcGeo.setDrawRange(0, 0);

    const arcMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcLines = new THREE.LineSegments(arcGeo, arcMat);
    arcLines.frustumCulled = false;
    this.fxGroup.add(arcLines);

    const MAX_PTS = 24;
    const trailPositions = new Float32Array(MAX_PTS * 3 * 3);
    const trailUvs = new Float32Array(MAX_PTS * 3 * 2);
    const indices: number[] = [];
    for (let i = 0; i < MAX_PTS - 1; i++) {
      const a = i * 3;
      const b = (i + 1) * 3;
      indices.push(a + 0, a + 1, b + 0);
      indices.push(a + 1, b + 1, b + 0);
      indices.push(a + 1, a + 2, b + 1);
      indices.push(a + 2, b + 2, b + 1);
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2));
    trailGeo.setIndex(indices);
    trailGeo.setDrawRange(0, 0);

    const trailMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.clock.elapsedTime },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float zig = sin(vUv.x * 38.0 - uTime * 34.0) * 0.22 + cos(vUv.x * 64.0 + uTime * 42.0) * 0.14;
          float lineDist = abs((vUv.y - 0.5) * 1.4 - zig * 0.35);
          float bolt = smoothstep(0.24, 0.02, lineDist);
          float coreGlow = smoothstep(0.0, 0.85, vUv.y) * 0.55;
          float tailFade = smoothstep(1.0, 0.05, vUv.x);
          vec3 blueArc = vec3(0.22, 0.65, 1.0);
          vec3 goldArc = vec3(1.0, 0.86, 0.16);
          vec3 hotWhite = vec3(1.0, 0.99, 0.92);
          float pulse = sin(vUv.x * 20.0 - uTime * 28.0) * 0.5 + 0.5;
          vec3 col = mix(blueArc, goldArc, pulse);
          col = mix(col, hotWhite, bolt);
          float alpha = tailFade * (coreGlow + bolt * 0.82);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    this.fxGroup.add(trailMesh);

    const rig: ElectricRig = {
      arcLines,
      arcGeo,
      arcPositions,
      arcColors,
      arcMat,
      trailPoints: [],
      trailMesh,
      trailGeo,
      trailPositions,
      trailUvs,
      trailMat,
      jitterTimer: 0,
    };
    this.electricRigs.set(e.id, rig);
    return rig;
  }

  private updateElectricRig(
    e: EnemyState,
    dt: number,
    isRolling: boolean,
    magnetTargets: Array<{ x: number; y: number }> | null
  ): void {
    const rig = this.ensureElectricRig(e);
    const t = this.clock.elapsedTime;
    const scale = isRolling ? e.electricRadiusScale : 0.72 + e.freezeLevel * 0.11;
    const cx = e.x;
    const cy = e.y + (isRolling ? SNOWBALL_RADIUS * scale : 0.68);

    // 1. Actualizar rastro de resplandor eléctrico cuando se arrastra/rueda
    if (isRolling) {
      rig.trailMesh.visible = true;
      rig.trailMat.uniforms.uTime.value = t;
      const head = rig.trailPoints[0];
      const dist = head ? Math.hypot(e.x - head.x, e.y - head.y) : 999;
      if (dist >= 0.22) {
        rig.trailPoints.unshift({ x: e.x, y: e.y });
        if (rig.trailPoints.length > 24) rig.trailPoints.pop();
      } else if (head) {
        head.x = e.x;
        head.y = e.y;
      }

      const pts = rig.trailPoints;
      const count = pts.length;
      if (count >= 2) {
        for (let i = 0; i < count; i++) {
          const p = pts[i];
          const tNorm = i / (count - 1);
          const halfZ = (1 - tNorm * 0.65) * 0.72 * scale;
          const crestH = (1 - tNorm * 0.65) * 0.68 * scale;

          const base = i * 9;
          rig.trailPositions[base + 0] = p.x;
          rig.trailPositions[base + 1] = p.y + 0.05;
          rig.trailPositions[base + 2] = halfZ;

          rig.trailPositions[base + 3] = p.x;
          rig.trailPositions[base + 4] = p.y + crestH;
          rig.trailPositions[base + 5] = 0;

          rig.trailPositions[base + 6] = p.x;
          rig.trailPositions[base + 7] = p.y + 0.05;
          rig.trailPositions[base + 8] = -halfZ;

          const uvBase = i * 6;
          rig.trailUvs[uvBase + 0] = tNorm;
          rig.trailUvs[uvBase + 1] = 0;
          rig.trailUvs[uvBase + 2] = tNorm;
          rig.trailUvs[uvBase + 3] = 1;
          rig.trailUvs[uvBase + 4] = tNorm;
          rig.trailUvs[uvBase + 5] = 0;
        }
        (rig.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (rig.trailGeo.attributes.uv as THREE.BufferAttribute).needsUpdate = true;
        rig.trailGeo.setDrawRange(0, (count - 1) * 12);
      } else {
        rig.trailGeo.setDrawRange(0, 0);
      }
    } else {
      rig.trailMesh.visible = false;
    }

    // 2. Regenerar líneas eléctricas quebradas (arcos alrededor, rastro y arcos de imán)
    rig.jitterTimer -= dt;
    if (rig.jitterTimer > 0) return;
    rig.jitterTimer = 0.032;

    let segIdx = 0;
    const maxSegs = rig.arcPositions.length / 6;
    const pushSeg = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      r: number,
      g: number,
      b: number
    ) => {
      if (segIdx >= maxSegs) return;
      const p = segIdx * 6;
      rig.arcPositions[p + 0] = x1;
      rig.arcPositions[p + 1] = y1;
      rig.arcPositions[p + 2] = z1;
      rig.arcPositions[p + 3] = x2;
      rig.arcPositions[p + 4] = y2;
      rig.arcPositions[p + 5] = z2;

      rig.arcColors[p + 0] = r;
      rig.arcColors[p + 1] = g;
      rig.arcColors[p + 2] = b;
      rig.arcColors[p + 3] = r;
      rig.arcColors[p + 4] = g;
      rig.arcColors[p + 5] = b;
      segIdx++;
    };

    const drawJaggedBolt = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      steps: number,
      jitter: number,
      hotCore: boolean
    ) => {
      let px = ax;
      let py = ay;
      let pz = az;
      const r = hotCore ? 1.0 : 0.4;
      const g = hotCore ? 0.96 : 0.92;
      const b = hotCore ? 0.65 : 1.0;

      for (let s = 1; s <= steps; s++) {
        const f = s / steps;
        const env = s < steps ? Math.sin(f * Math.PI) : 0;
        const nx = ax + (bx - ax) * f + (Math.random() - 0.5) * jitter * env;
        const ny = ay + (by - ay) * f + (Math.random() - 0.5) * jitter * env;
        const nz = az + (bz - az) * f + (Math.random() - 0.5) * jitter * 0.7 * env;
        pushSeg(px, py, pz, nx, ny, nz, r, g, b);
        px = nx;
        py = ny;
        pz = nz;
      }
    };

    // Rayos 3D orbitando alrededor del núcleo eléctrico (en vez del círculo simple)
    const numCageBolts = isRolling ? 7 : 3 + e.freezeLevel;
    const baseR = (isRolling ? SNOWBALL_RADIUS * 1.2 : 0.72) * scale;
    for (let bIdx = 0; bIdx < numCageBolts; bIdx++) {
      const theta0 = Math.random() * Math.PI * 2;
      const phi0 = (Math.random() - 0.5) * 1.8;
      const span = 1.15 + Math.random() * 0.9;
      const theta1 = theta0 + span;
      const phi1 = phi0 + (Math.random() - 0.5) * 1.1;

      const x0 = cx + Math.cos(theta0) * Math.cos(phi0) * baseR;
      const y0 = cy + Math.sin(theta0) * baseR;
      const z0 = Math.sin(phi0) * baseR * 0.75;

      const x1 = cx + Math.cos(theta1) * Math.cos(phi1) * baseR;
      const y1 = cy + Math.sin(theta1) * baseR;
      const z1 = Math.sin(phi1) * baseR * 0.75;

      drawJaggedBolt(x0, y0, z0, x1, y1, z1, 5, 0.42 * scale, bIdx % 2 === 0);
    }

    if (isRolling) {
      // Líneas eléctricas chisporroteando por el rastro que deja al arrastrarse
      const pts = rig.trailPoints;
      if (pts.length >= 2) {
        const limit = Math.min(pts.length - 1, 14);
        for (let k = 0; k < 2; k++) {
          let px = pts[0].x;
          let py = pts[0].y + 0.25 * scale;
          let pz = (k === 0 ? 0.22 : -0.22) * scale;
          for (let i = 1; i <= limit; i++) {
            const np = pts[i];
            const nx = np.x + (Math.random() - 0.5) * 0.24;
            const ny = np.y + (0.12 + Math.random() * 0.45) * scale;
            const nz = (Math.random() - 0.5) * 0.55 * scale;
            pushSeg(px, py, pz, nx, ny, nz, k === 0 ? 1.0 : 0.45, k === 0 ? 0.94 : 0.92, k === 0 ? 0.55 : 1.0);
            px = nx;
            py = ny;
            pz = nz;
          }
        }
      }

      // Rayos magnéticos jalando a enemigos cercanos como imán
      if (magnetTargets) {
        for (let m = 0; m < magnetTargets.length; m++) {
          const mt = magnetTargets[m];
          drawJaggedBolt(cx, cy, 0, mt.x, mt.y + 0.62, 0, 5, 0.55, true);
          drawJaggedBolt(cx, cy, 0.12, mt.x, mt.y + 0.62, -0.12, 4, 0.42, false);
        }
      }

      // Rayos conectando con enemigos capturados que orbitan juntos
      for (const attached of this.enemies) {
        if (attached.state === 'capturedByChain' && attached.chainLeaderId === e.id) {
          drawJaggedBolt(cx, cy, 0, attached.x, attached.y + 0.55, 0, 4, 0.38, true);
        }
      }
    }

    (rig.arcGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (rig.arcGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    rig.arcGeo.setDrawRange(0, segIdx * 2);
  }

  private disposeElectricRig(enemyId: number): void {
    const rig = this.electricRigs.get(enemyId);
    if (!rig) return;
    this.fxGroup.remove(rig.arcLines);
    this.fxGroup.remove(rig.trailMesh);
    rig.arcGeo.dispose();
    rig.arcMat.dispose();
    rig.trailGeo.dispose();
    rig.trailMat.dispose();
    this.electricRigs.delete(enemyId);
  }

  private ensureWindRig(e: EnemyState): WindVortexRig {
    const existing = this.windRigs.get(e.id);
    if (existing) return existing;

    const funnelGeo = new THREE.CylinderGeometry(1.18, 0.24, 1.95, 24, 8, true);
    const funnelMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.clock.elapsedTime },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float h = uv.y;
          float sway = sin(h * 6.5 - uTime * 16.0) * 0.11 * uIntensity;
          float swirl = h * 5.2 - uTime * (12.0 + 6.0 * uIntensity);
          float c = cos(swirl * 0.22);
          float s = sin(swirl * 0.22);
          pos.xz = mat2(c, -s, s, c) * pos.xz;
          pos.x += sway;
          pos.z += cos(h * 6.5 - uTime * 14.0) * 0.08 * uIntensity;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        void main() {
          float spin = vUv.x * 18.8495 + vUv.y * 14.0 - uTime * (16.0 + 8.0 * uIntensity);
          float ribbonA = smoothstep(0.15, 0.92, sin(spin) * 0.5 + 0.5);
          float ribbonB = smoothstep(0.35, 0.96, cos(vUv.x * 12.566 - vUv.y * 10.0 - uTime * 21.0) * 0.5 + 0.5);
          float edgeFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          vec3 deepEmerald = vec3(0.04, 0.62, 0.46);
          vec3 brightMint = vec3(0.45, 0.98, 0.80);
          vec3 windWhite = vec3(0.94, 1.0, 0.98);
          vec3 col = mix(deepEmerald, brightMint, ribbonA);
          col = mix(col, windWhite, ribbonB * 0.78);
          float alpha = edgeFade * (0.16 + ribbonA * 0.36 + ribbonB * 0.28) * (0.65 + 0.35 * uIntensity);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const funnelMesh = new THREE.Mesh(funnelGeo, funnelMat);
    funnelMesh.frustumCulled = false;
    this.fxGroup.add(funnelMesh);

    const MAX_SEGS = 96;
    const helixPositions = new Float32Array(MAX_SEGS * 2 * 3);
    const helixColors = new Float32Array(MAX_SEGS * 2 * 3);
    const helixGeo = new THREE.BufferGeometry();
    helixGeo.setAttribute('position', new THREE.BufferAttribute(helixPositions, 3));
    helixGeo.setAttribute('color', new THREE.BufferAttribute(helixColors, 3));
    helixGeo.setDrawRange(0, 0);

    const helixMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const helixLines = new THREE.LineSegments(helixGeo, helixMat);
    helixLines.frustumCulled = false;
    this.fxGroup.add(helixLines);

    const MAX_PTS = 22;
    const trailPositions = new Float32Array(MAX_PTS * 3 * 3);
    const trailUvs = new Float32Array(MAX_PTS * 3 * 2);
    const indices: number[] = [];
    for (let i = 0; i < MAX_PTS - 1; i++) {
      const a = i * 3;
      const b = (i + 1) * 3;
      indices.push(a + 0, a + 1, b + 0);
      indices.push(a + 1, b + 1, b + 0);
      indices.push(a + 1, a + 2, b + 1);
      indices.push(a + 2, b + 2, b + 1);
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2));
    trailGeo.setIndex(indices);
    trailGeo.setDrawRange(0, 0);

    const trailMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.clock.elapsedTime },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float spiral = sin(vUv.x * 26.0 - uTime * 28.0 + vUv.y * 8.0) * 0.5 + 0.5;
          float streak = smoothstep(0.18, 0.02, abs((vUv.y - 0.5) - (spiral - 0.5) * 0.45));
          float tailFade = smoothstep(1.0, 0.05, vUv.x);
          vec3 mintCol = vec3(0.32, 0.94, 0.74);
          vec3 whiteCol = vec3(0.95, 1.0, 0.98);
          vec3 col = mix(mintCol, whiteCol, streak);
          float alpha = tailFade * (0.28 * vUv.y + streak * 0.65);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    this.fxGroup.add(trailMesh);

    const rig: WindVortexRig = {
      funnelMesh,
      funnelGeo,
      funnelMat,
      helixLines,
      helixGeo,
      helixPositions,
      helixColors,
      helixMat,
      trailPoints: [],
      trailMesh,
      trailGeo,
      trailPositions,
      trailUvs,
      trailMat,
    };
    this.windRigs.set(e.id, rig);
    return rig;
  }

  private updateWindRig(e: EnemyState, _dt: number, isRolling: boolean): void {
    const rig = this.ensureWindRig(e);
    const t = this.clock.elapsedTime;
    const scale = isRolling ? 1.15 : 0.45 + e.freezeLevel * 0.14;
    const baseY = e.y + (isRolling ? 0.82 : 0.72);

    rig.funnelMesh.position.set(e.x, baseY, 0);
    rig.funnelMesh.scale.set(scale, scale * (isRolling ? 1.08 : 0.78), scale);
    rig.funnelMesh.rotation.y = t * (isRolling ? 16 : 9);
    rig.funnelMesh.rotation.z = isRolling ? Math.sin(t * 14) * 0.12 - (e.vx / 23) * 0.18 : Math.sin(t * 7) * 0.06;
    rig.funnelMat.uniforms.uTime.value = t;
    rig.funnelMat.uniforms.uIntensity.value = isRolling ? 1.25 : 0.4 + e.freezeLevel * 0.15;

    // Estela aerodinámica en remolino cuando sale disparado
    if (isRolling) {
      rig.trailMesh.visible = true;
      rig.trailMat.uniforms.uTime.value = t;
      const head = rig.trailPoints[0];
      const dist = head ? Math.hypot(e.x - head.x, e.y - head.y) : 999;
      if (dist >= 0.24) {
        rig.trailPoints.unshift({ x: e.x, y: e.y + 0.65 });
        if (rig.trailPoints.length > 22) rig.trailPoints.pop();
      } else if (head) {
        head.x = e.x;
        head.y = e.y + 0.65;
      }

      const pts = rig.trailPoints;
      const count = pts.length;
      if (count >= 2) {
        for (let i = 0; i < count; i++) {
          const p = pts[i];
          const tNorm = i / (count - 1);
          const swirlY = Math.sin(t * 24 - i * 0.9) * 0.22 * (1 - tNorm * 0.5);
          const halfZ = (1 - tNorm * 0.65) * 0.85;
          const crestH = (1 - tNorm * 0.65) * 0.78;

          const base = i * 9;
          rig.trailPositions[base + 0] = p.x;
          rig.trailPositions[base + 1] = p.y - 0.18 + swirlY;
          rig.trailPositions[base + 2] = halfZ;

          rig.trailPositions[base + 3] = p.x;
          rig.trailPositions[base + 4] = p.y + crestH + swirlY;
          rig.trailPositions[base + 5] = 0;

          rig.trailPositions[base + 6] = p.x;
          rig.trailPositions[base + 7] = p.y - 0.18 + swirlY;
          rig.trailPositions[base + 8] = -halfZ;

          const uvBase = i * 6;
          rig.trailUvs[uvBase + 0] = tNorm;
          rig.trailUvs[uvBase + 1] = 0;
          rig.trailUvs[uvBase + 2] = tNorm;
          rig.trailUvs[uvBase + 3] = 1;
          rig.trailUvs[uvBase + 4] = tNorm;
          rig.trailUvs[uvBase + 5] = 0;
        }
        (rig.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (rig.trailGeo.attributes.uv as THREE.BufferAttribute).needsUpdate = true;
        rig.trailGeo.setDrawRange(0, (count - 1) * 12);
      } else {
        rig.trailGeo.setDrawRange(0, 0);
      }
    } else {
      rig.trailMesh.visible = false;
    }

    // Hélices 3D de aire girando alrededor del remolino
    let segIdx = 0;
    const maxSegs = rig.helixPositions.length / 6;
    const numStreams = isRolling ? 4 : Math.max(2, e.freezeLevel);
    const stepsPerStream = 12;

    for (let s = 0; s < numStreams; s++) {
      const phase = (s / numStreams) * Math.PI * 2 + t * (isRolling ? 18 : 10);
      let px = 0;
      let py = 0;
      let pz = 0;
      const isWhite = s % 2 === 0;
      const cr = isWhite ? 0.92 : 0.36;
      const cg = isWhite ? 1.0 : 0.96;
      const cb = isWhite ? 0.98 : 0.78;

      for (let k = 0; k <= stepsPerStream; k++) {
        const f = k / stepsPerStream;
        const r = (0.3 + f * 1.05) * scale;
        const ang = phase + f * Math.PI * 3.1;
        const nx = e.x + Math.cos(ang) * r;
        const ny = baseY + (f - 0.45) * 1.85 * scale;
        const nz = Math.sin(ang) * r;

        if (k > 0 && segIdx < maxSegs) {
          const p = segIdx * 6;
          rig.helixPositions[p + 0] = px;
          rig.helixPositions[p + 1] = py;
          rig.helixPositions[p + 2] = pz;
          rig.helixPositions[p + 3] = nx;
          rig.helixPositions[p + 4] = ny;
          rig.helixPositions[p + 5] = nz;

          rig.helixColors[p + 0] = cr;
          rig.helixColors[p + 1] = cg;
          rig.helixColors[p + 2] = cb;
          rig.helixColors[p + 3] = cr;
          rig.helixColors[p + 4] = cg;
          rig.helixColors[p + 5] = cb;
          segIdx++;
        }
        px = nx;
        py = ny;
        pz = nz;
      }
    }

    (rig.helixGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (rig.helixGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    rig.helixGeo.setDrawRange(0, segIdx * 2);
  }

  private disposeWindRig(enemyId: number): void {
    const rig = this.windRigs.get(enemyId);
    if (!rig) return;
    this.fxGroup.remove(rig.funnelMesh);
    this.fxGroup.remove(rig.helixLines);
    this.fxGroup.remove(rig.trailMesh);
    rig.funnelGeo.dispose();
    rig.funnelMat.dispose();
    rig.helixGeo.dispose();
    rig.helixMat.dispose();
    rig.trailGeo.dispose();
    rig.trailMat.dispose();
    this.windRigs.delete(enemyId);
  }

  private createWaterStreamTrail(e: EnemyState): void {
    this.disposeWaterTrail(e.id);
    const MAX_PTS = 24;
    const positions = new Float32Array(MAX_PTS * 3 * 3);
    const uvs = new Float32Array(MAX_PTS * 3 * 2);
    const indices: number[] = [];

    for (let i = 0; i < MAX_PTS - 1; i++) {
      const a = i * 3;
      const b = (i + 1) * 3;
      indices.push(a + 0, a + 1, b + 0);
      indices.push(a + 1, b + 1, b + 0);
      indices.push(a + 1, a + 2, b + 1);
      indices.push(a + 2, b + 2, b + 1);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.setDrawRange(0, 0);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.clock.elapsedTime },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          if (uv.y > 0.5) {
            pos.y += sin(uv.x * 8.0 + uTime * 16.0) * 0.06;
          }
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float flow = sin(vUv.x * 16.0 - uTime * 18.0) * 0.5 + 0.5;
          float ripple = cos(vUv.x * 26.0 - uTime * 24.0 + vUv.y * 5.0) * 0.5 + 0.5;
          vec3 deepCol = vec3(0.03, 0.48, 0.88);
          vec3 brightCol = vec3(0.28, 0.88, 1.0);
          vec3 foamCol = vec3(0.92, 0.99, 1.0);
          vec3 col = mix(deepCol, brightCol, flow * 0.75 + 0.25);
          float crestFoam = smoothstep(0.58, 0.98, vUv.y) * (0.45 + ripple * 0.55);
          col = mix(col, foamCol, crestFoam * 0.85);
          float tailFade = smoothstep(1.0, 0.08, vUv.x);
          float edgeAlpha = mix(0.55, 0.92, vUv.y);
          gl_FragColor = vec4(col, tailFade * edgeAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    this.fxGroup.add(mesh);

    this.waterTrails.set(e.id, {
      points: [{ x: e.x, y: e.y, vx: e.vx, vy: e.vy }],
      mesh,
      geometry,
      positions,
      uvs,
      material,
    });
  }

  private updateWaterStreamTrail(e: EnemyState): void {
    const trail = this.waterTrails.get(e.id);
    if (!trail) return;

    const head = trail.points[0];
    const dist = head ? Math.hypot(e.x - head.x, e.y - head.y) : 999;
    if (dist >= 0.22) {
      trail.points.unshift({ x: e.x, y: e.y, vx: e.vx, vy: e.vy });
      if (trail.points.length > 24) trail.points.pop();
    } else if (head) {
      head.x = e.x;
      head.y = e.y;
      head.vx = e.vx;
      head.vy = e.vy;
    }

    const pts = trail.points;
    const count = pts.length;
    if (count < 2) {
      trail.geometry.setDrawRange(0, 0);
      return;
    }

    const t = this.clock.elapsedTime;
    trail.material.uniforms.uTime.value = t;

    for (let i = 0; i < count; i++) {
      const p = pts[i];
      const tNorm = i / (count - 1);
      const waveH = (1 - Math.pow(tNorm, 0.72)) * 0.95 + Math.sin(t * 20 - i * 0.85) * 0.06;
      const halfZ = (1 - tNorm * 0.68) * 0.64;

      const isFalling = Math.abs(p.vy) > Math.abs(p.vx) * 0.72;
      const backDir = -Math.sign(p.vx || 1);
      const crestX = isFalling ? p.x + backDir * 0.28 * (1 - tNorm * 0.5) : p.x;
      const crestY = isFalling ? p.y + 0.42 : p.y + Math.max(0.12, waveH);

      const base = i * 9;
      // Vértice frontal (z = +halfZ)
      trail.positions[base + 0] = p.x;
      trail.positions[base + 1] = p.y + 0.04;
      trail.positions[base + 2] = halfZ;

      // Cresta superior del agua (z = 0)
      trail.positions[base + 3] = crestX;
      trail.positions[base + 4] = crestY;
      trail.positions[base + 5] = 0;

      // Vértice trasero (z = -halfZ)
      trail.positions[base + 6] = p.x;
      trail.positions[base + 7] = p.y + 0.04;
      trail.positions[base + 8] = -halfZ;

      const uvBase = i * 6;
      trail.uvs[uvBase + 0] = tNorm;
      trail.uvs[uvBase + 1] = 0;
      trail.uvs[uvBase + 2] = tNorm;
      trail.uvs[uvBase + 3] = 1;
      trail.uvs[uvBase + 4] = tNorm;
      trail.uvs[uvBase + 5] = 0;
    }

    (trail.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (trail.geometry.attributes.uv as THREE.BufferAttribute).needsUpdate = true;
    trail.geometry.setDrawRange(0, (count - 1) * 12);
  }

  private disposeWaterTrail(enemyId: number): void {
    const trail = this.waterTrails.get(enemyId);
    if (!trail) return;
    this.fxGroup.remove(trail.mesh);
    trail.geometry.dispose();
    trail.material.dispose();
    this.waterTrails.delete(enemyId);
  }

  private updateRollingElementSphere(e: EnemyState, dt: number): void {
    e.rollAge += dt;
    const el = e.captureElement;
    const prevY = e.y;
    let waterSupported = false;
    let waterSlope = 0;

    if (el === 'wind') {
      // ======================================================================
      // AERO (VIENTO): REMOLINO SIN GRAVEDAD QUE SUCCIONA Y REBOTA EN TODAS DIRECCIONES
      // ======================================================================
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.x < -ARENA_HALF_W + SNOWBALL_RADIUS) {
        e.x = -ARENA_HALF_W + SNOWBALL_RADIUS;
        e.vx = Math.abs(e.vx);
        e.vy += (Math.random() - 0.3) * 5.5;
        e.rollBounces++;
        this.spawnWindGusts(e.x, e.y + SNOWBALL_RADIUS, 10, 4.8);
      } else if (e.x > ARENA_HALF_W - SNOWBALL_RADIUS) {
        e.x = ARENA_HALF_W - SNOWBALL_RADIUS;
        e.vx = -Math.abs(e.vx);
        e.vy += (Math.random() - 0.3) * 5.5;
        e.rollBounces++;
        this.spawnWindGusts(e.x, e.y + SNOWBALL_RADIUS, 10, 4.8);
      }

      const lvlCeilingY = LEVELS[this.levelIndex]?.towerCeilingY ?? ARENA_CEILING_Y;
      const lvlMinFloorY = LEVELS[this.levelIndex]?.isTowerClimb ? Math.max(0, this.towerScrollY + 0.15) : 0;
      if (e.y > lvlCeilingY - SNOWBALL_RADIUS) {
        e.y = lvlCeilingY - SNOWBALL_RADIUS;
        e.vy = -Math.abs(e.vy);
        e.vx += (Math.random() - 0.5) * 6.5;
        e.rollBounces++;
        this.spawnWindGusts(e.x, e.y + SNOWBALL_RADIUS, 10, 4.8);
      } else if (e.y < lvlMinFloorY) {
        e.y = lvlMinFloorY;
        e.vy = Math.abs(e.vy);
        e.vx += (Math.random() - 0.5) * 6.5;
        e.rollBounces++;
        this.spawnWindGusts(e.x, e.y + SNOWBALL_RADIUS, 10, 4.8);
      }

      const curLen = Math.max(0.1, Math.hypot(e.vx, e.vy));
      e.vx = (e.vx / curLen) * 23.5;
      e.vy = (e.vy / curLen) * 23.5;

      // Succión en espiral del remolino hacia enemigos cercanos
      for (const near of this.enemies) {
        if (
          near.id === e.id ||
          near.state === 'dead' ||
          near.state === 'rolling' ||
          near.state === 'capturedByChain' ||
          near.state === 'draggedByWater'
        ) {
          continue;
        }
        const dx = e.x - near.x;
        const dy = e.y - near.y;
        const dist = Math.hypot(dx, dy);
        if (dist < WIND_SUCTION_RADIUS && dist > 0.08) {
          const factor = 1 - dist / WIND_SUCTION_RADIUS;
          const pull = 10.5 * factor + 3.2;
          const swirl = 7.5 * factor;
          const nx = dx / dist;
          const ny = dy / dist;
          near.x += (nx * pull - ny * swirl) * dt;
          near.y += (ny * pull + nx * swirl) * dt;
          near.mesh.position.set(near.x, near.y, 0);
          if (Math.random() < 0.28) {
            this.spawnWindGusts(near.x, near.y + 0.6, 1, 3.0);
          }
        }
      }

      if (Math.random() < 0.72) {
        this.spawnWindGusts(e.x, e.y + 0.75, 2, 4.2);
      }
      this.updateWindRig(e, dt, true);
    } else if (el === 'water') {
      // ======================================================================
      // AQUA (AGUA): FLUYE POR LOS BLOQUES DE PISO/RAMPAS Y CAE EN CASCADA EN LOS BORDES
      // ======================================================================
      e.vy = Math.max(-24.0, e.vy - 52.0 * dt);
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.x < -ARENA_HALF_W + SNOWBALL_RADIUS * 0.9) {
        e.x = -ARENA_HALF_W + SNOWBALL_RADIUS * 0.9;
        e.vx = 17.8;
        e.rollBounces++;
        this.spawnWaterSplash(e.x, e.y + 0.5, 14, 5.4, true);
      } else if (e.x > ARENA_HALF_W - SNOWBALL_RADIUS * 0.9) {
        e.x = ARENA_HALF_W - SNOWBALL_RADIUS * 0.9;
        e.vx = -17.8;
        e.rollBounces++;
        this.spawnWaterSplash(e.x, e.y + 0.5, 14, 5.4, true);
      }

      if (e.vy <= 0.8) {
        for (const plat of this.currentPlatforms) {
          const left = plat.x - plat.width * 0.5;
          const right = plat.x + plat.width * 0.5;
          if (e.x + 0.22 >= left && e.x - 0.22 <= right) {
            const surfY = getPlatformYAt(plat, e.x);
            if (prevY >= surfY - 0.36 && e.y <= surfY + 0.18) {
              e.y = surfY;
              e.vy = 0;
              waterSupported = true;
              waterSlope = getPlatformSlope(plat);

              if (e.waterCascadePlunge) {
                e.waterCascadePlunge = false;
                this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
                this.spawnWaterSplash(e.x, surfY + 0.22, 14, 5.4, true);
                e.vx = Math.sign(e.vx || 1) * 17.8;
              }

              if (Math.abs(waterSlope) > 0.02) {
                e.vx += -waterSlope * 32 * dt;
              }
              const dirSign = Math.sign(e.vx || 1);
              e.vx = dirSign * THREE.MathUtils.clamp(Math.abs(e.vx), 15.0, 23.0);
              break;
            }
          }
        }
      }

      if (!waterSupported && e.y <= 0) {
        e.y = 0;
        e.vy = 0;
        waterSupported = true;
        if (e.waterCascadePlunge) {
          e.waterCascadePlunge = false;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.2);
          this.spawnWaterSplash(e.x, 0.25, 16, 5.8, true);
          e.vx = Math.sign(e.vx || 1) * 17.8;
        }
      }

      if (!waterSupported) {
        // Salió del borde del bloque: cae en cascada veloz buscando el bloque inferior
        if (!e.waterCascadePlunge) {
          e.waterCascadePlunge = true;
          e.vx = Math.sign(e.vx || 1) * 10.4;
          e.vy = Math.min(e.vy, -3.6);
          this.spawnWaterSplash(e.x, e.y + 0.25, 7, 4.0, true);
        }
      }

      if (Math.random() < 0.72) {
        this.spawnWaterSplash(e.x - Math.sign(e.vx || 1) * 0.3, e.y + 0.45, 2, 3.2, Math.random() < 0.45);
      }
      this.updateWaterStreamTrail(e);
    } else {
      // ======================================================================
      // NIEVE Y ELÉCTRICO (RODAR SOBRE PLATAFORMAS Y RAMPAS + IMÁN ELÉCTRICO)
      // ======================================================================
      e.vy += GRAVITY * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (el === 'electric') {
        if (Math.random() < 0.55) {
          this.spawnElectricSparks(e.x, e.y + 0.7 * e.electricRadiusScale, 2, 3.8);
        }
        // CAMPO MAGNÉTICO ELÉCTRICO: jala como imán a enemigos cercanos en un radio amplio!
        const magnetRange = ELECTRIC_MAGNET_RADIUS * (0.85 + e.electricRadiusScale * 0.35);
        const magnetTargets: Array<{ x: number; y: number }> = [];
        for (const near of this.enemies) {
          if (
            near.id === e.id ||
            near.state === 'dead' ||
            near.state === 'rolling' ||
            near.state === 'capturedByChain' ||
            near.state === 'draggedByWater'
          ) {
            continue;
          }
          const dx = e.x - near.x;
          const dy = e.y - near.y;
          const dist = Math.hypot(dx, dy);
          if (dist < magnetRange && dist > 0.05) {
            const pull = 12.5 * (1 - dist / magnetRange) + 4.5;
            near.x += (dx / dist) * pull * dt;
            near.y += (dy / dist) * pull * dt;
            near.mesh.position.set(near.x, near.y, 0);
            magnetTargets.push({ x: near.x, y: near.y });
            if (Math.random() < 0.3) {
              this.spawnElectricSparks(near.x, near.y + 0.6, 1, 2.8);
            }
          }
        }
        this.updateElectricRig(e, dt, true, magnetTargets);
      }

      const baseSpd = el === 'electric' ? 15.8 : ROLL_SPEED;
      if (e.x < -ARENA_HALF_W + SNOWBALL_RADIUS * e.electricRadiusScale) {
        e.x = -ARENA_HALF_W + SNOWBALL_RADIUS * e.electricRadiusScale;
        e.vx = baseSpd;
        e.rollBounces++;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
        if (el === 'electric') {
          this.spawnElectricSparks(e.x, e.y + SNOWBALL_RADIUS, 10, 4.4);
        } else {
          this.spawnBurst(e.x, e.y + SNOWBALL_RADIUS, 0, 8, 0xe0f2fe, 3.5);
        }
      } else if (e.x > ARENA_HALF_W - SNOWBALL_RADIUS * e.electricRadiusScale) {
        e.x = ARENA_HALF_W - SNOWBALL_RADIUS * e.electricRadiusScale;
        e.vx = -baseSpd;
        e.rollBounces++;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
        if (el === 'electric') {
          this.spawnElectricSparks(e.x, e.y + SNOWBALL_RADIUS, 10, 4.4);
        } else {
          this.spawnBurst(e.x, e.y + SNOWBALL_RADIUS, 0, 8, 0xe0f2fe, 3.5);
        }
      }

      if (e.vy <= 0) {
        for (const plat of this.currentPlatforms) {
          const left = plat.x - plat.width * 0.5;
          const right = plat.x + plat.width * 0.5;
          if (e.x + SNOWBALL_RADIUS * 0.5 > left && e.x - SNOWBALL_RADIUS * 0.5 < right) {
            const surfY = getPlatformYAt(plat, e.x);
            if (prevY >= surfY - 0.25 && e.y <= surfY + 0.12) {
              e.y = surfY;
              const slope = getPlatformSlope(plat);
              if (Math.abs(slope) > 0.02) {
                e.vy = 0.8;
                e.vx += -slope * 22 * dt; // Acelera cuesta abajo en las rampas
              } else {
                e.vy = plat.isFloor ? 3.2 : 4.2;
              }
              break;
            }
          }
        }
      }
      if (e.y < 0) {
        e.y = 0;
        e.vy = 3.0;
      }
    }

    e.mesh.position.set(e.x, e.y, 0);
    const tNow = this.clock.elapsedTime;
    if (el === 'water') {
      // Forma de ola líquida pulsante (sin girar como esfera rígida) adaptada a superficie/cascada
      const targetTilt = waterSupported ? Math.atan(waterSlope) : Math.atan2(e.vy, e.vx) * 0.35;
      e.snowBall.rotation.z = THREE.MathUtils.damp(e.snowBall.rotation.z, targetTilt, 16, dt);
      if (waterSupported) {
        e.snowBall.scale.set(
          1.38 + Math.sin(tNow * 22) * 0.1,
          0.86 + Math.cos(tNow * 20) * 0.08,
          1.15
        );
      } else {
        e.snowBall.scale.set(0.88, 1.48 + Math.sin(tNow * 24) * 0.08, 0.96);
      }
    } else if (el === 'wind') {
      e.snowBall.scale.set(0.84, 1.15 + Math.sin(tNow * 28) * 0.08, 0.84);
      e.snowBall.rotation.y += dt * 24;
      e.snowBall.rotation.z = Math.sin(tNow * 14) * 0.18;
    } else if (el === 'electric') {
      e.snowBall.scale.setScalar(e.electricRadiusScale * (0.96 + Math.sin(tNow * 36) * 0.06));
      e.snowBall.rotation.z -= (e.vx * dt) / SNOWBALL_RADIUS;
    } else {
      e.snowBall.scale.setScalar(1.0);
      e.snowBall.rotation.z -= (e.vx * dt) / SNOWBALL_RADIUS;
    }

    if (e.auraRing.visible) {
      e.auraRing.rotation.x += dt * 12;
      e.auraRing.rotation.y += dt * 15;
    }

    const gY = this.findSurfaceBelow(e.x, e.y);
    e.shadow.position.set(e.x, gY + 0.03, 0);

    // Colisión con otros enemigos
    const hitRadius = SNOWBALL_RADIUS * (el === 'electric' ? 1.95 * e.electricRadiusScale : el === 'water' || el === 'wind' ? 2.15 : 1.9);
    for (const other of this.enemies) {
      if (
        other.id === e.id ||
        other.state === 'dead' ||
        other.state === 'capturedByChain' ||
        other.state === 'draggedByWater'
      ) {
        continue;
      }
      const distSq = (other.x - e.x) ** 2 + (other.y - e.y) ** 2;
      if (distSq < hitRadius ** 2) {
        if (other.type === 'quadFire') {
          const canHit = other.lastHitRollId !== e.id ? other.hitCooldown <= 0.12 : other.hitCooldown <= 0;
          if (canHit) {
            other.hp -= 1;
            other.hitCooldown = 0.75;
            other.lastHitRollId = e.id;
            other.vy = 7.2;
            other.grounded = false;
            if (other.hpPips[other.hp]) {
              other.hpPips[other.hp].visible = false;
            }
            this.audio.bossHit();
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
            this.spawnBurst(other.x, other.y + 0.85, 0, 18, 0xf97316, 6.2);
            if (other.hp <= 0) {
              this.addScore(2500);
              this.killEnemy(other, e.launchId ?? undefined);
            } else {
              this.addScore(1000);
            }
          }
          continue;
        }
        if (other.freezeLevel === 4 && other.state === 'frozen') {
          this.launchCapturedSphere(other, e.vx >= 0 ? 1 : -1, e.launchId ?? undefined);
        } else if (other.state !== 'rolling') {
          e.comboKills++;
          this.comboCount++;
          const pts = 1000 * e.comboKills;
          this.addScore(pts);
          this.audio.crush(e.comboKills);

          if (el === 'electric') {
            // Eléctrico: electrocuta, CRECE la bola de electricidad y se los lleva juntos!
            e.electricRadiusScale = Math.min(2.35, e.electricRadiusScale + 0.24);
            other.state = 'capturedByChain';
            other.specialMode = 'none';
            if (other.tornadoMesh) other.tornadoMesh.visible = false;
            if (other.flameBreathGroup) other.flameBreathGroup.visible = false;
            if (other.ninjaSlashGroup) other.ninjaSlashGroup.visible = false;
            if (other.quadRuneGroup) other.quadRuneGroup.visible = false;
            other.chainLeaderId = e.id;
            other.chainOffsetAngle = e.comboKills * 1.85;
            other.freezeLevel = 4;
            other.captureElement = 'electric';
            this.updateEnemyCaptureVisuals(other);
            this.spawnElectricSparks(other.x, other.y + 0.7, 16, 5.4);
          } else if (el === 'water') {
            // Agua: los atrapa y ARRASTRA dentro del torrente por bloques y cascadas
            other.state = 'draggedByWater';
            other.specialMode = 'none';
            if (other.tornadoMesh) other.tornadoMesh.visible = false;
            if (other.flameBreathGroup) other.flameBreathGroup.visible = false;
            if (other.ninjaSlashGroup) other.ninjaSlashGroup.visible = false;
            if (other.quadRuneGroup) other.quadRuneGroup.visible = false;
            other.chainLeaderId = e.id;
            other.chainOffsetAngle = e.comboKills * 3;
            other.freezeLevel = 4;
            other.captureElement = 'water';
            this.updateEnemyCaptureVisuals(other);
            this.spawnWaterSplash(other.x, other.y + 0.6, 12, 4.8, true);
          } else if (el === 'wind') {
            // Viento: succiona al enemigo dentro del embudo del remolino girando en espiral!
            other.state = 'capturedByChain';
            other.specialMode = 'none';
            if (other.tornadoMesh) other.tornadoMesh.visible = false;
            if (other.flameBreathGroup) other.flameBreathGroup.visible = false;
            if (other.ninjaSlashGroup) other.ninjaSlashGroup.visible = false;
            if (other.quadRuneGroup) other.quadRuneGroup.visible = false;
            other.chainLeaderId = e.id;
            other.chainOffsetAngle = e.comboKills * 2.1;
            other.freezeLevel = 4;
            other.captureElement = 'wind';
            this.updateEnemyCaptureVisuals(other);
            this.spawnWindGusts(other.x, other.y + 0.7, 14, 5.4);
          } else {
            this.killEnemy(other, e.launchId ?? undefined);
          }
        }
      }
    }

    // Colisión contra Jefe
    if (this.boss && this.boss.hp > 0) {
      const dx = Math.abs(e.x - this.boss.x);
      const dy = Math.abs(e.y + SNOWBALL_RADIUS - (this.boss.y + 1.4));
      if (dx < 1.65 * e.electricRadiusScale && dy < 1.9 * e.electricRadiusScale) {
        const dmg = e.comboKills > 0 ? 2 : 1;
        this.damageBoss(dmg);
        this.releaseAttachedAndKill(e);
        return;
      }
    }

    // Condiciones de explosión final
    const waterFinished = el === 'water' && ((e.y <= 0.15 && e.rollBounces >= 2) || e.rollAge > 4.2);
    const windFinished = el === 'wind' && (e.rollBounces >= 7 || e.rollAge > 3.6);
    const classicFinished =
      (el === 'snow' || el === 'electric') &&
      ((e.y <= 0.6 && e.rollBounces >= 2) || e.rollBounces >= 4 || e.rollAge > 5.5);

    if (waterFinished || windFinished || classicFinished) {
      this.addScore(500 + e.comboKills * 500);
      this.audio.crush(e.comboKills + 1);
      if (el === 'water') {
        this.spawnWaterSplash(e.x, e.y + 0.5, 24, 6.8, true);
      } else if (el === 'electric') {
        this.spawnElectricSparks(e.x, e.y + 0.8, 30, 7.8);
      } else if (el === 'wind') {
        this.spawnWindGusts(e.x, e.y + 0.8, 28, 7.6);
      }
      this.releaseAttachedAndKill(e);
    }
  }

  private releaseAttachedAndKill(leader: EnemyState): void {
    const lid = leader.launchId ?? undefined;
    this.disposeWaterTrail(leader.id);
    this.disposeElectricRig(leader.id);
    this.disposeWindRig(leader.id);
    for (const attached of this.enemies) {
      if (
        (attached.state === 'capturedByChain' || attached.state === 'draggedByWater') &&
        attached.chainLeaderId === leader.id
      ) {
        this.killEnemy(attached, lid);
      }
    }
    this.killEnemy(leader, lid);

    // Si este lanzamiento ya terminó y todavía quedan enemigos vivos en el piso, se pierde el bono de "un solo golpe"
    if (lid !== undefined && (this.launchKillCounts.get(lid) ?? 0) > 0) {
      const otherRollingSameLaunch = this.enemies.some(
        (other) => other.state === 'rolling' && other.launchId === lid
      );
      const anyStillAlive = this.enemies.some((other) => other.state !== 'dead');
      if (!otherRollingSameLaunch && anyStillAlive) {
        this.singleThrowBroken = true;
      }
    }
  }

  private killEnemy(enemy: EnemyState, killerLaunchId?: number): void {
    if (enemy.state === 'dead') return;
    enemy.state = 'dead';
    enemy.specialMode = 'none';
    if (enemy.tornadoMesh) enemy.tornadoMesh.visible = false;
    if (enemy.flameBreathGroup) {
      enemy.flameBreathGroup.visible = false;
      this.fxGroup.remove(enemy.flameBreathGroup);
    }
    if (enemy.ninjaSlashGroup) enemy.ninjaSlashGroup.visible = false;
    if (enemy.quadRuneGroup) enemy.quadRuneGroup.visible = false;
    if (killerLaunchId !== undefined) {
      this.launchKillCounts.set(killerLaunchId, (this.launchKillCounts.get(killerLaunchId) ?? 0) + 1);
    } else if (!this.boss) {
      this.singleThrowBroken = true;
    }
    this.disposeWaterTrail(enemy.id);
    this.disposeElectricRig(enemy.id);
    this.disposeWindRig(enemy.id);
    if (enemy.captureElement === 'water') {
      this.spawnWaterSplash(enemy.x, enemy.y + 0.65, 14, 5.2, true);
    } else if (enemy.captureElement === 'electric') {
      this.spawnElectricSparks(enemy.x, enemy.y + 0.7, 16, 6.0);
    } else if (enemy.captureElement === 'wind') {
      this.spawnWindGusts(enemy.x, enemy.y + 0.75, 18, 6.4);
    } else {
      this.spawnBurst(enemy.x, enemy.y + 0.7, 0, 18, 0xf0f9ff, 5.5);
    }
    this.spawnPickup(enemy.x, enemy.y + 0.35);
    this.actorsGroup.remove(enemy.mesh, enemy.shadow);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.18);
    this.emitHud();
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;

    // Estado de Jefe Rendido (~33 segundos): cae al suelo y permite farmear puntos con Espacio
    if (b.hp <= 0) {
      b.defeatedTimer = Math.max(0, b.defeatedTimer - dt);
      if (b.hitFlashTimer > 0) {
        b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
      }

      const prevY = b.y;
      b.vy += GRAVITY * dt;
      b.y += b.vy * dt;
      if (b.vy <= 0) {
        for (const plat of this.currentPlatforms) {
          const left = plat.x - plat.width * 0.5;
          const right = plat.x + plat.width * 0.5;
          if (b.x + 0.8 > left && b.x - 0.8 < right) {
            const surfY = getPlatformYAt(plat, b.x);
            if (prevY >= surfY - 0.22 && b.y <= surfY + 0.08) {
              b.y = surfY;
              b.vy = 0;
              b.grounded = true;
              break;
            }
          }
        }
      }
      if (b.y < 0) {
        b.y = 0;
        b.vy = 0;
        b.grounded = true;
      }

      const jolt = b.hitFlashTimer > 0 ? Math.sin(b.hitFlashTimer * 45) * 0.14 : 0;
      const squash = b.hitFlashTimer > 0 ? 1.07 : 1.0;
      b.mesh.visible = true;
      b.mesh.position.set(b.x, b.y + 0.74 + Math.abs(jolt), 0);
      b.mesh.rotation.z = THREE.MathUtils.damp(b.mesh.rotation.z, b.defeatRollSign * 1.48, 8, dt) + jolt * 0.4;
      b.mesh.scale.set(squash, 1 / squash, squash);
      const wingLDef = b.mesh.getObjectByName('BossWingL');
      const wingRDef = b.mesh.getObjectByName('BossWingR');
      const haloDef = b.mesh.getObjectByName('BossHalo');
      if (wingLDef) wingLDef.rotation.y = THREE.MathUtils.damp(wingLDef.rotation.y, -0.45, 6, dt);
      if (wingRDef) wingRDef.rotation.y = THREE.MathUtils.damp(wingRDef.rotation.y, 0.45, 6, dt);
      if (haloDef) haloDef.rotation.z += dt * 0.4;

      const gY = this.findSurfaceBelow(b.x, b.y);
      b.shadow.position.set(b.x, gY + 0.03, 0);

      const secLeft = Math.ceil(b.defeatedTimer);
      if (secLeft !== b.lastHudSec) {
        b.lastHudSec = secLeft;
        this.emitHud();
      }

      if (b.defeatedTimer <= 0) {
        this.spawnBurst(b.x, b.y + 0.9, 0, 42, 0xfef08a, 8.2);
        this.audio.bossHit();
        this.actorsGroup.remove(b.mesh, b.shadow);
        this.boss = null;
        this.emitHud();
      }
      return;
    }

    if (b.hitFlashTimer > 0) {
      b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
      b.mesh.visible = Math.floor(b.hitFlashTimer * 22) % 2 === 0;
    } else {
      b.mesh.visible = true;
    }

    b.x += b.vx * dt;
    if (b.x < -ARENA_HALF_W + 1.4) {
      b.x = -ARENA_HALF_W + 1.4;
      b.vx = Math.abs(b.vx);
    } else if (b.x > ARENA_HALF_W - 1.4) {
      b.x = ARENA_HALF_W - 1.4;
      b.vx = -Math.abs(b.vx);
    }
    b.facing = b.vx >= 0 ? 1 : -1;

    b.actionTimer -= dt;
    if (b.grounded && b.actionTimer <= 0) {
      const isTitan = b.kind === 'titan';
      const isStorm = b.kind === 'storm';
      b.actionTimer = isTitan ? 2.0 : isStorm ? 2.25 : 2.55;
      if (Math.random() < 0.55) {
        b.vy = isTitan ? 16.5 : isStorm ? 15.8 : 15.0;
        b.grounded = false;
        b.vx = (this.player.x >= b.x ? 1 : -1) * (isTitan ? 3.8 : isStorm ? 3.4 : 2.8);
      } else {
        const dir: 1 | -1 = this.player.x >= b.x ? 1 : -1;
        b.facing = dir;
        if (isTitan) {
          this.spawnHazard(b.x - 0.9, b.y + 0.65, -7.2, 0, false, 'ice');
          this.spawnHazard(b.x + 0.9, b.y + 0.65, 7.2, 0, false, 'ice');
        } else if (isStorm) {
          this.spawnHazard(b.x - 0.8, b.y + 1.15, -6.2, 3.8, true, 'ice');
          this.spawnHazard(b.x + 0.8, b.y + 1.15, 6.2, 3.8, true, 'ice');
        } else {
          this.spawnHazard(b.x + dir * 1.0, b.y + 1.5, dir * 5.8, 5.5, true, 'fire');
        }
      }
    }

    b.spawnTimer -= dt;
    if (b.spawnTimer <= 0) {
      const aliveMinions = this.enemies.filter((e) => e.state !== 'dead').length;
      b.spawnTimer = b.kind === 'titan' ? 3.6 : b.kind === 'storm' ? 4.0 : 4.4;
      if (aliveMinions < 4) {
        const side: 1 | -1 = Math.random() < 0.5 ? -1 : 1;
        const spawnType: EnemyKind =
          b.kind === 'titan'
            ? Math.random() < 0.5 ? 'armored' : 'blue'
            : b.kind === 'storm'
              ? Math.random() < 0.55 ? 'blue' : 'flame'
              : 'red';
        const dropX = THREE.MathUtils.clamp(side * (3.5 + Math.random() * 5.0), -8.4, 8.4);
        this.spawnEnemy(dropX, 11.4, spawnType, side === -1 ? 1 : -1, 1.05, true);
        this.spawnBurst(dropX, 11.6, 0, 8, 0x38bdf8, 3.0);
      }
    }

    const prevY = b.y;
    b.vy += GRAVITY * dt;
    b.y += b.vy * dt;

    if (b.vy <= 0) {
      for (const plat of this.currentPlatforms) {
        const left = plat.x - plat.width * 0.5;
        const right = plat.x + plat.width * 0.5;
        if (b.x + 0.8 > left && b.x - 0.8 < right) {
          const surfY = getPlatformYAt(plat, b.x);
          if (prevY >= surfY - 0.22 && b.y <= surfY + 0.08) {
            b.y = surfY;
            b.vy = 0;
            if (!b.grounded) {
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
            }
            b.grounded = true;
            break;
          }
        }
      }
    }
    if (b.y < 0) {
      b.y = 0;
      b.vy = 0;
      b.grounded = true;
    }

    b.mesh.position.set(b.x, b.y, 0);
    const targetRotY = b.facing === 1 ? Math.PI * 0.3 : -Math.PI * 0.3;
    b.mesh.rotation.y = THREE.MathUtils.damp(b.mesh.rotation.y, targetRotY, 10, dt);

    const tBoss = this.clock.elapsedTime;
    const wingL = b.mesh.getObjectByName('BossWingL');
    const wingR = b.mesh.getObjectByName('BossWingR');
    const halo = b.mesh.getObjectByName('BossHalo');
    const core = b.mesh.getObjectByName('BossCore');
    const armL = b.mesh.getObjectByName('BossArmL');
    const armR = b.mesh.getObjectByName('BossArmR');
    const head = b.mesh.getObjectByName('BossHead');
    const flap = Math.sin(tBoss * 7.5) * 0.38;
    if (wingL) wingL.rotation.y = -0.25 + flap;
    if (wingR) wingR.rotation.y = 0.25 - flap;
    if (halo) {
      halo.rotation.z += dt * 2.2;
      halo.rotation.x = Math.sin(tBoss * 2.5) * 0.16;
    }
    if (core) {
      core.rotation.y += dt * 3.0;
      core.rotation.z += dt * 1.4;
      core.scale.setScalar(1.0 + Math.sin(tBoss * 9) * 0.12);
    }
    const armSwing = Math.sin(tBoss * 5.2) * 0.32;
    if (armL) armL.rotation.x = armSwing;
    if (armR) armR.rotation.x = -armSwing;
    if (head) head.position.y = 2.74 + Math.sin(tBoss * 4.2) * 0.045;

    const gY = this.findSurfaceBelow(b.x, b.y);
    b.shadow.position.set(b.x, gY + 0.03, 0);

    if (this.player.invincibleTimer <= 0) {
      const dx = Math.abs(this.player.x - b.x);
      const dy = Math.abs(this.player.y + 0.7 - (b.y + 1.4));
      if (dx < 1.35 && dy < 1.65) {
        this.damagePlayer();
      }
    }
  }

  private damageBoss(dmg: number): void {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlashTimer = 0.6;
    this.shakeIntensity = 0.35;
    this.addScore(1500 * dmg);
    this.audio.bossHit();
    this.spawnBurst(b.x, b.y + 1.4, 0, 22, 0xfef08a, 6.0);

    if (b.hp <= 0) {
      this.clearGhost();
      this.addScore(5000);
      this.spawnBurst(b.x, b.y + 1.5, 0, 36, 0x38bdf8, 7.6);
      b.defeatedTimer = 33.0;
      b.lastHudSec = 33;
      b.defeatRollSign = b.facing === 1 ? -1 : 1;
      b.vx = 0;
      b.vy = Math.max(b.vy, 5.2);
      b.grounded = false;
      b.hitFlashTimer = 0.25;
      for (const e of this.enemies) {
        if (e.state !== 'dead') {
          this.killEnemy(e);
        }
      }
      for (const h of this.hazards) {
        this.fxGroup.remove(h.mesh);
      }
      this.hazards = [];
      this.bannerText = '¡Jefe Rendido! ¡Dispara con Espacio para farmear puntos!';
      setTimeout(() => {
        if (!this.disposed && this.boss && this.boss.hp <= 0) {
          this.bannerText = null;
          this.emitHud();
        }
      }, 3200);
    }
    this.emitHud();
  }

  private spawnHazard(
    x: number,
    y: number,
    vx: number,
    vy: number,
    gravity: boolean,
    style: 'fire' | 'ice' | 'egg'
  ): void {
    let mesh: THREE.Object3D;
    if (style === 'fire') {
      const grp = new THREE.Group();
      const head = new THREE.Mesh(this.hazardGeo, this.fireHazardShaderMat);
      head.scale.setScalar(0.92);
      const core = new THREE.Mesh(this.hazardFireCoreGeo, this.hazardFireCoreMat);
      core.scale.setScalar(1.08);
      const tail = new THREE.Mesh(this.hazardFireTailGeo, this.hazardFireTailMat);
      tail.name = 'FireTail';
      grp.add(head, core, tail);
      grp.rotation.z = Math.atan2(vy, vx);
      mesh = grp;
    } else if (style === 'egg') {
      const grp = new THREE.Group();
      const shell = new THREE.Mesh(this.hazardEggShellGeo, this.hazardEggShellMat);
      shell.scale.set(1.02, 1.06, 1.02);
      shell.castShadow = true;
      grp.add(shell);
      mesh = grp;
    } else {
      const grp = new THREE.Group();
      const lance = new THREE.Mesh(this.hazardIceLanceGeo, this.hazardIceMat);
      lance.scale.setScalar(1.12);
      const core = new THREE.Mesh(this.hazardIceCoreGeo, this.hazardIceCoreMat);
      core.scale.set(1.5, 0.72, 0.72);
      grp.add(lance, core);
      grp.rotation.z = Math.atan2(vy, vx);
      mesh = grp;
    }
    mesh.position.set(x, y, 0);
    this.fxGroup.add(mesh);
    this.hazards.push({
      x,
      y,
      vx,
      vy,
      gravity,
      style,
      age: 0,
      maxAge: style === 'egg' ? 4.2 : 3.4,
      mesh,
    });
  }

  private updateHazards(dt: number): void {
    const floorLimit = LEVELS[this.levelIndex]?.isTowerClimb ? Math.max(0.22, this.towerScrollY + 0.12) : 0.22;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.age += dt;
      let crackedEgg = false;
      if (h.gravity) {
        h.vy += GRAVITY * 0.65 * dt;
        if (h.style === 'egg') {
          if (h.y <= floorLimit && h.vy < 0) {
            crackedEgg = true;
          }
        } else if (h.y <= 0.25 && h.vy < 0) {
          h.y = 0.25;
          h.vy = 9.0;
        }
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.mesh.position.set(h.x, h.y, 0);
      if (h.style === 'egg') {
        h.mesh.rotation.z = Math.sin(h.age * 9) * 0.16;
        h.mesh.rotation.y += dt * 4.5;
        if (Math.random() < 0.32) {
          this.spawnBurst(h.x + (Math.random() - 0.5) * 0.18, h.y + 0.28, 0, 1, 0xe0f2fe, 1.3);
        }
      } else if (h.style === 'fire') {
        h.mesh.rotation.z = Math.atan2(h.vy, h.vx);
        const tail = h.mesh.getObjectByName('FireTail');
        if (tail) {
          tail.rotation.x += dt * 16;
          const flick = 0.88 + Math.sin(h.age * 36 + i) * 0.22;
          tail.scale.set(flick, 1.0, 1.0);
        }
        if (Math.random() < 0.45) {
          this.spawnBurst(h.x - Math.cos(h.mesh.rotation.z) * 0.28, h.y - Math.sin(h.mesh.rotation.z) * 0.28, 0, 1, Math.random() < 0.65 ? 0xf97316 : 0x334155, 2.0);
        }
      } else {
        h.mesh.rotation.z = Math.atan2(h.vy, h.vx);
        h.mesh.rotation.x += dt * 12;
        if (Math.random() < 0.35) {
          this.spawnBurst(h.x, h.y, 0, 1, 0xbae6fd, 1.8);
        }
      }

      const hazardCeilingY = (LEVELS[this.levelIndex]?.towerCeilingY ?? ARENA_CEILING_Y) + 2.0;
      const hazardFloorOutY = LEVELS[this.levelIndex]?.isTowerClimb ? this.towerScrollY - 0.6 : -0.5;
      let remove =
        crackedEgg ||
        h.age >= h.maxAge ||
        Math.abs(h.x) > ARENA_HALF_W ||
        h.y < hazardFloorOutY ||
        h.y > hazardCeilingY;
      if (crackedEgg) {
        this.audio.eggCrack();
        this.spawnEggBreakVfx(h.x, Math.max(0.18, h.y));
      }
      if (!remove) {
        const dx = Math.abs(h.x - this.player.x);
        const dy = Math.abs(h.y - (this.player.y + 0.65 * this.player.giantScale));
        if (this.player.giantTimer > 0) {
          if (dx < 1.15 && dy < 1.35) {
            this.spawnBurst(h.x, h.y, 0, 6, 0x2dd4bf, 3.2);
            remove = true;
          }
        } else if (this.player.invincibleTimer <= 0 && dx < 0.62 && dy < 0.72) {
          if (h.style === 'egg') {
            this.audio.eggCrack();
            this.spawnEggBreakVfx(h.x, h.y);
          }
          this.damagePlayer();
          remove = true;
        }
      }
      if (remove) {
        this.fxGroup.remove(h.mesh);
        this.hazards.splice(i, 1);
      }
    }
  }

  private clearGhost(): void {
    if (this.ghost) {
      this.actorsGroup.remove(this.ghost.mesh);
      this.ghost = null;
    }
  }

  private spawnGhostChaser(): void {
    this.clearGhost();
    const built = this.buildGhostModel();
    const spawnX = this.player.x >= 0 ? -9.8 : 9.8;
    const spawnY = this.player.y + 7.2;
    built.group.position.set(spawnX, spawnY, 0);
    this.actorsGroup.add(built.group);
    this.ghost = {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      age: 0,
      mesh: built.group,
      light: built.light,
    };
    this.audio.ghostSpawn();
    this.spawnBurst(spawnX, spawnY + 1.0, 0, 22, 0xa855f7, 5.8);
    this.bannerText = '¡TIEMPO AGOTADO! ¡Huye del Fantasma!';
    this.emitHud();
    setTimeout(() => {
      if (!this.disposed && this.phase === 'playing') {
        this.bannerText = null;
        this.emitHud();
      }
    }, 3000);
  }

  private updateGhost(dt: number): void {
    const g = this.ghost;
    if (!g) return;
    g.age += dt;
    const tx = this.player.x;
    const ty = this.player.y + 0.65;
    const dx = tx - g.x;
    const dy = ty - g.y;
    const dist = Math.max(0.001, Math.hypot(dx, dy));
    const speed = Math.min(4.65, 3.15 + g.age * 0.035);
    g.vx = THREE.MathUtils.damp(g.vx, (dx / dist) * speed, 5.0, dt);
    g.vy = THREE.MathUtils.damp(g.vy, (dy / dist) * speed, 5.0, dt);
    g.x += g.vx * dt;
    g.y += g.vy * dt;

    const bob = Math.sin(g.age * 4.4) * 0.18;
    g.mesh.position.set(g.x, g.y + bob, Math.sin(g.age * 2.2) * 0.25);
    const targetRotY = g.vx >= 0 ? Math.PI * 0.36 : -Math.PI * 0.36;
    g.mesh.rotation.y = THREE.MathUtils.damp(g.mesh.rotation.y, targetRotY, 10, dt);
    g.mesh.rotation.z = THREE.MathUtils.clamp(-g.vx * 0.045, -0.25, 0.25);

    const halo = g.mesh.getObjectByName('GhostHalo');
    if (halo) halo.rotation.z += dt * 3.5;
    for (let w = 0; w < 3; w++) {
      const wisp = g.mesh.getObjectByName(`GhostWisp${w}`);
      if (wisp) {
        const ang = g.age * 4.2 + (w / 3) * Math.PI * 2;
        wisp.position.set(Math.cos(ang) * 0.95, 0.95 + Math.sin(g.age * 5 + w) * 0.18, Math.sin(ang) * 0.95);
      }
    }
    const armL = g.mesh.getObjectByName('ArmL');
    const armR = g.mesh.getObjectByName('ArmR');
    if (armL) armL.rotation.x = Math.PI * 0.42 + Math.sin(g.age * 6) * 0.22;
    if (armR) armR.rotation.x = Math.PI * 0.42 - Math.sin(g.age * 6) * 0.22;
    g.light.intensity = 3.2 + Math.sin(g.age * 8) * 0.9;

    if (Math.random() < 0.38) {
      this.spawnBurst(g.x, g.y + 0.85, 0, 1, Math.random() < 0.5 ? 0xa855f7 : 0x22d3ee, 2.2);
    }

    if (this.player.invincibleTimer <= 0) {
      const hitDx = Math.abs(this.player.x - g.x);
      const hitDy = Math.abs(this.player.y + 0.65 * this.player.giantScale - (g.y + 0.85));
      if (hitDx < 0.78 && hitDy < 0.92) {
        this.damagePlayer();
        if (this.lives > 0 && this.ghost) {
          this.ghost.x = this.player.x >= 0 ? -9.5 : 9.5;
          this.ghost.y = this.player.y + 6.5;
          this.ghost.vx = 0;
          this.ghost.vy = 0;
        }
      }
    }
  }

  private spawnPickup(x: number, y: number): void {
    const roll = Math.random();
    const kind: PickupItem['kind'] =
      roll < 0.16
        ? 'power'
        : roll < 0.32
          ? 'speed'
          : roll < 0.48
            ? 'range'
            : roll < 0.58
              ? 'giant'
              : 'gem';

    const group = new THREE.Group();
    const color =
      kind === 'power'
        ? 0x38bdf8 // Poción Azul: volumen expandido (2 tiros)
        : kind === 'speed'
          ? 0xf43f5e // Poción Roja: velocidad de movimiento
          : kind === 'range'
            ? 0xfacc15 // Poción Amarilla: alcance + disparo x2
            : kind === 'giant'
              ? 0x2dd4bf // Poción Verde Aqua: Gigante aplastador
              : 0xfbbf24;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: kind === 'giant' ? 0.58 : 0.38,
      roughness: 0.2,
      metalness: 0.55,
    });

    if (kind === 'gem') {
      const geo = new THREE.OctahedronGeometry(0.32, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 0.35;
      group.add(mesh);
      this.disposableGeometries.push(geo);
    } else {
      const bottleGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.42, 10);
      const neckGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.14, 10);
      const bottle = new THREE.Mesh(bottleGeo, mat);
      bottle.position.y = 0.26;
      const neck = new THREE.Mesh(neckGeo, this.platformSnowTopMat);
      neck.position.y = 0.52;
      group.add(bottle, neck);
      this.disposableGeometries.push(bottleGeo, neckGeo);
    }
    this.disposableMaterials.push(mat);

    group.position.set(x, y, 0);
    this.fxGroup.add(group);
    this.pickups.push({ x, y, vy: 5.5, kind, age: 0, swayPhase: 0, mesh: group });
  }

  private spawnBonusBills(): void {
    const billMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.25,
    });
    const sealMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    });
    const paperGeo = new THREE.BoxGeometry(0.74, 0.38, 0.06);
    const sealGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10);
    this.disposableMaterials.push(billMat, sealMat);
    this.disposableGeometries.push(paperGeo, sealGeo);

    for (let i = 0; i < 11; i++) {
      const group = new THREE.Group();
      const note = new THREE.Mesh(paperGeo, billMat);
      note.position.y = 0.32;
      const seal = new THREE.Mesh(sealGeo, sealMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.y = 0.32;
      group.add(note, seal);

      const x = -8.8 + (i * 17.6) / 10 + (Math.random() - 0.5) * 0.55;
      const y = 11.4 + (i % 3) * 1.35 + Math.random() * 0.8;
      group.position.set(x, y, 0);
      this.fxGroup.add(group);
      this.pickups.push({
        x,
        y,
        vy: -2.45,
        kind: 'bill',
        age: 0,
        swayPhase: i * 0.9,
        mesh: group,
      });
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.age += dt;
      const prevY = item.y;

      if (item.kind === 'bill') {
        // Los 11 billetes planean desde el cielo atravesando pisos hasta caer al primer piso (y = 0)
        if (item.y > 0) {
          item.vy = -2.45;
          item.y = Math.max(0, item.y + item.vy * dt);
          item.x = THREE.MathUtils.clamp(
            item.x + Math.sin(item.age * 4.2 + item.swayPhase) * 1.15 * dt,
            -ARENA_HALF_W + 0.6,
            ARENA_HALF_W - 0.6
          );
          item.mesh.rotation.z = Math.sin(item.age * 4.2 + item.swayPhase) * 0.28;
        } else {
          item.y = 0;
          item.vy = 0;
          item.mesh.rotation.z = 0;
        }
        item.mesh.position.set(item.x, item.y + Math.sin(item.age * 5) * 0.06, 0);
        item.mesh.rotation.y += dt * 3.0;
      } else {
        item.vy += GRAVITY * 0.7 * dt;
        item.y += item.vy * dt;

        if (item.vy <= 0) {
          for (const plat of this.currentPlatforms) {
            if (item.x > plat.x - plat.width * 0.5 && item.x < plat.x + plat.width * 0.5) {
              const surfY = getPlatformYAt(plat, item.x);
              if (prevY >= surfY - 0.18 && item.y <= surfY + 0.05) {
                item.y = surfY;
                item.vy = 0;
                break;
              }
            }
          }
        }
        if (item.y < 0) {
          item.y = 0;
          item.vy = 0;
        }

        item.mesh.position.set(item.x, item.y + Math.sin(item.age * 5) * 0.08, 0);
        item.mesh.rotation.y += dt * 2.6;
      }

      const dx = Math.abs(this.player.x - item.x);
      const dy = Math.abs(this.player.y + 0.5 * this.player.giantScale - (item.y + 0.35));
      const pickupRad = this.player.giantTimer > 0 ? 1.35 : 0.92;
      const pickupH = this.player.giantTimer > 0 ? 1.45 : 0.98;
      if (dx < pickupRad && dy < pickupH) {
        if (item.kind === 'bill') {
          this.addScore(1000);
          this.spawnBurst(item.x, item.y + 0.45, 0, 10, 0x4ade80, 4.2);
        } else if (item.kind === 'gem') {
          this.addScore(500);
        } else if (item.kind === 'speed') {
          // Poción Roja: velocidad de movimiento (infinita hasta perder una vida)
          this.player.speedTimer = 1;
          this.addScore(300);
        } else if (item.kind === 'power') {
          // Poción Azul: volumen expandido, 2 tiros (infinita hasta perder una vida)
          this.player.powerTimer = 1;
          this.addScore(300);
        } else if (item.kind === 'range') {
          // Poción Amarilla: alcance mayor + velocidad x2 al disparar (infinita hasta perder una vida)
          this.player.rangeTimer = 1;
          this.addScore(300);
        } else {
          // Poción Verde Aqua: Gigante con aura estelar (dura 33 segundos o hasta terminar el nivel)
          this.player.giantTimer = 33.0;
          this.giantHudSec = 33;
          this.addScore(500);
          this.spawnBurst(this.player.x, this.player.y + 1.1, 0, 24, 0xfef08a, 6.2);
          this.spawnBurst(this.player.x, this.player.y + 0.9, 0, 18, 0x2dd4bf, 5.2);
        }
        this.audio.pickup();
        if (item.kind !== 'bill') {
          const burstHex =
            item.kind === 'power'
              ? 0x38bdf8
              : item.kind === 'speed'
                ? 0xf43f5e
                : item.kind === 'range'
                  ? 0xfacc15
                  : item.kind === 'giant'
                    ? 0x2dd4bf
                    : 0xfef08a;
          this.spawnBurst(item.x, item.y + 0.4, 0, 10, burstHex, 3.5);
        }
        this.fxGroup.remove(item.mesh);
        this.pickups.splice(i, 1);
        this.emitHud();
        continue;
      }

      const towerOut = LEVELS[this.levelIndex]?.isTowerClimb && item.y < this.towerScrollY - 0.2;
      if (towerOut || (item.kind !== 'bill' && item.age > 11)) {
        this.fxGroup.remove(item.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private damagePlayer(): void {
    this.lives -= 1;
    this.audio.hurt();
    this.shakeIntensity = 0.32;
    this.spawnBurst(this.player.x, this.player.y + 0.7, 0, 16, 0x93c5fd, 5.0);

    // Al perder una vida se pierden todas las pociones activas
    this.player.speedTimer = 0;
    this.player.powerTimer = 0;
    this.player.rangeTimer = 0;
    this.player.giantTimer = 0;
    this.player.giantScale = 1.0;
    this.giantHudSec = 0;
    this.resetGiantVisuals();

    if (this.lives <= 0) {
      this.lives = 0;
      this.phase = 'gameOver';
      this.bannerText = 'Fin de la Partida';
    } else {
      const def = LEVELS[this.levelIndex];
      if (def?.isTowerClimb && this.towerScrollY > -0.35) {
        const minY = Math.max(0.5, this.towerScrollY + 1.8);
        const maxY = Math.max(this.towerScrollY + 9.0, this.player.y + 4.5);
        const candidates = this.currentPlatforms.filter((pl) => pl.y >= minY && pl.y <= maxY);
        const targetY = Math.max(this.player.y, this.towerScrollY + 3.0);
        const safePlat =
          candidates.length > 0
            ? candidates.reduce((best, cur) =>
                Math.abs(cur.y - targetY) < Math.abs(best.y - targetY) ? cur : best
              )
            : this.currentPlatforms[this.currentPlatforms.length - 1];
        this.player.x = safePlat ? safePlat.x : 0;
        this.player.y = safePlat ? getPlatformYAt(safePlat, this.player.x) : this.towerScrollY + 2.4;
        this.towerScrollGrace = 2.2;
      } else {
        this.player.x = 0;
        this.player.y = 0;
      }
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.grounded = true;
      this.player.flipAngle = 0;
      this.player.isFlipping = false;
      this.player.invincibleTimer = 2.8;
    }
    this.emitHud();
  }

  private checkLevelClear(): void {
    const def = LEVELS[this.levelIndex];
    const bossActive = Boolean(this.boss && (this.boss.hp > 0 || this.boss.defeatedTimer > 0));
    const enemiesAlive = this.enemies.some((e) => e.state !== 'dead');
    if (bossActive || enemiesAlive) return;

    if (def?.isTowerClimb) {
      const topY = def.towerTopY ?? 28.8;
      if (!this.towerSummitReached || this.player.y < topY - 0.5 || this.towerPendingSpawns.length > 0) {
        return;
      }
    }

    // Una vez acabados todos los enemigos del nivel, desaparece el fantasma y termina la transformación Gigante
    this.clearGhost();
    if (this.player.giantTimer > 0) {
      this.player.giantTimer = 0;
      this.giantHudSec = 0;
      this.resetGiantVisuals();
      this.spawnBurst(this.player.x, this.player.y + 0.9, 0, 14, 0x2dd4bf, 4.5);
    }

    // Si los derrotó a todos en UN SOLO lanzamiento, otorgar 11 segundos extra + 11 billetes de 1,000 pts
    const canTriggerBillRain =
      !this.bonusRainTriggered &&
      this.bonusRainTimer <= 0 &&
      !this.boss &&
      !def?.isTowerClimb &&
      this.levelTotalInitialEnemies >= 2 &&
      !this.singleThrowBroken;

    if (canTriggerBillRain) {
      this.bonusRainTriggered = true;
      this.bonusRainTimer = 11.0;
      this.bonusRainHudSec = 11;
      this.spawnBonusBills();
      this.audio.levelClear();
      this.bannerText = '¡Todo de un Golpe! ¡11s · 11 Billetes de 1,000 pts!';
      this.emitHud();
      return;
    }

    if (this.bonusRainTimer > 0) {
      return;
    }

    this.addScore(1500);
    this.audio.levelClear();
    this.phase = 'levelClear';
    this.phaseTimer = 2.1;
    this.bannerText = this.levelIndex + 1 >= LEVELS.length ? '¡Victoria Final!' : '¡Piso Despejado!';
    this.emitHud();
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(this.highScore));
      } catch {}
    }
    this.emitHud();
  }

  private findSurfaceBelow(x: number, y: number): number {
    let best = 0;
    for (const plat of this.currentPlatforms) {
      if (x >= plat.x - plat.width * 0.5 && x <= plat.x + plat.width * 0.5) {
        const surfY = getPlatformYAt(plat, x);
        if (surfY <= y + 0.08 && surfY > best) {
          best = surfY;
        }
      }
    }
    for (const e of this.enemies) {
      if (e.state === 'frozen' && e.freezeLevel === 4) {
        if (Math.abs(x - e.x) < SNOWBALL_RADIUS + 0.25) {
          const topY = e.y + FROZEN_SPHERE_TOP_H;
          if (topY <= y + 0.08 && topY > best) {
            best = topY;
          }
        }
      }
    }
    return best;
  }

  private spawnWindGusts(x: number, y: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.85) * speed;
      const useWhite = i % 3 === 0;
      const mesh = new THREE.Mesh(this.windGustGeo, useWhite ? this.windWhiteMat : this.windMintMat);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.45);
      mesh.rotation.z = angle;
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z: mesh.position.z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 1.8,
        vz: (Math.random() - 0.5) * spd * 0.65,
        age: 0,
        maxAge: 0.28 + Math.random() * 0.24,
        scale: 0.85 + Math.random() * 0.75,
        mesh,
      });
    }
  }

  private spawnElectricSparks(x: number, y: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.85) * speed;
      const useCyan = i % 3 === 0;
      const mesh = new THREE.Mesh(this.sparkGeo, useCyan ? this.sparkCyanMat : this.sparkGoldMat);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.35);
      mesh.rotation.z = angle;
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z: mesh.position.z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 1.2,
        vz: (Math.random() - 0.5) * spd * 0.5,
        age: 0,
        maxAge: 0.22 + Math.random() * 0.2,
        scale: 0.85 + Math.random() * 0.75,
        mesh,
      });
    }
  }

  private spawnWaterSplash(x: number, y: number, count: number, speed: number, includeFoam: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.15) * speed;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      const useFoam = includeFoam && i % 3 === 0;
      const mesh = new THREE.Mesh(this.dropletGeo, useFoam ? this.waterDropFoamMat : this.waterDropCyanMat);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.35);
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z: mesh.position.z,
        vx: Math.cos(angle) * spd,
        vy: Math.abs(elev) + 1.8,
        vz: Math.sin(angle) * spd * 0.45,
        age: 0,
        maxAge: 0.32 + Math.random() * 0.28,
        scale: useFoam ? 0.95 + Math.random() * 0.65 : 0.75 + Math.random() * 0.8,
        mesh,
      });
    }
  }

  private spawnFeathers(x: number, y: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.7) * speed;
      const mat = i % 2 === 0 ? this.featherBlueMat : this.featherWhiteMat;
      const mesh = new THREE.Mesh(this.featherGeo, mat);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.35);
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z: mesh.position.z,
        vx: Math.cos(ang) * spd,
        vy: Math.abs(Math.sin(ang)) * spd + 1.6,
        vz: (Math.random() - 0.5) * spd * 0.55,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.3,
        scale: 0.85 + Math.random() * 0.55,
        gravityScale: 0.28,
        rotSpeedX: (Math.random() - 0.5) * 14,
        rotSpeedY: (Math.random() - 0.5) * 14,
        rotSpeedZ: (Math.random() - 0.5) * 16,
        mesh,
      });
    }
  }

  private spawnShockwaveRing(x: number, y: number, colorHex: number, maxScale: number): void {
    const mat =
      colorHex === 0x38bdf8 || colorHex === 0xbae6fd
        ? this.tornadoDustRingMat
        : colorHex === 0xf97316
          ? this.quadBeamMat
          : colorHex === 0xef4444
            ? this.ninjaSlashMat
            : this.windWhiteMat;
    const mesh = new THREE.Mesh(this.shockRingGeo, mat);
    mesh.position.set(x, y, 0);
    this.fxGroup.add(mesh);
    this.particles.push({
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 0.32,
      scale: maxScale,
      gravityScale: 0,
      rotSpeedX: 0,
      rotSpeedY: 0,
      rotSpeedZ: 0,
      growRate: maxScale * 2.4,
      mesh,
    });
  }

  private spawnLavaEmbers(lavaY: number, dt: number): void {
    if (Math.random() > Math.min(0.9, dt * 36)) return;
    const count = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const sx = (Math.random() - 0.5) * 20.4;
      const sz = (Math.random() - 0.5) * 3.4;
      const sy = lavaY + 0.1 + Math.random() * 0.25;
      const mat =
        Math.random() < 0.45
          ? this.hazardFireCoreMat
          : Math.random() < 0.72
            ? this.hazardFireTailMat
            : this.sparkGoldMat;
      const mesh = new THREE.Mesh(this.dropletGeo, mat);
      mesh.position.set(sx, sy, sz);
      this.fxGroup.add(mesh);
      this.particles.push({
        x: sx,
        y: sy,
        z: sz,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.8 + Math.random() * 2.6,
        vz: (Math.random() - 0.5) * 0.8,
        age: 0,
        maxAge: 0.42 + Math.random() * 0.38,
        scale: 0.55 + Math.random() * 0.65,
        gravityScale: -0.08,
        mesh,
      });
    }
  }

  private spawnFlameBreathEmbers(mouthX: number, mouthY: number, dirX: number, dirY: number, reachScale: number): void {
    const dist = (0.3 + Math.random() * 2.4) * reachScale;
    const spread = (Math.random() - 0.5) * (0.28 + dist * 0.24);
    const sx = mouthX + dirX * dist + -dirY * spread;
    const sy = mouthY + dirY * dist + dirX * spread;
    const isHot = Math.random() < 0.72;
    const mesh = new THREE.Mesh(
      this.dropletGeo,
      isHot ? (Math.random() < 0.5 ? this.hazardFireCoreMat : this.hazardFireTailMat) : this.sparkGoldMat
    );
    mesh.position.set(sx, sy, (Math.random() - 0.5) * 0.3);
    this.fxGroup.add(mesh);
    this.particles.push({
      x: sx,
      y: sy,
      z: mesh.position.z,
      vx: dirX * (4.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.4,
      vy: dirY * (4.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.4,
      vz: (Math.random() - 0.5) * 1.2,
      age: 0,
      maxAge: 0.2 + Math.random() * 0.16,
      scale: 0.7 + Math.random() * 0.75,
      gravityScale: -0.15,
      mesh,
    });
  }

  private spawnEggBreakVfx(x: number, y: number): void {
    // Dos mitades de cascarón 3D girando al romperse
    for (const side of [-1, 1]) {
      const half = new THREE.Mesh(this.hazardEggHalfGeo, this.hazardEggShellMat);
      half.position.set(x + side * 0.1, y + 0.08, 0);
      half.rotation.z = side * 0.5;
      this.fxGroup.add(half);
      this.particles.push({
        x: x + side * 0.1,
        y: y + 0.08,
        z: 0,
        vx: side * (2.6 + Math.random() * 1.4),
        vy: 4.8 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 1.8,
        age: 0,
        maxAge: 0.58,
        scale: 1.0,
        gravityScale: 1.0,
        rotSpeedX: (Math.random() - 0.5) * 12,
        rotSpeedY: side * 8,
        rotSpeedZ: side * -12,
        mesh: half,
      });
    }
    // Gotas doradas de yema + onda de impacto en el suelo
    for (let j = 0; j < 7; j++) {
      const ang = (j / 7) * Math.PI * 2 + Math.random() * 0.4;
      const drop = new THREE.Mesh(this.dropletGeo, this.hazardEggYolkMat);
      drop.position.set(x, y, 0);
      this.fxGroup.add(drop);
      this.particles.push({
        x,
        y,
        z: 0,
        vx: Math.cos(ang) * (2.2 + Math.random() * 2.0),
        vy: 3.4 + Math.random() * 2.4,
        vz: Math.sin(ang) * 1.8,
        age: 0,
        maxAge: 0.38 + Math.random() * 0.18,
        scale: 0.9 + Math.random() * 0.5,
        gravityScale: 0.85,
        mesh: drop,
      });
    }
    this.spawnShockwaveRing(x, y + 0.04, 0xfef08a, 1.1);
  }

  private spawnBurst(x: number, y: number, z: number, count: number, colorHex: number, speed: number): void {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    this.disposableGeometries.push(geo);
    this.disposableMaterials.push(mat);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * speed;
      const spd = (0.4 + Math.random() * 0.7) * speed;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(angle) * spd,
        vy: Math.abs(elev) + 1.5,
        vz: Math.sin(angle) * spd * 0.5,
        age: 0,
        maxAge: 0.35 + Math.random() * 0.3,
        scale: 0.8 + Math.random() * 0.8,
        mesh,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      pt.vy -= 18 * (pt.gravityScale ?? 1) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      const life = Math.max(0, 1 - pt.age / pt.maxAge);
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      if (pt.growRate) {
        const ringScale = pt.scale * (0.55 + (1 - life) * 1.45) * Math.min(1, life * 3.2);
        pt.mesh.scale.set(ringScale, ringScale, ringScale);
      } else {
        pt.mesh.scale.setScalar(pt.scale * life);
      }
      pt.mesh.rotation.x += dt * (pt.rotSpeedX ?? 6);
      pt.mesh.rotation.y += dt * (pt.rotSpeedY ?? 5);
      if (pt.rotSpeedZ) {
        pt.mesh.rotation.z += dt * pt.rotSpeedZ;
      }

      if (pt.age >= pt.maxAge) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updateBackdrop(dt: number): void {
    const t = this.clock.elapsedTime;

    for (let i = 0; i < this.driftingClouds.length; i++) {
      const c = this.driftingClouds[i];
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 46) c.mesh.position.x = -46;
      c.mesh.position.y = c.baseY + Math.sin(t * 0.7 + c.phase) * 0.28;
    }

    if (this.starMat) {
      this.starMat.opacity = 0.62 + Math.sin(t * 1.9) * 0.2;
    }

    if (this.iceIslandGroup?.visible) {
      for (let i = 0; i < this.swayingProps.length; i++) {
        const s = this.swayingProps[i];
        s.mesh.rotation.z = s.baseRotZ + Math.sin(t * s.speed + s.phase) * s.amp;
      }
    }

    for (let i = 0; i < this.floatingProps.length; i++) {
      const f = this.floatingProps[i];
      f.mesh.position.y = f.baseY + Math.sin(t * f.speed + f.phase) * f.amp;
      f.mesh.rotation.y += f.rotSpeed * dt;
    }

    for (let i = 0; i < this.pulseMaterials.length; i++) {
      const pm = this.pulseMaterials[i];
      const pulse = pm.baseIntensity + Math.sin(t * pm.speed + pm.phase) * (pm.baseIntensity * 0.25);
      if (pm.mat instanceof THREE.MeshStandardMaterial) {
        pm.mat.emissiveIntensity = pulse;
      } else {
        pm.mat.opacity = THREE.MathUtils.clamp(pulse, 0.25, 0.95);
      }
    }

    if (this.iceIslandGroup?.visible && this.skyLightningMat) {
      this.skyLightningTimer -= dt;
      if (this.skyLightningTimer <= 0) {
        this.skyLightningMat.opacity = 0.62;
        this.thunderBoltBurst = 0.28;
        const pick = Math.floor(Math.random() * this.lightningBolts.length);
        for (let b = 0; b < this.lightningBolts.length; b++) {
          this.lightningBolts[b].visible = b === pick || (Math.random() < 0.35);
        }
        this.skyLightningTimer = 2.4 + Math.random() * 3.6;
      } else {
        this.skyLightningMat.opacity = Math.max(0, this.skyLightningMat.opacity - dt * 2.6);
        if (this.thunderBoltBurst > 0) {
          this.thunderBoltBurst = Math.max(0, this.thunderBoltBurst - dt);
          const blink = Math.floor(this.thunderBoltBurst * 35) % 2 === 0;
          if (!blink && this.thunderBoltBurst < 0.06) {
            for (const bolt of this.lightningBolts) bolt.visible = false;
          }
        } else {
          for (const bolt of this.lightningBolts) bolt.visible = false;
        }
      }
    }
  }

  private updateAmbientSnow(dt: number): void {
    const t = this.clock.elapsedTime;
    const isDesert = this.activeIslandTheme === 'desert';
    const isJungle = this.activeIslandTheme === 'jungle';
    const isTower = Boolean(LEVELS[this.levelIndex]?.isTowerClimb);
    const camCenterY = isTower ? (this.camera ? this.camera.position.y : Math.max(5.5, this.player.y + 2)) : 8.5;
    const minY = isTower ? camCenterY - 9.0 : -0.5;
    const maxY = isTower ? camCenterY + 9.5 : 17.5;

    for (let i = 0; i < this.snowData.length; i++) {
      const f = this.snowData[i];
      if (isDesert) {
        // Arena dorada soplada por el viento del desierto
        f.x += f.speed * 1.45 * dt;
        f.y -= f.speed * 0.25 * dt;
        if (f.x > 17 || f.y < minY || f.y > maxY) {
          f.x = -17;
          f.y = minY + 1.0 + Math.random() * 16.0;
        }
      } else if (isJungle) {
        // Luciérnagas y polen elevándose suavemente entre la selva
        f.y += f.speed * 0.55 * dt;
        if (f.y > maxY || f.y < minY - 1.0) {
          f.y = minY + 0.2;
          f.x = (Math.random() - 0.5) * 32;
        }
      } else {
        // Ventisca nevada en la Isla 3 con Aurora Boreal y Truenos
        f.y -= f.speed * 1.05 * dt;
        f.x += f.speed * 0.55 * dt;
        if (f.y < minY || f.y > maxY + 1.0 || f.x > 17) {
          f.y = maxY;
          f.x = (Math.random() - 0.5) * 32 - 2;
        }
      }
      const swayX = f.x + Math.sin(t * 1.6 + f.phase) * (isJungle ? 0.75 : 0.45);
      _vec3.set(swayX, f.y, f.z);
      _euler.set(t + f.phase, t * 0.7, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.setScalar(f.scale);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.snowParticles.setMatrixAt(i, _mat4);
    }
    this.snowParticles.instanceMatrix.needsUpdate = true;
  }

  private updateCamera(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;
    const def = LEVELS[this.levelIndex];

    const zExtra = this.cameraAspectZBoost;
    if (def?.isTowerClimb) {
      const topY = def.towerTopY ?? 28.8;
      // Mantiene al jugador centrado en pantalla al subir o bajar, y la lava siempre en el borde inferior sin tapar la cámara
      const lavaMinCamY = Math.max(4.8, this.towerScrollY + 4.4);
      const trackY = Math.min(topY + 3.2, Math.max(lavaMinCamY, this.player.y + 2.2));
      if (this.keyLight) {
        this.keyLight.position.y = trackY + 16.5;
        this.keyLight.target.position.y = trackY;
        this.keyLight.target.updateMatrixWorld();
      }
      if (this.cameraMode === 'dynamic') {
        const targetX = this.player.x * 0.2;
        const targetZ = 22.8 + zExtra;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 6.0, dt) + sx;
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, trackY, 6.0, dt) + sy;
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 6.0, dt);
        this.camera.lookAt(this.camera.position.x * 0.5, this.camera.position.y - 0.65, 0);
      } else {
        const fixedY = Math.min(topY + 2.8, Math.max(5.6, this.towerScrollY + 4.8, this.player.y + 1.8));
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0, 7, dt) + sx;
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, fixedY, 7, dt) + sy;
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 24.4 + zExtra, 7, dt);
        this.camera.lookAt(0, this.camera.position.y - 0.8, 0);
      }
      return;
    }

    if (this.cameraMode === 'dynamic') {
      const targetX = this.player.x * 0.24;
      const targetY = 4.6 + this.player.y * 0.36;
      const targetZ = 21.8 + zExtra;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 5.5, dt) + sx;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 5.5, dt) + sy;
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 5.5, dt);
      this.camera.lookAt(this.camera.position.x * 0.55, this.camera.position.y - 0.55, 0);
    } else {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0, 7, dt) + sx;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 6.1, 7, dt) + sy;
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 24.4 + zExtra, 7, dt);
      this.camera.lookAt(0, 5.3, 0);
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;

    // Preserva el ancho completo de la arena en móviles verticales o pantallas estrechas
    const baseHalfTanY = Math.tan(THREE.MathUtils.degToRad(21));
    const minHalfTanY = aspect < 1.45 ? 0.54 / Math.max(0.46, aspect) : baseHalfTanY;
    const nextFov = THREE.MathUtils.clamp(
      2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(baseHalfTanY, minHalfTanY))),
      42,
      64
    );
    this.camera.fov = nextFov;
    this.cameraAspectZBoost = aspect < 1.0 ? (1.0 - aspect) * 7.5 : 0;

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.worldMap?.resize(w, h);
  }

  private emitHud(): void {
    const def = LEVELS[this.levelIndex];
    const activeRemaining = this.enemies.filter((e) => e.state !== 'dead').length;
    const remaining = def?.isTowerClimb ? activeRemaining + this.towerPendingSpawns.length : activeRemaining;
    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      heroId: this.selectedHero.id,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      level: this.levelIndex + 1,
      maxLevels: LEVELS.length,
      levelName: def.name,
      chapterTitle: def.chapterTitle ?? null,
      storyText: def.storyText ?? null,
      enemiesRemaining: remaining,
      comboCount: this.comboCount,
      speedBoost: this.player?.speedTimer > 0,
      powerSnow: this.player?.powerTimer > 0,
      rangeBoost: this.player?.rangeTimer > 0,
      giantBoost: this.player?.giantTimer > 0,
      giantSeconds: this.player?.giantTimer > 0 ? Math.max(1, Math.ceil(this.player.giantTimer)) : null,
      cameraMode: this.cameraMode,
      muted: this.audio.muted,
      bannerText: this.bannerText,
      boss: this.boss
        ? {
            name: this.boss.name,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            defeatedSeconds: this.boss.hp <= 0 ? Math.max(0, Math.ceil(this.boss.defeatedTimer)) : null,
          }
        : null,
      bonusRainSeconds: this.bonusRainTimer > 0 ? Math.max(1, Math.ceil(this.bonusRainTimer)) : null,
      towerClimb: def?.isTowerClimb
        ? {
            progressPct: Math.round(
              THREE.MathUtils.clamp((this.player.y / (def.towerTopY ?? 28.8)) * 100, 0, 100)
            ),
            atSummit: this.towerSummitReached,
          }
        : null,
      timerSeconds: Math.max(0, Math.ceil(this.levelTimeRemaining)),
      ghostActive: Boolean(this.ghost),
      worldMap: this.phase === 'worldMap' && this.worldMap ? this.worldMap.getSnapshot() : null,
      customModelsLoaded: {
        player: Boolean(this.customTemplates.player),
        enemyRed: Boolean(this.customTemplates.enemyRed),
        enemyBlue: Boolean(this.customTemplates.enemyBlue),
      },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('orientationchange', this.handleResizeBound);
    document.removeEventListener('fullscreenchange', this.handleResizeBound);
    document.removeEventListener('webkitfullscreenchange', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.removeEventListener('pointermove', this.handleMapPointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.handleMapPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.handleMapPointerUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.worldMap?.dispose();
    this.audio.dispose();

    for (const id of Array.from(this.waterTrails.keys())) {
      this.disposeWaterTrail(id);
    }
    for (const id of Array.from(this.electricRigs.keys())) {
      this.disposeElectricRig(id);
    }
    for (const id of Array.from(this.windRigs.keys())) {
      this.disposeWindRig(id);
    }

    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.disposableTextures.forEach((t) => t.dispose());
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
