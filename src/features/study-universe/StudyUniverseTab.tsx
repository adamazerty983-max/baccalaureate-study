import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Check,
  Clock,
  Crosshair,
  Globe,
  Lock,
  Maximize2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Tag,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { worldAmbientAudio } from './ambientAudio';
import type { AppLanguage } from '../../types';
import { BAC_SUBJECTS } from '../../utils/constants';
import { chimePlayer } from '../../utils/audio';
import { formatDateKey } from '../../utils/studyHoursSelector';
import { getSubjectDisplayName } from '../../components/planner/plannerUtils';
import { useToast } from '../../components/shared/Toast';
import { SanctuaryCanvas } from './SanctuaryCanvas';
import type { CozyVoxelSceneHandle } from './scenes/CozyVoxelScene';
import {
  MINIMUM_VALID_SANCTUARY_SECONDS,
  SANCTUARY_WORLDS,
  getSanctuaryElementByKey,
  getSanctuaryWorldById,
  getSanctuaryZoneById,
  getWorldZones,
  getZoneElements,
  localizeSanctuary,
} from './sanctuaryCatalog';
import {
  allocateBankedBuildSeconds,
  createInitialSanctuaryState,
  getSanctuaryElementProgress,
  getSanctuaryElementRemainingSeconds,
  getSanctuaryElementStatus,
  getSanctuaryWorldProgress,
  getSanctuaryZoneProgress,
  setCurrentSanctuaryLocation,
  setSanctuaryDayNight,
} from './sanctuaryProgression';
import type {
  SanctuaryLanguage,
  SanctuarySessionCommit,
  SanctuaryState,
  WorldFocusLaunchPayload,
} from './sanctuaryTypes';
import type { StudyUniverseState, UniverseGraphicsPreset } from './types';
import {
  ACHIEVEMENTS,
  FIRST_PLANET_ID,
  PLANETS,
  getPlanetBuildings,
  getPlanetById,
  localize as localizeUniverse,
} from './catalog';
import {
  getBuildingProgress,
  getBuildingRemainingSeconds,
  getBuildingStatus,
  setCurrentPlanet,
  setGraphicsPreset,
} from './progression';
import { computeBacMilestones, getSubjectNeonColor } from './baccalaureateMilestones';

const LazyStudyUniverseScene = lazy(() =>
  import('./StudyUniverseScene').then((m) => ({ default: m.StudyUniverseScene }))
);

interface StudyUniverseTabProps {
  state: StudyUniverseState;
  sanctuary?: SanctuaryState;
  pendingWorldLaunch?: WorldFocusLaunchPayload | null;
  language: AppLanguage;
  isActive: boolean;
  streak?: number;
  completedTasksCount?: number;
  reviewedLessonsCount?: number;
  ambientEnabled?: boolean;
  ambientVolume?: number;
  onToggleAmbient?: () => void;
  onChange: (state: StudyUniverseState) => void;
  onSanctuaryChange?: (sanctuary: SanctuaryState) => void;
  onCommitSanctuarySession?: (commit: SanctuarySessionCommit) => void;
  onClearPendingWorldLaunch?: () => void;
  onOpenFocusMode: () => void;
}

interface ActiveLiveSession {
  sessionId: string;
  elementKey: string;
  elementOffsetSeconds: number;
  partIndex: number;
  subject: string;
  title: string;
  plannedMinutes?: number;
  timeBlockId?: string;
  occurrenceDateKey?: string;
  startedAtMs: number | null;
  accumulatedSeconds: number;
  isPaused: boolean;
}

export const StudyUniverseTab: React.FC<StudyUniverseTabProps> = ({
  state: universeState,
  sanctuary: propSanctuary,
  pendingWorldLaunch,
  language,
  isActive,
  streak = 0,
  completedTasksCount = 0,
  reviewedLessonsCount = 0,
  ambientEnabled = true,
  ambientVolume = 0.35,
  onToggleAmbient,
  onChange: onUniverseChange,
  onSanctuaryChange,
  onCommitSanctuarySession,
  onClearPendingWorldLaunch,
  onOpenFocusMode,
}) => {
  const locale: SanctuaryLanguage = language === 'ar' || language === 'fr' ? language : 'en';
  const isAr = language === 'ar';
  const toast = useToast();
  const sceneRef = useRef<CozyVoxelSceneHandle>(null);

  const [localSanctuary, setLocalSanctuary] = useState<SanctuaryState>(() =>
    propSanctuary || createInitialSanctuaryState()
  );
  const sanctuary = propSanctuary || localSanctuary;

  const updateSanctuary = (next: SanctuaryState) => {
    setLocalSanctuary(next);
    onSanctuaryChange?.(next);
  };

  const [selectedZoneId, setSelectedZoneId] = useState<string>(sanctuary.currentZoneId);
  const [selectedElementKey, setSelectedElementKey] = useState<string | undefined>();
  // Card stays hidden so the village is 100% unobstructed until an element is clicked
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('math');
  const [activeLaunch, setActiveLaunch] = useState<WorldFocusLaunchPayload | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveLiveSession | null>(null);
  const [liveElapsedSeconds, setLiveElapsedSeconds] = useState<number>(0);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [smartLabels, setSmartLabels] = useState<boolean>(true);
  const [celebratingElementKeys, setCelebratingElementKeys] = useState<string[]>([]);
  const [isWorldDrawerOpen, setIsWorldDrawerOpen] = useState<boolean>(false);
  const [isMilestonesOpen, setIsMilestonesOpen] = useState<boolean>(false);
  const [celebrationText, setCelebrationText] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'sanctuary' | 'galaxy'>('sanctuary');
  const [galaxySceneMode, setGalaxySceneMode] = useState<'galaxy' | 'planet'>('galaxy');
  const [selectedUniverseBuildingId, setSelectedUniverseBuildingId] = useState<string | undefined>();
  const advancingPartRef = useRef<string | null>(null);

  const prevUnlockedRef = useRef({
    zones: sanctuary.unlockedZoneIds,
    worlds: sanctuary.unlockedWorldIds,
  });

  const currentWorld = getSanctuaryWorldById(sanctuary.currentWorldId) || SANCTUARY_WORLDS[0];
  const worldZones = useMemo(() => getWorldZones(currentWorld.id), [currentWorld.id]);

  useEffect(() => {
    const belongsHere = worldZones.some((z) => z.id === selectedZoneId);
    const isUnlocked = sanctuary.unlockedZoneIds.includes(selectedZoneId);
    if (!belongsHere || !isUnlocked) {
      const preferred =
        worldZones.find((z) => sanctuary.unlockedZoneIds.includes(z.id) && !sanctuary.completedZoneIds.includes(z.id)) ||
        worldZones.find((z) => sanctuary.unlockedZoneIds.includes(z.id)) ||
        worldZones[0];
      if (preferred) setSelectedZoneId(preferred.id);
    }
  }, [currentWorld.id, worldZones, selectedZoneId, sanctuary.unlockedZoneIds, sanctuary.completedZoneIds]);

  const zoneElements = useMemo(() => getZoneElements(selectedZoneId), [selectedZoneId]);

  useEffect(() => {
    if (zoneElements.length === 0) return;
    const stillInZone = zoneElements.some((item) => item.key === selectedElementKey);
    if (stillInZone) return;
    const firstIncomplete = zoneElements.find(
      (item) => getSanctuaryElementStatus(sanctuary, item.key) !== 'completed'
    );
    setSelectedElementKey((firstIncomplete || zoneElements[0]).key);
  }, [zoneElements, selectedElementKey, sanctuary]);

  // Accept incoming Planner launch handoff without blocking the village view
  useEffect(() => {
    if (!pendingWorldLaunch) return;
    setActiveLaunch(pendingWorldLaunch);
    if (pendingWorldLaunch.subject) {
      setSelectedSubject(pendingWorldLaunch.subject);
    }
    const targetZone =
      worldZones.find((z) => sanctuary.unlockedZoneIds.includes(z.id) && !sanctuary.completedZoneIds.includes(z.id)) ||
      worldZones.find((z) => sanctuary.unlockedZoneIds.includes(z.id));
    if (targetZone) {
      setSelectedZoneId(targetZone.id);
      const els = getZoneElements(targetZone.id);
      const firstOpen = els.find((e) => getSanctuaryElementStatus(sanctuary, e.key) !== 'completed');
      if (firstOpen) setSelectedElementKey(firstOpen.key);
    }
    setIsWorldDrawerOpen(false);
    setIsInspectorOpen(false);
    onClearPendingWorldLaunch?.();
  }, [pendingWorldLaunch, worldZones, sanctuary, onClearPendingWorldLaunch]);

  useEffect(() => {
    const prev = prevUnlockedRef.current;
    const newWorldId = sanctuary.unlockedWorldIds.find((id) => !prev.worlds.includes(id));
    const newZoneId = sanctuary.unlockedZoneIds.find((id) => !prev.zones.includes(id));
    prevUnlockedRef.current = {
      zones: sanctuary.unlockedZoneIds,
      worlds: sanctuary.unlockedWorldIds,
    };

    if (newWorldId) {
      const worldDef = getSanctuaryWorldById(newWorldId);
      const label = worldDef ? localizeSanctuary(worldDef.name, locale) : newWorldId;
      setCelebrationText(
        isAr
          ? `🌍 مبروك! فتحت عالماً جديداً: ${label}`
          : language === 'fr'
            ? `🌍 Nouveau monde débloqué : ${label}`
            : `🌍 New World Unlocked: ${label}`
      );
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.7 } });
    } else if (newZoneId) {
      const zoneDef = getSanctuaryZoneById(newZoneId);
      const label = zoneDef ? localizeSanctuary(zoneDef.name, locale) : newZoneId;
      setCelebrationText(
        isAr
          ? `✨ رائع! فتحت منطقة جديدة: ${label}`
          : language === 'fr'
            ? `✨ Nouvelle zone débloquée : ${label}`
            : `✨ New Zone Unlocked: ${label}`
      );
      setSelectedZoneId(newZoneId);
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.75 } });
    }
  }, [sanctuary.unlockedWorldIds, sanctuary.unlockedZoneIds, locale, isAr, language]);

  // Close inspector on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsInspectorOpen(false);
        setIsWorldDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!activeSession) {
      setLiveElapsedSeconds(0);
      return;
    }
    const computeElapsed = () => {
      if (activeSession.isPaused || activeSession.startedAtMs === null) {
        return activeSession.accumulatedSeconds;
      }
      return activeSession.accumulatedSeconds + Math.max(0, Math.floor((Date.now() - activeSession.startedAtMs) / 1000));
    };

    setLiveElapsedSeconds(computeElapsed());
    if (activeSession.isPaused) return;

    const timer = window.setInterval(() => {
      setLiveElapsedSeconds(computeElapsed());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  const activeBuildElementKey = activeSession?.elementKey;
  const activeElementDef = getSanctuaryElementByKey(activeBuildElementKey || selectedElementKey || '');
  const isNight = sanctuary.dayNightMode === 'night';

  const triggerElementCelebration = (elementKey: string) => {
    setCelebratingElementKeys((prev) => (prev.includes(elementKey) ? prev : [...prev, elementKey]));
    worldAmbientAudio.playBuildCompleteFanfare();
    confetti({ particleCount: 55, spread: 60, origin: { y: 0.72 } });
    window.setTimeout(() => {
      setCelebratingElementKeys((prev) => prev.filter((k) => k !== elementKey));
    }, 3400);
  };

  // Sync procedural living-world ambient audio when this tab is visible
  useEffect(() => {
    const lifeTier = Math.min(3, Math.floor((streak + sanctuary.completedElementIds.length) / 5));
    worldAmbientAudio.setConfig({
      enabled: ambientEnabled,
      volume: ambientVolume,
      lifeTier,
      isNight,
    });

    if (isActive && ambientEnabled && ambientVolume > 0) {
      worldAmbientAudio.start();
      const resumeOnInteract = () => {
        worldAmbientAudio.start();
      };
      window.addEventListener('pointerdown', resumeOnInteract, { once: true });
      return () => {
        window.removeEventListener('pointerdown', resumeOnInteract);
      };
    } else {
      worldAmbientAudio.stop();
    }
    return undefined;
  }, [isActive, ambientEnabled, ambientVolume, streak, sanctuary.completedElementIds.length, isNight]);

  useEffect(() => {
    return () => {
      worldAmbientAudio.stop();
    };
  }, []);

  // Auto-advance seamlessly to the next incomplete element during long study sessions
  useEffect(() => {
    if (!activeSession || activeSession.isPaused || !activeElementDef) return;
    const partToken = `${activeSession.sessionId}:${activeSession.partIndex}`;
    if (advancingPartRef.current === partToken) return;

    const activeElementSeconds = Math.max(0, liveElapsedSeconds - activeSession.elementOffsetSeconds);
    const remainingBefore = getSanctuaryElementRemainingSeconds(sanctuary, activeSession.elementKey);
    const thresholdSeconds = Math.max(MINIMUM_VALID_SANCTUARY_SECONDS, remainingBefore);
    if (activeElementSeconds < thresholdSeconds) return;

    advancingPartRef.current = partToken;
    const completedKey = activeSession.elementKey;
    const completedName = localizeSanctuary(activeElementDef.blueprint.name, locale);
    const dateKey = activeSession.occurrenceDateKey || formatDateKey(new Date());
    const partSessionId =
      activeSession.partIndex === 0
        ? activeSession.sessionId
        : `${activeSession.sessionId}-p${activeSession.partIndex}`;

    triggerElementCelebration(completedKey);
    onCommitSanctuarySession?.({
      sessionId: partSessionId,
      studySeconds: thresholdSeconds,
      elementId: completedKey,
      timeBlockId: activeSession.timeBlockId,
      occurrenceDateKey: activeSession.occurrenceDateKey,
      subject: activeSession.subject,
      title: activeSession.title,
      dateKey,
    });

    // Determine next incomplete element across unlocked zones (or next zone if this finishes a zone)
    const nextCandidate = (() => {
      const currentZoneEls = getZoneElements(activeElementDef.zone.id);
      const inCurrentZone = currentZoneEls.find(
        (el) => el.key !== completedKey && getSanctuaryElementStatus(sanctuary, el.key) !== 'completed'
      );
      if (inCurrentZone) return inCurrentZone;

      for (const z of worldZones) {
        const zEls = getZoneElements(z.id);
        const openEl = zEls.find(
          (el) => el.key !== completedKey && getSanctuaryElementStatus(sanctuary, el.key) !== 'completed'
        );
        if (openEl) return openEl;
      }
      return undefined;
    })();

    if (nextCandidate) {
      const nextName = localizeSanctuary(nextCandidate.blueprint.name, locale);
      setSelectedZoneId(nextCandidate.blueprint.zoneId);
      setSelectedElementKey(nextCandidate.key);
      setActiveSession((prev) =>
        prev && prev.sessionId === activeSession.sessionId && prev.partIndex === activeSession.partIndex
          ? {
              ...prev,
              elementKey: nextCandidate.key,
              elementOffsetSeconds: prev.elementOffsetSeconds + thresholdSeconds,
              partIndex: prev.partIndex + 1,
            }
          : prev
      );
      toast.success(
        isAr ? `✨ اكتمل ${completedName}!` : language === 'fr' ? `✨ ${completedName} terminé !` : `✨ ${completedName} complete!`,
        isAr
          ? `تم الانتقال تلقائياً لبناء: ${nextName}`
          : language === 'fr'
            ? `Passage automatique à : ${nextName}`
            : `Auto-advancing to: ${nextName}`
      );
    } else {
      setActiveSession((prev) =>
        prev && prev.sessionId === activeSession.sessionId && prev.partIndex === activeSession.partIndex
          ? {
              ...prev,
              elementOffsetSeconds: prev.elementOffsetSeconds + thresholdSeconds,
              partIndex: prev.partIndex + 1,
            }
          : prev
      );
      toast.success(
        isAr ? `🎉 اكتمل ${completedName}!` : language === 'fr' ? `🎉 ${completedName} terminé !` : `🎉 ${completedName} complete!`,
        isAr ? 'مبروك! أكملت كل مباني هذا العالم.' : 'World complete! Remaining minutes are saved.'
      );
    }
  }, [activeSession, liveElapsedSeconds, sanctuary, activeElementDef, worldZones, locale, isAr, language, onCommitSanctuarySession, toast]);

  const worldProgress = getSanctuaryWorldProgress(sanctuary, currentWorld.id);
  const totalHoursText = formatDurationCompact(sanctuary.totalStudySeconds, locale);
  const bankedMinutes = Math.floor(sanctuary.bankedBuildSeconds / 60);

  const getLocalizedSubject = (subj: string) => {
    const found = BAC_SUBJECTS.find(
      (s) => s.id.toLowerCase() === subj.toLowerCase() || s.name.toLowerCase() === subj.toLowerCase()
    );
    const baseName = found ? found.name : subj;
    return getSubjectDisplayName(baseName, isAr);
  };

  const handleSelectElement = (elementKey: string, zoneId: string) => {
    chimePlayer.playChime('click');
    if (activeSession) {
      if (elementKey === activeSession.elementKey) {
        setIsInspectorOpen((prev) => !prev);
      } else {
        setSelectedZoneId(zoneId);
        setSelectedElementKey(elementKey);
        setIsInspectorOpen(true);
      }
      return;
    }
    setSelectedZoneId(zoneId);
    setSelectedElementKey(elementKey);
    setIsInspectorOpen(true);
  };

  const handleToggleDayNight = () => {
    chimePlayer.playChime('click');
    updateSanctuary(setSanctuaryDayNight(sanctuary, isNight ? 'day' : 'night'));
  };

  const handleStartLiveBuild = () => {
    const targetKey =
      selectedElementKey ||
      zoneElements.find((e) => getSanctuaryElementStatus(sanctuary, e.key) !== 'completed')?.key;
    if (!targetKey) return;

    const subj = activeLaunch?.subject || selectedSubject || 'general';
    const title = activeLaunch?.title || getLocalizedSubject(subj);

    chimePlayer.playChime('click');
    advancingPartRef.current = null;
    setActiveSession({
      sessionId: `sanctuary-${Date.now()}`,
      elementKey: targetKey,
      elementOffsetSeconds: 0,
      partIndex: 0,
      subject: subj,
      title,
      plannedMinutes: activeLaunch?.plannedMinutes,
      timeBlockId: activeLaunch?.timeBlockId,
      occurrenceDateKey: activeLaunch?.occurrenceDateKey,
      startedAtMs: Date.now(),
      accumulatedSeconds: 0,
      isPaused: false,
    });
    // Auto-collapse card so the user sees the crane and building clearly while working
    setIsInspectorOpen(false);
  };

  const handleTogglePause = () => {
    if (!activeSession) return;
    chimePlayer.playChime('click');
    if (activeSession.isPaused) {
      setActiveSession({
        ...activeSession,
        isPaused: false,
        startedAtMs: Date.now(),
      });
    } else {
      const elapsedNow =
        activeSession.accumulatedSeconds +
        (activeSession.startedAtMs ? Math.max(0, Math.floor((Date.now() - activeSession.startedAtMs) / 1000)) : 0);
      setActiveSession({
        ...activeSession,
        isPaused: true,
        startedAtMs: null,
        accumulatedSeconds: elapsedNow,
      });
    }
  };

  const handleFinishSession = () => {
    if (!activeSession) return;
    const totalSeconds =
      activeSession.accumulatedSeconds +
      (!activeSession.isPaused && activeSession.startedAtMs
        ? Math.max(0, Math.floor((Date.now() - activeSession.startedAtMs) / 1000))
        : 0);

    if (activeSession.partIndex === 0 && totalSeconds < MINIMUM_VALID_SANCTUARY_SECONDS) {
      toast.info(
        isAr ? 'الجلسة قصيرة جداً' : language === 'fr' ? 'Session trop courte' : 'Session too short',
        isAr
          ? 'ادرس دقيقة واحدة على الأقل ليتم احتساب البناء وتسجيل الساعات.'
          : language === 'fr'
            ? 'Étudiez au moins 1 minute pour enregistrer la construction.'
            : 'Study at least 1 minute to save progress and study hours.'
      );
      return;
    }

    const remainingSeconds = Math.max(0, totalSeconds - activeSession.elementOffsetSeconds);
    const dateKey = activeSession.occurrenceDateKey || formatDateKey(new Date());

    if (remainingSeconds >= MINIMUM_VALID_SANCTUARY_SECONDS) {
      const finalSessionId =
        activeSession.partIndex === 0
          ? activeSession.sessionId
          : `${activeSession.sessionId}-p${activeSession.partIndex}`;
      const remainingToComplete = getSanctuaryElementRemainingSeconds(sanctuary, activeSession.elementKey);
      if (remainingToComplete > 0 && remainingSeconds >= remainingToComplete) {
        triggerElementCelebration(activeSession.elementKey);
      } else {
        chimePlayer.playChime('complete');
      }

      onCommitSanctuarySession?.({
        sessionId: finalSessionId,
        studySeconds: remainingSeconds,
        elementId: activeSession.elementKey,
        timeBlockId: activeSession.timeBlockId,
        occurrenceDateKey: activeSession.occurrenceDateKey,
        subject: activeSession.subject,
        title: activeSession.title,
        dateKey,
      });
    } else {
      chimePlayer.playChime('complete');
    }

    toast.success(
      isAr ? 'تم تسجيل الجلسة والبناء ✓' : language === 'fr' ? 'Session et construction enregistrées ✓' : 'Study & build saved ✓',
      `${activeSession.title} · ${formatDurationCompact(totalSeconds, locale)}`
    );

    setActiveSession(null);
    setActiveLaunch(null);
    setIsInspectorOpen(false);
  };

  const handleCancelSession = () => {
    chimePlayer.playChime('uncheck');
    setActiveSession(null);
    setIsInspectorOpen(false);
  };

  const handleSpendBanked = (elementKey: string) => {
    if (sanctuary.bankedBuildSeconds < 60) return;
    const next = allocateBankedBuildSeconds(sanctuary, elementKey);
    if (next !== sanctuary) {
      chimePlayer.playChime('complete');
      updateSanctuary(next);
      toast.success(
        isAr ? 'تم تطبيق رصيد البلانر ✓' : language === 'fr' ? 'Crédit du planning appliqué ✓' : 'Planner credits applied ✓'
      );
    }
  };

  const selectedElementStatus = selectedElementKey
    ? getSanctuaryElementStatus(sanctuary, selectedElementKey)
    : 'available';
  const selectedRemainingSec = selectedElementKey
    ? getSanctuaryElementRemainingSeconds(sanctuary, selectedElementKey)
    : 0;

  const activeElementSeconds = activeSession
    ? Math.max(0, liveElapsedSeconds - activeSession.elementOffsetSeconds)
    : 0;
  const activeBaseProgress = activeSession ? getSanctuaryElementProgress(sanctuary, activeSession.elementKey) : 0;
  const activeRequiredSec = activeElementDef ? activeElementDef.blueprint.durationMinutes * 60 : 1200;
  const activeLiveProgress = Math.min(1, activeBaseProgress + activeElementSeconds / Math.max(1, activeRequiredSec));
  const activeLivePercent = Math.round(activeLiveProgress * 100);
  const activeRemainingBeforeStart = activeSession
    ? getSanctuaryElementRemainingSeconds(sanctuary, activeSession.elementKey)
    : 0;
  const hasOverflowToBank = Boolean(activeSession && activeElementSeconds > activeRemainingBeforeStart);

  const activeSubjectColor = useMemo(
    () => getSubjectNeonColor(activeSession?.subject || activeLaunch?.subject || selectedSubject),
    [activeSession?.subject, activeLaunch?.subject, selectedSubject]
  );

  const bacMilestones = useMemo(
    () =>
      computeBacMilestones({
        sanctuary,
        streak,
        completedTasksCount,
        reviewedLessonsCount,
      }),
    [sanctuary, streak, completedTasksCount, reviewedLessonsCount]
  );

  const milestoneGems = useMemo(
    () => bacMilestones.map((m) => ({ color: m.color, unlocked: m.unlocked })),
    [bacMilestones]
  );
  const unlockedMilestonesCount = bacMilestones.filter((m) => m.unlocked).length;

  const currentPlanet = useMemo(
    () => getPlanetById(universeState.currentPlanetId) || getPlanetById(FIRST_PLANET_ID) || PLANETS[0],
    [universeState.currentPlanetId]
  );

  const planetProgressById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of PLANETS) {
      const required = p.requiredBlueprintIds;
      const done = required.filter((bpId) =>
        universeState.completedBuildingIds.includes(`${p.id}:${bpId}`)
      ).length;
      map[p.id] = required.length > 0 ? done / required.length : 0;
    }
    return map;
  }, [universeState.completedBuildingIds]);

  const planetBuildings = useMemo(
    () => getPlanetBuildings(currentPlanet.id),
    [currentPlanet.id]
  );

  const progressByBuilding = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of planetBuildings) {
      map[entry.id] = getBuildingProgress(universeState, entry.id);
    }
    return map;
  }, [planetBuildings, universeState]);

  const selectedUniverseEntry = useMemo(
    () => planetBuildings.find((b) => b.id === selectedUniverseBuildingId) || planetBuildings[0],
    [planetBuildings, selectedUniverseBuildingId]
  );

  const universeAchievementsCount = Object.keys(universeState.achievementUnlocks).length;

  if (viewMode === 'galaxy') {
    const xpPct = universeState.xpToNextLevel > 0
      ? Math.min(100, Math.round((universeState.xpIntoLevel / universeState.xpToNextLevel) * 100))
      : 0;
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="relative w-full h-[calc(100vh-225px)] min-h-[440px] rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-2xl select-none bg-[#080d1b]"
      >
        <Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-300">
              {isAr ? 'جاري تحميل خريطة المجرة...' : language === 'fr' ? 'Chargement de la galaxie...' : 'Loading galaxy map...'}
            </div>
          }
        >
          <LazyStudyUniverseScene
            language={locale}
            active={isActive}
            mode={galaxySceneMode}
            planet={currentPlanet}
            unlockedPlanetIds={universeState.unlockedPlanetIds}
            completedPlanetIds={universeState.completedPlanetIds}
            planetProgressById={planetProgressById}
            graphicsPreset={universeState.graphicsPreset}
            selectedBuildingId={selectedUniverseEntry?.id}
            progressByBuilding={progressByBuilding}
            completedBuildingIds={universeState.completedBuildingIds}
            onSelectPlanet={(planetId) => {
              if (!universeState.unlockedPlanetIds.includes(planetId)) return;
              onUniverseChange(setCurrentPlanet(universeState, planetId));
              setGalaxySceneMode('planet');
            }}
            onSelectBuilding={(buildingId) => setSelectedUniverseBuildingId(buildingId)}
          />
        </Suspense>

        {/* Top-Start Switcher & Navigation */}
        <div className="absolute top-3.5 start-3.5 z-20 flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setViewMode('sanctuary')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border bg-white/90 text-slate-900 border-slate-200 hover:bg-white cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            <span>{isAr ? 'الجزيرة' : language === 'fr' ? 'Île 3D' : 'Island 3D'}</span>
          </button>

          {galaxySceneMode === 'planet' && (
            <button
              type="button"
              onClick={() => setGalaxySceneMode('galaxy')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border bg-slate-900/85 text-white border-white/15 hover:bg-slate-800 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-300" />
              <span>{isAr ? 'خريطة المجرة' : language === 'fr' ? 'Galaxie' : 'Galaxy'}</span>
            </button>
          )}

          <div className="inline-flex items-center rounded-full bg-slate-900/85 backdrop-blur-md border border-white/15 p-0.5 text-[10.5px] font-bold">
            {(['low', 'medium', 'high'] as UniverseGraphicsPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onUniverseChange(setGraphicsPreset(universeState, preset))}
                className={`px-2 py-1 rounded-full transition-colors cursor-pointer ${
                  universeState.graphicsPreset === preset
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {preset === 'low'
                  ? isAr ? 'خفيف' : language === 'fr' ? 'Bas' : 'Low'
                  : preset === 'medium'
                    ? isAr ? 'متوسط' : language === 'fr' ? 'Moyen' : 'Med'
                    : isAr ? 'عالٍ' : language === 'fr' ? 'Élevé' : 'High'}
              </button>
            ))}
          </div>
        </div>

        {/* Top-End Level / XP / Achievements */}
        <div className="absolute top-3.5 end-3.5 z-20 flex flex-col items-end gap-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/88 backdrop-blur-md border border-white/15 text-white text-xs font-bold shadow-lg">
            <span className="text-amber-300 font-mono">Lv.{universeState.level}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono text-cyan-300">{universeState.totalXP} XP</span>
            <span className="text-slate-500">·</span>
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono">{universeAchievementsCount}/{ACHIEVEMENTS.length}</span>
          </div>
          <div className="w-40 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500" style={{ width: `${xpPct}%` }} />
          </div>
        </div>

        {/* Bottom Docked Info & Authoritative Focus Launch */}
        <div className="absolute bottom-3 start-3 end-3 z-20 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto max-w-sm rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/15 p-3 text-white shadow-2xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold truncate">
                {localizeUniverse(currentPlanet.name, locale)}
              </div>
              <span className="text-[10.5px] font-mono text-cyan-300">
                {Math.round((planetProgressById[currentPlanet.id] || 0) * 100)}%
              </span>
            </div>
            {galaxySceneMode === 'planet' && selectedUniverseEntry && (
              <div className="text-[11px] text-slate-300 space-y-0.5">
                <div className="font-bold text-white flex items-center justify-between gap-2">
                  <span>{localizeUniverse(selectedUniverseEntry.blueprint.name, locale)}</span>
                  <span className="font-mono text-amber-300">
                    {Math.round((progressByBuilding[selectedUniverseEntry.id] || 0) * 100)}%
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-400">
                  {getBuildingStatus(universeState, selectedUniverseEntry.id) === 'completed'
                    ? (isAr ? 'مكتمل ✓' : language === 'fr' ? 'Terminé ✓' : 'Completed ✓')
                    : (isAr
                        ? `المتبقي: ${formatDurationCompact(getBuildingRemainingSeconds(universeState, selectedUniverseEntry.id), locale)}`
                        : `${formatDurationCompact(getBuildingRemainingSeconds(universeState, selectedUniverseEntry.id), locale)} left`)}
                  {' · '}+{selectedUniverseEntry.blueprint.completionXP} XP
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenFocusMode}
              className="w-full py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isAr ? 'ابدأ جلسة Focus لبناء هذا العالم' : language === 'fr' ? 'Lancer Focus pour construire' : 'Start Focus Session'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative w-full h-[calc(100vh-225px)] min-h-[420px] rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-2xl select-none bg-[#060a12]"
    >
      {/* Full-Bleed Top-Down Pixel-Art Isometric Scene */}
      <SanctuaryCanvas
        ref={sceneRef}
        active={isActive}
        world={currentWorld}
        sanctuary={sanctuary}
        language={locale}
        selectedElementKey={isInspectorOpen ? selectedElementKey : undefined}
        activeBuildElementKey={activeBuildElementKey}
        liveAddedSeconds={activeElementSeconds}
        streak={streak}
        activeSubjectColor={activeSubjectColor}
        milestoneGems={milestoneGems}
        celebratingElementKeys={celebratingElementKeys}
        showLabels={showLabels}
        smartLabels={smartLabels}
        onSelectElement={handleSelectElement}
        onClearSelection={() => setIsInspectorOpen(false)}
      />

      {/* TOP-LEFT / TOP-START HUD: Galaxy Switcher + Day/Night + Zoom + Labels */}
      <div className="absolute top-3.5 start-3.5 z-20 flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setViewMode('galaxy')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border bg-indigo-600/90 text-white border-indigo-400 hover:bg-indigo-500 transition-all cursor-pointer active:scale-95"
          title={isAr ? 'عرض المجرة والكواكب السبع (مرتبطة بـ Focus)' : language === 'fr' ? 'Vue Galaxie & 7 planètes (liée à Focus)' : 'Galaxy & 7 Planets View (linked to Focus)'}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{isAr ? 'المجرة' : language === 'fr' ? 'Galaxie' : 'Galaxy'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleDayNight}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border transition-all cursor-pointer active:scale-95 ${
            isNight
              ? 'bg-slate-900/85 text-amber-200 border-white/15 hover:bg-slate-800/90'
              : 'bg-white/90 text-slate-800 border-slate-200 hover:bg-white'
          }`}
        >
          {isNight ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
          <span>{isNight ? (isAr ? 'ليل' : 'Nuit') : (isAr ? 'نهار' : 'Jour')}</span>
        </button>

        <div className="flex items-center bg-white/90 dark:bg-slate-900/85 backdrop-blur-md rounded-full p-0.5 shadow-lg border border-slate-200/80 dark:border-white/15">
          <button
            type="button"
            onClick={() => sceneRef.current?.zoomOut()}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
            title={isAr ? 'تصغير' : 'Zoom -'}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sceneRef.current?.zoomIn()}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
            title={isAr ? 'تكبير' : 'Zoom +'}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sceneRef.current?.resetView()}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
            title={isAr ? 'إعادة ضبط الكاميرا' : 'Reset camera'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {activeSession && (
            <button
              type="button"
              onClick={() => sceneRef.current?.focusActiveBuilding()}
              className="w-7 h-7 rounded-full flex items-center justify-center text-amber-500 hover:bg-amber-500/15 cursor-pointer transition-colors"
              title={isAr ? 'تركيز الزوم على البناء' : language === 'fr' ? 'Zoomer sur la construction' : 'Focus active build'}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowLabels((prev) => !prev)}
          className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg backdrop-blur-md border transition-all cursor-pointer ${
            showLabels
              ? 'bg-indigo-600 text-white border-indigo-400'
              : 'bg-white/90 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/15'
          }`}
          title={isAr ? 'إظهار/إخفاء الشارات' : 'Toggle labels'}
        >
          <Tag className="w-3.5 h-3.5" />
        </button>

        {showLabels && (
          <button
            type="button"
            onClick={() => setSmartLabels((prev) => !prev)}
            className={`px-2.5 h-8 rounded-full inline-flex items-center gap-1 text-[11px] font-bold shadow-lg backdrop-blur-md border transition-all cursor-pointer ${
              smartLabels
                ? 'bg-emerald-500/90 text-white border-emerald-400'
                : 'bg-white/90 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/15'
            }`}
            title={
              isAr
                ? 'الوضع الذكي: تقليص شارات المباني المكتملة'
                : language === 'fr'
                  ? 'Étiquettes intelligentes : compacter les bâtiments terminés'
                  : 'Smart Labels: compact completed pins'
            }
          >
            <Sparkles className="w-3 h-3" />
            <span className="hidden sm:inline">
              {smartLabels
                ? isAr ? 'ذكي' : language === 'fr' ? 'Compact' : 'Smart'
                : isAr ? 'الكل' : language === 'fr' ? 'Tout' : 'All'}
            </span>
          </button>
        )}

        {onToggleAmbient && (
          <button
            type="button"
            onClick={onToggleAmbient}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg backdrop-blur-md border transition-all cursor-pointer ${
              ambientEnabled
                ? 'bg-amber-500/90 text-slate-950 border-amber-300'
                : 'bg-white/90 dark:bg-slate-900/85 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-white/15'
            }`}
            title={
              ambientEnabled
                ? isAr ? 'كتم صوت العالم الحي' : language === 'fr' ? 'Couper l’ambiance du monde' : 'Mute world ambience'
                : isAr ? 'تشغيل صوت العالم الحي' : language === 'fr' ? 'Activer l’ambiance du monde' : 'Enable world ambience'
            }
          >
            {ambientEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* TOP-RIGHT / TOP-END HUD: World Progress + Baccalaureate Museum + Banked Credits */}
      <div className="absolute top-3.5 end-3.5 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsMilestonesOpen((prev) => !prev);
              setIsWorldDrawerOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border transition-all cursor-pointer ${
              isMilestonesOpen
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/92 dark:bg-slate-900/88 text-slate-800 dark:text-slate-100 border-slate-200/80 dark:border-white/15 hover:scale-[1.02]'
            }`}
            title={isAr ? 'متحف إنجازات البكالوريا' : language === 'fr' ? 'Musée des Succès Bac' : 'Baccalaureate Milestones Museum'}
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-mono">{unlockedMilestonesCount}/{bacMilestones.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsWorldDrawerOpen((prev) => !prev);
              setIsMilestonesOpen(false);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/92 dark:bg-slate-900/88 text-slate-800 dark:text-slate-100 text-xs font-bold shadow-lg backdrop-blur-md border border-slate-200/80 dark:border-white/15 hover:scale-[1.02] transition-all cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>{localizeSanctuary(currentWorld.name, locale)}</span>
            <span className="text-slate-400">·</span>
            <span className="text-indigo-600 dark:text-indigo-300">
              {worldProgress.completedElements}/{worldProgress.totalElements}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono">{totalHoursText}</span>
          </button>
        </div>

        {/* Baccalaureate Achievement Museum Tree Popover */}
        {isMilestonesOpen && (
          <div className="w-72 sm:w-80 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl border border-slate-200 dark:border-white/15 space-y-2.5 text-start">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-white">
                <Award className="w-4 h-4 text-amber-500" />
                <span>
                  {isAr ? 'متحف إنجازات البكالوريا' : language === 'fr' ? 'Musée des Succès Bac' : 'Baccalaureate Milestones'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMilestonesOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pe-0.5">
              {bacMilestones.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs ${
                    m.unlocked
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-slate-50/70 dark:bg-white/5 border-slate-200/70 dark:border-white/10 opacity-75'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: m.unlocked ? m.color : '#64748b' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900 dark:text-white">
                      <span className="truncate">{m.title[locale]}</span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                        {m.unlocked ? '✓' : m.progressText}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                      {m.description[locale]}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {bankedMinutes >= 1 && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/95 text-slate-950 text-[11px] font-bold shadow-lg">
            <Zap className="w-3 h-3 fill-current" />
            <span>
              {isAr
                ? `رصيد البلانر: ${formatDurationCompact(sanctuary.bankedBuildSeconds, locale)}`
                : language === 'fr'
                  ? `Crédit planning : ${formatDurationCompact(sanctuary.bankedBuildSeconds, locale)}`
                  : `Planner Credit: ${formatDurationCompact(sanctuary.bankedBuildSeconds, locale)}`}
            </span>
          </div>
        )}

        {/* World & Zones Switcher Popover */}
        {isWorldDrawerOpen && (
          <div className="w-72 sm:w-80 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl border border-slate-200 dark:border-white/15 space-y-3 text-start">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-white">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>
                  {isAr ? 'العوالم والمراحل' : language === 'fr' ? 'Mondes & Étapes' : 'Worlds & Progression'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsWorldDrawerOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {SANCTUARY_WORLDS.map((w) => {
                const unlocked = sanctuary.unlockedWorldIds.includes(w.id);
                const prog = getSanctuaryWorldProgress(sanctuary, w.id);
                const isCurrent = w.id === currentWorld.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      updateSanctuary(setCurrentSanctuaryLocation(sanctuary, w.id));
                      setIsWorldDrawerOpen(false);
                    }}
                    className={`w-full text-start p-2.5 rounded-xl border transition-all ${
                      isCurrent
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50'
                        : unlocked
                          ? 'border-slate-200 dark:border-white/10 hover:border-indigo-300 cursor-pointer'
                          : 'border-slate-200/60 dark:border-white/5 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100">
                      <span className="flex items-center gap-1.5">
                        {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400" />}
                        {localizeSanctuary(w.name, locale)}
                      </span>
                      <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-300">
                        {prog.completedElements}/{prog.totalElements}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${Math.round(prog.ratio * 100)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Celebration Toast Banner */}
      {celebrationText && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 text-white text-xs font-bold shadow-xl animate-bounce">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{celebrationText}</span>
          <button
            type="button"
            onClick={() => setCelebrationText(null)}
            className="ms-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* NON-BLOCKING BOTTOM BAR WHEN CARD IS CLOSED */}
      {!isInspectorOpen && (
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-2rem)]">
          {activeSession ? (
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 backdrop-blur-md border border-white/15 shadow-2xl text-white text-xs">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <button
                type="button"
                onClick={() => setIsInspectorOpen(true)}
                className="flex items-center gap-2 hover:text-amber-300 transition-colors cursor-pointer"
                title={isAr ? 'فتح لوحة البناء' : 'Open details'}
              >
                <span className="font-mono font-black text-sm text-indigo-300 tabular-nums">
                  {formatTimerMMSS(liveElapsedSeconds)}
                </span>
                <span className="font-bold truncate max-w-[140px]">
                  {activeElementDef ? localizeSanctuary(activeElementDef.blueprint.name, locale) : ''}
                </span>
                <span className="font-mono font-bold text-amber-400">{activeLivePercent}%</span>
                <Maximize2 className="w-3 h-3 opacity-70" />
              </button>
              <div className="h-4 w-px bg-white/15" />
              <button
                type="button"
                onClick={handleTogglePause}
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
                title={activeSession.isPaused ? (isAr ? 'استئناف' : 'Resume') : (isAr ? 'إيقاف مؤقت' : 'Pause')}
              >
                {activeSession.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3 stroke-[3]" />
                <span>{isAr ? 'إنهاء' : language === 'fr' ? 'Terminer' : 'Finish'}</span>
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/15 shadow-xl text-slate-200 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {activeLaunch ? (
                <span>
                  {isAr
                    ? `من البلانر: ${getLocalizedSubject(activeLaunch.subject)} (${activeLaunch.plannedMinutes} د) — اضغط على أي عنصر في القرية لبنائه`
                    : language === 'fr'
                      ? `Planning : ${getLocalizedSubject(activeLaunch.subject)} (${activeLaunch.plannedMinutes}m) — Cliquez sur un terrain pour bâtir`
                      : `From Planner: ${getLocalizedSubject(activeLaunch.subject)} (${activeLaunch.plannedMinutes}m) — Click any plot to build`}
                </span>
              ) : (
                <span>
                  {isAr
                    ? 'اضغط على أي عنصر في القرية لاختياره وبنائه'
                    : language === 'fr'
                      ? 'Cliquez sur un emplacement du village pour le construire'
                      : 'Click any plot in the village to inspect & build'}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* DOCKED SIDE CONTROL CARD (Lower-start edge so buildings & laser crane remain unobstructed!) */}
      {isInspectorOpen && (
        <div className="absolute bottom-3 start-3 z-20 w-[calc(100%-1.5rem)] sm:w-[276px] max-h-[calc(100%-4.5rem)] flex flex-col rounded-2xl bg-white/92 dark:bg-[#111728]/92 backdrop-blur-xl p-2.5 sm:p-3 shadow-2xl border border-slate-200/90 dark:border-white/15 text-slate-900 dark:text-slate-100">
          {!activeSession || (selectedElementKey && selectedElementKey !== activeSession.elementKey) ? (
            <div className="flex flex-col min-h-0 gap-2">
              {/* Card Header with Close (X) button */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {activeElementDef
                      ? localizeSanctuary(activeElementDef.blueprint.name, locale)
                      : isAr ? 'اختر عنصراً للبناء' : 'Build Element'}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 shrink-0">
                    {isAr ? `المستوى ${sanctuary.level}` : `Lv.${sanctuary.level}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInspectorOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                  title={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 overflow-y-auto pe-0.5 min-h-0">
                {activeLaunch && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-500/30">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                        {isAr ? 'جاهز من البلانر' : language === 'fr' ? 'Depuis le Planning' : 'From Planner'}
                      </div>
                      <div className="text-xs font-extrabold truncate text-slate-900 dark:text-white">
                        {getLocalizedSubject(activeLaunch.subject)} · {activeLaunch.title}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-mono font-bold shrink-0">
                      {isAr ? `${activeLaunch.plannedMinutes} د` : `${activeLaunch.plannedMinutes}m`}
                    </span>
                  </div>
                )}

                {/* Zone Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {worldZones.map((zone) => {
                    const unlocked = sanctuary.unlockedZoneIds.includes(zone.id);
                    const prog = getSanctuaryZoneProgress(sanctuary, zone.id);
                    const isCurrentZone = zone.id === selectedZoneId;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          setSelectedZoneId(zone.id);
                          updateSanctuary(setCurrentSanctuaryLocation(sanctuary, currentWorld.id, zone.id));
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap border transition-all ${
                          isCurrentZone
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : unlocked
                              ? 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 cursor-pointer'
                              : 'bg-slate-100/60 dark:bg-white/5 text-slate-400 border-transparent opacity-60 cursor-not-allowed'
                        }`}
                      >
                        {!unlocked && <Lock className="w-2.5 h-2.5" />}
                        <span>{localizeSanctuary(zone.name, locale)}</span>
                        <span className="opacity-75 font-mono">
                          {prog.completedCount}/{prog.totalCount}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Horizontal Element Selector */}
                <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                  {zoneElements.map(({ key, blueprint }) => {
                    const status = getSanctuaryElementStatus(sanctuary, key);
                    const progress = getSanctuaryElementProgress(sanctuary, key);
                    const isSelected = selectedElementKey === key;
                    const pct = Math.round(progress * 100);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setSelectedZoneId(blueprint.zoneId);
                          setSelectedElementKey(key);
                        }}
                        className={`min-w-[110px] text-start p-2 rounded-2xl border transition-all cursor-pointer shrink-0 ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 ring-1 ring-indigo-500/40'
                            : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5'
                        }`}
                      >
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {localizeSanctuary(blueprint.name, locale)}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10.5px] font-medium">
                          <span className="text-slate-500 dark:text-slate-400">
                            {isAr ? `${blueprint.durationMinutes} د` : `${blueprint.durationMinutes}m`}
                          </span>
                          {status === 'completed' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : pct > 0 ? (
                            <span className="text-amber-500 font-mono font-bold">{pct}%</span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {!activeLaunch && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {BAC_SUBJECTS.slice(0, 7).map((subj) => {
                      const active = selectedSubject === subj.id;
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => setSelectedSubject(subj.id)}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                              : 'bg-white dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                          }`}
                        >
                          {getSubjectDisplayName(subj.name, isAr)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {bankedMinutes >= 1 && selectedElementKey && selectedElementStatus !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => handleSpendBanked(selectedElementKey)}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-800 dark:text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {isAr
                        ? `استعمل رصيد البلانر (+${Math.min(bankedMinutes, Math.ceil(selectedRemainingSec / 60))} د)`
                        : language === 'fr'
                          ? `Utiliser crédit planning (+${Math.min(bankedMinutes, Math.ceil(selectedRemainingSec / 60))} min)`
                          : `Use Planner Credit (+${Math.min(bankedMinutes, Math.ceil(selectedRemainingSec / 60))}m)`}
                    </span>
                  </button>
                )}
              </div>

              <div className="shrink-0 pt-1.5 border-t border-slate-200/60 dark:border-white/10">
                <button
                  type="button"
                  disabled={Boolean(activeSession)}
                  onClick={handleStartLiveBuild}
                  className="w-full py-2.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span className="truncate">
                    {activeElementDef
                      ? isAr
                        ? `ابدأ البناء · ${localizeSanctuary(activeElementDef.blueprint.name, locale)}`
                        : language === 'fr'
                          ? `Bâtir · ${localizeSanctuary(activeElementDef.blueprint.name, locale)}`
                          : `Start Building · ${localizeSanctuary(activeElementDef.blueprint.name, locale)}`
                      : isAr
                        ? 'ابدأ جلسة الدراسة'
                        : 'Start Study Session'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* ACTIVE LIVE SESSION CARD (Only shown when clicked!) */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate font-medium">
                  {isAr ? 'تبني الآن' : language === 'fr' ? 'En construction' : 'Building now'} ·{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {getLocalizedSubject(activeSession.subject)}
                  </strong>
                  {activeSession.title ? ` · ${activeSession.title}` : ''}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeSession.plannedMinutes && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[10.5px]">
                      <Clock className="w-3 h-3 inline me-1" />
                      {isAr ? `${activeSession.plannedMinutes} د` : `${activeSession.plannedMinutes}m`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsInspectorOpen(false)}
                    className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    title={isAr ? 'تصغير' : 'Minimize'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {activeElementDef ? localizeSanctuary(activeElementDef.blueprint.name, locale) : ''}
                  </div>
                  <div className="text-[11px] font-bold text-amber-500">
                    {activeLivePercent}% {isAr ? 'مكتمل' : language === 'fr' ? 'achevé' : 'built'}
                  </div>
                </div>
                <div className="text-3xl font-mono font-black tracking-tight text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatTimerMMSS(liveElapsedSeconds)}
                </div>
              </div>

              <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${activeLivePercent}%` }}
                />
              </div>

              {hasOverflowToBank && (
                <div className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'اكتمل العنصر! الدقائق الإضافية تُحفظ في رصيد البناء.'
                      : language === 'fr'
                        ? 'Élément terminé ! Surplus conservé en crédit.'
                        : 'Element complete! Extra minutes saved to Build Credit.'}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="py-2 px-3 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {activeSession.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>
                    {activeSession.isPaused
                      ? isAr ? 'استئناف' : 'Reprendre'
                      : isAr ? 'وقف شوية' : 'Pause'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleFinishSession}
                  className="py-2 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{isAr ? 'أنهيت وحفظ' : language === 'fr' ? 'Terminer' : 'Finish & Save'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCancelSession}
                className="w-full text-center text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء الجلسة دون تسجيل' : language === 'fr' ? 'Annuler sans enregistrer' : 'Cancel without saving'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function formatTimerMMSS(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatDurationCompact(totalSeconds: number, language: SanctuaryLanguage): string {
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (language === 'ar') {
    if (hrs === 0) return `${mins} د`;
    if (rem === 0) return `${hrs} س`;
    return `${hrs} س ${rem} د`;
  }
  if (hrs === 0) return `${mins}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}
