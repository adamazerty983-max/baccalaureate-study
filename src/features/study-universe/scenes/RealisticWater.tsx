import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryBiome } from '../sanctuaryTypes';

interface RealisticWaterProps {
  biome: SanctuaryBiome;
  isNight: boolean;
  length?: number;
  width?: number;
}

function getWaterPalette(biome: SanctuaryBiome, isNight: boolean) {
  switch (biome) {
    case 'volcanic':
      return {
        deep: new THREE.Color('#4a1406'),
        mid: new THREE.Color('#9e2f0e'),
        shallow: new THREE.Color('#d95e1a'),
        foam: new THREE.Color('#ffc14d'),
        glint: new THREE.Color('#ffe599'),
        bed: '#1f120e',
        isLava: 1.0,
      };
    case 'crystal':
      return {
        deep: new THREE.Color('#1d1345'),
        mid: new THREE.Color('#3f2c85'),
        shallow: new THREE.Color('#6b54b8'),
        foam: new THREE.Color('#99ebff'),
        glint: new THREE.Color('#e0d6ff'),
        bed: '#161029',
        isLava: 0.0,
      };
    case 'snow':
      return {
        deep: new THREE.Color(isNight ? '#163859' : '#1f5480'),
        mid: new THREE.Color(isNight ? '#2a648f' : '#3c85b5'),
        shallow: new THREE.Color(isNight ? '#5897bd' : '#7ec2e3'),
        foam: new THREE.Color('#eef7ff'),
        glint: new THREE.Color('#ffffff'),
        bed: '#1c2f40',
        isLava: 0.0,
      };
    case 'desert':
      return {
        deep: new THREE.Color(isNight ? '#103b45' : '#175e6b'),
        mid: new THREE.Color(isNight ? '#1e6970' : '#2c9394'),
        shallow: new THREE.Color(isNight ? '#409694' : '#65bfb5'),
        foam: new THREE.Color('#e6faf6'),
        glint: new THREE.Color('#ffefc7'),
        bed: '#3b3022',
        isLava: 0.0,
      };
    default:
      // Crisp natural alpine-teal river matching project sci-fi aesthetic
      return {
        deep: new THREE.Color(isNight ? '#0a2a40' : '#0d4663'),
        mid: new THREE.Color(isNight ? '#155470' : '#1e7894'),
        shallow: new THREE.Color(isNight ? '#2f8da3' : '#4ab0bf'),
        foam: new THREE.Color(isNight ? '#bceaf2' : '#eefbff'),
        glint: new THREE.Color(isNight ? '#c8e4ff' : '#fff8e3'),
        bed: '#122630',
        isLava: 0.0,
      };
  }
}

/**
 * Natural flowing river shader with smooth vertex swells, layered directional ripples,
 * realistic shallow-to-deep absorption, soft bank foam, sky specular glints, and
 * a delicate cascading waterfall curtain over the front floating-island rim.
 */
export const RealisticWater: React.FC<RealisticWaterProps> = ({
  biome,
  isNight,
  length = 13.6,
  width = 1.38,
}) => {
  const surfaceMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const fallMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const palette = useMemo(() => getWaterColorsAndUpdate(biome, isNight), [biome, isNight]);

  const surfaceUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: palette.deep },
      uMid: { value: palette.mid },
      uShallow: { value: palette.shallow },
      uFoam: { value: palette.foam },
      uGlint: { value: palette.glint },
      uIsLava: { value: palette.isLava },
      uNight: { value: isNight ? 1.0 : 0.0 },
    }),
    [palette, isNight]
  );

  const fallUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMid: { value: palette.mid },
      uShallow: { value: palette.shallow },
      uFoam: { value: palette.foam },
      uIsLava: { value: palette.isLava },
    }),
    [palette]
  );

  useEffect(() => {
    if (surfaceMatRef.current) {
      surfaceMatRef.current.uniforms.uDeep.value.copy(palette.deep);
      surfaceMatRef.current.uniforms.uMid.value.copy(palette.mid);
      surfaceMatRef.current.uniforms.uShallow.value.copy(palette.shallow);
      surfaceMatRef.current.uniforms.uFoam.value.copy(palette.foam);
      surfaceMatRef.current.uniforms.uGlint.value.copy(palette.glint);
      surfaceMatRef.current.uniforms.uIsLava.value = palette.isLava;
      surfaceMatRef.current.uniforms.uNight.value = isNight ? 1.0 : 0.0;
    }
    if (fallMatRef.current) {
      fallMatRef.current.uniforms.uMid.value.copy(palette.mid);
      fallMatRef.current.uniforms.uShallow.value.copy(palette.shallow);
      fallMatRef.current.uniforms.uFoam.value.copy(palette.foam);
      fallMatRef.current.uniforms.uIsLava.value = palette.isLava;
    }
  }, [palette, isNight]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (surfaceMatRef.current) surfaceMatRef.current.uniforms.uTime.value = t;
    if (fallMatRef.current) fallMatRef.current.uniforms.uTime.value = t;
  });

  const stones = useMemo(
    () => [
      [-0.36, -5.2, 0.16],
      [0.28, -3.9, 0.14],
      [-0.24, -2.1, 0.17],
      [0.34, -0.5, 0.13],
      [-0.32, 1.3, 0.16],
      [0.24, 2.8, 0.18],
      [-0.28, 4.4, 0.15],
      [0.3, 5.8, 0.14],
    ],
    []
  );

  return (
    <group>
      {/* Recessed dark riverbed with sculpted pebbles */}
      <mesh position={[0, -0.075, 0]} receiveShadow>
        <boxGeometry args={[width, 0.05, length]} />
        <meshStandardMaterial color={palette.bed} roughness={0.96} metalness={0.04} />
      </mesh>
      {stones.map(([px, pz, s], i) => (
        <mesh
          key={`stone-${i}`}
          position={[px, -0.045, pz]}
          rotation={[0.2, i * 1.15, 0.08]}
          scale={[s * 1.35, s * 0.42, s]}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={biome === 'volcanic' ? '#2e1d19' : '#283f4a'}
            roughness={0.92}
            flatShading
          />
        </mesh>
      ))}

      {/* Flowing animated GLSL river surface (ALWAYS animates!) */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, length, 10, 32]} />
        <shaderMaterial
          ref={surfaceMatRef}
          transparent
          uniforms={surfaceUniforms}
          vertexShader={/* glsl */ `
            uniform float uTime;
            varying vec2 vUv;
            varying float vH;
            varying float vSlope;
            void main() {
              vUv = uv;
              vec3 p = position;
              float flow = uTime * 2.2;
              float w1 = sin(p.y * 2.8 + flow + p.x * 2.1) * 0.015;
              float w2 = sin(p.y * 5.2 + flow * 1.35 - p.x * 3.8) * 0.008;
              float w3 = cos(p.x * 6.5 - uTime * 1.4 + p.y * 3.4) * 0.005;
              p.z += w1 + w2 + w3;
              vH = (w1 + w2 + w3) * 38.0;
              vSlope = cos(p.y * 2.8 + flow + p.x * 2.1) * 0.55 + cos(p.y * 5.2 + flow * 1.35 - p.x * 3.8) * 0.45;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `}
          fragmentShader={/* glsl */ `
            uniform float uTime;
            uniform vec3 uDeep;
            uniform vec3 uMid;
            uniform vec3 uShallow;
            uniform vec3 uFoam;
            uniform vec3 uGlint;
            uniform float uIsLava;
            uniform float uNight;
            varying vec2 vUv;
            varying float vH;
            varying float vSlope;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float vnoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }

            void main() {
              float distBank = min(vUv.x, 1.0 - vUv.x) * 2.0;
              float distLip = vUv.y; // 0 is front waterfall edge, 1 is back cliff

              // Layered downstream currents (smooth organic streaks, no grid artifacts)
              vec2 uv1 = vec2(vUv.x * 3.6, vUv.y * 14.0 + uTime * 0.85);
              vec2 uv2 = vec2(vUv.x * 6.4 + 2.3, vUv.y * 20.0 + uTime * 1.25);
              float n1 = vnoise(uv1);
              float n2 = vnoise(uv2);
              float fbm = n1 * 0.62 + n2 * 0.38;

              // Depth color gradient from translucent shallow edges to rich deep center
              float depthMask = smoothstep(0.0, 0.72, distBank);
              vec3 col = mix(uShallow, uMid, smoothstep(0.0, 0.42, depthMask));
              col = mix(col, uDeep, smoothstep(0.35, 0.95, depthMask));

              // Delicate flowing current streaks & sun caustics
              float streak = smoothstep(0.58, 0.86, fbm);
              col = mix(col, uFoam * (uIsLava > 0.5 ? 1.25 : 0.9), streak * (uIsLava > 0.5 ? 0.68 : 0.24));

              // Organic animated bank foam
              float shoreFoam = 1.0 - smoothstep(0.0, 0.14 + n2 * 0.08, distBank);
              col = mix(col, uFoam, shoreFoam * (uIsLava > 0.5 ? 0.75 : 0.62));

              // Bright cascading lip foam where water pours over the front rim
              float lipFoam = 1.0 - smoothstep(0.0, 0.065 + n1 * 0.03, distLip);
              col = mix(col, uFoam, lipFoam * 0.85);

              // Natural directional wave crest highlights
              float sunSpec = smoothstep(0.28, 0.92, vSlope * 0.6 + vH * 0.4 + n2 * 0.25);
              col += uGlint * sunSpec * (uIsLava > 0.5 ? 0.32 : (uNight > 0.5 ? 0.18 : 0.32));

              float alpha = uIsLava > 0.5 ? 0.98 : mix(0.92, 0.78, depthMask);
              gl_FragColor = vec4(col, alpha);
            }
          `}
        />
      </mesh>

      {/* Delicate Cascading Waterfall Curtain dropping off the front floating edge into space */}
      <mesh position={[0, -0.78, length * 0.5 + 0.04]}>
        <planeGeometry args={[width * 0.98, 1.62, 6, 10]} />
        <shaderMaterial
          ref={fallMatRef}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          uniforms={fallUniforms}
          vertexShader={/* glsl */ `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={/* glsl */ `
            uniform float uTime;
            uniform vec3 uMid;
            uniform vec3 uShallow;
            uniform vec3 uFoam;
            uniform float uIsLava;
            varying vec2 vUv;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float vnoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }

            void main() {
              float s1 = vnoise(vec2(vUv.x * 9.0, vUv.y * 4.5 + uTime * 2.4));
              float s2 = vnoise(vec2(vUv.x * 16.0 + 3.1, vUv.y * 7.0 + uTime * 3.1));
              float streams = smoothstep(0.32, 0.85, s1 * 0.6 + s2 * 0.4);
              vec3 col = mix(uMid, uShallow, vUv.y);
              col = mix(col, uFoam, streams * (uIsLava > 0.5 ? 0.72 : 0.62) + smoothstep(0.84, 1.0, vUv.y) * 0.6);
              float bottomFade = smoothstep(0.0, 0.38, vUv.y);
              float sideFade = smoothstep(0.0, 0.1, min(vUv.x, 1.0 - vUv.x));
              float alpha = bottomFade * sideFade * (uIsLava > 0.5 ? 0.92 : mix(0.55, 0.88, streams));
              gl_FragColor = vec4(col, alpha);
            }
          `}
        />
      </mesh>
    </group>
  );
};

function getWaterColorsAndUpdate(biome: SanctuaryBiome, isNight: boolean) {
  return getWaterPalette(biome, isNight);
}
