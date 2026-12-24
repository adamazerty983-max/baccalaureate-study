# Study Universe Progress

## Current checkpoint (2026-12-24 — Master Art Direction & 3D Transformation)

Completed the full visual transformation from the legacy Color-Land square slab into a **sophisticated, cinematic isometric sci-fi floating-island civilization** grounded in `inspiration/` references, with verified Playwright visual inspection, bug fixes, reconciled one-building-per-session rules, and passing tests + production build.

## Completed in this pass

- **Art Direction & Style Guide:** Updated [`src/features/study-universe/assets/VISUAL_STYLE_GUIDE.md`](src/features/study-universe/assets/VISUAL_STYLE_GUIDE.md) with unified deep navy/violet cosmic palette, ceramic-white + brushed slate-metal architecture, warm amber interior lighting, restrained cyan accents, 5 muted biome palettes, PBR roughness/metalness guidelines, and Intel UHD 620 hardware tiers.
- **Procedural PBR Materials (`PixelTextures.ts`):** Replaced oversaturated pastel lime/neon cyan/cartoon sand textures with muted geological rock plates, layered cliff strata, grated dark construction pads, brushed ceramic wall panels with recessed seams & rivets, photovoltaic solar cells, ribbed geodesic dome glass, dark slate roads, and framed warm amber / cyan recessed glazing.
- **Atmospheric 360° Space Sky (`SkyEnvironment360.tsx`):** Replaced offscreen `RenderTarget` sky pass with a direct zero-overhead deep navy-violet nebula dome shader, orthographic-safe crisp starfield (`sizeAttenuation: false`), visible ringed planet + moon silhouettes, distant geological asteroid ring, and sparse slow night meteors.
- **Irregular Floating Island (`CozyVoxelScene.tsx`):**
  - Replaced square slab + white cushion rim + coral boats + smooth `coneGeometry` pyramids with a **beveled irregular polygonal extruded floating plateau**, stratified lower rock tier, dramatic tapering faceted underside crags, embedded glowing cyan cliffside power vents, subsurface technical generator pod with vertical conduits, jointed angular cliff ridges, contained stone-banked water/energy canal, desaturated terraformed conifers, mineral spires, and hovering satellite rock islets (fixed downward-tapering orientation).
  - Removed muddy `RenderPixelatedPass` in favor of crisp direct `ACESFilmicToneMapping` WebGL rendering (`SanctuaryCanvas.tsx`).
  - Added Low / Med / High graphics preset selector directly in the default Sanctuary toolbar, synced with `studyUniverse.graphicsPreset`.
- **PBR Sci-Fi Architecture & 6 Authentic Stages (`PixelArchitectModels.tsx`):**
  - Upgraded all 8 core families (`habitat`, `reactor`, `lab`/`greenhouse`, `comms`, `spaceport`, `factory`, `observatory`, `defense`) and extended kinds (`rocket`, `holo_hub`, `crystal_extractor`, `garden`, `bridge`, `library`, `train`, `platform`) to `MeshStandardMaterial` with recessed airlocks + stairs, corner buttresses, ribbed geodesic domes, braced solar wings, concave parabolic dishes, side silos/pipes, and warm amber completed glow.
  - Replaced the legacy coral-red cartoon lighthouse with a sleek armored sci-fi **Beacon & Ion Defense Tower**.
  - Implemented 6 distinct construction stages (Empty marked pad → Foundation + stairs → Steel framing → Partial walls/core → Full shell & openings → Roof/dishes/solar/crates → Completed with crane stowed).
- **Living Colony (`LivingColony.tsx`):** Upgraded rovers, 6×6 cargo truck, spider walker mech, metro tram, EVA astronauts, drones, orbital shuttle, and cliff radar dish to cohesive ceramic/slate/amber/cyan PBR materials grounded flush on the recessed dark-slate road loop (`y = 0.24`), honoring `prefers-reduced-motion`.
- **Galaxy & Planet Views (`GalaxyScene.tsx`, `PlanetScene.tsx`, `StudyUniverseScene.tsx`):**
  - Replaced Drei `<Html>` planet labels with zero-error 2D projected pill badges — **eliminated all 7 React 19 synchronous unmount errors** caught in Playwright.
  - Lifted locked planet illumination & star sharpness (`sizeAttenuation: false`).
  - Added stratified floating-island skirt and fixed the tilted `TerrainPatch` circle axis bug (`scale={[scale[0], scale[2], 1]}`) caught in Playwright Planet-view inspection.
- **Focus Integrity (`StudyUniverseTab.tsx`):** Reconciled the legacy auto-advance effect with the **one-building-per-session** rule — when the selected building reaches 100%, it celebrates once and notifies that remaining session minutes will bank to Build Credit on finish, without advancing to a second building automatically.

## Tooling actually used

- **Three.js / R3F / Drei skills read & applied:** `threejs-procedural-architecture`, `threejs-terrain-and-landscapes`, `threejs-lighting-and-gi`.
- **Mint MCP:** Verified connected (`adamazerty983@gmail.com`), **0 Credits** — paid generation skipped; free CC0 library JSON API verified (`https://mint.gg/free-3d-models/search.json`), but each GLB is ~19K tris / 1.3–4.3 MB, so lightweight procedural PBR geometry was chosen for offline Intel UHD 620 performance.
- **Playwright MCP:** Verified default Sanctuary (Night Low, Night High, Day High), Galaxy view, and Terra Nova Planet view; caught and fixed satellite islet orientation, starfield attenuation, dark night cliff lighting, Galaxy React 19 `<Html>` unmount errors, and Planet `TerrainPatch` axis tilt.
- **StitchMCP:** Not signed in; skipped.

## Known limitations

- Real-world frame-rate profiling on Intel Core i5-8265U / Intel UHD 620 / 8 GB RAM has not been measured in this environment.
- Pre-existing `404` for `/original_icon_512.png` and ~23 pre-existing `tsc --noEmit` errors outside `src/features/study-universe/` were left untouched.
- Optional Mint CC0 GLBs were intentionally not bundled due to ~19K-tri / 1.3–4.3 MB per-model footprint.
