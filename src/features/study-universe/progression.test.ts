import { describe, expect, it } from 'vitest';
import { FIRST_PLANET_ID, getPlanetBuildings, makeBuildingId } from './catalog';
import {
  createInitialStudyUniverseState,
  getBuildingProgress,
  getBuildingStatus,
  mergeStudyUniverseStates,
  migrateStudyUniverseState,
  recordFocusSession,
} from './progression';

describe('Study Universe progression', () => {
  it('starts with an empty, unlocked homeworld and no fabricated study credit', () => {
    const state = createInitialStudyUniverseState('2026-12-14T10:00:00.000Z');
    const habitatId = makeBuildingId(FIRST_PLANET_ID, 'habitat');

    expect(state.unlockedPlanetIds).toEqual([FIRST_PLANET_ID]);
    expect(state.completedBuildingIds).toEqual([]);
    expect(state.sessionCredits).toEqual({});
    expect(getBuildingProgress(state, habitatId)).toBe(0);
    expect(getBuildingStatus(state, habitatId)).toBe('available');
  });

  it('rejects too-short and duplicate session commits', () => {
    const initial = createInitialStudyUniverseState();
    const tooShort = recordFocusSession(initial, { sessionId: 'short', studySeconds: 299 }, '2026-12-14T10:00:00Z');
    expect(tooShort).toBe(initial);

    const committed = recordFocusSession(initial, { sessionId: 'valid', studySeconds: 1500 }, '2026-12-14T10:00:00Z');
    expect(recordFocusSession(committed, { sessionId: 'valid', studySeconds: 1500 }, '2026-12-14T10:20:00Z')).toBe(committed);
    expect(Object.keys(committed.sessionCredits)).toEqual(['valid']);
    expect(committed.xpLedger['study:valid'].xp).toBe(5);
  });

  it('accumulates valid active Focus time on one building across sessions', () => {
    const habitatId = makeBuildingId(FIRST_PLANET_ID, 'habitat');
    let state = createInitialStudyUniverseState();
    state = recordFocusSession(state, {
      sessionId: 'focus-1',
      studySeconds: 25 * 60,
      buildingId: habitatId,
      constructionSeconds: 25 * 60,
    }, '2026-12-14T10:00:00Z');

    expect(getBuildingProgress(state, habitatId)).toBeCloseTo(25 / 30);
    expect(getBuildingStatus(state, habitatId)).toBe('under-construction');

    state = recordFocusSession(state, {
      sessionId: 'focus-2',
      studySeconds: 5 * 60,
      buildingId: habitatId,
      constructionSeconds: 5 * 60,
    }, '2026-12-14T11:00:00Z');

    expect(getBuildingProgress(state, habitatId)).toBe(1);
    expect(getBuildingStatus(state, habitatId)).toBe('completed');
    expect(state.completedBuildingIds).toContain(habitatId);
    expect(state.achievementUnlocks['first-building']).toBeDefined();
    expect(state.xpLedger[`building:${habitatId}`].xp).toBe(30);
  });

  it('does not place study on a locked building or count paused time sent by the Focus timer', () => {
    const initial = createInitialStudyUniverseState();
    const energyId = makeBuildingId(FIRST_PLANET_ID, 'energy-center');
    const state = recordFocusSession(initial, {
      sessionId: 'focus-paused',
      studySeconds: 300,
      buildingId: energyId,
      // The Focus timer supplies its active elapsed contribution. Paused seconds
      // are absent from this value and cannot be credited here.
      constructionSeconds: 120,
    }, '2026-12-14T10:00:00Z');

    expect(state.sessionCredits['focus-paused'].studySeconds).toBe(300);
    expect(state.level).toBe(1);
    expect(state.sessionCredits['focus-paused'].buildingId).toBeUndefined();
    expect(state.buildingStudySeconds[energyId]).toBeUndefined();
    expect(getBuildingStatus(state, energyId)).toBe('locked');
  });

  it('unlocks levels, required buildings, planet completion, and the next world', () => {
    let state = createInitialStudyUniverseState();
    const habitatId = makeBuildingId(FIRST_PLANET_ID, 'habitat');
    const energyId = makeBuildingId(FIRST_PLANET_ID, 'energy-center');
    const labId = makeBuildingId(FIRST_PLANET_ID, 'research-lab');

    state = recordFocusSession(state, {
      sessionId: 'habitat-a', studySeconds: 25 * 60, buildingId: habitatId, constructionSeconds: 25 * 60,
    }, '2026-12-14T10:00:00Z');
    state = recordFocusSession(state, {
      sessionId: 'habitat-b', studySeconds: 5 * 60, buildingId: habitatId, constructionSeconds: 5 * 60,
    }, '2026-12-14T10:30:00Z');
    expect(state.level).toBeGreaterThanOrEqual(2);
    expect(getBuildingStatus(state, energyId)).toBe('available');

    state = recordFocusSession(state, {
      sessionId: 'energy', studySeconds: 60 * 60, buildingId: energyId, constructionSeconds: 60 * 60,
    }, '2026-12-14T11:00:00Z');
    expect(state.level).toBeGreaterThanOrEqual(3);
    expect(getBuildingStatus(state, labId)).toBe('available');

    state = recordFocusSession(state, {
      sessionId: 'laboratory', studySeconds: 120 * 60, buildingId: labId, constructionSeconds: 120 * 60,
    }, '2026-12-14T12:00:00Z');

    expect(state.completedPlanetIds).toContain(FIRST_PLANET_ID);
    expect(state.unlockedPlanetIds).toContain('helios');
    expect(state.xpLedger[`planet:${FIRST_PLANET_ID}`].xp).toBe(100);
    expect(state.achievementUnlocks['first-planet']).toBeDefined();
  });

  it('merges session IDs once, including IDs from a stale app snapshot', () => {
    const initial = createInitialStudyUniverseState('2026-12-14T08:00:00Z');
    const habitatId = makeBuildingId(FIRST_PLANET_ID, 'habitat');
    const primary = recordFocusSession(initial, {
      sessionId: 'same-session', studySeconds: 900, buildingId: habitatId, constructionSeconds: 900,
    }, '2026-12-14T09:00:00Z');
    const duplicate = migrateStudyUniverseState(JSON.parse(JSON.stringify(primary)));
    const merged = mergeStudyUniverseStates(primary, duplicate)!;

    expect(merged).toBe(primary);
    expect(Object.keys(merged.sessionCredits)).toHaveLength(1);
    expect(Object.keys(merged.xpLedger).filter((id) => id === 'study:same-session')).toHaveLength(1);

    const olderButUnique = recordFocusSession(initial, {
      sessionId: 'older-session', studySeconds: 600,
    }, '2026-12-14T08:30:00Z');
    const union = mergeStudyUniverseStates(primary, olderButUnique)!;
    expect(Object.keys(union.sessionCredits)).toHaveLength(2);
  });

  it('preserves future schemas as read-only data and survives JSON backup round-trips', () => {
    const future = { version: 9, custom: { keep: true } };
    const preserved = migrateStudyUniverseState(future);
    expect(preserved.version).toBe(9);
    expect(preserved.unsupportedPayload).toEqual(future);
    expect(recordFocusSession(preserved, { sessionId: 'ignored', studySeconds: 900 })).toBe(preserved);

    const state = recordFocusSession(createInitialStudyUniverseState(), {
      sessionId: 'backup-session', studySeconds: 900,
    });
    const restored = migrateStudyUniverseState(JSON.parse(JSON.stringify(state)));
    expect(restored.sessionCredits).toEqual(state.sessionCredits);
    expect(restored.xpLedger).toEqual(state.xpLedger);
    expect(restored.totalXP).toBe(state.totalXP);
  });

  it('provides a stable, per-planet building catalog', () => {
    expect(getPlanetBuildings(FIRST_PLANET_ID)).toHaveLength(8);
    expect(new Set(getPlanetBuildings(FIRST_PLANET_ID).map((building) => building.id)).size).toBe(8);
  });
});
