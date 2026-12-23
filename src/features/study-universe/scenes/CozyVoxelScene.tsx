import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getWorldZones, getZoneElements } from '../sanctuaryCatalog';
import type {
  SanctuaryLanguage,
  SanctuaryState,
  SanctuaryWorldDefinition,
} from '../sanctuaryTypes';
import { getSanctuaryElementProgress, getSanctuaryElementStatus } from '../sanctuaryProgression';
import { PixelArchitectElement } from './PixelArchitectModels';
import { getPixelTextureSet } from './PixelTextures';
import { SkyEnvironment360 } from './SkyEnvironment360';
import { LivingColony } from './LivingColony';

export interface CozyVoxelSceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusActiveBuilding: () => void;
}

interface CozyVoxelSceneProps {
  world: SanctuaryWorldDefinition;
  sanctuary: SanctuaryState;
  language: SanctuaryLanguage;
  selectedElementKey?: string;
  activeBuildElementKey?: string;
  liveAddedSeconds?: number;
  streak?: number;
  activeSubjectColor?: string;
  milestoneGems?: Array<{ color: string; unlocked: boolean }>;
  celebratingElementKeys?: string[];
  showLabels?: boolean;
  labelRefs?: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelectElement: (elementKey: string, zoneId: string) => void;
  onClearSelection?: () => void;
}

export function getPlotPosition(
  zoneOrder: number,
  siteIndex: number
): [number, number, number] {
  if (zoneOrder === 0) {
    const slots: Array<[number, number, number]> = [
      [-4.2, 0.24, 3.5],
      [-1.1, 0.24, 4.2],
      [-4.5, 0.24, 0.1],
      [-1.1, 0.24, 0.9],
      [-2.5, 0.24, -2.5],
    ];
    return slots[siteIndex % slots.length];
  }
  if (zoneOrder === 1) {
    const slots: Array<[number, number, number]> = [
      [2.2, 0.24, 3.4],
      [4.9, 0.24, 2.7],
      [2.3, 0.24, 0.2],
      [4.9, 0.24, -0.5],
    ];
    return slots[siteIndex % slots.length];
  }
  const slots: Array<[number, number, number]> = [
    [0.1, 0.24, -2.5],
    [2.6, 0.24, -2.6],
    [4.9, 0.24, -2.5],
    [1.6, 0.24, -4.8],
  ];
  return slots[siteIndex % slots.length];
}

const PixelPostProcessing: React.FC = () => {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    const composer = new EffectComposer(gl);
    // Razor-clean miniature diorama pass: crisp subtle pixel bevels without muddy jagged lines
    const pixelSize = Math.max(1, Math.round(gl.getPixelRatio()));
    const pixelPass = new RenderPixelatedPass(pixelSize, scene, camera, {
      normalEdgeStrength: 0.14,
      depthEdgeStrength: 0.24,
    });
    const outputPass = new OutputPass();
    composer.addPass(pixelPass);
    composer.addPass(outputPass);
    return { composer, pixelPass, outputPass };
  }, [gl, scene, camera]);

  useEffect(() => {
    pipeline.composer.setSize(size.width, size.height);
    pipeline.pixelPass.setPixelSize(Math.max(1, Math.round(gl.getPixelRatio())));
  }, [pipeline, size.width, size.height, gl]);

  useEffect(() => {
    return () => {
      pipeline.pixelPass.dispose();
      pipeline.outputPass.dispose();
      pipeline.composer.dispose();
    };
  }, [pipeline]);

  useFrame(() => {
    pipeline.composer.render();
  }, 1);

  return null;
};

/** Stylized smooth-faceted diorama boulder with crisp highlight face (Color Land / Tropical Island). */
const CoastalRock: React.FC<{
  pos: [number, number, number];
  scale?: number;
  color?: string;
}> = ({ pos, scale = 1, color = '#a3aeb8' }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.22, 0]} castShadow receiveShadow rotation={[0.1, 0.6, 0.08]}>
      <dodecahedronGeometry args={[0.32, 0]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
    <mesh position={[0.2, 0.1, 0.14]} castShadow receiveShadow rotation={[0.2, 1.1, 0]}>
      <dodecahedronGeometry args={[0.18, 0]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
  </group>
);

/** Crisp stylized pine cone tree inspired directly by the user's Color Land / lighthouse reference. */
const StylizedPineTree: React.FC<{
  pos: [number, number, number];
  height?: number;
  foliageA?: string;
  foliageB?: string;
  trunkColor?: string;
}> = ({
  pos,
  height = 1,
  foliageA = '#3b9ea3',
  foliageB = '#4dbdb4',
  trunkColor = '#8c5a38',
}) => (
  <group position={pos} scale={height}>
    <mesh position={[0, 0.18, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.09, 0.36, 6]} />
      <meshLambertMaterial color={trunkColor} />
    </mesh>
    <mesh position={[0, 0.56, 0]} castShadow>
      <coneGeometry args={[0.36, 0.62, 7]} />
      <meshLambertMaterial color={foliageA} flatShading />
    </mesh>
    <mesh position={[0, 0.86, 0]} castShadow>
      <coneGeometry args={[0.26, 0.48, 7]} />
      <meshLambertMaterial color={foliageB} flatShading />
    </mesh>
  </group>
);

/** Cozy rounded multi-tier canopy tree inspired by Color Garden & Tropical Island. */
const StylizedCanopyTree: React.FC<{
  pos: [number, number, number];
  scale?: number;
  leafA?: string;
  leafB?: string;
}> = ({ pos, scale = 1, leafA = '#4ac26b', leafB = '#74de7e' }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.1, 0.48, 6]} />
      <meshLambertMaterial color="#96633e" />
    </mesh>
    <mesh position={[0, 0.58, 0]} castShadow>
      <icosahedronGeometry args={[0.32, 0]} />
      <meshLambertMaterial color={leafA} flatShading />
    </mesh>
    <mesh position={[0.14, 0.72, 0.08]} castShadow>
      <icosahedronGeometry args={[0.21, 0]} />
      <meshLambertMaterial color={leafB} flatShading />
    </mesh>
    <mesh position={[-0.14, 0.66, -0.06]} castShadow>
      <icosahedronGeometry args={[0.18, 0]} />
      <meshLambertMaterial color={leafB} flatShading />
    </mesh>
  </group>
);

/** Miniature flower cluster & grass tuft for rich ground storytelling. */
const FlowerPatch: React.FC<{ pos: [number, number, number]; petalColor?: string }> = ({
  pos,
  petalColor = '#ffffff',
}) => (
  <group position={pos}>
    {[
      [0, 0],
      [0.18, 0.12],
      [-0.14, 0.16],
    ].map(([fx, fz], i) => (
      <group key={i} position={[fx, 0.03, fz]}>
        <mesh>
          <boxGeometry args={[0.09, 0.04, 0.09]} />
          <meshBasicMaterial color={petalColor} />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.04, 0.03, 0.04]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>
    ))}
  </group>
);

/** Charming miniature bobbing boat moored at the turquoise waterfront corner (uploaded image!). */
const WaterfrontBoat: React.FC<{
  pos: [number, number, number];
  rotationY?: number;
  hullColor?: string;
  trimColor?: string;
  isRowboat?: boolean;
}> = ({ pos, rotationY = 0, hullColor = '#ffffff', trimColor = '#f25c54', isRowboat = false }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = pos[1] + Math.sin(t * 2.1 + pos[0] * 1.3) * 0.03;
    ref.current.rotation.z = Math.sin(t * 1.5 + pos[2]) * 0.045;
  });

  if (isRowboat) {
    return (
      <group ref={ref} position={pos} rotation={[0, rotationY, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.3, 0.1, 0.68]} />
          <meshLambertMaterial color="#c88a55" />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.2, 0.05, 0.48]} />
          <meshLambertMaterial color="#8f5a30" />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.24, 0.03, 0.08]} />
          <meshLambertMaterial color="#e0aa75" />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={ref} position={pos} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[0.48, 0.2, 0.96]} />
        <meshLambertMaterial color={hullColor} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.5, 0.06, 0.98]} />
        <meshLambertMaterial color={trimColor} />
      </mesh>
      <mesh position={[0, 0.3, -0.06]} castShadow>
        <boxGeometry args={[0.32, 0.24, 0.38]} />
        <meshLambertMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.34, 0.14]}>
        <boxGeometry args={[0.24, 0.1, 0.04]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0, 0.46, -0.08]}>
        <boxGeometry args={[0.1, 0.12, 0.1]} />
        <meshLambertMaterial color={trimColor} />
      </mesh>
    </group>
  );
};

/** Small striped buoy cone floating near the shoreline corner. */
const ChannelBuoy: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.18, 0.22, 0.08, 8]} />
      <meshLambertMaterial color="#ef4444" />
    </mesh>
    <mesh position={[0, 0.16, 0]} castShadow>
      <coneGeometry args={[0.14, 0.22, 8]} />
      <meshLambertMaterial color="#ffffff" />
    </mesh>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.06, 0.09, 0.08, 8]} />
      <meshBasicMaterial color="#ef4444" />
    </mesh>
  </group>
);

const FacetedCliffPeak: React.FC<{
  pos: [number, number, number];
  radius: number;
  height: number;
  color: string;
  hasFlag?: boolean;
}> = ({ pos, radius, height, color, hasFlag = false }) => (
  <group position={pos}>
    <mesh position={[0, height * 0.5, 0]} castShadow receiveShadow>
      <coneGeometry args={[radius, height, 6]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
    {hasFlag && (
      <group position={[0, height, 0]}>
        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[0.05, 0.64, 0.05]} />
          <meshLambertMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0.16, 0.52, 0]}>
          <boxGeometry args={[0.28, 0.16, 0.04]} />
          <meshBasicMaterial color="#f25c54" />
        </mesh>
      </group>
    )}
  </group>
);

const PerimeterLantern: React.FC<{ pos: [number, number, number]; isNight: boolean }> = ({ pos, isNight }) => (
  <group position={pos}>
    <mesh position={[0, 0.36, 0]} castShadow>
      <boxGeometry args={[0.06, 0.72, 0.06]} />
      <meshLambertMaterial color="#475569" />
    </mesh>
    <mesh position={[0, 0.74, 0]}>
      <boxGeometry args={[0.14, 0.14, 0.14]} />
      <meshBasicMaterial color={isNight ? '#fbbf24' : '#e2e8f0'} />
    </mesh>
  </group>
);

/** Lightweight Baccalaureate Honor Obelisk lighting up a crystal gem per unlocked milestone. */
const BaccalaureateMonument: React.FC<{
  gems?: Array<{ color: string; unlocked: boolean }>;
  isNight: boolean;
}> = ({ gems = [], isNight }) => {
  const ringRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ringRef.current) {
      ringRef.current.rotation.y = clock.getElapsedTime() * 0.65;
    }
  });
  const count = Math.max(6, gems.length);

  return (
    <group position={[5.75, 0.22, 4.9]} scale={0.96}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.56, 0.22, 6]} />
        <meshLambertMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 0.96, 6]} />
        <meshLambertMaterial color="#e2e8f0" />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshBasicMaterial color={gems.some((g) => g.unlocked) ? '#fbbf24' : '#64748b'} />
      </mesh>
      <group ref={ringRef} position={[0, 0.92, 0]}>
        {Array.from({ length: count }, (_, idx) => {
          const gem = gems[idx];
          const angle = (idx / count) * Math.PI * 2;
          const unlocked = Boolean(gem?.unlocked);
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.44, Math.sin(idx * 1.4) * 0.08, Math.sin(angle) * 0.44]}
            >
              <octahedronGeometry args={[unlocked ? 0.1 : 0.065, 0]} />
              <meshBasicMaterial color={unlocked ? gem.color : isNight ? '#334155' : '#64748b'} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

const _projVec = new THREE.Vector3();

export const CozyVoxelScene = forwardRef<CozyVoxelSceneHandle, CozyVoxelSceneProps>(({
  world,
  sanctuary,
  selectedElementKey,
  activeBuildElementKey,
  liveAddedSeconds = 0,
  streak = 0,
  activeSubjectColor = '#38bdf8',
  milestoneGems,
  celebratingElementKeys,
  showLabels = true,
  labelRefs,
  onSelectElement,
  onClearSelection,
}, ref) => {
  const isNight = sanctuary.dayNightMode === 'night';
  const biome = world.biome;
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const tex = useMemo(() => getPixelTextureSet(), []);

  // Closer true-isometric camera fit so the island fills ~74% of the viewport clearly (like the reference!)
  const defaultZoom = useMemo(() => {
    const w = size.width || 1000;
    const h = size.height || 520;
    const fitW = w / 21.0;
    const fitH = h / 15.2;
    return Math.max(26, Math.min(54, Math.min(fitW, fitH)));
  }, [size.width, size.height]);

  const cameraInitializedRef = useRef(false);
  const targetGoalRef = useRef(new THREE.Vector3(0, 0.55, 0));
  const zoomGoalRef = useRef<number>(defaultZoom);
  const cameraTweenActiveRef = useRef(false);
  const prevFocusedStateRef = useRef<{ active?: string; selected?: string }>({});

  const zones = useMemo(() => getWorldZones(world.id), [world.id]);

  const plots = useMemo(() => {
    return zones.flatMap((zone) => {
      const elements = getZoneElements(zone.id);
      const zoneUnlocked = sanctuary.unlockedZoneIds.includes(zone.id);
      return elements.map(({ key, blueprint }) => ({
        key,
        zoneId: zone.id,
        zoneOrder: zone.order,
        zoneUnlocked,
        blueprint,
        position: getPlotPosition(zone.order, blueprint.siteIndex),
      }));
    });
  }, [zones, sanctuary.unlockedZoneIds]);

  const activeBuildPos = useMemo(() => {
    if (!activeBuildElementKey) return undefined;
    return plots.find((p) => p.key === activeBuildElementKey)?.position;
  }, [activeBuildElementKey, plots]);

  // Apply initial camera zoom & target once on mount so React re-renders never override user orbit
  useEffect(() => {
    if (cameraInitializedRef.current) return;
    const ortho = camera as THREE.OrthographicCamera;
    if (ortho.isOrthographicCamera) {
      ortho.zoom = defaultZoom;
      ortho.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.55, 0);
      controlsRef.current.update();
    }
    zoomGoalRef.current = defaultZoom;
    cameraInitializedRef.current = true;
  }, [camera, defaultZoom]);

  // Smoothly zoom in when a build session starts, gently frame on selection, and zoom out when returning to overview
  useEffect(() => {
    const prev = prevFocusedStateRef.current;
    if (prev.active === activeBuildElementKey && prev.selected === selectedElementKey) return;
    prevFocusedStateRef.current = { active: activeBuildElementKey, selected: selectedElementKey };

    if (activeBuildElementKey) {
      const match = plots.find((p) => p.key === activeBuildElementKey);
      if (match) {
        targetGoalRef.current.set(match.position[0], match.position[1] + 0.48, match.position[2]);
        zoomGoalRef.current = Math.min(80, Math.max(54, defaultZoom * 2.0));
        cameraTweenActiveRef.current = true;
        return;
      }
    }

    if (selectedElementKey) {
      const match = plots.find((p) => p.key === selectedElementKey);
      if (match) {
        targetGoalRef.current.set(match.position[0] * 0.7, 0.6, match.position[2] * 0.7);
        zoomGoalRef.current = Math.min(68, Math.max(defaultZoom * 1.28, defaultZoom + 8));
        cameraTweenActiveRef.current = true;
        return;
      }
    }

    // Returned to overview (only trigger smooth zoom-out if we were previously building or zoomed)
    if (prev.active) {
      targetGoalRef.current.set(0, 0.55, 0);
      zoomGoalRef.current = defaultZoom;
      cameraTweenActiveRef.current = true;
    }
  }, [activeBuildElementKey, selectedElementKey, plots, defaultZoom]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      cameraTweenActiveRef.current = false;
      const ortho = camera as THREE.OrthographicCamera;
      ortho.zoom = Math.min(120, ortho.zoom * 1.2);
      ortho.updateProjectionMatrix();
      controlsRef.current?.update();
    },
    zoomOut: () => {
      cameraTweenActiveRef.current = false;
      const ortho = camera as THREE.OrthographicCamera;
      ortho.zoom = Math.max(16, ortho.zoom * 0.82);
      ortho.updateProjectionMatrix();
      controlsRef.current?.update();
    },
    resetView: () => {
      const ortho = camera as THREE.OrthographicCamera;
      ortho.position.set(22, 20, 22);
      targetGoalRef.current.set(0, 0.35, 0);
      zoomGoalRef.current = defaultZoom;
      cameraTweenActiveRef.current = true;
    },
    focusActiveBuilding: () => {
      const key = activeBuildElementKey || selectedElementKey;
      const match = key ? plots.find((p) => p.key === key) : undefined;
      if (!match) return;
      targetGoalRef.current.set(match.position[0], match.position[1] + 0.48, match.position[2]);
      zoomGoalRef.current = Math.min(80, Math.max(54, defaultZoom * 2.0));
      cameraTweenActiveRef.current = true;
    },
  }), [camera, defaultZoom, activeBuildElementKey, selectedElementKey, plots]);

  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    const ortho = camera as THREE.OrthographicCamera;

    // Gentle scrolling ocean wave ribbons along the outer turquoise shoreline
    if (biome === 'lush' || biome === 'desert') {
      tex.waterEdge.offset.x = (clock.getElapsedTime() * 0.09) % 1;
      tex.water.offset.x = (clock.getElapsedTime() * 0.025) % 1;
      tex.water.offset.y = (clock.getElapsedTime() * 0.015) % 1;
    }

    if (controls && cameraTweenActiveRef.current) {
      const factor = 1 - Math.exp(-4.8 * Math.min(delta, 0.08));
      controls.target.lerp(targetGoalRef.current, factor);

      let zoomDone = true;
      if (ortho.isOrthographicCamera) {
        const dz = zoomGoalRef.current - ortho.zoom;
        if (Math.abs(dz) > 0.08) {
          ortho.zoom += dz * factor;
          ortho.updateProjectionMatrix();
          zoomDone = false;
        } else {
          ortho.zoom = zoomGoalRef.current;
          ortho.updateProjectionMatrix();
        }
      }

      controls.update();

      if (zoomDone && controls.target.distanceTo(targetGoalRef.current) < 0.03) {
        controls.target.copy(targetGoalRef.current);
        controls.update();
        cameraTweenActiveRef.current = false;
      }
    }

    if (!showLabels || !labelRefs?.current) return;
    camera.updateMatrixWorld();
    const halfW = size.width / 2;
    const halfH = size.height / 2;

    const projected: Array<{
      key: string;
      el: HTMLButtonElement;
      x: number;
      y: number;
      inView: boolean;
    }> = [];

    for (const plot of plots) {
      const el = labelRefs.current[plot.key];
      if (!el) continue;
      const isBuilding = activeBuildElementKey === plot.key;
      const yOffset = isBuilding ? 3.25 : 1.75;
      _projVec.set(plot.position[0], plot.position[1] + yOffset, plot.position[2]);
      _projVec.project(camera);

      const x = _projVec.x * halfW + halfW;
      const y = -_projVec.y * halfH + halfH;
      const inView = _projVec.z >= -1 && _projVec.z <= 1;
      projected.push({ key: plot.key, el, x, y, inView });
    }

    projected.sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < projected.length; i += 1) {
        for (let j = i + 1; j < projected.length; j += 1) {
          const a = projected[i];
          const b = projected[j];
          if (!a.inView || !b.inView) continue;
          const dx = Math.abs(a.x - b.x);
          const dy = Math.abs(a.y - b.y);
          if (dx < 138 && dy < 27) {
            const push = (28 - dy) * 0.52;
            a.y -= push;
            b.y += push;
          }
        }
      }
    }

    for (const item of projected) {
      item.el.style.opacity = item.inView ? '1' : '0';
      item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  const rockColorMain =
    biome === 'volcanic'
      ? (isNight ? '#443647' : '#5f4d61')
      : biome === 'crystal'
        ? (isNight ? '#5c418a' : '#8564bd')
        : biome === 'snow'
          ? (isNight ? '#8ca8c4' : '#d3e4f5')
          : biome === 'desert'
            ? (isNight ? '#a66b41' : '#d99159')
            : (isNight ? '#7c8c99' : '#aeb9c2');

  const rockColorDark =
    biome === 'volcanic'
      ? (isNight ? '#2a202b' : '#403242')
      : biome === 'crystal'
        ? (isNight ? '#3d2863' : '#5b3d8f')
        : biome === 'snow'
          ? (isNight ? '#5d7c99' : '#9eb8d1')
          : biome === 'desert'
            ? (isNight ? '#75472a' : '#b36b3c')
            : (isNight ? '#566470' : '#8a98a3');

  const earthSideTex =
    biome === 'desert'
      ? tex.desertSide
      : biome === 'snow'
        ? tex.snowSide
        : biome === 'volcanic'
          ? tex.volcanicSide
          : biome === 'crystal'
            ? tex.crystalSide
            : tex.earthSide;

  const groundTex =
    biome === 'desert'
      ? tex.desertDeck
      : biome === 'snow'
        ? tex.snowDeck
        : biome === 'volcanic'
          ? tex.volcanicDeck
          : biome === 'crystal'
            ? tex.crystalDeck
            : tex.grassDeck;

  const channelTex =
    biome === 'volcanic'
      ? tex.lavaRiver
      : biome === 'snow'
        ? tex.iceWater
        : biome === 'crystal'
          ? tex.crystalRiver
          : tex.water;

  const showTurquoiseBay = biome === 'lush' || biome === 'desert' || biome === 'snow';
  const rimGlowColor =
    biome === 'volcanic'
      ? '#fb923c'
      : biome === 'crystal'
        ? '#c084fc'
        : isNight
          ? '#7dd3fc'
          : '#ffffff';

  return (
    <>
      {/* Full 360° Sky / Cosmos synced with camera rotation */}
      <SkyEnvironment360 isNight={isNight} worldId={world.id} />

      {/* Bright cheerful Color-Land daylight / Cozy violet-indigo moonlight */}
      <ambientLight intensity={isNight ? 0.78 : 0.94} color={isNight ? '#c7d2fe' : '#fffdf7'} />
      <hemisphereLight
        args={[isNight ? '#a5b4fc' : '#e0f7ff', isNight ? '#1e1b4b' : '#8c6d4f', isNight ? 0.72 : 0.85]}
      />
      <directionalLight
        position={isNight ? [-12, 22, 14] : [16, 26, 14]}
        intensity={isNight ? 1.35 : 1.48}
        color={isNight ? '#e0e7ff' : '#fff7e6'}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />

      {/* Main Layered Isometric Diorama Island (Color Land + Project Aurora + Sci-Fi Fusion) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection?.();
        }}
      >
        {/* Ultra-clean floating island base frame cushion (white in day / soft cyan in night) */}
        <mesh position={[0, -1.26, 0]}>
          <boxGeometry args={[14.95, 0.14, 14.95]} />
          <meshBasicMaterial color={rimGlowColor} transparent opacity={isNight ? 0.38 : 0.88} />
        </mesh>

        {/* Warm Layered Geological Cross-Section (Earth / Sandstone / Glacier / Obsidian / Amethyst) */}
        <mesh position={[0, -0.58, 0]} receiveShadow>
          <boxGeometry args={[14.2, 1.24, 14.2]} />
          <meshLambertMaterial map={earthSideTex} />
        </mesh>

        {/* Glowing Sci-Fi Under-Conduit Accent Panels (Project Aurora nod) */}
        {[-4.2, -0.5, 3.4].map((offset, idx) => (
          <React.Fragment key={`vent-${idx}`}>
            <mesh position={[offset, -0.62, 7.12]}>
              <boxGeometry args={[0.72, 0.16, 0.06]} />
              <meshBasicMaterial color={biome === 'volcanic' ? '#f97316' : biome === 'crystal' ? '#c084fc' : '#38bdf8'} />
            </mesh>
            <mesh position={[7.12, -0.62, offset]}>
              <boxGeometry args={[0.06, 0.16, 0.72]} />
              <meshBasicMaterial color={biome === 'volcanic' ? '#f97316' : biome === 'crystal' ? '#c084fc' : '#38bdf8'} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Main Crisp Top Turf / Sand / Snow / Basalt / Crystal Tile Surface */}
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[14.45, 0.24, 14.45]} />
          <meshLambertMaterial map={groundTex} />
        </mesh>

        {/* Signature Sunny Sandy Promenade Cross-Walkway (Color Land Lighthouse Island!) */}
        {biome !== 'volcanic' && biome !== 'crystal' && (
          <>
            <mesh position={[0.4, 0.228, 5.1]} receiveShadow>
              <boxGeometry args={[11.4, 0.025, 1.25]} />
              <meshLambertMaterial map={tex.sandPath} />
            </mesh>
            <mesh position={[-2.75, 0.228, 1.75]} receiveShadow>
              <boxGeometry args={[1.15, 0.025, 7.6]} />
              <meshLambertMaterial map={tex.sandPath} />
            </mesh>
            <mesh position={[3.55, 0.228, 1.75]} receiveShadow>
              <boxGeometry args={[1.15, 0.025, 7.6]} />
              <meshLambertMaterial map={tex.sandPath} />
            </mesh>
            <mesh position={[0.4, 0.228, -1.1]} receiveShadow>
              <boxGeometry args={[7.8, 0.025, 1.1]} />
              <meshLambertMaterial map={tex.sandPath} />
            </mesh>
          </>
        )}

        {/* Signature Turquoise Waterfront Edge Strip + Animated White Wave Foam Sides (Front-South & Central Channel!) */}
        {showTurquoiseBay ? (
          <group>
            {/* Front-edge turquoise coastal ocean slab wrapping smoothly to the outer island rim */}
            <mesh position={[0, -0.45, 6.65]} receiveShadow>
              <boxGeometry args={[14.45, 1.38, 1.5]} />
              <meshLambertMaterial map={tex.waterEdge} />
            </mesh>
            <mesh position={[0, 0.19, 6.65]} receiveShadow>
              <boxGeometry args={[14.46, 0.1, 1.52]} />
              <meshLambertMaterial map={channelTex} />
            </mesh>
            {/* Subtle sandy beachfront trim separating grass and turquoise water */}
            <mesh position={[0, 0.225, 5.75]} receiveShadow>
              <boxGeometry args={[14.44, 0.03, 0.45]} />
              <meshLambertMaterial map={tex.sandPath} />
            </mesh>
            {/* Central glistening canal connecting into the front ocean bay */}
            <mesh position={[0.85, 0.18, 1.5]} receiveShadow>
              <boxGeometry args={[1.15, 0.14, 9.2]} />
              <meshLambertMaterial map={channelTex} />
            </mesh>
            {/* Charming Bobbing Boats & Buoy Cones along the front turquoise bay (uploaded reference!) */}
            <WaterfrontBoat pos={[-4.7, 0.22, 6.65]} rotationY={Math.PI * 0.45} trimColor="#f25c54" />
            <WaterfrontBoat pos={[3.1, 0.22, 6.68]} rotationY={0.18} isRowboat />
            <WaterfrontBoat pos={[4.3, 0.22, 6.68]} rotationY={0.18} isRowboat />
            <WaterfrontBoat pos={[5.5, 0.22, 6.68]} rotationY={0.18} isRowboat />
            <ChannelBuoy pos={[-1.9, 0.24, 6.8]} />
            <ChannelBuoy pos={[6.5, 0.24, 6.7]} />
          </group>
        ) : (
          <group>
            {/* Glowing lava / amethyst energy channel & front waterfall edge */}
            <mesh position={[0.85, 0.18, 1.5]} receiveShadow>
              <boxGeometry args={[1.15, 0.14, 11.4]} />
              <meshLambertMaterial map={channelTex} />
            </mesh>
            <mesh position={[0.85, -0.45, 7.12]}>
              <boxGeometry args={[1.15, 1.32, 0.12]} />
              <meshBasicMaterial color={biome === 'volcanic' ? '#f97316' : '#c084fc'} />
            </mesh>
          </group>
        )}

        {/* Stylized Two-Tone Pines, Rounded Canopy Trees, Flowers & Coastal Rocks (Synthesizing ALL References!) */}
        {biome === 'lush' && (
          <group>
            <StylizedPineTree pos={[-6.15, 0.22, 4.5]} height={1.15} foliageA="#329499" foliageB="#49bfb8" />
            <StylizedPineTree pos={[-6.25, 0.22, 1.8]} height={0.95} foliageA="#2f858a" foliageB="#43b0a9" />
            <StylizedCanopyTree pos={[6.15, 0.22, 3.8]} scale={1.1} leafA="#44b868" leafB="#73e084" />
            <StylizedCanopyTree pos={[6.2, 0.22, -2.0]} scale={0.96} leafA="#3da862" leafB="#6ad97c" />
            <StylizedPineTree pos={[3.9, 0.22, -5.8]} height={1.08} foliageA="#329499" foliageB="#49bfb8" />
            <StylizedCanopyTree pos={[-6.1, 0.22, -1.6]} scale={0.92} leafA="#46bf6c" leafB="#7ce388" />
            <CoastalRock pos={[-5.95, 0.2, 5.2]} scale={1.05} color="#adb8c2" />
            <CoastalRock pos={[0.2, 0.2, 6.2]} scale={0.9} color="#adb8c2" />
            <CoastalRock pos={[5.95, 0.2, 5.2]} scale={0.95} color="#9faab5" />
            <FlowerPatch pos={[-3.3, 0.22, 2.5]} petalColor="#ffffff" />
            <FlowerPatch pos={[-2.0, 0.22, 4.4]} petalColor="#fbcfe8" />
            <FlowerPatch pos={[3.7, 0.22, 4.4]} petalColor="#ffffff" />
            <FlowerPatch pos={[4.3, 0.22, 1.2]} petalColor="#fef08a" />
          </group>
        )}

        {biome === 'desert' && (
          <group>
            <CoastalRock pos={[-6.0, 0.2, 4.7]} scale={1.15} color="#d48952" />
            <CoastalRock pos={[6.05, 0.2, 3.9]} scale={1.0} color="#c77d48" />
            <CoastalRock pos={[6.05, 0.2, -1.9]} scale={0.92} color="#c77d48" />
            <StylizedCanopyTree pos={[-6.1, 0.22, 2.0]} scale={0.95} leafA="#58a656" leafB="#86cf63" />
            <StylizedCanopyTree pos={[3.8, 0.22, -5.6]} scale={0.9} leafA="#58a656" leafB="#86cf63" />
          </group>
        )}

        {biome === 'snow' && (
          <group>
            <StylizedPineTree pos={[-6.15, 0.22, 4.5]} height={1.12} foliageA="#94c6e3" foliageB="#e2f2ff" />
            <StylizedPineTree pos={[-6.2, 0.22, 1.9]} height={0.95} foliageA="#7fb5d6" foliageB="#d4ecff" />
            <StylizedPineTree pos={[6.1, 0.22, 3.6]} height={1.05} foliageA="#8bc0de" foliageB="#e2f2ff" />
            <CoastalRock pos={[5.95, 0.2, 5.1]} scale={0.95} color="#b8cde0" />
          </group>
        )}

        {(biome === 'volcanic' || biome === 'crystal') && (
          <group>
            {[
              [-6.1, 4.6],
              [-6.15, 2.0],
              [6.1, 3.5],
              [6.1, -1.8],
              [3.9, 5.6],
              [-1.3, 5.8],
            ].map(([bx, bz], i) => (
              <group key={`bprop-${i}`} position={[bx, 0.22, bz]}>
                {biome === 'crystal' ? (
                  <mesh position={[0, 0.36, 0]} castShadow>
                    <octahedronGeometry args={[0.3 + (i % 2) * 0.1, 0]} />
                    <meshBasicMaterial color={i % 2 === 0 ? '#c084fc' : '#38bdf8'} />
                  </mesh>
                ) : (
                  <group>
                    <mesh position={[0, 0.24, 0]} castShadow>
                      <dodecahedronGeometry args={[0.32, 0]} />
                      <meshLambertMaterial color="#342b38" flatShading />
                    </mesh>
                    <mesh position={[0.14, 0.08, 0.14]}>
                      <boxGeometry args={[0.26, 0.08, 0.26]} />
                      <meshBasicMaterial color="#f97316" />
                    </mesh>
                  </group>
                )}
              </group>
            ))}
          </group>
        )}

        <FacetedCliffPeak pos={[-5.2, 0.2, -5.1]} radius={2.2} height={3.6} color={rockColorMain} />
        <FacetedCliffPeak pos={[-3.0, 0.2, -5.6]} radius={1.6} height={2.7} color={rockColorDark} hasFlag />
        <FacetedCliffPeak pos={[-5.7, 0.2, -2.5]} radius={1.6} height={2.6} color={rockColorDark} />
        <FacetedCliffPeak pos={[-0.7, 0.2, -5.8]} radius={1.25} height={2.0} color={rockColorMain} />
        <BaccalaureateMonument gems={milestoneGems} isNight={isNight} />

        <PerimeterLantern pos={[-5.5, 0.22, 4.4]} isNight={isNight} />
        <PerimeterLantern pos={[0.2, 0.22, 5.2]} isNight={isNight} />
        <PerimeterLantern pos={[5.9, 0.22, 1.2]} isNight={isNight} />
        <PerimeterLantern pos={[5.8, 0.22, -4.6]} isNight={isNight} />

        <LivingColony
          streak={streak}
          completedCount={sanctuary.completedElementIds.length}
          isNight={isNight}
          biome={biome}
          subjectColor={activeSubjectColor}
          activeBuildPos={activeBuildPos}
        />

        {plots.map(({ key, zoneId, zoneUnlocked, blueprint, position }) => {
          const baseProgress = getSanctuaryElementProgress(sanctuary, key);
          const isBuildingNow = activeBuildElementKey === key;
          const requiredSeconds = blueprint.durationMinutes * 60;
          const progress = isBuildingNow
            ? Math.min(1, baseProgress + liveAddedSeconds / requiredSeconds)
            : baseProgress;
          const status = getSanctuaryElementStatus(sanctuary, key);
          const isSelected = selectedElementKey === key;
          const isLocked = !zoneUnlocked || status === 'locked';
          const isCelebrating = celebratingElementKeys?.includes(key) ?? false;

          return (
            <group
              key={key}
              position={position}
              onClick={(e) => {
                e.stopPropagation();
                if (!isLocked) onSelectElement(key, zoneId);
              }}
            >
              <PixelArchitectElement
                kind={blueprint.kind}
                biome={biome}
                subjectColor={isBuildingNow ? activeSubjectColor : '#38bdf8'}
                progress={progress}
                isBuildingNow={isBuildingNow}
                isSelected={isSelected}
                isLocked={isLocked}
                isNight={isNight}
                isCelebrating={isCelebrating}
              />
            </group>
          );
        })}
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minZoom={16}
        maxZoom={120}
        minPolarAngle={0.28}
        maxPolarAngle={Math.PI / 2 - 0.14}
        onStart={() => {
          cameraTweenActiveRef.current = false;
        }}
      />

      <PixelPostProcessing />
    </>
  );
});

CozyVoxelScene.displayName = 'CozyVoxelScene';
