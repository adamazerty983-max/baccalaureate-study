import type { AssetPalette } from './models/StudyUniverseAssets';
import type { PlanetDefinition } from '../types';

/** Keeps Focus and the planet board on the same world-specific material colors. */
export function getPlanetAssetPalette(planet: PlanetDefinition): Required<AssetPalette> {
  return {
    land: planet.colors.land,
    rock: planet.colors.surface,
    shell: '#b8d0ca',
    metal: '#596f7c',
    glass: planet.colors.atmosphere,
    accent: planet.colors.accent,
    sky: planet.colors.sky,
  };
}
