import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  ElementalHeroId,
  HeroDefinition,
  createHeroModelGroup,
} from './SnowBrosEngine';

// ============================================================================
// CONFIGURACIÓN PARA TUS MODELOS DE ISLAS DE BLENDER (.GLB)
// ----------------------------------------------------------------------------
// 1) Coloca tus 3 archivos .glb dentro de `public/models/` con estos nombres:
//      - public/models/island_1.glb  (objetos hijos llamados "1" .. "11")
//      - public/models/island_2.glb  (objetos hijos llamados "12" .. "22")
//      - public/models/island_3.glb  (objetos hijos llamados "23" .. "33")
// 2) Cambia `USE_EXTERNAL_ISLAND_GLB = true` para cargarlos al iniciar,
//    o cárgalos al instante desde el botón "Cargar Islas .GLB" en el mapa.
// ============================================================================
export const USE_EXTERNAL_ISLAND_GLB = false;
export const EXTERNAL_ISLAND_PATHS: Record<1 | 2 | 3, string> = {
  1: '/models/island_1.glb',
  2: '/models/island_2.glb',
  3: '/models/island_3.glb',
};

export interface WorldMapNodeMeta {
  level: number;
  island: 1 | 2 | 3;
  name: string;
  isBoss: boolean;
}

export interface WorldMapSnapshot {
  currentLevel: number;
  maxUnlockedLevel: number;
  completedCount: number;
  currentIsland: 1 | 2 | 3;
  levelName: string;
  isBoss: boolean;
  isMoving: boolean;
  overviewCamera: boolean;
  islandsLoaded: { 1: boolean; 2: boolean; 3: boolean };
}

interface NodeEntity {
  level: number;
  island: 1 | 2 | 3;
  isBoss: boolean;
  name: string;
  localPos: THREE.Vector3; // Posición relativa al grupo de la isla
  worldPos: THREE.Vector3; // Posición mundial calculada cada frame
  group: THREE.Group;
  discMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  discMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshStandardMaterial;
  badgeMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  customGlbTarget: THREE.Object3D | null;
}

interface PathSegment {
  fromLevel: number;
  toLevel: number;
  island: 1 | 2 | 3 | 'bridge';
  dots: THREE.Mesh[];
  dotMats: THREE.MeshStandardMaterial[];
}

const PROGRESS_STORAGE_KEY = 'frosty_bros_story_progress_v1';

const ISLAND_ANCHORS: Record<1 | 2 | 3, THREE.Vector3> = {
  1: new THREE.Vector3(-19.5, 0.0, 0.0),
  2: new THREE.Vector3(0.0, 1.35, -0.6),
  3: new THREE.Vector3(19.5, 2.7, 0.0),
};

// Posiciones locales demo (11 nodos por isla) sobre cada plano flotante
const DEMO_LOCAL_COORDS: THREE.Vector3[] = [
  new THREE.Vector3(-4.9, 0.08, 3.0),   // +0 (1, 12, 23)
  new THREE.Vector3(-3.3, 0.08, 2.4),   // +1
  new THREE.Vector3(-1.8, 0.08, 3.2),   // +2
  new THREE.Vector3(-0.2, 0.08, 2.1),   // +3
  new THREE.Vector3(-1.4, 0.08, 0.5),   // +4
  new THREE.Vector3(0.4, 0.08, -0.4),   // +5
  new THREE.Vector3(2.2, 0.08, 0.8),    // +6
  new THREE.Vector3(3.6, 0.08, -0.5),   // +7
  new THREE.Vector3(2.0, 0.08, -2.1),   // +8
  new THREE.Vector3(3.7, 0.08, -2.9),   // +9
  new THREE.Vector3(5.0, 0.14, -1.6),   // +10 (Jefe: 11, 22, 33)
];

// Helpers matemáticos reutilizables fuera del loop (Zero GC)
const _rayOrigin = new THREE.Vector3();
const _rayDown = new THREE.Vector3(0, -1, 0);
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpWalk = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _box = new THREE.Box3();
const _boxCenter = new THREE.Vector3();
const _boxSize = new THREE.Vector3();

function createNumberBadgeTexture(num: number, isBoss: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = isBoss ? '#991b1b' : '#0f172a';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = isBoss ? '#fbbf24' : '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px Outfit, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDemoIslandTexture(island: 1 | 2 | 3): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const palettes = {
    1: { base: '#d99b43', accent: '#f6c770', grid: 'rgba(120, 53, 15, 0.14)' },
    2: { base: '#2c8a56', accent: '#53b87a', grid: 'rgba(6, 78, 59, 0.16)' },
    3: { base: '#7cb5d9', accent: '#d8f1ff', grid: 'rgba(15, 23, 42, 0.12)' },
  }[island];

  ctx.fillStyle = palettes.base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const x = (i * 59) % 240;
    const y = (i * 97) % 240;
    ctx.fillStyle = palettes.accent;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 10 + (i % 14), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = palettes.grid;
  ctx.lineWidth = 2;
  for (let p = 32; p < 256; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export class WorldMapController {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private renderer: THREE.WebGLRenderer;
  private levelMetas: WorldMapNodeMeta[];
  private onStateChange: () => void;
  private onStepSfx: (isJump: boolean) => void;

  private islandRoots: Record<1 | 2 | 3, THREE.Group>;
  private islandDemoGroups: Record<1 | 2 | 3, THREE.Group>;
  private islandCustomGroups: Record<1 | 2 | 3, THREE.Group | null> = { 1: null, 2: null, 3: null };
  private islandSurfaces: Record<1 | 2 | 3, THREE.Object3D[]> = { 1: [], 2: [], 3: [] };
  private islandsLoaded: { 1: boolean; 2: boolean; 3: boolean } = { 1: false, 2: false, 3: false };

  private nodes: NodeEntity[] = [];
  private pathSegments: PathSegment[] = [];
  private clickableObjects: THREE.Object3D[] = [];
  private customClickables: Record<1 | 2 | 3, THREE.Object3D[]> = { 1: [], 2: [], 3: [] };
  private clouds: THREE.Group[] = [];

  private heroGroup!: THREE.Group;
  private heroDisposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] } = {
    geometries: [],
    materials: [],
  };
  private currentHeroId: ElementalHeroId = 'snow';

  private currentLevel = 1;
  private maxUnlockedLevel = 1;
  private completedLevels = new Set<number>();
  private hoveredLevel: number | null = null;
  private overviewCamera = false;

  // Cola de desplazamiento paso a paso por raycast linear o salto entre islas
  private routeQueue: number[] = [];
  private activeSegment: {
    from: number;
    to: number;
    t: number;
    duration: number;
    dist: number;
    isIslandJump: boolean;
  } | null = null;

  private raycaster = new THREE.Raycaster();
  private surfaceRaycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;

  private gltfLoader = new GLTFLoader();
  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];
  private disposableTextures: THREE.Texture[] = [];

  private camTargetPos = new THREE.Vector3(-19.5, 11.5, 16.5);
  private camLookAt = new THREE.Vector3(-19.5, 0.5, 0);

  constructor(
    renderer: THREE.WebGLRenderer,
    environment: THREE.Texture | null,
    levelMetas: WorldMapNodeMeta[],
    initialHero: HeroDefinition,
    onStateChange: () => void,
    onStepSfx: (isJump: boolean) => void
  ) {
    this.renderer = renderer;
    this.levelMetas = levelMetas;
    this.currentHeroId = initialHero.id;
    this.onStateChange = onStateChange;
    this.onStepSfx = onStepSfx;

    this.loadProgress();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2d6aa6');
    this.scene.fog = new THREE.FogExp2('#2d6aa6', 0.0085);
    if (environment) {
      this.scene.environment = environment;
    }

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.5, 220);
    this.camera.position.copy(this.camTargetPos);
    this.camera.lookAt(this.camLookAt);

    this.setupAtmosphereAndLighting();

    this.islandRoots = {
      1: new THREE.Group(),
      2: new THREE.Group(),
      3: new THREE.Group(),
    };
    this.islandDemoGroups = {
      1: new THREE.Group(),
      2: new THREE.Group(),
      3: new THREE.Group(),
    };

    ([1, 2, 3] as const).forEach((isl) => {
      const root = this.islandRoots[isl];
      root.position.copy(ISLAND_ANCHORS[isl]);
      this.scene.add(root);
      this.buildDemoIsland(isl);
    });

    this.buildAllNodes();
    this.buildAllPaths();
    this.setHero(initialHero);
    this.snapHeroToNode(this.currentLevel);
    this.refreshNodeVisuals();

    if (USE_EXTERNAL_ISLAND_GLB) {
      void this.tryAutoloadExternalIslands();
    }
  }

  private setupAtmosphereAndLighting(): void {
    const skyGeo = new THREE.SphereGeometry(120, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#143b70') },
        uMid: { value: new THREE.Color('#3b82c4') },
        uBot: { value: new THREE.Color('#a8d8ff') },
      },
      vertexShader: `
        varying float vH;
        void main() {
          vH = normalize(position).y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        varying float vH;
        void main() {
          float t = clamp(vH * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uBot, uMid, smoothstep(0.32, 0.62, t));
          col = mix(col, uTop, smoothstep(0.62, 0.96, t));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.disposableGeometries.push(skyGeo);
    this.disposableMaterials.push(skyMat);
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e3a5f, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4dc, 1.85);
    sun.position.set(14, 28, 22);
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.85);
    rim.position.set(-22, 14, -18);
    this.scene.add(rim);

    // Nubes flotantes alrededor de las 3 islas
    const cloudGeo = new THREE.SphereGeometry(1, 12, 10);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.88,
    });
    this.disposableGeometries.push(cloudGeo);
    this.disposableMaterials.push(cloudMat);

    for (let i = 0; i < 16; i++) {
      const grp = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(cloudGeo, cloudMat);
        puff.position.set((p - (puffs - 1) * 0.5) * 1.35, Math.sin(p * 1.4) * 0.3, (p % 2) * 0.4);
        const s = 1.05 + (p === 1 ? 0.5 : 0.15);
        puff.scale.set(s * 1.25, s * 0.72, s);
        grp.add(puff);
      }
      grp.position.set(
        -34 + (i / 15) * 68,
        -4.5 + Math.sin(i * 2.1) * 3.8,
        -11 - (i % 4) * 5.2
      );
      grp.userData.baseX = grp.position.x;
      grp.userData.baseY = grp.position.y;
      grp.userData.phase = i * 0.7;
      this.clouds.push(grp);
      this.scene.add(grp);
    }
  }

  private buildDemoIsland(island: 1 | 2 | 3): void {
    const demoGroup = this.islandDemoGroups[island];
    const root = this.islandRoots[island];

    const tex = createDemoIslandTexture(island);
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.disposableTextures.push(tex);

    const topColors = {
      1: 0xf0be6f,
      2: 0x4ca96e,
      3: 0xd9f1ff,
    }[island];

    const baseColors = {
      1: 0x92400e,
      2: 0x3f2e21,
      3: 0x3b668c,
    }[island];

    // Plano superior demo donde se posan los círculos de nivel (1..11, 12..22, 23..33)
    const planeGeo = new THREE.BoxGeometry(13.2, 0.34, 8.8);
    const planeMat = new THREE.MeshStandardMaterial({
      color: topColors,
      map: tex,
      roughness: 0.72,
      metalness: 0.05,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.position.y = -0.17;
    planeMesh.receiveShadow = true;

    // Base flotante rocosa bajo el plano demo
    const hullGeo = new THREE.CylinderGeometry(6.3, 2.3, 2.8, 7);
    const hullMat = new THREE.MeshStandardMaterial({
      color: baseColors,
      roughness: 0.88,
      metalness: 0.08,
    });
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.position.y = -1.72;
    hullMesh.scale.set(1.06, 1.0, 0.72);

    // Anillo sutil elemental alrededor del borde
    const rimColors = { 1: 0xf59e0b, 2: 0x10b981, 3: 0x38bdf8 }[island];
    const borderGeo = new THREE.BoxGeometry(13.45, 0.14, 9.05);
    const borderMat = new THREE.MeshStandardMaterial({
      color: rimColors,
      emissive: rimColors,
      emissiveIntensity: 0.2,
      roughness: 0.4,
    });
    const borderMesh = new THREE.Mesh(borderGeo, borderMat);
    borderMesh.position.y = -0.36;

    this.disposableGeometries.push(planeGeo, hullGeo, borderGeo);
    this.disposableMaterials.push(planeMat, hullMat, borderMat);

    demoGroup.add(planeMesh, hullMesh, borderMesh);
    root.add(demoGroup);
    this.islandSurfaces[island] = [planeMesh];
  }

  private buildAllNodes(): void {
    const discGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.12, 24);
    const bossDiscGeo = new THREE.CylinderGeometry(0.76, 0.82, 0.16, 24);
    const ringGeo = new THREE.TorusGeometry(0.64, 0.06, 8, 28);
    const bossRingGeo = new THREE.TorusGeometry(0.86, 0.075, 8, 28);
    const badgeGeo = new THREE.CircleGeometry(0.46, 24);
    const hitGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.9, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    this.disposableGeometries.push(discGeo, bossDiscGeo, ringGeo, bossRingGeo, badgeGeo, hitGeo);
    this.disposableMaterials.push(hitMat);

    for (let i = 0; i < this.levelMetas.length; i++) {
      const meta = this.levelMetas[i];
      const idxOnIsland = (meta.level - 1) % 11;
      const localPos = DEMO_LOCAL_COORDS[idxOnIsland].clone();

      const grp = new THREE.Group();
      grp.position.copy(localPos);

      const discMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.42,
        metalness: 0.18,
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x1e293b,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });

      const discMesh = new THREE.Mesh(meta.isBoss ? bossDiscGeo : discGeo, discMat);
      discMesh.position.y = 0.06;

      const ringMesh = new THREE.Mesh(meta.isBoss ? bossRingGeo : ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.12;

      const badgeTex = createNumberBadgeTexture(meta.level, meta.isBoss);
      badgeTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      const badgeMat = new THREE.MeshBasicMaterial({
        map: badgeTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
      badgeMesh.rotation.x = -Math.PI / 2;
      badgeMesh.position.y = meta.isBoss ? 0.165 : 0.135;

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.35;
      hitMesh.userData.mapLevel = meta.level;

      this.disposableTextures.push(badgeTex);
      this.disposableMaterials.push(discMat, ringMat, badgeMat);

      grp.add(discMesh, ringMesh, badgeMesh, hitMesh);
      this.islandRoots[meta.island].add(grp);
      this.clickableObjects.push(hitMesh);

      const worldPos = localPos.clone().add(this.islandRoots[meta.island].position);
      this.nodes.push({
        level: meta.level,
        island: meta.island,
        isBoss: meta.isBoss,
        name: meta.name,
        localPos,
        worldPos,
        group: grp,
        discMesh,
        ringMesh,
        discMat,
        ringMat,
        badgeMat,
        hitMesh,
        customGlbTarget: null,
      });
    }
  }

  private buildAllPaths(): void {
    const dotGeo = new THREE.SphereGeometry(0.11, 8, 8);
    this.disposableGeometries.push(dotGeo);

    for (let i = 0; i < this.nodes.length - 1; i++) {
      const a = this.nodes[i];
      const b = this.nodes[i + 1];
      const isBridge = a.island !== b.island;
      const count = isBridge ? 11 : 10;
      const dots: THREE.Mesh[] = [];
      const dotMats: THREE.MeshStandardMaterial[] = [];

      for (let d = 1; d <= count; d++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0x0f172a,
          emissiveIntensity: 0.25,
          roughness: 0.35,
        });
        const mesh = new THREE.Mesh(dotGeo, mat);
        if (isBridge) {
          this.scene.add(mesh);
        } else {
          this.islandRoots[a.island].add(mesh);
        }
        dots.push(mesh);
        dotMats.push(mat);
        this.disposableMaterials.push(mat);
      }

      const seg: PathSegment = {
        fromLevel: a.level,
        toLevel: b.level,
        island: isBridge ? 'bridge' : a.island,
        dots,
        dotMats,
      };
      this.pathSegments.push(seg);
      this.layoutPathSegment(seg);
    }
  }

  private layoutPathSegment(seg: PathSegment): void {
    const a = this.nodes[seg.fromLevel - 1];
    const b = this.nodes[seg.toLevel - 1];
    const isBridge = seg.island === 'bridge';
    const total = seg.dots.length;

    if (isBridge) {
      this.islandRoots[a.island].updateMatrixWorld();
      this.islandRoots[b.island].updateMatrixWorld();
      _tmpA.copy(a.localPos).add(this.islandRoots[a.island].position);
      _tmpB.copy(b.localPos).add(this.islandRoots[b.island].position);
      for (let i = 0; i < total; i++) {
        const t = (i + 1) / (total + 1);
        const mesh = seg.dots[i];
        mesh.visible = true;
        mesh.position.lerpVectors(_tmpA, _tmpB, t);
        mesh.position.y += Math.sin(t * Math.PI) * 3.1;
      }
      return;
    }

    const dist = a.localPos.distanceTo(b.localPos);
    const activeCount = Math.min(total, Math.max(2, Math.round(dist * 1.45)));
    for (let i = 0; i < total; i++) {
      const mesh = seg.dots[i];
      if (i >= activeCount) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const t = (i + 1) / (activeCount + 1);
      mesh.position.lerpVectors(a.localPos, b.localPos, t);
      const surfaceY = this.sampleIslandLocalSurfaceY(a.island, mesh.position.x, mesh.position.z, mesh.position.y);
      mesh.position.y = surfaceY + 0.08;
    }
  }

  /**
   * Raycast lineal hacia abajo sobre la superficie de la isla (plano demo o .glb de Blender)
   */
  private sampleIslandLocalSurfaceY(
    island: 1 | 2 | 3,
    localX: number,
    localZ: number,
    fallbackY: number
  ): number {
    const root = this.islandRoots[island];
    const surfaces = this.islandSurfaces[island];
    if (!surfaces || surfaces.length === 0) return fallbackY;

    root.updateMatrixWorld(true);
    _rayOrigin.set(localX, 24, localZ).add(root.position);
    this.surfaceRaycaster.set(_rayOrigin, _rayDown);
    const hits = this.surfaceRaycaster.intersectObjects(surfaces, true);
    if (hits.length > 0) {
      return hits[0].point.y - root.position.y;
    }
    return fallbackY;
  }

  private snapHeroToNode(level: number): void {
    const node = this.nodes[THREE.MathUtils.clamp(level - 1, 0, this.nodes.length - 1)];
    if (!node || !this.heroGroup) return;
    const root = this.islandRoots[node.island];
    this.heroGroup.position.set(
      root.position.x + node.localPos.x,
      root.position.y + node.localPos.y + 0.14,
      root.position.z + node.localPos.z
    );
  }

  private refreshNodeVisuals(): void {
    for (const node of this.nodes) {
      const isCurrent = node.level === this.currentLevel;
      const isCompleted = this.completedLevels.has(node.level);
      const isUnlocked = node.level <= this.maxUnlockedLevel;
      const isHovered = node.level === this.hoveredLevel && isUnlocked;

      if (isCurrent) {
        node.discMat.color.setHex(0x0ea5e9);
        node.ringMat.color.setHex(0xfef08a);
        node.ringMat.emissive.setHex(0xf59e0b);
        node.ringMat.emissiveIntensity = 0.95;
        node.badgeMat.opacity = 1.0;
      } else if (isCompleted) {
        node.discMat.color.setHex(0x10b981);
        node.ringMat.color.setHex(0xfbbf24);
        node.ringMat.emissive.setHex(0x059669);
        node.ringMat.emissiveIntensity = isHovered ? 0.9 : 0.45;
        node.badgeMat.opacity = 1.0;
      } else if (isUnlocked) {
        node.discMat.color.setHex(node.isBoss ? 0xdc2626 : 0x38bdf8);
        node.ringMat.color.setHex(node.isBoss ? 0xfbbf24 : 0xe0f2fe);
        node.ringMat.emissive.setHex(node.isBoss ? 0xef4444 : 0x0284c7);
        node.ringMat.emissiveIntensity = isHovered ? 0.95 : 0.55;
        node.badgeMat.opacity = 1.0;
      } else {
        node.discMat.color.setHex(0x334155);
        node.ringMat.color.setHex(0x475569);
        node.ringMat.emissive.setHex(0x0f172a);
        node.ringMat.emissiveIntensity = 0.15;
        node.badgeMat.opacity = 0.55;
      }

      const targetScale = isHovered ? 1.18 : isCurrent ? 1.1 : 1.0;
      node.group.scale.setScalar(targetScale);
    }

    for (const seg of this.pathSegments) {
      const unlocked = seg.toLevel <= this.maxUnlockedLevel;
      for (const mat of seg.dotMats) {
        if (unlocked) {
          mat.color.setHex(seg.island === 'bridge' ? 0x7dd3fc : 0xfde047);
          mat.emissive.setHex(seg.island === 'bridge' ? 0x0ea5e9 : 0xf59e0b);
          mat.emissiveIntensity = 0.72;
        } else {
          mat.color.setHex(0x475569);
          mat.emissive.setHex(0x0f172a);
          mat.emissiveIntensity = 0.15;
        }
      }
    }
  }

  public setHero(hero: HeroDefinition): void {
    this.currentHeroId = hero.id;
    const prevPos = this.heroGroup ? this.heroGroup.position.clone() : new THREE.Vector3();
    if (this.heroGroup) {
      this.scene.remove(this.heroGroup);
      this.heroDisposables.geometries.forEach((g) => g.dispose());
      this.heroDisposables.materials.forEach((m) => m.dispose());
    }
    const built = createHeroModelGroup(hero);
    this.heroGroup = built.group;
    this.heroGroup.scale.setScalar(0.86);
    this.heroDisposables = built.disposables;
    this.scene.add(this.heroGroup);
    if (prevPos.lengthSq() > 0) {
      this.heroGroup.position.copy(prevPos);
    } else {
      this.snapHeroToNode(this.currentLevel);
    }
  }

  public syncHeroIfNeeded(hero: HeroDefinition): void {
    if (hero.id !== this.currentHeroId) {
      this.setHero(hero);
    }
  }

  public getSnapshot(): WorldMapSnapshot {
    const node = this.nodes[this.currentLevel - 1] || this.nodes[0];
    return {
      currentLevel: this.currentLevel,
      maxUnlockedLevel: this.maxUnlockedLevel,
      completedCount: this.completedLevels.size,
      currentIsland: node.island,
      levelName: node.name,
      isBoss: node.isBoss,
      isMoving: Boolean(this.activeSegment || this.routeQueue.length > 0),
      overviewCamera: this.overviewCamera,
      islandsLoaded: { ...this.islandsLoaded },
    };
  }

  public getCurrentLevelIndex(): number {
    return THREE.MathUtils.clamp(this.currentLevel - 1, 0, this.nodes.length - 1);
  }

  public toggleOverviewCamera(): void {
    this.overviewCamera = !this.overviewCamera;
    this.onStateChange();
  }

  public stepDirection(delta: -1 | 1): boolean {
    const base =
      this.routeQueue.length > 0
        ? this.routeQueue[this.routeQueue.length - 1]
        : this.activeSegment
        ? this.activeSegment.to
        : this.currentLevel;
    const next = base + delta;
    if (next < 1 || next > this.maxUnlockedLevel) {
      return false;
    }
    return this.moveToLevel(next);
  }

  public moveToLevel(targetLevel: number): boolean {
    const clamped = THREE.MathUtils.clamp(targetLevel, 1, this.nodes.length);
    if (clamped > this.maxUnlockedLevel) {
      return false;
    }

    const startNode = this.activeSegment ? this.activeSegment.to : this.currentLevel;
    if (clamped === startNode && this.routeQueue.length === 0) {
      return true;
    }

    const queue: number[] = [];
    const step = clamped > startNode ? 1 : -1;
    for (let lvl = startNode + step; step > 0 ? lvl <= clamped : lvl >= clamped; lvl += step) {
      queue.push(lvl);
    }
    this.routeQueue = queue;

    if (!this.activeSegment && this.routeQueue.length > 0) {
      this.beginNextSegment(this.currentLevel, this.routeQueue.shift()!);
    }
    this.onStateChange();
    return true;
  }

  private beginNextSegment(fromLevel: number, toLevel: number): void {
    const a = this.nodes[fromLevel - 1];
    const b = this.nodes[toLevel - 1];
    const isIslandJump = a.island !== b.island;
    const rootA = this.islandRoots[a.island];
    const rootB = this.islandRoots[b.island];
    _tmpA.copy(a.localPos).add(rootA.position);
    _tmpB.copy(b.localPos).add(rootB.position);
    const dist = _tmpA.distanceTo(_tmpB);
    this.activeSegment = {
      from: fromLevel,
      to: toLevel,
      t: 0,
      duration: isIslandJump
        ? THREE.MathUtils.clamp(0.78 + dist * 0.018, 0.85, 1.32)
        : THREE.MathUtils.clamp(dist * 0.145, 0.22, 0.94),
      dist,
      isIslandJump,
    };
    this.onStepSfx(isIslandJump);
  }

  public markLevelCleared(clearedLevel: number): void {
    this.completedLevels.add(clearedLevel);
    const nextLevel = Math.min(this.nodes.length, clearedLevel + 1);
    const hadUnlocked = nextLevel <= this.maxUnlockedLevel;
    this.maxUnlockedLevel = Math.max(this.maxUnlockedLevel, nextLevel);
    this.currentLevel = clearedLevel;
    this.routeQueue = [];
    this.activeSegment = null;
    this.snapHeroToNode(clearedLevel);
    this.saveProgress();
    this.refreshNodeVisuals();

    // Al vencer o despejar un nivel, camina o salta automáticamente al siguiente punto (ej. 11 -> 12 isla 2)
    if (nextLevel > clearedLevel && (!hadUnlocked || clearedLevel === 11 || clearedLevel === 22)) {
      this.moveToLevel(nextLevel);
    } else {
      this.onStateChange();
    }
  }

  public handlePointerMove(clientX: number, clientY: number, dom: HTMLElement): boolean {
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return this.hoveredLevel !== null;
    this.lastHoverCheck = now;

    const hitLevel = this.raycastNodeAt(clientX, clientY, dom);
    if (hitLevel !== this.hoveredLevel) {
      this.hoveredLevel = hitLevel;
      this.refreshNodeVisuals();
    }
    return Boolean(hitLevel && hitLevel <= this.maxUnlockedLevel);
  }

  public handlePointerClick(clientX: number, clientY: number, dom: HTMLElement): {
    clickedLevel: number | null;
    unlocked: boolean;
    alreadySelected: boolean;
  } {
    const hitLevel = this.raycastNodeAt(clientX, clientY, dom);
    if (!hitLevel) {
      return { clickedLevel: null, unlocked: false, alreadySelected: false };
    }
    if (hitLevel > this.maxUnlockedLevel) {
      return { clickedLevel: hitLevel, unlocked: false, alreadySelected: false };
    }
    const alreadySelected =
      hitLevel === this.currentLevel && !this.activeSegment && this.routeQueue.length === 0;
    this.moveToLevel(hitLevel);
    return { clickedLevel: hitLevel, unlocked: true, alreadySelected };
  }

  private raycastNodeAt(clientX: number, clientY: number, dom: HTMLElement): number | null {
    const rect = dom.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableObjects, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData.mapLevel === 'number') {
          return cur.userData.mapLevel;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  // ==========================================================================
  // CARGA DE ISLAS .GLB DE BLENDER (BUSCA OBJETOS LLAMADOS "1".."11", "12".."22", "23".."33")
  // ==========================================================================
  private async tryAutoloadExternalIslands(): Promise<void> {
    for (const island of [1, 2, 3] as const) {
      try {
        const res = await fetch(EXTERNAL_ISLAND_PATHS[island]);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        await this.applyIslandGlbBuffer(island, buf);
      } catch {
        // Mantiene la isla demo si no existe el archivo externo
      }
    }
  }

  public async loadIslandGlbFromFile(
    island: 1 | 2 | 3,
    file: File
  ): Promise<{ foundNodes: number[] }> {
    const buffer = await file.arrayBuffer();
    return this.applyIslandGlbBuffer(island, buffer);
  }

  private applyIslandGlbBuffer(
    island: 1 | 2 | 3,
    buffer: ArrayBuffer
  ): Promise<{ foundNodes: number[] }> {
    return new Promise((resolve, reject) => {
      this.gltfLoader.parse(
        buffer,
        '',
        (gltf) => {
          const model = gltf.scene;
          const root = this.islandRoots[island];

          // Normaliza tamaño del mapa de Blender para que encaje limpio en la isla (~13.5u ancho)
          _box.setFromObject(model);
          _box.getCenter(_boxCenter);
          _box.getSize(_boxSize);
          const span = Math.max(_boxSize.x, _boxSize.z, 0.001);
          const normScale = 13.8 / span;
          model.scale.multiplyScalar(normScale);
          model.position.set(
            -_boxCenter.x * normScale,
            -_box.min.y * normScale - 0.5,
            -_boxCenter.z * normScale
          );
          model.updateMatrixWorld(true);

          if (this.islandCustomGroups[island]) {
            root.remove(this.islandCustomGroups[island]!);
          }
          if (this.customClickables[island].length > 0) {
            const stale = new Set(this.customClickables[island]);
            this.clickableObjects = this.clickableObjects.filter((c) => !stale.has(c));
            this.customClickables[island] = [];
          }
          this.islandDemoGroups[island].visible = false;
          this.islandCustomGroups[island] = model;
          root.add(model);

          const startLvl = (island - 1) * 11 + 1;
          const endLvl = island * 11;
          const surfaceMeshes: THREE.Object3D[] = [];
          const foundMap = new Map<number, THREE.Object3D>();

          model.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.receiveShadow = true;
              mesh.castShadow = true;
              surfaceMeshes.push(mesh);
            }
            const parsed = this.parseBlenderNodeLevel(obj.name, startLvl, endLvl);
            if (parsed !== null) {
              // Prioriza coincidencia exacta del nombre ("1", "2", ... "12")
              const exact = obj.name.trim() === String(parsed);
              if (!foundMap.has(parsed) || exact) {
                foundMap.set(parsed, obj);
              }
            }
          });

          this.islandSurfaces[island] = surfaceMeshes.length > 0 ? surfaceMeshes : [model];

          const foundNodes: number[] = [];
          root.updateMatrixWorld(true);

          for (const [lvl, obj] of foundMap.entries()) {
            const node = this.nodes[lvl - 1];
            if (!node) continue;

            _box.setFromObject(obj);
            _box.getCenter(_boxCenter);
            const localX = _boxCenter.x - root.position.x;
            const localZ = _boxCenter.z - root.position.z;

            // Raycast directo hacia abajo sobre la malla específica del nivel ("1", "2", ...)
            _rayOrigin.set(_boxCenter.x, _box.max.y + 1.5, _boxCenter.z);
            this.surfaceRaycaster.set(_rayOrigin, _rayDown);
            const directHits = this.surfaceRaycaster.intersectObject(obj, true);
            let localY =
              directHits.length > 0
                ? directHits[0].point.y - root.position.y
                : this.sampleIslandLocalSurfaceY(island, localX, localZ, _box.max.y - root.position.y);

            node.localPos.set(localX, localY + 0.04, localZ);
            node.group.position.copy(node.localPos);

            obj.traverse((child) => {
              child.userData.mapLevel = lvl;
              this.clickableObjects.push(child);
              this.customClickables[island].push(child);
            });
            node.customGlbTarget = obj;
            foundNodes.push(lvl);
          }

          for (const seg of this.pathSegments) {
            this.layoutPathSegment(seg);
          }

          this.islandsLoaded[island] = true;
          this.snapHeroToNode(this.currentLevel);
          this.refreshNodeVisuals();
          this.onStateChange();
          resolve({ foundNodes: foundNodes.sort((a, b) => a - b) });
        },
        (err) => reject(err)
      );
    });
  }

  private parseBlenderNodeLevel(rawName: string, minLvl: number, maxLvl: number): number | null {
    const clean = rawName.trim();
    if (/^\d+$/.test(clean)) {
      const n = parseInt(clean, 10);
      return n >= minLvl && n <= maxLvl ? n : null;
    }
    const match = clean.match(/^(?:nivel|level|nodo|node)?[_\-\s]*(\d+)(?:\.\d+)?$/i);
    if (match) {
      const n = parseInt(match[1], 10);
      return n >= minLvl && n <= maxLvl ? n : null;
    }
    return null;
  }

  public resize(width: number, height: number): void {
    const aspect = Math.max(0.45, width / Math.max(1, height));
    this.camera.aspect = aspect;
    const baseHalfTanY = Math.tan(THREE.MathUtils.degToRad(22));
    const minHalfTanY = aspect < 1.35 ? 0.56 / aspect : baseHalfTanY;
    this.camera.fov = THREE.MathUtils.clamp(
      2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(baseHalfTanY, minHalfTanY))),
      44,
      68
    );
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number, elapsed: number): void {
    // Flotación suave de las 3 islas
    ([1, 2, 3] as const).forEach((isl) => {
      const base = ISLAND_ANCHORS[isl];
      const bob = Math.sin(elapsed * 1.15 + isl * 1.8) * 0.16;
      this.islandRoots[isl].position.y = base.y + bob;
    });

    // Nubes flotando
    for (const c of this.clouds) {
      c.position.x = c.userData.baseX + Math.sin(elapsed * 0.14 + c.userData.phase) * 2.2;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 0.45 + c.userData.phase) * 0.35;
    }

    // Actualiza puentes si las islas flotan
    for (const seg of this.pathSegments) {
      if (seg.island === 'bridge') {
        this.layoutPathSegment(seg);
      }
    }

    // Avance lineal por raycast entre puntos o salto parabólico entre islas
    if (this.activeSegment && this.heroGroup) {
      this.activeSegment.t += dt / this.activeSegment.duration;
      const t = Math.min(1, this.activeSegment.t);
      const a = this.nodes[this.activeSegment.from - 1];
      const b = this.nodes[this.activeSegment.to - 1];
      const rootA = this.islandRoots[a.island];
      const rootB = this.islandRoots[b.island];

      if (this.activeSegment.isIslandJump) {
        _tmpA.copy(a.localPos).add(rootA.position);
        _tmpB.copy(b.localPos).add(rootB.position);
        _tmpWalk.lerpVectors(_tmpA, _tmpB, t);
        const jumpArc = Math.sin(t * Math.PI) * Math.max(4.8, this.activeSegment.dist * 0.25);
        this.heroGroup.position.set(_tmpWalk.x, _tmpWalk.y + jumpArc + 0.14, _tmpWalk.z);
        this.heroGroup.rotation.x = t * Math.PI * 2;
      } else {
        _tmpWalk.lerpVectors(a.localPos, b.localPos, t);
        const surfaceY = this.sampleIslandLocalSurfaceY(
          a.island,
          _tmpWalk.x,
          _tmpWalk.z,
          _tmpWalk.y
        );
        const hopAmp = Math.min(0.82, 0.24 + this.activeSegment.dist * 0.055);
        const hop = Math.sin(t * Math.PI) * hopAmp;
        this.heroGroup.position.set(
          rootA.position.x + _tmpWalk.x,
          rootA.position.y + surfaceY + hop + 0.14,
          rootA.position.z + _tmpWalk.z
        );
        this.heroGroup.rotation.x = 0;
      }

      const dx = (rootB.position.x + b.localPos.x) - (rootA.position.x + a.localPos.x);
      const dz = (rootB.position.z + b.localPos.z) - (rootA.position.z + a.localPos.z);
      if (dx * dx + dz * dz > 0.001) {
        const targetYaw = Math.atan2(dx, dz);
        this.heroGroup.rotation.y = targetYaw;
      }

      if (t >= 1) {
        this.currentLevel = this.activeSegment.to;
        this.heroGroup.rotation.x = 0;
        this.activeSegment = null;
        this.refreshNodeVisuals();

        if (this.routeQueue.length > 0) {
          this.beginNextSegment(this.currentLevel, this.routeQueue.shift()!);
        } else {
          this.snapHeroToNode(this.currentLevel);
          this.onStateChange();
        }
      }
    } else if (this.heroGroup) {
      // Respiración en el nodo actual respetando la flotación de la isla
      const node = this.nodes[this.currentLevel - 1];
      const root = this.islandRoots[node.island];
      this.heroGroup.position.set(
        root.position.x + node.localPos.x,
        root.position.y + node.localPos.y + 0.14 + Math.abs(Math.sin(elapsed * 3.1)) * 0.12,
        root.position.z + node.localPos.z
      );
      this.heroGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.25;
      this.heroGroup.rotation.x = 0;
    }

    // Cámara suave: vista panorámica de las 3 islas o seguimiento cercano al jugador
    if (this.overviewCamera) {
      _tmpA.set(0, 22.5, 43.0);
      _tmpB.set(0, 1.2, 0);
    } else if (this.heroGroup) {
      _tmpA.set(
        this.heroGroup.position.x * 0.82,
        this.heroGroup.position.y + 9.2,
        this.heroGroup.position.z + 13.8
      );
      _tmpB.set(
        this.heroGroup.position.x * 0.9,
        this.heroGroup.position.y + 0.3,
        this.heroGroup.position.z * 0.65
      );
    }

    this.camTargetPos.x = THREE.MathUtils.damp(this.camTargetPos.x, _tmpA.x, 5.0, dt);
    this.camTargetPos.y = THREE.MathUtils.damp(this.camTargetPos.y, _tmpA.y, 5.0, dt);
    this.camTargetPos.z = THREE.MathUtils.damp(this.camTargetPos.z, _tmpA.z, 5.0, dt);

    this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, _tmpB.x, 5.5, dt);
    this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, _tmpB.y, 5.5, dt);
    this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, _tmpB.z, 5.5, dt);

    this.camera.position.copy(this.camTargetPos);
    this.camera.lookAt(this.camLookAt);
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        maxUnlockedLevel?: number;
        completedLevels?: number[];
        currentLevel?: number;
      };
      if (typeof parsed.maxUnlockedLevel === 'number') {
        this.maxUnlockedLevel = THREE.MathUtils.clamp(parsed.maxUnlockedLevel, 1, this.levelMetas.length);
      }
      if (Array.isArray(parsed.completedLevels)) {
        for (const lvl of parsed.completedLevels) {
          if (typeof lvl === 'number' && lvl >= 1 && lvl <= this.levelMetas.length) {
            this.completedLevels.add(lvl);
          }
        }
      }
      if (typeof parsed.currentLevel === 'number') {
        this.currentLevel = THREE.MathUtils.clamp(parsed.currentLevel, 1, this.maxUnlockedLevel);
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          maxUnlockedLevel: this.maxUnlockedLevel,
          completedLevels: Array.from(this.completedLevels),
          currentLevel: this.currentLevel,
        })
      );
    } catch {
      // Ignorar errores de cuota
    }
  }

  public dispose(): void {
    this.heroDisposables.geometries.forEach((g) => g.dispose());
    this.heroDisposables.materials.forEach((m) => m.dispose());
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.disposableTextures.forEach((t) => t.dispose());
  }
}
