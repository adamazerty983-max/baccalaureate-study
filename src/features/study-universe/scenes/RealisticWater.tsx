import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryBiome } from '../sanctuaryTypes';

interface RealisticWaterProps {
  biome: SanctuaryBiome;
  isNight: boolean;
  length?: number;
  width?: number;
  reducedMotion?: boolean;
}

function getWaterColors(biome: SanctuaryBiome, isNight: boolean) {
  switch (biome) {
    case 'volcanic':
      return {
        deep: new THREE.Color('#4a1608'),
        shallow: new THREE.Color('#b83e12'),
        foam: new THREE.Color('#ffab40'),
        glint: new THREE.Color('#ffd580'),
        bed: '#1c1210',
        isLava: 1.0,
      };
    case 'crystal':
      return {
        deep: new THREE.Color('#221847'),
        shallow: new THREE.Color('#5a429e'),
        foam: new THREE.Color('#90e0ff'),
        glint: new THREE.Color('#d0c4ff'),
        bed: '#181329',
        isLava: 0.0,
      };
    case 'snow':
      return {
        deep: new THREE.Color(isNight ? '#1b3b59' : '#2a5d85'),
        shallow: new THREE.Color(isNight ? '#3d799e' : '#65a7cc'),
        foam: new THREE.Color('#dff2ff'),
        glint: new THREE.Color('#ffffff'),
        bed: '#1d2d3d',
        isLava: 0.0,
      };
    case 'desert':
      return {
        deep: new THREE.Color(isNight ? '#143c47' : '#1d6875'),
        shallow: new THREE.Color(isNight ? '#2c757d' : '#45a8a3'),
        foam: new THREE.Color('#d9f5f0'),
        glint: new THREE.Color('#ffe9bf'),
        bed: '#403428',
        isLava: 0.0,
      };
    default:
      // Lush Nova Terra: crisp alpine river teal-blue with sunlit caustics
      return {
        deep: new THREE.Color(isNight ? '#0e2d40' : '#124e66'),
        shallow: new THREE.Color(isNight ? '#21697d' : '#2e99a8'),
        foam: new THREE.Color(isNight ? '#9bd8e6' : '#e4f7fa'),
        glint: new THREE.Color(isNight ? '#b5dcff' : '#fff6de'),
        bed: '#162830',
        isLava: 0.0,
      };
  }
}

/**
 * Lightweight animated GLSL river/canal water surface with:
 * - recessed dark riverbed beneath a semi-transparent flowing surface
 * - dual intersecting ripple waves + caustics shimmer
 * - edge depth absorption & animated shoreline foam along retaining banks
 * - directional specular highlight matched to day/night & biome
 */
export const RealisticWater: React.FC<RealisticWaterProps> = ({
  biome,
  isNight,
  length = 9.6,
  width = 1.24,
  reducedMotion = false,
}) => {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const palette = useMemo(() => getWaterColors(biome, isNight), [biome, isNight]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: palette.deep },
      uShallow: { value: palette.shallow },
      uFoam: { value: palette.foam },
      uGlint: { value: palette.glint },
      uIsLava: { value: palette.isLava },
      uNight: { value: isNight ? 1.0 : 0.0 },
    }),
    [palette, isNight]
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uDeep.value.copy(palette.deep);
    matRef.current.uniforms.uShallow.value.copy(palette.shallow);
    matRef.current.uniforms.uFoam.value.copy(palette.foam);
    matRef.current.uniforms.uGlint.value.copy(palette.glint);
    matRef.current.uniforms.uIsLava.value = palette.isLava;
    matRef.current.uniforms.uNight.value = isNight ? 1.0 : 0.0;
  }, [palette, isNight]);

  useFrame(({ clock }) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  // Scattered subtle riverbed stones visible beneath translucent water
  const pebbles = useMemo(
    () => [
      [-0.32, -3.6, 0.14],
      [0.22, -2.5, 0.16],
      [-0.18, -1.2, 0.12],
      [0.34, 0.4, 0.15],
      [-0.28, 1.8, 0.18],
      [0.18, 2.9, 0.13],
      [-0.22, 3.9, 0.15],
    ],
    []
  );

  return (
    <group>
      {/* Recessed dark riverbed */}
      <mesh position={[0, -0.065, 0]} receiveShadow>
        <boxGeometry args={[width, 0.04, length]} />
        <meshStandardMaterial color={palette.bed} roughness={0.96} metalness={0.05} />
      </mesh>

      {/* Riverbed stones for real depth perception */}
      {pebbles.map(([px, pz, s], i) => (
        <mesh key={`pebble-${i}`} position={[px, -0.04, pz]} rotation={[0.2, i * 1.1, 0.1]} scale={[s * 1.3, s * 0.45, s]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={biome === 'volcanic' ? '#2e201d' : '#2a3d45'} roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Flowing animated GLSL water surface */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, length, 16, 48]} />
        <shaderMaterial
          ref={matRef}
          transparent
          uniforms={uniforms}
          vertexShader={/* glsl */ `
            uniform float uTime;
            varying vec2 vUv;
            varying float vWave;
            void main() {
              vUv = uv;
              vec3 p = position;
              float w1 = sin(p.y * 3.4 - uTime * 2.1 + p.x * 2.6) * 0.014;
              float w2 = cos(p.y * 6.2 - uTime * 1.5 - p.x * 4.2) * 0.008;
              p.z += w1 + w2;
              vWave = (w1 + w2) * 42.0;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `}
          fragmentShader={/* glsl */ `
            uniform float uTime;
            uniform vec3 uDeep;
            uniform vec3 uShallow;
            uniform vec3 uFoam;
            uniform vec3 uGlint;
            uniform float uIsLava;
            uniform float uNight;
            varying vec2 vUv;
            varying float vWave;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float noise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              float a = hash(i);
              float b = hash(i + vec2(1.0, 0.0));
              float c = hash(i + vec2(0.0, 1.0));
              float d = hash(i + vec2(1.0, 1.0));
              return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            void main() {
              // Distance to banks (u=0 or u=1) and canal ends (v=0 or v=1)
              float edgeX = min(vUv.x, 1.0 - vUv.x) * 2.0;
              float edgeY = min(vUv.y, 1.0 - vUv.y) * 8.0;
              float edge = min(edgeX, edgeY);

              // Dual flowing current layers
              vec2 flowA = vec2(vUv.x * 4.2, vUv.y * 16.0 - uTime * 0.55);
              vec2 flowB = vec2(vUv.x * 6.8 + 1.7, vUv.y * 22.0 - uTime * 0.85);
              float n1 = noise(flowA);
              float n2 = noise(flowB);
              float caustics = smoothstep(0.56, 0.88, (n1 * 0.55 + n2 * 0.45));

              // Depth color absorption
              float depthMask = smoothstep(0.02, 0.65, edge);
              vec3 col = mix(uShallow, uDeep, depthMask);

              // Subtle flowing caustics / molten veins
              col = mix(col, uFoam * (uIsLava > 0.5 ? 1.25 : 0.85), caustics * (uIsLava > 0.5 ? 0.62 : 0.28));

              // Crisp animated shoreline foam along retaining stone walls & canal ends
              float foamNoise = noise(vec2(vUv.x * 12.0, vUv.y * 26.0 - uTime * 0.45));
              float shoreLine = 1.0 - smoothstep(0.0, 0.16 + foamNoise * 0.08, edge);
              col = mix(col, uFoam, shoreLine * (uIsLava > 0.5 ? 0.72 : 0.68));

              // Restrained current ripple specular glint
              float glint = smoothstep(0.45, 0.95, vWave + n2 * 0.4) * (1.0 - uNight * 0.45);
              col += uGlint * glint * (uIsLava > 0.5 ? 0.35 : 0.22);

              float alpha = uIsLava > 0.5 ? 0.98 : mix(0.88, 0.76, depthMask);
              gl_FragColor = vec4(col, alpha);
            }
          `}
        />
      </mesh>
    </group>
  );
};
