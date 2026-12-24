import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { ErrorInfo, ReactNode } from 'react';
import { localize, PLANETS } from './catalog';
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
  const planetLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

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
      <div className="relative w-full h-full overflow-hidden">
        <Canvas
          className="study-universe-canvas w-full h-full block"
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
                labelRefs={planetLabelRefs}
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

        {mode === 'galaxy' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {PLANETS.map((p) => {
              const isUnlocked = unlockedPlanetIds.includes(p.id);
              const isCurrent = p.id === planet.id;
              const isComplete = completedPlanetIds.includes(p.id);
              const pct = Math.round((planetProgressById[p.id] || 0) * 100);
              const statusText = !isUnlocked
                ? (language === 'ar' ? 'مغلق' : language === 'fr' ? 'Verrouillée' : 'Locked')
                : isComplete
                  ? (language === 'ar' ? 'مكتمل ✓' : language === 'fr' ? 'Terminé ✓' : 'Complete ✓')
                  : `${pct}%`;

              return (
                <button
                  key={p.id}
                  ref={(el) => {
                    planetLabelRefs.current[p.id] = el;
                  }}
                  type="button"
                  disabled={!isUnlocked}
                  dir={language === 'ar' ? 'rtl' : 'ltr'}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isUnlocked) onSelectPlanet(p.id);
                  }}
                  style={{ position: 'absolute', top: 0, left: 0, opacity: 0 }}
                  className={`pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap border backdrop-blur-sm shadow-md transition-colors ${
                    isCurrent
                      ? 'bg-sky-600/90 text-white border-sky-300/80 cursor-pointer'
                      : isUnlocked
                        ? 'bg-slate-900/82 text-slate-100 border-slate-400/40 hover:bg-slate-800 cursor-pointer'
                        : 'bg-slate-950/65 text-slate-400 border-slate-600/35 cursor-not-allowed'
                  }`}
                >
                  <span>{localize(p.name, language)}</span>
                  <span className="opacity-60">·</span>
                  <span className={isComplete ? 'text-emerald-300' : isCurrent ? 'text-sky-100' : 'text-slate-300'}>
                    {statusText}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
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
