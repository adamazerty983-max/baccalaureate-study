import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryBiome } from '../sanctuaryTypes';
import { getPixelTextureSet } from './PixelTextures';

interface LivingColonyProps {
  streak: number;
  completedCount: number;
  isNight: boolean;
  biome?: SanctuaryBiome;
  subjectColor?: string;
  activeBuildPos?: [number, number, number];
  reducedMotion?: boolean;
}

type GroundVehicleKind = 'rover4x4' | 'truck6x6' | 'metro_tram' | 'tracked_bot' | 'spider_mech';
type FlyingDroneKind = 'quadrotor' | 'scout_eye' | 'cross_probe';

// Closed two-lane colony road loop strictly between plot footprints
const ROAD_LOOP: Array<[number, number]> = [
  [-2.75, 5.4],
  [3.55, 5.4],
  [3.55, -1.1],
  [-2.75, -1.1],
];

// Sidewalk paths strictly outside the 0.96-wide two-lane road so pedestrians never intersect traffic
const WALK_PATHS: Array<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  visorColor: string;
  accentColor: string;
}> = [
  { a: [-2.4, 4.72], b: [3.2, 4.72], speed: 0.09, phase: 0.0, visorColor: '#38a8d8', accentColor: '#d99536' },
  { a: [-2.4, -1.76], b: [3.1, -1.76], speed: 0.08, phase: 0.45, visorColor: '#38a8d8', accentColor: '#52789e' },
  { a: [-5.65, 4.1], b: [-5.65, 0.3], speed: 0.08, phase: 0.3, visorColor: '#38a8d8', accentColor: '#4c7c73' },
  { a: [6.05, 3.4], b: [6.05, -1.7], speed: 0.09, phase: 0.55, visorColor: '#38a8d8', accentColor: '#697ca3' },
];

const LANE_OFFSET = 0.24; // Right-hand lane separation so opposing vehicles never collide
const SAFE_FOLLOW_GAP = 0.14; // Hard stop gap (fraction of loop)
const SLOW_FOLLOW_GAP = 0.24; // Gradual braking zone (fraction of loop)

interface TrafficUnitState {
  tNorm: number;
  speed: number;
  maxSpeed: number;
  direction: 1 | -1;
}

/**
 * Samples the closed road loop with rounded corners and perpendicular lane offset.
 * `direction = 1` travels counter-clockwise in its outer right lane;
 * `direction = -1` travels clockwise in its inner right lane — zero head-on clipping.
 */
function sampleRoadLane(
  tNorm: number,
  direction: 1 | -1
): { x: number; z: number; yaw: number } {
  const segCount = ROAD_LOOP.length;
  const wrapped = ((tNorm % 1) + 1) % 1;
  const f = wrapped * segCount;
  const idx = Math.floor(f) % segCount;
  const next = (idx + 1) % segCount;
  const prev = (idx - 1 + segCount) % segCount;
  const alpha = f - Math.floor(f);

  const [x1, z1] = ROAD_LOOP[idx];
  const [x2, z2] = ROAD_LOOP[next];
  const [x0, z0] = ROAD_LOOP[prev];

  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;

  // Outward perpendicular normal from segment
  const nx = -tz;
  const nz = tx;

  // Smooth corner yaw blend near segment start/end so vehicles turn naturally
  let yawDirX = tx;
  let yawDirZ = tz;
  const cornerZone = 0.12;
  if (alpha < cornerZone) {
    const pdx = x1 - x0;
    const pdz = z1 - z0;
    const plen = Math.hypot(pdx, pdz) || 1;
    const blend = 0.5 + 0.5 * (alpha / cornerZone);
    yawDirX = (pdx / plen) * (1 - blend) + tx * blend;
    yawDirZ = (pdz / plen) * (1 - blend) + tz * blend;
  } else if (alpha > 1 - cornerZone) {
    const nIdx = (next + 1) % segCount;
    const ndx = ROAD_LOOP[nIdx][0] - x2;
    const ndz = ROAD_LOOP[nIdx][1] - z2;
    const nlen = Math.hypot(ndx, ndz) || 1;
    const blend = 0.5 * ((alpha - (1 - cornerZone)) / cornerZone);
    yawDirX = tx * (1 - blend) + (ndx / nlen) * blend;
    yawDirZ = tz * (1 - blend) + (ndz / nlen) * blend;
  }

  // Right-hand lane shift relative to travel direction
  const laneSign = direction === 1 ? 1 : -1;
  const baseX = x1 + dx * alpha + nx * LANE_OFFSET * laneSign;
  const baseZ = z1 + dz * alpha + nz * LANE_OFFSET * laneSign;

  const baseYaw = Math.atan2(yawDirX, yawDirZ);
  return {
    x: baseX,
    z: baseZ,
    yaw: direction === 1 ? baseYaw : baseYaw + Math.PI,
  };
}

const WheelPair: React.FC<{ z: number; spread?: number; radius?: number }> = ({
  z,
  spread = 0.21,
  radius = 0.09,
}) => (
  <>
    {[-spread, spread].map((wx, i) => (
      <group key={i} position={[wx, radius, z]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[radius, radius, 0.075, 12]} />
          <meshStandardMaterial color="#1a2028" roughness={0.86} metalness={0.18} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[radius * 0.45, radius * 0.45, 0.085, 8]} />
          <meshStandardMaterial color="#8f9eb0" roughness={0.38} metalness={0.72} />
        </mesh>
      </group>
    ))}
  </>
);

const CERAMIC = '#cfd8e3';
const SLATE = '#364252';
const AMBER = '#d99536';
const CYAN = '#38a8d8';

const GroundVehicleMesh: React.FC<{
  kind: GroundVehicleKind;
  isNight: boolean;
  braking?: boolean;
  reducedMotion: boolean;
}> = ({ kind, isNight, braking = false, reducedMotion }) => {
  const legRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }) => {
    if (kind !== 'spider_mech' || reducedMotion) return;
    const t = clock.getElapsedTime() * 5.2;
    legRefs.current.forEach((leg, idx) => {
      if (!leg) return;
      const side = idx % 2 === 0 ? 1 : -1;
      const phase = idx < 2 ? 0 : Math.PI;
      leg.rotation.z = side * (0.26 + Math.sin(t + phase + idx * 0.6) * 0.14);
      leg.rotation.y = Math.cos(t + phase + idx * 0.6) * 0.15;
    });
  });

  if (kind === 'rover4x4') {
    return (
      <group scale={0.88}>
        <WheelPair z={0.2} spread={0.2} radius={0.09} />
        <WheelPair z={-0.2} spread={0.2} radius={0.09} />
        <mesh position={[0, 0.13, 0]} castShadow>
          <boxGeometry args={[0.35, 0.08, 0.56]} />
          <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0.25, 0.04]} castShadow>
          <boxGeometry args={[0.34, 0.18, 0.36]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.46} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.27, 0.225]}>
          <boxGeometry args={[0.26, 0.1, 0.02]} />
          <meshStandardMaterial color="#1d354a" emissive={CYAN} emissiveIntensity={0.4} roughness={0.18} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.355, -0.02]}>
          <boxGeometry args={[0.23, 0.045, 0.22]} />
          <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.24, -0.21]} castShadow>
          <boxGeometry args={[0.29, 0.15, 0.14]} />
          <meshStandardMaterial color="#4a5769" roughness={0.5} metalness={0.5} />
        </mesh>
        {/* Headlights & brake taillights */}
        <mesh position={[0, 0.14, 0.285]}>
          <boxGeometry args={[0.24, 0.042, 0.02]} />
          <meshStandardMaterial color="#f5cf84" emissive="#f0b14d" emissiveIntensity={isNight ? 1.5 : 0.4} />
        </mesh>
        <mesh position={[0, 0.14, -0.285]}>
          <boxGeometry args={[0.22, 0.036, 0.02]} />
          <meshStandardMaterial color="#c93c32" emissive="#e04438" emissiveIntensity={braking ? 1.8 : 0.4} />
        </mesh>
      </group>
    );
  }

  if (kind === 'truck6x6') {
    return (
      <group scale={0.86}>
        <WheelPair z={0.31} spread={0.21} radius={0.09} />
        <WheelPair z={-0.01} spread={0.21} radius={0.09} />
        <WheelPair z={-0.31} spread={0.21} radius={0.09} />
        <mesh position={[0, 0.13, 0]} castShadow>
          <boxGeometry args={[0.38, 0.085, 0.84]} />
          <meshStandardMaterial color={SLATE} roughness={0.46} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0.27, 0.24]} castShadow>
          <boxGeometry args={[0.36, 0.19, 0.28]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.48} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.29, 0.385]}>
          <boxGeometry args={[0.27, 0.11, 0.02]} />
          <meshStandardMaterial color="#1d354a" emissive={CYAN} emissiveIntensity={0.38} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.28, -0.18]} castShadow>
          <boxGeometry args={[0.37, 0.22, 0.46]} />
          <meshStandardMaterial color="#6e7c8f" roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.31, -0.18]}>
          <boxGeometry args={[0.22, 0.18, 0.32]} />
          <meshStandardMaterial color={AMBER} roughness={0.52} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.15, 0.425]}>
          <boxGeometry args={[0.24, 0.045, 0.02]} />
          <meshStandardMaterial color="#f5cf84" emissive="#f0b14d" emissiveIntensity={isNight ? 1.5 : 0.4} />
        </mesh>
        <mesh position={[0, 0.15, -0.425]}>
          <boxGeometry args={[0.22, 0.036, 0.02]} />
          <meshStandardMaterial color="#c93c32" emissive="#e04438" emissiveIntensity={braking ? 1.8 : 0.4} />
        </mesh>
      </group>
    );
  }

  if (kind === 'metro_tram') {
    return (
      <group scale={0.86}>
        <WheelPair z={0.29} spread={0.18} radius={0.075} />
        <WheelPair z={-0.29} spread={0.18} radius={0.075} />
        <mesh position={[0, 0.21, 0]} castShadow>
          <boxGeometry args={[0.35, 0.21, 0.84]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.46} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.33, 0]} castShadow>
          <boxGeometry args={[0.32, 0.055, 0.8]} />
          <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.24, 0.425]}>
          <boxGeometry args={[0.24, 0.11, 0.02]} />
          <meshStandardMaterial color="#1d354a" emissive={CYAN} emissiveIntensity={0.42} roughness={0.2} />
        </mesh>
        <mesh position={[0.18, 0.23, 0]}>
          <boxGeometry args={[0.02, 0.08, 0.54]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[-0.18, 0.23, 0]}>
          <boxGeometry args={[0.02, 0.08, 0.54]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.45} />
        </mesh>
      </group>
    );
  }

  if (kind === 'tracked_bot') {
    return (
      <group scale={0.86}>
        <mesh position={[-0.16, 0.075, 0]} castShadow>
          <boxGeometry args={[0.085, 0.13, 0.42]} />
          <meshStandardMaterial color="#1f252e" roughness={0.85} metalness={0.2} />
        </mesh>
        <mesh position={[0.16, 0.075, 0]} castShadow>
          <boxGeometry args={[0.085, 0.13, 0.42]} />
          <meshStandardMaterial color="#1f252e" roughness={0.85} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.19, 0]} castShadow>
          <boxGeometry args={[0.27, 0.17, 0.32]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.48} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.34, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.13, 0.14]} />
          <meshStandardMaterial color={AMBER} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.35, 0.115]}>
          <boxGeometry args={[0.085, 0.06, 0.02]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.7} />
        </mesh>
      </group>
    );
  }

  return (
    <group scale={0.84}>
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.14, 8]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.46} metalness={0.25} flatShading />
      </mesh>
      <mesh position={[0, 0.35, 0]} castShadow>
        <sphereGeometry args={[0.125, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#8b99ad" roughness={0.42} metalness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 0.28, 0.155]}>
        <boxGeometry args={[0.11, 0.05, 0.03]} />
        <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.75} />
      </mesh>
      {[
        [-0.12, 0.23, 0.12],
        [0.12, 0.23, 0.12],
        [-0.12, 0.23, -0.12],
        [0.12, 0.23, -0.12],
      ].map(([lx, ly, lz], idx) => (
        <group
          key={idx}
          ref={(el) => {
            legRefs.current[idx] = el;
          }}
          position={[lx, ly, lz]}
        >
          <mesh position={[lx > 0 ? 0.1 : -0.1, -0.02, 0]} castShadow>
            <boxGeometry args={[0.2, 0.05, 0.05]} />
            <meshStandardMaterial color="#59687a" roughness={0.45} metalness={0.68} />
          </mesh>
          <mesh position={[lx > 0 ? 0.18 : -0.18, -0.13, 0]} castShadow>
            <boxGeometry args={[0.05, 0.21, 0.05]} />
            <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Single traffic-aware vehicle fleet controller:
 * - Opposing vehicles drive on separate right/left lanes (`LANE_OFFSET = ±0.24`).
 * - Same-lane vehicles measure loop arc distance to every vehicle ahead,
 *   smoothly decelerating and holding a safe gap so they NEVER clip or pass through each other.
 */
const SmartTrafficFleet: React.FC<{
  specs: Array<{
    kind: GroundVehicleKind;
    speed: number;
    phase: number;
    direction: 1 | -1;
  }>;
  isNight: boolean;
  reducedMotion: boolean;
}> = ({ specs, isNight, reducedMotion }) => {
  const unitRefs = useRef<Array<THREE.Group | null>>([]);
  const statesRef = useRef<TrafficUnitState[]>([]);

  if (statesRef.current.length !== specs.length) {
    statesRef.current = specs.map((s) => ({
      tNorm: ((s.phase % 1) + 1) % 1,
      speed: s.speed,
      maxSpeed: s.speed,
      direction: s.direction,
    }));
  }

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const states = statesRef.current;

    for (let i = 0; i < states.length; i += 1) {
      const me = states[i];
      if (!reducedMotion) {
        // Find nearest vehicle ahead in the same lane/direction
        let minAheadDist = 1;
        for (let j = 0; j < states.length; j += 1) {
          if (i === j) continue;
          const other = states[j];
          if (other.direction !== me.direction) continue;
          const ahead =
            me.direction === 1
              ? (other.tNorm - me.tNorm + 1) % 1
              : (me.tNorm - other.tNorm + 1) % 1;
          if (ahead > 0 && ahead < minAheadDist) {
            minAheadDist = ahead;
          }
        }

        // Smooth adaptive cruise speed: yield/stop cleanly instead of colliding
        let targetSpeed = me.maxSpeed;
        if (minAheadDist <= SAFE_FOLLOW_GAP) {
          targetSpeed = 0;
        } else if (minAheadDist < SLOW_FOLLOW_GAP) {
          const factor = (minAheadDist - SAFE_FOLLOW_GAP) / (SLOW_FOLLOW_GAP - SAFE_FOLLOW_GAP);
          targetSpeed = me.maxSpeed * factor;
        }

        me.speed += (targetSpeed - me.speed) * Math.min(1, dt * 6.0);
        me.tNorm = ((me.tNorm + me.speed * me.direction * dt) % 1 + 1) % 1;
      }

      const g = unitRefs.current[i];
      if (!g) continue;
      const { x, z, yaw } = sampleRoadLane(me.tNorm, me.direction);
      const bob =
        !reducedMotion && specs[i].kind === 'spider_mech' && me.speed > 0.005
          ? Math.abs(Math.sin(clock.getElapsedTime() * 5.2 + i)) * 0.025
          : 0;
      g.position.set(x, 0.24 + bob, z);
      g.rotation.y = yaw;
    }
  });

  return (
    <group>
      {specs.map((spec, idx) => (
        <group
          key={`smart-vehicle-${spec.kind}-${idx}`}
          ref={(el) => {
            unitRefs.current[idx] = el;
          }}
        >
          <GroundVehicleMesh
            kind={spec.kind}
            isNight={isNight}
            reducedMotion={reducedMotion}
          />
        </group>
      ))}
    </group>
  );
};

const SpaceAstronaut: React.FC<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  visorColor: string;
  accentColor: string;
  reducedMotion: boolean;
}> = ({ a, b, speed, phase, visorColor, accentColor, reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const tRaw = reducedMotion ? 0 : clock.getElapsedTime();
    const t = tRaw * speed + phase;
    const raw = ((t % 2) + 2) % 2;
    const forward = raw <= 1;
    const u = forward ? raw : 2 - raw;

    const x = a[0] + (b[0] - a[0]) * u;
    const z = a[1] + (b[1] - a[1]) * u;
    const dx = forward ? b[0] - a[0] : a[0] - b[0];
    const dz = forward ? b[1] - a[1] : a[1] - b[1];

    const step = tRaw * 6.5 + phase * 4;
    g.position.set(x, 0.24 + (reducedMotion ? 0 : Math.abs(Math.sin(step)) * 0.02), z);
    g.rotation.y = Math.atan2(dx, dz);

    if (!reducedMotion && leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(step) * 0.36;
      rightLegRef.current.rotation.x = -Math.sin(step) * 0.36;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={leftLegRef} position={[-0.042, 0.075, 0]} castShadow>
        <boxGeometry args={[0.06, 0.14, 0.07]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.62} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.042, 0.075, 0]} castShadow>
        <boxGeometry args={[0.06, 0.14, 0.07]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[0.16, 0.16, 0.11]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.22, 0.06]}>
        <boxGeometry args={[0.08, 0.07, 0.02]} />
        <meshStandardMaterial color={accentColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.21, -0.075]} castShadow>
        <boxGeometry args={[0.12, 0.13, 0.055]} />
        <meshStandardMaterial color={SLATE} roughness={0.48} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.14, 0.13, 0.14]} />
        <meshStandardMaterial color="#dce4ec" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.35, 0.073]}>
        <boxGeometry args={[0.1, 0.07, 0.02]} />
        <meshStandardMaterial color={visorColor} emissive={visorColor} emissiveIntensity={0.65} roughness={0.2} />
      </mesh>
    </group>
  );
};

const FlyingDrone: React.FC<{
  kind: FlyingDroneKind;
  center: [number, number];
  orbitRadius: number;
  altitude: number;
  speed: number;
  phase: number;
  accentColor?: string;
  reducedMotion: boolean;
}> = ({ kind, center, orbitRadius, altitude, speed, phase, accentColor = CYAN, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const rotorsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    if (ref.current) {
      const a = t * speed + phase;
      const x = center[0] + Math.cos(a) * orbitRadius;
      const z = center[1] + Math.sin(a) * orbitRadius;
      const y = altitude + Math.sin(t * 2.0 + phase) * 0.1;
      ref.current.position.set(x, y, z);
      ref.current.rotation.y = -a + (speed >= 0 ? 0 : Math.PI);
    }
    if (rotorsRef.current && !reducedMotion) {
      rotorsRef.current.rotation.y = t * 12;
    }
  });

  if (kind === 'scout_eye') {
    return (
      <group ref={ref}>
        <mesh castShadow>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.42} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.02, 0.12]}>
          <boxGeometry args={[0.11, 0.05, 0.025]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[-0.16, 0.04, -0.03]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.08, 0.15, 0.05]} />
          <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.68} />
        </mesh>
        <mesh position={[0.16, 0.04, -0.03]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.08, 0.15, 0.05]} />
          <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.68} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={ref}>
      <mesh castShadow>
        <boxGeometry args={[0.2, 0.09, 0.2]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.45} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[0.1, 0.035, 0.1]} />
        <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.25} />
      </mesh>
      <group ref={rotorsRef}>
        {[
          [-0.17, -0.17],
          [0.17, -0.17],
          [-0.17, 0.17],
          [0.17, 0.17],
        ].map(([rx, rz], i) => (
          <group key={i} position={[rx, 0.035, rz]}>
            <mesh>
              <boxGeometry args={[0.14, 0.014, 0.028]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.65} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.028, 0.014, 0.14]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const OrbitalShuttle: React.FC<{
  speed: number;
  phase: number;
  altitude: number;
  accent: string;
  reducedMotion: boolean;
}> = ({ speed, phase, altitude, accent, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const a = t * speed + phase;
    const x = Math.cos(a) * 8.2;
    const z = Math.sin(a) * 7.4;
    const dx = -Math.sin(a) * 8.2 * speed;
    const dz = Math.cos(a) * 7.4 * speed;

    g.position.set(x, altitude + Math.sin(t * 1.1 + phase) * 0.18, z);
    g.rotation.y = Math.atan2(dx, dz);
    g.rotation.z = speed > 0 ? -0.07 : 0.07;
  });

  return (
    <group ref={ref} scale={0.9}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.14, 0.9]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0.4]}>
        <boxGeometry args={[0.18, 0.1, 0.18]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.085, 0.2]}>
        <boxGeometry args={[0.16, 0.07, 0.22]} />
        <meshStandardMaterial color="#1b344d" emissive={CYAN} emissiveIntensity={0.4} roughness={0.18} />
      </mesh>
      <mesh position={[0, -0.01, -0.1]} castShadow>
        <boxGeometry args={[0.92, 0.045, 0.3]} />
        <meshStandardMaterial color="#8b99ad" roughness={0.42} metalness={0.62} />
      </mesh>
      <mesh position={[-0.08, 0, -0.5]}>
        <boxGeometry args={[0.08, 0.08, 0.18]} />
        <meshStandardMaterial color="#7ccff0" emissive={CYAN} emissiveIntensity={1.15} />
      </mesh>
      <mesh position={[0.08, 0, -0.5]}>
        <boxGeometry args={[0.08, 0.08, 0.18]} />
        <meshStandardMaterial color="#7ccff0" emissive={CYAN} emissiveIntensity={1.15} />
      </mesh>
    </group>
  );
};

const CliffRadarDish: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const dishRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (dishRef.current && !reducedMotion) {
      dishRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.38) * 1.05;
    }
  });

  return (
    <group position={[-4.55, 1.32, -3.6]} scale={0.92}>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.38, 0.3, 0.38]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.46} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.24, 8]} />
        <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.72} />
      </mesh>
      <group ref={dishRef} position={[0, 0.52, 0]}>
        <mesh rotation={[0.6, 0, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.08, 0.14, 12]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.4} metalness={0.28} />
        </mesh>
        <mesh position={[0, 0.15, 0.13]}>
          <boxGeometry args={[0.06, 0.06, 0.2]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
};

export const LivingColony: React.FC<LivingColonyProps> = ({
  streak,
  completedCount,
  isNight,
  biome = 'lush',
  subjectColor = CYAN,
  activeBuildPos,
  reducedMotion = false,
}) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  const activityScore = streak + completedCount;

  const walkerCount = Math.min(WALK_PATHS.length, Math.max(2, 2 + Math.floor(activityScore / 3)));
  const groundCount = Math.min(4, Math.max(2, 2 + Math.floor(activityScore / 4)));
  const droneCount = Math.min(3, Math.max(2, 2 + Math.floor(activityScore / 5)));

  // Distinct well-spaced starting positions across opposing lanes
  const groundFleet: Array<{
    kind: GroundVehicleKind;
    speed: number;
    phase: number;
    direction: 1 | -1;
  }> = useMemo(
    () => [
      { kind: 'rover4x4', speed: 0.04, phase: 0.05, direction: 1 },
      { kind: 'truck6x6', speed: 0.03, phase: 0.35, direction: -1 },
      { kind: 'spider_mech', speed: 0.032, phase: 0.55, direction: 1 },
      { kind: 'metro_tram', speed: 0.036, phase: 0.85, direction: -1 },
    ],
    []
  );

  const flyingKinds: FlyingDroneKind[] = ['quadrotor', 'scout_eye', 'cross_probe'];
  const droneCenter: [number, number] = activeBuildPos ? [activeBuildPos[0], activeBuildPos[2]] : [0.3, 1.0];
  const railColor = biome === 'volcanic' ? '#e66c28' : biome === 'crystal' ? '#a67de8' : CYAN;

  return (
    <group>
      {/* Two-Lane Dark-Slate Colony Road Loop with Center Divider & Masonry Canal Bridges */}
      <group position={[0, 0.23, 0]}>
        <mesh position={[0.4, 0, 5.4]} receiveShadow>
          <boxGeometry args={[7.26, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>
        <mesh position={[0.4, 0, -1.1]} receiveShadow>
          <boxGeometry args={[7.26, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>
        <mesh position={[-2.75, 0, 2.15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <boxGeometry args={[6.9, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>
        <mesh position={[3.55, 0, 2.15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <boxGeometry args={[6.9, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>

        {/* Grounded Structural Alloy Canal Overpass Bridges with Masonry Abutment Piers */}
        {[5.4, -1.1].map((bz, idx) => (
          <group key={`cbridge-${idx}`} position={[0.85, 0.04, bz]}>
            {/* Bridge deck matching two-lane road width */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.64, 0.09, 1.08]} />
              <meshStandardMaterial color="#3c4959" roughness={0.48} metalness={0.62} />
            </mesh>
            {/* Solid stone abutment piers descending into the riverbed */}
            <mesh position={[-0.72, -0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.22, 0.24, 1.04]} />
              <meshStandardMaterial color="#2a3542" roughness={0.86} />
            </mesh>
            <mesh position={[0.72, -0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.22, 0.24, 1.04]} />
              <meshStandardMaterial color="#2a3542" roughness={0.86} />
            </mesh>
            {/* Structural guard rails */}
            <mesh position={[0, 0.125, 0.51]}>
              <boxGeometry args={[1.64, 0.04, 0.04]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.125, -0.51]}>
              <boxGeometry args={[1.64, 0.04, 0.04]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.08, 0.525]}>
              <boxGeometry args={[1.48, 0.022, 0.02]} />
              <meshStandardMaterial color={railColor} emissive={railColor} emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Traffic-Aware Vehicles (Two-Lane Separation + Adaptive Following Yield) */}
      <SmartTrafficFleet
        specs={groundFleet.slice(0, groundCount)}
        isNight={isNight}
        reducedMotion={reducedMotion}
      />

      {/* EVA Astronauts safely on outer sidewalks */}
      {WALK_PATHS.slice(0, walkerCount).map((w, idx) => (
        <SpaceAstronaut key={`astro-${idx}`} {...w} reducedMotion={reducedMotion} />
      ))}

      {/* Restrained Atmospheric Drones at staggered altitudes */}
      {Array.from({ length: droneCount }, (_, i) => (
        <FlyingDrone
          key={`drone-${i}`}
          kind={flyingKinds[i % flyingKinds.length]}
          center={activeBuildPos && i === 0 ? droneCenter : [0.4, 1.0]}
          orbitRadius={activeBuildPos && i === 0 ? 1.55 : 3.6 + i * 0.9}
          altitude={activeBuildPos && i === 0 ? 2.25 : 3.05 + i * 0.55}
          speed={i % 2 === 0 ? 0.34 : -0.28}
          phase={i * 2.2}
          accentColor={i === 0 ? subjectColor : CYAN}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* High-Orbit Shuttle */}
      <OrbitalShuttle speed={0.1} phase={0.5} altitude={4.55} accent={AMBER} reducedMotion={reducedMotion} />

      {/* Cliffside Rotating Telemetry Radar Dish */}
      <CliffRadarDish reducedMotion={reducedMotion} />
    </group>
  );
};
