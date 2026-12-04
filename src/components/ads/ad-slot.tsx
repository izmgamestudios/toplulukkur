// src/components/ads/ad-slot.tsx
import { Suspense } from 'react';
import { AD_LABELS } from '@/lib/ads';
import type { AdRow, AdSlotId } from '@/lib/database.types';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdPopup } from './ad-popup';

type Variant = 'banner' | 'card';

const SLOT_VARIANT: Record<AdSlotId, Variant> = {
  header: 'banner',
  footer: 'banner',
  list_top: 'banner',
  list_bottom: 'banner',
  content_top: 'banner',
  content_bottom: 'banner',
  feed: 'card',
  sidebar: 'card',
  popup: 'card',
};

async function loadAds(slot: AdSlotId, limit: number): Promise<AdRow[]> {
  if (!hasSupabaseEnv()) return [];
  const supabase = await createSupabaseServerClient();
  // RLS already limits anon to active placements inside their date window.
  const { data, error } = await supabase
    .from('ads')
    .select('*')
    .eq('slot', slot)
    .eq('is_active', true)
    .order('sort_order')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('[AdSlot]', slot, error.code, error.message);
    return [];
  }
  const now = Date.now();
  return (data ?? []).filter((ad) => Date.parse(ad.starts_at) <= now && (!ad.ends_at || Date.parse(ad.ends_at) > now));
}

/** Sponsored links are marked for visitors (label) and for search engines (rel="sponsored"). */
export function AdCard({ ad, variant }: { ad: AdRow; variant: Variant }) {
  const banner = variant === 'banner';
  return (
    <a
      href={ad.target_url}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className={`group flex overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-500 ${
        banner ? 'items-center gap-4 px-4 py-3' : 'flex-col'
      }`}
    >
      {ad.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-provided https image
        <img
          src={ad.image_url}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className={banner ? 'h-14 w-24 shrink-0 rounded-lg object-cover' : 'aspect-[16/9] w-full object-cover'}
        />
      ) : null}
      <span className={`min-w-0 flex-1 ${banner ? '' : 'p-4'}`}>
        <span className="mb-1 inline-block rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
          {AD_LABELS[ad.label]}
        </span>
        <span className="block truncate font-semibold group-hover:text-brand-700">{ad.title}</span>
        {ad.body ? <span className="block text-sm text-muted line-clamp-2">{ad.body}</span> : null}
      </span>
    </a>
  );
}

async function AdSlotInner({ slot, className }: { slot: AdSlotId; className?: string }) {
  const ads = await loadAds(slot, slot === 'popup' ? 1 : 2);
  if (ads.length === 0) return null;
  if (slot === 'popup') return <AdPopup ad={ads[0]} />;
  const variant = SLOT_VARIANT[slot];
  return (
    <aside aria-label="Sponsor ve destekçiler" className={className}>
      <div className={variant === 'banner' ? 'grid gap-3 md:grid-cols-2' : 'grid gap-3'}>
        {ads.map((ad) => (
          <AdCard key={ad.id} ad={ad} variant={variant} />
        ))}
      </div>
    </aside>
  );
}

/** Renders nothing when the slot is empty, so pages look the same until an admin fills it. */
export function AdSlot({ slot, className }: { slot: AdSlotId; className?: string }) {
  return (
    <Suspense fallback={null}>
      <AdSlotInner slot={slot} className={className} />
    </Suspense>
  );
}
