// src/app/harita/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import type { MapPoint } from '@/components/map/link-map';
import { MapExplorer } from '@/components/map/map-explorer';
import { SetupPending } from '@/components/setup-pending';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Topluluk haritası',
  description: 'Yakınındaki toplulukları OpenStreetMap haritasında keşfet: buluşma yerleri, gruplar ve başvuru formları.',
};

export default function MapPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Topluluk haritası</h1>
          <p className="mt-2 max-w-2xl text-muted">
            Onaylı tüm topluluklar ve yerel buluşma noktaları. Ulusal ve uluslararası kanallar için{' '}
            <Link href="/linkler" className="text-brand-700 underline">
              link dizinine
            </Link>{' '}
            bak.
          </p>
        </div>
      </div>
      <div className="mt-6">
        <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
          <MapData />
        </Suspense>
      </div>
    </main>
  );
}

async function MapData() {
  if (!hasSupabaseEnv()) return <SetupPending what="Topluluk haritası" />;
  const supabase = await createSupabaseServerClient();
  const [{ data, error }, { data: communities, error: cError }] = await Promise.all([
    supabase
      .from('community_links')
      .select('id, type, title, city, lat, lng, communities(name, slug)')
      .eq('status', 'approved')
      .not('lat', 'is', null)
      .limit(1000),
    // RLS returns only listed (approved + public) communities to visitors.
    supabase.from('communities').select('id, slug, name, city, lat, lng').eq('is_public', true).not('lat', 'is', null).limit(2000),
  ]);

  if (error) console.error('[MapData]', error.code, error.message);
  if (cError) console.error('[MapData:communities]', cError.code, cError.message);

  const communityPoints: MapPoint[] = (communities ?? [])
    .filter((c): c is typeof c & { lat: number; lng: number } => c.lat !== null && c.lng !== null)
    .map((c) => ({
      id: c.id,
      lat: c.lat,
      lng: c.lng,
      title: c.name,
      type: 'community',
      city: c.city,
      communityName: c.name,
      communitySlug: c.slug,
    }));

  const linkPoints: MapPoint[] = (data ?? [])
    .filter((row): row is typeof row & { lat: number; lng: number } => row.lat !== null && row.lng !== null)
    .map((row) => ({
      id: row.id,
      lat: row.lat,
      lng: row.lng,
      title: row.title,
      type: row.type,
      city: row.city,
      communityName: row.communities?.name ?? null,
      communitySlug: row.communities?.slug ?? null,
    }));

  const points = [...communityPoints, ...linkPoints];

  if (points.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
        Haritada henüz konumlu bir topluluk yok. Kurucular profil sekmesinden konum ekleyince burada görünür.
      </p>
    );
  }

  return <MapExplorer points={points} />;
}
