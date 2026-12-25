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

// Crisp ceramic-white, slate-alloy, warm-amber & electric-cyan palette matching the new asset sheets
const CERAMIC = '#e0e7f0';
const CERAMIC_ALT = '#b4c2d4';
const SLATE = '#334254';
const DARK_ALLOY = '#1a222d';
const AMBER = '#eb9d34';
const AMBER_GLOW = '#ffc04d';
const CYAN_GLOW = '#38b6ff';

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
    const speed = visible ? 7.0 : 10.0;
    const next = animVal.current + (target - animVal.current) * Math.min(1, 1 - Math.exp(-speed * delta));
    animVal.current = Math.abs(target - next) < 0.002 ? target : next;

    const s = Math.max(0.001, animVal.current);
    g.visible = visible || s > 0.01;
    g.scale.set(0.94 + 0.06 * s, s, 0.94 + 0.06 * s);
    g.position.y = (1 - s) * -0.05;
  });

  return (
    <group ref={groupRef} visible={visible}>
      {children}
    </group>
  );
};

/** Subtle rising steam / exhaust puff for completed industrial fabricator stacks. */
const VentVapor: React.FC<{ pos: [number, number, number]; color?: string }> = ({
  pos,
  color = '#b8c8d9',
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < g.children.length; i += 1) {
      const cycle = (t * 0.35 + i * 0.33) % 1;
      const puff = g.children[i] as THREE.Mesh;
      puff.position.set(
        Math.sin(t * 1.1 + i * 2) * 0.04 + cycle * 0.12,
        cycle * 0.62,
        Math.cos(t * 0.9 + i * 2) * 0.04
      );
      const s = 0.065 + cycle * 0.09;
      puff.scale.setScalar(cycle > 0.85 ? s * ((1 - cycle) / 0.15) : s);
    }
  });
  return (
    <group ref={ref} position={pos}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={color} transparent opacity={0.36} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/** Volumetric Fresnel-style GLSL lighthouse beam with soft axial/edge falloff & rotating lens ring. */
const RotatingBeaconBeam: React.FC<{ pos: [number, number, number]; color: string }> = ({ pos, color }) => {
  const ref = useRef<THREE.Group>(null);
  const beamMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          // Axial fade from bright lantern source (vUv.y == 1) smoothly to zero at far edge (vUv.y == 0)
          float axial = pow(clamp(vUv.y, 0.0, 1.0), 1.65);
          // Soft edge roll-off via Fresnel dot product so beam never looks like a flat triangle
          vec3 v = normalize(vViewPos);
          float rim = pow(abs(dot(normalize(vNormal), v)), 1.35);
          float alpha = axial * rim * 0.42;
          gl_FragColor = vec4(uColor * (1.2 + axial * 0.8), alpha);
        }
      `,
    });
  }, [color]);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.72;
  });

  return (
    <group ref={ref} position={pos}>
      {/* Dual sweeping volumetric light cones */}
      <mesh position={[1.15, -0.08, 0]} rotation={[0, 0, Math.PI / 2 - 0.07]} material={beamMat}>
        <coneGeometry args={[0.48, 2.25, 16, 1, true]} />
      </mesh>
      <mesh position={[-1.15, -0.08, 0]} rotation={[0, 0, -Math.PI / 2 + 0.07]} material={beamMat}>
        <coneGeometry args={[0.48, 2.25, 16, 1, true]} />
      </mesh>
      {/* Internal rotating Fresnel lens ring */}
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[0.24, 0.025, 6, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} />
      </mesh>
    </group>
  );
};

const RotatingTurret: React.FC<{
  pos: [number, number, number];
  speed?: number;
  active?: boolean;
  children: React.ReactNode;
}> = ({ pos, speed = 0.35, active = true, children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current && active) ref.current.rotation.y = clock.getElapsedTime() * speed;
  });
  return (
    <group ref={ref} position={pos}>
      {children}
    </group>
  );
};

/** Recessed framed airlock doorway + threshold steps. */
const AirlockPortal: React.FC<{
  pos: [number, number, number];
  isComplete: boolean;
  rotY?: number;
}> = ({ pos, isComplete, rotY = 0 }) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Outer beveled frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.38, 0.14]} />
        <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
      </mesh>
      {/* Recessed dark threshold / glowing interior */}
      <mesh position={[0, -0.02, 0.055]}>
        <boxGeometry args={[0.26, 0.28, 0.05]} />
        <meshStandardMaterial
          map={isComplete ? tex.windowGlow : tex.windowDark}
          emissive={isComplete ? AMBER_GLOW : '#000000'}
          emissiveIntensity={isComplete ? 0.55 : 0}
          roughness={0.3}
        />
      </mesh>
      {/* Overhead amber safety lintel */}
      <mesh position={[0, 0.15, 0.075]}>
        <boxGeometry args={[0.28, 0.035, 0.03]} />
        <meshStandardMaterial
          color={AMBER}
          emissive={isComplete ? AMBER_GLOW : '#000000'}
          emissiveIntensity={isComplete ? 0.45 : 0}
        />
      </mesh>
      {/* Access threshold step */}
      <mesh position={[0, -0.2, 0.14]} receiveShadow>
        <boxGeometry args={[0.44, 0.04, 0.16]} />
        <meshStandardMaterial color={CERAMIC_ALT} roughness={0.65} metalness={0.25} />
      </mesh>
    </group>
  );
};

/** Angled braced solar panel wing mounted on steel struts. */
const SolarWing: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  tilt?: number;
}> = ({ pos, rotY = 0, tilt = 0.48 }) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Vertical steel support strut */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 0.36, 6]} />
        <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.72} />
      </mesh>
      {/* Tilted frame & photovoltaic cells */}
      <group position={[0, 0.36, 0]} rotation={[tilt, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.035, 0.36]} />
          <meshStandardMaterial color={SLATE} roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.42, 0.015, 0.32]} />
          <meshStandardMaterial
            map={tex.solarPanel}
            roughness={0.24}
            metalness={0.48}
          />
        </mesh>
      </group>
    </group>
  );
};

/** Ribbed geodesic dome assembly with structural meridian arches. */
const GeodesicDome: React.FC<{
  pos: [number, number, number];
  radius: number;
  isComplete: boolean;
}> = ({ pos, radius, isComplete }) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  return (
    <group position={pos}>
      {/* Base collar ring */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.03, radius * 1.08, 0.1, 12]} />
        <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.65} />
      </mesh>
      {/* Translucent glazing dome */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <sphereGeometry args={[radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial
          map={tex.domeGlass}
          color="#6cb3d9"
          emissive={isComplete ? '#1a5a7a' : '#000000'}
          emissiveIntensity={isComplete ? 0.35 : 0}
          roughness={0.22}
          metalness={0.35}
          transparent
          opacity={0.86}
        />
      </mesh>
      {/* Structural meridian ribs */}
      {[0, Math.PI / 3, (Math.PI * 2) / 3].map((ang, i) => (
        <mesh key={i} position={[0, 0.07, 0]} rotation={[0, ang, 0]}>
          <torusGeometry args={[radius * 1.01, 0.018, 4, 16, Math.PI]} />
          <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.55} />
        </mesh>
      ))}
      {/* Warm inner research core visible through glass */}
      <mesh position={[0, radius * 0.36, 0]}>
        <octahedronGeometry args={[radius * 0.32, 0]} />
        <meshStandardMaterial
          color={isComplete ? AMBER_GLOW : CYAN_GLOW}
          emissive={isComplete ? AMBER_GLOW : CYAN_GLOW}
          emissiveIntensity={isComplete ? 0.75 : 0.28}
          roughness={0.3}
          flatShading
        />
      </mesh>
    </group>
  );
};

/** Concave ribbed parabolic dish with tripod feed horn. */
const ParabolicDish: React.FC<{ pos: [number, number, number]; scale?: number }> = ({
  pos,
  scale = 1,
}) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.12, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.2, 0.24, 8]} />
      <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.72} />
    </mesh>
    <group position={[0, 0.32, 0]} rotation={[0.58, 0, 0]}>
      <mesh castShadow>
        <coneGeometry args={[0.42, 0.18, 12, 1, true]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.38} metalness={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[0.08, 0.11, 0.08, 8]} />
        <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.015, 0.025, 0.34, 6]} />
        <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.055, 8, 6]} />
        <meshStandardMaterial color={CYAN_GLOW} emissive={CYAN_GLOW} emissiveIntensity={0.9} />
      </mesh>
    </group>
  </group>
);

/** In-scene celebratory burst when a building finishes. */
const CompletionBurstFX: React.FC = () => {
  const particlesRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const startTimeRef = useRef<number | null>(null);

  const particles = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const speed = 0.6 + (i % 4) * 0.22;
        return {
          vx: Math.cos(angle) * speed,
          vz: Math.sin(angle) * speed,
          vy: 1.05 + (i % 3) * 0.4,
          color: ['#f4b54d', '#38a8d8', '#48b896', '#e2e8f0'][i % 4],
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    if (startTimeRef.current === null) startTimeRef.current = clock.getElapsedTime();
    const age = clock.getElapsedTime() - startTimeRef.current;
    const t = Math.min(age / 2.8, 1);

    if (particlesRef.current) {
      for (let i = 0; i < particlesRef.current.children.length; i += 1) {
        const p = particles[i];
        const m = particlesRef.current.children[i] as THREE.Mesh;
        m.position.set(
          p.vx * age * 0.85,
          0.9 + p.vy * age - 0.6 * age * age,
          p.vz * age * 0.85
        );
        m.rotation.set(age * 3.5, age * 2.5, 0);
        m.scale.setScalar(Math.max(0.001, (1 - t) * 0.11));
      }
    }

    if (ringRef.current) {
      const ringScale = 0.5 + t * 1.9;
      ringRef.current.scale.set(ringScale, 1, ringScale);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - t) * 0.6);
    }

    if (lightRef.current) {
      lightRef.current.intensity = Math.max(0, (1 - t) * 3.5);
    }
  });

  return (
    <group>
      <mesh ref={ringRef} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.66, 0.82, 24]} />
        <meshBasicMaterial color={AMBER_GLOW} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      <group ref={particlesRef}>
        {particles.map((p, idx) => (
          <mesh key={idx}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
        ))}
      </group>
      <pointLight ref={lightRef} position={[0, 1.3, 0.2]} intensity={3.5} distance={5.5} color={AMBER_GLOW} />
    </group>
  );
};

/** Piece-by-piece magnetic holographic construction FX (inspired by new Construction Asset Sheets). */
const ActiveConstructionFX: React.FC<{ pct: number; isNight: boolean; laserColor?: string }> = ({
  pct,
  isNight,
  laserColor = CYAN_GLOW,
}) => {
  const holoRingRef = useRef<THREE.Mesh>(null);
  const botRef = useRef<THREE.Group>(null);
  const dropCubeRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => getPixelTextureSet(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (holoRingRef.current) {
      holoRingRef.current.position.y = 0.25 + ((t * 0.45) % 1) * 0.85;
      holoRingRef.current.rotation.z = t * 0.7;
    }
    if (botRef.current) {
      const ang = -t * 1.1;
      botRef.current.position.set(Math.cos(ang) * 0.72, 1.32 + Math.sin(t * 2.8) * 0.08, Math.sin(ang) * 0.72);
      botRef.current.rotation.y = -ang + Math.PI * 0.5;
    }
    // Descending holographic building cube dropping smoothly into place on repeat
    if (dropCubeRef.current) {
      const cycle = (t * 0.42) % 1;
      const eased = 1 - Math.pow(1 - Math.min(1, cycle / 0.72), 3);
      const yStart = 1.28;
      const yLand = 0.28 + pct * 0.55;
      dropCubeRef.current.position.y = yStart + (yLand - yStart) * eased;
      dropCubeRef.current.rotation.y = (1 - eased) * 1.2;
      const fadeOut = cycle > 0.78 ? Math.max(0.01, 1 - (cycle - 0.78) / 0.22) : 1;
      dropCubeRef.current.scale.setScalar(0.24 * fadeOut);
      // Snap cube to grid quadrant around the building footprint
      const slot = Math.floor(t * 0.42) % 4;
      const sx = slot % 2 === 0 ? -0.28 : 0.28;
      const sz = slot < 2 ? -0.22 : 0.22;
      dropCubeRef.current.position.x = sx;
      dropCubeRef.current.position.z = sz;
    }
  });

  const coreHeight = Math.max(0.08, 0.08 + pct * 0.68);

  return (
    <group>
      {/* Rising holographic scan ring */}
      <mesh ref={holoRingRef} position={[0, 0.55, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.7, 8]} />
        <meshBasicMaterial color={laserColor} transparent opacity={0.72} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Descending glowing holographic construction block placing piece by piece! */}
      <mesh ref={dropCubeRef} position={[0.28, 1.0, 0.22]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={laserColor} transparent opacity={0.78} />
      </mesh>

      {/* Corner Laser Emitters */}
      {[
        [-0.72, -0.72],
        [0.72, -0.72],
        [-0.72, 0.72],
        [0.72, 0.72],
      ].map(([ex, ez], i) => (
        <group key={`emit-${i}`} position={[ex, 0.22, ez]}>
          <mesh>
            <boxGeometry args={[0.08, 0.22, 0.08]} />
            <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshBasicMaterial color={laserColor} />
          </mesh>
        </group>
      ))}

      {pct < 0.45 && (
        <mesh position={[0, 0.14 + coreHeight * 0.5, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.74, coreHeight, 0.7]} />
          <meshStandardMaterial map={tex.wallPanel} roughness={0.58} metalness={0.22} />
        </mesh>
      )}

      {/* Orbiting Construction Quad-Drone carrying a glowing blue cube */}
      <group ref={botRef}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.09, 0.22]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.42} metalness={0.32} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.1, 0.03, 0.1]} />
          <meshStandardMaterial color={AMBER} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshBasicMaterial color={laserColor} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.015, 0.045, 0.56, 6]} />
          <meshBasicMaterial color={laserColor} transparent opacity={0.5} depthWrite={false} />
        </mesh>
      </group>

      <pointLight
        position={[0, 1.35, 0.2]}
        intensity={isNight ? 2.2 : 0.85}
        distance={4.2}
        color={laserColor}
      />
    </group>
  );
};

/**
 * Precision Robotic Assembly Crane (modeled on new Construction Asset Sheets).
 * Base sits at [-0.86, 0.08, 0.78] and ALWAYS aims directly toward the building
 * center [0, *, 0] using exact bearing `atan2(0.78, 0.86) = +0.7367 rad`!
 * Carries & lowers a glowing cyan holographic module piece-by-piece with weld flash.
 */
export const DetailedPixelCrane: React.FC<{
  isNight: boolean;
  isActive: boolean;
  laserColor?: string;
}> = ({ isNight, isActive, laserColor = CYAN_GLOW }) => {
  const turretRef = useRef<THREE.Group>(null);
  const lowerArmRef = useRef<THREE.Group>(null);
  const upperArmRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const laserBeamRef = useRef<THREE.Mesh>(null);
  const carriedCubeRef = useRef<THREE.Mesh>(null);
  const weldFlareRef = useRef<THREE.Mesh>(null);
  const strobeRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => getPixelTextureSet(), []);

  // Exact azimuth pointing local +X straight from [-0.86, 0.78] to [0, 0]
  const AIM_TO_CENTER = Math.atan2(0.78, 0.86);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Gentle sweep strictly across the building footprint (centered on AIM_TO_CENTER!)
    if (turretRef.current) {
      turretRef.current.rotation.y = isActive
        ? AIM_TO_CENTER + Math.sin(t * 0.55) * 0.22
        : AIM_TO_CENTER;
    }
    // Smooth rhythmic pick → swing → lower → place → retract cycle
    const placeCycle = (t * 0.55) % 1;
    const lowerWave = Math.sin(placeCycle * Math.PI);
    if (lowerArmRef.current) {
      lowerArmRef.current.rotation.z = isActive ? -0.18 - lowerWave * 0.2 : -0.26;
    }
    if (upperArmRef.current) {
      upperArmRef.current.rotation.z = isActive ? -0.95 - lowerWave * 0.28 : -1.02;
    }
    if (wristRef.current) {
      wristRef.current.rotation.z = isActive ? -0.2 + lowerWave * 0.14 : -0.15;
    }
    // Held glowing holographic cube appears during carry/place phase, dissolves at weld
    if (carriedCubeRef.current) {
      carriedCubeRef.current.visible = isActive && placeCycle < 0.82;
      const cubeScale = placeCycle > 0.65 ? Math.max(0.01, (0.82 - placeCycle) / 0.17) : 1;
      carriedCubeRef.current.scale.setScalar(cubeScale);
      carriedCubeRef.current.rotation.y = t * 1.4;
    }
    if (laserBeamRef.current) {
      laserBeamRef.current.visible = isActive;
      const pulse = 0.82 + Math.sin(t * 11) * 0.22;
      laserBeamRef.current.scale.set(pulse, 1, pulse);
    }
    if (weldFlareRef.current) {
      const welding = isActive && placeCycle >= 0.55 && placeCycle <= 0.88;
      weldFlareRef.current.visible = welding;
      if (welding) {
        weldFlareRef.current.scale.setScalar(0.65 + Math.abs(Math.sin(t * 18)) * 0.85);
      }
    }
    if (strobeRef.current) {
      strobeRef.current.visible = isActive && Math.sin(t * 6.5) > 0;
    }
  });

  return (
    <group position={[-0.86, 0.08, 0.78]} scale={1.08}>
      {/* Grounded armored pedestal + 4 hydraulic outrigger stabilizer legs */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.36, 0.14, 8]} />
        <meshStandardMaterial color={DARK_ALLOY} roughness={0.46} metalness={0.74} flatShading />
      </mesh>
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, i) => (
        <group key={`leg-${i}`} rotation={[0, a + Math.PI / 4, 0]}>
          <mesh position={[0.34, 0.055, 0]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.22, 0.055, 0.065]} />
            <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.7} />
          </mesh>
          <mesh position={[0.44, 0.015, 0]}>
            <boxGeometry args={[0.09, 0.03, 0.09]} />
            <meshStandardMaterial color={AMBER} roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.24, 0.28, 0.07, 8]} />
        <meshStandardMaterial map={tex.hazardStripe} roughness={0.55} metalness={0.3} />
      </mesh>

      <group ref={turretRef} position={[0, 0.24, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.2, 0.22, 0.16, 8]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.42} metalness={0.28} />
        </mesh>
        <mesh position={[0, 0.035, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.032, 8]} />
          <meshStandardMaterial
            color={isActive ? CYAN_GLOW : '#59687a'}
            emissive={isActive ? CYAN_GLOW : '#000000'}
            emissiveIntensity={isActive ? 1.15 : 0}
          />
        </mesh>
        <mesh ref={strobeRef} position={[-0.18, 0.16, 0]}>
          <sphereGeometry args={[0.045, 6, 6]} />
          <meshBasicMaterial color={AMBER_GLOW} />
        </mesh>

        <group ref={lowerArmRef} position={[0, 0.1, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.15, 0.88, 0.15]} />
            <meshStandardMaterial color={AMBER} roughness={0.44} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.18, 0.54, 0.09]} />
            <meshStandardMaterial color={CERAMIC} roughness={0.42} metalness={0.24} />
          </mesh>
          <mesh position={[0.12, 0.28, 0.05]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.022, 0.028, 0.52, 6]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.85} />
          </mesh>
          <mesh position={[0.12, 0.28, -0.05]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.022, 0.028, 0.52, 6]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.85} />
          </mesh>
          <mesh position={[-0.14, 0.18, 0]}>
            <boxGeometry args={[0.2, 0.24, 0.22]} />
            <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.74} />
          </mesh>

          <group position={[0, 0.86, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.24, 8]} />
              <meshStandardMaterial color={DARK_ALLOY} roughness={0.4} metalness={0.8} />
            </mesh>
            <group ref={upperArmRef}>
              <mesh position={[0, 0.44, 0]} castShadow>
                <boxGeometry args={[0.125, 0.88, 0.125]} />
                <meshStandardMaterial color={CERAMIC} roughness={0.42} metalness={0.28} />
              </mesh>
              <mesh position={[0, 0.44, 0]}>
                <boxGeometry args={[0.145, 0.46, 0.065]} />
                <meshStandardMaterial color={AMBER} roughness={0.44} metalness={0.3} />
              </mesh>
              <mesh position={[-0.11, 0.26, 0]} rotation={[0, 0, -0.14]}>
                <cylinderGeometry args={[0.018, 0.024, 0.48, 6]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.26} metalness={0.85} />
              </mesh>
              {/* Wrist & Precision Claw Head aimed straight down at the active plot! */}
              <group ref={wristRef} position={[0, 0.9, 0]}>
                <mesh>
                  <boxGeometry args={[0.16, 0.14, 0.16]} />
                  <meshStandardMaterial color={DARK_ALLOY} roughness={0.44} metalness={0.76} />
                </mesh>
                {[-0.065, 0.065].map((gz, gi) => (
                  <mesh key={gi} position={[0.08, -0.08, gz]} rotation={[0, 0, -0.25]}>
                    <boxGeometry args={[0.05, 0.14, 0.032]} />
                    <meshStandardMaterial color={AMBER} roughness={0.46} metalness={0.4} />
                  </mesh>
                ))}
                {/* Glowing holographic cube being gripped & assembled piece by piece */}
                <mesh ref={carriedCubeRef} position={[0.18, -0.18, 0]}>
                  <boxGeometry args={[0.19, 0.19, 0.19]} />
                  <meshBasicMaterial color={laserColor} transparent opacity={0.82} />
                </mesh>
                <mesh ref={laserBeamRef} position={[0.18, -0.45, 0]} rotation={[0, 0, 0.18]}>
                  <cylinderGeometry args={[0.022, 0.11, 0.72, 8]} />
                  <meshBasicMaterial color={laserColor} transparent opacity={0.46} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh ref={weldFlareRef} position={[0.25, -0.78, 0]}>
                  <octahedronGeometry args={[0.12, 0]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <boxGeometry args={[0.1, 0.065, 0.1]} />
                  <meshStandardMaterial
                    color={laserColor}
                    emissive={laserColor}
                    emissiveIntensity={isNight ? 1.3 : 0.85}
                  />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/** Signature PBR architectural body per building family (Stages 4–6). */
const SignatureBuildingBody: React.FC<{
  kind: SanctuaryElementKind;
  isComplete: boolean;
  isNight: boolean;
  stage: number;
  initialSettled: boolean;
}> = ({ kind, isComplete, isNight, stage, initialSettled }) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  const shuttleRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (shuttleRef.current && isComplete) {
      shuttleRef.current.position.y = 0.3 + Math.sin(clock.getElapsedTime() * 1.4) * 0.015;
    }
  });

  const windowMat = isComplete ? (
    <meshStandardMaterial
      map={isNight ? tex.windowGlow : tex.windowCyan}
      emissive={isNight ? AMBER_GLOW : CYAN_GLOW}
      emissiveIntensity={isNight ? 0.65 : 0.25}
      roughness={0.22}
      metalness={0.35}
    />
  ) : (
    <meshStandardMaterial map={tex.windowDark} roughness={0.3} metalness={0.5} />
  );

  const glowAccent = isComplete ? CYAN_GLOW : '#3b4a5e';

  switch (kind) {
    case 'reactor':
    case 'desk':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Tapered armored plasma reactor core + 4 fins + twin braced solar wings */}
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.48, 0.36, 8]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.24} flatShading />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.22, 0.6, 8]} />
            <meshStandardMaterial
              color={glowAccent}
              emissive={isComplete ? CYAN_GLOW : '#000000'}
              emissiveIntensity={isComplete ? 1.15 : 0}
              roughness={0.2}
              metalness={0.3}
            />
          </mesh>
          {/* 4 Structural vertical cooling buttresses */}
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, i) => (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.29, 0.72, Math.sin(a) * 0.29]}
              rotation={[0, -a, 0]}
              castShadow
            >
              <boxGeometry args={[0.12, 0.72, 0.08]} />
              <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.72} />
            </mesh>
          ))}
          <mesh position={[0, 1.14, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.26, 0.14, 8]} />
            <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.7} flatShading />
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.05, 8]} />
            <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.3} />
          </mesh>
          <mesh position={[0, 1.44, 0]}>
            <cylinderGeometry args={[0.025, 0.04, 0.36, 6]} />
            <meshStandardMaterial color={CERAMIC_ALT} roughness={0.4} metalness={0.65} />
          </mesh>
          <mesh position={[0, 1.64, 0]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 1.1 : 0.2} />
          </mesh>
          <AirlockPortal pos={[0, 0.28, 0.44]} isComplete={isComplete} />
          {/* Stage 5+: Twin braced angled photovoltaic wings */}
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <SolarWing pos={[-0.58, 0.14, -0.02]} rotY={0.22} tilt={0.42} />
            <SolarWing pos={[0.58, 0.14, -0.02]} rotY={-0.22} tilt={0.42} />
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'lab':
    case 'bookshelf':
    case 'greenhouse':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Stepped octagonal research laboratory with ribbed geodesic dome */}
          <mesh position={[0, 0.32, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.38, 1.0]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[-0.58, 0.34, -0.04]} castShadow>
            <boxGeometry args={[0.08, 0.42, 0.88]} />
            <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
          </mesh>
          <mesh position={[0.58, 0.34, -0.04]} castShadow>
            <boxGeometry args={[0.08, 0.42, 0.88]} />
            <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
          </mesh>
          <AirlockPortal pos={[0, 0.28, 0.48]} isComplete={isComplete} />
          <mesh position={[0.63, 0.34, -0.04]}>
            <boxGeometry args={[0.025, 0.16, 0.44]} />
            {windowMat}
          </mesh>
          <mesh position={[-0.63, 0.34, -0.04]}>
            <boxGeometry args={[0.025, 0.16, 0.44]} />
            {windowMat}
          </mesh>
          {/* Stage 5+: Geodesic dome + rooftop telemetry dish */}
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <GeodesicDome pos={[-0.04, 0.52, -0.04]} radius={0.44} isComplete={isComplete} />
            <ParabolicDish pos={[0.45, 0.52, -0.34]} scale={0.65} />
            <mesh position={[-0.45, 0.72, -0.34]}>
              <cylinderGeometry args={[0.022, 0.035, 0.42, 6]} />
              <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.72} />
            </mesh>
            <mesh position={[-0.45, 0.96, -0.34]}>
              <boxGeometry args={[0.08, 0.08, 0.08]} />
              <meshStandardMaterial color={AMBER_GLOW} emissive={AMBER_GLOW} emissiveIntensity={isComplete ? 0.9 : 0.2} />
            </mesh>
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'habitat':
    case 'cabin':
    case 'lodge':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Multi-wing chamfered crew habitat inspired by Mars diorama + Sci-Fi Asset Sheet */}
          <mesh position={[0, 0.42, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.54, 0.96]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.18} />
          </mesh>
          {/* Corner structural amber-trimmed buttresses */}
          {[
            [-0.58, -0.48],
            [0.58, -0.48],
            [-0.58, 0.36],
            [0.58, 0.36],
          ].map(([bx, bz], i) => (
            <mesh key={i} position={[bx, 0.42, bz]} castShadow>
              <boxGeometry args={[0.1, 0.56, 0.1]} />
              <meshStandardMaterial color={i >= 2 ? AMBER : SLATE} roughness={0.46} metalness={0.45} />
            </mesh>
          ))}
          {/* Recessed panoramic amber/cyan viewports */}
          <mesh position={[-0.38, 0.46, 0.43]}>
            <boxGeometry args={[0.24, 0.17, 0.025]} />
            {windowMat}
          </mesh>
          <mesh position={[0.38, 0.46, 0.43]}>
            <boxGeometry args={[0.24, 0.17, 0.025]} />
            {windowMat}
          </mesh>
          <mesh position={[0.62, 0.44, -0.06]}>
            <boxGeometry args={[0.025, 0.18, 0.46]} />
            {windowMat}
          </mesh>
          <AirlockPortal pos={[0, 0.3, 0.44]} isComplete={isComplete} />
          {/* Side life-support tank & connecting pipe */}
          <mesh position={[-0.72, 0.36, -0.1]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.38, 8]} />
            <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[-0.64, 0.42, -0.1]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.16, 6]} />
            <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.7} />
          </mesh>
          {/* Stage 5+: Roof deck, railing, HVAC vents, observation dome & mast */}
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <mesh position={[0, 0.74, -0.08]} castShadow>
              <boxGeometry args={[1.08, 0.12, 0.84]} />
              <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
            </mesh>
            <GeodesicDome pos={[-0.16, 0.8, -0.08]} radius={0.26} isComplete={isComplete} />
            <mesh position={[0.3, 0.86, -0.18]} castShadow>
              <boxGeometry args={[0.24, 0.12, 0.24]} />
              <meshStandardMaterial color={CERAMIC_ALT} roughness={0.5} metalness={0.35} />
            </mesh>
            <mesh position={[0.36, 1.06, -0.26]}>
              <cylinderGeometry args={[0.02, 0.03, 0.46, 6]} />
              <meshStandardMaterial color={CERAMIC_ALT} roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh position={[0.36, 1.32, -0.26]}>
              <sphereGeometry args={[0.048, 8, 6]} />
              <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 1.0 : 0.2} />
            </mesh>
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'spaceport':
    case 'boat':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Armored open shuttle hangar bay with landing pad */}
          <mesh position={[0, 0.18, 0.46]} receiveShadow>
            <boxGeometry args={[1.38, 0.06, 0.56]} />
            <meshStandardMaterial map={tex.padDeck} roughness={0.7} metalness={0.3} />
          </mesh>
          <mesh position={[-0.5, 0.46, -0.16]} castShadow>
            <boxGeometry args={[0.22, 0.56, 0.86]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.22} />
          </mesh>
          <mesh position={[0.5, 0.46, -0.16]} castShadow>
            <boxGeometry args={[0.22, 0.56, 0.86]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.22} />
          </mesh>
          <mesh position={[0, 0.17, -0.16]}>
            <boxGeometry args={[0.78, 0.06, 0.82]} />
            <meshStandardMaterial color={DARK_ALLOY} roughness={0.62} metalness={0.55} />
          </mesh>
          {/* Hangar guiding strips */}
          <mesh position={[-0.36, 0.46, 0.26]}>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.9 : 0.2} />
          </mesh>
          <mesh position={[0.36, 0.46, 0.26]}>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.9 : 0.2} />
          </mesh>
          {/* Stage 5+: Armored roof truss & parked sleek shuttle craft */}
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <mesh position={[0, 0.74, -0.16]} castShadow>
              <boxGeometry args={[1.28, 0.14, 0.9]} />
              <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
            </mesh>
            <mesh position={[0, 0.83, -0.16]}>
              <boxGeometry args={[0.88, 0.055, 0.48]} />
              <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.25} />
            </mesh>
            <group ref={shuttleRef} position={[0, 0.3, 0.14]}>
              <mesh castShadow>
                <boxGeometry args={[0.32, 0.15, 0.74]} />
                <meshStandardMaterial color={CERAMIC} roughness={0.4} metalness={0.32} />
              </mesh>
              <mesh position={[0, 0.015, 0.08]} castShadow>
                <boxGeometry args={[0.66, 0.045, 0.26]} />
                <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0.095, 0.18]}>
                <boxGeometry args={[0.18, 0.075, 0.22]} />
                <meshStandardMaterial color="#1b344d" emissive={CYAN_GLOW} emissiveIntensity={0.45} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.03, -0.38]}>
                <boxGeometry args={[0.2, 0.06, 0.04]} />
                <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.95 : 0.2} />
              </mesh>
            </group>
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'comms':
    case 'bench':
    case 'observatory':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {kind === 'observatory' ? (
            <>
              <mesh position={[0, 0.4, -0.04]} castShadow receiveShadow>
                <cylinderGeometry args={[0.48, 0.54, 0.52, 12]} />
                <meshStandardMaterial map={tex.techWhite} roughness={0.48} metalness={0.22} />
              </mesh>
              <AirlockPortal pos={[0, 0.28, 0.5]} isComplete={isComplete} />
              <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
                <RotatingTurret pos={[0, 0.66, -0.04]} speed={0.22} active={isComplete}>
                  <mesh castShadow>
                    <sphereGeometry args={[0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
                    <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.62} />
                  </mesh>
                  <mesh position={[0, 0.26, 0.34]} rotation={[0.58, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.1, 0.12, 0.64, 10]} />
                    <meshStandardMaterial color={CERAMIC} roughness={0.38} metalness={0.45} />
                  </mesh>
                  <mesh position={[0, 0.43, 0.62]} rotation={[0.58, 0, 0]}>
                    <cylinderGeometry args={[0.12, 0.12, 0.06, 10]} />
                    <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 1.0 : 0.2} />
                  </mesh>
                </RotatingTurret>
              </AnimatedStage>
            </>
          ) : (
            <>
              <mesh position={[0, 0.36, -0.04]} castShadow receiveShadow>
                <boxGeometry args={[1.12, 0.46, 0.92]} />
                <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.22} />
              </mesh>
              <mesh position={[0, 0.34, 0.43]}>
                <boxGeometry args={[0.58, 0.2, 0.025]} />
                {windowMat}
              </mesh>
              <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
                <RotatingTurret pos={[0, 0.6, -0.04]} speed={0.36} active={isComplete}>
                  <ParabolicDish pos={[0, 0, 0]} scale={1.08} />
                </RotatingTurret>
                <mesh position={[0.5, 0.72, -0.32]}>
                  <cylinderGeometry args={[0.022, 0.032, 0.54, 6]} />
                  <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.72} />
                </mesh>
                <mesh position={[0.5, 1.02, -0.32]}>
                  <sphereGeometry args={[0.045, 8, 6]} />
                  <meshStandardMaterial color={AMBER_GLOW} emissive={AMBER_GLOW} emissiveIntensity={isComplete ? 1.0 : 0.2} />
                </mesh>
              </AnimatedStage>
            </>
          )}
        </AnimatedStage>
      );

    case 'factory':
    case 'cafe':
    case 'hearth':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Stepped Industrial Fabricator Hall + Side Silos + Twin Flanged Stacks */}
          <mesh position={[0, 0.42, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.18, 0.56, 0.92]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.52} metalness={0.25} />
          </mesh>
          <AirlockPortal pos={[0, 0.3, 0.42]} isComplete={isComplete} />
          {/* Side Cylindrical Storage Silos connected by pipe conduit */}
          <mesh position={[-0.64, 0.38, -0.14]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.48, 8]} />
            <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.58} />
          </mesh>
          <mesh position={[-0.64, 0.44, 0.16]} castShadow>
            <cylinderGeometry args={[0.11, 0.11, 0.38, 8]} />
            <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.3} />
          </mesh>
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            {[-0.24, 0.2].map((sx, idx) => (
              <group key={idx} position={[sx, 0.96, -0.2]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.11, 0.135, 0.58, 10]} />
                  <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.7} />
                </mesh>
                <mesh position={[0, 0.22, 0]}>
                  <cylinderGeometry args={[0.125, 0.125, 0.08, 10]} />
                  <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.35} />
                </mesh>
                {isComplete && <VentVapor pos={[0, 0.32, 0]} />}
              </group>
            ))}
            <mesh position={[0.42, 0.78, 0.14]} castShadow>
              <boxGeometry args={[0.26, 0.16, 0.26]} />
              <meshStandardMaterial color={SLATE} roughness={0.46} metalness={0.65} />
            </mesh>
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'defense':
    case 'lighthouse':
    case 'tower':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Sleek Armored Sci-Fi Beacon & Ion Defense Tower (replaces cartoon coral lighthouse!) */}
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.44, 0.56, 0.32, 8]} />
            <meshStandardMaterial color={SLATE} roughness={0.46} metalness={0.68} flatShading />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.4, 0.72, 8]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.48} metalness={0.28} flatShading />
          </mesh>
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, i) => (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.34, 0.62, Math.sin(a) * 0.34]}
              rotation={[0, -a, 0]}
              castShadow
            >
              <boxGeometry args={[0.16, 0.68, 0.07]} />
              <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.35} />
            </mesh>
          ))}
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <mesh position={[0, 1.24, 0]} castShadow>
              <cylinderGeometry args={[0.32, 0.28, 0.16, 8]} />
              <meshStandardMaterial color={DARK_ALLOY} roughness={0.42} metalness={0.78} flatShading />
            </mesh>
            <mesh position={[0, 1.44, 0]}>
              <octahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial
                color={isComplete ? CYAN_GLOW : '#4d6073'}
                emissive={isComplete ? CYAN_GLOW : '#000000'}
                emissiveIntensity={isComplete ? 1.25 : 0}
                roughness={0.2}
                flatShading
              />
            </mesh>
            <mesh position={[0, 1.72, 0]}>
              <cylinderGeometry args={[0.02, 0.04, 0.32, 6]} />
              <meshStandardMaterial color={CERAMIC_ALT} roughness={0.4} metalness={0.68} />
            </mesh>
            {isComplete && <RotatingBeaconBeam pos={[0, 1.44, 0]} color={CYAN_GLOW} />}
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'rocket':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          {/* Reinforced Launchpad + Truss Gantry + White/Amber Orbital Rocket */}
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.12, 1.22]} />
            <meshStandardMaterial map={tex.padDeck} roughness={0.72} metalness={0.35} />
          </mesh>
          <mesh position={[0.08, 0.25, 0.04]}>
            <cylinderGeometry args={[0.34, 0.38, 0.04, 12]} />
            <meshStandardMaterial color={DARK_ALLOY} roughness={0.5} metalness={0.75} />
          </mesh>
          {/* Steel Launch Gantry Tower */}
          <mesh position={[-0.36, 0.94, -0.26]} castShadow>
            <boxGeometry args={[0.16, 1.44, 0.16]} />
            <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.74} />
          </mesh>
          <mesh position={[-0.14, 1.16, -0.14]}>
            <boxGeometry args={[0.34, 0.06, 0.06]} />
            <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.38} />
          </mesh>
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <group position={[0.08, 0.94, 0.04]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.19, 0.23, 1.18, 12]} />
                <meshStandardMaterial color={CERAMIC} roughness={0.38} metalness={0.28} />
              </mesh>
              <mesh position={[0, 0.26, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.16, 12]} />
                <meshStandardMaterial color={AMBER} roughness={0.46} metalness={0.32} />
              </mesh>
              <mesh position={[0, 0.74, 0]} castShadow>
                <coneGeometry args={[0.19, 0.36, 12]} />
                <meshStandardMaterial color={AMBER} roughness={0.45} metalness={0.3} />
              </mesh>
              {[-0.24, 0.24].map((bx, i) => (
                <mesh key={i} position={[bx, -0.28, 0]} castShadow>
                  <cylinderGeometry args={[0.085, 0.095, 0.62, 8]} />
                  <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.35} />
                </mesh>
              ))}
            </group>
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'holo_hub':
    case 'fountain':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.62, 0.7, 0.2, 8]} />
            <meshStandardMaterial color={SLATE} roughness={0.46} metalness={0.65} flatShading />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.52, 0.14, 8]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.48} metalness={0.25} flatShading />
          </mesh>
          <mesh position={[0, 0.49, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.04, 12]} />
            <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 1.0 : 0.25} />
          </mesh>
          {isComplete && (
            <RotatingTurret pos={[0, 0.94, 0]} speed={0.55}>
              <mesh>
                <icosahedronGeometry args={[0.26, 1]} />
                <meshBasicMaterial color={CYAN_GLOW} wireframe transparent opacity={0.8} />
              </mesh>
              <mesh rotation={[1.2, 0.2, 0]}>
                <ringGeometry args={[0.35, 0.4, 24]} />
                <meshBasicMaterial color="#9cd9f2" side={THREE.DoubleSide} transparent opacity={0.65} />
              </mesh>
            </RotatingTurret>
          )}
        </AnimatedStage>
      );

    case 'crystal_extractor':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.28, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.12, 0.34, 0.92]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.25} />
          </mesh>
          {[-0.26, 0.04, 0.3].map((cx, i) => (
            <mesh key={i} position={[cx, 0.72 + (i % 2) * 0.12, 0.02 - i * 0.08]} castShadow>
              <octahedronGeometry args={[0.19, 0]} />
              <meshStandardMaterial
                color={i === 1 ? CYAN_GLOW : '#8f6de0'}
                emissive={i === 1 ? CYAN_GLOW : '#8f6de0'}
                emissiveIntensity={isComplete ? 0.85 : 0.2}
                roughness={0.25}
                flatShading
              />
            </mesh>
          ))}
          <AirlockPortal pos={[0, 0.26, 0.42]} isComplete={isComplete} />
        </AnimatedStage>
      );

    case 'garden':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <SolarWing pos={[-0.24, 0.14, 0.16]} rotY={0} tilt={0.44} />
          <SolarWing pos={[0.26, 0.14, 0.16]} rotY={-0.15} tilt={0.44} />
          {[
            { x: 0.34, z: -0.28, h: 0.82 },
            { x: -0.34, z: -0.3, h: 0.72 },
          ].map((tr, i) => (
            <group key={i} position={[tr.x, 0.14, tr.z]}>
              <mesh position={[0, tr.h * 0.24, 0]} castShadow>
                <cylinderGeometry args={[0.045, 0.065, tr.h * 0.48, 6]} />
                <meshStandardMaterial color="#4a3e35" roughness={0.9} />
              </mesh>
              <mesh position={[0, tr.h * 0.62, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.26, tr.h * 0.42, 6]} />
                <meshStandardMaterial color={i === 0 ? '#365e54' : '#437364'} roughness={0.86} flatShading />
              </mesh>
            </group>
          ))}
        </AnimatedStage>
      );

    case 'bridge':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.34, 0.12, 0.78]} />
            <meshStandardMaterial color={SLATE} roughness={0.48} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.37, 0]} receiveShadow>
            <boxGeometry args={[1.28, 0.02, 0.56]} />
            <meshStandardMaterial map={tex.roadDeck} roughness={0.78} metalness={0.2} />
          </mesh>
          {[-0.36, 0.36].map((rz, i) => (
            <group key={i} position={[0, 0.48, rz]}>
              <mesh>
                <boxGeometry args={[1.28, 0.045, 0.045]} />
                <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.35} />
              </mesh>
              <mesh position={[-0.54, 0.08, 0]}>
                <boxGeometry args={[0.08, 0.14, 0.08]} />
                <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.9 : 0.2} />
              </mesh>
              <mesh position={[0.54, 0.08, 0]}>
                <boxGeometry args={[0.08, 0.14, 0.08]} />
                <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.9 : 0.2} />
              </mesh>
            </group>
          ))}
        </AnimatedStage>
      );

    case 'library':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.46, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.6, 0.98]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.48} metalness={0.22} />
          </mesh>
          <AirlockPortal pos={[0, 0.3, 0.46]} isComplete={isComplete} />
          <mesh position={[-0.4, 0.46, 0.46]}>
            <boxGeometry args={[0.2, 0.22, 0.025]} />
            {windowMat}
          </mesh>
          <mesh position={[0.4, 0.46, 0.46]}>
            <boxGeometry args={[0.2, 0.22, 0.025]} />
            {windowMat}
          </mesh>
          <AnimatedStage visible={stage >= 5} initialSettled={initialSettled}>
            <mesh position={[0, 0.84, -0.06]} castShadow>
              <boxGeometry args={[1.34, 0.14, 1.04]} />
              <meshStandardMaterial color={SLATE} roughness={0.44} metalness={0.68} />
            </mesh>
            <GeodesicDome pos={[0, 0.9, -0.08]} radius={0.38} isComplete={isComplete} />
          </AnimatedStage>
        </AnimatedStage>
      );

    case 'train':
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[1.46, 0.06, 0.56]} />
            <meshStandardMaterial color={DARK_ALLOY} roughness={0.5} metalness={0.72} />
          </mesh>
          <mesh position={[0, 0.18, -0.18]}>
            <boxGeometry args={[1.44, 0.03, 0.05]} />
            <meshStandardMaterial color={CYAN_GLOW} emissive={CYAN_GLOW} emissiveIntensity={isComplete ? 0.85 : 0.2} />
          </mesh>
          <mesh position={[0, 0.18, 0.18]}>
            <boxGeometry args={[1.44, 0.03, 0.05]} />
            <meshStandardMaterial color={CYAN_GLOW} emissive={CYAN_GLOW} emissiveIntensity={isComplete ? 0.85 : 0.2} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[1.32, 0.44, 0.54]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.44} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.69, 0]} castShadow>
            <boxGeometry args={[1.36, 0.08, 0.58]} />
            <meshStandardMaterial color={SLATE} roughness={0.42} metalness={0.68} />
          </mesh>
          {[-0.4, 0, 0.4].map((wx, i) => (
            <mesh key={i} position={[wx, 0.46, 0.28]}>
              <boxGeometry args={[0.24, 0.18, 0.02]} />
              {windowMat}
            </mesh>
          ))}
        </AnimatedStage>
      );

    case 'platform':
    case 'boardwalk':
    default:
      return (
        <AnimatedStage visible={stage >= 4} initialSettled={initialSettled}>
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.12, 1.32]} />
            <meshStandardMaterial map={tex.padDeck} roughness={0.7} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.44, -0.46]} castShadow>
            <boxGeometry args={[1.06, 0.4, 0.3]} />
            <meshStandardMaterial map={tex.techWhite} roughness={0.5} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.46, -0.3]}>
            <boxGeometry args={[0.52, 0.16, 0.02]} />
            {windowMat}
          </mesh>
          {[-0.58, 0.58].map((bx, i) => (
            <group key={i} position={[bx, 0.4, 0.46]}>
              <mesh>
                <boxGeometry args={[0.08, 0.34, 0.08]} />
                <meshStandardMaterial color={SLATE} roughness={0.46} metalness={0.7} />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[0.1, 0.08, 0.1]} />
                <meshStandardMaterial color={glowAccent} emissive={glowAccent} emissiveIntensity={isComplete ? 0.9 : 0.2} />
              </mesh>
            </group>
          ))}
        </AnimatedStage>
      );
  }
};

export const PixelArchitectElement: React.FC<PixelArchitectElementProps> = ({
  kind,
  biome = 'lush',
  subjectColor = CYAN_GLOW,
  progress,
  isBuildingNow,
  isSelected,
  isLocked,
  isNight,
  isCelebrating = false,
}) => {
  const tex = useMemo(() => getPixelTextureSet(), []);
  const pct = Math.min(1, Math.max(0, progress));
  const initialCompleteRef = useRef(pct >= 0.99);

  // 6 authentic construction milestones + 0 empty pad
  const stage =
    pct >= 0.99
      ? 6
      : pct >= 0.82
        ? 5
        : pct >= 0.56
          ? 4
          : pct >= 0.34
            ? 3
            : pct >= 0.17
              ? 2
              : pct > 0 || isBuildingNow
                ? 1
                : 0;

  const isComplete = stage >= 6;

  if (isLocked) {
    return (
      <group>
        <mesh position={[0, 0.025, 0]} receiveShadow>
          <boxGeometry args={[1.56, 0.05, 1.56]} />
          <meshStandardMaterial
            color={biome === 'volcanic' ? '#25202b' : isNight ? '#263140' : '#3a4a59'}
            roughness={0.92}
            metalness={0.1}
            transparent
            opacity={0.45}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group scale={1.12}>
      {/* Stage 0: Subtle Recessed Construction Site Pad */}
      <mesh position={[0, 0.028, 0]} receiveShadow>
        <boxGeometry args={[1.7, 0.055, 1.7]} />
        <meshStandardMaterial color={SLATE} roughness={0.78} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.058, 0]} receiveShadow>
        <boxGeometry args={[1.52, 0.014, 1.52]} />
        <meshStandardMaterial map={tex.padDeck} roughness={0.72} metalness={0.32} />
      </mesh>

      {stage === 0 && (
        <group>
          {[
            [-0.68, 0.09, -0.68],
            [0.68, 0.09, -0.68],
            [-0.68, 0.09, 0.68],
            [0.68, 0.09, 0.68],
          ].map((pos, i) => (
            <mesh key={`mk-${i}`} position={pos as [number, number, number]}>
              <boxGeometry args={[0.08, 0.05, 0.08]} />
              <meshStandardMaterial
                color={isSelected ? CYAN_GLOW : AMBER}
                emissive={isSelected ? CYAN_GLOW : AMBER}
                emissiveIntensity={0.4}
                roughness={0.4}
              />
            </mesh>
          ))}
        </group>
      )}

      {(isSelected || isBuildingNow) && (
        <mesh position={[0, 0.064, 0]}>
          <boxGeometry args={[1.78, 0.016, 1.78]} />
          <meshStandardMaterial
            color={isBuildingNow ? AMBER_GLOW : CYAN_GLOW}
            emissive={isBuildingNow ? AMBER_GLOW : CYAN_GLOW}
            emissiveIntensity={0.75}
          />
        </mesh>
      )}

      {/* Stage 1: Foundation Plinth, Entry Stairs & Corner Bollards */}
      <AnimatedStage visible={stage >= 1} initialSettled={initialCompleteRef.current}>
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.54, 0.075, 1.54]} />
          <meshStandardMaterial color={SLATE} roughness={0.65} metalness={0.48} />
        </mesh>
        <mesh position={[0, 0.07, 0.82]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.045, 0.16]} />
          <meshStandardMaterial color={CERAMIC_ALT} roughness={0.72} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.105, 0.75]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.045, 0.12]} />
          <meshStandardMaterial color={CERAMIC} roughness={0.68} metalness={0.2} />
        </mesh>
        {[
          [-0.7, 0.165, 0.7],
          [0.7, 0.165, 0.7],
          [-0.7, 0.165, -0.7],
          [0.7, 0.165, -0.7],
        ].map((pos, i) => (
          <mesh key={`bol-${i}`} position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.075, 0.095, 0.075]} />
            <meshStandardMaterial color={isBuildingNow ? AMBER : '#4b5a6e'} roughness={0.48} metalness={0.62} />
          </mesh>
        ))}
      </AnimatedStage>

      {/* Stage 2: Steel Framing Columns & Crossbeams (visible before shell encloses) */}
      <AnimatedStage visible={stage >= 2 && stage < 4} initialSettled={initialCompleteRef.current}>
        {[
          [-0.6, 0.42, -0.58],
          [0.6, 0.42, -0.58],
          [-0.6, 0.42, 0.46],
          [0.6, 0.42, 0.46],
        ].map((pos, i) => (
          <mesh key={`col-${i}`} position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.08, 0.6, 0.08]} />
            <meshStandardMaterial color={CERAMIC_ALT} roughness={0.42} metalness={0.68} />
          </mesh>
        ))}
        <mesh position={[0, 0.7, -0.58]} castShadow>
          <boxGeometry args={[1.28, 0.06, 0.08]} />
          <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.7, 0.46]} castShadow>
          <boxGeometry args={[1.28, 0.06, 0.08]} />
          <meshStandardMaterial color={AMBER} roughness={0.48} metalness={0.4} />
        </mesh>
        <mesh position={[0.52, 0.18, 0.5]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.18]} />
          <meshStandardMaterial map={tex.woodPlank} roughness={0.65} metalness={0.35} />
        </mesh>
      </AnimatedStage>

      {/* Stage 3: Partial Lower Wall Wings & Core Equipment rising */}
      <AnimatedStage visible={stage >= 3 && stage < 4} initialSettled={initialCompleteRef.current}>
        <mesh position={[-0.44, 0.28, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.3, 0.86]} />
          <meshStandardMaterial map={tex.wallPanel} roughness={0.55} metalness={0.22} />
        </mesh>
        <mesh position={[0.44, 0.28, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.3, 0.86]} />
          <meshStandardMaterial map={tex.wallPanel} roughness={0.55} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.24, -0.06]} castShadow>
          <cylinderGeometry args={[0.2, 0.22, 0.22, 8]} />
          <meshStandardMaterial color={SLATE} roughness={0.45} metalness={0.68} />
        </mesh>
      </AnimatedStage>

      {/* Stage 4–6: Signature Architectural Body */}
      <SignatureBuildingBody
        kind={kind}
        isComplete={isComplete}
        isNight={isNight}
        stage={stage}
        initialSettled={initialCompleteRef.current}
      />

      {/* Stage 5+: Ground Service Equipment Crates */}
      <AnimatedStage visible={stage >= 5} initialSettled={initialCompleteRef.current}>
        <mesh position={[0.6, 0.19, 0.56]} castShadow>
          <boxGeometry args={[0.17, 0.13, 0.17]} />
          <meshStandardMaterial map={tex.woodPlank} roughness={0.62} metalness={0.38} />
        </mesh>
        <mesh position={[-0.62, 0.18, 0.58]} castShadow>
          <boxGeometry args={[0.15, 0.11, 0.15]} />
          <meshStandardMaterial map={tex.hazardStripe} roughness={0.55} metalness={0.3} />
        </mesh>
      </AnimatedStage>

      {/* Stage 6: Restrained Warm Amber Practical Glow on Completed Building */}
      {isComplete && (
        <pointLight
          position={[0, 0.55, 0.72]}
          intensity={isNight ? 1.8 : 0.45}
          distance={3.4}
          color={AMBER_GLOW}
        />
      )}

      {isCelebrating && <CompletionBurstFX />}

      {isBuildingNow && !isComplete && (
        <ActiveConstructionFX pct={pct} isNight={isNight} laserColor={subjectColor} />
      )}

      {(isBuildingNow || (stage >= 1 && !isComplete)) && (
        <DetailedPixelCrane isNight={isNight} isActive={isBuildingNow} laserColor={subjectColor} />
      )}
    </group>
  );
};
