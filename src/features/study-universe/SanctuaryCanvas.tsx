import React, { Component, Suspense, forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { getWorldZones, getZoneElements, localizeSanctuary } from './sanctuaryCatalog';
import { getSanctuaryElementProgress, getSanctuaryElementStatus } from './sanctuaryProgression';
import type {
  SanctuaryLanguage,
  SanctuaryState,
  SanctuaryWorldDefinition,
} from './sanctuaryTypes';
import type { UniverseGraphicsPreset } from './types';
import { CozyVoxelScene, type CozyVoxelSceneHandle } from './scenes/CozyVoxelScene';

interface SanctuaryCanvasProps {
  active: boolean;
  world: SanctuaryWorldDefinition;
  sanctuary: SanctuaryState;
  language: SanctuaryLanguage;
  graphicsPreset?: UniverseGraphicsPreset;
  selectedElementKey?: string;
  activeBuildElementKey?: string;
  liveAddedSeconds?: number;
  streak?: number;
  activeSubjectColor?: string;
  milestoneGems?: Array<{ color: string; unlocked: boolean }>;
  celebratingElementKeys?: string[];
  showLabels?: boolean;
  smartLabels?: boolean;
  onSelectElement: (elementKey: string, zoneId: string) => void;
  onClearSelection?: () => void;
}

const PRESET_RENDER: Record<UniverseGraphicsPreset, { dpr: [number, number]; antialias: boolean; shadows: boolean }> = {
  low: { dpr: [0.85, 1], antialias: false, shadows: false },
  medium: { dpr: [1, 1.25], antialias: true, shadows: true },
  high: { dpr: [1, 1.5], antialias: true, shadows: true },
};

export const SanctuaryCanvas = forwardRef<CozyVoxelSceneHandle, SanctuaryCanvasProps>(({
  active,
  world,
  sanctuary,
  language,
  graphicsPreset = 'medium',
  selectedElementKey,
  activeBuildElementKey,
  liveAddedSeconds = 0,
  streak = 0,
  activeSubjectColor = '#38a8d8',
  milestoneGems,
  celebratingElementKeys,
  showLabels = true,
  smartLabels = true,
  onSelectElement,
  onClearSelection,
}, ref) => {
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setWebglReady(checkWebGL2());
  }, []);

  const isAr = language === 'ar';
  const renderCfg = PRESET_RENDER[graphicsPreset];

  const unlockedPlots = useMemo(() => {
    const zones = getWorldZones(world.id);
    return zones.flatMap((zone) => {
      if (!sanctuary.unlockedZoneIds.includes(zone.id)) return [];
      return getZoneElements(zone.id).map(({ key, blueprint }) => ({
        key,
        zoneId: zone.id,
        blueprint,
      }));
    });
  }, [world.id, sanctuary.unlockedZoneIds]);

  if (!active) return null;

  if (webglReady === null) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm font-medium text-slate-400">
        {isAr
          ? 'جاري تجهيز العالم ثلاثي الأبعاد...'
          : language === 'fr'
            ? 'Chargement du monde 3D...'
            : 'Loading 3D sanctuary...'}
      </div>
    );
  }

  if (!webglReady) {
    return <SanctuaryFallback language={language} />;
  }

  return (
    <SanctuaryErrorBoundary key={world.id} language={language}>
      <div className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing">
        <Canvas
          key={`${graphicsPreset}`}
          className="w-full h-full block"
          dpr={renderCfg.dpr}
          shadows={renderCfg.shadows ? 'percentage' : false}
          orthographic
          camera={{ position: [22, 20, 22], zoom: 34, near: -80, far: 220 }}
          gl={{
            antialias: renderCfg.antialias,
            alpha: false,
            powerPreference: graphicsPreset === 'low' ? 'low-power' : 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          fallback={<SanctuaryFallback language={language} />}
        >
          <Suspense fallback={null}>
            <CozyVoxelScene
              ref={ref}
              world={world}
              sanctuary={sanctuary}
              language={language}
              graphicsPreset={graphicsPreset}
              selectedElementKey={selectedElementKey}
              activeBuildElementKey={activeBuildElementKey}
              liveAddedSeconds={liveAddedSeconds}
              streak={streak}
              activeSubjectColor={activeSubjectColor}
              milestoneGems={milestoneGems}
              celebratingElementKeys={celebratingElementKeys}
              showLabels={showLabels}
              labelRefs={labelRefs}
              onSelectElement={onSelectElement}
              onClearSelection={onClearSelection}
            />
          </Suspense>
        </Canvas>

        {/* Zero-overhead 2D projected labels synced smoothly from 3D world positions */}
        {showLabels && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {unlockedPlots.map(({ key, zoneId, blueprint }) => {
              const status = getSanctuaryElementStatus(sanctuary, key);
              if (status === 'locked') return null;

              const baseProgress = getSanctuaryElementProgress(sanctuary, key);
              const isBuildingNow = activeBuildElementKey === key;
              const requiredSeconds = blueprint.durationMinutes * 60;
              const progress = isBuildingNow
                ? Math.min(1, baseProgress + liveAddedSeconds / requiredSeconds)
                : baseProgress;
              const isSelected = selectedElementKey === key;
              const isCompleted = progress >= 1;
              const isCompactDot = smartLabels && isCompleted && !isSelected && !isBuildingNow;
              const pct = Math.round(progress * 100);
              const name = localizeSanctuary(blueprint.name, language);
              const durationText = isAr ? `${blueprint.durationMinutes} د` : `${blueprint.durationMinutes}m`;

              return (
                <button
                  key={key}
                  ref={(el) => {
                    labelRefs.current[key] = el;
                  }}
                  type="button"
                  title={`${name}${isCompleted ? ' ✓' : ` · ${durationText}`}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectElement(key, zoneId);
                  }}
                  dir={isAr ? 'rtl' : 'ltr'}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    opacity: 0,
                    pointerEvents: 'auto',
                    backgroundColor:
                      isBuildingNow || (progress > 0 && progress < 1)
                        ? 'rgba(217, 149, 54, 0.94)'
                        : isSelected
                          ? 'rgba(56, 168, 216, 0.94)'
                          : isCompleted
                            ? 'rgba(16, 185, 129, 0.85)'
                            : 'rgba(15, 23, 42, 0.78)',
                    color:
                      isBuildingNow || (progress > 0 && progress < 1)
                        ? '#0b1120'
                        : '#f1f5f9',
                    borderColor:
                      isBuildingNow || (progress > 0 && progress < 1)
                        ? 'rgba(245, 185, 84, 0.9)'
                        : isSelected
                          ? 'rgba(125, 211, 252, 0.9)'
                          : isCompleted
                            ? 'rgba(110, 231, 183, 0.7)'
                            : 'rgba(148, 163, 184, 0.35)',
                  }}
                  className={`group rounded-full text-[10px] font-semibold backdrop-blur-sm whitespace-nowrap shadow-md border transition-all cursor-pointer select-none ${
                    isCompactDot
                      ? 'px-1.5 py-0.5 flex items-center gap-1 hover:px-2.5'
                      : 'px-2.5 py-0.5'
                  } ${
                    isSelected ? 'ring-2 ring-cyan-300/60' : 'hover:brightness-110'
                  }`}
                >
                  {isCompactDot ? (
                    <>
                      <span className="text-[10px] leading-none">✓</span>
                      <span className="hidden group-hover:inline">{name}</span>
                    </>
                  ) : isBuildingNow || (progress > 0 && progress < 1) ? (
                    `${name} · ${pct}%`
                  ) : isCompleted ? (
                    `✓ ${name}`
                  ) : (
                    `${name} · ${durationText}`
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </SanctuaryErrorBoundary>
  );
});

SanctuaryCanvas.displayName = 'SanctuaryCanvas';

function checkWebGL2(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (!ctx) return false;
    ctx.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class SanctuaryErrorBoundary extends Component<
  { children: ReactNode; language: SanctuaryLanguage },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[Cozy Sanctuary] 3D scene fallback triggered:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return <SanctuaryFallback language={this.props.language} />;
    return this.props.children;
  }
}

const SanctuaryFallback: React.FC<{ language: SanctuaryLanguage }> = ({ language }) => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-slate-900/95 text-slate-200">
    <strong className="text-base">
      {language === 'ar'
        ? 'العرض ثلاثي الأبعاد غير متاح في هذا المتصفح'
        : language === 'fr'
          ? 'Le rendu 3D est indisponible sur ce navigateur'
          : '3D rendering is unavailable in this browser'}
    </strong>
    <span className="text-xs text-slate-400">
      {language === 'ar'
        ? 'يمكنك متابعة اختيار العناصر وتسجيل جلساتك من البطاقة.'
        : language === 'fr'
          ? 'Vous pouvez continuer à suivre vos sessions depuis la carte.'
          : 'You can still choose elements and record sessions from the card.'}
    </span>
  </div>
);
