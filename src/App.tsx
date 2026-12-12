import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Crown,
  Droplets,
  Heart,
  Home,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Snowflake,
  Sparkles,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  CustomModelTarget,
  ElementalHeroId,
  GameMode,
  HERO_ROSTER,
  HeroDefinition,
  HudSnapshot,
  SnowBrosEngine,
  createHeroModelGroup,
} from './SnowBrosEngine';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'arcade',
  heroId: 'snow',
  score: 0,
  highScore: 0,
  lives: 3,
  level: 1,
  maxLevels: 33,
  levelName: 'Sendero de Rampas',
  chapterTitle: null,
  storyText: null,
  enemiesRemaining: 6,
  comboCount: 0,
  speedBoost: false,
  powerSnow: false,
  rangeBoost: false,
  giantBoost: false,
  giantSeconds: null,
  cameraMode: 'dynamic',
  muted: false,
  bannerText: null,
  bonusRainSeconds: null,
  towerClimb: null,
  timerSeconds: 180,
  ghostActive: false,
  worldMap: null,
  boss: null,
  customModelsLoaded: {
    player: false,
    enemyRed: false,
    enemyBlue: false,
  },
};

function formatClock(totalSeconds: number | null): string {
  const sec = Math.max(0, totalSeconds ?? 0);
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function HeroElementIcon({ id, className }: { id: ElementalHeroId; className?: string }) {
  if (id === 'water') return <Droplets className={className} />;
  if (id === 'electric') return <Zap className={className} />;
  if (id === 'wind') return <Wind className={className} />;
  return <Snowflake className={className} />;
}

// ============================================================================
// LIENZO DE NIEVE INTERACTIVA (FONDO LUMINOSO DE NIEVE REAL)
// ============================================================================
function InteractiveSnowBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = 220;
    const rows = 124;
    const total = cols * rows;
    const heightMap = new Float32Array(total);
    const grainMap = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      heightMap[i] = 1.0;
      grainMap[i] = (Math.random() - 0.5) * 0.055;
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = cols;
    offscreen.height = rows;
    const offCtx = offscreen.getContext('2d')!;
    const imgData = offCtx.createImageData(cols, rows);
    const pixels = imgData.data;

    const sprayParticles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      size: number;
    }> = [];

    const ambientFlakes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.035 + Math.random() * 0.06,
      drift: Math.random() * Math.PI * 2,
      size: 1.5 + Math.random() * 2.2,
    }));

    let lastGridX: number | null = null;
    let lastGridY: number | null = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const carvePoint = (gx: number, gy: number, radius = 5.4, depthPower = 0.25) => {
      const rInt = Math.ceil(radius + 2);
      const minX = Math.max(1, Math.floor(gx - rInt));
      const maxX = Math.min(cols - 2, Math.ceil(gx + rInt));
      const minY = Math.max(1, Math.floor(gy - rInt));
      const maxY = Math.min(rows - 2, Math.ceil(gy + rInt));

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dx = x - gx;
          const dy = y - gy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * (Math.PI * 0.5));
            const idx = y * cols + x;
            heightMap[idx] = Math.max(0.0, heightMap[idx] - falloff * depthPower);
          } else if (dist < radius + 1.8) {
            const rimFalloff = 1 - Math.abs(dist - (radius + 0.8)) / 1.1;
            if (rimFalloff > 0) {
              const idx = y * cols + x;
              heightMap[idx] = Math.min(1.25, heightMap[idx] + rimFalloff * 0.035);
            }
          }
        }
      }
    };

    const handlePointer = (clientX: number, clientY: number, isTouch = false) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const gx = nx * cols;
      const gy = ny * rows;

      if (lastGridX !== null && lastGridY !== null) {
        const dist = Math.hypot(gx - lastGridX, gy - lastGridY);
        const steps = Math.min(16, Math.max(1, Math.ceil(dist / 1.5)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          carvePoint(
            lastGridX + (gx - lastGridX) * t,
            lastGridY + (gy - lastGridY) * t,
            isTouch ? 6.4 : 5.2,
            isTouch ? 0.28 : 0.22
          );
        }
        if (dist > 0.6 && sprayParticles.length < 160) {
          for (let i = 0; i < 3; i++) {
            sprayParticles.push({
              x: nx * canvas.width,
              y: ny * canvas.height,
              vx: (Math.random() - 0.5) * 2.4,
              vy: -Math.random() * 2.5 - 0.5,
              life: 1.0,
              size: 2 + Math.random() * 3.5,
            });
          }
        }
      } else {
        carvePoint(gx, gy, isTouch ? 6.4 : 5.2, 0.28);
      }

      lastGridX = gx;
      lastGridY = gy;
    };

    const onPointerMove = (e: PointerEvent) => handlePointer(e.clientX, e.clientY, e.pointerType === 'touch');
    const onPointerDown = (e: PointerEvent) => {
      lastGridX = null;
      lastGridY = null;
      handlePointer(e.clientX, e.clientY, e.pointerType === 'touch');
    };
    const onPointerLeave = () => {
      lastGridX = null;
      lastGridY = null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        handlePointer(e.touches[0].clientX, e.touches[0].clientY, true);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const recover = dt * 0.05;
      for (let i = 0; i < total; i++) {
        const h = heightMap[i];
        if (h < 1.0) {
          heightMap[i] = Math.min(1.0, h + recover);
        } else if (h > 1.0) {
          heightMap[i] = Math.max(1.0, h - recover * 0.6);
        }
      }

      // Campo de nieve brillante con relieve de sombras azuladas en los huecos
      for (let y = 0; y < rows; y++) {
        const ym = Math.max(0, y - 1);
        const yp = Math.min(rows - 1, y + 1);
        for (let x = 0; x < cols; x++) {
          const xm = Math.max(0, x - 1);
          const xp = Math.min(cols - 1, x + 1);
          const idx = y * cols + x;

          const h = heightMap[idx];
          const dx = heightMap[y * cols + xm] - heightMap[y * cols + xp];
          const dy = heightMap[ym * cols + x] - heightMap[yp * cols + x];

          const slopeLight = (dx * 0.72 + dy * 0.72) * 1.4;
          const depthShade = 0.72 + h * 0.28;
          const lum = Math.max(0.25, Math.min(1.08, depthShade + slopeLight + grainMap[idx]));

          const carveFactor = Math.max(0, 1 - h);
          const r = Math.min(255, Math.round((238 * (1 - carveFactor * 0.55) + 110 * carveFactor) * lum));
          const g = Math.min(255, Math.round((245 * (1 - carveFactor * 0.34) + 165 * carveFactor) * lum));
          const b = Math.min(255, Math.round((254 * (1 - carveFactor * 0.14) + 215 * carveFactor) * lum));

          const p = idx * 4;
          pixels[p] = r;
          pixels[p + 1] = g;
          pixels[p + 2] = b;
          pixels[p + 3] = 255;
        }
      }

      offCtx.putImageData(imgData, 0, 0);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);

      // Partículas de nieve levantada al pasar el cursor
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      for (let i = sprayParticles.length - 1; i >= 0; i--) {
        const sp = sprayParticles[i];
        sp.life -= dt * 2.1;
        sp.vy += dt * 7.5;
        sp.x += sp.vx * (dt * 60);
        sp.y += sp.vy * (dt * 60);
        if (sp.life <= 0) {
          sprayParticles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = sp.life;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }

      // Copos cayendo
      const tSec = now * 0.001;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const fl of ambientFlakes) {
        fl.y += fl.speed * dt;
        if (fl.y > 1.02) {
          fl.y = -0.02;
          fl.x = Math.random();
        }
        const fx = (fl.x + Math.sin(tSec * 1.2 + fl.drift) * 0.01) * canvas.width;
        const fy = fl.y * canvas.height;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(fx, fy, fl.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full block pointer-events-none"
      aria-hidden="true"
    />
  );
}

// ============================================================================
// VIEWFRAME 3D INTERACTIVO DEL MODELO DEL PERSONAJE
// ============================================================================
function HeroViewframe({ hero }: { hero: HeroDefinition }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetRotRef = useRef<number>(0.35);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const w = Math.max(1, container.clientWidth || 340);
    const h = Math.max(1, container.clientHeight || 340);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.2, 40);
    camera.position.set(0, 1.25, 4.45);
    camera.lookAt(0, 0.84, 0);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 2.0);
    key.position.set(3, 5, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(hero.projEmissiveHex, 1.4);
    rim.position.set(-3, 2, -3);
    scene.add(rim);

    // Pedestal circular elemental
    const pedGeo = new THREE.CylinderGeometry(1.02, 1.14, 0.2, 24);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.35, metalness: 0.45 });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.1;

    const ringGeo = new THREE.TorusGeometry(1.05, 0.04, 8, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: hero.projHex,
      emissive: hero.projEmissiveHex,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(pedestal, ring);

    // Modelo 3D del héroe seleccionado
    const built = createHeroModelGroup(hero);
    const modelGroup = built.group;
    scene.add(modelGroup);

    // Orbe elemental flotando al lado de la mano
    const orbGeo = new THREE.SphereGeometry(0.18, 14, 12);
    const orbMat = new THREE.MeshStandardMaterial({
      color: hero.projHex,
      emissive: hero.projEmissiveHex,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(0.75, 0.92, 0.32);
    scene.add(orb);

    const handleResize = () => {
      const nw = Math.max(1, container.clientWidth || 340);
      const nh = Math.max(1, container.clientHeight || 340);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (!draggingRef.current.active) {
        targetRotRef.current += dt * 0.65;
      }
      modelGroup.rotation.y = THREE.MathUtils.damp(modelGroup.rotation.y, targetRotRef.current, 10, dt);
      modelGroup.position.y = Math.sin(t * 2.2) * 0.04;
      orb.position.y = 0.95 + Math.sin(t * 3.4) * 0.12;
      orb.rotation.y += dt * 3;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);

      pedGeo.dispose();
      pedMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      built.disposables.geometries.forEach((g) => g.dispose());
      built.disposables.materials.forEach((m) => m.dispose());
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [hero]);

  return (
    <div
      ref={mountRef}
      onPointerDown={(e) => {
        draggingRef.current = { active: true, lastX: e.clientX };
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current.active) return;
        const dx = e.clientX - draggingRef.current.lastX;
        draggingRef.current.lastX = e.clientX;
        targetRotRef.current += dx * 0.014;
      }}
      onPointerUp={() => {
        draggingRef.current.active = false;
      }}
      onPointerLeave={() => {
        draggingRef.current.active = false;
      }}
      className="w-full h-36 sm:h-44 rounded-2xl bg-zinc-800/90 border border-white/75 cursor-grab active:cursor-grabbing relative overflow-hidden shadow-inner"
      title="Arrastra para girar el modelo 3D"
    />
  );
}

// ============================================================================
// APLICACIÓN PRINCIPAL FROSTY BROS
// ============================================================================
export default function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowBrosEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedHeroId, setSelectedHeroId] = useState<ElementalHeroId>('snow');
  const [showHeroPanel, setShowHeroPanel] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [mapDockOpen, setMapDockOpen] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<CustomModelTarget>('player');
  const [pendingIsland, setPendingIsland] = useState<1 | 2 | 3 | null>(null);
  const [islandGlbInfo, setIslandGlbInfo] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [immersiveExpanded, setImmersiveExpanded] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const getFullscreenElement = (): Element | null => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      mozFullScreenElement?: Element | null;
      msFullscreenElement?: Element | null;
    };
    return (
      doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement ||
      null
    );
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SnowBrosEngine(
      container,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const active = Boolean(getFullscreenElement());
      setIsNativeFullscreen(active);
      if (active) {
        setImmersiveExpanded(false);
      }
      engineRef.current?.clearVirtualInputs();
      window.setTimeout(() => engineRef.current?.forceResize(), 60);
    };

    const handleBlur = () => {
      engineRef.current?.clearVirtualInputs();
    };

    const coarseQuery = window.matchMedia?.('(pointer: coarse)');
    const syncTouch = () => {
      const hasTouch =
        Boolean(coarseQuery?.matches) ||
        navigator.maxTouchPoints > 0 ||
        'ontouchstart' in window ||
        window.innerWidth < 768;
      setIsTouchDevice(hasTouch);
    };

    syncFullscreen();
    syncTouch();

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    document.addEventListener('mozfullscreenchange', syncFullscreen);
    document.addEventListener('MSFullscreenChange', syncFullscreen);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('resize', syncTouch);
    coarseQuery?.addEventListener?.('change', syncTouch);

    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      document.removeEventListener('mozfullscreenchange', syncFullscreen);
      document.removeEventListener('MSFullscreenChange', syncFullscreen);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('resize', syncTouch);
      coarseQuery?.removeEventListener?.('change', syncTouch);
    };
  }, []);

  const isFullscreenActive = isNativeFullscreen || immersiveExpanded;

  const toggleFullscreen = async () => {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };

    if (getFullscreenElement()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        else if (doc.mozCancelFullScreen) await doc.mozCancelFullScreen();
        else if (doc.msExitFullscreen) await doc.msExitFullscreen();
      } catch {
        // Ignorar si el navegador ya salió de pantalla completa
      }
      setImmersiveExpanded(false);
      window.setTimeout(() => engineRef.current?.forceResize(), 80);
      return;
    }

    if (immersiveExpanded) {
      setImmersiveExpanded(false);
      window.setTimeout(() => engineRef.current?.forceResize(), 80);
      return;
    }

    const target = (rootRef.current || document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };

    let enteredNative = false;
    try {
      if (target.requestFullscreen) {
        try {
          await target.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } catch {
          await target.requestFullscreen();
        }
        enteredNative = Boolean(getFullscreenElement());
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
        enteredNative = Boolean(getFullscreenElement());
      } else if (target.mozRequestFullScreen) {
        await target.mozRequestFullScreen();
        enteredNative = Boolean(getFullscreenElement());
      } else if (target.msRequestFullscreen) {
        await target.msRequestFullscreen();
        enteredNative = Boolean(getFullscreenElement());
      }
    } catch {
      enteredNative = false;
    }

    if (!enteredNative) {
      setImmersiveExpanded(true);
      try {
        window.scrollTo(0, 1);
      } catch {
        // Sin efecto en iframes restringidos
      }
    }

    window.setTimeout(() => engineRef.current?.forceResize(), 90);
  };

  const handleSelectHero = (hero: HeroDefinition) => {
    setSelectedHeroId(hero.id);
    engineRef.current?.selectHero(hero.id);
  };

  const handleStart = (mode: GameMode) => {
    setShowHeroPanel(false);
    if (mode === 'story') {
      engineRef.current?.openWorldMap(selectedHeroId);
    } else {
      engineRef.current?.startGame('arcade', selectedHeroId, 0);
    }
  };

  const handleModelUploadClick = (target: CustomModelTarget) => {
    setPendingIsland(null);
    setPendingTarget(target);
    setModelError(null);
    fileInputRef.current?.click();
  };

  const handleIslandUploadClick = (island: 1 | 2 | 3) => {
    setPendingIsland(island);
    setModelError(null);
    setIslandGlbInfo(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !engineRef.current) return;
    try {
      if (pendingIsland !== null) {
        const res = await engineRef.current.loadWorldMapIslandGlb(pendingIsland, file);
        setIslandGlbInfo(
          res.foundNodes.length > 0
            ? `Isla ${pendingIsland} cargada (${res.foundNodes.length} nodos: ${res.foundNodes.join(', ')})`
            : `Isla ${pendingIsland} cargada (sin nodos numerados; usando guía)`
        );
      } else {
        await engineRef.current.loadCustomModelFromFile(pendingTarget, file);
      }
    } catch {
      setModelError('No se pudo cargar el archivo .glb/.gltf. Verifica que sea un modelo válido.');
    }
  };

  const bindTouch = (key: 'left' | 'right' | 'jump' | 'shoot' | 'down') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      engineRef.current?.setVirtualInput(key, true);
    },
    onPointerUp: () => engineRef.current?.setVirtualInput(key, false),
    onPointerLeave: () => engineRef.current?.setVirtualInput(key, false),
    onPointerCancel: () => engineRef.current?.setVirtualInput(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const activeHero = HERO_ROSTER.find((h) => h.id === selectedHeroId) || HERO_ROSTER[0];
  const currentHeroHud = HERO_ROSTER.find((h) => h.id === hud.heroId) || HERO_ROSTER[0];

  return (
    <div
      ref={rootRef}
      className="relative w-screen h-[100dvh] overflow-hidden bg-[#0c1424] text-slate-100 select-none"
    >
      {/* Contenedor dedicado exclusivamente al canvas WebGL del juego */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Botón flotante de Pantalla Completa en esquina superior derecha (Menú Principal) */}
      {hud.phase === 'title' && (
        <button
          type="button"
          onClick={toggleFullscreen}
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-zinc-200/86 hover:bg-white border border-white/85 text-zinc-900 font-extrabold text-xs transition-all cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_22px_rgba(15,23,42,0.22)]"
          title={isFullscreenActive ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
          aria-label={isFullscreenActive ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
        >
          {isFullscreenActive ? (
            <>
              <Minimize2 className="w-4 h-4 text-sky-700" />
              <span className="hidden sm:inline">Salir</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-sky-700" />
              <span className="hidden sm:inline">Pantalla completa</span>
            </>
          )}
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ==================================================================== */}
      {/* PANTALLA DE INICIO + PANEL SEPARADO DE PERSONAJES CON VIEWFRAME 3D    */}
      {/* ==================================================================== */}
      {hud.phase === 'title' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-3 sm:p-5 overflow-hidden pointer-events-none">
          <InteractiveSnowBackdrop />

          {/* Vista 1: Menú Principal limpio sobre nieve luminosa */}
          {!showHeroPanel && (
            <div className="relative z-10 w-full max-w-xl flex flex-col items-center gap-4 sm:gap-5">
              {/* Header estilo vidrio gris claro redondeado */}
              <div className="pointer-events-auto text-center px-7 py-4 rounded-3xl bg-zinc-200/80 border border-white/80 text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_14px_36px_rgba(15,23,42,0.18)]">
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900">
                  Frosty Bros
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-zinc-700 font-medium">
                  Desliza el cursor o tu dedo por el fondo para abrir surcos en la nieve
                </p>
              </div>

              {/* Panel principal estilo vidrio gris claro redondeado */}
              <div className="pointer-events-auto w-full rounded-3xl bg-zinc-200/80 border border-white/80 text-zinc-900 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_18px_44px_rgba(15,23,42,0.2)] flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-400/35">
                  <div className="flex items-center gap-2.5 text-sm text-zinc-900">
                    <span
                      className="w-9 h-9 rounded-2xl flex items-center justify-center border border-white/80 shadow-sm"
                      style={{ backgroundColor: `${activeHero.primaryHex}26`, color: activeHero.primaryHex }}
                    >
                      <HeroElementIcon id={activeHero.id} className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs text-zinc-600 font-medium">Héroe seleccionado</div>
                      <div className="font-extrabold text-zinc-900 leading-tight">
                        {activeHero.name} · {activeHero.elementLabel}
                      </div>
                    </div>
                  </div>

                  {hud.highScore > 0 && (
                    <div className="text-xs text-zinc-700 font-medium">
                      Récord <strong className="font-mono-num text-amber-700 ml-1">{hud.highScore}</strong>
                    </div>
                  )}
                </div>

                {/* Botones principales redondeados gris claro estilo vidrio */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleStart('arcade')}
                    className="flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-white/88 hover:bg-white border border-white text-zinc-900 font-extrabold text-base transition-all cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_18px_rgba(15,23,42,0.12)]"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Jugar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStart('story')}
                    className="flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-zinc-300/72 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-extrabold text-base transition-all cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_4px_14px_rgba(15,23,42,0.1)]"
                  >
                    <BookOpen className="w-5 h-5 text-sky-700" />
                    <span>Modo Historia</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHeroPanel(true)}
                  className="flex items-center justify-center gap-2.5 py-3 px-5 rounded-2xl bg-zinc-300/68 hover:bg-zinc-200/88 border border-white/75 text-zinc-900 font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_4px_12px_rgba(15,23,42,0.1)]"
                >
                  <Users className="w-4 h-4 text-zinc-800" />
                  <span>Selección de Personajes y Vista 3D</span>
                </button>
              </div>
            </div>
          )}

          {/* Vista 2: Panel separado de Selección de Personajes con VIEWFRAME 3D compacto */}
          {showHeroPanel && (
            <div className="pointer-events-auto relative z-10 w-full max-w-3xl max-h-[calc(100dvh-2rem)] overflow-y-auto touch-pan-y rounded-3xl bg-zinc-200/82 border border-white/80 text-zinc-900 p-3.5 sm:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_20px_50px_rgba(15,23,42,0.22)]">
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-zinc-400/35">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 leading-tight">
                    Selección de Personajes
                  </h2>
                  <p className="text-xs text-zinc-700 hidden sm:block">
                    Cada héroe transforma la física elemental en el escenario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHeroPanel(false)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-xs font-bold text-zinc-900 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver al Menú</span>
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                {/* Lista de los 4 héroes */}
                <div className="md:col-span-6 grid grid-cols-2 md:grid-cols-1 gap-2">
                  {HERO_ROSTER.map((hero) => {
                    const selected = hero.id === selectedHeroId;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => handleSelectHero(hero)}
                        className={`w-full text-left rounded-2xl p-2.5 transition-all cursor-pointer border ${
                          selected
                            ? 'bg-white/90 border-zinc-800/80 shadow-md ring-2 ring-white/80'
                            : 'bg-zinc-300/58 border-white/70 hover:bg-zinc-200/85'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border border-white/80 mt-0.5 shadow-sm"
                            style={{ backgroundColor: `${hero.primaryHex}24`, color: hero.primaryHex }}
                          >
                            <HeroElementIcon id={hero.id} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-extrabold text-zinc-900 text-sm leading-tight">
                                {hero.name}
                              </span>
                              <span className="text-[11px] font-semibold text-zinc-600 shrink-0">
                                {hero.elementLabel}
                              </span>
                            </div>
                            <div className="text-[11px] font-bold text-sky-800 mt-0.5 truncate">
                              {hero.abilityTitle}
                            </div>
                            <p className="hidden sm:line-clamp-2 text-[11px] text-zinc-700 mt-0.5 leading-snug">
                              {hero.tagline}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* VIEWFRAME 3D compacto del modelo del personaje */}
                <div className="md:col-span-6 flex flex-col justify-between rounded-2xl bg-zinc-300/60 border border-white/75 p-3 gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
                  <div className="flex items-center justify-between text-xs text-zinc-700">
                    <span className="font-extrabold text-zinc-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-sky-700" />
                      Vista 3D · {activeHero.name}
                    </span>
                    <span className="text-[11px] text-zinc-600 font-medium">Arrastra para rotar</span>
                  </div>

                  <HeroViewframe hero={activeHero} />

                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] bg-zinc-200/75 rounded-2xl py-1.5 px-2 border border-white/75 font-mono-num">
                    <div>
                      <div className="text-zinc-600 font-semibold">VELOCIDAD</div>
                      <div className="text-zinc-900 font-extrabold">{Math.round(activeHero.speed * 10)}</div>
                    </div>
                    <div>
                      <div className="text-zinc-600 font-semibold">SALTO</div>
                      <div className="text-zinc-900 font-extrabold">{Math.round(activeHero.jumpVy * 6)}</div>
                    </div>
                    <div>
                      <div className="text-zinc-600 font-semibold">CADENCIA</div>
                      <div className="text-zinc-900 font-extrabold">{Math.round((0.3 / activeHero.fireCooldown) * 50)}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleStart('arcade')}
                      className="py-2 px-3 rounded-2xl bg-white/90 hover:bg-white border border-white text-zinc-900 font-extrabold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      Jugar con {activeHero.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHeroPanel(false)}
                      className="py-2 px-3 rounded-2xl bg-zinc-300/75 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* BARRA SUPERIOR HUD DURANTE PARTIDA (VIDRIO GRIS CLARO REDONDEADO)     */}
      {/* ==================================================================== */}
      {hud.phase !== 'title' && (
        <header className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex flex-col gap-2 px-[max(0.65rem,env(safe-area-inset-left))] sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div className="pointer-events-auto flex items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-zinc-200/82 border border-white/75 text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_28px_rgba(15,23,42,0.24)]">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <HeroElementIcon id={currentHeroHud.id} className="w-4 h-4 sm:w-5 sm:h-5 text-sky-700 shrink-0" />
                <span className="hidden md:inline text-lg font-extrabold tracking-tight text-zinc-900 whitespace-nowrap">
                  Frosty Bros
                </span>
              </div>

              {/* Resumen compacto para móvil */}
              {hud.phase === 'worldMap' && hud.worldMap ? (
                <div className="flex sm:hidden items-center gap-2 text-xs text-zinc-800 font-bold truncate">
                  <span className="text-sky-800">Isla {hud.worldMap.currentIsland}/3</span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono-num">Nv.{hud.worldMap.currentLevel}/33</span>
                </div>
              ) : (
                <div className="flex sm:hidden items-center gap-1.5 text-xs text-zinc-800 font-bold truncate">
                  <span className="font-mono-num font-extrabold text-zinc-900">
                    {hud.score.toString().padStart(5, '0')}
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono-num text-sky-800">Nv.{hud.level}</span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono-num">En.{hud.enemiesRemaining}</span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  {hud.ghostActive ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-purple-700 text-white font-extrabold text-[10px]">
                      <Skull className="w-3 h-3" />
                      FANTASMA
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono-num font-extrabold ${
                        (hud.timerSeconds ?? 180) <= 30 ? 'text-rose-700' : 'text-zinc-800'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {formatClock(hud.timerSeconds)}
                    </span>
                  )}
                </div>
              )}

              {hud.phase === 'worldMap' && hud.worldMap ? (
                <div className="hidden sm:flex items-center gap-3 text-sm text-zinc-700 font-medium">
                  <span className="text-zinc-900 font-bold">Mapa del Mundo</span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span>
                    Isla <strong className="font-mono-num text-sky-800">{hud.worldMap.currentIsland}</strong>/3
                    {' '}({hud.worldMap.currentIsland === 1 ? 'Desierto' : hud.worldMap.currentIsland === 2 ? 'Jungla' : 'Cumbres'})
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span>
                    Completados <strong className="font-mono-num text-emerald-700">{hud.worldMap.completedCount}</strong>/33
                  </span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-3 text-sm text-zinc-700 font-medium">
                  <span className="font-mono-num font-extrabold text-zinc-900">
                    {hud.score.toString().padStart(6, '0')}
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="text-zinc-800 font-semibold">{currentHeroHud.name}</span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span>
                    Piso <strong className="font-mono-num text-sky-800">{hud.level}</strong>/{hud.maxLevels}
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span>
                    Enemigos <strong className="font-mono-num text-zinc-900">{hud.enemiesRemaining}</strong>
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  {hud.ghostActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl bg-purple-700 border border-purple-400 text-white font-extrabold text-xs">
                      <Skull className="w-3.5 h-3.5" />
                      ¡FANTASMA!
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 font-mono-num font-extrabold ${
                        (hud.timerSeconds ?? 180) <= 30
                          ? 'px-2 py-0.5 rounded-xl bg-rose-600 text-white'
                          : 'text-zinc-900'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {formatClock(hud.timerSeconds)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {hud.phase !== 'worldMap' && (
                <div className="flex items-center gap-0.5 sm:gap-1 mr-0.5 sm:mr-1" aria-label={`Vidas: ${hud.lives}`}>
                  {[0, 1, 2].map((idx) => (
                    <Heart
                      key={idx}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                        idx < hud.lives ? 'text-rose-600 fill-rose-600' : 'text-zinc-400'
                      }`}
                    />
                  ))}
                </div>
              )}

              {hud.phase !== 'worldMap' && (hud.speedBoost || hud.powerSnow || hud.rangeBoost || hud.giantBoost) && (
                <div className="hidden md:flex items-center gap-1.5 text-[11px] font-extrabold whitespace-nowrap">
                  {hud.powerSnow && (
                    <span className="px-2 py-0.5 rounded-xl bg-sky-500/20 border border-sky-400/60 text-sky-900">
                      Azul · Volumen (2 tiros)
                    </span>
                  )}
                  {hud.speedBoost && (
                    <span className="px-2 py-0.5 rounded-xl bg-rose-500/20 border border-rose-400/60 text-rose-900">
                      Roja · Vel+
                    </span>
                  )}
                  {hud.rangeBoost && (
                    <span className="px-2 py-0.5 rounded-xl bg-amber-400/25 border border-amber-400/70 text-amber-900">
                      Amarilla · Alcance x2
                    </span>
                  )}
                  {hud.giantBoost && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl bg-gradient-to-r from-teal-400/35 via-amber-300/40 to-pink-400/35 border border-amber-400/80 text-zinc-900 font-mono-num">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      Aqua · GIGANTE {hud.giantSeconds ?? 33}s
                    </span>
                  )}
                </div>
              )}

              {hud.phase === 'worldMap' && hud.worldMap ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.worldMapToggleOverview()}
                  className="flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 text-xs font-bold rounded-xl sm:rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  aria-label="Alternar vista de las 3 islas"
                >
                  <Compass className="w-3.5 h-3.5 text-sky-700" />
                  <span className="hidden sm:inline">
                    {hud.worldMap.overviewCamera ? 'Seguir Héroe' : 'Ver 3 Islas'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleCameraMode()}
                  className="flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 text-xs font-bold rounded-xl sm:rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  aria-label="Cambiar cámara"
                >
                  <Camera className="w-3.5 h-3.5 text-sky-700" />
                  <span className="hidden sm:inline">{hud.cameraMode === 'dynamic' ? 'Cámara 3D' : 'Frontal'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 transition-all shrink-0 cursor-pointer shadow-sm"
                aria-label={hud.muted ? 'Activar sonido' : 'Silenciar sonido'}
              >
                {hud.muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-600" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-700" />}
              </button>

              {(hud.phase === 'playing' || hud.phase === 'paused') && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 transition-all shrink-0 cursor-pointer shadow-sm"
                  aria-label={hud.phase === 'paused' ? 'Reanudar' : 'Pausar'}
                >
                  {hud.phase === 'paused' ? <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" /> : <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 transition-all shrink-0 cursor-pointer shadow-sm"
                title="Volver al menú principal"
                aria-label="Volver al menú principal"
              >
                <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className={`flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-2 rounded-xl sm:rounded-2xl border transition-all shrink-0 cursor-pointer shadow-sm ${
                  isFullscreenActive
                    ? 'bg-sky-600 hover:bg-sky-500 border-sky-300 text-white'
                    : 'bg-white/90 hover:bg-white border-white text-zinc-900'
                }`}
                title={isFullscreenActive ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
                aria-label={isFullscreenActive ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
              >
                {isFullscreenActive ? (
                  <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-700" />
                )}
              </button>
            </div>
          </div>

          {hud.boss && hud.phase === 'playing' && (
            <div className="mx-auto w-full max-w-md bg-zinc-200/86 border border-white/75 text-zinc-900 rounded-2xl px-4 py-2 shadow-lg">
              {hud.boss.hp <= 0 && hud.boss.defeatedSeconds !== null ? (
                <>
                  <div className="flex items-center justify-between text-xs font-extrabold text-zinc-900 mb-1">
                    <span className="flex items-center gap-1.5 text-amber-700">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      {hud.boss.name} · ¡RENDIDO!
                    </span>
                    <span className="font-mono-num text-sky-800">{hud.boss.defeatedSeconds}s</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-400/50 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-sky-500 transition-all duration-300"
                      style={{ width: `${Math.max(0, Math.min(100, (hud.boss.defeatedSeconds / 33) * 100))}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-800 text-center font-bold">
                    ¡Ataca con Espacio sin parar para farmear puntos antes de que termine el tiempo!
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs font-extrabold text-zinc-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-600" />
                      {hud.boss.name}
                    </span>
                    <span className="font-mono-num">{hud.boss.hp}/{hud.boss.maxHp}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-400/50 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-200"
                      style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-700 text-center font-medium">
                    Atrapa a sus súbditos y presiona Espacio junto a ellos para lanzarlos contra el jefe.
                  </p>
                </>
              )}
            </div>
          )}
          {hud.bonusRainSeconds !== null && hud.phase === 'playing' && (
            <div className="mx-auto w-full max-w-md bg-zinc-200/86 border border-white/75 text-zinc-900 rounded-2xl px-4 py-2 shadow-lg">
              <div className="flex items-center justify-between text-xs font-extrabold text-zinc-900 mb-1">
                <span className="flex items-center gap-1.5 text-emerald-800">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  ¡LLUVIA DE BILLETES! · +1,000 pts c/u
                </span>
                <span className="font-mono-num text-amber-800">{hud.bonusRainSeconds}s</span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-400/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.bonusRainSeconds / 11) * 100))}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-zinc-800 text-center font-bold">
                ¡Derrotaste a todos de un solo golpe! Recoge los 11 billetes antes de que acabe el tiempo.
              </p>
            </div>
          )}
          {hud.towerClimb && hud.phase === 'playing' && (
            <div className="mx-auto w-full max-w-md bg-zinc-200/86 border border-white/75 text-zinc-900 rounded-2xl px-4 py-2 shadow-lg">
              <div className="flex items-center justify-between text-xs font-extrabold text-zinc-900 mb-1">
                <span className="flex items-center gap-1.5 text-sky-900">
                  <ChevronUp className="w-3.5 h-3.5 text-sky-700" />
                  {hud.towerClimb.atSummit ? '¡CIMA ALCANZADA!' : 'ASCENSO VERTICAL CONTRA RELOJ'}
                </span>
                <span className="font-mono-num text-amber-800">{hud.towerClimb.progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-400/50 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    hud.towerClimb.atSummit
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                      : 'bg-gradient-to-r from-sky-500 to-amber-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, hud.towerClimb.progressPct))}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-zinc-800 text-center font-bold">
                {hud.towerClimb.atSummit
                  ? 'Derrota a todos los enemigos de esta cámara para enfrentar al Jefe.'
                  : '¡Sube rápido! La lava ardiente asciende desde abajo; evita tocar el fuego.'}
              </p>
            </div>
          )}
        </header>
      )}

      {/* Banner flotante de nivel o aviso del mapa */}
      {hud.bannerText && (hud.phase === 'playing' || hud.phase === 'worldMap') && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 px-5 py-2 rounded-2xl bg-zinc-200/86 border border-white/75 text-sm sm:text-base font-extrabold tracking-wide text-zinc-900 shadow-lg whitespace-nowrap ${
            hud.boss || hud.bonusRainSeconds !== null || hud.towerClimb ? 'top-36' : 'top-20 sm:top-24'
          }`}
        >
          {hud.bannerText}
        </div>
      )}

      {/* Dock inferior del Mapa del Mundo 3D (Modo Historia estilo Mario Bros) */}
      {hud.phase === 'worldMap' && hud.worldMap && (
        <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(640px,95vw)]">
          <div className="pointer-events-auto w-full rounded-3xl bg-zinc-200/88 border border-white/85 text-zinc-900 px-3 sm:px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_34px_rgba(15,23,42,0.28)] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.worldMapStep(-1)}
                disabled={hud.worldMap.currentLevel <= 1}
                className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-11 rounded-2xl bg-zinc-300/80 hover:bg-white disabled:opacity-40 border border-white/80 text-zinc-900 font-extrabold transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-sm"
                aria-label="Nivel anterior"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-sky-800 uppercase tracking-wide">
                  <span>Isla {hud.worldMap.currentIsland}</span>
                  <span>·</span>
                  <span>Nivel {hud.worldMap.currentLevel}</span>
                  {hud.worldMap.isBoss && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-800">
                      <Crown className="w-3 h-3" /> Jefe
                    </span>
                  )}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-zinc-900 truncate">
                  {hud.worldMap.levelName}
                </div>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.worldMapStep(1)}
                disabled={hud.worldMap.currentLevel >= hud.worldMap.maxUnlockedLevel}
                className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-11 rounded-2xl bg-zinc-300/80 hover:bg-white disabled:opacity-40 border border-white/80 text-zinc-900 font-extrabold transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-sm"
                aria-label="Siguiente nivel"
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.worldMapPlayCurrent()}
                className="flex items-center justify-center gap-1.5 px-4 sm:px-5 h-11 rounded-2xl bg-sky-600 hover:bg-sky-500 border border-sky-300 text-white font-extrabold text-sm sm:text-base transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-md"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-400/35 text-[11px] text-zinc-700">
              <span>
                Toca cualquier círculo desbloqueado o usa <strong className="text-zinc-900">←/→</strong> y pulsa <strong className="text-zinc-900">Play</strong>
              </span>
              <button
                type="button"
                onClick={() => setMapDockOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-300/75 hover:bg-white border border-white/75 text-zinc-900 font-bold cursor-pointer transition-all"
              >
                <Upload className="w-3 h-3 text-sky-700" />
                <span>{mapDockOpen ? 'Ocultar Islas .GLB' : 'Importar Islas .GLB'}</span>
              </button>
            </div>

            {mapDockOpen && (
              <div className="pt-1.5 border-t border-zinc-400/30 flex flex-col gap-2 text-xs">
                <p className="text-[11px] text-zinc-700 leading-snug">
                  Carga tus 3 modelos de Blender (.glb) con objetos separados llamados{' '}
                  <strong className="text-zinc-900">1..11</strong> (Isla 1),{' '}
                  <strong className="text-zinc-900">12..22</strong> (Isla 2) y{' '}
                  <strong className="text-zinc-900">23..33</strong> (Isla 3), o guárdalos en{' '}
                  <code className="font-mono-num text-[10px] bg-white/60 px-1 rounded">public/models/island_1.glb</code>,{' '}
                  <code className="font-mono-num text-[10px] bg-white/60 px-1 rounded">island_2.glb</code> y{' '}
                  <code className="font-mono-num text-[10px] bg-white/60 px-1 rounded">island_3.glb</code>.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {([1, 2, 3] as const).map((isl) => (
                    <button
                      key={isl}
                      type="button"
                      onClick={() => handleIslandUploadClick(isl)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white border border-white text-zinc-900 font-bold cursor-pointer shadow-sm transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-sky-700" />
                      <span>
                        Isla {isl} ({isl === 1 ? '1-11' : isl === 2 ? '12-22' : '23-33'})
                        {hud.worldMap?.islandsLoaded[isl] ? ' ✓' : ''}
                      </span>
                    </button>
                  ))}
                </div>
                {islandGlbInfo && <span className="text-emerald-800 font-semibold text-[11px]">{islandGlbInfo}</span>}
                {modelError && <span className="text-rose-700 font-semibold text-[11px]">{modelError}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tarjeta de Modo Historia */}
      {hud.phase === 'storyIntro' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-zinc-900/45">
          <div className="w-full max-w-lg rounded-3xl bg-zinc-200/88 border border-white/80 text-zinc-900 p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_20px_50px_rgba(15,23,42,0.3)]">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800">
              <BookOpen className="w-4 h-4" />
              <span>Modo Historia · Piso {hud.level} de {hud.maxLevels}</span>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-zinc-900">
              {hud.chapterTitle || hud.levelName}
            </h2>
            <p className="mt-3 text-sm text-zinc-700 leading-relaxed font-medium">
              {hud.storyText}
            </p>
            <div className="mt-6 flex items-center justify-between gap-4">
              <span className="text-xs text-zinc-700">
                Héroe: <strong className="text-zinc-900">{currentHeroHud.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.continueStory()}
                className="py-2.5 px-6 rounded-2xl bg-white/90 hover:bg-white border border-white text-zinc-900 font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
              >
                Continuar (Enter)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pausa */}
      {hud.phase === 'paused' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-zinc-900/45">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-200/88 border border-white/80 text-zinc-900 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_20px_50px_rgba(15,23,42,0.3)] text-center">
            <h2 className="text-2xl font-extrabold text-zinc-900">Juego en Pausa</h2>
            <p className="mt-1.5 text-sm text-zinc-700">Pulsa P o Esc para continuar.</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-white/90 hover:bg-white border border-white text-zinc-900 font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
              >
                Reanudar
              </button>
              {hud.mode === 'story' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.openWorldMap(hud.heroId)}
                  className="py-2.5 px-4 rounded-2xl bg-zinc-300/75 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                >
                  Mapa
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="py-2.5 px-4 rounded-2xl bg-zinc-300/75 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
              >
                Menú
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Victoria */}
      {(hud.phase === 'gameOver' || hud.phase === 'victory') && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-zinc-900/50">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-200/88 border border-white/80 text-zinc-900 p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_20px_50px_rgba(15,23,42,0.3)] text-center">
            {hud.phase === 'victory' && (
              <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-amber-400/25 border border-amber-500/40 flex items-center justify-center">
                <Crown className="w-7 h-7 text-amber-600" />
              </div>
            )}
            <h2 className="text-2xl font-extrabold text-zinc-900">
              {hud.phase === 'victory' ? '¡Has Salvado Frostyland!' : 'Fin de la Partida'}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-700">
              {hud.phase === 'victory'
                ? 'Derrotaste a todos los jefes elementales.'
                : `Caíste en el piso ${hud.level} (${hud.levelName}).`}
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-sm text-zinc-700">
              <span>Puntos <strong className="font-mono-num text-zinc-900">{hud.score}</strong></span>
              <span className="text-zinc-400" aria-hidden="true">·</span>
              <span>Récord <strong className="font-mono-num text-amber-700">{hud.highScore}</strong></span>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {hud.mode === 'story' ? (
                <>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.openWorldMap(hud.heroId)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-white/90 hover:bg-white border border-white text-zinc-900 font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <Compass className="w-4 h-4 text-sky-700" />
                    Mapa
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startGame('story', hud.heroId, Math.max(0, hud.level - 1), true)}
                    className="py-3 px-4 rounded-2xl bg-zinc-300/75 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    Reintentar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => engineRef.current?.startGame(hud.mode, hud.heroId, 0)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-white/90 hover:bg-white border border-white text-zinc-900 font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Jugar de Nuevo
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="py-3 px-4 rounded-2xl bg-zinc-300/75 hover:bg-zinc-200/90 border border-white/75 text-zinc-900 font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-sm"
              >
                Menú
              </button>
            </div>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-900/70 p-6 text-center">
          <div className="max-w-sm rounded-3xl bg-zinc-200/90 border border-white/80 text-zinc-900 p-6 shadow-xl">
            <h2 className="text-lg font-extrabold text-zinc-900">Contexto gráfico WebGL interrumpido</h2>
            <p className="mt-2 text-sm text-zinc-700">Recarga la página si la escena no se restaura automáticamente.</p>
          </div>
        </div>
      )}

      {/* Controles táctiles móviles durante partida (funciona en vertical y horizontal en pantalla completa) */}
      {hud.phase === 'playing' && isTouchDevice && (
        <div className="absolute bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-[max(0.9rem,env(safe-area-inset-left))] right-[max(0.9rem,env(safe-area-inset-right))] z-10 flex items-end justify-between pointer-events-none touch-none select-none">
          <div className="flex items-center gap-2 sm:gap-2.5 pointer-events-auto">
            <button
              type="button"
              {...bindTouch('left')}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-zinc-200/78 border border-white/80 text-zinc-900 font-extrabold text-xl active:bg-white active:scale-95 shadow-lg touch-none select-none transition-transform"
              aria-label="Mover izquierda"
            >
              ←
            </button>
            <button
              type="button"
              {...bindTouch('down')}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-zinc-200/78 border border-white/80 text-zinc-900 font-extrabold text-lg active:bg-white active:scale-95 shadow-lg touch-none select-none transition-transform"
              aria-label="Bajar plataforma"
            >
              ↓
            </button>
            <button
              type="button"
              {...bindTouch('right')}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-zinc-200/78 border border-white/80 text-zinc-900 font-extrabold text-xl active:bg-white active:scale-95 shadow-lg touch-none select-none transition-transform"
              aria-label="Mover derecha"
            >
              →
            </button>
          </div>
          <div className="flex items-center gap-2.5 pointer-events-auto">
            <button
              type="button"
              {...bindTouch('shoot')}
              className="px-5 h-14 sm:h-16 rounded-2xl bg-zinc-200/82 border border-white/85 text-zinc-900 font-extrabold text-sm sm:text-base active:bg-white active:scale-95 shadow-lg touch-none select-none transition-transform"
            >
              Atacar
            </button>
            <button
              type="button"
              {...bindTouch('jump')}
              className="px-5 h-14 sm:h-16 rounded-2xl bg-white/88 border border-white text-zinc-900 font-extrabold text-sm sm:text-base active:bg-zinc-200 active:scale-95 shadow-lg touch-none select-none transition-transform"
            >
              Saltar
            </button>
          </div>
        </div>
      )}

      {/* Dock inferior colapsable durante partida (oculto en dispositivos táctiles y en el mapa del mundo) */}
      {hud.phase !== 'title' && hud.phase !== 'worldMap' && !isTouchDevice && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94vw]">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-t-2xl bg-zinc-200/82 border border-b-0 border-white/75 text-xs font-bold text-zinc-900 hover:bg-zinc-200/95 cursor-pointer whitespace-nowrap shadow-sm"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5 text-sky-700" /> : <ChevronUp className="w-3.5 h-3.5 text-sky-700" />}
            <span>{dockOpen ? 'Ocultar Controles y Modelos' : 'Controles y Modelos .GLB'}</span>
          </button>

          {dockOpen && (
            <div className="rounded-2xl bg-zinc-200/86 border border-white/80 text-zinc-900 px-4 py-3 shadow-2xl flex flex-col sm:flex-row items-center gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-zinc-700 font-medium">
                <span><strong className="text-zinc-900">A/D o ←/→</strong> Mover y empujar</span>
                <span className="text-zinc-400" aria-hidden="true">·</span>
                <span><strong className="text-zinc-900">W o ↑</strong> Saltar (o subir en esfera)</span>
                <span className="text-zinc-400" aria-hidden="true">·</span>
                <span><strong className="text-zinc-900">S o ↓</strong> Bajar</span>
                <span className="text-zinc-400" aria-hidden="true">·</span>
                <span><strong className="text-zinc-900">Espacio / J</strong> Atacar y lanzar</span>
              </div>

              <div className="h-4 w-px bg-zinc-400/50 hidden sm:block" />

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-zinc-700 font-semibold">Probar .GLB:</span>
                <button
                  type="button"
                  onClick={() => handleModelUploadClick('player')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 font-semibold cursor-pointer whitespace-nowrap transition-all"
                >
                  <Upload className="w-3 h-3 text-sky-700" />
                  Jugador {hud.customModelsLoaded.player ? '(OK)' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => handleModelUploadClick('enemyRed')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 font-semibold cursor-pointer whitespace-nowrap transition-all"
                >
                  <Upload className="w-3 h-3 text-rose-600" />
                  Enemigo Rojo {hud.customModelsLoaded.enemyRed ? '(OK)' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => handleModelUploadClick('enemyBlue')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-300/75 hover:bg-white/85 border border-white/75 text-zinc-900 font-semibold cursor-pointer whitespace-nowrap transition-all"
                >
                  <Upload className="w-3 h-3 text-sky-700" />
                  Enemigo Azul {hud.customModelsLoaded.enemyBlue ? '(OK)' : ''}
                </button>
              </div>
              {modelError && <span className="text-rose-700 font-semibold">{modelError}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
