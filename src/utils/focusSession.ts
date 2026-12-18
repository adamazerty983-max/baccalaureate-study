import { TimeBlock } from '../types';
import { getLocalDateStr, isTimeBlockOccurrenceCompleted } from './streak';

export const FOCUS_SESSION_STORAGE_KEY = 'bac_focus_mode_active_session';
export const FOCUS_PAUSE_STORAGE_PREFIX = 'bac_focus_pause_';
const FOCUS_CONSTRUCTION_SELECTIONS_KEY = 'bac_focus_construction_selections_v1';

export interface FocusConstructionSelection {
  sessionId: string;
  buildingId: string;
  selectedAtElapsedSeconds: number;
}

export interface StoredFocusSession {
  id: string;
  blockId?: string;
  title: string;
  subject: string;
  startTimestamp: number; // Unix epoch ms
  durationSeconds: number; // Total planned duration in seconds
  endTimestamp: number; // startTimestamp + durationSeconds * 1000
  isPaused: boolean;
  pausedAt?: number | null; // Unix epoch ms when paused
  totalPausedMs: number; // Accumulated paused milliseconds
  /** Optional Study Universe target; absent in old Focus sessions. */
  studyUniverseBuildingId?: string;
  /** Focus elapsed value when the target was chosen, excluding prior study time. */
  studyUniverseSelectionElapsedSeconds?: number;
}

export interface FocusPauseState {
  isPaused: boolean;
  pausedAt: number | null;
  totalPausedMs: number;
}

function parseTimeToMins(timeStr: string | undefined, fallback: string): number {
  const [h, m] = (timeStr || fallback).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getNormalizedBlockRange(block: TimeBlock): { startMins: number; endMins: number } {
  const startMins = parseTimeToMins(block.startTime, '00:00');
  let endMins = parseTimeToMins(block.endTime, '01:00');
  if (endMins <= startMins) {
    endMins += 24 * 60;
  }
  return { startMins, endMins };
}

function isBlockMatchedForDate(block: TimeBlock, refDate: Date): boolean {
  const dateKey = getLocalDateStr(refDate);
  const day = refDate.getDay();
  const matchesDate = block.dateKey ? block.dateKey === dateKey : block.dayOfWeek === day;
  if (!matchesDate) return false;
  if (block.isCompleted || isTimeBlockOccurrenceCompleted(block, dateKey)) return false;
  return true;
}

/**
 * Resolves which calendar day owns the active occurrence of `block` at `referenceDate`.
 * Accounts for late-night Planner blocks (`24:00`–`26:00` or spanning past midnight)
 * when `referenceDate` is in the early morning hours (`00:00`–`04:59`).
 */
function resolveAnchorDate(block: TimeBlock, referenceDate: Date): Date {
  const { startMins, endMins } = getNormalizedBlockRange(block);
  const currentMins = referenceDate.getHours() * 60 + referenceDate.getMinutes();

  if (endMins > 24 * 60 && currentMins < 5 * 60) {
    const shiftedMins = currentMins + 24 * 60;
    if (shiftedMins >= startMins && shiftedMins < endMins) {
      const yesterday = new Date(referenceDate);
      yesterday.setDate(referenceDate.getDate() - 1);
      if (isBlockMatchedForDate(block, yesterday)) {
        return yesterday;
      }
    }
  }

  return referenceDate;
}

/**
 * Calculates real start and end timestamps for a scheduled TimeBlock for a reference date (defaults to today).
 */
export function getBlockTimestamps(block: TimeBlock, referenceDate = new Date()): {
  startMs: number;
  endMs: number;
  durationSeconds: number;
} {
  const anchorDate = resolveAnchorDate(block, referenceDate);
  const [sh, sm] = (block.startTime || '00:00').split(':').map(Number);
  const [eh, em] = (block.endTime || '01:00').split(':').map(Number);

  const startMs = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate(),
    sh || 0,
    sm || 0,
    0,
    0
  ).getTime();

  let endMs = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate(),
    eh || 0,
    em || 0,
    0,
    0
  ).getTime();

  // If endTime <= startTime (e.g., spanning past midnight), advance endMs by 1 day
  if (endMs <= startMs) {
    endMs += 24 * 60 * 60 * 1000;
  }

  const durationSeconds = Math.max(60, Math.round((endMs - startMs) / 1000));
  return { startMs, endMs, durationSeconds };
}

/**
 * Checks if a scheduled TimeBlock is currently active right now.
 * Validates:
 * 1. Not completed.
 * 2. Matches today's date/day (or yesterday's spillover window for post-midnight blocks).
 * 3. Current time is within [startMins, endMins).
 */
export function isBlockActiveNow(block: TimeBlock, now = new Date()): boolean {
  const { startMins, endMins } = getNormalizedBlockRange(block);
  const currentMins = now.getHours() * 60 + now.getMinutes();

  // Normal same-day match
  if (isBlockMatchedForDate(block, now) && currentMins >= startMins && currentMins < endMins) {
    return true;
  }

  // Post-midnight spillover match (e.g., Planner 23:00-01:30 or 24:00-25:30 checked at 00:30)
  if (endMins > 24 * 60 && currentMins < 5 * 60) {
    const shiftedMins = currentMins + 24 * 60;
    if (shiftedMins >= startMins && shiftedMins < endMins) {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      if (isBlockMatchedForDate(block, yesterday)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Finds the best currently active TimeBlock at `now`.
 * Prioritizes study blocks over activity stickers/breaks when overlapping.
 */
export function findActiveTimeBlock(blocks: TimeBlock[], now = new Date()): TimeBlock | null {
  const active = blocks.filter((b) => isBlockActiveNow(b, now));
  if (active.length === 0) return null;
  if (active.length === 1) return active[0];

  const studyBlocks = active.filter((b) => !b.type || b.type === 'study');
  const pool = studyBlocks.length > 0 ? studyBlocks : active;
  return pool.sort((a, b) => parseTimeToMins(b.startTime, '00:00') - parseTimeToMins(a.startTime, '00:00'))[0];
}

/**
 * Calculates elapsed and remaining time based on true elapsed timestamps:
 * remaining = duration - (now - startTimestamp - totalPausedMs)
 */
export function calculateFocusProgress(
  startTimestamp: number,
  durationSeconds: number,
  options?: {
    nowMs?: number;
    isPaused?: boolean;
    pausedAt?: number | null;
    totalPausedMs?: number;
  }
): {
  elapsedSeconds: number;
  remainingSeconds: number;
  progress: number; // 0 to 1 ratio remaining
  isCompleted: boolean;
} {
  const now = options?.nowMs ?? Date.now();
  const totalPausedMs = options?.totalPausedMs ?? 0;
  const isPaused = options?.isPaused ?? false;
  const pausedAt = options?.pausedAt ?? null;

  let effectiveNow = now;
  if (isPaused && pausedAt) {
    // When paused, freeze the elapsed calculation at the moment of pause
    effectiveNow = pausedAt;
  }

  const elapsedMs = Math.max(0, effectiveNow - startTimestamp - totalPausedMs);
  const elapsedSeconds = Math.min(durationSeconds, Math.floor(elapsedMs / 1000));
  const remainingSeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const progress = durationSeconds > 0 ? remainingSeconds / durationSeconds : 0;
  const isCompleted = remainingSeconds <= 0;

  return {
    elapsedSeconds,
    remainingSeconds,
    progress,
    isCompleted,
  };
}

/**
 * Persists an active custom focus session into localStorage.
 */
export function saveActiveFocusSession(session: StoredFocusSession): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FOCUS_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (err) {
    console.warn('Failed to save focus session:', err);
  }
}

/**
 * Loads an active custom focus session from localStorage.
 */
export function loadActiveFocusSession(): StoredFocusSession | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(FOCUS_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session: StoredFocusSession = JSON.parse(raw);
    if (!session || !session.startTimestamp || !session.durationSeconds) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

/**
 * Clears the active custom focus session from localStorage.
 */
export function clearActiveFocusSession(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Saves pause state for a scheduled block.
 */
export function saveBlockPauseState(blockId: string, state: FocusPauseState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(`${FOCUS_PAUSE_STORAGE_PREFIX}${blockId}`, JSON.stringify(state));
  } catch {
    // ignore
  }
}

/**
 * Loads pause state for a scheduled block.
 */
export function loadBlockPauseState(blockId: string): FocusPauseState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${FOCUS_PAUSE_STORAGE_PREFIX}${blockId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Clears pause state for a scheduled block.
 */
export function clearBlockPauseState(blockId: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(`${FOCUS_PAUSE_STORAGE_PREFIX}${blockId}`);
  } catch {
    // ignore
  }
}

export function saveFocusConstructionSelection(selection: FocusConstructionSelection): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const stored = loadFocusConstructionSelections();
    localStorage.setItem(FOCUS_CONSTRUCTION_SELECTIONS_KEY, JSON.stringify({
      ...stored,
      [selection.sessionId]: selection,
    }));
  } catch (err) {
    console.warn('Failed to save Focus construction selection:', err);
  }
}

export function loadFocusConstructionSelection(sessionId: string): FocusConstructionSelection | null {
  const selections = loadFocusConstructionSelections();
  const value = selections[sessionId];
  if (!value || value.sessionId !== sessionId || !value.buildingId) return null;
  return value;
}

export function clearFocusConstructionSelection(sessionId: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const stored = loadFocusConstructionSelections();
    if (!stored[sessionId]) return;
    delete stored[sessionId];
    localStorage.setItem(FOCUS_CONSTRUCTION_SELECTIONS_KEY, JSON.stringify(stored));
  } catch (err) {
    console.warn('Failed to clear Focus construction selection:', err);
  }
}

function loadFocusConstructionSelections(): Record<string, FocusConstructionSelection> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FOCUS_CONSTRUCTION_SELECTIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, FocusConstructionSelection>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}
