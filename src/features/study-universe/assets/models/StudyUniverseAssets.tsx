import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Original, dependency-light low-poly asset source for Study Universe.
 * Built against the React 19 / R3F 9 / Three.js 0.187 stack already used by
 * Baccalauréat Study Hub. All geometry is procedural; no external files or
 * runtime downloads are required.
 */

export type StudyBuildingKind =
  | 'habitat'
  | 'reactor'
  | 'laboratory'
  | 'communications'
  | 'spaceport'
  | 'science'
  | 'industrial'
  | 'observatory';

export const CONSTRUCTION_STAGES = [
  { id: 'empty', label: 'Empty plot', at: 0 },
  { id: 'foundation', label: 'Foundation', at: 0.08 },
  { id: 'framework', label: 'Framework', at: 0.22 },
  { id: 'partial', label: 'Partial shell', at: 0.43 },
  { id: 'advanced', label: 'Advanced structure', at: 0.72 },
  { id: 'completed', label: 'Completed', at: 1 },
] as const;

export const BUILD_PLOT_POSITIONS: Array<[number, number]> = [
  [-2.18, -2.18], [0, -3.08], [2.18, -2.18], [3.08, 0],
  [2.18, 2.18], [0, 3.08], [-2.18, 2.18], [-3.08, 0],
];

export interface AssetPalette {
  land?: string;
  rock?: string;
  shell?: string;
  metal?: string;
  glass?: string;
  accent?: string;
  sky?: string;
}

const DEFAULT_PALETTE: Required<AssetPalette> = {
  land: '#548b83',
  rock: '#183548',
  shell: '#b8d0ca',
  metal: '#596f7c',
  glass: '#75c6c4',
  accent: '#a5dfc6',
  sky: '#101d2b',
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export function getConstructionStage(progress: number) {
  const p = clamp01(progress);
  if (p <= 0) return CONSTRUCTION_STAGES[0];
  if (p < 0.22) return CONSTRUCTION_STAGES[1];
  if (p < 0.43) return CONSTRUCTION_STAGES[2];
  if (p < 0.72) return CONSTRUCTION_STAGES[3];
  if (p < 1) return CONSTRUCTION_STAGES[4];
  return CONSTRUCTION_STAGES[5];
}

interface PieceProps {
  progress: number;
  from: number;
  to: number;
  position?: [number, number, number];
  children: React.ReactNode;
}

interface ConstructionMotion {
  isRunning: boolean;
  durationSeconds: number;
  interpolateProgress: boolean;
}

const ConstructionMotionContext = createContext<ConstructionMotion>({
  isRunning: false,
  durationSeconds: 1800,
  interpolateProgress: false,
});

/** Each part eases into place across a small portion of real session progress. */
const BuildPiece: React.FC<PieceProps> = (props) => {
  const motion = useContext(ConstructionMotionContext);
  return motion.interpolateProgress
    ? <InterpolatedBuildPiece {...props} motion={motion} />
    : <StaticBuildPiece {...props} />;
};

const getPieceAmount = (progress: number, from: number, to: number) =>
  smooth((clamp01(progress) - from) / Math.max(0.001, to - from));

const StaticBuildPiece: React.FC<PieceProps> = ({ progress, from, to, position = [0, 0, 0], children }) => {
  const amount = getPieceAmount(progress, from, to);
  if (amount <= 0) return null;
  return (
    <group
      position={[position[0], position[1] + (1 - amount) * 0.12, position[2]]}
      scale={[1, Math.max(0.001, amount), 1]}
    >
      {children}
    </group>
  );
};

const InterpolatedBuildPiece: React.FC<PieceProps & { motion: ConstructionMotion }> = ({
  progress,
  from,
  to,
  position = [0, 0, 0],
  children,
  motion,
}) => {
  const group = useRef<THREE.Group>(null);
  const targetAmount = getPieceAmount(progress, from, to);
  const displayedAmount = useRef(targetAmount);

  useEffect(() => {
    if (!motion.isRunning) displayedAmount.current = targetAmount;
  }, [motion.isRunning, targetAmount]);

  useFrame((_, delta) => {
    if (!group.current) return;

    if (!motion.isRunning) {
      displayedAmount.current = targetAmount;
    } else {
      const progressSpan = Math.max(0.001, to - from);
      const amountPerSecond = 1 / Math.max(1, motion.durationSeconds * progressSpan);
      displayedAmount.current = targetAmount < displayedAmount.current
        ? targetAmount
        : Math.min(targetAmount, displayedAmount.current + Math.min(delta, 0.1) * amountPerSecond);
    }

    const amount = displayedAmount.current;
    group.current.position.set(position[0], position[1] + (1 - amount) * 0.12, position[2]);
    group.current.scale.set(1, Math.max(0.001, amount), 1);
  });

  if (targetAmount <= 0) return null;
  const initialAmount = motion.isRunning ? displayedAmount.current : targetAmount;
  return (
    <group
      ref={group}
      position={[position[0], position[1] + (1 - initialAmount) * 0.12, position[2]]}
      scale={[1, Math.max(0.001, initialAmount), 1]}
    >
      {children}
    </group>
  );
};

function BoxPart({ position, size, color, roughness = 0.72, metalness = 0.08 }: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} flatShading />
    </mesh>
  );
}

function CylinderPart({ position, radiusTop, radiusBottom, height, color, radialSegments = 8, emissive }: {
  position: [number, number, number];
  radiusTop: number;
  radiusBottom: number;
  height: number;
  color: string;
  radialSegments?: number;
  emissive?: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <cylinderGeometry args={[radiusTop, radiusBottom, height, radialSegments]} />
      <meshStandardMaterial color={color} emissive={emissive || '#000000'} emissiveIntensity={emissive ? 0.22 : 0} roughness={0.5} metalness={0.18} flatShading />
    </mesh>
  );
}

function DomePart({ position, radius, color, glass = false }: {
  position: [number, number, number];
  radius: number;
  color: string;
  glass?: boolean;
}) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={glass ? 0.3 : 0.62} metalness={glass ? 0.22 : 0.08} transparent={glass} opacity={glass ? 0.84 : 1} flatShading />
    </mesh>
  );
}

interface BuildingAssemblyProps {
  kind: StudyBuildingKind;
  progress: number;
  isRunning: boolean;
  accent?: string;
  palette?: AssetPalette;
  selected?: boolean;
  showPlotBase?: boolean;
  showSelectionRing?: boolean;
  durationSeconds?: number;
  interpolateProgress?: boolean;
  onClick?: () => void;
}

export const BuildingAssembly: React.FC<BuildingAssemblyProps> = ({
  kind,
  progress,
  isRunning,
  accent,
  palette,
  selected = false,
  showPlotBase = true,
  showSelectionRing = true,
  durationSeconds = 1800,
  interpolateProgress = false,
  onClick,
}) => {
  const p = clamp01(progress);
  const colors = { ...DEFAULT_PALETTE, ...palette };
  const glow = accent || colors.accent;
  const motion = useMemo(() => ({
    isRunning,
    durationSeconds: Math.max(1, durationSeconds),
    interpolateProgress,
  }), [durationSeconds, interpolateProgress, isRunning]);
  return (
    <ConstructionMotionContext.Provider value={motion}>
    <group onClick={onClick}>
      {selected && showSelectionRing && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.13, 0]}>
          <torusGeometry args={[0.69, 0.018, 4, 32]} />
          <meshBasicMaterial color={glow} transparent opacity={0.88} />
        </mesh>
      )}

      {/* The plot exists from the first frame; all building geometry grows from it. */}
      {showPlotBase && (
        <>
          <CylinderPart position={[0, 0.04, 0]} radiusTop={0.53} radiusBottom={0.57} height={0.12} color="#435c60" />
          <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.48, 0.013, 3, 24]} />
            <meshBasicMaterial color={glow} transparent opacity={p > 0 ? 0.66 : 0.28} />
          </mesh>
        </>
      )}
      {p === 0 && (
        <mesh position={[0, 0.19, 0]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.12} flatShading />
        </mesh>
      )}

      <BuildPiece progress={p} from={0.01} to={0.10}>
        <CylinderPart position={[0, 0.15, 0]} radiusTop={0.43} radiusBottom={0.46} height={0.13} color="#a5aaa0" />
        <BoxPart position={[0, 0.225, 0]} size={[0.63, 0.035, 0.63]} color={glow} roughness={0.48} metalness={0.2} />
      </BuildPiece>
      <BuildPiece progress={p} from={0.10} to={0.22}>
        {[-0.28, 0.28].flatMap((x) => [-0.26, 0.26].map((z) => (
          <BoxPart key={x + ':' + z} position={[x, 0.55, z]} size={[0.045, 0.62, 0.045]} color="#c3d5d2" roughness={0.48} metalness={0.34} />
        )))}
        <BoxPart position={[0, 0.83, 0]} size={[0.64, 0.045, 0.58]} color={glow} roughness={0.46} metalness={0.28} />
      </BuildPiece>

      <BuildingBody kind={kind} progress={p} colors={colors} />
      <WorkDrone progress={p} running={isRunning} accent={glow} />
    </group>
    </ConstructionMotionContext.Provider>
  );
};

const BuildingBody: React.FC<{ kind: StudyBuildingKind; progress: number; colors: Required<AssetPalette> }> = ({ kind, progress, colors }) => {
  const { shell, metal, glass, accent } = colors;
  switch (kind) {
    case 'habitat':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.46}>
            <DomePart position={[0, 0.36, 0]} radius={0.46} color="#628c86" />
            <BoxPart position={[0, 0.22, 0.40]} size={[0.22, 0.34, 0.12]} color={metal} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.46} to={0.73}>
            <DomePart position={[0, 0.36, 0]} radius={0.47} color={glass} glass />
            <BoxPart position={[0, 0.29, 0.43]} size={[0.2, 0.18, 0.08]} color={shell} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.73} to={0.97}>
            <mesh position={[0, 0.28, 0]} rotation={[0, 0, 0.25]}>
              <torusGeometry args={[0.49, 0.025, 4, 10]} />
              <meshStandardMaterial color={accent} roughness={0.42} metalness={0.18} flatShading />
            </mesh>
            <BoxPart position={[0, 0.94, 0]} size={[0.13, 0.08, 0.13]} color={accent} />
          </BuildPiece>
        </>
      );
    case 'reactor':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.47}>
            <CylinderPart position={[0, 0.42, 0]} radiusTop={0.30} radiusBottom={0.36} height={0.55} color={metal} />
            <CylinderPart position={[0, 0.76, 0]} radiusTop={0.24} radiusBottom={0.24} height={0.10} color={accent} emissive={accent} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.47} to={0.75}>
            <mesh position={[0, 0.55, 0]}>
              <dodecahedronGeometry args={[0.25, 0]} />
              <meshStandardMaterial color={glass} emissive={glass} emissiveIntensity={0.5} roughness={0.34} flatShading />
            </mesh>
            {[-0.38, 0.38].map((x) => <BoxPart key={x} position={[x, 0.45, 0]} size={[0.07, 0.52, 0.32]} color={shell} />)}
          </BuildPiece>
          <BuildPiece progress={progress} from={0.75} to={0.98}>
            <CylinderPart position={[0, 0.94, 0]} radiusTop={0.10} radiusBottom={0.18} height={0.25} color={accent} emissive={accent} />
            <mesh position={[0, 0.73, 0]}>
              <torusGeometry args={[0.39, 0.025, 4, 10]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.16} flatShading />
            </mesh>
          </BuildPiece>
        </>
      );
    case 'laboratory':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.47}>
            <BoxPart position={[0, 0.43, 0]} size={[0.78, 0.44, 0.64]} color={metal} />
            <BoxPart position={[0, 0.43, 0.335]} size={[0.57, 0.27, 0.025]} color={glass} roughness={0.28} metalness={0.32} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.47} to={0.74}>
            <mesh position={[0, 0.69, 0]} rotation={[0.16, 0, 0]}>
              <boxGeometry args={[0.82, 0.06, 0.70]} />
              <meshStandardMaterial color={shell} roughness={0.38} metalness={0.16} flatShading />
            </mesh>
            <BoxPart position={[0, 0.75, 0]} size={[0.48, 0.12, 0.40]} color={glass} roughness={0.26} metalness={0.28} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.74} to={0.98}>
            <CylinderPart position={[0.46, 0.52, 0]} radiusTop={0.13} radiusBottom={0.18} height={0.73} color={accent} />
            <mesh position={[0.46, 0.91, 0]}>
              <sphereGeometry args={[0.16, 8, 6]} />
              <meshStandardMaterial color={glass} emissive={glass} emissiveIntensity={0.12} flatShading />
            </mesh>
          </BuildPiece>
        </>
      );
    case 'communications':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.48}>
            <CylinderPart position={[0, 0.57, 0]} radiusTop={0.13} radiusBottom={0.24} height={0.84} color={shell} />
            <BoxPart position={[0, 0.96, 0]} size={[0.52, 0.08, 0.38]} color={metal} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.48} to={0.74}>
            <CylinderPart position={[0, 1.08, 0]} radiusTop={0.18} radiusBottom={0.18} height={0.22} color={glass} emissive={glass} />
            <mesh position={[0, 1.20, 0]} rotation={[Math.PI / 2, 0, 0.35]}>
              <torusGeometry args={[0.32, 0.028, 4, 8]} />
              <meshStandardMaterial color={accent} roughness={0.42} metalness={0.3} flatShading />
            </mesh>
          </BuildPiece>
          <BuildPiece progress={progress} from={0.74} to={0.98}>
            <CylinderPart position={[0.40, 0.38, 0]} radiusTop={0.10} radiusBottom={0.12} height={0.48} color={metal} />
            <mesh position={[0.40, 0.64, 0]} rotation={[0, 0, -0.3]}>
              <coneGeometry args={[0.26, 0.16, 8, 1, true]} />
              <meshStandardMaterial color={shell} side={THREE.DoubleSide} flatShading />
            </mesh>
          </BuildPiece>
        </>
      );
    case 'spaceport':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.46}>
            <BoxPart position={[0, 0.30, 0]} size={[0.93, 0.12, 0.72]} color={metal} />
            <CylinderPart position={[0, 0.40, 0]} radiusTop={0.38} radiusBottom={0.43} height={0.10} color={shell} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.46} to={0.73}>
            <CylinderPart position={[-0.36, 0.76, -0.18]} radiusTop={0.12} radiusBottom={0.15} height={0.66} color={shell} />
            <CylinderPart position={[0.36, 0.76, -0.18]} radiusTop={0.12} radiusBottom={0.15} height={0.66} color={shell} />
            <BoxPart position={[0, 1.08, -0.18]} size={[0.82, 0.10, 0.22]} color={accent} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.73} to={0.98}>
            <CylinderPart position={[0.10, 0.77, 0.10]} radiusTop={0.09} radiusBottom={0.15} height={0.60} color={glass} />
            <mesh position={[0.10, 1.12, 0.10]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.17, 0.38, 6]} />
              <meshStandardMaterial color={accent} roughness={0.42} flatShading />
            </mesh>
            {[-0.34, 0.34].map((x) => <mesh key={x} position={[x, 0.39, 0.30]}><sphereGeometry args={[0.045, 6, 5]} /><meshBasicMaterial color={accent} /></mesh>)}
          </BuildPiece>
        </>
      );
    case 'science':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.47}>
            <BoxPart position={[0, 0.39, 0]} size={[0.82, 0.38, 0.70]} color={metal} />
            <DomePart position={[-0.22, 0.58, 0]} radius={0.28} color={glass} glass />
            <DomePart position={[0.24, 0.58, 0]} radius={0.22} color={shell} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.47} to={0.74}>
            <CylinderPart position={[0, 0.87, 0]} radiusTop={0.11} radiusBottom={0.18} height={0.54} color={accent} />
            <mesh position={[0, 1.16, 0]}>
              <sphereGeometry args={[0.14, 8, 6]} />
              <meshStandardMaterial color={glass} emissive={glass} emissiveIntensity={0.18} flatShading />
            </mesh>
          </BuildPiece>
          <BuildPiece progress={progress} from={0.74} to={0.98}>
            <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0.2, 0]}>
              <torusGeometry args={[0.48, 0.026, 4, 10]} />
              <meshStandardMaterial color={accent} roughness={0.36} metalness={0.32} flatShading />
            </mesh>
            <BoxPart position={[0, 0.77, 0]} size={[0.12, 0.48, 0.12]} color={shell} />
          </BuildPiece>
        </>
      );
    case 'industrial':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.46}>
            <BoxPart position={[-0.23, 0.42, 0]} size={[0.44, 0.45, 0.54]} color={shell} />
            <BoxPart position={[0.25, 0.37, 0]} size={[0.38, 0.34, 0.48]} color={metal} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.46} to={0.73}>
            <CylinderPart position={[-0.28, 0.83, -0.12]} radiusTop={0.11} radiusBottom={0.14} height={0.48} color={metal} />
            <CylinderPart position={[0.20, 0.77, -0.08]} radiusTop={0.08} radiusBottom={0.10} height={0.35} color={accent} />
            <BoxPart position={[0, 0.70, 0.33]} size={[0.72, 0.08, 0.08]} color={glass} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.73} to={0.98}>
            <BoxPart position={[0, 0.92, 0]} size={[0.90, 0.10, 0.58]} color={shell} />
            <mesh position={[0.28, 1.13, -0.08]}>
              <coneGeometry args={[0.12, 0.32, 6]} />
              <meshStandardMaterial color={accent} flatShading />
            </mesh>
          </BuildPiece>
        </>
      );
    case 'observatory':
      return (
        <>
          <BuildPiece progress={progress} from={0.22} to={0.47}>
            <CylinderPart position={[0, 0.46, 0]} radiusTop={0.34} radiusBottom={0.42} height={0.58} color={shell} />
            <BoxPart position={[0, 0.24, 0.37]} size={[0.25, 0.28, 0.12]} color={metal} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.47} to={0.74}>
            <DomePart position={[0, 0.75, 0]} radius={0.38} color={glass} glass />
            <BoxPart position={[0, 0.75, 0.34]} size={[0.08, 0.10, 0.15]} color={accent} />
          </BuildPiece>
          <BuildPiece progress={progress} from={0.74} to={0.98}>
            <mesh position={[0.20, 0.93, 0]} rotation={[0, 0, -0.78]}>
              <cylinderGeometry args={[0.10, 0.12, 0.72, 8]} />
              <meshStandardMaterial color={metal} metalness={0.35} flatShading />
            </mesh>
            <mesh position={[0.46, 1.23, 0]}>
              <torusGeometry args={[0.13, 0.024, 4, 8]} />
              <meshStandardMaterial color={accent} metalness={0.34} flatShading />
            </mesh>
          </BuildPiece>
        </>
      );
  }
};

const WorkDrone: React.FC<{ progress: number; running: boolean; accent: string }> = ({ progress, running, accent }) => {
  const group = useRef<THREE.Group>(null);
  const angle = useRef(0);
  useFrame((_, delta) => {
    // Focus pause freezes every construction motion at the current visible pose.
    if (!running || progress <= 0 || progress >= 1 || !group.current) return;
    angle.current += Math.min(delta, 0.05) * 0.68;
    group.current.position.set(Math.cos(angle.current) * 0.88, 0.84 + Math.sin(angle.current * 1.7) * 0.04, Math.sin(angle.current) * 0.72);
    group.current.rotation.y = -angle.current;
  });
  if (progress <= 0 || progress >= 1) return null;
  return (
    <group ref={group} position={[0.88, 0.84, 0]}>
      <mesh castShadow>
        <octahedronGeometry args={[0.09, 0]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.48} flatShading />
      </mesh>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.20, 5]} />
        <meshBasicMaterial color={accent} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

export interface PlotProps {
  progressByPlot?: number[];
  selectedPlot?: number;
  palette?: AssetPalette;
  onSelectPlot?: (index: number) => void;
}

/** Isometric miniature planet board with the same eight radial building plots as the app. */
export const PlanetTerrain: React.FC<PlotProps> = ({
  progressByPlot = [],
  selectedPlot = -1,
  palette,
  onSelectPlot,
}) => {
  const colors = { ...DEFAULT_PALETTE, ...palette };
  return (
    <group>
      <mesh position={[0, -1.82, 0]} scale={[1, 0.34, 1]} receiveShadow>
        <icosahedronGeometry args={[5.26, 1]} />
        <meshStandardMaterial color={colors.rock} roughness={0.94} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[5.1, 40]} />
        <meshStandardMaterial color={colors.land} roughness={0.9} side={THREE.DoubleSide} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0.1, 0]}>
        <torusGeometry args={[5.12, 0.075, 4, 40]} />
        <meshStandardMaterial color={colors.accent} roughness={0.58} metalness={0.16} />
      </mesh>
      <TerrainPatch position={[-1.1, 0.045, 0.75]} scale={[1.45, 0.08, 0.8]} color={colors.accent} />
      <TerrainPatch position={[1.25, 0.05, -0.7]} scale={[1.10, 0.06, 0.92]} color={colors.rock} />
      <TerrainPatch position={[0.5, 0.052, 1.72]} scale={[0.64, 0.05, 0.42]} color={colors.land} />
      {BUILD_PLOT_POSITIONS.map(([x, z], index) => (
        <group key={index} position={[x, 0.08, z]} onClick={() => onSelectPlot?.(index)}>
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <cylinderGeometry args={[0.64, 0.68, 0.09, 8]} />
            <meshStandardMaterial color={selectedPlot === index ? colors.accent : '#344b4d'} roughness={0.76} flatShading />
          </mesh>
          <mesh position={[0, 0.082, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.53, 0.018, 3, 24]} />
            <meshBasicMaterial color={selectedPlot === index ? colors.accent : '#8aada5'} transparent opacity={selectedPlot === index ? 0.92 : 0.44} />
          </mesh>
          <BuildingAssembly
            kind={(['habitat', 'reactor', 'laboratory', 'communications', 'spaceport', 'science', 'industrial', 'observatory'] as StudyBuildingKind[])[index]}
            progress={progressByPlot[index] || 0}
            isRunning={false}
            palette={colors}
            selected={selectedPlot === index}
            showPlotBase={false}
            showSelectionRing={false}
          />
        </group>
      ))}
      <TerrainPatch position={[-4.0, 0.20, 2.1]} scale={[0.30, 0.55, 0.28]} color={colors.accent} />
      <TerrainPatch position={[3.9, 0.16, -3.0]} scale={[0.22, 0.42, 0.22]} color={colors.glass} />
    </group>
  );
};

const TerrainPatch: React.FC<{ position: [number, number, number]; scale: [number, number, number]; color: string }> = ({ position, scale, color }) => (
  <mesh position={position} scale={scale} rotation={[-Math.PI / 2, 0, -0.35]}>
    <circleGeometry args={[1, 9]} />
    <meshStandardMaterial color={color} roughness={0.92} flatShading transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} />
  </mesh>
);

export interface OrbitalWorld {
  id: string;
  color: string;
  atmosphere: string;
  radius: number;
  orbit: number;
  phase: number;
  hasRings?: boolean;
}

const ORBITAL_WORLDS: OrbitalWorld[] = [
  { id: 'terra-nova', color: '#548b83', atmosphere: '#6bc9c7', radius: 0.47, orbit: 4.1, phase: 0.10 },
  { id: 'helios', color: '#b56b45', atmosphere: '#eea064', radius: 0.37, orbit: 6.2, phase: 0.94 },
  { id: 'viridis', color: '#467b58', atmosphere: '#78c68b', radius: 0.43, orbit: 8.2, phase: 1.82 },
  { id: 'cinder', color: '#79505b', atmosphere: '#db8170', radius: 0.35, orbit: 10.3, phase: 2.56 },
  { id: 'nivara', color: '#7295b5', atmosphere: '#9abceb', radius: 0.33, orbit: 12.4, phase: 3.44, hasRings: true },
  { id: 'tethys', color: '#8f9a9c', atmosphere: '#adc7d0', radius: 0.44, orbit: 14.5, phase: 4.16, hasRings: true },
  { id: 'aetheris', color: '#71528c', atmosphere: '#bb91df', radius: 0.39, orbit: 16.6, phase: 5.08 },
];

/** Reusable galaxy scene: real Three.js geometry, no image planes. */
export const SolarSystemScene: React.FC<{ onSelectWorld?: (id: string) => void }> = ({ onSelectWorld }) => {
  const stars = useMemo(() => Array.from({ length: 220 }, (_, index) => {
    const a = index * 2.399;
    const r = 5.4 + (index % 19) * 0.68;
    return [Math.cos(a) * r, ((index % 13) - 6) * 0.24, Math.sin(a) * r] as [number, number, number];
  }), []);
  return (
    <>
      <color attach="background" args={['#080d1a']} />
      <ambientLight intensity={0.72} color="#b8d2ff" />
      <pointLight position={[0, 2.6, 0]} intensity={14} distance={27} color="#ffbf73" />
      <mesh>
        <sphereGeometry args={[1.12, 16, 12]} />
        <meshStandardMaterial color="#ffbd73" emissive="#ff853d" emissiveIntensity={0.84} roughness={0.4} flatShading />
      </mesh>
      <mesh scale={[1.24, 1.24, 1.24]}>
        <sphereGeometry args={[1.12, 12, 8]} />
        <meshBasicMaterial color="#ffb768" transparent opacity={0.10} side={THREE.BackSide} />
      </mesh>
      {ORBITAL_WORLDS.map((world) => (
        <group key={world.id}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[world.orbit, 0.008, 3, 96]} />
            <meshBasicMaterial color="#7284a7" transparent opacity={0.27} />
          </mesh>
          <group position={[Math.cos(world.phase) * world.orbit, 0, Math.sin(world.phase) * world.orbit]} onClick={() => onSelectWorld?.(world.id)}>
            <mesh>
              <sphereGeometry args={[world.radius, 12, 8]} />
              <meshStandardMaterial color={world.color} roughness={0.84} flatShading />
            </mesh>
            <mesh scale={1.10}>
              <sphereGeometry args={[world.radius, 12, 8]} />
              <meshBasicMaterial color={world.atmosphere} transparent opacity={0.12} side={THREE.BackSide} />
            </mesh>
            {world.hasRings && (
              <mesh rotation={[0.38, 0, 0.22]}>
                <torusGeometry args={[world.radius * 1.48, 0.035, 3, 24]} />
                <meshStandardMaterial color={world.atmosphere} transparent opacity={0.62} roughness={0.65} flatShading />
              </mesh>
            )}
          </group>
        </group>
      ))}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(stars.flat()), 3]} />
        </bufferGeometry>
        <pointsMaterial color="#d9e6ff" size={0.055} sizeAttenuation transparent opacity={0.8} />
      </points>
      <OrbitControls enablePan enableZoom minDistance={9} maxDistance={30} maxPolarAngle={Math.PI * 0.49} />
    </>
  );
};

export const SolarSystemCanvas: React.FC = () => (
  <Canvas camera={{ position: [0, 18, 23], fov: 44, near: 0.1, far: 100 }} dpr={[0.75, 1.25]} gl={{ antialias: false, powerPreference: 'low-power' }}>
    <SolarSystemScene />
  </Canvas>
);

export interface FocusConstructionProps {
  kind?: StudyBuildingKind;
  progress: number;
  isRunning: boolean;
  accent?: string;
  palette?: AssetPalette;
  accessibilityLabel?: string;
  statusText?: string;
  fallbackText?: string;
  durationSeconds?: number;
  height?: number;
}

/**
 * Small drop-in live preview for the existing Focus modal. Feed it the current
 * Focus-derived normalized building progress and pause flag. It owns no timer,
 * storage, credits, XP, or statistics.
 */
const FocusConstructionPreviewComponent: React.FC<FocusConstructionProps> = ({
  kind = 'habitat',
  progress,
  isRunning,
  accent,
  palette,
  accessibilityLabel = 'Live building construction preview',
  statusText,
  fallbackText = '3D construction preview is unavailable on this device.',
  durationSeconds = 1800,
  height = 172,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  const colors = { ...DEFAULT_PALETTE, ...palette };
  const normalizedProgress = clamp01(progress);
  const animate = isRunning && normalizedProgress > 0.01 && normalizedProgress < 1 && !prefersReducedMotion;
  const fallback = <div className="su-construction-preview__fallback" role="status">{fallbackText}</div>;
  return (
    <div
      className="su-construction-preview"
      role="group"
      aria-label={accessibilityLabel}
      style={{ position: 'relative', width: '100%', height, minHeight: 128, overflow: 'hidden', borderRadius: 16, border: '1px solid rgba(122, 159, 179, 0.28)', background: colors.sky }}
    >
      <FocusConstructionErrorBoundary fallback={fallback}>
        <Canvas
          frameloop={animate ? 'always' : 'demand'}
          style={{ width: '100%', height: '100%', pointerEvents: 'none', imageRendering: 'pixelated' }}
          camera={{ position: [3.7, 3.2, 5.5], fov: 34, near: 0.1, far: 40 }}
          dpr={[0.5, 0.7]}
          gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
          fallback={fallback}
        >
          <color attach="background" args={[colors.sky]} />
          <ambientLight intensity={0.84} color="#d5e7ff" />
          <directionalLight position={[-4, 8, 5]} intensity={2.1} color="#ffe2b6" />
          <pointLight position={[2, 2.8, -1.5]} intensity={2.3} distance={10} color={accent || colors.accent} />
          <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.1, 32]} />
            <meshStandardMaterial color="#172733" roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.12, 8]} />
            <meshStandardMaterial color="#304b51" roughness={0.86} flatShading />
          </mesh>
          <BuildingAssembly
            kind={kind}
            progress={normalizedProgress}
            isRunning={animate}
            durationSeconds={durationSeconds}
            interpolateProgress={isRunning && !prefersReducedMotion}
            accent={accent}
            palette={colors}
          />
        </Canvas>
      </FocusConstructionErrorBoundary>
      <span
        className="su-construction-preview__sr"
        style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}
        aria-live="polite"
        aria-atomic="true"
      >
        {statusText || 'Construction ' + Math.round(normalizedProgress * 100) + ' percent' + (isRunning ? ', active' : ', paused')}
      </span>
    </div>
  );
};

export const FocusConstructionPreview = React.memo(FocusConstructionPreviewComponent);

class FocusConstructionErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[Study Universe] Focus construction preview failed.', error);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
