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
    const pixelRatio = gl.getPixelRatio();
    const pixelSize = Math.max(2, Math.round(2 * pixelRatio));
    const pixelPass = new RenderPixelatedPass(pixelSize, scene, camera, {
      normalEdgeStrength: 0.44,
      depthEdgeStrength: 0.72,
    });
    const outputPass = new OutputPass();
    composer.addPass(pixelPass);
    composer.addPass(outputPass);
    return { composer, pixelPass, outputPass };
  }, [gl, scene, camera]);

  useEffect(() => {
    pipeline.composer.setSize(size.width, size.height);
    const pixelRatio = gl.getPixelRatio();
    pipeline.pixelPass.setPixelSize(Math.max(2, Math.round(2 * pixelRatio)));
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
          <meshLambertMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0.16, 0.52, 0]}>
          <boxGeometry args={[0.28, 0.16, 0.04]} />
          <meshBasicMaterial color="#f59e0b" />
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
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const tex = useMemo(() => getPixelTextureSet(), []);

  const defaultZoom = useMemo(() => {
    const minDim = Math.min(size.width || 1000, size.height || 460);
    return Math.max(20, Math.min(40, Math.round(minDim * 0.056)));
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
      ortho.position.set(22, 23, 22);
      targetGoalRef.current.set(0, 0.55, 0);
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

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const ortho = camera as THREE.OrthographicCamera;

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

  const biome = world.biome;
  const rockColorMain =
    biome === 'volcanic'
      ? (isNight ? '#3d303c' : '#574554')
      : biome === 'crystal'
        ? (isNight ? '#4a3570' : '#6e52a1')
        : biome === 'snow'
          ? (isNight ? '#7b93ad' : '#cbd5e1')
          : biome === 'desert'
            ? (isNight ? '#8a5a3a' : '#c27b48')
            : (isNight ? '#58697a' : '#7b8d9c');

  const rockColorDark =
    biome === 'volcanic'
      ? (isNight ? '#241b24' : '#3a2d38')
      : biome === 'crystal'
        ? (isNight ? '#2f1f4d' : '#4a3575')
        : biome === 'snow'
          ? (isNight ? '#475f78' : '#94a3b8')
          : biome === 'desert'
            ? (isNight ? '#633e26' : '#9a5b32')
            : (isNight ? '#384654' : '#566775');

  const skirtColor =
    biome === 'volcanic'
      ? '#261e26'
      : biome === 'crystal'
        ? '#312152'
        : biome === 'snow'
          ? '#64748b'
          : biome === 'desert'
            ? '#7c4d2e'
            : '#3e4c5e';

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

  const cliffGlowColor =
    biome === 'volcanic'
      ? '#fb923c'
      : biome === 'crystal'
        ? '#c084fc'
        : '#38bdf8';

  return (
    <>
      {/* Full 360° Pixel-Art Cosmic / Day Environment synced with camera rotation */}
      <SkyEnvironment360 isNight={isNight} worldId={world.id} />

      {/* Crisp Moonlight / Radiant Daylight */}
      <ambientLight intensity={isNight ? 0.72 : 0.88} color={isNight ? '#bae6fd' : '#fffbeb'} />
      <hemisphereLight
        args={[isNight ? '#99f6e4' : '#bae6fd', isNight ? '#1e293b' : '#475569', isNight ? 0.75 : 0.82]}
      />
      <directionalLight
        position={isNight ? [-12, 22, 14] : [14, 24, 12]}
        intensity={isNight ? 1.45 : 1.55}
        color={isNight ? '#d1fae5' : '#fff7ed'}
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

      {/* Main Isometric Diorama Island */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection?.();
        }}
      >
        <mesh position={[0, -0.58, 0]} receiveShadow>
          <boxGeometry args={[14.2, 1.12, 14.2]} />
          <meshLambertMaterial color={skirtColor} />
        </mesh>
        <mesh position={[0, -1.26, 0]}>
          <boxGeometry args={[12.8, 0.34, 12.8]} />
          <meshLambertMaterial color="#1b242c" />
        </mesh>

        {[-5.5, -3.2, -0.9, 1.4, 3.8, 5.6].map((offset, idx) => (
          <React.Fragment key={`rib-${idx}`}>
            <mesh position={[offset, -0.64, 7.15]}>
              <boxGeometry args={[0.72, 0.96, 0.28]} />
              <meshLambertMaterial color={rockColorDark} />
            </mesh>
            <mesh position={[7.15, -0.64, offset]}>
              <boxGeometry args={[0.28, 0.96, 0.72]} />
              <meshLambertMaterial color={rockColorDark} />
            </mesh>
            {idx % 2 === 0 && (
              <>
                <mesh position={[offset, -0.58, 7.3]}>
                  <boxGeometry args={[0.42, 0.16, 0.04]} />
                  <meshBasicMaterial color={cliffGlowColor} />
                </mesh>
                <mesh position={[7.3, -0.58, offset]}>
                  <boxGeometry args={[0.04, 0.16, 0.42]} />
                  <meshBasicMaterial color={cliffGlowColor} />
                </mesh>
              </>
            )}
          </React.Fragment>
        ))}

        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[14.4, 0.24, 14.4]} />
          <meshLambertMaterial map={groundTex} />
        </mesh>

        <mesh position={[0.85, 0.16, 1.2]} receiveShadow>
          <boxGeometry args={[1.05, 0.18, 8.8]} />
          <meshLambertMaterial map={channelTex} />
        </mesh>

        {/* Biome Perimeter Decor: Lush Voxel Trees / Ice & Amethyst Crystal Clusters / Volcanic Lava Rocks */}
        {[
          [-6.2, 4.9],
          [-6.2, 2.2],
          [6.15, 3.4],
          [6.15, -1.8],
          [3.9, 6.0],
          [-1.3, 6.1],
        ].map(([bx, bz], i) => (
          <group key={`bprop-${i}`} position={[bx, 0.22, bz]}>
            {biome === 'snow' || biome === 'crystal' ? (
              <mesh position={[0, 0.36, 0]} castShadow>
                <octahedronGeometry args={[0.28 + (i % 2) * 0.08, 0]} />
                <meshBasicMaterial color={biome === 'crystal' ? (i % 2 === 0 ? '#a855f7' : '#38bdf8') : '#7dd3fc'} />
              </mesh>
            ) : biome === 'volcanic' ? (
              <group>
                <mesh position={[0, 0.22, 0]} castShadow><dodecahedronGeometry args={[0.3, 0]} /><meshLambertMaterial color="#27202e" flatShading /></mesh>
                <mesh position={[0.12, 0.08, 0.12]}><boxGeometry args={[0.24, 0.08, 0.24]} /><meshBasicMaterial color="#f97316" /></mesh>
              </group>
            ) : biome === 'desert' ? (
              <group>
                <mesh position={[0, 0.22, 0]} castShadow><dodecahedronGeometry args={[0.28, 0]} /><meshLambertMaterial color="#b97b3f" flatShading /></mesh>
                <mesh position={[0.2, 0.28, 0.1]} castShadow><boxGeometry args={[0.12, 0.42, 0.12]} /><meshLambertMaterial color="#4d8c57" /></mesh>
              </group>
            ) : (
              <group>
                <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.13, 0.4, 0.13]} /><meshLambertMaterial map={tex.woodPlank} /></mesh>
                <mesh position={[0, 0.52, 0]} castShadow><boxGeometry args={[0.46, 0.34, 0.46]} /><meshLambertMaterial color={i % 2 === 0 ? '#22c55e' : '#4ade80'} /></mesh>
                <mesh position={[0, 0.78, 0]} castShadow><boxGeometry args={[0.3, 0.24, 0.3]} /><meshLambertMaterial color="#86efac" /></mesh>
              </group>
            )}
          </group>
        ))}

        <group position={[-4.5, 0.25, 5.6]}>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[2.2, 0.1, 1.3]} />
            <meshLambertMaterial color="#64748b" />
          </mesh>
          <mesh position={[0, 0.34, 0.62]}>
            <boxGeometry args={[4.4, 0.06, 0.06]} />
            <meshLambertMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[0, 0.2, 0.62]}>
            <boxGeometry args={[4.4, 0.05, 0.05]} />
            <meshLambertMaterial color="#64748b" />
          </mesh>
          {[-2.0, -1.0, 0, 1.0, 2.0].map((fx, i) => (
            <mesh key={`fpost-${i}`} position={[fx, 0.22, 0.62]}>
              <boxGeometry args={[0.08, 0.36, 0.08]} />
              <meshLambertMaterial color="#475569" />
            </mesh>
          ))}
        </group>

        <FacetedCliffPeak pos={[-5.1, 0.2, -5.0]} radius={2.3} height={4.1} color={rockColorMain} />
        <FacetedCliffPeak pos={[-2.9, 0.2, -5.6]} radius={1.7} height={2.9} color={rockColorDark} hasFlag />
        <FacetedCliffPeak pos={[-5.6, 0.2, -2.5]} radius={1.8} height={3.1} color={rockColorDark} />
        <FacetedCliffPeak pos={[-5.8, 0.2, -0.3]} radius={1.2} height={2.0} color={rockColorMain} />
        <FacetedCliffPeak pos={[-0.7, 0.2, -5.8]} radius={1.3} height={2.2} color={rockColorMain} />
        <FacetedCliffPeak pos={[2.6, 0.2, 5.9]} radius={1.0} height={1.7} color={rockColorDark} />
        <BaccalaureateMonument gems={milestoneGems} isNight={isNight} />

        <PerimeterLantern pos={[-5.6, 0.22, 4.6]} isNight={isNight} />
        <PerimeterLantern pos={[0.2, 0.22, 5.6]} isNight={isNight} />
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
