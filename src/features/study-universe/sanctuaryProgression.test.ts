import { describe, expect, it } from 'vitest';
import {
  FIRST_SANCTUARY_WORLD_ID,
  FIRST_SANCTUARY_ZONE_ID,
  getWorldZones,
  getZoneElements,
  makeSanctuaryElementKey,
} from './sanctuaryCatalog';
import {
  allocateBankedBuildSeconds,
  createInitialSanctuaryState,
  getSanctuaryElementProgress,
  getSanctuaryElementStatus,
  getSanctuaryWorldProgress,
  getSanctuaryZoneProgress,
  mergeSanctuaryStates,
  migrateSanctuaryState,
  recordSanctuarySession,
  syncCompletedTimeBlocksToBank,
} from './sanctuaryProgression';
import type { TimeBlock } from '../../types';

describe('Cozy Voxel Sanctuaries progression (Worlds -> Zones -> Elements)', () => {
  it('starts with World 1 and Zone 1 unlocked while later zones and worlds remain locked', () => {
    const state = createInitialSanctuaryState('2026-12-15T10:00:00.000Z');
    const zone1Elements = getZoneElements(FIRST_SANCTUARY_ZONE_ID);
    const zone2Elements = getZoneElements('lakeside-garden');
    const world2Elements = getZoneElements('boardwalk-cove');

    expect(state.unlockedWorldIds).toEqual([FIRST_SANCTUARY_WORLD_ID]);
    expect(state.unlockedZoneIds).toEqual([FIRST_SANCTUARY_ZONE_ID]);
    expect(getSanctuaryElementStatus(state, zone1Elements[0].key)).toBe('available');
    expect(getSanctuaryElementStatus(state, zone2Elements[0].key)).toBe('locked');
    expect(getSanctuaryElementStatus(state, world2Elements[0].key)).toBe('locked');
  });

  it('unlocks Zone 2 when all elements in Zone 1 are completed and banks overflow seconds', () => {
    let state = createInitialSanctuaryState('2026-12-15T10:00:00.000Z');
    const zone1Elements = getZoneElements(FIRST_SANCTUARY_ZONE_ID);

    // Complete first 4 elements exactly
    for (let i = 0; i < zone1Elements.length - 1; i += 1) {
      const item = zone1Elements[i];
      state = recordSanctuarySession(state, {
        sessionId: `s-${i}`,
        studySeconds: item.blueprint.durationMinutes * 60,
        elementId: item.key,
        subject: 'math',
        title: `Study ${i}`,
        dateKey: '2026-12-15',
      });
    }

    expect(state.unlockedZoneIds).toEqual([FIRST_SANCTUARY_ZONE_ID]);

    // Complete last element (60m) with a 90m session -> 30m goes to bankedBuildSeconds
    const last = zone1Elements[zone1Elements.length - 1];
    state = recordSanctuarySession(state, {
      sessionId: 's-last',
      studySeconds: (last.blueprint.durationMinutes + 30) * 60,
      elementId: last.key,
      subject: 'physics',
      title: 'Deep physics',
      dateKey: '2026-12-15',
    });

    expect(state.completedZoneIds).toContain(FIRST_SANCTUARY_ZONE_ID);
    expect(state.unlockedZoneIds).toContain('lakeside-garden');
    expect(state.bankedBuildSeconds).toBe(30 * 60);
    expect(getSanctuaryZoneProgress(state, FIRST_SANCTUARY_ZONE_ID).ratio).toBe(1);

    // Spend banked 30m on Zone 2's first element
    const z2First = getZoneElements('lakeside-garden')[0];
    state = allocateBankedBuildSeconds(state, z2First.key);
    expect(state.bankedBuildSeconds).toBe(0);
    expect(getSanctuaryElementProgress(state, z2First.key)).toBe(1);
  });

  it('unlocks World 2 once every zone in World 1 is completed', () => {
    let state = createInitialSanctuaryState('2026-12-15T10:00:00.000Z');
    const world1Zones = getWorldZones(FIRST_SANCTUARY_WORLD_ID);

    world1Zones.forEach((zone, zIdx) => {
      const elements = getZoneElements(zone.id);
      elements.forEach((item, eIdx) => {
        state = recordSanctuarySession(state, {
          sessionId: `w1-${zIdx}-${eIdx}`,
          studySeconds: item.blueprint.durationMinutes * 60,
          elementId: item.key,
          subject: 'math',
          title: 'Session',
          dateKey: '2026-12-15',
        });
      });
    });

    expect(state.completedWorldIds).toContain(FIRST_SANCTUARY_WORLD_ID);
    expect(state.unlockedWorldIds).toContain('pastel-coast');
    expect(state.unlockedZoneIds).toContain('boardwalk-cove');
    expect(getSanctuaryWorldProgress(state, FIRST_SANCTUARY_WORLD_ID).ratio).toBe(1);
  });

  it('syncs end-of-day Planner completions without double-counting live sessions', () => {
    let state = createInitialSanctuaryState('2026-12-15T10:00:00.000Z');
    const deskKey = makeSanctuaryElementKey('cozy-valley', 'study-cabin', 'desk-lamp');

    const blocks: TimeBlock[] = [
      {
        id: 'tb-live',
        dayOfWeek: 2,
        dateKey: '2026-12-15',
        startTime: '18:00',
        endTime: '18:30',
        title: 'Live Math',
        subject: 'math',
        isCompleted: true,
        type: 'study',
      },
      {
        id: 'tb-eod',
        dayOfWeek: 2,
        dateKey: '2026-12-15',
        startTime: '19:00',
        endTime: '20:00',
        title: 'Offline Philosophy',
        subject: 'philosophy',
        isCompleted: true,
        type: 'study',
      },
    ];

    // Live session already claimed tb-live
    state = recordSanctuarySession(state, {
      sessionId: 'live-1',
      studySeconds: 30 * 60,
      elementId: deskKey,
      timeBlockId: 'tb-live',
      occurrenceDateKey: '2026-12-15',
      subject: 'math',
      title: 'Live Math',
      dateKey: '2026-12-15',
    });

    state = syncCompletedTimeBlocksToBank(state, blocks);
    // Only tb-eod (60m) should be banked (tb-live already used, plus 10m overflow from 30m on 20m desk)
    expect(state.bankedBuildSeconds).toBe(10 * 60 + 60 * 60);

    // Idempotent second sync does not double-add
    const secondSync = syncCompletedTimeBlocksToBank(state, blocks);
    expect(secondSync.bankedBuildSeconds).toBe(state.bankedBuildSeconds);

    // Unchecking tb-eod reclaims its 60m from bank
    const unchecked = syncCompletedTimeBlocksToBank(state, [
      blocks[0],
      { ...blocks[1], isCompleted: false },
    ]);
    expect(unchecked.bankedBuildSeconds).toBe(10 * 60);
  });

  it('survives migration and merges two snapshots cleanly', () => {
    const deskKey = makeSanctuaryElementKey('cozy-valley', 'study-cabin', 'desk-lamp');
    const a = recordSanctuarySession(createInitialSanctuaryState(), {
      sessionId: 's-a',
      studySeconds: 20 * 60,
      elementId: deskKey,
      subject: 'math',
      title: 'Math',
      dateKey: '2026-12-15',
    }, '2026-12-15T12:00:00Z');
    const b = recordSanctuarySession(createInitialSanctuaryState(), {
      sessionId: 's-b',
      studySeconds: 30 * 60,
      subject: 'english',
      title: 'English',
      dateKey: '2026-12-15',
    }, '2026-12-15T13:00:00Z');

    const migrated = migrateSanctuaryState(JSON.parse(JSON.stringify(a)));
    expect(migrated.completedElementIds).toContain(deskKey);

    const merged = mergeSanctuaryStates(a, b)!;
    expect(Object.keys(merged.sessions)).toHaveLength(2);
    expect(merged.totalStudySeconds).toBe(50 * 60);
  });
});
