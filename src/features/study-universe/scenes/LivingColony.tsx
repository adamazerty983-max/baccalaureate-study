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
}

type GroundVehicleKind =
  | 'rover4x4'
  | 'truck6x6'
  | 'metro_tram'
  | 'spider_mech'
  | 'forklift_bot'
  | 'utility_arm_rover';

// Crisp ceramic-white, slate-alloy, warm-amber & electric-cyan materials matching the new asset sheets
const MAT = {
  ceramic: new THREE.MeshStandardMaterial({ color: '#dde5ef', roughness: 0.4, metalness: 0.2 }),
  ceramicAlt: new THREE.MeshStandardMaterial({ color: '#9fb0c4', roughness: 0.42, metalness: 0.44 }),
  slate: new THREE.MeshStandardMaterial({ color: '#334254', roughness: 0.44, metalness: 0.68 }),
  darkAlloy: new THREE.MeshStandardMaterial({ color: '#18202b', roughness: 0.52, metalness: 0.72 }),
  tunnelVoid: new THREE.MeshBasicMaterial({ color: '#050810' }),
  rubber: new THREE.MeshStandardMaterial({ color: '#191f28', roughness: 0.88, metalness: 0.14 }),
  rim: new THREE.MeshStandardMaterial({ color: '#9eb0c4', roughness: 0.34, metalness: 0.78 }),
  amber: new THREE.MeshStandardMaterial({ color: '#eb9d34', roughness: 0.44, metalness: 0.24 }),
  cyanGlass: new THREE.MeshStandardMaterial({
    color: '#1b476e',
    emissive: '#38b6ff',
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.42,
  }),
  cyanGlow: new THREE.MeshStandardMaterial({
    color: '#63d2ff',
    emissive: '#38b6ff',
    emissiveIntensity: 1.2,
    roughness: 0.22,
  }),
  holoCube: new THREE.MeshBasicMaterial({
    color: '#52ccff',
    transparent: true,
    opacity: 0.78,
  }),
  headlightDay: new THREE.MeshStandardMaterial({
    color: '#f5d48a',
    emissive: '#f5b84d',
    emissiveIntensity: 0.55,
  }),
  headlightNight: new THREE.MeshStandardMaterial({
    color: '#fff4cf',
    emissive: '#f5b84d',
    emissiveIntensity: 1.75,
  }),
  tailCruise: new THREE.MeshStandardMaterial({
    color: '#c2362d',
    emissive: '#de453a',
    emissiveIntensity: 0.48,
  }),
  tailBrake: new THREE.MeshStandardMaterial({
    color: '#ff5247',
    emissive: '#ff3b30',
    emissiveIntensity: 2.1,
  }),
  navRed: new THREE.MeshBasicMaterial({ color: '#ff5247' }),
  navGreen: new THREE.MeshBasicMaterial({ color: '#39e892' }),
  thruster: new THREE.MeshBasicMaterial({ color: '#78d8ff', transparent: true, opacity: 0.88 }),
  wakeFoam: new THREE.MeshBasicMaterial({ color: '#d4f6ff', transparent: true, opacity: 0.48 }),
  suitAccentAmber: new THREE.MeshStandardMaterial({ color: '#eb9d34', roughness: 0.48 }),
  suitAccentBlue: new THREE.MeshStandardMaterial({ color: '#3b7bbf', roughness: 0.48 }),
  suitAccentTeal: new THREE.MeshStandardMaterial({ color: '#3a9184', roughness: 0.48 }),
};

// ===========================================================================
// TWO CROSSING HIGHWAYS WITH CLIFF TUNNELS (Vehicles enter & exit the island!)
// ===========================================================================
const HWY_EW_Z = 5.4;
const HWY_EW_MIN_X = -6.85;
const HWY_EW_MAX_X = 6.95;

const HWY_NS_X = 3.55;
const HWY_NS_MIN_Z = -6.65;
const HWY_NS_MAX_Z = 6.75;

const LANE_SEP = 0.25;

// Dedicated outer sidewalks strictly outside road footprints
const WALK_PATHS: Array<{
  a: [number, number];
  b: [number, number];
  speed: number;
  phase: number;
  accentMat: THREE.Material;
}> = [
  { a: [-2.4, 4.65], b: [2.75, 4.65], speed: 0.095, phase: 0.0, accentMat: MAT.suitAccentAmber },
  { a: [-5.55, 4.15], b: [-5.55, 0.25], speed: 0.08, phase: 0.3, accentMat: MAT.suitAccentTeal },
  { a: [6.05, 3.45], b: [6.05, -1.75], speed: 0.09, phase: 0.62, accentMat: MAT.suitAccentBlue },
  { a: [-3.48, 4.0], b: [-3.48, -0.4], speed: 0.075, phase: 0.18, accentMat: MAT.suitAccentAmber },
  { a: [2.75, -1.7], b: [2.75, 3.9], speed: 0.085, phase: 0.48, accentMat: MAT.suitAccentBlue },
];

/** Sculpted rock-framed sci-fi road tunnel portal so vehicles enter/exit logically. */
const HighwayTunnelPortal: React.FC<{
  pos: [number, number, number];
  rotY: number;
}> = ({ pos, rotY }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    {/* Armored concrete portal arch */}
    <mesh position={[-0.64, 0.36, 0]} castShadow receiveShadow material={MAT.slate}>
      <boxGeometry args={[0.26, 0.72, 0.62]} />
    </mesh>
    <mesh position={[0.64, 0.36, 0]} castShadow receiveShadow material={MAT.slate}>
      <boxGeometry args={[0.26, 0.72, 0.62]} />
    </mesh>
    <mesh position={[0, 0.74, 0]} castShadow receiveShadow material={MAT.ceramic}>
      <boxGeometry args={[1.56, 0.22, 0.66]} />
    </mesh>
    {/* Amber hazard safety lintel */}
    <mesh position={[0, 0.62, 0.32]} material={MAT.amber}>
      <boxGeometry args={[1.18, 0.06, 0.05]} />
    </mesh>
    {/* Glowing cyan guide strips */}
    <mesh position={[-0.49, 0.32, 0.3]} material={MAT.cyanGlow}>
      <boxGeometry args={[0.04, 0.46, 0.04]} />
    </mesh>
    <mesh position={[0.49, 0.32, 0.3]} material={MAT.cyanGlow}>
      <boxGeometry args={[0.04, 0.46, 0.04]} />
    </mesh>
    {/* Deep dark tunnel mouth void */}
    <mesh position={[0, 0.31, -0.02]} material={MAT.tunnelVoid}>
      <boxGeometry args={[1.04, 0.62, 0.48]} />
    </mesh>
  </group>
);

interface HighwayVehicleSpec {
  kind: GroundVehicleKind;
  highway: 'ew' | 'ns';
  dir: 1 | -1;
  speed: number;
  startT: number; // 0..1 across tunnel-to-tunnel span
  radius: number;
}

interface HighwayVehicleState {
  t: number; // 0..1 along its tunnel span
  speed: number;
  maxSpeed: number;
  dir: 1 | -1;
  highway: 'ew' | 'ns';
  radius: number;
  x: number;
  z: number;
  yaw: number;
  avoidOffset: number;
  braking: boolean;
  wheelSpin: number;
  respawnWait: number;
}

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
          <cylinderGeometry args={[radius * 0.45, radius * 0.45, 0.082, 6]} />
        </mesh>
      </group>
    ))}
  </group>
);

function getVehicleTransform(
  highway: 'ew' | 'ns',
  dir: 1 | -1,
  t: number,
  avoidOffset: number
): { x: number; z: number; yaw: number } {
  const clamped = Math.max(0, Math.min(1, t));
  if (highway === 'ew') {
    const x =
      dir === 1
        ? HWY_EW_MIN_X + (HWY_EW_MAX_X - HWY_EW_MIN_X) * clamped
        : HWY_EW_MAX_X - (HWY_EW_MAX_X - HWY_EW_MIN_X) * clamped;
    const laneZ = HWY_EW_Z + (dir === 1 ? LANE_SEP + avoidOffset : -LANE_SEP - avoidOffset);
    return { x, z: laneZ, yaw: dir === 1 ? Math.PI / 2 : -Math.PI / 2 };
  }
  const z =
    dir === 1
      ? HWY_NS_MIN_Z + (HWY_NS_MAX_Z - HWY_NS_MIN_Z) * clamped
      : HWY_NS_MAX_Z - (HWY_NS_MAX_Z - HWY_NS_MIN_Z) * clamped;
  const laneX = HWY_NS_X + (dir === 1 ? -LANE_SEP - avoidOffset : LANE_SEP + avoidOffset);
  return { x: laneX, z, yaw: dir === 1 ? 0 : Math.PI };
}

/**
 * Tunnel-to-tunnel highway fleet with TRUE pairwise world-space circle colliders,
 * cross-intersection yielding, lateral steering avoidance, brake lights, and
 * natural respawn delays inside the tunnels so traffic never loops monotonously!
 */
const TunnelTrafficFleet: React.FC<{
  specs: HighwayVehicleSpec[];
  isNight: boolean;
}> = ({ specs, isNight }) => {
  const unitRefs = useRef<Array<THREE.Group | null>>([]);
  const bodyRefs = useRef<Array<THREE.Group | null>>([]);
  const wheelRefs = useRef<Array<Array<THREE.Group | null>>>(specs.map(() => []));
  const legRefs = useRef<Array<Array<THREE.Group | null>>>(specs.map(() => []));
  const forkRefs = useRef<Array<THREE.Group | null>>([]);
  const armRefs = useRef<Array<THREE.Group | null>>([]);
  const tailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beaconRefs = useRef<Array<THREE.Mesh | null>>([]);

  const statesRef = useRef<HighwayVehicleState[]>([]);
  if (statesRef.current.length !== specs.length) {
    statesRef.current = specs.map((s) => {
      const p = getVehicleTransform(s.highway, s.dir, s.startT, 0);
      return {
        t: s.startT,
        speed: s.speed,
        maxSpeed: s.speed,
        dir: s.dir,
        highway: s.highway,
        radius: s.radius,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        avoidOffset: 0,
        braking: false,
        wheelSpin: 0,
        respawnWait: 0,
      };
    });
  }

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const tClock = clock.getElapsedTime();
    const states = statesRef.current;

    for (let i = 0; i < states.length; i += 1) {
      const me = states[i];
      const root = unitRefs.current[i];

      if (me.respawnWait > 0) {
        me.respawnWait -= dt;
        if (root) root.visible = false;
        if (me.respawnWait <= 0) {
          // Ensure tunnel exit lane is clear before emerging
          const entry = getVehicleTransform(me.highway, me.dir, 0, 0);
          let clear = true;
          for (let j = 0; j < states.length; j += 1) {
            if (i === j || states[j].respawnWait > 0) continue;
            if (Math.hypot(states[j].x - entry.x, states[j].z - entry.z) < 1.8) {
              clear = false;
              break;
            }
          }
          if (clear) {
            me.t = 0;
            me.speed = me.maxSpeed * 0.7;
            me.avoidOffset = 0;
            me.x = entry.x;
            me.z = entry.z;
            me.yaw = entry.yaw;
          } else {
            me.respawnWait = 0.6;
          }
        }
        continue;
      }

      if (root) root.visible = true;

      let targetSpeed = me.maxSpeed;
      let targetAvoid = 0;
      let braking = false;

      const fx = Math.sin(me.yaw);
      const fz = Math.cos(me.yaw);

      // Pairwise 2D collider check across ALL vehicles (same-lane + cross intersection!)
      for (let j = 0; j < states.length; j += 1) {
        if (i === j || states[j].respawnWait > 0) continue;
        const other = states[j];
        const dx = other.x - me.x;
        const dz = other.z - me.z;
        const dist = Math.hypot(dx, dz);
        const minClear = me.radius + other.radius;

        if (dist < minClear + 1.55) {
          const forwardDot = (dx * fx + dz * fz) / (dist || 1);
          const sameLane = me.highway === other.highway && me.dir === other.dir;

          if (forwardDot > 0.35 && sameLane) {
            const gap = dist - minClear;
            if (gap <= 0.35) {
              targetSpeed = 0;
              braking = true;
            } else if (gap < 1.25) {
              targetSpeed = Math.min(targetSpeed, me.maxSpeed * Math.max(0.08, (gap - 0.35) / 0.9));
              braking = true;
            }
          } else if (me.highway !== other.highway && forwardDot > 0.45 && dist < minClear + 1.1) {
            // Cross-intersection priority: NS yields briefly to EW when close
            if (me.highway === 'ns' || i > j) {
              targetSpeed = 0;
              braking = true;
            }
          }

          // Smooth lateral steering nudge if passing close to another collider
          if (dist < minClear + 0.38 && me.highway === other.highway) {
            targetAvoid = Math.min(0.14, (minClear + 0.38 - dist) * 0.4);
          }
        }
      }

      me.speed += (targetSpeed - me.speed) * Math.min(1, dt * 6.5);
      me.avoidOffset += (targetAvoid - me.avoidOffset) * Math.min(1, dt * 5.0);
      me.braking = braking || me.speed < me.maxSpeed * 0.55;

      const spanLen = me.highway === 'ew' ? HWY_EW_MAX_X - HWY_EW_MIN_X : HWY_NS_MAX_Z - HWY_NS_MIN_Z;
      me.t += (me.speed * dt) / spanLen;
      me.wheelSpin += me.speed * dt * 11.5;

      if (me.t >= 1) {
        // Disappear inside exit tunnel & wait naturally before next emergence
        me.respawnWait = 0.8 + ((i * 1.37 + tClock * 0.23) % 2.4);
        if (root) root.visible = false;
        continue;
      }

      const pos = getVehicleTransform(me.highway, me.dir, me.t, me.avoidOffset);
      me.x = pos.x;
      me.z = pos.z;
      me.yaw = pos.yaw;

      if (!root) continue;

      const kind = specs[i].kind;
      const moveRatio = Math.min(1, me.speed / Math.max(0.01, me.maxSpeed));
      const spiderBob =
        kind === 'spider_mech'
          ? Math.abs(Math.sin(tClock * 5.8 + i)) * 0.03 * moveRatio
          : 0;
      root.position.set(me.x, 0.244 + spiderBob, me.z);
      root.rotation.y = me.yaw;

      // Smooth fade/scale inside tunnel mouth edges so entry/exit feels seamless
      const edgeT = Math.min(me.t, 1 - me.t);
      const scaleIn = Math.min(1, edgeT / 0.055);
      root.scale.setScalar(Math.max(0.001, scaleIn));

      const body = bodyRefs.current[i];
      if (body && kind !== 'spider_mech') {
        const pitchGoal = me.braking ? 0.04 : 0;
        body.rotation.x += (pitchGoal - body.rotation.x) * Math.min(1, dt * 8);
      }

      wheelRefs.current[i]?.forEach((w) => {
        if (w) w.rotation.x = me.wheelSpin;
      });

      if (kind === 'spider_mech') {
        const stride = tClock * 5.8;
        legRefs.current[i]?.forEach((leg, lIdx) => {
          if (!leg) return;
          const side = lIdx % 2 === 0 ? 1 : -1;
          const phase = lIdx < 2 ? 0 : Math.PI;
          leg.rotation.z = side * (0.24 + Math.sin(stride + phase + lIdx * 0.5) * 0.17 * moveRatio);
          leg.rotation.y = Math.cos(stride + phase + lIdx * 0.5) * 0.18 * moveRatio;
        });
      }

      const fork = forkRefs.current[i];
      if (fork) fork.position.y = 0.09 + (0.5 + 0.5 * Math.sin(tClock * 1.6)) * 0.15;

      const uArm = armRefs.current[i];
      if (uArm) uArm.rotation.z = Math.sin(tClock * 1.4 + i) * 0.16;

      const tail = tailRefs.current[i];
      if (tail) tail.material = me.braking ? MAT.tailBrake : MAT.tailCruise;

      const beacon = beaconRefs.current[i];
      if (beacon) beacon.visible = Math.sin(tClock * 7.5 + i * 2.1) > 0;
    }
  });

  const headMat = isNight ? MAT.headlightNight : MAT.headlightDay;

  return (
    <group>
      {specs.map((spec, idx) => (
        <group
          key={`t-v-${spec.kind}-${idx}`}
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

          {spec.kind === 'utility_arm_rover' && (
            <group scale={0.85}>
              <WheelAxle z={0.22} spread={0.21} radius={0.092} wheelRef={(el) => (wheelRefs.current[idx][0] = el)} />
              <WheelAxle z={-0.2} spread={0.21} radius={0.092} wheelRef={(el) => (wheelRefs.current[idx][1] = el)} />
              <group ref={(el) => (bodyRefs.current[idx] = el)}>
                <mesh position={[0, 0.13, 0]} material={MAT.slate} castShadow>
                  <boxGeometry args={[0.37, 0.08, 0.6]} />
                </mesh>
                <mesh position={[0, 0.25, 0.08]} material={MAT.ceramic} castShadow>
                  <boxGeometry args={[0.35, 0.17, 0.32]} />
                </mesh>
                <mesh position={[0, 0.27, 0.245]} material={MAT.cyanGlass}>
                  <boxGeometry args={[0.26, 0.1, 0.02]} />
                </mesh>
                {/* Rear miniature articulated utility crane arm (from new Asset Sheet!) */}
                <group ref={(el) => (armRefs.current[idx] = el)} position={[0, 0.26, -0.18]}>
                  <mesh position={[0, 0.16, 0]} material={MAT.amber}>
                    <boxGeometry args={[0.09, 0.28, 0.09]} />
                  </mesh>
                  <mesh position={[0.1, 0.28, 0]} rotation={[0, 0, -0.9]} material={MAT.ceramic}>
                    <boxGeometry args={[0.075, 0.26, 0.075]} />
                  </mesh>
                  <mesh position={[0.22, 0.21, 0]} material={MAT.cyanGlow}>
                    <boxGeometry args={[0.07, 0.07, 0.07]} />
                  </mesh>
                </group>
                <mesh ref={(el) => (beaconRefs.current[idx] = el)} position={[0, 0.37, 0.08]} material={MAT.headlightNight}>
                  <boxGeometry args={[0.06, 0.05, 0.06]} />
                </mesh>
                <mesh position={[0, 0.14, 0.305]} material={headMat}>
                  <boxGeometry args={[0.24, 0.04, 0.02]} />
                </mesh>
                <mesh ref={(el) => (tailRefs.current[idx] = el)} position={[0, 0.14, -0.305]} material={MAT.tailCruise}>
                  <boxGeometry args={[0.22, 0.036, 0.02]} />
                </mesh>
              </group>
            </group>
          )}

          {spec.kind === 'truck6x6' && (
            <group scale={0.82}>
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
            <group scale={0.83}>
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
                <mesh position={[-0.09, 0.28, 0.16]} material={MAT.darkAlloy}>
                  <boxGeometry args={[0.04, 0.42, 0.04]} />
                </mesh>
                <mesh position={[0.09, 0.28, 0.16]} material={MAT.darkAlloy}>
                  <boxGeometry args={[0.04, 0.42, 0.04]} />
                </mesh>
                <group ref={(el) => (forkRefs.current[idx] = el)} position={[0, 0.12, 0.26]}>
                  <mesh position={[-0.07, -0.03, 0]} material={MAT.slate}>
                    <boxGeometry args={[0.035, 0.025, 0.22]} />
                  </mesh>
                  <mesh position={[0.07, -0.03, 0]} material={MAT.slate}>
                    <boxGeometry args={[0.035, 0.025, 0.22]} />
                  </mesh>
                  <mesh position={[0, 0.06, 0.02]} material={MAT.holoCube}>
                    <boxGeometry args={[0.17, 0.14, 0.16]} />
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
            <group scale={0.8}>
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

/** Varied boats entering from behind the island cliff arch & gliding smoothly down the flowing river. */
const RiverBoatTraffic: React.FC = () => {
  const b1 = useRef<THREE.Group>(null);
  const b2 = useRef<THREE.Group>(null);
  const b3 = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const updateBoat = (
      g: THREE.Group | null,
      phase: number,
      speed: number,
      laneX: number,
      dir: 1 | -1
    ) => {
      if (!g) return;
      const u = ((t * speed + phase) % 1 + 1) % 1;
      const z = dir === 1 ? -6.2 + u * 13.6 : 7.0 - u * 13.2;
      const fade = Math.min(1, Math.min(u, 1 - u) / 0.09);
      g.visible = fade > 0.02;
      g.scale.setScalar(0.84 * fade);
      g.position.set(0.85 + laneX, 0.28 + Math.sin(t * 2.6 + phase * 8) * 0.022, z);
      g.rotation.y = dir === 1 ? 0 : Math.PI;
      g.rotation.z = Math.sin(t * 2.0 + phase * 6) * 0.04;
    };

    updateBoat(b1.current, 0.1, 0.075, -0.28, 1);
    updateBoat(b2.current, 0.56, 0.062, 0.28, -1);
    updateBoat(b3.current, 0.8, 0.088, -0.28, 1);
  });

  return (
    <group>
      {/* Boat 1: Sleek Hover-Skiff */}
      <group ref={b1}>
        <mesh material={MAT.ceramic}>
          <boxGeometry args={[0.3, 0.1, 0.64]} />
        </mesh>
        <mesh position={[0, 0.08, 0.04]} material={MAT.cyanGlass}>
          <boxGeometry args={[0.18, 0.07, 0.24]} />
        </mesh>
        <mesh position={[0, -0.02, 0.32]} material={MAT.headlightNight}>
          <boxGeometry args={[0.16, 0.035, 0.03]} />
        </mesh>
        <mesh position={[0, 0.0, -0.45]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.wakeFoam}>
          <planeGeometry args={[0.24, 0.42]} />
        </mesh>
      </group>

      {/* Boat 2: Heavy Supply Cargo Barge */}
      <group ref={b2}>
        <mesh material={MAT.slate}>
          <boxGeometry args={[0.38, 0.1, 0.86]} />
        </mesh>
        <mesh position={[0, 0.12, -0.18]} material={MAT.amber}>
          <boxGeometry args={[0.28, 0.16, 0.32]} />
        </mesh>
        <mesh position={[0, 0.13, 0.22]} material={MAT.ceramic}>
          <boxGeometry args={[0.28, 0.18, 0.24]} />
        </mesh>
        <mesh position={[0, 0.15, 0.345]} material={MAT.cyanGlow}>
          <boxGeometry args={[0.2, 0.07, 0.02]} />
        </mesh>
        <mesh position={[0, 0.0, -0.58]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.wakeFoam}>
          <planeGeometry args={[0.32, 0.48]} />
        </mesh>
      </group>

      {/* Boat 3: Fast Colony Patrol Cutter */}
      <group ref={b3}>
        <mesh material={MAT.ceramic}>
          <boxGeometry args={[0.24, 0.09, 0.72]} />
        </mesh>
        <mesh position={[0, 0.07, 0.08]} material={MAT.amber}>
          <boxGeometry args={[0.18, 0.06, 0.22]} />
        </mesh>
        <mesh position={[0, 0.06, -0.36]} material={MAT.thruster}>
          <boxGeometry args={[0.14, 0.05, 0.08]} />
        </mesh>
      </group>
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
}> = ({ a, b, speed, phase, accentMat }) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const tRaw = clock.getElapsedTime();
    const t = tRaw * speed + phase;
    const raw = ((t % 2) + 2) % 2;
    const forward = raw <= 1;
    const u = forward ? raw : 2 - raw;

    const x = a[0] + (b[0] - a[0]) * u;
    const z = a[1] + (b[1] - a[1]) * u;
    const dx = forward ? b[0] - a[0] : a[0] - b[0];
    const dz = forward ? b[1] - a[1] : a[1] - b[1];

    const step = tRaw * 6.8 + phase * 4;
    g.position.set(x, 0.244 + Math.abs(Math.sin(step)) * 0.022, z);
    g.rotation.y = Math.atan2(dx, dz);

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(step) * 0.4;
      rightLegRef.current.rotation.x = -Math.sin(step) * 0.4;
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

/** Cargo Quad-Rotor Drone carrying a glowing holographic cyan module cube! */
const CargoQuadDrone: React.FC<{
  center: [number, number];
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
}> = ({ center, radius, altitude, speed, phase }) => {
  const ref = useRef<THREE.Group>(null);
  const rotorsRef = useRef<Array<THREE.Group | null>>([]);
  const podRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current) {
      const a = t * speed + phase;
      ref.current.position.set(
        center[0] + Math.cos(a) * radius,
        altitude + Math.sin(t * 2.1 + phase) * 0.12,
        center[1] + Math.sin(a) * radius
      );
      ref.current.rotation.y = -a + (speed >= 0 ? 0 : Math.PI);
      ref.current.rotation.x = 0.08;
    }
    rotorsRef.current.forEach((r, idx) => {
      if (r) r.rotation.y = t * (idx % 2 === 0 ? 18 : -18);
    });
    if (podRef.current) podRef.current.rotation.x = Math.sin(t * 2.2) * 0.09;
  });

  return (
    <group ref={ref}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.22, 0.09, 0.24]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={MAT.amber}>
        <boxGeometry args={[0.12, 0.032, 0.12]} />
      </mesh>
      <mesh ref={podRef} position={[0, -0.14, 0]} material={MAT.holoCube}>
        <boxGeometry args={[0.14, 0.14, 0.14]} />
      </mesh>
      {[
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ].map(([rx, rz], i) => (
        <group key={i} position={[rx, 0.035, rz]} ref={(el) => (rotorsRef.current[i] = el)}>
          <mesh material={MAT.cyanGlow}>
            <boxGeometry args={[0.15, 0.012, 0.026]} />
          </mesh>
          <mesh material={MAT.cyanGlow}>
            <boxGeometry args={[0.026, 0.012, 0.15]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Twin-Rotor Tilt-Wing Courier VTOL flying smoothly across the colony airspace. */
const TiltWingVTOL: React.FC = () => {
  const ref = useRef<THREE.Group>(null);
  const nacelleL = useRef<THREE.Group>(null);
  const nacelleR = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current) {
      const a = t * 0.24 + 1.8;
      const x = Math.cos(a) * 6.4;
      const z = Math.sin(a) * 5.8;
      ref.current.position.set(x, 3.65 + Math.sin(t * 1.4) * 0.16, z);
      ref.current.rotation.y = Math.atan2(-Math.sin(a) * 6.4, Math.cos(a) * 5.8);
      ref.current.rotation.z = -0.16;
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

/** Delta-Wing Interceptor Jet tracing a smooth figure-8 high overhead. */
const InterceptorJet: React.FC = () => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime() * 0.34;
    const x = Math.sin(t) * 9.4;
    const z = Math.sin(t * 2) * 5.2;
    g.position.set(x, 4.95 + Math.cos(t * 2) * 0.25, z);
    g.rotation.y = Math.atan2(Math.cos(t) * 9.4, Math.cos(t * 2) * 10.4);
    g.rotation.z = -Math.sin(t * 2) * 0.34;
  });

  return (
    <group ref={ref} scale={0.86}>
      <mesh material={MAT.ceramic}>
        <boxGeometry args={[0.18, 0.1, 0.88]} />
      </mesh>
      <mesh position={[0, 0.02, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={MAT.amber}>
        <coneGeometry args={[0.09, 0.28, 6]} />
      </mesh>
      <mesh position={[0, 0.07, 0.2]} material={MAT.cyanGlass}>
        <boxGeometry args={[0.12, 0.055, 0.24]} />
      </mesh>
      <mesh position={[0, -0.01, -0.14]} material={MAT.slate}>
        <boxGeometry args={[0.92, 0.03, 0.32]} />
      </mesh>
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

/** Heavy Orbital Transport Shuttle crossing smoothly through airspace. */
const OrbitalDropship: React.FC = () => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const u = ((t * 0.075) % 1 + 1) % 1;
    const x = -13 + u * 26;
    const z = -2.2 + Math.sin(u * Math.PI * 2) * 1.4;
    g.position.set(x, 4.35 + Math.sin(t * 1.2) * 0.18, z);
    g.rotation.y = Math.PI / 2;
    g.rotation.z = Math.cos(u * Math.PI * 2) * 0.08;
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

const CliffRadarDish: React.FC = () => {
  const dishRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.45) * 1.1;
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
}) => {
  const tex = useMemo(() => getPixelTextureSet(), []);

  // Diverse tunnel-to-tunnel fleet across BOTH crossing highways!
  const groundFleet: HighwayVehicleSpec[] = useMemo(
    () => [
      { kind: 'rover4x4', highway: 'ew', dir: 1, speed: 1.55, startT: 0.12, radius: 0.34 },
      { kind: 'utility_arm_rover', highway: 'ew', dir: 1, speed: 1.15, startT: 0.58, radius: 0.36 },
      { kind: 'truck6x6', highway: 'ew', dir: -1, speed: 1.25, startT: 0.28, radius: 0.44 },
      { kind: 'metro_tram', highway: 'ew', dir: -1, speed: 1.45, startT: 0.78, radius: 0.44 },
      { kind: 'spider_mech', highway: 'ns', dir: 1, speed: 0.95, startT: 0.2, radius: 0.32 },
      { kind: 'forklift_bot', highway: 'ns', dir: -1, speed: 1.05, startT: 0.66, radius: 0.3 },
    ],
    []
  );

  const droneCenter: [number, number] = activeBuildPos ? [activeBuildPos[0], activeBuildPos[2]] : [0.4, 1.2];
  const railColor = biome === 'volcanic' ? '#e66c28' : biome === 'crystal' ? '#a67de8' : '#38b6ff';

  return (
    <group>
      {/* Two Crossing Two-Lane Highways Entering & Exiting Rock-Cut Sci-Fi Tunnels */}
      <group position={[0, 0.23, 0]}>
        {/* East-West Highway spanning full width across river bridge */}
        <mesh position={[0.05, 0, HWY_EW_Z]} receiveShadow>
          <boxGeometry args={[HWY_EW_MAX_X - HWY_EW_MIN_X, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>
        {/* North-South Arterial Highway crossing at [3.55, 5.4] */}
        <mesh position={[HWY_NS_X, 0.002, 0.05]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <boxGeometry args={[HWY_NS_MAX_Z - HWY_NS_MIN_Z, 0.025, 0.96]} />
          <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
        </mesh>

        {/* Grounded Highway Tunnel Portals at ALL 4 edge exits */}
        <HighwayTunnelPortal pos={[HWY_EW_MIN_X + 0.1, 0, HWY_EW_Z]} rotY={Math.PI / 2} />
        <HighwayTunnelPortal pos={[HWY_EW_MAX_X - 0.1, 0, HWY_EW_Z]} rotY={-Math.PI / 2} />
        <HighwayTunnelPortal pos={[HWY_NS_X, 0, HWY_NS_MIN_Z + 0.1]} rotY={0} />
        <HighwayTunnelPortal pos={[HWY_NS_X, 0, HWY_NS_MAX_Z - 0.1]} rotY={Math.PI} />

        {/* Structural Alloy Overpass Bridge over the flowing river */}
        <group position={[0.85, 0.04, HWY_EW_Z]}>
          <mesh receiveShadow material={MAT.slate}>
            <boxGeometry args={[1.76, 0.09, 1.08]} />
          </mesh>
          <mesh position={[-0.78, -0.14, 0]} material={MAT.darkAlloy}>
            <boxGeometry args={[0.24, 0.24, 1.04]} />
          </mesh>
          <mesh position={[0.78, -0.14, 0]} material={MAT.darkAlloy}>
            <boxGeometry args={[0.24, 0.24, 1.04]} />
          </mesh>
          <mesh position={[0, 0.125, 0.51]} material={MAT.rim}>
            <boxGeometry args={[1.76, 0.04, 0.04]} />
          </mesh>
          <mesh position={[0, 0.125, -0.51]} material={MAT.rim}>
            <boxGeometry args={[1.76, 0.04, 0.04]} />
          </mesh>
          <mesh position={[0, 0.08, 0.525]}>
            <boxGeometry args={[1.56, 0.022, 0.02]} />
            <meshStandardMaterial color={railColor} emissive={railColor} emissiveIntensity={0.75} />
          </mesh>
        </group>
      </group>

      {/* Tunnel-to-Tunnel Traffic Fleet (Pairwise Colliders + Intersection Yield + Steering) */}
      <TunnelTrafficFleet specs={groundFleet} isNight={isNight} />

      {/* EVA Astronauts strolling safely along outer sidewalks */}
      {WALK_PATHS.map((w, idx) => (
        <SpaceAstronaut key={`astro-${idx}`} {...w} />
      ))}

      {/* Multiple Varied River Vessels gliding through the full flowing canal */}
      <RiverBoatTraffic />

      {/* Rich Airborne Fleet: 2 Cargo Drones carrying Holo-Cubes + Tilt-Wing VTOL + Interceptor + Transport Shuttle */}
      <CargoQuadDrone center={droneCenter} radius={activeBuildPos ? 1.55 : 3.2} altitude={2.35} speed={0.42} phase={0} />
      <CargoQuadDrone center={[1.4, 2.2]} radius={4.1} altitude={2.95} speed={-0.34} phase={2.4} />
      <TiltWingVTOL />
      <InterceptorJet />
      <OrbitalDropship />

      {/* Cliffside Rotating Telemetry Radar Dish */}
      <CliffRadarDish />
    </group>
  );
};
