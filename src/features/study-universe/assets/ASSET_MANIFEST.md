# Asset manifest and source notes

| File | Type | Contents | Intended use |
|---|---|---|---|
| assets/visual-references/01-solar-system.svg | Editable SVG illustration | Seven worlds, thin orbits, warm sun, sparse stars | Galaxy/solar-system composition reference |
| assets/visual-references/02-isometric-planet.svg | Editable SVG illustration | Faceted planet board, eight plots, path, mineral details | Planet terrain and plot layout reference |
| assets/visual-references/03-building-families.svg | Editable SVG illustration | Habitat, energy center, research lab, spaceport silhouettes | Building shape, material, and palette reference |
| assets/visual-references/04-construction-stages.svg | Editable SVG storyboard | Empty plot, foundation, framework, partial, advanced, completed | Geometry assembly sequence reference |
| assets/models/StudyUniverseAssets.tsx | TypeScript / React Three Fiber source | SolarSystemScene, SolarSystemCanvas, PlanetTerrain, BuildingAssembly, FocusConstructionPreview, stage helpers | Drop into the existing R3F app; map to existing Focus data |

## Included procedural building kinds

The TypeScript source covers the exact model-kind strings found in the app's catalog: habitat, reactor, laboratory, communications, spaceport, science, industrial, and observatory.

## Format and runtime

This package uses editable SVG reference boards instead of bitmap renders and procedural React Three Fiber geometry instead of separate GLB files. That keeps the source adjustable, avoids opaque meshes, permits geometry to reveal in sync with elapsed Focus time, and uses packages already listed by the inspected application. The source imports React, @react-three/fiber, @react-three/drei, and three. It adds no package dependency or remote runtime asset.

## Sources and licenses

All SVG illustrations and procedural source in this folder were created specifically for this package. They contain no downloaded or third-party art, models, textures, fonts, or source meshes. There are no third-party asset licenses to inherit for these files. Existing project dependencies remain governed by their own package licenses.

## Optimization note

The geometry is deliberately low-poly, uses shared primitive shapes, avoids textures and network fetches, and is suitable for a modest WebGL view. It is source geometry rather than a compressed GLB. Any future GLB export should preserve useful mesh names per construction stage, keep materials few, and be checked for mobile and low-end GPU performance before replacing this source.
