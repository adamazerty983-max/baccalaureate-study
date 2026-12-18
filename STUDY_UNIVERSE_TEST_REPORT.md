# Study Universe Test Report

## Status

Focused progression, Focus-session storage, and app merge tests pass. The production Vite build passes. Full type checking, browser interaction review, and hardware performance validation are not cleanly verified.

## Executed checks

- `npx vitest run src/features/study-universe/progression.test.ts` — passed, 8 tests.
- `npx vitest run src/utils/focusSession.test.ts` — passed, 15 tests.
- `npx vitest run src/utils/merge.test.ts` — passed, 5 tests.
- `npm run build` — passed. Vite transformed 2,934 modules. The Study Universe tab bundle is 993.51 KB minified and triggers the 600 KB size warning. The tab stays lazy-loaded.
- `npm run lint` (`tsc --noEmit`) — failed with 23 errors outside the feature source: Supabase/Firestore sync-state types, older lazy-tab prop types, `StudyHoursChart`, `CalendarHeatmap`, `SettingsTab`, and release-note sanitizer tests. After explicitly typing the Study Universe lazy loader, no feature-file or Study Universe prop error remained. A clean-base comparison was not run, so their baseline status is unknown.
- Browser preview — the dev server started on port 3011, but the Codex in-app browser returned `ERR_CONNECTION_TIMED_OUT` for the local address. No visual or interactive acceptance result is claimed.
- No target-device GPU benchmark was run. No external asset downloads or network runtime dependencies were added to the feature.

## Acceptance tracking

| # | Result | Evidence / outstanding limit |
|---:|---|---|
| 1 | Implemented | `studyuniverse` is registered in app navigation and lazy rendering; bundle builds. |
| 2 | Implemented, visual check pending | R3F solar-system scene is in the production bundle; browser preview could not connect. |
| 3 | Implemented, manual check pending | Drei orbit controls configure zoom, pan, and distance limits. |
| 4 | Implemented, visual check pending | Separate isometric planet scene is built on selection. |
| 5 | Unit verified | Initial state has no completed buildings or session credits. |
| 6 | Implemented | Optional building picker appears in Focus startup and active-session UI. |
| 7 | Implemented | Existing `FocusModeModal` elapsed state and explicit save action are the only credit source. |
| 8 | Code-reviewed | Credit uses Focus elapsed time, which excludes persisted pause intervals. |
| 9 | Code-reviewed | The same elapsed calculation resumes from existing pause state. |
| 10 | Unit verified | Credits are added only by the Focus commit callback; discarded sessions do not call it. |
| 11 | Unit verified | Multiple distinct session IDs accumulate against the same building. |
| 12 | Implemented | Empty pad, foundation, framework, partial, advanced, and completed geometry differ. |
| 13 | Unit verified | Completed buildings derive from committed progress and remain in the saved ledger. |
| 14 | Unit verified | Session XP, completion XP, milestones, achievements, and levels are derived in progression tests/code. |
| 15 | Unit verified | Building unlock levels are covered by progression tests. |
| 16 | Unit verified | Completing required buildings unlocks the next planet in reducer tests. |
| 17 | Code-reviewed | Existing scheduled-block and custom-session handlers remain the Stats path; no second study record is added. |
| 18 | Unit verified | Duplicate commits and reward IDs are idempotent. |
| 19 | Implemented, restart test pending | Universe state is part of the existing IndexedDB/localStorage full-data document. |
| 20 | Implemented, import/export test pending | Full-data backup includes `studyUniverse`; an older backup without it preserves current local state. |
| 21 | Code-reviewed | Scene uses local procedural geometry and bundled libraries; progress needs no backend. |
| 22 | Implemented, device test pending | Low preset caps DPR and disables antialiasing/shadows; it is the default. |
| 23 | Implemented, manual check pending | English/French/Arabic copy and RTL-aware layout are present. |
| 24 | Partially verified | Existing Focus and merge suites pass and production build succeeds; browser regression review is outstanding. |
| 25 | Partial | Three focused suites and build pass; app-wide type check and manual/device checks remain outstanding. |

## Known limitations

- The development browser preview failed to reach the local server, so screenshots and interactions could not be verified in this run.
- The full TypeScript check is blocked by 23 errors outside the feature source, including lazy-tab prop typings and Firebase/Supabase sync-state mismatches. Their baseline status was not checked against a clean branch.
- A 993.51 KB minified lazy feature chunk exceeds Vite's warning threshold. Compression and target-device loading time were not measured.
- Intel UHD 620 frame rate, mobile touch behavior, context loss, and real-world app restart/import flows still need manual validation.
