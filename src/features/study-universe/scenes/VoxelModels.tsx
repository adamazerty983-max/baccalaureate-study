import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SanctuaryElementKind } from '../sanctuaryTypes';

export interface VoxelSpec {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  nightGlow?: boolean;
  glowColor?: string;
}

export const COZY_VOXEL_PALETTE = {
  woodLight: '#d4a373',
  woodMid: '#b5835a',
  woodDark: '#7f5539',
  creamWall: '#f5ebe0',
  warmPlaster: '#ede0d4',
  stoneLight: '#cbd5e1',
  stoneMid: '#94a3b8',
  stoneDark: '#64748b',
  roofTerracotta: '#d97757',
  roofTeal: '#52998e',
  roofSlate: '#5c6b8a',
  foliageMint: '#7fb685',
  foliagePine: '#4d8560',
  foliageBlossom: '#e8a5b8',
  waterDay: '#7ec8e3',
  waterNight: '#3b6e8c',
  glass: '#bae6fd',
  amberGlow: '#fbbf24',
  emberGlow: '#f97316',
  snow: '#f1f5f9',
  fabricIndigo: '#6366f1',
  fabricRose: '#e17b84',
} as const;

function buildElementVoxels(kind: SanctuaryElementKind): VoxelSpec[] {
  const P = COZY_VOXEL_PALETTE;
  switch (kind) {
    case 'desk':
      return [
        // Desk legs & top
        { pos: [-0.42, 0.22, -0.22], size: [0.12, 0.44, 0.12], color: P.woodDark },
        { pos: [0.42, 0.22, -0.22], size: [0.12, 0.44, 0.12], color: P.woodDark },
        { pos: [-0.42, 0.22, 0.22], size: [0.12, 0.44, 0.12], color: P.woodDark },
        { pos: [0.42, 0.22, 0.22], size: [0.12, 0.44, 0.12], color: P.woodDark },
        { pos: [0, 0.48, 0], size: [1.05, 0.12, 0.62], color: P.woodLight },
        // Chair
        { pos: [0, 0.22, 0.48], size: [0.38, 0.12, 0.34], color: P.woodMid },
        { pos: [0, 0.44, 0.62], size: [0.38, 0.36, 0.08], color: P.woodMid },
        // Open book & mug
        { pos: [-0.12, 0.58, 0.04], size: [0.34, 0.08, 0.24], color: P.creamWall },
        { pos: [0.22, 0.6, 0.1], size: [0.12, 0.14, 0.12], color: P.roofTeal },
        // Warm lamp
        { pos: [0.34, 0.68, -0.14], size: [0.08, 0.28, 0.08], color: P.stoneDark },
        { pos: [0.34, 0.86, -0.14], size: [0.24, 0.16, 0.24], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'bookshelf':
      return [
        { pos: [0, 0.56, -0.12], size: [1.0, 1.12, 0.36], color: P.woodDark },
        { pos: [0, 0.12, -0.06], size: [0.88, 0.08, 0.34], color: P.woodLight },
        { pos: [0, 0.54, -0.06], size: [0.88, 0.08, 0.34], color: P.woodLight },
        { pos: [0, 0.96, -0.06], size: [0.88, 0.08, 0.34], color: P.woodLight },
        // Books row 1 & 2
        { pos: [-0.24, 0.3, -0.02], size: [0.28, 0.26, 0.22], color: P.fabricIndigo },
        { pos: [0.16, 0.3, -0.02], size: [0.34, 0.24, 0.22], color: P.roofTeal },
        { pos: [-0.18, 0.72, -0.02], size: [0.36, 0.26, 0.22], color: P.roofTerracotta },
        { pos: [0.22, 0.72, -0.02], size: [0.24, 0.22, 0.22], color: P.amberGlow },
        // Top plant
        { pos: [-0.26, 1.18, -0.06], size: [0.18, 0.16, 0.18], color: P.foliageMint },
      ];

    case 'hearth':
      return [
        { pos: [0, 0.12, 0], size: [1.05, 0.24, 0.72], color: P.stoneMid },
        { pos: [-0.36, 0.54, -0.05], size: [0.26, 0.62, 0.54], color: P.stoneLight },
        { pos: [0.36, 0.54, -0.05], size: [0.26, 0.62, 0.54], color: P.stoneLight },
        { pos: [0, 0.54, -0.22], size: [0.54, 0.62, 0.22], color: P.stoneDark },
        // Glowing embers
        { pos: [0, 0.34, 0.02], size: [0.38, 0.22, 0.24], color: P.emberGlow, nightGlow: true, glowColor: P.emberGlow },
        // Mantle & chimney
        { pos: [0, 0.92, -0.02], size: [1.06, 0.14, 0.6], color: P.woodDark },
        { pos: [0, 1.24, -0.14], size: [0.46, 0.52, 0.36], color: P.stoneMid },
      ];

    case 'garden':
      return [
        // Stepping stone + flower bed
        { pos: [-0.24, 0.06, 0.22], size: [0.36, 0.1, 0.36], color: P.stoneLight },
        { pos: [0.24, 0.08, 0.22], size: [0.42, 0.14, 0.36], color: P.woodMid },
        { pos: [0.24, 0.2, 0.22], size: [0.34, 0.12, 0.28], color: P.foliageBlossom },
        // Two voxel pine trees
        { pos: [-0.26, 0.28, -0.18], size: [0.16, 0.52, 0.16], color: P.woodDark },
        { pos: [-0.26, 0.64, -0.18], size: [0.58, 0.36, 0.58], color: P.foliagePine },
        { pos: [-0.26, 0.94, -0.18], size: [0.4, 0.32, 0.4], color: P.foliageMint },
        { pos: [0.28, 0.24, -0.22], size: [0.14, 0.42, 0.14], color: P.woodDark },
        { pos: [0.28, 0.56, -0.22], size: [0.46, 0.36, 0.46], color: P.foliageMint },
      ];

    case 'cabin':
      return [
        // Base & walls
        { pos: [0, 0.1, 0], size: [1.34, 0.2, 1.18], color: P.stoneMid },
        { pos: [0, 0.54, 0], size: [1.18, 0.68, 1.02], color: P.woodMid },
        // Door & glowing windows
        { pos: [0, 0.44, 0.52], size: [0.26, 0.46, 0.06], color: P.woodDark },
        { pos: [-0.36, 0.56, 0.52], size: [0.22, 0.22, 0.06], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0.36, 0.56, 0.52], size: [0.22, 0.22, 0.06], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0.6, 0.56, 0], size: [0.06, 0.24, 0.3], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        // Pitched voxel roof
        { pos: [0, 0.96, 0], size: [1.34, 0.18, 1.16], color: P.roofTerracotta },
        { pos: [0, 1.14, 0], size: [0.96, 0.18, 0.84], color: P.roofTerracotta },
        { pos: [0, 1.3, 0], size: [0.56, 0.16, 0.52], color: P.roofTerracotta },
        // Chimney
        { pos: [-0.36, 1.34, -0.22], size: [0.2, 0.44, 0.2], color: P.stoneDark },
      ];

    case 'bridge':
      return [
        { pos: [-0.52, 0.14, 0], size: [0.26, 0.22, 0.66], color: P.woodDark },
        { pos: [0.52, 0.14, 0], size: [0.26, 0.22, 0.66], color: P.woodDark },
        { pos: [-0.26, 0.26, 0], size: [0.32, 0.12, 0.68], color: P.woodLight },
        { pos: [0.26, 0.26, 0], size: [0.32, 0.12, 0.68], color: P.woodLight },
        { pos: [0, 0.34, 0], size: [0.4, 0.12, 0.68], color: P.woodLight },
        // Railings
        { pos: [0, 0.54, -0.3], size: [1.08, 0.08, 0.08], color: P.woodMid },
        { pos: [0, 0.54, 0.3], size: [1.08, 0.08, 0.08], color: P.woodMid },
        { pos: [-0.46, 0.42, -0.3], size: [0.08, 0.34, 0.08], color: P.woodDark },
        { pos: [0.46, 0.42, 0.3], size: [0.08, 0.34, 0.08], color: P.woodDark },
      ];

    case 'bench':
      return [
        // Stone pad + bench
        { pos: [0, 0.06, 0], size: [1.0, 0.1, 0.72], color: P.stoneLight },
        { pos: [-0.14, 0.24, 0.06], size: [0.64, 0.1, 0.28], color: P.woodLight },
        { pos: [-0.14, 0.44, -0.06], size: [0.64, 0.28, 0.08], color: P.woodMid },
        // Lantern post
        { pos: [0.36, 0.52, -0.14], size: [0.1, 0.94, 0.1], color: P.stoneDark },
        { pos: [0.36, 1.04, -0.14], size: [0.22, 0.2, 0.22], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'boat':
      return [
        // Dock post + plank
        { pos: [-0.46, 0.18, -0.18], size: [0.26, 0.28, 0.52], color: P.woodDark },
        // Boat hull
        { pos: [0.12, 0.14, 0.06], size: [0.84, 0.18, 0.44], color: P.woodMid },
        { pos: [0.12, 0.24, 0.06], size: [0.52, 0.12, 0.3], color: P.creamWall },
        // Mast / lantern or sail
        { pos: [0.18, 0.58, 0.06], size: [0.08, 0.64, 0.08], color: P.woodDark },
        { pos: [0.28, 0.68, 0.06], size: [0.06, 0.44, 0.34], color: P.creamWall },
        { pos: [-0.46, 0.44, -0.18], size: [0.14, 0.14, 0.14], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'greenhouse':
      return [
        { pos: [0, 0.12, 0], size: [1.26, 0.24, 1.04], color: P.stoneLight },
        // Glass walls
        { pos: [0, 0.56, 0], size: [1.14, 0.64, 0.92], color: P.glass },
        // Interior greenery visible through glass
        { pos: [-0.28, 0.46, 0], size: [0.34, 0.38, 0.56], color: P.foliageMint },
        { pos: [0.26, 0.5, 0], size: [0.34, 0.46, 0.56], color: P.foliagePine },
        // Roof frame
        { pos: [0, 0.96, 0], size: [1.2, 0.16, 0.98], color: P.roofTeal },
        { pos: [0, 1.12, 0], size: [0.76, 0.16, 0.66], color: P.glass },
        { pos: [0, 0.64, 0], size: [0.22, 0.14, 0.22], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'fountain':
      return [
        { pos: [0, 0.12, 0], size: [1.08, 0.22, 1.08], color: P.stoneLight },
        { pos: [0, 0.24, 0], size: [0.84, 0.08, 0.84], color: P.waterDay },
        { pos: [0, 0.46, 0], size: [0.26, 0.44, 0.26], color: P.stoneMid },
        { pos: [0, 0.72, 0], size: [0.46, 0.12, 0.46], color: P.stoneLight },
        { pos: [0, 0.9, 0], size: [0.16, 0.24, 0.16], color: P.waterDay, nightGlow: true, glowColor: P.glass },
      ];

    case 'cafe':
      return [
        { pos: [0, 0.1, 0], size: [1.34, 0.2, 1.16], color: P.stoneLight },
        { pos: [0, 0.54, 0], size: [1.18, 0.7, 0.96], color: P.warmPlaster },
        // Striped awning
        { pos: [0, 0.72, 0.58], size: [1.04, 0.14, 0.28], color: P.roofTerracotta },
        // Warm cafe window
        { pos: [0, 0.44, 0.5], size: [0.78, 0.36, 0.06], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        // Roof & coffee sign cube
        { pos: [0, 0.98, 0], size: [1.26, 0.18, 1.04], color: P.woodDark },
        { pos: [0.34, 1.2, 0.24], size: [0.22, 0.26, 0.22], color: P.creamWall },
        // Outdoor table
        { pos: [-0.36, 0.24, 0.66], size: [0.24, 0.22, 0.24], color: P.woodLight },
      ];

    case 'library':
      return [
        { pos: [0, 0.12, 0], size: [1.46, 0.24, 1.24], color: P.stoneMid },
        { pos: [0, 0.64, 0], size: [1.32, 0.82, 1.08], color: P.creamWall },
        // Columns & entrance
        { pos: [-0.46, 0.62, 0.56], size: [0.14, 0.78, 0.14], color: P.stoneLight },
        { pos: [0.46, 0.62, 0.56], size: [0.14, 0.78, 0.14], color: P.stoneLight },
        { pos: [0, 0.52, 0.56], size: [0.34, 0.56, 0.08], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0.68, 0.64, 0], size: [0.06, 0.42, 0.54], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        // Roof dome/pediment
        { pos: [0, 1.14, 0], size: [1.4, 0.2, 1.16], color: P.roofSlate },
        { pos: [0, 1.32, 0], size: [0.88, 0.2, 0.76], color: P.roofTeal },
      ];

    case 'tower':
      return [
        { pos: [0, 0.14, 0], size: [1.04, 0.28, 1.04], color: P.stoneDark },
        { pos: [0, 0.66, 0], size: [0.78, 0.8, 0.78], color: P.warmPlaster },
        { pos: [0, 1.28, 0], size: [0.68, 0.54, 0.68], color: P.creamWall },
        // Glowing clock face
        { pos: [0, 1.32, 0.36], size: [0.34, 0.34, 0.06], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0.36, 1.32, 0], size: [0.06, 0.34, 0.34], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        // Spire
        { pos: [0, 1.66, 0], size: [0.78, 0.22, 0.78], color: P.roofSlate },
        { pos: [0, 1.9, 0], size: [0.46, 0.28, 0.46], color: P.roofTerracotta },
        { pos: [0, 2.16, 0], size: [0.18, 0.26, 0.18], color: P.amberGlow },
      ];

    case 'boardwalk':
      return [
        { pos: [-0.36, 0.14, 0], size: [0.16, 0.28, 0.16], color: P.woodDark },
        { pos: [0.36, 0.14, 0], size: [0.16, 0.28, 0.16], color: P.woodDark },
        { pos: [0, 0.3, 0], size: [1.22, 0.12, 0.68], color: P.woodLight },
        { pos: [-0.48, 0.54, -0.26], size: [0.1, 0.44, 0.1], color: P.woodDark },
        { pos: [-0.48, 0.8, -0.26], size: [0.18, 0.16, 0.18], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'lighthouse':
      return [
        { pos: [0, 0.14, 0], size: [1.0, 0.28, 1.0], color: P.stoneMid },
        { pos: [0, 0.56, 0], size: [0.66, 0.56, 0.66], color: P.creamWall },
        { pos: [0, 1.02, 0], size: [0.56, 0.38, 0.56], color: P.roofTerracotta },
        { pos: [0, 1.38, 0], size: [0.48, 0.36, 0.48], color: P.creamWall },
        { pos: [0, 1.68, 0], size: [0.42, 0.28, 0.42], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0, 1.92, 0], size: [0.52, 0.2, 0.52], color: P.roofSlate },
      ];

    case 'observatory':
      return [
        { pos: [0, 0.12, 0], size: [1.18, 0.24, 1.18], color: P.stoneLight },
        { pos: [0, 0.58, 0], size: [0.94, 0.7, 0.94], color: P.creamWall },
        { pos: [0, 1.06, 0], size: [0.84, 0.32, 0.84], color: P.roofTeal },
        { pos: [0, 1.3, 0], size: [0.54, 0.22, 0.54], color: P.roofSlate },
        { pos: [0.22, 1.18, 0.32], size: [0.18, 0.18, 0.42], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'platform':
      return [
        { pos: [0, 0.12, 0], size: [1.38, 0.24, 0.86], color: P.stoneLight },
        { pos: [0, 0.28, 0], size: [1.34, 0.08, 0.82], color: P.snow },
        { pos: [-0.42, 0.56, -0.24], size: [0.12, 0.52, 0.12], color: P.woodDark },
        { pos: [0.42, 0.56, -0.24], size: [0.12, 0.52, 0.12], color: P.woodDark },
        { pos: [0, 0.86, -0.14], size: [1.16, 0.12, 0.56], color: P.roofSlate },
        { pos: [0.42, 0.62, 0.22], size: [0.18, 0.18, 0.18], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'train':
      return [
        // Tracks
        { pos: [0, 0.06, 0], size: [1.46, 0.1, 0.54], color: P.stoneDark },
        // Carriage
        { pos: [0, 0.42, 0], size: [1.3, 0.58, 0.58], color: P.roofTeal },
        { pos: [0, 0.76, 0], size: [1.34, 0.12, 0.62], color: P.snow },
        // Glowing windows
        { pos: [-0.36, 0.46, 0.3], size: [0.22, 0.22, 0.04], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0, 0.46, 0.3], size: [0.22, 0.22, 0.04], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0.36, 0.46, 0.3], size: [0.22, 0.22, 0.04], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
      ];

    case 'lodge':
    default:
      return [
        { pos: [0, 0.12, 0], size: [1.4, 0.24, 1.2], color: P.stoneMid },
        { pos: [0, 0.6, 0], size: [1.24, 0.74, 1.04], color: P.woodMid },
        { pos: [0, 0.56, 0.54], size: [0.44, 0.44, 0.06], color: P.amberGlow, nightGlow: true, glowColor: P.amberGlow },
        { pos: [0, 1.06, 0], size: [1.38, 0.22, 1.18], color: P.roofSlate },
        { pos: [0, 1.22, 0], size: [1.0, 0.14, 0.88], color: P.snow },
        { pos: [-0.38, 1.38, -0.22], size: [0.22, 0.42, 0.22], color: P.stoneDark },
      ];
  }
}

interface VoxelElementModelProps {
  kind: SanctuaryElementKind;
  progress: number;
  isBuildingNow: boolean;
  isSelected: boolean;
  isLocked: boolean;
  isNight: boolean;
}

export const VoxelElementModel: React.FC<VoxelElementModelProps> = ({
  kind,
  progress,
  isBuildingNow,
  isSelected,
  isLocked,
  isNight,
}) => {
  const craneRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  // Order voxels bottom-to-top so construction grows layer by layer
  const voxels = useMemo(() => {
    const raw = buildElementVoxels(kind);
    return [...raw].sort((a, b) => a.pos[1] - b.pos[1]);
  }, [kind]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (craneRef.current && isBuildingNow) {
      craneRef.current.rotation.y = Math.sin(t * 0.85) * 0.45;
    }
    if (pulseRef.current) {
      const scale = isSelected || isBuildingNow ? 1 + Math.sin(t * 3.0) * 0.04 : 1;
      pulseRef.current.scale.set(scale, 1, scale);
    }
  });

  const clamped = Math.min(1, Math.max(0, progress));
  // Show at least 1 foundation voxel while actively building from 0%
  const visibleCount = clamped >= 1
    ? voxels.length
    : isBuildingNow
      ? Math.max(1, Math.ceil(clamped * voxels.length))
      : Math.floor(clamped * voxels.length);

  if (isLocked) {
    return (
      <group>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[1.3, 0.08, 1.1]} />
          <meshStandardMaterial
            color={isNight ? '#28324d' : '#cbd5e1'}
            transparent
            opacity={0.45}
            roughness={0.9}
          />
        </mesh>
      </group>
    );
  }

  const padColor = isBuildingNow
    ? '#f59e0b'
    : isSelected
      ? '#6366f1'
      : clamped >= 1
        ? '#64748b'
        : '#94a3b8';

  return (
    <group>
      {/* Plot foundation rim */}
      <mesh ref={pulseRef} position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[1.52, 0.06, 1.32]} />
        <meshStandardMaterial
          color={padColor}
          emissive={isBuildingNow || isSelected ? padColor : '#000000'}
          emissiveIntensity={isBuildingNow ? 0.35 : isSelected ? 0.25 : 0}
          roughness={0.85}
        />
      </mesh>

      {/* Corner pegs when plot is empty / under construction */}
      {clamped < 1 && (
        <group>
          {[
            [-0.66, 0.12, -0.56],
            [0.66, 0.12, -0.56],
            [-0.66, 0.12, 0.56],
            [0.66, 0.12, 0.56],
          ].map((p, idx) => (
            <mesh key={idx} position={p as [number, number, number]}>
              <boxGeometry args={[0.08, 0.16, 0.08]} />
              <meshStandardMaterial color={isBuildingNow ? '#fbbf24' : '#b5835a'} roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {/* Layer-by-layer voxel assembly */}
      {voxels.slice(0, visibleCount).map((voxel, index) => {
        const isLastActive = isBuildingNow && clamped < 1 && index === visibleCount - 1;
        const glowActive = Boolean(voxel.nightGlow && (isNight || clamped >= 1));
        return (
          <mesh
            key={index}
            position={voxel.pos}
            castShadow
            receiveShadow
          >
            <boxGeometry args={voxel.size} />
            <meshStandardMaterial
              color={voxel.color}
              roughness={0.78}
              metalness={0.04}
              emissive={
                glowActive
                  ? voxel.glowColor || '#fbbf24'
                  : isLastActive
                    ? '#f59e0b'
                    : '#000000'
              }
              emissiveIntensity={
                glowActive
                  ? isNight
                    ? 0.95
                    : 0.35
                  : isLastActive
                    ? 0.25
                    : 0
              }
            />
          </mesh>
        );
      })}

      {/* Mini Cozy Voxel Construction Crane & Warm Work Light while actively building */}
      {isBuildingNow && clamped < 1 && (
        <group position={[-0.74, 0.06, 0.58]}>
          {/* Crane mast */}
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.1, 1.3, 0.1]} />
            <meshStandardMaterial color="#e09f3e" roughness={0.65} />
          </mesh>
          {/* Rotating boom */}
          <group ref={craneRef} position={[0, 1.28, 0]}>
            <mesh position={[0.38, 0, 0]} castShadow>
              <boxGeometry args={[0.92, 0.1, 0.1]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.6} />
            </mesh>
            {/* Hanging voxel block */}
            <mesh position={[0.68, -0.26, 0]}>
              <boxGeometry args={[0.04, 0.36, 0.04]} />
              <meshStandardMaterial color="#cbd5e1" />
            </mesh>
            <mesh position={[0.68, -0.48, 0]}>
              <boxGeometry args={[0.18, 0.18, 0.18]} />
              <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.45} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
