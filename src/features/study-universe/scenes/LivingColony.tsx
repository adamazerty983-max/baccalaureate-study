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

type GroundVehicleKind =
  | 'rover4x4'
  | 'truck6x6'
  | 'metro_tram'
  | 'spider_mech'
  | 'forklift_bot';

// Shared module-level materials to slash GPU shader compile cost & draw-state changes
const MAT = {
  ceramic: new THREE.MeshStandardMaterial({ color: '#d2dbe6', roughness: 0.44, metalness: 0.22 }),
  ceramicAlt: new THREE.MeshStandardMaterial({ color: '#9fb0c4', roughness: 0.44, metalness: 0.42 }),
  slate: new THREE.MeshStandardMaterial({ color: '#33404f', roughness: 0.44, metalness: 0.7 }),
  darkAlloy: new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.52, metalness: 0.74 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#181e26', roughness: 0.9, metalness: 0.12 }),
  rim: new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.36, metalness: 0.78 }),
  amber: new THREE.MeshStandardMaterial({ color: '#d99434', roughness: 0.48, metalness: 0.24 }),
  cyanGlass: new THREE.MeshStandardMaterial({
    color: '#1b3852',
    emissive: '#38a8d8',
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.4,
  }),
  cyanGlow: new THREE.MeshStandardMaterial({
    color: '#5ec8f0',
    emissive: '#38a8d8',
    emissiveIntensity: 1.05,
    roughness: 0.25,
  }),
  headlightDay: new THREE.MeshStandardMaterial({
    color: '#f5d48a',
    emissive: '#f0b14d',
    emissiveIntensity: 0.45,
  }),
  headlightNight: new THREE.MeshStandardMaterial({
    color: '#fff1c2',
    emissive: '#f5b84d',
    emissiveIntensity: 1.65,
  }),
  tailCruise: new THREE.MeshStandardMaterial({
    color: '#b8322a',
    emissive: '#d63e34',
    emissiveIntensity: 0.45,
  }),
  tailBrake: new THREE.MeshStandardMaterial({
    color: '#ff5247',
    emissive: '#ff3b30',
    emissiveIntensity: 2.0,
  }),
  navRed: new THREE.MeshBasicMaterial({ color: '#ff4f42' }),
  navGreen: new THREE.MeshBasicMaterial({ color: '#39e08a' }),
  thruster: new THREE.MeshBasicMaterial({ color: '#7ad6f7', transparent: true, opacity: 0.85 }),
  suitAccentAmber: new THREE.MeshStandardMaterial({ color: '#d99434', roughness: 0.5 }),
  suitAccentBlue: new THREE.MeshStandardMaterial({ color: '#3d72a8', roughness: 0.5 }),
  suitAccentTeal: new THREE.MeshStandardMaterial({ color: '#3b8278', roughness: 0.5 }),
};

// Closed two-lane colony road loop strictly clear of building plot pads
const ROAD_LOOP: Array<[number, number]> = [
  [-2.75, 5.4],
  [3.55, 5.4],
  [3.55, -1.1],
  [-2.75, -1.1],
];

// Dedicated outer sidewalks (zero overlap with traffic lanes)
const WALK_PATHS: Array<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  accentMat: THREE.Material;
}> = [
  { a: [-2.4, 4.68], b: [3.2, 4.68], speed: 0.095, phase: 0.0, accentMat: MAT.suitAccentAmber },
  { a: [-2.4, -1.78], b: [3.1, -1.78], speed: 0.085, phase: 0.45, accentMat: MAT.suitAccentBlue },
  { a: [-5.65, 4.15], b: [-5.65, 0.25], speed: 0.08, phase: 0.3, accentMat: MAT.suitAccentTeal },
  { a: [6.05, 3.45], b: [6.05, -1.75], speed: 0.09, phase: 0.62, accentMat: MAT.suitAccentBlue },
  { a: [-3.48, 4.0], b: [-3.48, -0.4], speed: 0.075, phase: 0.18, accentMat: MAT.suitAccentAmber },
];

const BASE_LANE_OFFSET = 0.26;
const SAFE_FOLLOW_DIST = 1.15; // World-unit bumper-to-bumper stop threshold
const SLOW_FOLLOW_DIST = 2.05; // World-unit adaptive braking zone

interface TrafficSpec {
  kind: GroundVehicleKind;
  speed: number;
  phase: number;
  direction: 1 | -1;
  radius: number;
}

interface TrafficState {
  tNorm: number;
  speed: number;
  maxSpeed: number;
  direction: 1 | -1;
  radius: number;
  x: number;
  z: number;
  yaw: number;
  avoidOffset: number;
  braking: boolean;
  wheelSpin: number;
}

function sampleRoadWithOffset(
  tNorm: number,
  direction: 1 | -1,
  extraOffset: number
): { x: number; z: number; yaw: number; nx: number; nz: number } {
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
  const nx = -tz;
  const nz = tx;

  let yawX = tx;
  let yawZ = tz;
  const cornerZone = 0.14;
  if (alpha < cornerZone) {
    const pdx = x1 - x0;
    const pdz = z1 - z0;
    const plen = Math.hypot(pdx, pdz) || 1;
    const blend = 0.5 + 0.5 * (alpha / cornerZone);
    yawX = (pdx / plen) * (1 - blend) + tx * blend;
    yawZ = (pdz / plen) * (1 - blend) + tz * blend;
  } else if (alpha > 1 - cornerZone) {
    const nIdx = (next + 1) % segCount;
    const ndx = ROAD_LOOP[nIdx][0] - x2;
    const ndz = ROAD_LOOP[nIdx][1] - z2;
    const nlen = Math.hypot(ndx, ndz) || 1;
    const blend = 0.5 * ((alpha - (1 - cornerZone)) / cornerZone);
    yawX = tx * (1 - blend) + (ndx / nlen) * blend;
    yawZ = tz * (1 - blend) + (ndz / nlen) * blend;
  }

  const laneSign = direction === 1 ? 1 : -1;
  const offset = (BASE_LANE_OFFSET + extraOffset) * laneSign;
  const yawBase = Math.atan2(yawX, yawZ);

  return {
    x: x1 + dx * alpha + nx * offset,
    z: z1 + dz * alpha + nz * offset,
    yaw: direction === 1 ? yawBase : yawBase + Math.PI,
    nx: nx * laneSign,
    nz: nz * laneSign,
  };
}

/** Shared wheel pair supporting velocity-driven spin animation. */
const WheelAxle: React.FC<{
  z: number;
  spread: number;
  radius: number;
  wheelRef?: (el: THREE.Group | null) => void;
}> = ({ z, spread, radius, wheelRef }) => (
  <group position={[0, radius, z]} ref={wheelRef}>
    {[-spread, spread].map((wx, i) => (
      <group key={i} position={[wx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh material={MAT.rubber}>
          <cylinderGeometry args={[radius, radius, 0.072, 10]} />
        </mesh>
        <mesh material={MAT.rim}>
          <cylinderGeometry args={[radius * 0.44, radius * 0.44, 0.082, 6]} />
        </mesh>
      </group>
    ))}
  </group>
);

/**
 * Single world-space collider & steering traffic fleet:
 * - Two separate right-hand lanes (`BASE_LANE_OFFSET = ±0.26`).
 * - True pairwise 2D circle collider checks between ALL vehicles.
 * - Adaptive braking + illuminated brake taillights when approaching a vehicle ahead.
 * - Smooth lateral steering nudge (`avoidOffset`) if passing near another vehicle on an edge/turn.
 */
const SmartTrafficFleet: React.FC<{
  specs: TrafficSpec[];
  isNight: boolean;
  reducedMotion: boolean;
}> = ({ specs, isNight, reducedMotion }) => {
  const unitRefs = useRef<Array<THREE.Group | null>>([]);
  const bodyRefs = useRef<Array<THREE.Group | null>>([]);
  const wheelRefs = useRef<Array<Array<THREE.Group | null>>>(specs.map(() => []));
  const legRefs = useRef<Array<Array<THREE.Group | null>>>(specs.map(() => []));
  const forkRefs = useRef<Array<THREE.Group | null>>([]);
  const tailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beaconRefs = useRef<Array<THREE.Mesh | null>>([]);

  const statesRef = useRef<TrafficState[]>([]);
  if (statesRef.current.length !== specs.length) {
    statesRef.current = specs.map((s) => {
      const p = sampleRoadWithOffset(s.phase, s.direction, 0);
      return {
        tNorm: ((s.phase % 1) + 1) % 1,
        speed: s.speed,
        maxSpeed: s.speed,
        direction: s.direction,
        radius: s.radius,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        avoidOffset: 0,
        braking: false,
        wheelSpin: 0,
      };
    });
  }

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const states = statesRef.current;

    // Step 1: Pairwise world-space collision detection & adaptive cruise steering
    for (let i = 0; i < states.length; i += 1) {
      const me = states[i];
      if (!reducedMotion) {
        let targetSpeed = me.maxSpeed;
        let targetAvoid = 0;
        let braking = false;

        const fx = Math.sin(me.yaw);
        const fz = Math.cos(me.yaw);

        for (let j = 0; j < states.length; j += 1) {
          if (i === j) continue;
          const other = states[j];
          const dx = other.x - me.x;
          const dz = other.z - me.z;
          const dist = Math.hypot(dx, dz);
          const minClear = me.radius + other.radius;

          if (dist < SLOW_FOLLOW_DIST + minClear * 0.4) {
            const forwardDot = (dx * fx + dz * fz) / (dist || 1);
            // Vehicle is ahead in our path
            if (forwardDot > 0.35 && me.direction === other.direction) {
              const gap = dist - minClear;
              if (gap <= SAFE_FOLLOW_DIST * 0.42) {
                targetSpeed = 0;
                braking = true;
              } else if (gap < SLOW_FOLLOW_DIST * 0.65) {
                const factor = (gap - SAFE_FOLLOW_DIST * 0.42) / (SLOW_FOLLOW_DIST * 0.65 - SAFE_FOLLOW_DIST * 0.42);
                targetSpeed = Math.min(targetSpeed, me.maxSpeed * Math.max(0.08, factor));
                braking = true;
              }
            }
            // Side-by-side or opposing corner proximity — steer gently outward so colliders never touch!
            if (dist < minClear + 0.36) {
              const push = Math.min(0.2, (minClear + 0.36 - dist) * 0.55);
              targetAvoid = Math.max(targetAvoid, push);
            }
          }
        }

        me.speed += (targetSpeed - me.speed) * Math.min(1, dt * 6.5);
        me.avoidOffset += (targetAvoid - me.avoidOffset) * Math.min(1, dt * 5.0);
        me.braking = braking || me.speed < me.maxSpeed * 0.55;
        me.tNorm = ((me.tNorm + me.speed * me.direction * dt) % 1 + 1) % 1;
        me.wheelSpin += me.speed * dt * 115;
      }

      const sampled = sampleRoadWithOffset(me.tNorm, me.direction, me.avoidOffset);
      me.x = sampled.x;
      me.z = sampled.z;
      me.yaw = sampled.yaw;

      const root = unitRefs.current[i];
      if (!root) continue;

      const kind = specs[i].kind;
      const moveRatio = Math.min(1, me.speed / Math.max(0.001, me.maxSpeed));
      const spiderBob =
        !reducedMotion && kind === 'spider_mech'
          ? Math.abs(Math.sin(t * 5.4 + i)) * 0.03 * moveRatio
          : 0;
      const engineHum =
        !reducedMotion && kind !== 'spider_mech'
          ? Math.sin(t * 14 + i * 2.1) * 0.004 * (0.4 + 0.6 * moveRatio)
          : 0;

      root.position.set(me.x, 0.242 + spiderBob + engineHum, me.z);
      root.rotation.y = me.yaw;

      // Subtle suspension pitch when braking
      const body = bodyRefs.current[i];
      if (body && kind !== 'spider_mech') {
        const pitchGoal = me.braking ? 0.045 : 0;
        body.rotation.x += (pitchGoal - body.rotation.x) * Math.min(1, dt * 8);
      }

      // Spin wheels proportional to actual road speed
      wheelRefs.current[i]?.forEach((w) => {
        if (w) w.rotation.x = me.wheelSpin;
      });

      // Spider Mech alternating IK-style leg gait synced to velocity
      if (kind === 'spider_mech') {
        const stride = t * 5.4;
        legRefs.current[i]?.forEach((leg, lIdx) => {
          if (!leg) return;
          const side = lIdx % 2 === 0 ? 1 : -1;
          const phase = lIdx < 2 ? 0 : Math.PI;
          leg.rotation.z = side * (0.24 + Math.sin(stride + phase + lIdx * 0.5) * 0.16 * moveRatio);
          leg.rotation.y = Math.cos(stride + phase + lIdx * 0.5) * 0.18 * moveRatio;
        });
      }

      // Forklift cargo mast gentle raise/lower cycle
      const fork = forkRefs.current[i];
      if (fork && !reducedMotion) {
        fork.position.y = 0.08 + (0.5 + 0.5 * Math.sin(t * 1.4)) * 0.16;
      }

      // Active brake lights & amber roof strobe
      const tail = tailRefs.current[i];
      if (tail) tail.material = me.braking ? MAT.tailBrake : MAT.tailCruise;

      const beacon = beaconRefs.current[i];
      if (beacon && !reducedMotion) {
        beacon.visible = Math.sin(t * 7 + i * 2.3) > 0;
      }
    }
  });

  const headMat = isNight ? MAT.headlightNight : MAT.headlightDay;

  return (
    <group>
      {specs.map((spec, idx) => (
        <group
          key={`smart-v-${spec.kind}-${idx}`}
          ref={(el) => {
            unitRefs.current[idx] = el;
          }}
        >
          {spec.kind === 'rover4x4' && (
            <group scale={0.86}>
              <WheelAxle z={0.2} spread={0.2} radius={0.088} wheelRef={(el) => (wheelRefs.current[idx][0] = el)} />
              <WheelAxle z={-0.2} spread={0.2} radius={0.088} wheelRef={(el) => (wheelRefs.current[idx][1] = el)} />
              <group ref={(el) => (bodyRefs.current[idx] = el)}>
                <mesh position={[0, 0.13, 0]} material={MAT.slate} castShadow>
                  <boxGeometry args={[0.35, 0.08, 0.56]} />
                </mesh>
                <mesh position={[0, 0.25, 0.04]} material={MAT.ceramic} castShadow>
                  <boxGeometry args={[0.34, 0.17, 0.36]} />
                </mesh>
                <mesh position={[0, 0.27, 0.222]} material={MAT.cyanGlass}>
                  <boxGeometry args={[0.26, 0.1, 0.02]} />
                </mesh>
                <mesh position={[0, 0.35, -0.02]} material={MAT.amber}>
                  <boxGeometry args={[0.24, 0.04, 0.22]} />
                </mesh>
                <mesh position={[0, 0.4, -0.08]} material={MAT.ceramicAlt}>
                  <cylinderGeometry args={[0.055, 0.02, 0.08, 8]} />
                </mesh>
                <mesh position={[0, 0.24, -0.21]} material={MAT.slate}>
                  <boxGeometry args={[0.29, 0.14, 0.14]} />
                </mesh>
                <mesh position={[0, 0.14, 0.285]} material={headMat}>
                  <boxGeometry args={[0.24, 0.04, 0.02]} />
                </mesh>
                <mesh ref={(el) => (tailRefs.current[idx] = el)} position={[0, 0.14, -0.285]} material={MAT.tailCruise}>
                  <boxGeometry args={[0.22, 0.036, 0.02]} />
                </mesh>
              </group>
            </group>
          )}

          {spec.kind === 'truck6x6' && (
            <group scale={0.84}>
              <WheelAxle z={0.31} spread={0.21} radius={0.088} wheelRef={(el) => (wheelRefs.current[idx][0] = el)} />
              <WheelAxle z={-0.01} spread={0.21} radius={0.088} wheelRef={(el) => (wheelRefs.current[idx][1] = el)} />
              <WheelAxle z={-0.31} spread={0.21} radius={0.088} wheelRef={(el) => (wheelRefs.current[idx][2] = el)} />
              <group ref={(el) => (bodyRefs.current[idx] = el)}>
                <mesh position={[0, 0.13, 0]} material={MAT.slate} castShadow>
                  <boxGeometry args={[0.38, 0.08, 0.84]} />
                </mesh>
                <mesh position={[0, 0.27, 0.24]} material={MAT.ceramic} castShadow>
                  <boxGeometry args={[0.36, 0.19, 0.28]} />
                </mesh>
                <mesh position={[0, 0.29, 0.385]} material={MAT.cyanGlass}>
                  <boxGeometry args={[0.27, 0.11, 0.02]} />
                </mesh>
                <mesh position={[0, 0.28, -0.18]} material={MAT.ceramicAlt} castShadow>
                  <boxGeometry args={[0.37, 0.22, 0.46]} />
                </mesh>
                <mesh position={[0, 0.31, -0.18]} material={MAT.amber}>
                  <boxGeometry args={[0.22, 0.18, 0.32]} />
                </mesh>
                <mesh ref={(el) => (beaconRefs.current[idx] = el)} position={[0, 0.4, 0.2]} material={MAT.headlightNight}>
                  <boxGeometry args={[0.07, 0.05, 0.07]} />
                </mesh>
                <mesh position={[0, 0.15, 0.425]} material={headMat}>
                  <boxGeometry args={[0.24, 0.042, 0.02]} />
                </mesh>
                <mesh ref={(el) => (tailRefs.current[idx] = el)} position={[0, 0.15, -0.425]} material={MAT.tailCruise}>
                  <boxGeometry args={[0.22, 0.036, 0.02]} />
                </mesh>
              </group>
            </group>
          )}

          {spec.kind === 'metro_tram' && (
            <group scale={0.85}>
              <WheelAxle z={0.29} spread={0.18} radius={0.074} wheelRef={(el) => (wheelRefs.current[idx][0] = el)} />
              <WheelAxle z={-0.29} spread={0.18} radius={0.074} wheelRef={(el) => (wheelRefs.current[idx][1] = el)} />
              <group ref={(el) => (bodyRefs.current[idx] = el)}>
                <mesh position={[0, 0.21, 0]} material={MAT.ceramic} castShadow>
                  <boxGeometry args={[0.35, 0.2, 0.84]} />
                </mesh>
                <mesh position={[0, 0.33, 0]} material={MAT.slate}>
                  <boxGeometry args={[0.32, 0.05, 0.8]} />
                </mesh>
                <mesh position={[0, 0.24, 0.425]} material={MAT.cyanGlass}>
                  <boxGeometry args={[0.24, 0.1, 0.02]} />
                </mesh>
                <mesh position={[0.18, 0.23, 0]} material={MAT.cyanGlow}>
                  <boxGeometry args={[0.018, 0.065, 0.54]} />
                </mesh>
                <mesh position={[-0.18, 0.23, 0]} material={MAT.cyanGlow}>
                  <boxGeometry args={[0.018, 0.065, 0.54]} />
                </mesh>
                <mesh position={[0, 0.14, 0.425]} material={headMat}>
                  <boxGeometry args={[0.22, 0.038, 0.02]} />
                </mesh>
                <mesh ref={(el) => (tailRefs.current[idx] = el)} position={[0, 0.14, -0.425]} material={MAT.tailCruise}>
                  <boxGeometry args={[0.2, 0.032, 0.02]} />
                </mesh>
              </group>
            </group>
          )}

          {spec.kind === 'forklift_bot' && (
            <group scale={0.82}>
              <WheelAxle z={0.16} spread={0.17} radius={0.075} wheelRef={(el) => (wheelRefs.current[idx][0] = el)} />
              <WheelAxle z={-0.16} spread={0.17} radius={0.075} wheelRef={(el) => (wheelRefs.current[idx][1] = el)} />
              <group ref={(el) => (bodyRefs.current[idx] = el)}>
                <mesh position={[0, 0.15, -0.05]} material={MAT.amber} castShadow>
                  <boxGeometry args={[0.3, 0.16, 0.36]} />
                </mesh>
                <mesh position={[0, 0.28, -0.08]} material={MAT.slate}>
                  <boxGeometry args={[0.24, 0.12, 0.22]} />
                </mesh>
                {/* Vertical lift mast */}
                <mesh position={[-0.09, 0.28, 0.16]} material={MAT.darkAlloy}>
                  <boxGeometry args={[0.04, 0.42, 0.04]} />
                </mesh>
                <mesh position={[0.09, 0.28, 0.16]} material={MAT.darkAlloy}>
                  <boxGeometry args={[0.04, 0.42, 0.04]} />
                </mesh>
                {/* Raising cargo forks + glowing energy crate */}
                <group ref={(el) => (forkRefs.current[idx] = el)} position={[0, 0.12, 0.26]}>
                  <mesh position={[-0.07, -0.03, 0]} material={MAT.slate}>
                    <boxGeometry args={[0.035, 0.025, 0.22]} />
                  </mesh>
                  <mesh position={[0.07, -0.03, 0]} material={MAT.slate}>
                    <boxGeometry args={[0.035, 0.025, 0.22]} />
                  </mesh>
                  <mesh position={[0, 0.06, 0.02]} material={MAT.ceramic}>
                    <boxGeometry args={[0.18, 0.14, 0.16]} />
                  </mesh>
                  <mesh position={[0, 0.06, 0.102]} material={MAT.cyanGlow}>
                    <boxGeometry args={[0.1, 0.06, 0.015]} />
                  </mesh>
                </group>
                <mesh ref={(el) => (beaconRefs.current[idx] = el)} position={[0, 0.37, -0.08]} material={MAT.headlightNight}>
                  <boxGeometry args={[0.06, 0.05, 0.06]} />
                </mesh>
                <mesh ref={(el) => (tailRefs.current[idx] = el)} position={[0, 0.14, -0.235]} material={MAT.tailCruise}>
                  <boxGeometry args={[0.18, 0.032, 0.02]} />
                </mesh>
              </group>
            </group>
          )}

          {spec.kind === 'spider_mech' && (
            <group scale={0.82}>
              <mesh position={[0, 0.27, 0]} material={MAT.ceramic} castShadow>
                <cylinderGeometry args={[0.16, 0.18, 0.14, 8]} />
              </mesh>
              <mesh position={[0, 0.35, 0]} material={MAT.ceramicAlt}>
                <sphereGeometry args={[0.125, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
              </mesh>
              <mesh position={[0, 0.28, 0.155]} material={MAT.cyanGlow}>
                <boxGeometry args={[0.11, 0.05, 0.03]} />
              </mesh>
              {[
                [-0.12, 0.23, 0.12],
                [0.12, 0.23, 0.12],
                [-0.12, 0.23, -0.12],
                [0.12, 0.23, -0.12],
              ].map(([lx, ly, lz], lIdx) => (
                <group
                  key={lIdx}
                  ref={(el) => (legRefs.current[idx][lIdx] = el)}
                  position={[lx, ly, lz]}
                >
                  <mesh position={[lx > 0 ? 0.1 : -0.1, -0.02, 0]} material={MAT.ceramicAlt}>
                    <boxGeometry args={[0.2, 0.048, 0.048]} />
                  </mesh>
                  <mesh position={[lx > 0 ? 0.18 : -0.18, -0.13, 0]} material={MAT.slate}>
                    <boxGeometry args={[0.048, 0.21, 0.048]} />
                  </mesh>
                </group>
              ))}
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

/** EVA astronaut walking smoothly along dedicated outer sidewalk paths. */
const SpaceAstronaut: React.FC<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  accentMat: THREE.Material;
  reducedMotion: boolean;
}> = ({ a, b, speed, phase, accentMat, reducedMotion }) => {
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
      <mesh ref={leftLegRef} position={[-0.04, 0.072, 0]} material={MAT.ceramic}>
        <boxGeometry args={[0.056, 0.135, 0.068]} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.04, 0.072, 0]} material={MAT.ceramic}>
        <boxGeometry args={[0.056, 0.135, 0.068]} />
      </mesh>
      <mesh position={[0, 0.205, 0]} material={MAT.ceramic}>
        <boxGeometry args={[0.15, 0.155, 0.105]} />
      </mesh>
      <mesh position={[0, 0.215, 0.058]} material={accentMat}>
        <boxGeometry args={[0.075, 0.065, 0.02]} />
      </mesh>
      <mesh position={[0, 0.205, -0.072]} material={MAT.slate}>
        <boxGeometry args={[0.11, 0.125, 0.05]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={MAT.ceramic}>
        <boxGeometry args={[0.13, 0.125, 0.13]} />
      </mesh>
      <mesh position={[0, 0.34, 0.068]} material={MAT.cyanGlow}>
        <boxGeometry args={[0.095, 0.065, 0.018]} />
      </mesh>
    </group>
  );
};

/** River Hover-Skiff gliding smoothly over the flowing canal. */
const RiverHoverSkiff: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const z = 1.55 + Math.sin(t * 0.26) * 3.6;
    const yaw = Math.cos(t * 0.26) >= 0 ? 0 : Math.PI;
    g.position.set(0.85, 0.31 + Math.sin(t * 2.8) * 0.022, z);
    g.rotation.y = yaw;
    g.rotation.z = Math.sin(t * 1.9) * 0.03;
  });

  return (
    <group ref={ref} scale={0.85}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.3, 0.1, 0.62]} />
      </mesh>
      <mesh position={[0, 0.08, 0.04]} material={MAT.cyanGlass}>
        <boxGeometry args={[0.18, 0.07, 0.24]} />
      </mesh>
      <mesh position={[0, -0.02, 0.32]} material={MAT.headlightNight}>
        <boxGeometry args={[0.16, 0.035, 0.03]} />
      </mesh>
      <mesh position={[0, 0.02, -0.33]} material={MAT.thruster}>
        <boxGeometry args={[0.16, 0.05, 0.06]} />
      </mesh>
    </group>
  );
};

/** Cargo Quad-Rotor Drone with swaying micro-pod & spinning rotors. */
const CargoQuadDrone: React.FC<{
  center: [number, number];
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
  reducedMotion: boolean;
}> = ({ center, radius, altitude, speed, phase, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const rotorsRef = useRef<Array<THREE.Group | null>>([]);
  const podRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    if (ref.current) {
      const a = t * speed + phase;
      ref.current.position.set(
        center[0] + Math.cos(a) * radius,
        altitude + Math.sin(t * 2.1 + phase) * 0.1,
        center[1] + Math.sin(a) * radius
      );
      ref.current.rotation.y = -a + (speed >= 0 ? 0 : Math.PI);
      ref.current.rotation.x = 0.09; // Natural forward flight pitch
    }
    rotorsRef.current.forEach((r, idx) => {
      if (r && !reducedMotion) r.rotation.y = t * (idx % 2 === 0 ? 18 : -18);
    });
    if (podRef.current && !reducedMotion) {
      podRef.current.rotation.x = Math.sin(t * 2.4) * 0.08;
    }
  });

  return (
    <group ref={ref}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.2, 0.085, 0.22]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={MAT.amber}>
        <boxGeometry args={[0.12, 0.032, 0.12]} />
      </mesh>
      <mesh ref={podRef} position={[0, -0.1, 0]} material={MAT.slate}>
        <boxGeometry args={[0.12, 0.09, 0.12]} />
      </mesh>
      {[
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
      ].map(([rx, rz], i) => (
        <group key={i} position={[rx, 0.035, rz]} ref={(el) => (rotorsRef.current[i] = el)}>
          <mesh material={MAT.cyanGlow}>
            <boxGeometry args={[0.15, 0.012, 0.025]} />
          </mesh>
          <mesh material={MAT.cyanGlow}>
            <boxGeometry args={[0.025, 0.012, 0.15]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** NEW: Twin-Rotor Tilt-Wing Courier VTOL with tilting nacelles & banking flight path. */
const TiltWingVTOL: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const nacelleL = useRef<THREE.Group>(null);
  const nacelleR = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    if (ref.current) {
      const a = t * 0.2 + 1.8;
      const x = Math.cos(a) * 6.4;
      const z = Math.sin(a) * 5.8;
      const dx = -Math.sin(a) * 6.4;
      const dz = Math.cos(a) * 5.8;
      ref.current.position.set(x, 3.65 + Math.sin(t * 1.4) * 0.16, z);
      ref.current.rotation.y = Math.atan2(dx, dz);
      ref.current.rotation.z = -0.16; // Realistic inward bank
    }
    const tilt = 0.65 + Math.sin(t * 0.9) * 0.18;
    if (nacelleL.current) nacelleL.current.rotation.x = tilt;
    if (nacelleR.current) nacelleR.current.rotation.x = tilt;
  });

  return (
    <group ref={ref} scale={0.95}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.26, 0.15, 0.82]} />
      </mesh>
      <mesh position={[0, 0.06, 0.26]} material={MAT.cyanGlass}>
        <boxGeometry args={[0.18, 0.08, 0.22]} />
      </mesh>
      <mesh position={[0, 0.02, -0.04]} material={MAT.ceramicAlt}>
        <boxGeometry args={[0.88, 0.04, 0.22]} />
      </mesh>
      <mesh position={[0, 0.11, -0.35]} material={MAT.amber}>
        <boxGeometry args={[0.04, 0.18, 0.16]} />
      </mesh>
      <group ref={nacelleL} position={[-0.44, 0.02, -0.04]}>
        <mesh material={MAT.slate}>
          <cylinderGeometry args={[0.065, 0.075, 0.22, 8]} />
        </mesh>
        <mesh position={[0, -0.13, 0]} material={MAT.thruster}>
          <cylinderGeometry args={[0.045, 0.025, 0.12, 6]} />
        </mesh>
      </group>
      <group ref={nacelleR} position={[0.44, 0.02, -0.04]}>
        <mesh material={MAT.slate}>
          <cylinderGeometry args={[0.065, 0.075, 0.22, 8]} />
        </mesh>
        <mesh position={[0, -0.13, 0]} material={MAT.thruster}>
          <cylinderGeometry args={[0.045, 0.025, 0.12, 6]} />
        </mesh>
      </group>
      <mesh position={[-0.44, 0.04, 0.06]} material={MAT.navRed}>
        <boxGeometry args={[0.035, 0.035, 0.035]} />
      </mesh>
      <mesh position={[0.44, 0.04, 0.06]} material={MAT.navGreen}>
        <boxGeometry args={[0.035, 0.035, 0.035]} />
      </mesh>
    </group>
  );
};

/** NEW: Sleek Delta-Wing Interceptor Jet tracing a smooth figure-8 high overhead. */
const InterceptorJet: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime() * 0.28;
    const x = Math.sin(t) * 9.4;
    const z = Math.sin(t * 2) * 5.2;
    const dx = Math.cos(t) * 9.4;
    const dz = Math.cos(t * 2) * 10.4;
    g.position.set(x, 4.95 + Math.cos(t * 2) * 0.25, z);
    g.rotation.y = Math.atan2(dx, dz);
    g.rotation.z = -Math.sin(t * 2) * 0.34; // Natural banking roll into each turn
  });

  return (
    <group ref={ref} scale={0.85}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.18, 0.1, 0.88]} />
      </mesh>
      <mesh position={[0, 0.02, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={MAT.amber}>
        <coneGeometry args={[0.09, 0.28, 6]} />
      </mesh>
      <mesh position={[0, 0.07, 0.2]} material={MAT.cyanGlass}>
        <boxGeometry args={[0.12, 0.055, 0.24]} />
      </mesh>
      {/* Swept delta wings */}
      <mesh position={[0, -0.01, -0.14]} material={MAT.slate}>
        <boxGeometry args={[0.92, 0.03, 0.32]} />
      </mesh>
      {/* Twin tail fins */}
      <mesh position={[-0.14, 0.1, -0.34]} rotation={[0, 0, 0.28]} material={MAT.amber}>
        <boxGeometry args={[0.03, 0.18, 0.18]} />
      </mesh>
      <mesh position={[0.14, 0.1, -0.34]} rotation={[0, 0, -0.28]} material={MAT.amber}>
        <boxGeometry args={[0.03, 0.18, 0.18]} />
      </mesh>
      <mesh position={[0, 0, -0.52]} material={MAT.thruster}>
        <boxGeometry args={[0.12, 0.06, 0.22]} />
      </mesh>
    </group>
  );
};

/** Heavy Orbital Cargo Dropship orbiting around the colony perimeter. */
const OrbitalDropship: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const a = -t * 0.11 + 0.7;
    const x = Math.cos(a) * 8.6;
    const z = Math.sin(a) * 7.8;
    const dx = Math.sin(a) * 8.6;
    const dz = -Math.cos(a) * 7.8;
    g.position.set(x, 4.25 + Math.sin(t * 1.1) * 0.18, z);
    g.rotation.y = Math.atan2(dx, dz);
    g.rotation.z = 0.09;
  });

  return (
    <group ref={ref} scale={0.95}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.3, 0.16, 0.96]} />
      </mesh>
      <mesh position={[0, 0.03, 0.46]} material={MAT.amber}>
        <boxGeometry args={[0.2, 0.11, 0.2]} />
      </mesh>
      <mesh position={[0, 0.095, 0.24]} material={MAT.cyanGlass}>
        <boxGeometry args={[0.18, 0.075, 0.22]} />
      </mesh>
      <mesh position={[0, -0.01, -0.1]} material={MAT.ceramicAlt}>
        <boxGeometry args={[1.02, 0.05, 0.34]} />
      </mesh>
      <mesh position={[-0.48, 0.01, -0.14]} material={MAT.navRed}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
      </mesh>
      <mesh position={[0.48, 0.01, -0.14]} material={MAT.navGreen}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
      </mesh>
      <mesh position={[-0.09, 0, -0.56]} material={MAT.thruster}>
        <boxGeometry args={[0.09, 0.09, 0.22]} />
      </mesh>
      <mesh position={[0.09, 0, -0.56]} material={MAT.thruster}>
        <boxGeometry args={[0.09, 0.09, 0.22]} />
      </mesh>
    </group>
  );
};

const CliffRadarDish: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const dishRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (dishRef.current && !reducedMotion) {
      dishRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.4) * 1.1;
    }
  });

  return (
    <group position={[-4.55, 1.32, -3.6]} scale={0.92}>
      <mesh position={[0, 0.15, 0]} material={MAT.ceramic}>
        <boxGeometry args={[0.38, 0.3, 0.38]} />
      </mesh>
      <mesh position={[0, 0.36, 0]} material={MAT.slate}>
        <cylinderGeometry args={[0.1, 0.15, 0.24, 8]} />
      </mesh>
      <group ref={dishRef} position={[0, 0.52, 0]}>
        <mesh rotation={[0.6, 0, 0]} material={MAT.ceramic}>
          <cylinderGeometry args={[0.38, 0.08, 0.14, 12]} />
        </mesh>
        <mesh position={[0, 0.15, 0.13]} material={MAT.cyanGlow}>
          <boxGeometry args={[0.06, 0.06, 0.2]} />
        </mesh>
      </group>
    </group>
  );
};

export const LivingColony: React.FC<LivingColonyProps> = ({
  isNight,
  biome = 'lush',
  activeBuildPos,
  reducedMotion = false,
}) => {
  const tex = useMemo(() => getPixelTextureSet(), []);

  // Always alive — vibrant balanced fleet on every colony regardless of streak!
  const groundFleet: TrafficSpec[] = useMemo(
    () => [
      { kind: 'rover4x4', speed: 0.044, phase: 0.04, direction: 1, radius: 0.32 },
      { kind: 'spider_mech', speed: 0.032, phase: 0.38, direction: 1, radius: 0.3 },
      { kind: 'forklift_bot', speed: 0.028, phase: 0.72, direction: 1, radius: 0.28 },
      { kind: 'truck6x6', speed: 0.034, phase: 0.22, direction: -1, radius: 0.42 },
      { kind: 'metro_tram', speed: 0.04, phase: 0.76, direction: -1, radius: 0.42 },
    ],
    []
  );

  const droneCenter: [number, number] = activeBuildPos ? [activeBuildPos[0], activeBuildPos[2]] : [0.4, 1.2];
  const railColor = biome === 'volcanic' ? '#e66c28' : biome === 'crystal' ? '#a67de8' : '#38a8d8';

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
            <mesh receiveShadow material={MAT.slate}>
              <boxGeometry args={[1.64, 0.09, 1.08]} />
            </mesh>
            <mesh position={[-0.72, -0.14, 0]} material={MAT.darkAlloy}>
              <boxGeometry args={[0.22, 0.24, 1.04]} />
            </mesh>
            <mesh position={[0.72, -0.14, 0]} material={MAT.darkAlloy}>
              <boxGeometry args={[0.22, 0.24, 1.04]} />
            </mesh>
            <mesh position={[0, 0.125, 0.51]} material={MAT.rim}>
              <boxGeometry args={[1.64, 0.04, 0.04]} />
            </mesh>
            <mesh position={[0, 0.125, -0.51]} material={MAT.rim}>
              <boxGeometry args={[1.64, 0.04, 0.04]} />
            </mesh>
            <mesh position={[0, 0.08, 0.525]}>
              <boxGeometry args={[1.48, 0.022, 0.02]} />
              <meshStandardMaterial color={railColor} emissive={railColor} emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Traffic-Aware Ground Fleet (Colliders + Two Lanes + Adaptive Braking + Steering) */}
      <SmartTrafficFleet specs={groundFleet} isNight={isNight} reducedMotion={reducedMotion} />

      {/* EVA Astronauts strolling safely along outer sidewalks */}
      {WALK_PATHS.map((w, idx) => (
        <SpaceAstronaut key={`astro-${idx}`} {...w} reducedMotion={reducedMotion} />
      ))}

      {/* Flowing River Hover-Skiff */}
      <RiverHoverSkiff reducedMotion={reducedMotion} />

      {/* Rich Airborne Fleet: 2 Cargo Quad-Drones + Tilt-Wing VTOL + Interceptor Jet + Heavy Dropship */}
      <CargoQuadDrone center={droneCenter} radius={activeBuildPos ? 1.55 : 3.2} altitude={2.35} speed={0.38} phase={0} reducedMotion={reducedMotion} />
      <CargoQuadDrone center={[1.4, 2.2]} radius={4.1} altitude={2.95} speed={-0.3} phase={2.4} reducedMotion={reducedMotion} />
      <TiltWingVTOL reducedMotion={reducedMotion} />
      <InterceptorJet reducedMotion={reducedMotion} />
      <OrbitalDropship reducedMotion={reducedMotion} />

      {/* Cliffside Rotating Telemetry Radar Dish */}
      <CliffRadarDish reducedMotion={reducedMotion} />
    </group>
  );
};
