// src/lib/place.ts
import type { LinkScope } from './database.types';
import { countryName } from './links';

/** Short place label for cards. Plain module (no 'use client') so server code can call it. */
export function placeLabel(scope: LinkScope, countryCode: string | null, city: string | null): string | null {
  if (scope === 'local') return city;
  if (scope === 'national') return countryName(countryCode) || null;
  return null;
}
