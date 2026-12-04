// src/components/map/map-explorer.tsx
'use client';

import { useMemo, useState } from 'react';
import { LINK_TYPE_KEYS } from '@/lib/links';
import { LinkMap, pointHref, pointLabel, type MapPoint, type MapPointKind } from './link-map';

/** Map + platform filter chips + an accessible list of the same pins. */
export function MapExplorer({ points }: { points: MapPoint[] }) {
  const [type, setType] = useState<MapPointKind | 'all'>('all');
  const visible = useMemo(() => (type === 'all' ? points : points.filter((p) => p.type === type)), [points, type]);
  const available = (['community', ...LINK_TYPE_KEYS] as MapPointKind[]).filter((key) => points.some((p) => p.type === key));

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm ${active ? 'border-brand-600 bg-brand-50 font-semibold' : 'border-line bg-white'}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Platform filtresi">
        <button type="button" className={chip(type === 'all')} aria-pressed={type === 'all'} onClick={() => setType('all')}>
          Tümü ({points.length})
        </button>
        {available.map((key) => (
          <button key={key} type="button" className={chip(type === key)} aria-pressed={type === key} onClick={() => setType(key)}>
            {key === 'community' ? 'Topluluklar' : pointLabel(key)}
          </button>
        ))}
      </div>

      <LinkMap points={visible} />

      <details className="rounded-2xl border border-line bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold">Haritadaki {visible.length} noktayı liste olarak göster</summary>
        <ul className="mt-3 space-y-2 text-sm">
          {visible.map((p) => (
            <li key={p.id}>
              <a
                href={pointHref(p)}
                {...(p.type === 'community' ? {} : { target: '_blank', rel: 'noopener noreferrer nofollow' })}
                className="font-medium underline"
              >
                {p.title}
              </a>{' '}
              <span className="text-muted">
                · {pointLabel(p.type)}
                {p.city ? ` · ${p.city}` : ''}
                {p.communityName ? ` · ${p.communityName}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
