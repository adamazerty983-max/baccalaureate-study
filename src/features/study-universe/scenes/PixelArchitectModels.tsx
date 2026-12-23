import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryBiome, SanctuaryElementKind } from '../sanctuaryTypes';
import { getPixelTextureSet } from './PixelTextures';

interface PixelArchitectElementProps {
  kind: SanctuaryElementKind;
  biome?: SanctuaryBiome;
  subjectColor?: string;
  progress: number;
  isBuildingNow: boolean;
  isSelected: boolean;
  isLocked: boolean;
  isNight: boolean;
  isCelebrating?: boolean;
}

const AnimatedStage: React.FC<{
  visible: boolean;
  initialSettled?: boolean;
  children: React.ReactNode;
}> = ({ visible, initialSettled = false, children }) => {
  const groupRef = useRef<THREE.Group>(null);
  const animVal = useRef(visible && initialSettled ? 1 : 0.001);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const target = visible ? 1 : 0.001;
    const speed = visible ? 7.5 : 10;
    const next = animVal.current + (target - animVal.current) * Math.min(1, 1 - Math.exp(-speed * delta));
    animVal.current = Math.abs(target - next) < 0.002 ? target : next;

    const s = Math.max(0.001, animVal.current);
    g.visible = visible || s > 0.01;
    g.scale.set(0.92 + 0.08 * s, s, 0.92 + 0.08 * s);
    g.position.y = (1 - s) * -0.06;
  });

  return (
    <group ref={groupRef} visible={visible}>
      {children}
    </group>
  );
};

/** Gentle rising pixel chimney smoke / hearth steam. */
const ChimneySmoke: React.FC<{ pos: [number, number, number]; color?: string }> = ({
  pos,
  color = '#cbd5e1',
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < g.children.length; i += 1) {
      const cycle = (t * 0.42 + i * 0.33) % 1;
      const puff = g.children[i] as THREE.Mesh;
      puff.position.set(
        Math.sin(t * 1.4 + i * 2) * 0.06 + cycle * 0.14,
        cycle * 0.72,
        Math.cos(t * 1.1 + i * 2) * 0.05
      );
      const s = 0.08 + cycle * 0.1;
      puff.scale.setScalar(cycle > 0.85 ? s * ((1 - cycle) / 0.15) : s);
    }
  });
  return (
    <group ref={ref} position={pos}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={color} transparent opacity={0.62} />
        </mesh>
      ))}
    </group>
  );
};

/** Animated fountain water jets & sparkling droplets. */
const FountainJetFX: React.FC = () => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < g.children.length; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const cycle = (t * 1.6 + i * 0.16) % 1;
      const drop = g.children[i] as THREE.Mesh;
      const r = 0.06 + cycle * 0.28;
      const y = 0.66 + Math.sin(cycle * Math.PI) * 0.34 - cycle * 0.28;
      drop.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      drop.scale.setScalar(0.065 * (1 - cycle * 0.35));
    }
  });
  return (
    <group ref={ref}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#bae6fd' : '#7dd3fc'} />
        </mesh>
      ))}
    </group>
  );
};

/** Rotating amber beacon beam for the Lighthouse. */
const RotatingBeaconBeam: React.FC<{ pos: [number, number, number] }> = ({ pos }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 1.25;
  });
  return (
    <group ref={ref} position={pos}>
      <mesh position={[0.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.32, 1.35, 6, 1, true]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.32, 1.35, 6, 1, true]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** Rotating radar ring / dome turret for Tower & Observatory. */
const RotatingTurret: React.FC<{ pos: [number, number, number]; speed?: number; children: React.ReactNode }> = ({
  pos,
  speed = 0.45,
  children,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * speed;
  });
  return (
    <group ref={ref} position={pos}>
      {children}
    </group>
  );
};

/** In-scene celebratory pixel fireworks + shockwave ring when a building finishes! */
const CompletionBurstFX: React.FC = () => {
  const particlesRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const startTimeRef = useRef<number | null>(null);

  const particles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const speed = 0.65 + (i % 4) * 0.25;
        return {
          vx: Math.cos(angle) * speed,
          vz: Math.sin(angle) * speed,
          vy: 1.15 + (i % 3) * 0.45,
          color: ['#fbbf24', '#38bdf8', '#34d399', '#f472b6', '#fef08a'][i % 5],
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    if (startTimeRef.current === null) startTimeRef.current = clock.getElapsedTime();
    const age = clock.getElapsedTime() - startTimeRef.current;
    const t = Math.min(age / 3.0, 1);

    if (particlesRef.current) {
      for (let i = 0; i < particlesRef.current.children.length; i += 1) {
        const p = particles[i];
        const m = particlesRef.current.children[i] as THREE.Mesh;
        m.position.set(
          p.vx * age * 0.9,
          0.95 + p.vy * age - 0.62 * age * age,
          p.vz * age * 0.9
        );
        m.rotation.set(age * 4, age * 3, 0);
        const s = Math.max(0.001, (1 - t) * 0.14);
        m.scale.setScalar(s);
      }
    }

    if (ringRef.current) {
      const ringScale = 0.5 + t * 2.1;
      ringRef.current.scale.set(ringScale, 1, ringScale);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - t) * 0.72);
    }

    if (lightRef.current) {
      lightRef.current.intensity = Math.max(0, (1 - t) * 4.5);
    }
  });

  return (
    <group>
      <mesh ref={ringRef} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 0.86, 16]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.72} side={THREE.DoubleSide} />
      </mesh>
      <group ref={particlesRef}>
        {particles.map((p, idx) => (
          <mesh key={idx}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
        ))}
      </group>
      <pointLight ref={lightRef} position={[0, 1.4, 0.2]} intensity={4.5} distance={6.5} color="#fde68a" />
    </group>
  );
};

/** Sci-Fi Holographic Laser Construction FX: Wireframe Blueprint Cube, Laser Ring & Floating Builder Bot. */
const ActiveConstructionFX: React.FC<{ pct: number; isNight: boolean; laserColor?: string }> = ({
  pct,
  isNight,
  laserColor = '#38bdf8',
}) => {
  const holoRingRef = useRef<THREE.Mesh>(null);
  const holoWireRef = useRef<THREE.Mesh>(null);
  const botRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Group>(null);
  const tex = useMemo(() => getPixelTextureSet(), []);

  const sparks = useMemo(
    () => [
      { x: -0.34, z: 0.28, phase: 0.0, speed: 0.72, color: laserColor },
      { x: 0.36, z: -0.22, phase: 1.4, speed: 0.6, color: '#bae6fd' },
      { x: 0.12, z: 0.38, phase: 2.7, speed: 0.85, color: '#fbbf24' },
      { x: -0.22, z: -0.32, phase: 3.9, speed: 0.68, color: laserColor },
      { x: 0.0, z: 0.05, phase: 4.8, speed: 0.9, color: laserColor },
      { x: 0.42, z: 0.26, phase: 5.5, speed: 0.62, color: '#fbbf24' },
    ],
    [laserColor]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (holoRingRef.current) {
      holoRingRef.current.position.y = 0.7 + Math.sin(t * 2.2) * 0.28;
      holoRingRef.current.rotation.z = t * 0.9;
    }
    if (holoWireRef.current) {
      holoWireRef.current.rotation.y = t * 0.22;
    }
    if (botRef.current) {
      const ang = -t * 1.45;
      botRef.current.position.set(Math.cos(ang) * 0.78, 1.08 + Math.sin(t * 3.4) * 0.1, Math.sin(ang) * 0.78);
      botRef.current.rotation.y = -ang + Math.PI * 0.5;
    }
    if (sparksRef.current) {
      const children = sparksRef.current.children;
      for (let i = 0; i < children.length; i += 1) {
        const s = sparks[i];
        const child = children[i] as THREE.Mesh;
        const cycle = (t * s.speed + s.phase) % 1;
        child.position.set(
          s.x + Math.sin(t * 2.4 + s.phase) * 0.05,
          0.25 + cycle * 1.25,
          s.z + Math.cos(t * 2.4 + s.phase) * 0.05
        );
        child.scale.setScalar(Math.max(0.01, Math.sin(cycle * Math.PI)));
      }
    }
  });

  const coreHeight = Math.max(0.08, 0.08 + pct * 0.72);

  return (
    <group>
      {/* Translucent Holographic Wireframe Projection Envelope */}
      <mesh ref={holoWireRef} position={[0, 0.68, -0.02]}>
        <boxGeometry args={[1.18, 0.96, 1.18]} />
        <meshBasicMaterial color={laserColor} wireframe transparent opacity={0.5} />
      </mesh>

      {/* Scanning Laser Ring */}
      <mesh ref={holoRingRef} position={[0, 0.7, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.56, 0.66, 8]} />
        <meshBasicMaterial color={laserColor} transparent opacity={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Corner Laser Emitters */}
      {[
        [-0.72, -0.72],
        [0.72, -0.72],
        [-0.72, 0.72],
        [0.72, 0.72],
      ].map(([ex, ez], i) => (
        <group key={`emit-${i}`} position={[ex, 0.22, ez]}>
          <mesh><boxGeometry args={[0.09, 0.24, 0.09]} /><meshLambertMaterial color="#334155" /></mesh>
          <mesh position={[0, 0.16, 0]}><boxGeometry args={[0.07, 0.08, 0.07]} /><meshBasicMaterial color={laserColor} /></mesh>
        </group>
      ))}

      {/* Rising Inner Titanium Core during early build */}
      {pct < 0.48 && (
        <mesh position={[0, 0.14 + coreHeight * 0.5, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.78, coreHeight, 0.74]} />
          <meshLambertMaterial map={tex.techWhite} color="#cbd5e1" />
        </mesh>
      )}

      {/* Orbiting Floating Helper Laser Drone */}
      <group ref={botRef}>
        <mesh castShadow><boxGeometry args={[0.2, 0.12, 0.22]} /><meshLambertMaterial color="#f8fafc" /></mesh>
        <mesh position={[0, -0.08, 0]}><boxGeometry args={[0.14, 0.04, 0.14]} /><meshBasicMaterial color={laserColor} /></mesh>
        <mesh position={[0, -0.34, 0]}><cylinderGeometry args={[0.015, 0.04, 0.48, 6]} /><meshBasicMaterial color={laserColor} transparent opacity={0.7} /></mesh>
      </group>

      {/* Plasma Welding Sparks */}
      <group ref={sparksRef}>
        {sparks.map((m, idx) => (
          <mesh key={`mote-${idx}`} position={[m.x, 0.4, m.z]}>
            <boxGeometry args={[0.055, 0.055, 0.055]} />
            <meshBasicMaterial color={m.color} />
          </mesh>
        ))}
      </group>

      <pointLight
        position={[0, 1.35, 0.25]}
        intensity={isNight ? 2.4 : 0.9}
        distance={4.2}
        color={laserColor}
      />
    </group>
  );
};

/**
 * Inspiration Sci-Fi Space Robotic Assembly Arm & Orbital Plasma Laser Crane!
 * Replaces traditional ground cranes with an articulated titanium-white & amber robotic
 * constructor arm gripping a cyan laser emitter + scanning projection beam.
 */
export const DetailedPixelCrane: React.FC<{
  isNight: boolean;
  isActive: boolean;
  laserColor?: string;
}> = ({ isNight, isActive, laserColor = '#38bdf8' }) => {
  const turretRef = useRef<THREE.Group>(null);
  const lowerArmRef = useRef<THREE.Group>(null);
  const upperArmRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const laserBeamRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => getPixelTextureSet(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (turretRef.current) {
      turretRef.current.rotation.y = isActive ? -0.68 + Math.sin(t * 0.65) * 0.34 : -0.75;
    }
    if (lowerArmRef.current) {
      lowerArmRef.current.rotation.z = isActive ? -0.26 + Math.sin(t * 0.9) * 0.08 : -0.2;
    }
    if (upperArmRef.current) {
      upperArmRef.current.rotation.z = isActive ? -0.72 + Math.cos(t * 0.95) * 0.12 : -0.82;
    }
    if (wristRef.current) {
      wristRef.current.rotation.z = isActive ? -0.5 + Math.sin(t * 1.4) * 0.15 : -0.55;
    }
    if (laserBeamRef.current) {
      laserBeamRef.current.visible = isActive;
      const pulse = 0.85 + Math.sin(t * 9) * 0.2;
      laserBeamRef.current.scale.set(pulse, 1, pulse);
    }
  });

  const whiteArmor = '#f1f5f9';
  const amberTrim = '#f59e0b';
  const darkAlloy = '#334155';

  return (
    <group position={[-0.95, 0.08, 0.88]} scale={1.15}>
      {/* Armored Octagonal Robotic Crane Pedestal */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.14, 8]} />
        <meshLambertMaterial color={darkAlloy} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.32, 0.08, 8]} />
        <meshLambertMaterial map={tex.hazardStripe} />
      </mesh>

      {/* Rotating Turret Housing with Glowing Cyan Gyro Collar */}
      <group ref={turretRef} position={[0, 0.25, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.16, 8]} />
          <meshLambertMaterial color={whiteArmor} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.04, 8]} />
          <meshBasicMaterial color={isActive ? '#38bdf8' : '#64748b'} />
        </mesh>

        {/* Heavy Lower Robotic Arm Boom */}
        <group ref={lowerArmRef} position={[0, 0.1, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.17, 0.88, 0.17]} />
            <meshLambertMaterial color={amberTrim} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.2, 0.56, 0.1]} />
            <meshLambertMaterial color={whiteArmor} />
          </mesh>
          {/* Rear Hydraulic Counterweight Pod */}
          <mesh position={[-0.14, 0.18, 0]} castShadow>
            <boxGeometry args={[0.2, 0.24, 0.22]} />
            <meshLambertMaterial color={darkAlloy} />
          </mesh>

          {/* Motorized Shoulder / Elbow Servo */}
          <group position={[0, 0.88, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.12, 0.24, 8]} />
              <meshLambertMaterial color={darkAlloy} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.26, 8]} />
              <meshBasicMaterial color={isActive ? '#38bdf8' : '#94a3b8'} />
            </mesh>

            {/* Articulated Forearm Boom reaching over the building site */}
            <group ref={upperArmRef}>
              <mesh position={[0, 0.46, 0]} castShadow>
                <boxGeometry args={[0.14, 0.92, 0.14]} />
                <meshLambertMaterial color={whiteArmor} />
              </mesh>
              <mesh position={[0, 0.46, 0]}>
                <boxGeometry args={[0.16, 0.5, 0.07]} />
                <meshLambertMaterial color={amberTrim} />
              </mesh>

              {/* Plasma Laser Emitter Head & Vertical Holographic Beam */}
              <group ref={wristRef} position={[0, 0.94, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.18, 0.16, 0.18]} />
                  <meshLambertMaterial color={darkAlloy} />
                </mesh>
                <mesh position={[0, 0.1, 0]}>
                  <boxGeometry args={[0.12, 0.1, 0.12]} />
                  <meshBasicMaterial color={isNight ? laserColor : '#0ea5e9'} />
                </mesh>
                {/* Twin Servo Claws */}
                <mesh position={[0.12, -0.04, 0.06]}><boxGeometry args={[0.12, 0.06, 0.04]} /><meshLambertMaterial color={amberTrim} /></mesh>
                <mesh position={[0.12, -0.04, -0.06]}><boxGeometry args={[0.12, 0.06, 0.04]} /><meshLambertMaterial color={amberTrim} /></mesh>
                {/* Downward Subject-Colored Laser Beam */}
                <mesh ref={laserBeamRef} position={[0.24, -0.58, 0]} rotation={[0, 0, 0.35]}>
                  <cylinderGeometry args={[0.025, 0.16, 1.15, 8]} />
                  <meshBasicMaterial color={laserColor} transparent opacity={0.58} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/** Signature unique architectural centerpiece rendered per `SanctuaryElementKind` (Stages 4–7). */
const SignatureBuildingBody: React.FC<{
  kind: SanctuaryElementKind;
  isComplete: boolean;
  isNight: boolean;
  stage: number;
  initialSettled: boolean;
}> = ({ kind, isComplete, isNight, stage, initialSettled }) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  const boatRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (boatRef.current) {
      const t = clock.getElapsedTime();
      boatRef.current.position.y = 0.26 + Math.sin(t * 2.2) * 0.025;
      boatRef.current.rotation.z = Math.sin(t * 1.4) * 0.04;
    }
  });

  const winMat = isComplete ? (
    <meshBasicMaterial map={tex.windowCyan} />
  ) : (
    <meshLambertMaterial map={tex.windowDark} />
  );

  const glowCyan = isComplete ? '#38bdf8' : '#1e293b';
  const glowAmber = isComplete ? '#fbbf24' : '#475569';
  const armorWhite = '#f1f5f9';
  const darkSlate = '#334155';
  const orangeTrim = '#f59e0b';

  switch (kind) {
    case 'reactor':
    case 'desk':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Energy Center: Glowing Plasma Core Tower + Dual Tilted Solar Arrays */}
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.42, 0.42, 8]} />
            <meshLambertMaterial map={tex.techWhite} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.22, 0.56, 8]} />
            <meshBasicMaterial color={glowCyan} />
          </mesh>
          <mesh position={[0, 1.12, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.14, 8]} />
            <meshLambertMaterial color={darkSlate} />
          </mesh>
          <mesh position={[0, 1.34, 0]}><boxGeometry args={[0.07, 0.34, 0.07]} /><meshLambertMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0, 1.54, 0]}><boxGeometry args={[0.12, 0.12, 0.12]} /><meshBasicMaterial color={glowCyan} /></mesh>
          {/* Left & Right Angled Blue Solar Panels */}
          <mesh position={[-0.56, 0.58, -0.05]} rotation={[0.42, 0.18, 0.28]} castShadow>
            <boxGeometry args={[0.44, 0.05, 0.38]} />
            <meshLambertMaterial map={tex.solarPanel} />
          </mesh>
          <mesh position={[0.56, 0.58, -0.05]} rotation={[0.42, -0.18, -0.28]} castShadow>
            <boxGeometry args={[0.44, 0.05, 0.38]} />
            <meshLambertMaterial map={tex.solarPanel} />
          </mesh>
          <mesh position={[0, 0.28, 0.42]}>{<boxGeometry args={[0.32, 0.2, 0.04]} />}{winMat}</mesh>
        </AnimatedStage>
      );

    case 'lab':
    case 'bookshelf':
    case 'greenhouse':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Research Lab: Faceted Blue Glass Geodesic Dome + White Annexes + Dish */}
          <mesh position={[0, 0.34, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.42, 1.02]} />
            <meshLambertMaterial map={tex.techWhite} />
          </mesh>
          <mesh position={[0, 0.62, -0.04]} castShadow>
            <cylinderGeometry args={[0.46, 0.52, 0.22, 8]} />
            <meshLambertMaterial color={armorWhite} />
          </mesh>
          <mesh position={[0, 0.8, -0.04]} castShadow>
            <sphereGeometry args={[0.46, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshLambertMaterial map={tex.domeGlass} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.72, -0.04]}>
            <boxGeometry args={[0.24, 0.2, 0.24]} />
            <meshBasicMaterial color={glowCyan} />
          </mesh>
          {/* Glowing Front Airlock & Side Bay Windows */}
          <mesh position={[0, 0.3, 0.48]}>{<boxGeometry args={[0.38, 0.28, 0.04]} />}{winMat}</mesh>
          <mesh position={[0.61, 0.34, -0.04]}>{<boxGeometry args={[0.04, 0.2, 0.46]} />}{winMat}</mesh>
          <mesh position={[-0.61, 0.34, -0.04]}>{<boxGeometry args={[0.04, 0.2, 0.46]} />}{winMat}</mesh>
          {/* Rooftop Science Dish & Beacon */}
          <mesh position={[0.42, 0.68, -0.34]}><boxGeometry args={[0.08, 0.28, 0.08]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0.42, 0.84, -0.34]} rotation={[0.45, -0.4, 0]}><cylinderGeometry args={[0.2, 0.06, 0.1, 8]} /><meshLambertMaterial color={armorWhite} /></mesh>
          <mesh position={[-0.44, 0.72, -0.34]}><boxGeometry args={[0.08, 0.36, 0.08]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[-0.44, 0.94, -0.34]}><boxGeometry args={[0.12, 0.12, 0.12]} /><meshBasicMaterial color={glowAmber} /></mesh>
        </AnimatedStage>
      );

    case 'habitat':
    case 'cabin':
    case 'lodge':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Multi-Tier Sci-Fi Crew Habitat Module with Cyan Windows & Mini Dome */}
          <mesh position={[0, 0.42, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.56, 0.98]} />
            <meshLambertMaterial map={tex.techWhite} />
          </mesh>
          {/* Amber Structural Ribs */}
          <mesh position={[-0.6, 0.44, 0.46]} castShadow><boxGeometry args={[0.12, 0.56, 0.12]} /><meshLambertMaterial color={orangeTrim} /></mesh>
          <mesh position={[0.6, 0.44, 0.46]} castShadow><boxGeometry args={[0.12, 0.56, 0.12]} /><meshLambertMaterial color={orangeTrim} /></mesh>
          {/* Panoramic Windows & Illuminated Airlock */}
          <mesh position={[0, 0.34, 0.46]}>{<boxGeometry args={[0.32, 0.36, 0.04]} />}{winMat}</mesh>
          <mesh position={[-0.36, 0.46, 0.46]}>{<boxGeometry args={[0.22, 0.18, 0.04]} />}{winMat}</mesh>
          <mesh position={[0.36, 0.46, 0.46]}>{<boxGeometry args={[0.22, 0.18, 0.04]} />}{winMat}</mesh>
          <mesh position={[0.62, 0.44, -0.04]}>{<boxGeometry args={[0.04, 0.22, 0.46]} />}{winMat}</mesh>
          {/* Upper Habitat Deck + Mini Observation Dome */}
          <mesh position={[0, 0.78, -0.08]} castShadow><boxGeometry args={[0.92, 0.18, 0.76]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[-0.14, 0.96, -0.08]} castShadow>
            <sphereGeometry args={[0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshLambertMaterial map={tex.domeGlass} />
          </mesh>
          <mesh position={[0.34, 1.05, -0.2]}><boxGeometry args={[0.06, 0.42, 0.06]} /><meshLambertMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0.34, 1.3, -0.2]}><boxGeometry args={[0.11, 0.11, 0.11]} /><meshBasicMaterial color={glowCyan} /></mesh>
        </AnimatedStage>
      );

    case 'spaceport':
    case 'boat':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Spaceport Hangar Bay with Parked Shuttle Craft */}
          <mesh position={[0, 0.2, 0.48]} receiveShadow><boxGeometry args={[1.38, 0.08, 0.54]} /><meshLambertMaterial map={tex.padDeck} /></mesh>
          <mesh position={[-0.5, 0.46, -0.16]} castShadow><boxGeometry args={[0.24, 0.56, 0.86]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0.5, 0.46, -0.16]} castShadow><boxGeometry args={[0.24, 0.56, 0.86]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0, 0.74, -0.16]} castShadow><boxGeometry args={[1.28, 0.16, 0.9]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0, 0.84, -0.16]}><boxGeometry args={[0.88, 0.08, 0.52]} /><meshLambertMaterial color={orangeTrim} /></mesh>
          {/* Hangar Interior Dark Floor + Glowing Cyan Bay Strips */}
          <mesh position={[0, 0.18, -0.16]}><boxGeometry args={[0.76, 0.08, 0.8]} /><meshLambertMaterial color="#1e293b" /></mesh>
          <mesh position={[-0.36, 0.48, 0.26]}><boxGeometry args={[0.06, 0.42, 0.06]} /><meshBasicMaterial color={glowCyan} /></mesh>
          <mesh position={[0.36, 0.48, 0.26]}><boxGeometry args={[0.06, 0.42, 0.06]} /><meshBasicMaterial color={glowCyan} /></mesh>
          {/* Parked Sleek Colony Shuttle Inside Bay */}
          <group ref={boatRef} position={[0, 0.34, 0.14]}>
            <mesh castShadow><boxGeometry args={[0.34, 0.16, 0.74]} /><meshLambertMaterial color={armorWhite} /></mesh>
            <mesh position={[0, 0.02, 0.08]} castShadow><boxGeometry args={[0.68, 0.06, 0.28]} /><meshLambertMaterial color="#94a3b8" /></mesh>
            <mesh position={[0, 0.1, 0.18]}><boxGeometry args={[0.2, 0.1, 0.24]} /><meshBasicMaterial color="#38bdf8" /></mesh>
            <mesh position={[0, 0.04, -0.38]}><boxGeometry args={[0.22, 0.08, 0.06]} /><meshBasicMaterial color={glowCyan} /></mesh>
          </group>
        </AnimatedStage>
      );

    case 'comms':
    case 'bench':
    case 'observatory':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Communications Center & Star Observatory with Sweeping Parabolic Dish */}
          <mesh position={[0, 0.38, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.14, 0.5, 0.94]} />
            <meshLambertMaterial map={tex.techWhite} />
          </mesh>
          <mesh position={[0, 0.34, 0.45]}>{<boxGeometry args={[0.66, 0.24, 0.04]} />}{winMat}</mesh>
          <RotatingTurret pos={[0, 0.68, -0.06]} speed={kind === 'observatory' ? 0.3 : 0.48}>
            {kind === 'observatory' ? (
              <group>
                <mesh castShadow><sphereGeometry args={[0.46, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52]} /><meshLambertMaterial map={tex.domeGlass} /></mesh>
                <mesh position={[0, 0.26, 0.32]} rotation={[0.55, 0, 0]} castShadow><boxGeometry args={[0.18, 0.18, 0.56]} /><meshLambertMaterial color={armorWhite} /></mesh>
                <mesh position={[0, 0.4, 0.56]}><boxGeometry args={[0.14, 0.14, 0.07]} /><meshBasicMaterial color={glowCyan} /></mesh>
              </group>
            ) : (
              <group>
                <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.18, 0.24, 0.22, 8]} /><meshLambertMaterial color={darkSlate} /></mesh>
                <group position={[0, 0.34, 0]} rotation={[0.55, 0, 0]}>
                  <mesh castShadow><cylinderGeometry args={[0.42, 0.1, 0.16, 10]} /><meshLambertMaterial color={armorWhite} /></mesh>
                  <mesh position={[0, 0.18, 0]}><boxGeometry args={[0.05, 0.26, 0.05]} /><meshLambertMaterial color={orangeTrim} /></mesh>
                  <mesh position={[0, 0.32, 0]}><boxGeometry args={[0.11, 0.11, 0.11]} /><meshBasicMaterial color={glowCyan} /></mesh>
                </group>
              </group>
            )}
          </RotatingTurret>
          <mesh position={[0.54, 0.72, -0.34]}><boxGeometry args={[0.06, 0.5, 0.06]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0.54, 1.0, -0.34]}><boxGeometry args={[0.1, 0.1, 0.1]} /><meshBasicMaterial color={glowAmber} /></mesh>
        </AnimatedStage>
      );

    case 'factory':
    case 'cafe':
    case 'hearth':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Industrial Matter Fabricator / Refinery with Twin Smokeless Ion Stacks */}
          <mesh position={[0, 0.44, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.58, 0.96]} />
            <meshLambertMaterial map={tex.techWhite} />
          </mesh>
          <mesh position={[-0.58, 0.44, -0.06]} castShadow><boxGeometry args={[0.14, 0.44, 0.72]} /><meshLambertMaterial color={orangeTrim} /></mesh>
          <mesh position={[0, 0.34, 0.44]}>{<boxGeometry args={[0.58, 0.3, 0.04]} />}{winMat}</mesh>
          {/* Twin Industrial Ion Stacks */}
          {[-0.24, 0.2].map((sx, idx) => (
            <group key={idx} position={[sx, 0.96, -0.22]}>
              <mesh castShadow><cylinderGeometry args={[0.12, 0.14, 0.56, 8]} /><meshLambertMaterial color={darkSlate} /></mesh>
              <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.13, 0.13, 0.09, 8]} /><meshLambertMaterial color={orangeTrim} /></mesh>
              {isComplete && <ChimneySmoke pos={[0, 0.32, 0]} color="#bae6fd" />}
            </group>
          ))}
          <mesh position={[0.42, 0.8, 0.16]} castShadow><boxGeometry args={[0.26, 0.16, 0.26]} /><meshLambertMaterial color={darkSlate} /></mesh>
        </AnimatedStage>
      );

    case 'defense':
    case 'lighthouse':
    case 'tower':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Iconic Coral-Red & Bright-White Striped Beacon Lighthouse (Direct nod to uploaded reference!) */}
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow><cylinderGeometry args={[0.52, 0.6, 0.26, 8]} /><meshLambertMaterial color="#f8fafc" /></mesh>
          <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.44, 0.52, 0.26, 8]} /><meshLambertMaterial color="#f25c54" /></mesh>
          <mesh position={[0, 0.76, 0]} castShadow><cylinderGeometry args={[0.38, 0.44, 0.26, 8]} /><meshLambertMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 1.02, 0]} castShadow><cylinderGeometry args={[0.33, 0.38, 0.26, 8]} /><meshLambertMaterial color="#f25c54" /></mesh>
          <mesh position={[0, 1.28, 0]} castShadow><cylinderGeometry args={[0.3, 0.33, 0.24, 8]} /><meshLambertMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 1.48, 0]} castShadow><cylinderGeometry args={[0.34, 0.34, 0.08, 8]} /><meshLambertMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0, 1.66, 0]}><cylinderGeometry args={[0.24, 0.26, 0.28, 8]} /><meshBasicMaterial color={isComplete ? '#fde047' : glowCyan} /></mesh>
          <mesh position={[0, 1.88, 0]} castShadow><coneGeometry args={[0.32, 0.26, 8]} /><meshLambertMaterial color="#f25c54" /></mesh>
          <mesh position={[0, 2.04, 0]}><boxGeometry args={[0.1, 0.12, 0.1]} /><meshBasicMaterial color={glowAmber} /></mesh>
          {isComplete && <RotatingBeaconBeam pos={[0, 1.66, 0]} />}
        </AnimatedStage>
      );

    case 'rocket':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Heavy Orbital Rocket & Steel Launch Gantry */}
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow><boxGeometry args={[1.3, 0.14, 1.22]} /><meshLambertMaterial map={tex.padDeck} /></mesh>
          <mesh position={[0.08, 0.28, 0.04]}><cylinderGeometry args={[0.34, 0.38, 0.06, 8]} /><meshBasicMaterial color={glowCyan} /></mesh>
          {/* Steel Launch Gantry Tower */}
          <mesh position={[-0.36, 0.96, -0.26]} castShadow><boxGeometry args={[0.18, 1.44, 0.18]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[-0.14, 1.18, -0.14]}><boxGeometry args={[0.34, 0.08, 0.08]} /><meshLambertMaterial color={orangeTrim} /></mesh>
          {/* Rocket Fuselage (White + Orange Nose + Boosters) */}
          <group position={[0.08, 0.96, 0.04]}>
            <mesh castShadow><cylinderGeometry args={[0.2, 0.24, 1.18, 8]} /><meshLambertMaterial color={armorWhite} /></mesh>
            <mesh position={[0, 0.28, 0]}><cylinderGeometry args={[0.21, 0.21, 0.18, 8]} /><meshLambertMaterial color={orangeTrim} /></mesh>
            <mesh position={[0, 0.74, 0]} castShadow><coneGeometry args={[0.2, 0.36, 8]} /><meshLambertMaterial color={orangeTrim} /></mesh>
            {[-0.24, 0.24].map((bx, i) => (
              <mesh key={i} position={[bx, -0.28, 0]} castShadow><cylinderGeometry args={[0.09, 0.1, 0.62, 6]} /><meshLambertMaterial color={armorWhite} /></mesh>
            ))}
          </group>
        </AnimatedStage>
      );

    case 'holo_hub':
    case 'fountain':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Advanced Holo-Globe Nexus with Spinning Cyan Wireframe Planet */}
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow><cylinderGeometry args={[0.64, 0.7, 0.22, 8]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.44, 0.54, 0.16, 8]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.32, 0.32, 0.04, 8]} /><meshBasicMaterial color={glowCyan} /></mesh>
          {isComplete && (
            <RotatingTurret pos={[0, 0.96, 0]} speed={0.75}>
              <mesh><icosahedronGeometry args={[0.28, 1]} /><meshBasicMaterial color="#38bdf8" wireframe /></mesh>
              <mesh rotation={[1.2, 0.2, 0]}><ringGeometry args={[0.36, 0.42, 12]} /><meshBasicMaterial color="#bae6fd" side={THREE.DoubleSide} /></mesh>
            </RotatingTurret>
          )}
        </AnimatedStage>
      );

    case 'crystal_extractor':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Crystal Harvester with Luminous Purple/Cyan Crystal Spires + Laser Drill */}
          <mesh position={[0, 0.28, -0.06]} castShadow receiveShadow><boxGeometry args={[1.14, 0.36, 0.94]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          {[-0.28, 0.04, 0.32].map((cx, i) => (
            <mesh key={i} position={[cx, 0.72 + (i % 2) * 0.14, 0.04 - i * 0.1]} castShadow>
              <octahedronGeometry args={[0.2, 0]} />
              <meshBasicMaterial color={i === 1 ? '#38bdf8' : '#a855f7'} />
            </mesh>
          ))}
          <mesh position={[0, 0.34, 0.44]}>{<boxGeometry args={[0.42, 0.22, 0.04]} />}{winMat}</mesh>
        </AnimatedStage>
      );

    case 'garden':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Terraformed Solar Array Park with Clean Green Trees & Panels */}
          <mesh position={[-0.22, 0.46, 0.14]} rotation={[0.42, 0, 0]} castShadow><boxGeometry args={[0.62, 0.05, 0.42]} /><meshLambertMaterial map={tex.solarPanel} /></mesh>
          <mesh position={[-0.22, 0.28, 0.18]}><boxGeometry args={[0.12, 0.24, 0.12]} /><meshLambertMaterial color={darkSlate} /></mesh>
          {[
            { x: 0.38, z: -0.24, h: 0.88, top: '#4ade80' },
            { x: -0.34, z: -0.28, h: 0.76, top: '#22c55e' },
          ].map((tr, i) => (
            <group key={i} position={[tr.x, 0.14, tr.z]}>
              <mesh position={[0, tr.h * 0.25, 0]} castShadow><boxGeometry args={[0.12, tr.h * 0.5, 0.12]} /><meshLambertMaterial map={tex.woodPlank} /></mesh>
              <mesh position={[0, tr.h * 0.65, 0]} castShadow><boxGeometry args={[0.42, 0.38, 0.42]} /><meshLambertMaterial color={tr.top} /></mesh>
            </group>
          ))}
          <mesh position={[0.38, 0.44, 0.26]}><boxGeometry args={[0.08, 0.56, 0.08]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0.38, 0.76, 0.26]}><boxGeometry args={[0.14, 0.14, 0.14]} /><meshBasicMaterial color={glowCyan} /></mesh>
        </AnimatedStage>
      );

    case 'bridge':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Sci-Fi Armored Alloy Crossing Span over Glowing Energy Channel */}
          <mesh position={[0, 0.14, 0]}><boxGeometry args={[1.4, 0.08, 0.96]} /><meshLambertMaterial map={tex.water} /></mesh>
          <mesh position={[0, 0.34, 0]} castShadow><boxGeometry args={[1.34, 0.14, 0.76]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          {[-0.36, 0.36].map((rz, i) => (
            <group key={i} position={[0, 0.56, rz]}>
              <mesh><boxGeometry args={[1.28, 0.06, 0.06]} /><meshLambertMaterial color={orangeTrim} /></mesh>
              <mesh position={[-0.56, 0.08, 0]}><boxGeometry args={[0.1, 0.16, 0.1]} /><meshBasicMaterial color={glowCyan} /></mesh>
              <mesh position={[0.56, 0.08, 0]}><boxGeometry args={[0.1, 0.16, 0.1]} /><meshBasicMaterial color={glowCyan} /></mesh>
            </group>
          ))}
        </AnimatedStage>
      );

    case 'library':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Grand Knowledge Archive Citadel with Dual Stepped Wing + Glass Dome */}
          <mesh position={[0, 0.48, -0.04]} castShadow receiveShadow><boxGeometry args={[1.28, 0.64, 0.98]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0, 0.36, 0.47]}>{<boxGeometry args={[0.42, 0.4, 0.04]} />}{winMat}</mesh>
          <mesh position={[-0.4, 0.48, 0.47]}>{<boxGeometry args={[0.2, 0.24, 0.04]} />}{winMat}</mesh>
          <mesh position={[0.4, 0.48, 0.47]}>{<boxGeometry args={[0.2, 0.24, 0.04]} />}{winMat}</mesh>
          <mesh position={[0, 0.88, -0.06]} castShadow><boxGeometry args={[1.34, 0.16, 1.04]} /><meshLambertMaterial color={darkSlate} /></mesh>
          <mesh position={[0, 1.08, -0.1]} castShadow>
            <sphereGeometry args={[0.4, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshLambertMaterial map={tex.domeGlass} />
          </mesh>
        </AnimatedStage>
      );

    case 'train':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Streamlined Colony Maglev Monorail Train on Cyan Energy Rail */}
          <mesh position={[0, 0.14, 0]}><boxGeometry args={[1.48, 0.08, 0.56]} /><meshLambertMaterial color="#1e293b" /></mesh>
          <mesh position={[0, 0.19, -0.18]}><boxGeometry args={[1.46, 0.04, 0.06]} /><meshBasicMaterial color="#38bdf8" /></mesh>
          <mesh position={[0, 0.19, 0.18]}><boxGeometry args={[1.46, 0.04, 0.06]} /><meshBasicMaterial color="#38bdf8" /></mesh>
          <mesh position={[0, 0.46, 0]} castShadow><boxGeometry args={[1.34, 0.46, 0.56]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.38, 0.09, 0.6]} /><meshLambertMaterial color="#2563eb" /></mesh>
          {[-0.4, 0, 0.4].map((wx, i) => (
            <mesh key={i} position={[wx, 0.48, 0.29]}>{<boxGeometry args={[0.24, 0.2, 0.03]} />}{winMat}</mesh>
          ))}
          <mesh position={[0.68, 0.4, 0]}><boxGeometry args={[0.04, 0.14, 0.3]} /><meshBasicMaterial color="#38bdf8" /></mesh>
        </AnimatedStage>
      );

    case 'platform':
    case 'boardwalk':
    default:
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Inspiration Landing Pad Terminal with Glowing X/H Trim & Control Kiosk */}
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow><boxGeometry args={[1.38, 0.14, 1.32]} /><meshLambertMaterial map={tex.padDeck} /></mesh>
          <mesh position={[0, 0.48, -0.46]} castShadow><boxGeometry args={[1.08, 0.42, 0.32]} /><meshLambertMaterial map={tex.techWhite} /></mesh>
          <mesh position={[0, 0.5, -0.29]}>{<boxGeometry args={[0.56, 0.18, 0.03]} />}{winMat}</mesh>
          {[-0.58, 0.58].map((bx, i) => (
            <group key={i} position={[bx, 0.46, 0.48]}>
              <mesh><boxGeometry args={[0.1, 0.4, 0.1]} /><meshLambertMaterial color={darkSlate} /></mesh>
              <mesh position={[0, 0.24, 0]}><boxGeometry args={[0.12, 0.1, 0.12]} /><meshBasicMaterial color={glowCyan} /></mesh>
            </group>
          ))}
        </AnimatedStage>
      );
  }
};

export const PixelArchitectElement: React.FC<PixelArchitectElementProps> = ({
  kind,
  biome = 'lush',
  subjectColor = '#38bdf8',
  progress,
  isBuildingNow,
  isSelected,
  isLocked,
  isNight,
  isCelebrating = false,
}) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  const biomeTex =
    biome === 'desert'
      ? tex.desertDeck
      : biome === 'snow'
        ? tex.snowDeck
        : biome === 'volcanic'
          ? tex.volcanicDeck
          : biome === 'crystal'
            ? tex.crystalDeck
            : tex.grassDeck;
  const pct = Math.min(1, Math.max(0, progress));
  const initialCompleteRef = useRef(pct >= 0.96);

  const stage = pct >= 0.96
    ? 7
    : pct >= 0.80
      ? 6
      : pct >= 0.64
        ? 5
        : pct >= 0.48
          ? 4
          : pct >= 0.32
            ? 3
            : pct >= 0.16
              ? 2
              : pct > 0 || isBuildingNow
                ? 1
                : 0;

  const isComplete = stage >= 7;

  if (isLocked) {
    return (
      <group>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[1.65, 0.06, 1.65]} />
          <meshLambertMaterial
            map={biomeTex}
            color={isNight ? '#475569' : '#94a3b8'}
            transparent
            opacity={0.55}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group scale={1.14}>
      {/* Stage 0: Crisp Recessed Plot Tile Pad with Clear Contrast */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[1.76, 0.06, 1.76]} />
        <meshLambertMaterial map={biomeTex} />
      </mesh>
      <mesh position={[0, 0.062, 0]} receiveShadow>
        <boxGeometry args={[1.5, 0.015, 1.5]} />
        <meshLambertMaterial map={isNight ? tex.padDeck : tex.sandPath} color={isNight ? '#64748b' : '#ffffff'} />
      </mesh>

      {stage === 0 && (
        <group>
          {[
            [-0.7, 0.09, -0.7],
            [0.7, 0.09, -0.7],
            [-0.7, 0.09, 0.7],
            [0.7, 0.09, 0.7],
          ].map((pos, i) => (
            <mesh key={`mk-${i}`} position={pos as [number, number, number]}>
              <boxGeometry args={[0.09, 0.05, 0.09]} />
              <meshLambertMaterial color={isSelected ? '#6366f1' : '#f59e0b'} />
            </mesh>
          ))}
        </group>
      )}

      {(isSelected || isBuildingNow) && (
        <mesh position={[0, 0.068, 0]}>
          <boxGeometry args={[1.84, 0.018, 1.84]} />
          <meshBasicMaterial color={isBuildingNow ? '#f59e0b' : '#6366f1'} />
        </mesh>
      )}

      {/* Stage 1: Bordered Pad Deck, Front Stairs & Corner Bollards */}
      <AnimatedStage visible={stage >= 1} initialSettled={initialCompleteRef.current}>
        <mesh position={[0, 0.095, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.56, 0.08, 1.56]} />
          <meshLambertMaterial map={tex.padDeck} />
        </mesh>
        <mesh position={[0, 0.075, 0.84]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.05, 0.16]} />
          <meshLambertMaterial color="#94a3b8" />
        </mesh>
        <mesh position={[0, 0.115, 0.77]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.05, 0.12]} />
          <meshLambertMaterial color="#cbd5e1" />
        </mesh>
        {[
          [-0.72, 0.175, 0.72],
          [0.72, 0.175, 0.72],
          [-0.72, 0.175, -0.72],
          [0.72, 0.175, -0.72],
        ].map((pos, i) => (
          <mesh key={`bol-${i}`} position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.08, 0.1, 0.08]} />
            <meshLambertMaterial color={isBuildingNow ? '#f59e0b' : '#64748b'} />
          </mesh>
        ))}
      </AnimatedStage>

      {/* Stage 2: Perimeter Utility Crates & Low Base Wings (only before full unique body overrides) */}
      <AnimatedStage visible={stage >= 2 && stage < 4} initialSettled={initialCompleteRef.current}>
        <mesh position={[-0.5, 0.24, -0.1]} castShadow receiveShadow><boxGeometry args={[0.44, 0.22, 0.88]} /><meshLambertMaterial map={tex.wallPanel} /></mesh>
        <mesh position={[0.5, 0.24, -0.1]} castShadow receiveShadow><boxGeometry args={[0.44, 0.22, 0.88]} /><meshLambertMaterial map={tex.wallPanel} /></mesh>
        <mesh position={[0.54, 0.19, 0.52]} castShadow><boxGeometry args={[0.18, 0.14, 0.18]} /><meshLambertMaterial map={tex.woodPlank} /></mesh>
      </AnimatedStage>

      {/* Stage 3: Structural Framing Pillars before Main Architecture Rises */}
      <AnimatedStage visible={stage >= 3 && stage < 4} initialSettled={initialCompleteRef.current}>
        {[
          [-0.64, 0.42, -0.62],
          [0.64, 0.42, -0.62],
          [-0.64, 0.42, 0.48],
          [0.64, 0.42, 0.48],
        ].map((pos, i) => (
          <mesh key={`pil-${i}`} position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.1, 0.58, 0.1]} />
            <meshLambertMaterial color="#64748b" />
          </mesh>
        ))}
        <mesh position={[0, 0.54, 0.52]} castShadow><boxGeometry args={[0.64, 0.12, 0.2]} /><meshLambertMaterial color="#475569" /></mesh>
      </AnimatedStage>

      {/* Stage 4–7: Signature Unique Architectural Body per Kind */}
      <SignatureBuildingBody
        kind={kind}
        isComplete={isComplete}
        isNight={isNight}
        stage={stage}
        initialSettled={initialCompleteRef.current}
      />

      {/* Stage 5: Perimeter Details & Ground Service Crate */}
      <AnimatedStage visible={stage >= 5} initialSettled={initialCompleteRef.current}>
        <mesh position={[0.6, 0.2, 0.58]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.18]} />
          <meshLambertMaterial map={tex.woodPlank} />
        </mesh>
        <mesh position={[-0.62, 0.19, 0.6]} castShadow>
          <boxGeometry args={[0.16, 0.12, 0.16]} />
          <meshLambertMaterial map={tex.hazardStripe} />
        </mesh>
      </AnimatedStage>

      {/* Stage 6: Powered Accent Beacons & Perimeter Lights */}
      <AnimatedStage visible={stage >= 6} initialSettled={initialCompleteRef.current}>
        {[
          [-0.68, 0.28, -0.68],
          [0.68, 0.28, -0.68],
          [-0.68, 0.28, 0.68],
          [0.68, 0.28, 0.68],
        ].map((pos, i) => (
          <mesh key={`lamp-${i}`} position={pos as [number, number, number]}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshBasicMaterial color={isComplete ? '#fbbf24' : '#38bdf8'} />
          </mesh>
        ))}
      </AnimatedStage>

      {/* Stage 7 (Complete): Warm Amber Interior Glow Spill */}
      {isComplete && (
        <pointLight
          position={[0, 0.58, 0.72]}
          intensity={isNight ? 2.2 : 0.8}
          distance={3.8}
          color="#fbbf24"
        />
      )}

      {/* In-Scene Completion Fireworks Burst FX */}
      {isCelebrating && <CompletionBurstFX />}

      {/* Active Construction Holographic Laser & Robotic Space Crane */}
      {isBuildingNow && !isComplete && (
        <ActiveConstructionFX pct={pct} isNight={isNight} laserColor={subjectColor} />
      )}

      {(isBuildingNow || (stage >= 1 && !isComplete)) && (
        <DetailedPixelCrane isNight={isNight} isActive={isBuildingNow} laserColor={subjectColor} />
      )}
    </group>
  );
};
