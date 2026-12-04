// src/components/map/link-map.tsx
'use client';

import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap } from 'leaflet';
import { useEffect, useRef } from 'react';
import type { LinkType } from '@/lib/database.types';
import { LINK_TYPES } from '@/lib/links';
import { DEFAULT_CENTER, DEFAULT_ZOOM, TILE_ATTRIBUTION, TILE_URL } from './map-config';

/** A pin is either an approved community link or a community's own location ('community'). */
export type MapPointKind = LinkType | 'community';

export const pointLabel = (type: MapPointKind) => (type === 'community' ? 'Topluluk' : LINK_TYPES[type].label);
export const pointHref = (p: Pick<MapPoint, 'id' | 'type' | 'communitySlug'>) =>
  p.type === 'community' ? `/c/${encodeURIComponent(p.communitySlug ?? '')}?kaynak=harita` : `/go/${encodeURIComponent(p.id)}`;

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: MapPointKind;
  city: string | null;
  communityName: string | null;
  communitySlug: string | null;
};

/** Builds popup content with DOM APIs (textContent), never HTML strings: titles are user input. */
function popupElement(point: MapPoint): HTMLElement {
  const root = document.createElement('div');
  root.className = 'tk-popup';

  const title = document.createElement('strong');
  title.textContent = point.title;
  root.append(title);

  const meta = document.createElement('div');
  meta.className = 'tk-popup-meta';
  meta.textContent = [pointLabel(point.type), point.city].filter(Boolean).join(' · ');
  root.append(meta);

  const actions = document.createElement('div');
  actions.className = 'tk-popup-actions';

  const open = document.createElement('a');
  open.href = pointHref(point);
  if (point.type === 'community') {
    open.textContent = 'Topluluk sayfası →';
  } else {
    open.target = '_blank';
    open.rel = 'noopener noreferrer nofollow';
    open.textContent = 'Linki aç ↗';
  }
  actions.append(open);

  if (point.type !== 'community' && point.communitySlug && point.communityName) {
    const community = document.createElement('a');
    community.href = `/c/${encodeURIComponent(point.communitySlug)}?kaynak=harita`;
    community.textContent = point.communityName;
    actions.append(community);
  }

  root.append(actions);
  return root;
}

export function LinkMap({ points, className = 'h-[60vh] min-h-[360px]' }: { points: MapPoint[]; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      mapRef.current?.remove();
      const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      mapRef.current = map;
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);

      const bounds: [number, number][] = [];
      for (const point of points) {
        const icon = L.divIcon({
          className: point.type === 'community' ? 'tk-marker tk-marker-community' : 'tk-marker',
          html: `<span>${point.type === 'community' ? 'TK' : LINK_TYPES[point.type].badge}</span>`,
          iconSize: [36, 36],
          iconAnchor: [18, 36],
          popupAnchor: [0, -34],
        });
        L.marker([point.lat, point.lng], { icon, title: point.title, alt: point.title })
          .addTo(map)
          .bindPopup(popupElement(point));
        bounds.push([point.lat, point.lng]);
      }

      if (bounds.length === 1) map.setView(bounds[0], 12);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [points]);

  return (
    <div
      ref={containerRef}
      className={`z-0 w-full overflow-hidden rounded-2xl border border-line ${className}`}
      role="region"
      aria-label="Topluluklar ve linkleri haritası"
    />
  );
}
