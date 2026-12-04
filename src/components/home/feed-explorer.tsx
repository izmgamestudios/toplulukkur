// src/components/home/feed-explorer.tsx
'use client';

import Link from 'next/link';
import { VerifiedBadge } from '@/components/verified-badge';
import { useMemo, useState } from 'react';
import { LinkMap, type MapPoint } from '@/components/map/link-map';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { countryName, LINK_TYPES, SCOPE_LABELS } from '@/lib/links';

export type FeedCard = {
  slug: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  verified: boolean;
  scopes: LinkScope[];
  place: string | null;
  platforms: LinkType[];
};

type Filter = 'all' | LinkScope;

const FILTERS: Filter[] = ['all', 'local', 'national', 'international'];

/** Home feed: one scope filter drives both the map and the community cards. */
export function FeedExplorer({ cards, points }: { cards: FeedCard[]; points: (MapPoint & { scope: LinkScope })[] }) {
  const [filter, setFilter] = useState<Filter>('all');

  const visibleCards = useMemo(() => (filter === 'all' ? cards : cards.filter((c) => c.scopes.includes(filter))), [cards, filter]);
  const visiblePoints = useMemo(() => (filter === 'all' ? points : points.filter((p) => p.scope === filter)), [points, filter]);

  const count = (f: Filter) => (f === 'all' ? cards.length : cards.filter((c) => c.scopes.includes(f)).length);

  if (cards.length === 0) {
    return (
      <div>
        <LinkMap points={[]} className="h-[300px] md:h-[420px]" />
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-white p-8 text-center">
          <p className="font-semibold">Haritadaki ilk topluluk senin olabilir.</p>
          <Link href="/panel" className="mt-3 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700">
            Topluluğunu kur
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Kapsam">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              filter === f ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:bg-canvas'
            }`}
          >
            {f === 'all' ? 'Tümü' : SCOPE_LABELS[f]} <span className="opacity-60">{count(f)}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <LinkMap points={visiblePoints} className="h-[340px] md:h-[420px]" />
      </div>

      {visibleCards.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
          Bu kapsamda henüz topluluk yok.{' '}
          <Link href="/panel" className="font-semibold text-brand-700 underline">
            İlkini sen kur
          </Link>
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => (
            <li key={card.slug}>
              <Link
                href={`/c/${card.slug}`}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-500 hover:shadow-sm"
              >
                {card.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- founder-provided https cover
                  <img src={card.coverUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="aspect-[3/1] w-full object-cover" />
                ) : null}
                <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {card.scopes.map((s) => (
                    <span key={s} className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">
                      {SCOPE_LABELS[s]}
                    </span>
                  ))}
                  {card.place ? <span className="rounded-full bg-canvas px-2 py-0.5 text-muted">{card.place}</span> : null}
                </div>
                <h3 className="mt-3 flex items-center gap-1.5 font-semibold leading-snug">
                  {card.name}
                  {card.verified ? <VerifiedBadge size="sm" /> : null}
                </h3>
                {card.description ? <p className="mt-1 line-clamp-2 text-sm text-muted">{card.description}</p> : null}
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="flex gap-1" aria-label="Platformlar">
                    {card.platforms.slice(0, 4).map((p) => (
                      <span key={p} title={LINK_TYPES[p].label} className="rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-bold text-muted">
                        {LINK_TYPES[p].badge}
                      </span>
                    ))}
                  </span>
                  <span className="text-sm font-semibold text-brand-700">Katıl →</span>
                </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function placeLabel(scope: LinkScope, countryCode: string | null, city: string | null): string | null {
  if (scope === 'local') return city;
  if (scope === 'national') return countryName(countryCode) || null;
  return null;
}
