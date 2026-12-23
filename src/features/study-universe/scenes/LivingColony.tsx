import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryBiome } from '../sanctuaryTypes';

interface LivingColonyProps {
  streak: number;
  completedCount: number;
  isNight: boolean;
  biome?: SanctuaryBiome;
  subjectColor?: string;
  activeBuildPos?: [number, number, number];
}

type GroundVehicleKind = 'rover4x4' | 'truck6x6' | 'metro_tram' | 'tracked_bot' | 'spider_mech';
type FlyingDroneKind = 'quadrotor' | 'scout_eye' | 'cross_probe';

// Closed colony road loop strictly between plot footprints
const ROAD_LOOP: Array<[number, number]> = [
  [-2.75, 5.4],
  [3.55, 5.4],
  [3.55, -1.1],
  [-2.75, -1.1],
];

// Secondary inner colony walkways for EVA Astronauts & Spider Walker Mechs
const WALK_PATHS: Array<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  visorColor: string;
  accentColor: string;
}> = [
  { a: [-2.6, 5.05], b: [3.4, 5.05], speed: 0.14, phase: 0.0, visorColor: '#38bdf8', accentColor: '#f59e0b' },
  { a: [-2.6, -1.42], b: [3.3, -1.42], speed: 0.12, phase: 0.45, visorColor: '#22d3ee', accentColor: '#2563eb' },
  { a: [1.65, 4.9], b: [1.65, -0.7], speed: 0.15, phase: 0.2, visorColor: '#38bdf8', accentColor: '#f97316' },
  { a: [0.05, 4.8], b: [0.05, -0.6], speed: 0.13, phase: 0.72, visorColor: '#7dd3fc', accentColor: '#f59e0b' },
  { a: [-5.6, 4.2], b: [-5.6, 0.3], speed: 0.11, phase: 0.3, visorColor: '#38bdf8', accentColor: '#14b8a6' },
  { a: [5.95, 3.6], b: [5.95, -1.8], speed: 0.13, phase: 0.55, visorColor: '#22d3ee', accentColor: '#6366f1' },
  { a: [-3.1, 2.05], b: [-0.2, 2.05], speed: 0.16, phase: 0.12, visorColor: '#38bdf8', accentColor: '#f59e0b' },
  { a: [1.9, 1.75], b: [5.2, 1.75], speed: 0.14, phase: 0.85, visorColor: '#7dd3fc', accentColor: '#ef4444' },
  { a: [-0.8, -3.5], b: [4.2, -3.5], speed: 0.12, phase: 0.4, visorColor: '#38bdf8', accentColor: '#0ea5e9' },
];

function sampleLoop(tNorm: number): { x: number; z: number; yaw: number } {
  const segCount = ROAD_LOOP.length;
  const wrapped = ((tNorm % 1) + 1) % 1;
  const f = wrapped * segCount;
  const idx = Math.floor(f) % segCount;
  const next = (idx + 1) % segCount;
  const alpha = f - Math.floor(f);

  const [x1, z1] = ROAD_LOOP[idx];
  const [x2, z2] = ROAD_LOOP[next];
  return {
    x: x1 + (x2 - x1) * alpha,
    z: z1 + (z2 - z1) * alpha,
    yaw: Math.atan2(x2 - x1, z2 - z1),
  };
}

// ===========================================================================
// CATEGORY 1: WHEELED & LEGGED GROUND MACHINES (Inspiration Sheet Row 4 & 6)
// ===========================================================================

const WheelPair: React.FC<{ z: number; spread?: number; radius?: number }> = ({
  z,
  spread = 0.22,
  radius = 0.095,
}) => (
  <>
    {[-spread, spread].map((wx, i) => (
      <group key={i} position={[wx, radius, z]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[radius, radius, 0.08, 8]} />
          <meshLambertMaterial color="#1e293b" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[radius * 0.46, radius * 0.46, 0.09, 6]} />
          <meshLambertMaterial color="#94a3b8" />
        </mesh>
      </group>
    ))}
  </>
);

const GroundVehicleMesh: React.FC<{ kind: GroundVehicleKind; isNight: boolean }> = ({ kind, isNight }) => {
  const legRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }) => {
    if (kind !== 'spider_mech') return;
    const t = clock.getElapsedTime() * 6.5;
    legRefs.current.forEach((leg, idx) => {
      if (!leg) return;
      const side = idx % 2 === 0 ? 1 : -1;
      const phase = idx < 2 ? 0 : Math.PI;
      leg.rotation.z = side * (0.28 + Math.sin(t + phase + idx * 0.6) * 0.16);
      leg.rotation.y = Math.cos(t + phase + idx * 0.6) * 0.18;
    });
  });

  const whiteArmor = '#f8fafc';
  const slateTrim = '#334155';
  const amberTrim = '#f59e0b';
  const cyanGlow = '#38bdf8';

  if (kind === 'rover4x4') {
    return (
      <group scale={0.95}>
        <WheelPair z={0.2} spread={0.21} radius={0.095} />
        <WheelPair z={-0.2} spread={0.21} radius={0.095} />
        {/* Chassis & Orange Fenders */}
        <mesh position={[0, 0.13, 0]} castShadow><boxGeometry args={[0.38, 0.09, 0.56]} /><meshLambertMaterial color={slateTrim} /></mesh>
        {/* White Cabin & Blue Windshield */}
        <mesh position={[0, 0.25, 0.04]} castShadow><boxGeometry args={[0.36, 0.18, 0.38]} /><meshLambertMaterial color={whiteArmor} /></mesh>
        <mesh position={[0, 0.28, 0.24]}><boxGeometry args={[0.28, 0.11, 0.03]} /><meshBasicMaterial color={cyanGlow} /></mesh>
        {/* Orange Roof Hatch & Beacon */}
        <mesh position={[0, 0.36, -0.02]}><boxGeometry args={[0.26, 0.05, 0.24]} /><meshLambertMaterial color={amberTrim} /></mesh>
        <mesh position={[0, 0.24, -0.22]} castShadow><boxGeometry args={[0.32, 0.16, 0.14]} /><meshLambertMaterial color={amberTrim} /></mesh>
        <mesh position={[0, 0.15, 0.29]}><boxGeometry args={[0.26, 0.05, 0.03]} /><meshBasicMaterial color={isNight ? '#fef08a' : '#38bdf8'} /></mesh>
      </group>
    );
  }

  if (kind === 'truck6x6') {
    return (
      <group scale={0.96}>
        {/* 6 Rugged Dark Wheels */}
        <WheelPair z={0.32} spread={0.23} radius={0.095} />
        <WheelPair z={-0.02} spread={0.23} radius={0.095} />
        <WheelPair z={-0.32} spread={0.23} radius={0.095} />
        {/* Chassis */}
        <mesh position={[0, 0.14, 0]} castShadow><boxGeometry args={[0.42, 0.09, 0.86]} /><meshLambertMaterial color={slateTrim} /></mesh>
        {/* White & Orange Cab */}
        <mesh position={[0, 0.27, 0.24]} castShadow><boxGeometry args={[0.4, 0.2, 0.3]} /><meshLambertMaterial color={whiteArmor} /></mesh>
        <mesh position={[0, 0.3, 0.4]}><boxGeometry args={[0.3, 0.12, 0.03]} /><meshBasicMaterial color={cyanGlow} /></mesh>
        {/* Long Orange & Blue Energy Cargo Bed */}
        <mesh position={[0, 0.28, -0.18]} castShadow><boxGeometry args={[0.42, 0.22, 0.48]} /><meshLambertMaterial color={amberTrim} /></mesh>
        <mesh position={[0, 0.31, -0.18]}><boxGeometry args={[0.24, 0.19, 0.34]} /><meshBasicMaterial color={cyanGlow} /></mesh>
        <mesh position={[0, 0.16, 0.44]}><boxGeometry args={[0.28, 0.05, 0.03]} /><meshBasicMaterial color="#fef08a" /></mesh>
      </group>
    );
  }

  if (kind === 'metro_tram') {
    return (
      <group scale={0.96}>
        <WheelPair z={0.3} spread={0.2} radius={0.08} />
        <WheelPair z={-0.3} spread={0.2} radius={0.08} />
        {/* Sleek Pressurized White & Cobalt Transport Tram */}
        <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.4, 0.22, 0.86]} /><meshLambertMaterial color={whiteArmor} /></mesh>
        <mesh position={[0, 0.35, 0]} castShadow><boxGeometry args={[0.36, 0.06, 0.82]} /><meshLambertMaterial color="#2563eb" /></mesh>
        <mesh position={[0, 0.25, 0.44]}><boxGeometry args={[0.28, 0.12, 0.03]} /><meshBasicMaterial color={cyanGlow} /></mesh>
        <mesh position={[0.21, 0.24, 0]}><boxGeometry args={[0.02, 0.09, 0.56]} /><meshBasicMaterial color={cyanGlow} /></mesh>
        <mesh position={[-0.21, 0.24, 0]}><boxGeometry args={[0.02, 0.09, 0.56]} /><meshBasicMaterial color={cyanGlow} /></mesh>
      </group>
    );
  }

  if (kind === 'tracked_bot') {
    return (
      <group scale={0.92}>
        {/* Continuous Left/Right Treads */}
        <mesh position={[-0.18, 0.08, 0]} castShadow><boxGeometry args={[0.1, 0.14, 0.44]} /><meshLambertMaterial color="#1e293b" /></mesh>
        <mesh position={[0.18, 0.08, 0]} castShadow><boxGeometry args={[0.1, 0.14, 0.44]} /><meshLambertMaterial color="#1e293b" /></mesh>
        {/* Autonomous Box Body & Sensor Head */}
        <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.3, 0.18, 0.34]} /><meshLambertMaterial color={whiteArmor} /></mesh>
        <mesh position={[0, 0.2, 0.18]}><boxGeometry args={[0.2, 0.08, 0.02]} /><meshBasicMaterial color={amberTrim} /></mesh>
        <mesh position={[0, 0.36, 0.04]} castShadow><boxGeometry args={[0.16, 0.14, 0.16]} /><meshLambertMaterial color={amberTrim} /></mesh>
        <mesh position={[0, 0.37, 0.13]}><boxGeometry args={[0.1, 0.07, 0.02]} /><meshBasicMaterial color={cyanGlow} /></mesh>
      </group>
    );
  }

  // spider_mech (4-Legged Articulated Walker from Asset Sheet Row 4 Col 3!)
  return (
    <group scale={0.92}>
      <mesh position={[0, 0.28, 0]} castShadow><cylinderGeometry args={[0.18, 0.2, 0.14, 8]} /><meshLambertMaterial color={whiteArmor} /></mesh>
      <mesh position={[0, 0.36, 0]} castShadow><sphereGeometry args={[0.14, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><meshLambertMaterial color="#cbd5e1" /></mesh>
      <mesh position={[0, 0.29, 0.17]}><boxGeometry args={[0.14, 0.06, 0.04]} /><meshBasicMaterial color={cyanGlow} /></mesh>
      {[
        [-0.14, 0.24, 0.14],
        [0.14, 0.24, 0.14],
        [-0.14, 0.24, -0.14],
        [0.14, 0.24, -0.14],
      ].map(([lx, ly, lz], idx) => (
        <group
          key={idx}
          ref={(el) => {
            legRefs.current[idx] = el;
          }}
          position={[lx, ly, lz]}
        >
          <mesh position={[lx > 0 ? 0.12 : -0.12, -0.02, 0]} castShadow>
            <boxGeometry args={[0.24, 0.055, 0.055]} />
            <meshLambertMaterial color="#64748b" />
          </mesh>
          <mesh position={[lx > 0 ? 0.22 : -0.22, -0.14, 0]} castShadow>
            <boxGeometry args={[0.06, 0.22, 0.06]} />
            <meshLambertMaterial color="#475569" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const PatrollingGroundUnit: React.FC<{
  kind: GroundVehicleKind;
  speed: number;
  phase: number;
  direction: 1 | -1;
  isNight: boolean;
}> = ({ kind, speed, phase, direction, isNight }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const tNorm = clock.getElapsedTime() * speed * direction + phase;
    const { x, z, yaw } = sampleLoop(tNorm);
    const bob = kind === 'spider_mech' ? Math.abs(Math.sin(clock.getElapsedTime() * 6.5)) * 0.03 : 0;
    g.position.set(x, 0.22 + bob, z);
    g.rotation.y = direction === 1 ? yaw : yaw + Math.PI;
  });

  return (
    <group ref={groupRef}>
      <GroundVehicleMesh kind={kind} isNight={isNight} />
    </group>
  );
};

// EVA Sci-Fi Astronaut Villager (Atlas-2 Bottom Right)
const SpaceAstronaut: React.FC<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  visorColor: string;
  accentColor: string;
}> = ({ a, b, speed, phase, visorColor, accentColor }) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.getElapsedTime() * speed + phase;
    const raw = (t % 2 + 2) % 2;
    const forward = raw <= 1;
    const u = forward ? raw : 2 - raw;

    const x = a[0] + (b[0] - a[0]) * u;
    const z = a[1] + (b[1] - a[1]) * u;
    const dx = forward ? b[0] - a[0] : a[0] - b[0];
    const dz = forward ? b[1] - a[1] : a[1] - b[1];

    const step = clock.getElapsedTime() * 8.5 + phase * 4;
    g.position.set(x, 0.23 + Math.abs(Math.sin(step)) * 0.025, z);
    g.rotation.y = Math.atan2(dx, dz);

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(step) * 0.42;
      rightLegRef.current.rotation.x = -Math.sin(step) * 0.42;
    }
  });

  return (
    <group ref={groupRef}>
      {/* EVA White Boots / Legs */}
      <mesh ref={leftLegRef} position={[-0.045, 0.08, 0]} castShadow><boxGeometry args={[0.065, 0.14, 0.075]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      <mesh ref={rightLegRef} position={[0.045, 0.08, 0]} castShadow><boxGeometry args={[0.065, 0.14, 0.075]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      {/* EVA Suit Torso */}
      <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.17, 0.17, 0.12]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      <mesh position={[0, 0.23, 0.065]}><boxGeometry args={[0.09, 0.08, 0.02]} /><meshLambertMaterial color={accentColor} /></mesh>
      {/* Jetpack */}
      <mesh position={[0, 0.22, -0.08]} castShadow><boxGeometry args={[0.13, 0.14, 0.06]} /><meshLambertMaterial color="#334155" /></mesh>
      {/* Helmet + Glowing Cyan Visor */}
      <mesh position={[0, 0.37, 0]} castShadow><boxGeometry args={[0.15, 0.14, 0.15]} /><meshLambertMaterial color="#ffffff" /></mesh>
      <mesh position={[0, 0.37, 0.078]}><boxGeometry args={[0.11, 0.08, 0.02]} /><meshBasicMaterial color={visorColor} /></mesh>
    </group>
  );
};

// ===========================================================================
// CATEGORY 2: FLYING MACHINES (Quad-Rotor Drone, Eye-Bot, Cross-Probe, Shuttles)
// ===========================================================================

const FlyingDrone: React.FC<{
  kind: FlyingDroneKind;
  center: [number, number];
  orbitRadius: number;
  altitude: number;
  speed: number;
  phase: number;
  accentColor?: string;
}> = ({ kind, center, orbitRadius, altitude, speed, phase, accentColor = '#38bdf8' }) => {
  const ref = useRef<THREE.Group>(null);
  const rotorsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current) {
      const a = t * speed + phase;
      const x = center[0] + Math.cos(a) * orbitRadius;
      const z = center[1] + Math.sin(a) * orbitRadius;
      const y = altitude + Math.sin(t * 2.5 + phase) * 0.12;
      ref.current.position.set(x, y, z);
      ref.current.rotation.y = -a + (speed >= 0 ? 0 : Math.PI);
    }
    if (rotorsRef.current) {
      rotorsRef.current.rotation.y = t * 14;
    }
  });

  if (kind === 'scout_eye') {
    return (
      <group ref={ref}>
        <mesh castShadow><sphereGeometry args={[0.15, 8, 6]} /><meshLambertMaterial color="#f8fafc" /></mesh>
        <mesh position={[-0.05, 0.02, 0.14]}><boxGeometry args={[0.045, 0.055, 0.03]} /><meshBasicMaterial color="#38bdf8" /></mesh>
        <mesh position={[0.05, 0.02, 0.14]}><boxGeometry args={[0.045, 0.055, 0.03]} /><meshBasicMaterial color="#38bdf8" /></mesh>
        <mesh position={[-0.18, 0.06, -0.04]} rotation={[0, 0, 0.35]}><boxGeometry args={[0.1, 0.18, 0.06]} /><meshLambertMaterial color="#2563eb" /></mesh>
        <mesh position={[0.18, 0.06, -0.04]} rotation={[0, 0, -0.35]}><boxGeometry args={[0.1, 0.18, 0.06]} /><meshLambertMaterial color="#2563eb" /></mesh>
        <mesh position={[0, -0.17, 0]}><boxGeometry args={[0.08, 0.04, 0.08]} /><meshBasicMaterial color="#38bdf8" /></mesh>
      </group>
    );
  }

  if (kind === 'cross_probe') {
    return (
      <group ref={ref}>
        <mesh castShadow><boxGeometry args={[0.2, 0.2, 0.2]} /><meshLambertMaterial color="#e2e8f0" /></mesh>
        <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.07, 0.07, 0.08, 8]} /><meshBasicMaterial color="#38bdf8" /></mesh>
        {[
          [-0.16, 0],
          [0.16, 0],
          [0, -0.16],
          [0, 0.16],
        ].map(([tx, tz], i) => (
          <group key={i} position={[tx, -0.02, tz]}>
            <mesh><cylinderGeometry args={[0.055, 0.065, 0.14, 6]} /><meshLambertMaterial color="#334155" /></mesh>
            <mesh position={[0, -0.1, 0]}><boxGeometry args={[0.06, 0.08, 0.06]} /><meshBasicMaterial color="#7dd3fc" /></mesh>
          </group>
        ))}
      </group>
    );
  }

  // quadrotor (Asset Sheet Row 3 Col 6)
  return (
    <group ref={ref}>
      <mesh castShadow><boxGeometry args={[0.22, 0.1, 0.22]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.12, 0.04, 0.12]} /><meshLambertMaterial color="#f59e0b" /></mesh>
      <mesh position={[0, -0.07, 0]}><boxGeometry args={[0.1, 0.04, 0.1]} /><meshBasicMaterial color={accentColor} /></mesh>
      <group ref={rotorsRef}>
        {[
          [-0.19, -0.19],
          [0.19, -0.19],
          [-0.19, 0.19],
          [0.19, 0.19],
        ].map(([rx, rz], i) => (
          <group key={i} position={[rx, 0.04, rz]}>
            <mesh><boxGeometry args={[0.16, 0.018, 0.035]} /><meshBasicMaterial color={accentColor} /></mesh>
            <mesh><boxGeometry args={[0.035, 0.018, 0.16]} /><meshBasicMaterial color="#7dd3fc" /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

// High-Orbit Swept-Wing Shuttles (Atlas-1 Row 6 Col 6 & Col 8)
const OrbitalShuttle: React.FC<{
  speed: number;
  phase: number;
  altitude: number;
  accent: string;
  isCargo?: boolean;
}> = ({ speed, phase, altitude, accent, isCargo = false }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const a = t * speed + phase;
    const rx = isCargo ? 8.6 : 7.4;
    const rz = isCargo ? 7.8 : 6.8;
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;
    const dx = -Math.sin(a) * rx * speed;
    const dz = Math.cos(a) * rz * speed;

    g.position.set(x, altitude + Math.sin(t * 1.4 + phase) * 0.2, z);
    g.rotation.y = Math.atan2(dx, dz);
    g.rotation.z = speed > 0 ? -0.09 : 0.09;
  });

  return (
    <group ref={ref} scale={isCargo ? 1.1 : 0.95}>
      <mesh castShadow><boxGeometry args={[0.3, 0.16, 0.92]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      <mesh position={[0, 0.02, 0.42]}><boxGeometry args={[0.2, 0.11, 0.2]} /><meshLambertMaterial color={accent} /></mesh>
      <mesh position={[0, 0.09, 0.22]}><boxGeometry args={[0.18, 0.08, 0.24]} /><meshBasicMaterial color="#38bdf8" /></mesh>
      {/* Swept Wings + Wingtip Jet Pods */}
      <mesh position={[0, -0.01, -0.1]} castShadow><boxGeometry args={[0.96, 0.05, 0.34]} /><meshLambertMaterial color="#cbd5e1" /></mesh>
      <mesh position={[-0.44, 0.02, -0.16]}><boxGeometry args={[0.1, 0.1, 0.28]} /><meshLambertMaterial color="#334155" /></mesh>
      <mesh position={[0.44, 0.02, -0.16]}><boxGeometry args={[0.1, 0.1, 0.28]} /><meshLambertMaterial color="#334155" /></mesh>
      <mesh position={[-0.44, 0.02, -0.34]}><boxGeometry args={[0.08, 0.08, 0.14]} /><meshBasicMaterial color="#38bdf8" /></mesh>
      <mesh position={[0.44, 0.02, -0.34]}><boxGeometry args={[0.08, 0.08, 0.14]} /><meshBasicMaterial color="#38bdf8" /></mesh>
      {/* Main Twin Cyan Thruster Plumes */}
      <mesh position={[-0.08, 0, -0.54]}><boxGeometry args={[0.1, 0.1, 0.22]} /><meshBasicMaterial color="#7dd3fc" /></mesh>
      <mesh position={[0.08, 0, -0.54]}><boxGeometry args={[0.1, 0.1, 0.22]} /><meshBasicMaterial color="#7dd3fc" /></mesh>
    </group>
  );
};

// Floating Hover-Skiff gliding smoothly over the Colony Canal
const CanalHoverSkiff: React.FC<{ biome: SanctuaryBiome }> = ({ biome }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const z = 1.2 + Math.sin(t * 0.35) * 3.1;
    const dir = Math.cos(t * 0.35) >= 0 ? 0 : Math.PI;
    g.position.set(0.85, 0.28 + Math.sin(t * 3.0) * 0.025, z);
    g.rotation.y = dir;
  });

  return (
    <group ref={ref}>
      <mesh castShadow><boxGeometry args={[0.32, 0.11, 0.56]} /><meshLambertMaterial color="#f8fafc" /></mesh>
      <mesh position={[0, 0.08, 0.04]}><boxGeometry args={[0.2, 0.07, 0.24]} /><meshBasicMaterial color={biome === 'volcanic' ? '#fb923c' : '#38bdf8'} /></mesh>
      <mesh position={[0, -0.02, 0.3]}><boxGeometry args={[0.18, 0.04, 0.05]} /><meshBasicMaterial color="#fef08a" /></mesh>
    </group>
  );
};

// Cliffside Rotating Deep-Space Telemetry Radar Dish
const CliffRadarDish: React.FC = () => {
  const dishRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.45) * 1.1;
    }
  });

  return (
    <group position={[-4.5, 1.35, -3.6]} scale={0.95}>
      <mesh position={[0, 0.15, 0]} castShadow><boxGeometry args={[0.36, 0.3, 0.36]} /><meshLambertMaterial color="#f1f5f9" /></mesh>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.12, 0.16, 0.22, 8]} /><meshLambertMaterial color="#334155" /></mesh>
      <group ref={dishRef} position={[0, 0.52, 0]}>
        <mesh rotation={[0.58, 0, 0]} castShadow><cylinderGeometry args={[0.4, 0.1, 0.15, 10]} /><meshLambertMaterial color="#f8fafc" /></mesh>
        <mesh position={[0, 0.14, 0.12]}><boxGeometry args={[0.07, 0.07, 0.22]} /><meshBasicMaterial color="#38bdf8" /></mesh>
      </group>
    </group>
  );
};

export const LivingColony: React.FC<LivingColonyProps> = ({
  streak,
  completedCount,
  isNight,
  biome = 'lush',
  subjectColor = '#38bdf8',
  activeBuildPos,
}) => {
  const activityScore = streak + completedCount;

  const walkerCount = Math.min(WALK_PATHS.length, Math.max(4, 4 + Math.floor(activityScore / 2)));
  const groundCount = Math.min(5, Math.max(3, 3 + Math.floor(activityScore / 4)));
  const droneCount = Math.min(5, Math.max(3, 3 + Math.floor(activityScore / 4)));
  const showSecondShuttle = activityScore >= 2;

  const groundFleet: Array<{
    kind: GroundVehicleKind;
    speed: number;
    phase: number;
    direction: 1 | -1;
  }> = useMemo(
    () => [
      { kind: 'rover4x4', speed: 0.055, phase: 0.05, direction: 1 },
      { kind: 'truck6x6', speed: 0.042, phase: 0.36, direction: -1 },
      { kind: 'spider_mech', speed: 0.048, phase: 0.64, direction: 1 },
      { kind: 'metro_tram', speed: 0.05, phase: 0.82, direction: -1 },
      { kind: 'tracked_bot', speed: 0.045, phase: 0.22, direction: 1 },
    ],
    []
  );

  const flyingKinds: FlyingDroneKind[] = ['quadrotor', 'scout_eye', 'cross_probe', 'quadrotor', 'scout_eye'];
  const droneCenter: [number, number] = activeBuildPos ? [activeBuildPos[0], activeBuildPos[2]] : [0.3, 1.0];

  const laneColor =
    biome === 'volcanic'
      ? (isNight ? '#2b2330' : '#4a3d52')
      : biome === 'crystal'
        ? (isNight ? '#342254' : '#583f8a')
        : isNight
          ? '#334155'
          : '#ebd6a7';
  const railColor =
    biome === 'volcanic'
      ? '#fb923c'
      : biome === 'crystal'
        ? '#c084fc'
        : '#38bdf8';

  return (
    <group>
      {/* Colony Roadway Loop & Canal Overpasses (Warm sunlit sandy path in Day / Sleek alloy in Night) */}
      <group position={[0, 0.228, 0]}>
        <mesh position={[0.4, 0, 5.4]} receiveShadow><boxGeometry args={[6.9, 0.022, 0.56]} /><meshLambertMaterial color={laneColor} /></mesh>
        <mesh position={[0.4, 0, -1.1]} receiveShadow><boxGeometry args={[6.9, 0.022, 0.56]} /><meshLambertMaterial color={laneColor} /></mesh>
        <mesh position={[-2.75, 0, 2.15]} receiveShadow><boxGeometry args={[0.56, 0.022, 6.9]} /><meshLambertMaterial color={laneColor} /></mesh>
        <mesh position={[3.55, 0, 2.15]} receiveShadow><boxGeometry args={[0.56, 0.022, 6.9]} /><meshLambertMaterial color={laneColor} /></mesh>

        {[5.4, -1.1].map((bz, idx) => (
          <group key={`cbridge-${idx}`} position={[0.85, 0.055, bz]}>
            <mesh castShadow receiveShadow><boxGeometry args={[1.45, 0.1, 0.78]} /><meshLambertMaterial color={isNight ? '#cbd5e1' : '#c88e58'} /></mesh>
            <mesh position={[0, 0.15, 0.36]}><boxGeometry args={[1.45, 0.05, 0.05]} /><meshBasicMaterial color={railColor} /></mesh>
            <mesh position={[0, 0.15, -0.36]}><boxGeometry args={[1.45, 0.05, 0.05]} /><meshBasicMaterial color={railColor} /></mesh>
          </group>
        ))}
      </group>

      {/* Wheeled & Legged Ground Machines (4x4 Rover, 6x6 Cargo Truck, 4-Legged Spider Mech, Metro Tram, Tracked Bot) */}
      {groundFleet.slice(0, groundCount).map((spec, idx) => (
        <PatrollingGroundUnit key={`ground-${idx}`} {...spec} isNight={isNight} />
      ))}

      {/* EVA White-Suit Astronauts walking along colony inner paths */}
      {WALK_PATHS.slice(0, walkerCount).map((w, idx) => (
        <SpaceAstronaut key={`astro-${idx}`} {...w} />
      ))}

      {/* Channel Hover-Skiff */}
      <CanalHoverSkiff biome={biome} />

      {/* Flying Drone Fleet (Quad-Rotors, Spherical Scout Eye-Bots & Cross-Thruster Probes) */}
      {Array.from({ length: droneCount }, (_, i) => (
        <FlyingDrone
          key={`drone-${i}`}
          kind={flyingKinds[i % flyingKinds.length]}
          center={activeBuildPos && i < 2 ? droneCenter : [0.4, 1.0]}
          orbitRadius={activeBuildPos && i < 2 ? 1.55 + i * 0.45 : 3.4 + i * 0.7}
          altitude={activeBuildPos && i < 2 ? 2.2 + i * 0.35 : 2.95 + i * 0.4}
          speed={i % 2 === 0 ? 0.55 : -0.45}
          phase={i * 2.1}
          accentColor={i === 0 ? subjectColor : '#38bdf8'}
        />
      ))}

      {/* High-Orbit Swept-Wing Shuttles & Heavy Cargo Crafts */}
      <OrbitalShuttle speed={0.14} phase={0.4} altitude={4.3} accent="#f97316" />
      {showSecondShuttle && (
        <OrbitalShuttle speed={-0.11} phase={3.2} altitude={5.1} accent="#2563eb" isCargo />
      )}

      {/* Cliffside Rotating Telemetry Radar Dish */}
      <CliffRadarDish />
    </group>
  );
};
