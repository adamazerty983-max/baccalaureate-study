import React, { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { PLANETS } from '../catalog';
import type { UniverseGraphicsPreset, UniverseLanguage } from '../types';

const PLANET_ANGLES = [0.15, 0.78, 2.03, 3.28, 4.45, 5.43, 6.08];

interface GalaxySceneProps {
  language: UniverseLanguage;
  unlockedPlanetIds: string[];
  completedPlanetIds: string[];
  planetProgressById: Record<string, number>;
  currentPlanetId: string;
  onSelectPlanet: (planetId: string) => void;
  graphicsPreset: UniverseGraphicsPreset;
  labelRefs?: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}

const _planetProj = new THREE.Vector3();

export const GalaxyScene: React.FC<GalaxySceneProps> = (props) => (
  <GalaxyContents {...props} />
);

const GalaxyContents: React.FC<GalaxySceneProps> = ({
  language,
  unlockedPlanetIds,
  completedPlanetIds,
  planetProgressById,
  currentPlanetId,
  onSelectPlanet,
  graphicsPreset,
  labelRefs,
}) => {
  const { camera, size } = useThree();
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // Zero-error 2D projected label sync (avoids Drei <Html> React 19 synchronous unmount error)
  useFrame(() => {
    if (!labelRefs?.current) return;
    camera.updateMatrixWorld();
    const halfW = size.width / 2;
    const halfH = size.height / 2;
    for (const planet of PLANETS) {
      const el = labelRefs.current[planet.id];
      if (!el) continue;
      const angle = PLANET_ANGLES[planet.order];
      _planetProj.set(
        Math.cos(angle) * planet.orbitRadius,
        planet.planetRadius + 0.55,
        Math.sin(angle) * planet.orbitRadius
      );
      _planetProj.project(camera);
      const x = _planetProj.x * halfW + halfW;
      const y = -_planetProj.y * halfH + halfH;
      const inView = _planetProj.z >= -1 && _planetProj.z <= 1;
      el.style.opacity = inView ? '1' : '0';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return (
  <>
    <color attach="background" args={['#090f24']} />
    <fog attach="fog" args={['#090f24', 36, 105]} />
    <hemisphereLight args={['#a4bced', '#1d2847', 0.88]} />
    <directionalLight position={[14, 18, 12]} intensity={0.75} color="#cbdfff" />
    <pointLight position={[0, 0, 0]} intensity={28} distance={54} color="#ffc97a" decay={1.6} />
    <Stars count={graphicsPreset === 'low' ? 180 : graphicsPreset === 'medium' ? 340 : 520} />
    <Sun animate={!reducedMotion} />
    {PLANETS.map((planet) => (
      <React.Fragment key={planet.id}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
          <torusGeometry args={[planet.orbitRadius, 0.012, 3, 100]} />
          <meshBasicMaterial color={planet.colors.atmosphere} transparent opacity={0.26} depthWrite={false} />
        </mesh>
        <PlanetOrb
          planet={planet}
          angle={PLANET_ANGLES[planet.order]}
          isCurrent={planet.id === currentPlanetId}
          isUnlocked={unlockedPlanetIds.includes(planet.id)}
          isComplete={completedPlanetIds.includes(planet.id)}
          completion={planetProgressById[planet.id] || 0}
          animate={!reducedMotion}
          language={language}
          onSelect={onSelectPlanet}
        />
      </React.Fragment>
    ))}
    <OrbitControls
      makeDefault
      enablePan
      enableZoom
      enableRotate={false}
      minDistance={12}
      maxDistance={58}
      zoomSpeed={0.72}
      panSpeed={0.58}
      dampingFactor={0.08}
      enableDamping
      target={[0, 0, 0]}
    />
  </>
  );
};

const Sun: React.FC<{ animate: boolean }> = ({ animate }) => {
  const sunRef = useRef<THREE.Mesh>(null);
  const coronaRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!animate) return;
    if (sunRef.current) sunRef.current.rotation.y += delta * 0.12;
    if (coronaRef.current) coronaRef.current.rotation.z -= delta * 0.025;
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh ref={sunRef} castShadow>
        <icosahedronGeometry args={[1.22, 2]} />
        <meshStandardMaterial color="#ffcb7a" emissive="#ff8a43" emissiveIntensity={1.7} roughness={0.42} flatShading />
      </mesh>
      <mesh ref={coronaRef} rotation={[Math.PI / 2.4, 0.15, 0]}>
        <torusGeometry args={[1.62, 0.026, 3, 80]} />
        <meshBasicMaterial color="#ffc47a" transparent opacity={0.68} />
      </mesh>
      <mesh rotation={[Math.PI / 1.9, -0.2, 0.5]}>
        <torusGeometry args={[1.82, 0.012, 3, 80]} />
        <meshBasicMaterial color="#ff865f" transparent opacity={0.36} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.35, 20, 16]} />
        <meshBasicMaterial color="#ffc36f" transparent opacity={0.08} depthWrite={false} />
      </mesh>
    </group>
  );
};

const PlanetOrb: React.FC<{
  planet: (typeof PLANETS)[number];
  angle: number;
  isCurrent: boolean;
  isUnlocked: boolean;
  isComplete: boolean;
  completion: number;
  animate: boolean;
  language: UniverseLanguage;
  onSelect: (planetId: string) => void;
}> = ({ planet, angle, isCurrent, isUnlocked, isComplete, completion, animate, language, onSelect }) => {
  const groupRef = useRef<THREE.Group>(null);
  const radius = planet.planetRadius;
  const position: [number, number, number] = [
    Math.cos(angle) * planet.orbitRadius,
    0,
    Math.sin(angle) * planet.orbitRadius,
  ];
  void completion;
  void language;

  useFrame((_, delta) => {
    if (animate && groupRef.current && isUnlocked) groupRef.current.rotation.y += delta * 0.12;
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    if (!isUnlocked) return;
    event.stopPropagation?.();
    onSelect(planet.id);
  };

  return (
    <group ref={groupRef} position={position}>
      {isCurrent && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.11, 0]}>
          <torusGeometry args={[radius + 0.31, 0.025, 4, 36]} />
          <meshBasicMaterial color={planet.colors.accent} transparent opacity={0.9} />
        </mesh>
      )}
      <mesh onClick={select} scale={isUnlocked ? 1 : 0.94}>
        <icosahedronGeometry args={[radius, 2]} />
        <meshStandardMaterial
          color={isUnlocked ? planet.colors.surface : '#4b5a73'}
          emissive={isUnlocked ? planet.colors.atmosphere : '#253147'}
          emissiveIntensity={isCurrent ? 0.38 : isUnlocked ? 0.18 : 0.22}
          roughness={0.78}
          flatShading
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0.18, 0]} scale={1.04}>
        <torusGeometry args={[radius + 0.02, 0.012, 3, 32]} />
        <meshBasicMaterial color={isUnlocked ? planet.colors.accent : '#7486a3'} transparent opacity={isUnlocked ? 0.62 : 0.36} />
      </mesh>
      {isComplete && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <torusGeometry args={[radius + 0.22, 0.02, 4, 32]} />
          <meshBasicMaterial color="#4ade80" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
};

const Stars: React.FC<{ count: number }> = ({ count }) => {
  const geometry = useMemo(() => {
    const random = makeRandom(4621 + count);
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 27 + random() * 65;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[index * 3 + 1] = radius * Math.cos(phi);
      positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const next = new THREE.BufferGeometry();
    next.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return next;
  }, [count]);

  return (
    <points geometry={geometry}>
      <pointsMaterial color="#dce8ff" size={1.9} sizeAttenuation={false} transparent opacity={0.86} depthWrite={false} />
    </points>
  );
};

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
