// src/components/map/map-config.ts

/**
 * Tile source. Defaults to the public OpenStreetMap tiles, which are fine for an MVP but
 * subject to the OSM Tile Usage Policy (attribution, valid Referer, no heavy traffic).
 * For production traffic set NEXT_PUBLIC_MAP_TILE_URL to a provider (MapTiler, Stadia,
 * Carto, or a self-hosted tile server) and update the attribution accordingly.
 */
export const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> katkıcıları';

/** Turkey, whole-country view. */
export const DEFAULT_CENTER: [number, number] = [39.0, 35.0];
export const DEFAULT_ZOOM = 5;
