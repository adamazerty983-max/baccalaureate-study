# Study Universe — Visual Style Guide

## Art Direction

A calm, art-directed **isometric miniature science-fiction civilization** suspended in deep space. Visual references from `inspiration/` guide composition and craft without copying images verbatim:

- **Terrain & silhouette:** `Floating Island Among the Stars-1.png`, `Floating Island in Cosmic Skies-2.png`, `604749056228039465.jpg` (Mars diorama) — irregular polygonal floating landmasses with stepped, faceted geological cliff layers, tapering rocky undersides, cliffside embedded energy vents, underside technical conduits, and orbiting satellite rock islets.
- **Architecture & progression:** `Isometric Sci-Fi Colony Asset Sheet.png`, `Sci-Fi Colony Builder Progression Sheet.png`, `space isometric art.jpg` — cohesive ceramic-white and brushed slate-metal structures with recessed dark airlocks, framed amber interior lights, restrained cyan instrument accents, structural ribs, domes, braced solar arrays, dishes, and gantry frames.

Avoid cartoon oversaturation, lime-green grass slabs, bright white cushion rims, coral-red toy lighthouses, smooth mountain cones, excessive bloom, and floating/clipping props.

## Master Palette & Biome System

### Core Architecture & UI Accents (shared across all islands)

| Role | Hex | Notes |
| --- | --- | --- |
| Deep Space Zenith | `#070b18` | Calm navy-indigo backdrop |
| Space Horizon Glow | `#181d38` | Muted violet-navy atmospheric depth |
| Ceramic Wall Shell | `#d6dde6` | Matte composite plating (`roughness: 0.52`, `metalness: 0.14`) |
| Secondary Hull Panel | `#b6c1cf` | Panel variation and recess frames |
| Structural Slate Metal | `#364252` | Trusses, foundations, gantry (`roughness: 0.42`, `metalness: 0.68`) |
| Dark Alloy Recess | `#1c2430` | Airlocks, undersides, vents (`roughness: 0.55`, `metalness: 0.72`) |
| Warm Interior Amber | `#f0a43b` | Cozy occupied glow & safety trims |
| Restrained Tech Cyan | `#38a8d8` | Solar telemetry, plasma core, vents (used sparingly) |

### Five Biome Terrain Palettes

| Biome | Top Surface | Cliff Strata | Accent / Basin | Atmosphere |
| --- | --- | --- | --- | --- |
| **Nova Terra (`lush`)** | Muted slate-teal & moss `#47635e` | Cool basalt-slate `#2e3b47` | Deep glacial basin `#204e5e` / cyan `#38a8d8` | Calm navy / steel-blue dusk |
| **Helios Dunes (`desert`)** | Desaturated ochre `#8c6d4d` | Stratified sandstone `#574132` | Shallow canyon pool `#2f5a63` / amber `#e09b3d` | Dusty twilight amber-slate |
| **Cryo Outpost (`snow`)** | Cool ice-slate `#9eb2c4` | Deep glacier slate `#3b4e63` | Frozen basin `#4e7c9e` / ice cyan `#6bc6eb` | Crisp polar indigo |
| **Pyros Forge (`volcanic`)** | Ash-obsidian `#34303a` | Basalt cliff `#1f1c24` | Magma fissure `#c95322` / ember `#f08b36` | Smoky dark plum |
| **Aether Citadel (`crystal`)** | Muted indigo-slate `#3e3554` | Deep amethyst rock `#251e38` | Aether channel `#4f3d85` / violet `#9f7aea` | Deep cosmic violet |

## Lighting & Materials

- **Tone mapping:** `ACESFilmicToneMapping`, calibrated exposure so highlights preserve ceramic detail and shadows stay readable.
- **Single coherent key light:** Warm directional sun (`#ffe4bd`, elevation ~50°), `castShadow`, tuned `shadow-bias` (`-0.0005`) and `shadow-normalBias` (`0.03`).
- **Balanced sky fill:** Desaturated cool slate-blue `HemisphereLight` keeping `diffuse/direct ≈ 0.18–0.24` so every facet, buttress, and cliff stratum shows crisp light-to-shadow separation.
- **Practical emitters:** Only completed buildings emit soft warm amber interior spill (`distance: 3.6`, low intensity); active builds emit a subtle subject-tinted work beam.
- **No heavy post-processing:** Direct anti-aliased WebGL rendering replaces the muddy `RenderPixelatedPass` by default, keeping bevels, railings, pipes, and solar grids razor-sharp and dramatically faster on Intel UHD 620.

## Camera & Composition

- **Default view:** Elevated near-isometric orthographic camera (`position: [22, 20, 22]`, centered on `[0, 0.25, 0]`) framing the entire floating island silhouette, layered cliff underside, and satellite rock islets with breathing room.
- **Focus transition:** Smooth damped zoom toward the active plot when building begins; user orbit/zoom cancels any tween immediately and respects `prefers-reduced-motion`.
- **UI overlay discipline:** Compact rounded HUD chips pinned to screen edges. The inspector card docks at the lower-start corner and stays closed until a plot is clicked.

## Scale & Spatial Consistency

- Island main plateau radius: `~7.2–8.4` world units (irregular polygon).
- Plot pad footprint: `~1.72 × 1.72` units (`scale: 1.08`), strictly non-overlapping on flat terrace pads.
- Recessed slate road loop runs cleanly between plot zones at `y = 0.228`; all ground vehicles rest with tire bottoms flush on the road surface (`y = 0.228`).
- Every building sits on a chamfered foundation plinth with front entry steps meeting the terrain level, connected pipes/struts, and perimeter rails aligned to deck edges.

## Eight Architectural Families & Six Construction Stages

### Building Families
1. **Habitat** (`habitat`/`cabin`/`lodge`) — Multi-wing chamfered crew module, recessed airlock + stairs, structural amber ribs, rooftop deck, mini observation dome, side fuel tanks & conduit.
2. **Energy Center** (`reactor`/`desk`) — Tapered armored plasma core tower, 4 structural cooling fins, glowing cyan core ring, twin angled solar wings on steel struts.
3. **Research Laboratory** (`lab`/`bookshelf`/`greenhouse`) — Octagonal ceramic plinth, multi-ribbed geodesic translucent cyan glass dome, illuminated interior core, side annex, comms dish.
4. **Communications Center** (`comms`/`bench`) — Stepped telemetry bunker, elevated gimbal pedestal, concave ribbed parabolic dish with tripod feed horn, beacon mast.
5. **Spaceport** (`spaceport`/`boat`) — Armored open hangar bay with roof trusses, recessed deck lighting, parked sleek shuttle craft with engine pods.
6. **Industrial Complex** (`factory`/`cafe`/`hearth`) — Stepped fabricator hall, recessed loading bay, twin flanged stacks, side storage silos linked by pipe conduits.
7. **Observatory** (`observatory`) — Cylindrical ceramic tower, recessed entrance, rotating slotted dome, protruding refractor telescope barrel.
8. **Beacon & Defense Tower** (`defense`/`lighthouse`/`tower`) — Sleek armored octagonal pylon with structural fins, glowing cyan/amber lens chamber, subtle rotating beam, telemetry mast (replaces legacy coral lighthouse).

*(Extended colony kinds: `rocket`, `holo_hub`/`fountain`, `crystal_extractor`, `garden`, `bridge`, `library`, `train`, `platform`/`boardwalk` follow the same PBR language.)*

### Six Visible Construction Stages
1. **Empty Site (`0%`)** — Recessed dark landing pad, corner amber locator markers, faint crosshair.
2. **Foundation (`1–17%`)** — Chamfered slate footing, front access stairs, corner bollards, conduit stubs.
3. **Structural Framework (`18–35%`)** — Steel corner columns, horizontal tie beams, base supply crates.
4. **Partial Shell & Equipment (`36–57%`)** — Lower wall wings, interior structural core/machinery visible inside framing.
5. **Roof & Systems (`58–82%`)** — Full main architectural shell, recessed openings, partial roof & brackets.
6. **Advanced Systems (`83–99%`)** — Roof vents, solar arrays, dishes, railings, perimeter beacons; robotic arm active only while Focus/live build runs.
7. **Completed (`100%`)** — Crane stowed/removed, soft warm amber interior spill, permanent silhouette, zero perpetual construction animation.

## Hardware Performance Tiers (Intel Core i5-8265U / UHD 620 / 8 GB)

| Preset | DPR | Antialias | Shadows | Stars |
| --- | --- | --- | --- | --- |
| **Low** | `[0.85, 1.0]` | Off | Off (clean PBR + hemi contrast) | 180 |
| **Medium** (default) | `[1.0, 1.25]` | On | Soft `512×512` | 300 |
| **High** | `[1.0, 1.5]` | On | Crisp `1024×1024` | 420 |

All geometry and procedural textures are generated locally with zero external runtime fetches.
