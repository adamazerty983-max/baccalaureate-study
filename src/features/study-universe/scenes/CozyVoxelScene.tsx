import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getWorldZones, getZoneElements } from '../sanctuaryCatalog';
import type {
  SanctuaryLanguage,
  SanctuaryState,
  SanctuaryWorldDefinition,
} from '../sanctuaryTypes';
import type { UniverseGraphicsPreset } from '../types';
import { getSanctuaryElementProgress, getSanctuaryElementStatus } from '../sanctuaryProgression';
import { PixelArchitectElement } from './PixelArchitectModels';
import { getPixelTextureSet } from './PixelTextures';
import { RealisticWater } from './RealisticWater';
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
  graphicsPreset?: UniverseGraphicsPreset;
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

function getBiomeColors(biome: string, isNight: boolean) {
  switch (biome) {
    case 'desert':
      return {
        rockMain: isNight ? '#594233' : '#785a43',
        rockDark: isNight ? '#38281f' : '#4d392b',
        rockHighlight: isNight ? '#7a5c45' : '#9c785c',
        accentGlow: '#e8a23a',
        foliageA: '#4e6346',
        foliageB: '#667d56',
      };
    case 'snow':
      return {
        rockMain: isNight ? '#44586e' : '#647d96',
        rockDark: isNight ? '#283647' : '#3d5166',
        rockHighlight: isNight ? '#6e88a3' : '#a7bdd1',
        accentGlow: '#6cc6eb',
        foliageA: '#54738a',
        foliageB: '#9ebad1',
      };
    case 'volcanic':
      return {
        rockMain: isNight ? '#2e2933' : '#423a47',
        rockDark: isNight ? '#1a171f' : '#26212b',
        rockHighlight: isNight ? '#494152' : '#5e5366',
        accentGlow: '#e66c28',
        foliageA: '#453430',
        foliageB: '#6e4934',
      };
    case 'crystal':
      return {
        rockMain: isNight ? '#3b2f54' : '#504170',
        rockDark: isNight ? '#231b36' : '#31264a',
        rockHighlight: isNight ? '#5d4a85' : '#7661a3',
        accentGlow: '#a67de8',
        foliageA: '#524078',
        foliageB: '#7a5cb8',
      };
    default:
      return {
        rockMain: isNight ? '#445966' : '#58707a',
        rockDark: isNight ? '#2a3945' : '#374854',
        rockHighlight: isNight ? '#637c8a' : '#789199',
        accentGlow: '#43bae8',
        foliageA: '#35695f',
        foliageB: '#4f8a77',
      };
  }
}

/** Irregular polygonal floating landmass shape (keeps all plot positions comfortably inside!). */
function createIslandShape(): THREE.Shape {
  const pts: Array<[number, number]> = [
    [-7.35, -3.4],
    [-6.95, -5.85],
    [-4.6, -7.25],
    [-1.4, -7.55],
    [1.8, -7.25],
    [4.95, -7.0],
    [7.25, -5.1],
    [7.65, -2.1],
    [7.35, 1.3],
    [7.55, 4.3],
    [6.1, 6.7],
    [3.35, 7.15],
    [-0.1, 7.45],
    [-3.45, 7.05],
    [-6.3, 6.45],
    [-7.45, 3.8],
    [-7.7, 0.3],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  return shape;
}

/** Jointed angular geological outcrop slab (replaces cartoonish smooth coneGeometry!). */
const GeologicalOutcrop: React.FC<{
  pos: [number, number, number];
  scale?: [number, number, number];
  rotY?: number;
  colorMain: string;
  colorDark: string;
  hasFlag?: boolean;
}> = ({ pos, scale = [1, 1, 1], rotY = 0, colorMain, colorDark, hasFlag = false }) => (
  <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
    {/* Main stepped basalt prism */}
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow rotation={[0.04, 0.35, -0.06]}>
      <cylinderGeometry args={[0.62, 1.25, 1.9, 6]} />
      <meshStandardMaterial color={colorMain} roughness={0.92} metalness={0.04} flatShading />
    </mesh>
    {/* Offset fractured shoulder block */}
    <mesh position={[0.68, 0.55, 0.35]} castShadow receiveShadow rotation={[0.12, 0.9, 0.1]}>
      <dodecahedronGeometry args={[0.72, 0]} />
      <meshStandardMaterial color={colorDark} roughness={0.94} metalness={0.04} flatShading />
    </mesh>
    {/* Crown ridge cap */}
    <mesh position={[-0.25, 1.72, -0.1]} castShadow receiveShadow rotation={[-0.08, 0.5, 0.12]}>
      <dodecahedronGeometry args={[0.48, 0]} />
      <meshStandardMaterial color={colorMain} roughness={0.9} metalness={0.04} flatShading />
    </mesh>
    {hasFlag && (
      <group position={[-0.22, 2.08, -0.1]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.04, 0.84, 6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[0.18, 0.68, 0]}>
          <boxGeometry args={[0.32, 0.16, 0.025]} />
          <meshStandardMaterial color="#d99536" roughness={0.55} />
        </mesh>
      </group>
    )}
  </group>
);

/** Grounded cluster of faceted rocks around perimeter edges. */
const RockCluster: React.FC<{
  pos: [number, number, number];
  scale?: number;
  color: string;
}> = ({ pos, scale = 1, color }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.16, 0]} castShadow receiveShadow rotation={[0.15, 0.5, 0.08]}>
      <dodecahedronGeometry args={[0.32, 0]} />
      <meshStandardMaterial color={color} roughness={0.93} flatShading />
    </mesh>
    <mesh position={[0.24, 0.09, 0.16]} castShadow receiveShadow rotation={[0.2, 1.2, -0.1]}>
      <dodecahedronGeometry args={[0.18, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </mesh>
  </group>
);

/** Desaturated, refined low-poly conifer cluster fitting the sci-fi terraformed palette. */
const TerraformedPine: React.FC<{
  pos: [number, number, number];
  scale?: number;
  foliageA: string;
  foliageB: string;
}> = ({ pos, scale = 1, foliageA, foliageB }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.18, 0]} castShadow>
      <cylinderGeometry args={[0.055, 0.08, 0.36, 6]} />
      <meshStandardMaterial color="#4a3e35" roughness={0.92} />
    </mesh>
    <mesh position={[0, 0.52, 0]} castShadow receiveShadow rotation={[0, 0.4, 0]}>
      <cylinderGeometry args={[0.12, 0.34, 0.44, 6]} />
      <meshStandardMaterial color={foliageA} roughness={0.86} flatShading />
    </mesh>
    <mesh position={[0, 0.84, 0]} castShadow receiveShadow rotation={[0, 1.1, 0]}>
      <cylinderGeometry args={[0.02, 0.25, 0.42, 6]} />
      <meshStandardMaterial color={foliageB} roughness={0.84} flatShading />
    </mesh>
  </group>
);

/** Compact mineral crystal formation (desaturated sci-fi accent). */
const MineralSpire: React.FC<{
  pos: [number, number, number];
  scale?: number;
  color: string;
}> = ({ pos, scale = 1, color }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.26, 0]} rotation={[0.12, 0.3, -0.08]} castShadow>
      <octahedronGeometry args={[0.2, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.28}
        roughness={0.28}
        metalness={0.22}
        flatShading
      />
    </mesh>
    <mesh position={[0.16, 0.16, 0.1]} rotation={[-0.2, 0.8, 0.25]}>
      <octahedronGeometry args={[0.13, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.22}
        roughness={0.32}
        metalness={0.18}
        flatShading
      />
    </mesh>
  </group>
);

/** Restrained architectural perimeter beacon bollard. */
const PerimeterBeacon: React.FC<{
  pos: [number, number, number];
  isNight: boolean;
  accentColor: string;
}> = ({ pos, isNight, accentColor }) => (
  <group position={pos}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.06, 0.48, 6]} />
      <meshStandardMaterial color="#364252" roughness={0.45} metalness={0.7} />
    </mesh>
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[0.1, 0.09, 0.1]} />
      <meshStandardMaterial
        color={isNight ? '#f4b54d' : accentColor}
        emissive={isNight ? '#f0a43b' : accentColor}
        emissiveIntensity={isNight ? 1.1 : 0.45}
        roughness={0.3}
      />
    </mesh>
  </group>
);

/** Compact Baccalaureate Honor Obelisk lighting a mineral gem per unlocked milestone. */
const BaccalaureateMonument: React.FC<{
  gems?: Array<{ color: string; unlocked: boolean }>;
  isNight: boolean;
  reducedMotion: boolean;
}> = ({ gems = [], isNight, reducedMotion }) => {
  const ringRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.y = clock.getElapsedTime() * 0.4;
    }
  });
  const count = Math.max(6, gems.length);

  return (
    <group position={[5.65, 0.22, 4.9]} scale={0.95}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.56, 0.24, 6]} />
        <meshStandardMaterial color="#2f3b4a" roughness={0.48} metalness={0.62} flatShading />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.22, 0.94, 6]} />
        <meshStandardMaterial color="#cdd6e0" roughness={0.42} metalness={0.28} flatShading />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <octahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial
          color={gems.some((g) => g.unlocked) ? '#f0a43b' : '#526070'}
          emissive={gems.some((g) => g.unlocked) ? '#f0a43b' : '#000000'}
          emissiveIntensity={0.65}
          roughness={0.28}
          metalness={0.3}
          flatShading
        />
      </mesh>
      <group ref={ringRef} position={[0, 0.92, 0]}>
        {Array.from({ length: count }, (_, idx) => {
          const gem = gems[idx];
          const angle = (idx / count) * Math.PI * 2;
          const unlocked = Boolean(gem?.unlocked);
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.42, Math.sin(idx * 1.4) * 0.06, Math.sin(angle) * 0.42]}
            >
              <octahedronGeometry args={[unlocked ? 0.085 : 0.055, 0]} />
              <meshStandardMaterial
                color={unlocked ? gem.color : isNight ? '#334155' : '#64748b'}
                emissive={unlocked ? gem.color : '#000000'}
                emissiveIntensity={unlocked ? 0.5 : 0}
                roughness={0.35}
                metalness={0.2}
                flatShading
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/** Small hovering satellite rock islet suspended near the main landmass. */
const SatelliteIslet: React.FC<{
  basePos: [number, number, number];
  scale: number;
  phase: number;
  colorMain: string;
  colorDark: string;
  glowColor: string;
  reducedMotion: boolean;
}> = ({ basePos, scale, phase, colorMain, colorDark, glowColor, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    ref.current.position.y = basePos[1] + Math.sin(clock.getElapsedTime() * 0.55 + phase) * 0.16;
  });

  return (
    <group ref={ref} position={basePos} scale={scale}>
      <mesh position={[0, 0.14, 0]} receiveShadow rotation={[0, phase, 0]}>
        <cylinderGeometry args={[1.18, 0.94, 0.38, 7]} />
        <meshStandardMaterial color={colorMain} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, -0.52, 0]} rotation={[Math.PI, phase * 1.4, -0.06]}>
        <coneGeometry args={[0.94, 1.15, 6]} />
        <meshStandardMaterial color={colorDark} roughness={0.94} flatShading />
      </mesh>
      <mesh position={[0.42, -0.1, 0.56]}>
        <boxGeometry args={[0.3, 0.08, 0.08]} />
        <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.1} />
      </mesh>
    </group>
  );
};

const _projVec = new THREE.Vector3();

export const CozyVoxelScene = forwardRef<CozyVoxelSceneHandle, CozyVoxelSceneProps>(({
  world,
  sanctuary,
  graphicsPreset = 'medium',
  selectedElementKey,
  activeBuildElementKey,
  liveAddedSeconds = 0,
  streak = 0,
  activeSubjectColor = '#38a8d8',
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
  const bc = useMemo(() => getBiomeColors(biome, isNight), [biome, isNight]);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Build organic irregular polygonal floating plateau geometry once
  const islandGeo = useMemo(() => {
    const shape = createIslandShape();
    const slab = new THREE.ExtrudeGeometry(shape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.26,
      bevelSegments: 1,
    });
    slab.rotateX(Math.PI / 2);
    slab.computeVertexNormals();

    const lowerShape = createIslandShape();
    const under = new THREE.ExtrudeGeometry(lowerShape, {
      depth: 1.15,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.45,
      bevelSegments: 1,
    });
    under.rotateX(Math.PI / 2);
    under.scale(0.82, 1, 0.82);
    under.computeVertexNormals();

    return { slab, under };
  }, []);

  useEffect(() => {
    return () => {
      islandGeo.slab.dispose();
      islandGeo.under.dispose();
    };
  }, [islandGeo]);

  // Framing so the irregular island + rocky underside + satellite rocks read beautifully together
  const defaultZoom = useMemo(() => {
    const w = size.width || 1000;
    const h = size.height || 520;
    const fitW = w / 23.0;
    const fitH = h / 16.5;
    return Math.max(24, Math.min(48, Math.min(fitW, fitH)));
  }, [size.width, size.height]);

  const cameraInitializedRef = useRef(false);
  const targetGoalRef = useRef(new THREE.Vector3(0, -0.1, 0));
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

  useEffect(() => {
    if (cameraInitializedRef.current) return;
    const ortho = camera as THREE.OrthographicCamera;
    if (ortho.isOrthographicCamera) {
      ortho.zoom = defaultZoom;
      ortho.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(0, -0.1, 0);
      controlsRef.current.update();
    }
    zoomGoalRef.current = defaultZoom;
    cameraInitializedRef.current = true;
  }, [camera, defaultZoom]);

  useEffect(() => {
    const prev = prevFocusedStateRef.current;
    if (prev.active === activeBuildElementKey && prev.selected === selectedElementKey) return;
    prevFocusedStateRef.current = { active: activeBuildElementKey, selected: selectedElementKey };

    if (activeBuildElementKey) {
      const match = plots.find((p) => p.key === activeBuildElementKey);
      if (match) {
        targetGoalRef.current.set(match.position[0], match.position[1] + 0.45, match.position[2]);
        zoomGoalRef.current = Math.min(76, Math.max(50, defaultZoom * 1.92));
        cameraTweenActiveRef.current = true;
        return;
      }
    }

    if (selectedElementKey) {
      const match = plots.find((p) => p.key === selectedElementKey);
      if (match) {
        targetGoalRef.current.set(match.position[0] * 0.65, 0.2, match.position[2] * 0.65);
        zoomGoalRef.current = Math.min(64, Math.max(defaultZoom * 1.24, defaultZoom + 7));
        cameraTweenActiveRef.current = true;
        return;
      }
    }

    if (prev.active) {
      targetGoalRef.current.set(0, -0.1, 0);
      zoomGoalRef.current = defaultZoom;
      cameraTweenActiveRef.current = true;
    }
  }, [activeBuildElementKey, selectedElementKey, plots, defaultZoom]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      cameraTweenActiveRef.current = false;
      const ortho = camera as THREE.OrthographicCamera;
      ortho.zoom = Math.min(115, ortho.zoom * 1.2);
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
      targetGoalRef.current.set(0, -0.1, 0);
      zoomGoalRef.current = defaultZoom;
      cameraTweenActiveRef.current = true;
    },
    focusActiveBuilding: () => {
      const key = activeBuildElementKey || selectedElementKey;
      const match = key ? plots.find((p) => p.key === key) : undefined;
      if (!match) return;
      targetGoalRef.current.set(match.position[0], match.position[1] + 0.45, match.position[2]);
      zoomGoalRef.current = Math.min(76, Math.max(50, defaultZoom * 1.92));
      cameraTweenActiveRef.current = true;
    },
  }), [camera, defaultZoom, activeBuildElementKey, selectedElementKey, plots]);

  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    const ortho = camera as THREE.OrthographicCamera;

    if (!reducedMotion && (biome === 'lush' || biome === 'desert')) {
      tex.water.offset.x = (clock.getElapsedTime() * 0.015) % 1;
    }

    if (controls && cameraTweenActiveRef.current) {
      const factor = reducedMotion ? 1 : 1 - Math.exp(-4.8 * Math.min(delta, 0.08));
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
      const yOffset = isBuilding ? 3.1 : 1.75;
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

  const channelTex =
    biome === 'volcanic'
      ? tex.lavaRiver
      : biome === 'snow'
        ? tex.iceWater
        : biome === 'crystal'
          ? tex.crystalRiver
          : tex.water;

  const shadowMapSize = graphicsPreset === 'high' ? 1024 : 512;
  const starCount = graphicsPreset === 'low' ? 180 : graphicsPreset === 'medium' ? 300 : 420;

  return (
    <>
      <SkyEnvironment360 isNight={isNight} worldId={world.id} starCount={starCount} />

      {/* Single coherent warm sun / crisp moonlight key + cool slate hemisphere fill */}
      <hemisphereLight
        args={[isNight ? '#8fb0eb' : '#d1e3f5', isNight ? '#1b243b' : '#33404d', isNight ? 0.92 : 0.85]}
      />
      <directionalLight
        position={isNight ? [16, 26, 18] : [16, 26, 15]}
        intensity={isNight ? 2.35 : 2.6}
        color={isNight ? '#dce8ff' : '#ffe5bf'}
        castShadow={graphicsPreset !== 'low'}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-camera-near={1}
        shadow-camera-far={62}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      {/* Subtle cool violet-cyan back-rim light separating cliff ridges */}
      <directionalLight
        position={[-16, 10, -18]}
        intensity={isNight ? 0.65 : 0.42}
        color="#85a8e0"
      />

      {/* Main Irregular Multi-Layer Floating Landmass */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection?.();
        }}
      >
        {/* Top Beveled Plateau Deck */}
        <mesh position={[0, 0.02, 0]} geometry={islandGeo.slab} receiveShadow>
          <meshStandardMaterial
            map={groundTex}
            roughness={0.89}
            metalness={0.05}
          />
        </mesh>

        {/* Stratified Lower Rock Slab Tier */}
        <mesh position={[0, -0.95, 0]} geometry={islandGeo.under} receiveShadow castShadow>
          <meshStandardMaterial
            map={earthSideTex}
            roughness={0.94}
            metalness={0.04}
            flatShading
          />
        </mesh>

        {/* Dramatic Faceted Underside Crags & Geological Taper Spires */}
        {[
          { pos: [0, -2.55, 0] as [number, number, number], rTop: 5.4, rBot: 1.9, h: 2.2, seg: 7, rot: 0.2 },
          { pos: [-2.8, -2.25, 2.2] as [number, number, number], rTop: 2.2, rBot: 0.65, h: 1.9, seg: 6, rot: 0.9 },
          { pos: [3.1, -2.4, 1.8] as [number, number, number], rTop: 2.4, rBot: 0.55, h: 2.3, seg: 6, rot: 1.5 },
          { pos: [2.4, -2.2, -2.7] as [number, number, number], rTop: 2.1, rBot: 0.7, h: 1.8, seg: 6, rot: 2.2 },
          { pos: [-2.9, -2.5, -2.3] as [number, number, number], rTop: 2.6, rBot: 0.6, h: 2.4, seg: 6, rot: 0.6 },
          { pos: [0.3, -3.9, 0.1] as [number, number, number], rTop: 1.9, rBot: 0.35, h: 1.5, seg: 5, rot: 1.1 },
        ].map((crag, idx) => (
          <mesh
            key={`crag-${idx}`}
            position={crag.pos}
            rotation={[0.04 * (idx % 3 - 1), crag.rot, 0.04 * (idx % 2 === 0 ? 1 : -1)]}
          >
            <cylinderGeometry args={[crag.rTop, crag.rBot, crag.h, crag.seg]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? bc.rockDark : bc.rockMain}
              roughness={0.95}
              metalness={0.05}
              flatShading
            />
          </mesh>
        ))}

        {/* Embedded Cliffside Technical Power Vents (clearly visible on beveled front faces!) */}
        {[
          { pos: [-3.1, -0.45, 7.28] as [number, number, number], rotY: 0 },
          { pos: [1.3, -0.45, 7.52] as [number, number, number], rotY: 0 },
          { pos: [7.68, -0.45, 2.2] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [7.78, -0.45, -2.3] as [number, number, number], rotY: Math.PI / 2 },
        ].map((vent, idx) => (
          <group key={`vent-${idx}`} position={vent.pos} rotation={[0, vent.rotY, 0]}>
            <mesh>
              <boxGeometry args={[1.18, 0.36, 0.22]} />
              <meshStandardMaterial color="#1d2633" roughness={0.48} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0, 0.1]}>
              <boxGeometry args={[0.88, 0.14, 0.08]} />
              <meshStandardMaterial
                color={bc.accentGlow}
                emissive={bc.accentGlow}
                emissiveIntensity={1.65}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* Subsurface Technical Generator Pod & Vertical Conduit Pipes (Mars Diorama / Project Aurora nod) */}
        <group position={[-4.9, -1.75, 4.9]}>
          <mesh castShadow>
            <boxGeometry args={[1.2, 0.85, 1.0]} />
            <meshStandardMaterial color="#2b3645" roughness={0.46} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.12, 0.51]}>
            <boxGeometry args={[0.62, 0.16, 0.04]} />
            <meshStandardMaterial
              color={bc.accentGlow}
              emissive={bc.accentGlow}
              emissiveIntensity={0.85}
            />
          </mesh>
          <mesh position={[-0.35, 1.0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 1.3, 8]} />
            <meshStandardMaterial color="#59687a" roughness={0.42} metalness={0.75} />
          </mesh>
          <mesh position={[0.35, 1.0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 1.3, 8]} />
            <meshStandardMaterial color="#59687a" roughness={0.42} metalness={0.75} />
          </mesh>
        </group>

        {/* Contained Realistic Flowing River / Energy Canal bordered by masonry retaining banks */}
        <group position={[0.85, 0.23, 1.55]}>
          <RealisticWater
            biome={biome}
            isNight={isNight}
            length={9.6}
            width={1.24}
            reducedMotion={reducedMotion}
          />
          {/* Beveled stone retaining walls & coping curbs keeping water strictly bounded */}
          <mesh position={[-0.69, 0.025, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.16, 0.14, 9.88]} />
            <meshStandardMaterial color={bc.rockDark} roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0.69, 0.025, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.16, 0.14, 9.88]} />
            <meshStandardMaterial color={bc.rockDark} roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 0.025, 4.86]} receiveShadow castShadow>
            <boxGeometry args={[1.54, 0.14, 0.18]} />
            <meshStandardMaterial color={bc.rockDark} roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 0.025, -4.86]} receiveShadow castShadow>
            <boxGeometry args={[1.54, 0.14, 0.18]} />
            <meshStandardMaterial color={bc.rockDark} roughness={0.86} flatShading />
          </mesh>
        </group>

        {/* Jointed Geological Cliff Ridges Framing the Back Horizon (Zero smooth cones!) */}
        <GeologicalOutcrop
          pos={[-5.15, 0.18, -5.05]}
          scale={[1.45, 1.55, 1.4]}
          rotY={0.4}
          colorMain={bc.rockMain}
          colorDark={bc.rockDark}
        />
        <GeologicalOutcrop
          pos={[-2.95, 0.18, -5.65]}
          scale={[1.1, 1.25, 1.05]}
          rotY={1.3}
          colorMain={bc.rockDark}
          colorDark={bc.rockMain}
          hasFlag
        />
        <GeologicalOutcrop
          pos={[-5.65, 0.18, -2.55]}
          scale={[1.05, 1.05, 1.0]}
          rotY={2.1}
          colorMain={bc.rockHighlight}
          colorDark={bc.rockDark}
        />
        <GeologicalOutcrop
          pos={[-0.7, 0.18, -5.85]}
          scale={[0.85, 0.85, 0.82]}
          rotY={0.8}
          colorMain={bc.rockMain}
          colorDark={bc.rockDark}
        />

        {/* Biome-Specific Ground Details & Subtle Vegetation/Mineral Formations */}
        {(biome === 'lush' || biome === 'desert' || biome === 'snow') && (
          <group>
            <TerraformedPine pos={[-6.15, 0.22, 4.45]} scale={1.12} foliageA={bc.foliageA} foliageB={bc.foliageB} />
            <TerraformedPine pos={[-6.3, 0.22, 1.75]} scale={0.92} foliageA={bc.foliageA} foliageB={bc.foliageB} />
            <TerraformedPine pos={[6.2, 0.22, 3.65]} scale={1.08} foliageA={bc.foliageA} foliageB={bc.foliageB} />
            <TerraformedPine pos={[6.3, 0.22, -2.0]} scale={0.9} foliageA={bc.foliageA} foliageB={bc.foliageB} />
            <TerraformedPine pos={[3.95, 0.22, -5.65]} scale={1.0} foliageA={bc.foliageA} foliageB={bc.foliageB} />
          </group>
        )}

        <RockCluster pos={[-5.9, 0.2, 5.25]} scale={1.1} color={bc.rockHighlight} />
        <RockCluster pos={[0.05, 0.2, 6.25]} scale={0.88} color={bc.rockMain} />
        <RockCluster pos={[5.95, 0.2, 5.3]} scale={0.95} color={bc.rockHighlight} />
        <MineralSpire pos={[-5.85, 0.22, 2.7]} scale={1.0} color={bc.accentGlow} />
        <MineralSpire pos={[5.8, 0.22, -4.1]} scale={0.88} color={bc.accentGlow} />

        {/* Baccalaureate Honor Obelisk */}
        <BaccalaureateMonument gems={milestoneGems} isNight={isNight} reducedMotion={reducedMotion} />

        {/* Grounded Architectural Perimeter Beacons */}
        <PerimeterBeacon pos={[-5.5, 0.22, 4.4]} isNight={isNight} accentColor={bc.accentGlow} />
        <PerimeterBeacon pos={[-0.05, 0.22, 5.35]} isNight={isNight} accentColor={bc.accentGlow} />
        <PerimeterBeacon pos={[5.95, 0.22, 1.2]} isNight={isNight} accentColor={bc.accentGlow} />
        <PerimeterBeacon pos={[5.7, 0.22, -4.75]} isNight={isNight} accentColor={bc.accentGlow} />

        {/* Orbiting Satellite Rock Islets giving real scale in space */}
        <SatelliteIslet
          basePos={[-10.4, -1.6, 5.2]}
          scale={1.05}
          phase={0.3}
          colorMain={bc.rockMain}
          colorDark={bc.rockDark}
          glowColor={bc.accentGlow}
          reducedMotion={reducedMotion}
        />
        <SatelliteIslet
          basePos={[10.8, -0.8, -4.8]}
          scale={0.9}
          phase={2.1}
          colorMain={bc.rockMain}
          colorDark={bc.rockDark}
          glowColor={bc.accentGlow}
          reducedMotion={reducedMotion}
        />
        <SatelliteIslet
          basePos={[-8.8, -2.5, -7.2]}
          scale={0.72}
          phase={4.0}
          colorMain={bc.rockDark}
          colorDark={bc.rockMain}
          glowColor={bc.accentGlow}
          reducedMotion={reducedMotion}
        />

        {/* Grounded Colony Road Network, Vehicles, Drones & Shuttles */}
        <LivingColony
          streak={streak}
          completedCount={sanctuary.completedElementIds.length}
          isNight={isNight}
          biome={biome}
          subjectColor={activeSubjectColor}
          activeBuildPos={activeBuildPos}
          reducedMotion={reducedMotion}
        />

        {/* Building Plots */}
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
              onPointerOver={(e) => {
                if (isLocked) return;
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = '';
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (!isLocked) onSelectElement(key, zoneId);
              }}
            >
              <PixelArchitectElement
                kind={blueprint.kind}
                biome={biome}
                subjectColor={isBuildingNow ? activeSubjectColor : bc.accentGlow}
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
        maxZoom={115}
        minPolarAngle={0.28}
        maxPolarAngle={Math.PI / 2 - 0.14}
        onStart={() => {
          cameraTweenActiveRef.current = false;
        }}
      />
    </>
  );
});

CozyVoxelScene.displayName = 'CozyVoxelScene';
