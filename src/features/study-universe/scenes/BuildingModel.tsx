import React from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { BuildingAssembly } from '../assets/models/StudyUniverseAssets';
import type { AssetPalette } from '../assets/models/StudyUniverseAssets';
import type { BuildingModelKind } from '../types';

export const BUILDING_SITE_POSITIONS: Array<[number, number]> = [
  [-2.18, -2.18], [0, -3.08], [2.18, -2.18], [3.08, 0],
  [2.18, 2.18], [0, 3.08], [-2.18, 2.18], [-3.08, 0],
];

export interface BuildingModelProps {
  kind: BuildingModelKind;
  progress: number;
  accent: string;
  palette?: AssetPalette;
  selected: boolean;
  onClick?: (event: ThreeEvent<MouseEvent>) => void;
}

/**
 * Shared low-poly building model used by planet sites and the Focus preview.
 * StudyUniverseAssets owns the construction geometry so both views stay in sync.
 */
export const BuildingModel: React.FC<BuildingModelProps> = ({
  kind,
  progress,
  accent,
  palette,
  selected,
  onClick,
}) => (
  <group onClick={onClick}>
    <BuildingAssembly
      kind={kind}
      progress={progress}
      isRunning={false}
      accent={accent}
      palette={palette}
      selected={selected}
      showPlotBase={false}
      showSelectionRing={false}
    />
  </group>
);
