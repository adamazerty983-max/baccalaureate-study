import React, { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { ErrorInfo, ReactNode } from 'react';
import { universeText } from './strings';
import type { PlanetDefinition, UniverseGraphicsPreset, UniverseLanguage } from './types';
import { GalaxyScene } from './scenes/GalaxyScene';
import { PlanetScene } from './scenes/PlanetScene';

export type UniverseSceneMode = 'galaxy' | 'planet';

interface StudyUniverseSceneProps {
  language: UniverseLanguage;
  active: boolean;
  mode: UniverseSceneMode;
  planet: PlanetDefinition;
  unlockedPlanetIds: string[];
  completedPlanetIds: string[];
  planetProgressById: Record<string, number>;
  graphicsPreset: UniverseGraphicsPreset;
  selectedBuildingId?: string;
  onSelectPlanet: (planetId: string) => void;
  onSelectBuilding: (buildingId: string) => void;
  progressByBuilding: Record<string, number>;
  completedBuildingIds: string[];
}

export const StudyUniverseScene: React.FC<StudyUniverseSceneProps> = ({
  language,
  active,
  mode,
  planet,
  unlockedPlanetIds,
  completedPlanetIds,
  planetProgressById,
  graphicsPreset,
  selectedBuildingId,
  onSelectPlanet,
  onSelectBuilding,
  progressByBuilding,
  completedBuildingIds,
}) => {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglAvailable(isWebGL2Available());
  }, []);

  if (!active) return null;

  if (webglAvailable === null) {
    return <div className="study-universe-scene-state" role="status">{universeText(language, 'loading')}</div>;
  }

  if (!webglAvailable) return <SceneUnavailable language={language} />;

  const settings = GRAPHICS_SETTINGS[graphicsPreset];
  return (
    <SceneErrorBoundary key={`${mode}-${planet.id}`} language={language}>
      <Canvas
        className="study-universe-canvas"
        dpr={settings.dpr}
        frameloop="always"
        shadows={settings.shadows}
        camera={mode === 'galaxy'
          ? { position: [0, 14, 24], fov: 42, near: 0.1, far: 140 }
          : { position: [11, 14, 16], fov: 38, near: 0.1, far: 100 }}
        gl={{ antialias: settings.antialias, alpha: false, powerPreference: 'low-power' }}
        fallback={<SceneUnavailable language={language} />}
      >
        <Suspense fallback={null}>
          {mode === 'galaxy' ? (
            <GalaxyScene
              language={language}
              unlockedPlanetIds={unlockedPlanetIds}
              completedPlanetIds={completedPlanetIds}
              planetProgressById={planetProgressById}
              currentPlanetId={planet.id}
              onSelectPlanet={onSelectPlanet}
              graphicsPreset={graphicsPreset}
            />
          ) : (
            <PlanetScene
              planet={planet}
              language={language}
              graphicsPreset={graphicsPreset}
              selectedBuildingId={selectedBuildingId}
              progressByBuilding={progressByBuilding}
              completedBuildingIds={completedBuildingIds}
              onSelectBuilding={onSelectBuilding}
            />
          )}
        </Suspense>
      </Canvas>
    </SceneErrorBoundary>
  );
};

const GRAPHICS_SETTINGS: Record<UniverseGraphicsPreset, { dpr: [number, number]; antialias: boolean; shadows: boolean }> = {
  low: { dpr: [0.75, 1], antialias: false, shadows: false },
  medium: { dpr: [0.85, 1.15], antialias: true, shadows: false },
  high: { dpr: [1, 1.45], antialias: true, shadows: true },
};

function isWebGL2Available(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (!context) return false;
    const loseContext = context.getExtension('WEBGL_lose_context');
    loseContext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{ children: ReactNode; language: UniverseLanguage }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[Study Universe] 3D renderer failed; using the accessible fallback.', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return <SceneUnavailable language={this.props.language} />;
    return this.props.children;
  }
}

const SceneUnavailable: React.FC<{ language: UniverseLanguage }> = ({ language }) => (
  <div className="study-universe-scene-state" role="status">
    <div className="study-universe-fallback-stars" aria-hidden="true" />
    <strong>{universeText(language, 'webglUnavailable')}</strong>
    <span>{universeText(language, 'sceneFallback')}</span>
  </div>
);
