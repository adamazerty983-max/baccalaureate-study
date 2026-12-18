# Study Universe visual style guide

## Direction

Create a calm, crafted space-civilization diorama that feels like a small extension of a focused study app. The world should reward effort with visible detail while leaving the timer, task, and study controls as the primary interface.

## Shape language

- Use the elevated three-quarter isometric view shown in the first user reference. Keep silhouettes chunky and stepped, with pixel-art cues carried by the geometry rather than flat sprite substitutes.
- Use readable low-poly silhouettes with softened proportions and intentional facets.
- Favor a restrained set of solid colors and crisp edges so buildings keep a pixel-like, miniature-game readability at small scale.
- The compact Focus model uses a low-resolution nearest-neighbor canvas to make the pixel influence visible while keeping the larger galaxy and planet scenes crisp and legible.
- Keep buildings compact and recognizable at small isometric scale. Use a clear base, a few large forms, then only a few details.
- Make each building distinct by its outline: domed habitat; geometric energy core with fins; glass research wing; narrow communications mast and dish; landing deck with beacon; paired science domes and instrument; stepped industrial workshop; ringed observatory telescope.
- Use a circular or faceted planet board with a short skirt, terrain patches, eight radial plots, sparse crystals, and a restrained orbital rim.
- Keep silhouettes legible against the dark sky. Avoid dense surface decoration or realistic noise.

## Color and light

Terra Nova reference colors from the inspected catalog:

- Sky: #101d2b
- Planet underside: #183548
- Land: #548b83
- Accent: #a5dfc6
- Atmosphere: #6bc9c7
- Shell: pale sea-glass gray-green
- Metal: muted blue slate
- Warm key light: soft amber, near #ffe1b1

Reuse the same forms on other planets, then tint land, accent, atmosphere, and sky from the existing planet definition. The existing catalog already defines seven planet palettes. Keep emissive glow limited to a small energy core, plot ring, or beacon. Use broad ambient fill and one warm key light. A few quiet stars and thin orbital lines are enough.

## Camera and framing

- Galaxy view: readable orbital map with clear spacing and zoom/pan.
- Planet view: stable elevated isometric angle; all plots fit on screen at the default zoom.
- Focus construction preview: small, close three-quarter view of the selected building on a plot; it must show geometry changing while the timer is running.
- Avoid dramatic perspective distortion, rapid camera moves, large particles, heavy bloom, or strong screen shake.

## Construction language

The same building model must gain parts in order as Focus-derived progress increases:

1. Empty plot: terrain pad and a small locator beacon.
2. Foundation: cut-stone/metal footing and a thin accent ring.
3. Framework: supports and crossbeams visibly rise from the foundation.
4. Partial: first identifiable shell panels or major structural body.
5. Advanced: completed shell, roof, instruments, or service details.
6. Completed: final silhouette, restrained lights, no perpetual building animation.

Parts should assemble over a range of progress, not all pop in at one threshold. A subtle drone may move only while Focus is genuinely running. On pause, geometry and all decorative movement must hold still. On resume, both continue from the persisted Focus time.

## UI relationship

Keep the existing app's quiet dark interface. Construction is a small visual companion beside the real Focus timer. The preview should not take over the screen, add a second timer, obscure controls, or turn the app into a full game HUD. A numeric meter can remain as supporting accessibility information; it is not the construction experience itself.

## Reference boards

- 01: orbital map composition, spacing, and planet color families.
- 02: isometric terrain, plot placement, and path.
- 03: distinct building silhouettes and material language.
- 04: the six construction milestones from empty to completed.
