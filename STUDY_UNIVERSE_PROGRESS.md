# Study Universe Progress

## Current checkpoint (2026-12-23)

All 8 implementation stages are implemented and integrated in the `baccalaureate-study` repository. The existing **Cozy Voxel Sanctuary** floating island view remains the default view in `StudyUniverseTab.tsx`, and a **Galaxy / Island 3D** mode switcher now also exposes the asset-driven 7-planet orbital map (`StudyUniverseScene` / `GalaxyScene` / `PlanetScene`) directly tied to the authoritative `FocusModeModal` timer, `appData.studyUniverse` progression, XP/levels/achievements, and Low/Medium/High graphics presets.

## Completed

- **Discovery & Asset Audit:**
  - Inspected `Study-Universe-Asset-Package.zip` (25,131 bytes). Its contents (`StudyUniverseAssets.tsx`, 4 SVG visual reference boards, `ASSET_MANIFEST.md`, `VISUAL_STYLE_GUIDE.md`) are already extracted locally under `src/features/study-universe/assets/` with zero third-party runtime downloads or licenses to inherit.
  - Inspected the `Inspiration/` reference folder and unified visual language.
  - Verified `https://github.com/DietrichGebert/ponytail` is MIT-licensed; it is **not** installed locally in this workspace or `~/.agents/skills`, and global settings were left untouched. Minimal-complete-change conventions were applied directly.
  - Preserved unrelated local worktree changes (`package.json`, `package-lock.json`, `src/lib/firebase.ts`, `src/main.tsx`, Data Connect files, `inspiration/`).
- **Data Model, Progression & Persistence:**
  - `src/features/study-universe/types.ts`, `catalog.ts`, `progression.ts` (7 planets, 8 blueprint silhouettes, idempotent `sessionCredits` & `xpLedger`, levels, achievements, future-schema read-only guard).
  - `src/features/study-universe/sanctuaryTypes.ts`, `sanctuaryCatalog.ts`, `sanctuaryProgression.ts` (5 biome floating islands: Lush, Desert, Snow, Volcanic, Crystal; idempotent Planner block sync).
  - Wired into `src/utils/storage.ts` (IndexedDB/localStorage) and `src/utils/merge.ts` (union-based stale-snapshot-safe merge).
- **3D Scenes & Visuals:**
  - **Default Island 3D View (`SanctuaryCanvas` / `CozyVoxelScene`):** layered geological floating island, turquoise animated wave bay, sandy promenade, two-tone pines/canopy trees, flowers, rocks, bobbing boats, space robotic laser crane, wheeled/legged ground vehicles, flying drones/shuttles, 360° day/night sky with sparse night meteors, subject-colored construction lasers, and Baccalaureate Milestones obelisk.
  - **Galaxy & Planet View (`StudyUniverseScene` / `GalaxyScene` / `PlanetScene`):** lazy-loaded 7-planet solar system with bounded orbit controls, Low/Medium/High graphics presets, WebGL fallback, XP/level bar, achievement counter, building progress & remaining duration, and direct launch button to the authoritative `FocusModeModal`.
- **Authoritative Focus Integration:**
  - `src/components/shared/FocusModeModal.tsx` offers optional building selection during Focus startup and active sessions, pauses construction when paused, excludes paused intervals, and commits credit idempotently only on the existing save action.
- **Verification (2026-12-23):**
  - Focused Vitest suites run (`progression.test.ts`, `sanctuaryProgression.test.ts`, `focusSession.test.ts`, `merge.test.ts`). See `STUDY_UNIVERSE_TEST_REPORT.md` for exact results.

## Known limitations

- Ponytail skill is not installed locally in Antigravity; global settings were intentionally untouched.
- Blender is not installed; all 3D geometry is procedural React Three Fiber / Three.js and works offline.
- Target hardware benchmark on Intel Core i5-8265U / Intel UHD 620 / 8 GB RAM has not been measured in this environment.
- App-wide `tsc --noEmit` previously reported 23 pre-existing errors outside `src/features/study-universe/` (Firebase/Supabase sync types, older lazy tab props, `StudyHoursChart`, `CalendarHeatmap`, `SettingsTab`, `releaseNotesSanitizer.test.ts`).
