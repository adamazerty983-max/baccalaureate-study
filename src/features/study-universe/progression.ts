import {
  ACHIEVEMENTS,
  BUILDING_BLUEPRINTS,
  CONSTRUCTION_MILESTONES,
  FIRST_PLANET_ID,
  MINIMUM_VALID_FOCUS_SECONDS,
  PLANETS,
  XP_PER_STUDY_MINUTES,
  getBuildingById,
  getPlanetById,
} from './catalog';
import type {
  AchievementDefinition,
  BuildingStatus,
  FocusSessionCommit,
  FocusSessionCredit,
  StudyUniverseState,
  UniverseReward,
} from './types';

const MAX_SESSION_SECONDS = 24 * 60 * 60;

export function createInitialStudyUniverseState(now = new Date().toISOString()): StudyUniverseState {
  return {
    version: 1,
    currentPlanetId: FIRST_PLANET_ID,
    unlockedPlanetIds: [FIRST_PLANET_ID],
    sessionCredits: {},
    buildingStudySeconds: {},
    completedBuildingIds: [],
    completedPlanetIds: [],
    achievementUnlocks: {},
    xpLedger: {},
    totalXP: 0,
    level: 1,
    xpIntoLevel: 0,
    xpToNextLevel: getXpNeededForNextLevel(1),
    graphicsPreset: 'low',
    updatedAt: now,
  };
}

export function migrateStudyUniverseState(value: unknown): StudyUniverseState {
  const initial = createInitialStudyUniverseState();
  if (!isRecord(value)) return initial;

  const storedVersion = asFiniteNumber(value.version, 0);
  if (storedVersion > initial.version) {
    return {
      ...initial,
      version: storedVersion,
      unsupportedPayload: value,
    };
  }

  const rawCredits = isRecord(value.sessionCredits) ? value.sessionCredits : {};
  const sessionCredits: Record<string, FocusSessionCredit> = {};
  for (const [key, raw] of Object.entries(rawCredits)) {
    if (!isRecord(raw)) continue;
    const sessionId = asString(raw.sessionId, key);
    const studySeconds = clampSeconds(raw.studySeconds);
    if (!sessionId || studySeconds < MINIMUM_VALID_FOCUS_SECONDS) continue;
    const buildingId = typeof raw.buildingId === 'string' ? raw.buildingId : undefined;
    const constructionSeconds = buildingId
      ? Math.min(studySeconds, clampSeconds(raw.constructionSeconds))
      : 0;
    sessionCredits[sessionId] = {
      sessionId,
      studySeconds,
      ...(buildingId && constructionSeconds > 0 ? { buildingId } : {}),
      constructionSeconds,
      occurredAt: asString(raw.occurredAt, initial.updatedAt),
    };
  }

  const achievementUnlocks = isRecord(value.achievementUnlocks)
    ? Object.fromEntries(Object.entries(value.achievementUnlocks)
        .filter(([id, timestamp]) => typeof timestamp === 'string' && ACHIEVEMENTS.some((item) => item.id === id))
        .map(([id, timestamp]) => [id, timestamp as string]))
    : {};

  const viewPlanetId = asString(value.currentPlanetId, FIRST_PLANET_ID);
  const state: StudyUniverseState = {
    ...initial,
    currentPlanetId: getPlanetById(viewPlanetId) ? viewPlanetId : FIRST_PLANET_ID,
    sessionCredits,
    achievementUnlocks,
    graphicsPreset: isGraphicsPreset(value.graphicsPreset) ? value.graphicsPreset : 'low',
    updatedAt: asString(value.updatedAt, initial.updatedAt),
  };

  // Preserve early experimental save data without losing earned XP or visible
  // construction if it predates the session-credit ledger.
  if (Object.keys(sessionCredits).length === 0) {
    const legacyProgress = isRecord(value.buildingStudySeconds) ? value.buildingStudySeconds : {};
    for (const [buildingId, rawSeconds] of Object.entries(legacyProgress)) {
      if (!getBuildingById(buildingId)) continue;
      const seconds = clampSeconds(rawSeconds);
      if (seconds === 0) continue;
      const sessionId = `migration-v${storedVersion}:${buildingId}`;
      state.sessionCredits[sessionId] = {
        sessionId,
        studySeconds: Math.max(MINIMUM_VALID_FOCUS_SECONDS, seconds),
        buildingId,
        constructionSeconds: seconds,
        occurredAt: state.updatedAt,
      };
    }
  }

  const recalculated = recalculateStudyUniverse(state, state.updatedAt);
  const legacyXP = asFiniteNumber(value.totalXP, 0);
  if (legacyXP > recalculated.totalXP && Object.keys(sessionCredits).length === 0) {
    const reward: UniverseReward = {
      id: 'migration:legacy-xp',
      xp: Math.floor(legacyXP - recalculated.totalXP),
      kind: 'study',
      sourceId: 'legacy-save',
      occurredAt: state.updatedAt,
    };
    return recalculateStudyUniverse({
      ...recalculated,
      xpLedger: { ...recalculated.xpLedger, [reward.id]: reward },
    }, state.updatedAt);
  }
  return recalculated;
}

export function recordFocusSession(
  state: StudyUniverseState,
  input: FocusSessionCommit,
  occurredAt = new Date().toISOString()
): StudyUniverseState {
  if (state.version !== 1 || state.unsupportedPayload) return state;
  const sessionId = input.sessionId.trim();
  const studySeconds = clampSeconds(input.studySeconds);
  if (!sessionId || studySeconds < MINIMUM_VALID_FOCUS_SECONDS || state.sessionCredits[sessionId]) return state;

  let buildingId: string | undefined;
  let constructionSeconds = 0;
  const candidate = input.buildingId ? getBuildingById(input.buildingId) : undefined;
  if (candidate && getBuildingStatus(state, input.buildingId!) !== 'locked') {
    const requiredSeconds = candidate.blueprint.durationMinutes * 60;
    const progressBefore = state.buildingStudySeconds[input.buildingId!] || 0;
    const availableSeconds = Math.max(0, requiredSeconds - progressBefore);
    constructionSeconds = Math.min(studySeconds, clampSeconds(input.constructionSeconds), availableSeconds);
    if (constructionSeconds > 0) buildingId = input.buildingId;
  }

  const credit: FocusSessionCredit = {
    sessionId,
    studySeconds,
    ...(buildingId ? { buildingId } : {}),
    constructionSeconds,
    occurredAt,
  };
  return recalculateStudyUniverse({
    ...state,
    sessionCredits: { ...state.sessionCredits, [sessionId]: credit },
    updatedAt: occurredAt,
  }, occurredAt);
}

export function setCurrentPlanet(
  state: StudyUniverseState,
  planetId: string,
  updatedAt = new Date().toISOString()
): StudyUniverseState {
  if (state.version !== 1 || state.unsupportedPayload || !state.unlockedPlanetIds.includes(planetId)) return state;
  if (state.currentPlanetId === planetId) return state;
  return { ...state, currentPlanetId: planetId, updatedAt };
}

export function setGraphicsPreset(
  state: StudyUniverseState,
  preset: StudyUniverseState['graphicsPreset'],
  updatedAt = new Date().toISOString()
): StudyUniverseState {
  if (state.version !== 1 || state.unsupportedPayload || state.graphicsPreset === preset) return state;
  return { ...state, graphicsPreset: preset, updatedAt };
}

export function getBuildingStatus(state: StudyUniverseState, buildingId: string): BuildingStatus {
  const definition = getBuildingById(buildingId);
  if (!definition) return 'locked';
  if (!state.unlockedPlanetIds.includes(definition.planet.id) || state.level < definition.blueprint.unlockLevel) {
    return 'locked';
  }
  if (state.completedBuildingIds.includes(buildingId)) return 'completed';
  if ((state.buildingStudySeconds[buildingId] || 0) > 0) return 'under-construction';
  return 'available';
}

export function getBuildingProgress(state: StudyUniverseState, buildingId: string): number {
  const definition = getBuildingById(buildingId);
  if (!definition) return 0;
  const requiredSeconds = definition.blueprint.durationMinutes * 60;
  return Math.min(1, Math.max(0, (state.buildingStudySeconds[buildingId] || 0) / requiredSeconds));
}

export function getBuildingRemainingSeconds(state: StudyUniverseState, buildingId: string): number {
  const definition = getBuildingById(buildingId);
  if (!definition) return 0;
  return Math.max(0, definition.blueprint.durationMinutes * 60 - (state.buildingStudySeconds[buildingId] || 0));
}

export function getXpNeededForNextLevel(level: number): number {
  return 40 + Math.max(0, level - 1) * 25;
}

export function getLevelStartXP(level: number): number {
  let total = 0;
  for (let current = 1; current < Math.max(1, level); current += 1) {
    total += getXpNeededForNextLevel(current);
  }
  return total;
}

export function getAchievementDefinition(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}

export function mergeStudyUniverseStates(
  primary: StudyUniverseState | undefined,
  secondary: StudyUniverseState | undefined
): StudyUniverseState | undefined {
  if (!primary) return secondary ? migrateStudyUniverseState(secondary) : undefined;
  if (!secondary || secondary === primary) return primary;
  if (primary.version > 1 || secondary.version > 1) {
    if (primary.version >= secondary.version) return primary;
    return secondary;
  }

  const mergedCredits: Record<string, FocusSessionCredit> = { ...primary.sessionCredits };
  let creditsChanged = false;
  for (const [sessionId, incoming] of Object.entries(secondary.sessionCredits || {})) {
    const existing = mergedCredits[sessionId];
    if (!existing) {
      mergedCredits[sessionId] = incoming;
      creditsChanged = true;
    } else {
      const winner = chooseSessionCredit(existing, incoming);
      if (winner !== existing) {
        mergedCredits[sessionId] = winner;
        creditsChanged = true;
      }
    }
  }

  const primaryTime = Date.parse(primary.updatedAt) || 0;
  const secondaryTime = Date.parse(secondary.updatedAt) || 0;
  const newest = secondaryTime > primaryTime ? secondary : primary;
  const hasNewAchievements = Object.entries(secondary.achievementUnlocks || {}).some(
    ([id, timestamp]) => !primary.achievementUnlocks?.[id] || timestamp < primary.achievementUnlocks[id]
  );
  if (!creditsChanged && !hasNewAchievements && newest === primary) return primary;

  const achievementUnlocks = { ...(primary.achievementUnlocks || {}) };
  for (const [id, timestamp] of Object.entries(secondary.achievementUnlocks || {})) {
    if (!achievementUnlocks[id] || timestamp < achievementUnlocks[id]) achievementUnlocks[id] = timestamp;
  }

  return recalculateStudyUniverse({
    ...primary,
    currentPlanetId: newest.currentPlanetId,
    graphicsPreset: newest.graphicsPreset,
    sessionCredits: mergedCredits,
    achievementUnlocks,
    updatedAt: newest.updatedAt,
  }, newest.updatedAt);
}

function recalculateStudyUniverse(state: StudyUniverseState, now: string): StudyUniverseState {
  if (state.version !== 1 || state.unsupportedPayload) return state;

  const progress: Record<string, number> = {};
  let totalStudySeconds = 0;
  let constructionSessionCount = 0;
  for (const credit of Object.values(state.sessionCredits)) {
    totalStudySeconds += credit.studySeconds;
    if (!credit.buildingId || credit.constructionSeconds <= 0) continue;
    progress[credit.buildingId] = (progress[credit.buildingId] || 0) + credit.constructionSeconds;
    constructionSessionCount += 1;
  }

  const completedBuildingIds = BUILDING_BLUEPRINTS.flatMap((blueprint) =>
    PLANETS.flatMap((planet) => {
      const id = `${planet.id}::${blueprint.id}`;
      return (progress[id] || 0) >= blueprint.durationMinutes * 60 ? [id] : [];
    })
  );

  const completedPlanetIds: string[] = [];
  const unlockedPlanetIds = [FIRST_PLANET_ID];
  for (const planet of PLANETS) {
    const complete = planet.requiredBlueprintIds.every((blueprintId) =>
      completedBuildingIds.includes(`${planet.id}::${blueprintId}`)
    );
    if (!complete) break;
    completedPlanetIds.push(planet.id);
    const nextPlanet = PLANETS[planet.order + 1];
    if (nextPlanet) unlockedPlanetIds.push(nextPlanet.id);
  }

  const eligibleAchievementIds = new Set<string>();
  if (Object.keys(state.sessionCredits).length > 0) eligibleAchievementIds.add('first-focus');
  if (constructionSessionCount > 0) eligibleAchievementIds.add('first-construction');
  if (completedBuildingIds.length > 0) eligibleAchievementIds.add('first-building');
  if (completedPlanetIds.length > 0) eligibleAchievementIds.add('first-planet');
  if (totalStudySeconds >= 10 * 60 * 60) eligibleAchievementIds.add('ten-hours');
  if (totalStudySeconds >= 25 * 60 * 60) eligibleAchievementIds.add('twenty-five-hours');
  if (totalStudySeconds >= 50 * 60 * 60) eligibleAchievementIds.add('fifty-hours');
  if (totalStudySeconds >= 100 * 60 * 60) eligibleAchievementIds.add('hundred-hours');
  if (unlockedPlanetIds.length >= 3) eligibleAchievementIds.add('space-explorer');
  if (completedBuildingIds.length >= 8) eligibleAchievementIds.add('master-builder');

  const achievementUnlocks: Record<string, string> = {};
  for (const id of eligibleAchievementIds) {
    const existing = state.achievementUnlocks?.[id];
    achievementUnlocks[id] = existing || findAchievementEvidenceTime(state, id, now);
  }

  const xpLedger: Record<string, UniverseReward> = {};
  for (const credit of Object.values(state.sessionCredits)) {
    const xp = Math.floor(credit.studySeconds / (XP_PER_STUDY_MINUTES * 60));
    addReward(xpLedger, {
      id: `study:${credit.sessionId}`,
      xp,
      kind: 'study',
      sourceId: credit.sessionId,
      occurredAt: credit.occurredAt,
    });
  }

  for (const [buildingId, seconds] of Object.entries(progress)) {
    const definition = getBuildingById(buildingId);
    if (!definition) continue;
    const requiredSeconds = definition.blueprint.durationMinutes * 60;
    for (const milestone of CONSTRUCTION_MILESTONES) {
      if (seconds >= requiredSeconds * milestone.percent / 100) {
        addReward(xpLedger, {
          id: `milestone:${buildingId}:${milestone.percent}`,
          xp: milestone.xp,
          kind: 'milestone',
          sourceId: buildingId,
          occurredAt: findConstructionEvidenceTime(state, buildingId, requiredSeconds * milestone.percent / 100, now),
        });
      }
    }
    if (seconds >= requiredSeconds) {
      addReward(xpLedger, {
        id: `building:${buildingId}`,
        xp: definition.blueprint.completionXP,
        kind: 'building',
        sourceId: buildingId,
        occurredAt: findConstructionEvidenceTime(state, buildingId, requiredSeconds, now),
      });
    }
  }

  for (const planetId of completedPlanetIds) {
    addReward(xpLedger, {
      id: `planet:${planetId}`,
      xp: 100,
      kind: 'planet',
      sourceId: planetId,
      occurredAt: findPlanetCompletionTime(state, planetId, now),
    });
  }

  for (const id of eligibleAchievementIds) {
    const achievement = getAchievementDefinition(id);
    if (!achievement) continue;
    addReward(xpLedger, {
      id: `achievement:${id}`,
      xp: achievement.xp,
      kind: 'achievement',
      sourceId: id,
      occurredAt: achievementUnlocks[id],
    });
  }

  const totalXP = Object.values(xpLedger).reduce((total, reward) => total + reward.xp, 0);
  const level = getLevelForXP(totalXP);
  const xpIntoLevel = totalXP - getLevelStartXP(level);
  const xpToNextLevel = getXpNeededForNextLevel(level);
  const currentPlanetId = unlockedPlanetIds.includes(state.currentPlanetId)
    ? state.currentPlanetId
    : FIRST_PLANET_ID;

  return {
    ...state,
    currentPlanetId,
    unlockedPlanetIds,
    buildingStudySeconds: progress,
    completedBuildingIds,
    completedPlanetIds,
    achievementUnlocks,
    xpLedger,
    totalXP,
    level,
    xpIntoLevel,
    xpToNextLevel,
    updatedAt: now,
  };
}

function getLevelForXP(totalXP: number): number {
  let level = 1;
  let remaining = Math.max(0, totalXP);
  while (level < 1000) {
    const needed = getXpNeededForNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level += 1;
  }
  return level;
}

function findAchievementEvidenceTime(state: StudyUniverseState, id: string, fallback: string): string {
  const relevant = Object.values(state.sessionCredits).filter((credit) => {
    if (id === 'first-focus') return true;
    if (id === 'first-construction') return credit.constructionSeconds > 0;
    if (id === 'first-building') return credit.buildingId && state.buildingStudySeconds[credit.buildingId] > 0;
    if (id === 'first-planet' || id === 'space-explorer' || id === 'master-builder') return true;
    const hourGoal = id === 'ten-hours' ? 10 : id === 'twenty-five-hours' ? 25 : id === 'fifty-hours' ? 50 : id === 'hundred-hours' ? 100 : 0;
    return hourGoal > 0 && credit.studySeconds > 0;
  });
  return relevant.map((credit) => credit.occurredAt).sort()[0] || fallback;
}

function findConstructionEvidenceTime(
  state: StudyUniverseState,
  buildingId: string,
  targetSeconds: number,
  fallback: string
): string {
  let elapsed = 0;
  const credits = Object.values(state.sessionCredits)
    .filter((credit) => credit.buildingId === buildingId)
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.sessionId.localeCompare(b.sessionId));
  for (const credit of credits) {
    elapsed += credit.constructionSeconds;
    if (elapsed >= targetSeconds) return credit.occurredAt;
  }
  return fallback;
}

function findPlanetCompletionTime(state: StudyUniverseState, planetId: string, fallback: string): string {
  const planet = getPlanetById(planetId);
  if (!planet) return fallback;
  return planet.requiredBlueprintIds
    .map((blueprintId) => findConstructionEvidenceTime(
      state,
      `${planetId}::${blueprintId}`,
      BUILDING_BLUEPRINTS.find((building) => building.id === blueprintId)!.durationMinutes * 60,
      fallback
    ))
    .sort()
    .at(-1) || fallback;
}

function addReward(ledger: Record<string, UniverseReward>, reward: UniverseReward): void {
  if (reward.xp <= 0) return;
  ledger[reward.id] = reward;
}

function chooseSessionCredit(a: FocusSessionCredit, b: FocusSessionCredit): FocusSessionCredit {
  if (a.studySeconds !== b.studySeconds) return a.studySeconds > b.studySeconds ? a : b;
  if (a.buildingId === b.buildingId && a.constructionSeconds !== b.constructionSeconds) {
    return a.constructionSeconds > b.constructionSeconds ? a : b;
  }
  const aKey = `${a.occurredAt}|${a.buildingId || ''}|${a.sessionId}`;
  const bKey = `${b.occurredAt}|${b.buildingId || ''}|${b.sessionId}`;
  return aKey <= bKey ? a : b;
}

function clampSeconds(value: unknown): number {
  return Math.min(MAX_SESSION_SECONDS, Math.max(0, Math.floor(asFiniteNumber(value, 0))));
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGraphicsPreset(value: unknown): value is StudyUniverseState['graphicsPreset'] {
  return value === 'low' || value === 'medium' || value === 'high';
}
