# Study Universe Architecture

## Product and integration boundary

Study Universe is a lazy-loaded secondary application tab. `App.tsx` remains the owner of `FullAppData`, language, theme, navigation, and the existing Focus Mode modal. The feature owns its catalogs, progression rules, procedural scene, and its versioned save data. It never creates a second timer or a second study-history record.

## Existing application findings

- Framework: React 19, TypeScript 5.8, Vite 6. The app is client-side and code-splits secondary tabs through `src/utils/tabPreloader.ts`.
- Navigation: `MainTabType` and `ALL_NAV_TABS` in `src/components/shared/Sidebar.tsx`; `App.tsx` records visited tabs and owns their render branches.
- Study data: `FullAppData` in `src/types/index.ts`. `src/utils/storage.ts` writes the whole document to IndexedDB and mirrors it to localStorage. The same document is exported/imported as JSON and may be synchronized through Supabase.
- Merge behavior: `src/utils/merge.ts` currently merges only task and time-block collections. Universe credits therefore need a dedicated idempotent union merge.
- Planner and history: Focus completion calls the existing Planner block-completion handler or adds the existing custom Focus time block. Universe writes must not add a second block or alter those statistics calculations.
- Focus timer: `src/components/shared/FocusModeModal.tsx` is authoritative. Custom sessions and scheduled-block pauses are already persisted by `src/utils/focusSession.ts`. Elapsed seconds are derived from the timer and its pause state. The modal has an explicit “validate and save” action and a separate discard action.
- Session safety: award Universe credit only on the existing validate-and-save action. A discarded session earns no Universe credit. A target building is fixed for a session; its credited construction seconds start when selected, and use the Focus elapsed value so paused time is excluded. Session IDs deduplicate commits.
- Localization: app languages are French, Arabic, and English. New tab and Focus controls need all three strings and RTL-aware layout.
- Theme: existing Tailwind light/dark classes and the app's MyBac visual skin remain in force.

## Selected implementation

- Rendering: Three.js through React Three Fiber v9, paired with this project's React 19, with Drei for bounded orbit controls and scene labels. The scene is lazy-loaded with the Study Universe tab.
- Assets: locally generated, reusable low-poly Three.js geometry. No remote textures, stock art, AI-generated images, runtime downloads, or Blender dependency.
- Scene organization: separate galaxy and planet scene components; declarative planet/building catalogs; shared building-model components with geometry-driven construction stages.
- State: a schema-versioned optional `studyUniverse` member on `FullAppData`, initialized and migrated without replacing existing user data. Persisted session-credit records and XP ledger entries use stable IDs. The app's normal IndexedDB/localStorage/cloud/export paths remain authoritative.
- Progression: centralized planet and building catalogs, XP rewards, level thresholds, construction milestones, and achievement definitions. Displayed progress is derived from committed session credits.
- Focus: the existing modal presents an optional building choice before a free Focus session starts, and while an existing scheduled/custom session is open. For a running timer, construction starts at the selection's current Focus elapsed value. One building may receive credit per committed session.
- Performance: low-poly buffers and shared materials, bounded star counts, one main directional light, shadows disabled in Low mode, capped device pixel ratio, reduced-motion-aware transitions, and a non-WebGL fallback.

## Tooling audit (2026-12-14)

- Relevant installed skills read and applied: `3d-web-experience`; Three.js fundamentals, geometry, interaction, lighting, materials, and animation; game development, web games, 3D games, game design, and game art; React best practices; TypeScript expert; UI/UX designer; performance engineer; and Vitest.
- Additional skills installed: none. The environment already has focused guidance for the required stack and disciplines.
- Available MCP tool families include Codex app tools, GitHub, FlowPilot, KinoCut, node-repl, artifact-session, and browser tools. There is no currently configured Blender, 3D-asset, or Three.js MCP. FlowPilot is for Google Flow media generation; KinoCut is for audio/video editing; neither is needed for local procedural geometry.
- A Blender MCP search found Blender's lab MCP page, but Blender is not installed on this machine and no Blender scene is required. No MCP or external runtime was installed. Procedural assets remain local and reviewable.
- Kokonut UI's `llms.txt` was checked before building interactive UI. The available registry catalog did not supply a 3D-scene primitive appropriate to this feature, so the existing app design system is used for controls and panels.
- Libraries selected: `three`, `@types/three`, `@react-three/fiber` v9, and `@react-three/drei`; existing `motion` and `lucide-react` cover UI transitions and controls. The pre-existing `package.json` change was inspected and consists of an unrelated generated Data Connect dependency; it must be preserved.
- Missing capability: Blender authoring/runtime is absent. This is non-blocking because the visual assets are procedural and need no downloaded files.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Existing timer has distinct scheduled and custom-session paths | Reuse `FocusModeModal` elapsed/pause state; commit only from its existing save action. |
| Duplicate session, milestone, or completion rewards | Stable session/reward IDs and merge-by-ID records. |
| Stale cloud or cross-tab document overwrites universe progress | Union session-credit/reward records when merging `studyUniverse`, even when other app collections did not change. |
| Imported older backup has no universe field | Migrate old save data and preserve local universe state when importing a backup without the feature field. |
| Integrated GPU or disabled WebGL | Cap render resolution and scene complexity; catch renderer failure and keep HTML progression usable. |
| Unverified visual quality/performance on Intel UHD 620 | Use Low by default on weak hardware; record local tests separately from hardware-specific results. |
| Three.js adds a large lazy feature chunk | Keep the tab off the initial route; current minified tab chunk is about 994 KB and Vite reports its size. Compression and device frame rate were not measured. |

## Visual design guide

- **Palette:** midnight navy space (`#080d1b`), warm ivory UI, muted teal and sea-glass for the first planet, amber/gold for the sun and active energy, violet/cyan reserved for later worlds and science.
- **Geometry:** faceted spheres, bevelled polygon pads, short silhouettes, broad foundations, clear roof shapes, and small antennas/rings as secondary details. Share geometry/material instances where possible.
- **Scale:** terrain board radius 5 world units; ordinary habitat height about 1.1 units; towers up to 2.2; low platforms under 0.5. A building stays legible at the full planet camera distance.
- **Lighting/materials:** one warm directional key, low hemisphere fill, restrained emissive windows and sun; rough matte terrain and stone, modest metalness on energy/science details; no post-processing requirement.
- **Construction:** empty pad and marker; foundation plinth; support framework; partially clad main silhouette; finished roof/details. Keep the same footprint and silhouette through every stage.
- **Environment:** small floating low-poly planet board, layered terrain rim, sparse rocks/crystals/foliage, and a limited deterministic star field. The first world starts with no buildings.
- **Motion:** gentle ambient planet rotation and simple camera easing; respect reduced motion and provide static equivalents. No autoplay sound.

## Implementation stages

1. Discovery and preparation — complete.
2. Core data, progression, persistence, and merge — implemented; reducer and merge tests pass.
3. Galaxy and planet 3D foundation — implemented; production bundle passes, browser visual inspection pending.
4. Reusable building models and construction stages — implemented with procedural geometry and eight blueprint silhouettes.
5. Focus integration and duplicate-safe commits — implemented at the existing Focus validate-and-save action; Focus lifecycle tests pass.
6. XP, levels, achievements, and planet unlocks — implemented; progression tests pass.
7. Localized UI, accessibility, graphics options, and fallback — implemented for English, French, Arabic, RTL, reduced motion, Low/Medium/High, and renderer fallback.
8. Tests and build — focused tests and Vite production build pass. Full `npm run lint` reports 23 typing errors outside the feature source; a clean-base comparison was not run. The live browser preview could not reach the local dev server.

## Main implementation files

- `src/features/study-universe/types.ts`, `catalog.ts`, `progression.ts`, and `progression.test.ts` — versioned save data, planet/building definitions, rewards, achievements, progression, merge-safe session ledger, and unit coverage.
- `src/features/study-universe/StudyUniverseTab.tsx` and `study-universe.css` — localized page, navigation, panels, detail state, achievements, graphics options, and responsive RTL/LTR styling.
- `src/features/study-universe/StudyUniverseScene.tsx` and `scenes/` — renderer boundary/fallback, galaxy and planet scenes, orbit controls, and reusable procedural models.
- `src/App.tsx`, `src/types/index.ts`, `src/utils/storage.ts`, `src/utils/merge.ts`, and `src/utils/tabPreloader.ts` — app tab registration, save initialization/migration, stale-snapshot-safe union merge, and lazy loading.
- `src/components/shared/FocusModeModal.tsx` and `src/utils/focusSession.ts` — optional Focus building picker and stable session-scoped selection storage; commit is wired to the existing save action.
- `src/components/shared/Sidebar.tsx`, `src/components/shared/CommandPaletteModal.tsx`, and `src/utils/i18n.ts` — navigation label, command search keywords, and app language strings.
