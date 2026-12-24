import React from 'react';
import { Instance, Instances, OrbitControls } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getPlanetBuildings } from '../catalog';
import type { AssetPalette } from '../assets/models/StudyUniverseAssets';
import { getPlanetAssetPalette } from '../assets/palette';
import { BUILDING_SITE_POSITIONS, BuildingModel } from './BuildingModel';
import type { PlanetDefinition, UniverseGraphicsPreset, UniverseLanguage } from '../types';

interface PlanetSceneProps {
  planet: PlanetDefinition;
  language: UniverseLanguage;
  graphicsPreset: UniverseGraphicsPreset;
  selectedBuildingId?: string;
  progressByBuilding: Record<string, number>;
  completedBuildingIds: string[];
  onSelectBuilding: (buildingId: string) => void;
}

export const PlanetScene: React.FC<PlanetSceneProps> = ({
  planet,
  graphicsPreset,
  selectedBuildingId,
  progressByBuilding,
  completedBuildingIds,
  onSelectBuilding,
}) => {
  const shadows = graphicsPreset === 'high';
  const assetPalette = getPlanetAssetPalette(planet);
  return (
    <>
      <color attach="background" args={['#060a18']} />
      <fog attach="fog" args={['#060a18', 24, 64]} />
      <hemisphereLight args={['#8299c7', '#111626', 0.6]} />
      <directionalLight
        position={[12, 18, 12]}
        intensity={2.45}
        color="#ffe4bd"
        castShadow={shadows}
        shadow-mapSize-width={shadows ? 1024 : 256}
        shadow-mapSize-height={shadows ? 1024 : 256}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-10, 6, -12]} intensity={0.42} color={planet.colors.atmosphere} />
      <PlanetBoard planet={planet} />
      {getPlanetBuildings(planet.id).map(({ id, blueprint }) => {
        const [x, z] = BUILDING_SITE_POSITIONS[blueprint.siteIndex];
        return (
          <ConstructionSite
            key={id}
            id={id}
            position={[x, 0.08, z]}
            kind={blueprint.model}
            progress={Math.min(1, progressByBuilding[id] || 0)}
            isComplete={completedBuildingIds.includes(id)}
            isSelected={selectedBuildingId === id}
            accent={planet.colors.accent}
            palette={assetPalette}
            onSelect={onSelectBuilding}
          />
        );
      })}
      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        enableRotate
        minDistance={9}
        maxDistance={28}
        minPolarAngle={0.55}
        maxPolarAngle={1.34}
        minAzimuthAngle={-1.2}
        maxAzimuthAngle={1.2}
        zoomSpeed={0.72}
        panSpeed={0.55}
        dampingFactor={0.075}
        enableDamping
        target={[0, 0.25, 0]}
      />
    </>
  );
};

const PlanetBoard: React.FC<{ planet: PlanetDefinition }> = ({ planet }) => (
  <group>
    {/* Multi-layered faceted geological underside giving real floating-island mass */}
    <mesh position={[0, -0.45, 0]} receiveShadow>
      <cylinderGeometry args={[5.24, 4.78, 0.85, 16]} />
      <meshStandardMaterial color={planet.colors.surface} roughness={0.94} flatShading />
    </mesh>
    <mesh position={[0, -1.95, 0]} scale={[0.92, 0.38, 0.92]} receiveShadow>
      <icosahedronGeometry args={[4.8, 1]} />
      <meshStandardMaterial color="#1d2733" roughness={0.96} flatShading />
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[5.1, 40]} />
      <meshStandardMaterial color={planet.colors.land} roughness={0.9} side={THREE.DoubleSide} flatShading />
    </mesh>
    <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[5.14, 0.09, 4, 40]} />
      <meshStandardMaterial color={planet.colors.accent} roughness={0.55} metalness={0.18} />
    </mesh>
    <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0.1, 0]}>
      <torusGeometry args={[4.72, 0.014, 3, 64]} />
      <meshBasicMaterial color={planet.colors.atmosphere} transparent opacity={0.42} />
    </mesh>

    <TerrainPatch position={[-1.1, 0.035, 0.75]} scale={[1.45, 0.08, 0.8]} color={planet.colors.accent} />
    <TerrainPatch position={[1.25, 0.04, -0.7]} scale={[1.1, 0.06, 0.92]} color={planet.colors.surface} />
    <TerrainPatch position={[0.5, 0.045, 1.72]} scale={[0.64, 0.05, 0.42]} color={planet.colors.land} />

    <GroundDetails planet={planet} />
    <Crystals accent={planet.colors.accent} atmosphere={planet.colors.atmosphere} />
  </group>
);

const TerrainPatch: React.FC<{ position: [number, number, number]; scale: [number, number, number]; color: string }> = ({
  position,
  scale,
  color,
}) => (
  <mesh position={[position[0], 0.028, position[2]]} scale={[scale[0], scale[2], 1]} rotation={[-Math.PI / 2, 0, -0.35]}>
    <circleGeometry args={[1, 12]} />
    <meshStandardMaterial color={color} roughness={0.92} flatShading transparent opacity={0.45} depthWrite={false} />
  </mesh>
);

const GroundDetails: React.FC<{ planet: PlanetDefinition }> = ({ planet }) => (
  <Instances limit={16}>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color={planet.colors.surface} roughness={0.98} flatShading />
    {[
      [-4.08, -0.06, -1.34, 0.27],
      [-4.34, -0.08, 0.55, 0.2],
      [-3.56, -0.07, 3.16, 0.22],
      [-1.15, -0.05, 4.38, 0.16],
      [1.62, -0.07, 4.08, 0.24],
      [4.02, -0.06, 2.05, 0.2],
      [4.27, -0.08, -1.72, 0.24],
      [2.46, -0.05, -4.04, 0.17],
      [-1.96, -0.07, -4.02, 0.2],
      [-3.52, -0.04, -3.07, 0.14],
      [3.91, -0.06, 0.17, 0.14],
      [-0.64, -0.06, -4.42, 0.13],
    ].map(([x, y, z, scale]) => (
      <Instance key={`${x}-${z}`} position={[x, y, z]} scale={scale} rotation={[0.15, x * 0.17, z * 0.13]} />
    ))}
  </Instances>
);

const Crystals: React.FC<{ accent: string; atmosphere: string }> = ({ accent, atmosphere }) => (
  <group>
    {[
      { position: [-4.18, 0.16, 2.42] as [number, number, number], height: 0.68, color: accent },
      { position: [3.86, 0.11, -3.24] as [number, number, number], height: 0.45, color: atmosphere },
      { position: [-3.88, 0.08, -3.35] as [number, number, number], height: 0.34, color: accent },
    ].map((crystal) => (
      <mesh key={crystal.position.join(',')} position={crystal.position} scale={[0.22, crystal.height, 0.22]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color={crystal.color} emissive={crystal.color} emissiveIntensity={0.13} roughness={0.4} metalness={0.12} flatShading />
      </mesh>
    ))}
  </group>
);

const ConstructionSite: React.FC<{
  id: string;
  position: [number, number, number];
  kind: Parameters<typeof BuildingModel>[0]['kind'];
  progress: number;
  isComplete: boolean;
  isSelected: boolean;
  accent: string;
  palette: AssetPalette;
  onSelect: (buildingId: string) => void;
}> = ({ id, position, kind, progress, isComplete, isSelected, accent, palette, onSelect }) => {
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(id);
  };

  return (
    <group position={position} onClick={handleClick}>
      <mesh receiveShadow position={[0, -0.012, 0]}>
        <cylinderGeometry args={[0.63, 0.66, 0.095, 8]} />
        <meshStandardMaterial color={isSelected ? accent : '#344b4d'} roughness={0.74} metalness={0.08} flatShading />
      </mesh>
      <mesh position={[0, 0.043, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.51, 0.014, 3, 24]} />
        <meshBasicMaterial color={isSelected || isComplete ? accent : '#8aada5'} transparent opacity={isSelected ? 0.95 : 0.48} />
      </mesh>
      <BuildingModel
        kind={kind}
        progress={isComplete ? 1 : progress}
        accent={accent}
        palette={palette}
        selected={false}
        onClick={handleClick}
      />
    </group>
  );
};
