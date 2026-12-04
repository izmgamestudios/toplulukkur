// src/components/map/location-picker.tsx
'use client';

import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, Marker } from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_CENTER, DEFAULT_ZOOM, TILE_ATTRIBUTION, TILE_URL } from './map-config';

type Point = { lat: number; lng: number };

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/** Click the map to drop a pin; values are submitted as hidden `lat` / `lng` inputs. */
export function LocationPicker({
  initial = null,
  label = 'Haritada konum (isteğe bağlı)',
  hint = 'Buluşma yerini işaretlemek için haritaya tıkla. Link onaylanınca /harita’da görünür.',
}: {
  initial?: Point | null;
  label?: string;
  hint?: string;
} = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [point, setPoint] = useState<Point | null>(initial);
  const initialRef = useRef(initial);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      mapRef.current = map;
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);

      const icon = L.divIcon({ className: 'tk-marker', html: '<span>●</span>', iconSize: [36, 36], iconAnchor: [18, 36] });
      const start = initialRef.current;
      if (start) {
        markerRef.current = L.marker(start, { icon, alt: 'Seçilen konum' }).addTo(map);
        map.setView(start, 12);
      }

      map.on('click', (event) => {
        const next = { lat: round(event.latlng.lat), lng: round(event.latlng.lng) };
        if (markerRef.current) markerRef.current.setLatLng(next);
        else markerRef.current = L.marker(next, { icon, alt: 'Seçilen konum' }).addTo(map);
        setPoint(next);
      });
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  return (
    <div>
      <span className="text-sm font-medium">{label}</span>
      <p className="text-xs text-muted">{hint}</p>
      <div
        ref={containerRef}
        className="z-0 mt-2 h-56 w-full overflow-hidden rounded-xl border border-line"
        role="application"
        aria-label="Konum seçmek için haritaya tıkla"
      />
      <input type="hidden" name="lat" value={point?.lat ?? ''} />
      <input type="hidden" name="lng" value={point?.lng ?? ''} />
      <div className="mt-1 flex items-center justify-between text-xs text-muted">
        <span>{point ? `${point.lat}, ${point.lng}` : 'Konum seçilmedi'}</span>
        {point ? (
          <button
            type="button"
            className="text-red-700 hover:underline"
            onClick={() => {
              markerRef.current?.remove();
              markerRef.current = null;
              setPoint(null);
            }}
          >
            Konumu temizle
          </button>
        ) : null}
      </div>
    </div>
  );
}
