import {
  FIRST_SANCTUARY_WORLD_ID,
  FIRST_SANCTUARY_ZONE_ID,
  MINIMUM_VALID_SANCTUARY_SECONDS,
  SANCTUARY_VERSION,
  SANCTUARY_WORLDS,
  SANCTUARY_XP_PER_5_MINUTES,
  getSanctuaryElementByKey,
  getSanctuaryWorldById,
  getSanctuaryZoneById,
  getWorldZones,
  getZoneElements,
} from './sanctuaryCatalog';
import type {
  SanctuaryDayNightMode,
  SanctuaryElementStatus,
  SanctuarySessionCommit,
  SanctuaryState,
  SanctuaryStudySession,
} from './sanctuaryTypes';
import type { TimeBlock } from '../../types';
import { calculateTimeBlockDurationMinutes, formatDateKey } from '../../utils/studyHoursSelector';

const MAX_SESSION_SECONDS = 24 * 60 * 60;

export function getSanctuaryXpForNextLevel(level: number): number {
  return 40 + Math.max(0, level - 1) * 25;
}

export function getSanctuaryLevelStartXP(level: number): number {
  let total = 0;
  for (let current = 1; current < Math.max(1, level); current += 1) {
    total += getSanctuaryXpForNextLevel(current);
  }
  return total;
}

export function createInitialSanctuaryState(now = new Date().toISOString()): SanctuaryState {
  return {
    version: SANCTUARY_VERSION,
    currentWorldId: FIRST_SANCTUARY_WORLD_ID,
    currentZoneId: FIRST_SANCTUARY_ZONE_ID,
    unlockedWorldIds: [FIRST_SANCTUARY_WORLD_ID],
    unlockedZoneIds: [FIRST_SANCTUARY_ZONE_ID],
    completedElementIds: [],
    completedZoneIds: [],
    completedWorldIds: [],
    elementStudySeconds: {},
    sessions: {},
    bankedBuildSeconds: 0,
    syncedPlannerCredits: {},
    totalStudySeconds: 0,
    totalXP: 0,
    level: 1,
    xpIntoLevel: 0,
    xpToNextLevel: getSanctuaryXpForNextLevel(1),
    dayNightMode: 'night',
    updatedAt: now,
  };
}

export function migrateSanctuaryState(value: unknown): SanctuaryState {
  const initial = createInitialSanctuaryState();
  if (!isRecord(value)) return initial;

  const storedVersion = asFiniteNumber(value.version, 0);
  if (storedVersion > initial.version) {
    return {
      ...initial,
      version: storedVersion,
      unsupportedPayload: value,
    };
  }

  const rawSessions = isRecord(value.sessions) ? value.sessions : {};
  const sessions: Record<string, SanctuaryStudySession> = {};
  for (const [key, raw] of Object.entries(rawSessions)) {
    if (!isRecord(raw)) continue;
    const sessionId = asString(raw.sessionId, key);
    const studySeconds = clampSeconds(raw.studySeconds);
    if (!sessionId || studySeconds < MINIMUM_VALID_SANCTUARY_SECONDS) continue;
    const elementId = typeof raw.elementId === 'string' && getSanctuaryElementByKey(raw.elementId)
      ? raw.elementId
      : undefined;
    const appliedSeconds = elementId ? Math.min(studySeconds, clampSeconds(raw.appliedSeconds)) : 0;
    sessions[sessionId] = {
      sessionId,
      studySeconds,
      ...(elementId && appliedSeconds > 0 ? { elementId } : {}),
      appliedSeconds,
      ...(typeof raw.timeBlockId === 'string' && raw.timeBlockId ? { timeBlockId: raw.timeBlockId } : {}),
      ...(typeof raw.occurrenceDateKey === 'string' && raw.occurrenceDateKey
        ? { occurrenceDateKey: raw.occurrenceDateKey }
        : {}),
      subject: asString(raw.subject, 'general'),
      title: asString(raw.title, 'Study Session'),
      dateKey: asString(raw.dateKey, formatDateKey(new Date())),
      occurredAt: asString(raw.occurredAt, initial.updatedAt),
    };
  }

  const elementStudySeconds: Record<string, number> = {};
  if (isRecord(value.elementStudySeconds)) {
    for (const [elementKey, rawSec] of Object.entries(value.elementStudySeconds)) {
      if (!getSanctuaryElementByKey(elementKey)) continue;
      const seconds = clampSeconds(rawSec);
      if (seconds > 0) elementStudySeconds[elementKey] = seconds;
    }
  }

  const syncedPlannerCredits: Record<string, number> = {};
  if (isRecord(value.syncedPlannerCredits)) {
    for (const [occKey, rawSec] of Object.entries(value.syncedPlannerCredits)) {
      const seconds = clampSeconds(rawSec);
      if (occKey && seconds > 0) syncedPlannerCredits[occKey] = seconds;
    }
  }

  const requestedWorld = asString(value.currentWorldId, FIRST_SANCTUARY_WORLD_ID);
  const requestedZone = asString(value.currentZoneId, FIRST_SANCTUARY_ZONE_ID);

  return recalculateSanctuary({
    ...initial,
    currentWorldId: getSanctuaryWorldById(requestedWorld) ? requestedWorld : FIRST_SANCTUARY_WORLD_ID,
    currentZoneId: getSanctuaryZoneById(requestedZone) ? requestedZone : FIRST_SANCTUARY_ZONE_ID,
    elementStudySeconds,
    sessions,
    bankedBuildSeconds: clampSeconds(value.bankedBuildSeconds),
    syncedPlannerCredits,
    dayNightMode: value.dayNightMode === 'day' ? 'day' : 'night',
    updatedAt: asString(value.updatedAt, initial.updatedAt),
  }, asString(value.updatedAt, initial.updatedAt));
}

export function recordSanctuarySession(
  state: SanctuaryState,
  input: SanctuarySessionCommit,
  occurredAt = new Date().toISOString()
): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;
  const sessionId = input.sessionId.trim();
  const studySeconds = clampSeconds(input.studySeconds);
  if (!sessionId || studySeconds < MINIMUM_VALID_SANCTUARY_SECONDS || state.sessions[sessionId]) {
    return state;
  }

  const nextElementSeconds = { ...state.elementStudySeconds };
  let appliedElementId: string | undefined;
  let appliedSeconds = 0;

  if (input.elementId) {
    const def = getSanctuaryElementByKey(input.elementId);
    const status = getSanctuaryElementStatus(state, input.elementId);
    if (def && status !== 'locked' && status !== 'completed') {
      const requiredSeconds = def.blueprint.durationMinutes * 60;
      const before = nextElementSeconds[input.elementId] || 0;
      const needed = Math.max(0, requiredSeconds - before);
      appliedSeconds = Math.min(studySeconds, needed);
      if (appliedSeconds > 0) {
        appliedElementId = input.elementId;
        nextElementSeconds[input.elementId] = before + appliedSeconds;
      }
    }
  }

  const overflowSeconds = Math.max(0, studySeconds - appliedSeconds);
  const nextSyncedPlannerCredits = { ...state.syncedPlannerCredits };
  if (input.timeBlockId && input.occurrenceDateKey) {
    nextSyncedPlannerCredits[`${input.timeBlockId}::${input.occurrenceDateKey}`] = studySeconds;
  }

  const session: SanctuaryStudySession = {
    sessionId,
    studySeconds,
    ...(appliedElementId ? { elementId: appliedElementId } : {}),
    appliedSeconds,
    ...(input.timeBlockId ? { timeBlockId: input.timeBlockId } : {}),
    ...(input.occurrenceDateKey ? { occurrenceDateKey: input.occurrenceDateKey } : {}),
    subject: input.subject || 'general',
    title: input.title || input.subject || 'Study Session',
    dateKey: input.dateKey,
    occurredAt,
  };

  return recalculateSanctuary({
    ...state,
    sessions: { ...state.sessions, [sessionId]: session },
    elementStudySeconds: nextElementSeconds,
    bankedBuildSeconds: state.bankedBuildSeconds + overflowSeconds,
    syncedPlannerCredits: nextSyncedPlannerCredits,
    updatedAt: occurredAt,
  }, occurredAt);
}

export function allocateBankedBuildSeconds(
  state: SanctuaryState,
  elementKey: string,
  requestedSeconds?: number,
  occurredAt = new Date().toISOString()
): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;
  if (state.bankedBuildSeconds <= 0) return state;
  const def = getSanctuaryElementByKey(elementKey);
  if (!def) return state;
  const status = getSanctuaryElementStatus(state, elementKey);
  if (status === 'locked' || status === 'completed') return state;

  const requiredSeconds = def.blueprint.durationMinutes * 60;
  const current = state.elementStudySeconds[elementKey] || 0;
  const needed = Math.max(0, requiredSeconds - current);
  const maxSpend = requestedSeconds !== undefined ? clampSeconds(requestedSeconds) : needed;
  const spend = Math.min(state.bankedBuildSeconds, needed, maxSpend);
  if (spend <= 0) return state;

  return recalculateSanctuary({
    ...state,
    elementStudySeconds: {
      ...state.elementStudySeconds,
      [elementKey]: current + spend,
    },
    bankedBuildSeconds: state.bankedBuildSeconds - spend,
    updatedAt: occurredAt,
  }, occurredAt);
}

/**
 * Syncs completed Planner study blocks (including end-of-day check-offs) into
 * `bankedBuildSeconds` idempotently. Any block already linked to a live
 * `SanctuaryStudySession` keeps its recorded credit without double-counting.
 */
export function syncCompletedTimeBlocksToBank(
  state: SanctuaryState,
  timeBlocks: TimeBlock[] = [],
  occurredAt = new Date().toISOString()
): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;

  const liveSessionKeys = new Set<string>();
  for (const session of Object.values(state.sessions)) {
    if (session.timeBlockId) {
      liveSessionKeys.add(`${session.timeBlockId}::${session.occurrenceDateKey || session.dateKey}`);
    }
  }

  const activePlannerOccurrences = new Map<string, number>();
  for (const block of timeBlocks) {
    if (block.type === 'sticker_activity') continue;
    if (block.type && block.type !== 'study') continue;
    const durationMinutes = calculateTimeBlockDurationMinutes(block.startTime, block.endTime);
    if (durationMinutes <= 0) continue;
    const durationSeconds = durationMinutes * 60;

    if (block.completedOccurrences && block.completedOccurrences.length > 0) {
      for (const occ of block.completedOccurrences) {
        if (!occ.dateKey) continue;
        activePlannerOccurrences.set(`${block.id}::${occ.dateKey}`, durationSeconds);
      }
    } else if (block.isCompleted) {
      const dateKey = block.dateKey
        || (block.completedAt ? safeDateKey(block.completedAt) : undefined)
        || (block.createdAt ? safeDateKey(block.createdAt) : undefined);
      if (dateKey) {
        activePlannerOccurrences.set(`${block.id}::${dateKey}`, durationSeconds);
      }
    }
  }

  let nextBank = state.bankedBuildSeconds;
  const nextSynced = { ...state.syncedPlannerCredits };
  let changed = false;

  // 1. Add newly completed Planner occurrences not already credited
  for (const [occKey, durationSeconds] of activePlannerOccurrences.entries()) {
    if (liveSessionKeys.has(occKey)) continue;
    if (nextSynced[occKey] === undefined) {
      nextSynced[occKey] = durationSeconds;
      nextBank += durationSeconds;
      changed = true;
    }
  }

  // 2. If a previously synced (non-live) occurrence was unchecked in Planner, reclaim unspent bank if available
  for (const [occKey, claimedSeconds] of Object.entries(nextSynced)) {
    if (liveSessionKeys.has(occKey)) continue;
    if (!activePlannerOccurrences.has(occKey)) {
      const reclaim = Math.min(nextBank, claimedSeconds);
      nextBank -= reclaim;
      delete nextSynced[occKey];
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    bankedBuildSeconds: nextBank,
    syncedPlannerCredits: nextSynced,
    updatedAt: occurredAt,
  };
}

export function setCurrentSanctuaryLocation(
  state: SanctuaryState,
  worldId: string,
  zoneId?: string,
  updatedAt = new Date().toISOString()
): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;
  if (!state.unlockedWorldIds.includes(worldId)) return state;

  const worldZones = getWorldZones(worldId);
  const fallbackZone = worldZones.find((z) => state.unlockedZoneIds.includes(z.id))?.id || worldZones[0]?.id;
  const targetZoneId = zoneId && state.unlockedZoneIds.includes(zoneId)
    ? zoneId
    : fallbackZone || state.currentZoneId;

  if (state.currentWorldId === worldId && state.currentZoneId === targetZoneId) return state;
  return {
    ...state,
    currentWorldId: worldId,
    currentZoneId: targetZoneId,
    updatedAt,
  };
}

export function setSanctuaryDayNight(
  state: SanctuaryState,
  mode: SanctuaryDayNightMode,
  updatedAt = new Date().toISOString()
): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;
  if (state.dayNightMode === mode) return state;
  return { ...state, dayNightMode: mode, updatedAt };
}

export function getSanctuaryElementStatus(
  state: SanctuaryState,
  elementKey: string
): SanctuaryElementStatus {
  const def = getSanctuaryElementByKey(elementKey);
  if (!def) return 'locked';
  if (!state.unlockedWorldIds.includes(def.world.id) || !state.unlockedZoneIds.includes(def.zone.id)) {
    return 'locked';
  }
  if (state.completedElementIds.includes(elementKey)) return 'completed';
  if ((state.elementStudySeconds[elementKey] || 0) > 0) return 'under-construction';
  return 'available';
}

export function getSanctuaryElementProgress(state: SanctuaryState, elementKey: string): number {
  const def = getSanctuaryElementByKey(elementKey);
  if (!def) return 0;
  const required = def.blueprint.durationMinutes * 60;
  return Math.min(1, Math.max(0, (state.elementStudySeconds[elementKey] || 0) / required));
}

export function getSanctuaryElementRemainingSeconds(state: SanctuaryState, elementKey: string): number {
  const def = getSanctuaryElementByKey(elementKey);
  if (!def) return 0;
  return Math.max(0, def.blueprint.durationMinutes * 60 - (state.elementStudySeconds[elementKey] || 0));
}

export function getSanctuaryZoneProgress(state: SanctuaryState, zoneId: string): {
  completedCount: number;
  totalCount: number;
  ratio: number;
} {
  const elements = getZoneElements(zoneId);
  if (elements.length === 0) return { completedCount: 0, totalCount: 0, ratio: 0 };
  const completedCount = elements.filter((item) => state.completedElementIds.includes(item.key)).length;
  return {
    completedCount,
    totalCount: elements.length,
    ratio: completedCount / elements.length,
  };
}

export function getSanctuaryWorldProgress(state: SanctuaryState, worldId: string): {
  completedZones: number;
  totalZones: number;
  completedElements: number;
  totalElements: number;
  ratio: number;
} {
  const zones = getWorldZones(worldId);
  const allElements = zones.flatMap((z) => getZoneElements(z.id));
  const completedZones = zones.filter((z) => state.completedZoneIds.includes(z.id)).length;
  const completedElements = allElements.filter((el) => state.completedElementIds.includes(el.key)).length;
  return {
    completedZones,
    totalZones: zones.length,
    completedElements,
    totalElements: allElements.length,
    ratio: allElements.length > 0 ? completedElements / allElements.length : 0,
  };
}

export function mergeSanctuaryStates(
  primary: SanctuaryState | undefined,
  secondary: SanctuaryState | undefined
): SanctuaryState | undefined {
  if (!primary) return secondary ? migrateSanctuaryState(secondary) : undefined;
  if (!secondary || secondary === primary) return primary;
  if (primary.version > SANCTUARY_VERSION || secondary.version > SANCTUARY_VERSION) {
    return primary.version >= secondary.version ? primary : secondary;
  }

  const mergedSessions: Record<string, SanctuaryStudySession> = { ...primary.sessions };
  let changed = false;
  for (const [id, incoming] of Object.entries(secondary.sessions || {})) {
    const existing = mergedSessions[id];
    if (!existing || incoming.studySeconds > existing.studySeconds) {
      mergedSessions[id] = incoming;
      changed = true;
    }
  }

  const mergedElements: Record<string, number> = { ...primary.elementStudySeconds };
  for (const [key, seconds] of Object.entries(secondary.elementStudySeconds || {})) {
    if ((seconds || 0) > (mergedElements[key] || 0)) {
      mergedElements[key] = seconds;
      changed = true;
    }
  }

  const mergedSynced: Record<string, number> = { ...primary.syncedPlannerCredits };
  for (const [key, seconds] of Object.entries(secondary.syncedPlannerCredits || {})) {
    if (mergedSynced[key] === undefined) {
      mergedSynced[key] = seconds;
      changed = true;
    }
  }

  const primaryTime = Date.parse(primary.updatedAt) || 0;
  const secondaryTime = Date.parse(secondary.updatedAt) || 0;
  const newest = secondaryTime > primaryTime ? secondary : primary;
  if (!changed && newest === primary) return primary;

  return recalculateSanctuary({
    ...primary,
    currentWorldId: newest.currentWorldId,
    currentZoneId: newest.currentZoneId,
    dayNightMode: newest.dayNightMode,
    sessions: mergedSessions,
    elementStudySeconds: mergedElements,
    syncedPlannerCredits: mergedSynced,
    bankedBuildSeconds: Math.max(primary.bankedBuildSeconds, secondary.bankedBuildSeconds),
    updatedAt: newest.updatedAt,
  }, newest.updatedAt);
}

function recalculateSanctuary(state: SanctuaryState, now: string): SanctuaryState {
  if (state.version !== SANCTUARY_VERSION || state.unsupportedPayload) return state;

  const elementSeconds = { ...state.elementStudySeconds };
  const completedElementIds: string[] = [];
  const unlockedWorldIds: string[] = [];
  const unlockedZoneIds: string[] = [];
  const completedZoneIds: string[] = [];
  const completedWorldIds: string[] = [];

  let xpFromElements = 0;

  for (let wIdx = 0; wIdx < SANCTUARY_WORLDS.length; wIdx += 1) {
    const world = SANCTUARY_WORLDS[wIdx];
    const prevWorldCompleted = wIdx === 0 || completedWorldIds.includes(SANCTUARY_WORLDS[wIdx - 1].id);
    if (!prevWorldCompleted) continue;

    unlockedWorldIds.push(world.id);
    const zones = getWorldZones(world.id);

    for (let zIdx = 0; zIdx < zones.length; zIdx += 1) {
      const zone = zones[zIdx];
      const prevZoneCompleted = zIdx === 0 || completedZoneIds.includes(zones[zIdx - 1].id);
      if (!prevZoneCompleted) continue;

      unlockedZoneIds.push(zone.id);
      const elements = getZoneElements(zone.id);
      let allElementsComplete = elements.length > 0;

      for (const item of elements) {
        const required = item.blueprint.durationMinutes * 60;
        const sec = elementSeconds[item.key] || 0;
        if (sec >= required) {
          completedElementIds.push(item.key);
          xpFromElements += item.blueprint.completionXP;
        } else {
          allElementsComplete = false;
        }
      }

      if (allElementsComplete) {
        completedZoneIds.push(zone.id);
      }
    }

    const allZonesComplete = zones.length > 0 && zones.every((z) => completedZoneIds.includes(z.id));
    if (allZonesComplete) {
      completedWorldIds.push(world.id);
    }
  }

  let totalStudySeconds = 0;
  let xpFromSessions = 0;
  for (const session of Object.values(state.sessions)) {
    totalStudySeconds += session.studySeconds;
    xpFromSessions += Math.floor(session.studySeconds / (SANCTUARY_XP_PER_5_MINUTES * 60)) * 5;
  }

  const xpFromZones = completedZoneIds.length * 60;
  const xpFromWorlds = completedWorldIds.length * 150;
  const totalXP = xpFromSessions + xpFromElements + xpFromZones + xpFromWorlds;
  const level = getLevelForSanctuaryXP(totalXP);
  const xpIntoLevel = totalXP - getSanctuaryLevelStartXP(level);
  const xpToNextLevel = getSanctuaryXpForNextLevel(level);

  const currentWorldId = unlockedWorldIds.includes(state.currentWorldId)
    ? state.currentWorldId
    : FIRST_SANCTUARY_WORLD_ID;

  const currentWorldZones = getWorldZones(currentWorldId).map((z) => z.id);
  const currentZoneId = unlockedZoneIds.includes(state.currentZoneId) && currentWorldZones.includes(state.currentZoneId)
    ? state.currentZoneId
    : currentWorldZones.find((id) => unlockedZoneIds.includes(id) && !completedZoneIds.includes(id))
      || currentWorldZones.find((id) => unlockedZoneIds.includes(id))
      || FIRST_SANCTUARY_ZONE_ID;

  return {
    ...state,
    currentWorldId,
    currentZoneId,
    unlockedWorldIds,
    unlockedZoneIds,
    completedElementIds,
    completedZoneIds,
    completedWorldIds,
    elementStudySeconds: elementSeconds,
    totalStudySeconds,
    totalXP,
    level,
    xpIntoLevel,
    xpToNextLevel,
    updatedAt: now,
  };
}

function getLevelForSanctuaryXP(totalXP: number): number {
  let level = 1;
  let remaining = Math.max(0, totalXP);
  while (level < 1000) {
    const needed = getSanctuaryXpForNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level += 1;
  }
  return level;
}

function safeDateKey(iso: string): string | undefined {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : formatDateKey(d);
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
