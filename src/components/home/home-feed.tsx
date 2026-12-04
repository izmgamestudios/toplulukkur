// src/components/home/home-feed.tsx
import type { MapPoint } from '@/components/map/link-map';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { placeLabel } from '@/lib/place';
import { FeedExplorer, type FeedCard } from './feed-explorer';

const SCOPE_ORDER: LinkScope[] = ['local', 'national', 'international'];

/** Server part of the home feed: public communities + their approved links (RLS: anon-readable). */
export async function HomeFeed() {
  if (!hasSupabaseEnv()) return <FeedExplorer cards={[]} points={[]} />;

  const supabase = await createSupabaseServerClient();
  const [communitiesResult, linksResult] = await Promise.all([
    supabase.from('communities').select('id, slug, name, description, cover_url, verified, is_official, city, country_code, lat, lng, created_at').eq('is_public', true).order('is_official').order('created_at', { ascending: false }).limit(60),
    supabase.from('community_links').select('id, community_id, type, title, scope, country_code, city, lat, lng').eq('status', 'approved').limit(500),
  ]);

  if (communitiesResult.error) console.error('[HomeFeed]', communitiesResult.error.code, communitiesResult.error.message);

  const communities = communitiesResult.data ?? [];
  const links = linksResult.data ?? [];
  const byCommunity = new Map(communities.map((c) => [c.id, c]));

  const cards: FeedCard[] = communities.map((c) => {
    const own = links.filter((l) => l.community_id === c.id);
    const linkScopes = SCOPE_ORDER.filter((s) => own.some((l) => l.scope === s));
    // A community with its own city/pin but no links yet still belongs under "Yerel".
    const scopes: LinkScope[] = linkScopes.length === 0 && (c.city || c.lat !== null) ? ['local'] : linkScopes;
    const first = own.find((l) => l.scope === scopes[0]);
    return {
      slug: c.slug,
      name: c.name,
      description: c.description,
      coverUrl: c.cover_url,
      verified: c.verified,
      scopes,
      place: c.city ?? (first ? placeLabel(first.scope, first.country_code, first.city) : null),
      platforms: [...new Set(own.map((l) => l.type))] as LinkType[],
    };
  });

  // Verified first, then communities with approved links: they are the ones a visitor can actually join today.
  cards.sort((a, b) => Number(b.verified) - Number(a.verified) || Number(b.scopes.length > 0) - Number(a.scopes.length > 0));

  const points: (MapPoint & { scope: LinkScope })[] = links
    .filter((l): l is typeof l & { lat: number; lng: number } => l.lat !== null && l.lng !== null)
    .map((l) => ({
      id: l.id,
      lat: l.lat,
      lng: l.lng,
      title: l.title,
      type: l.type,
      city: l.city,
      scope: l.scope,
      communityName: byCommunity.get(l.community_id)?.name ?? null,
      communitySlug: byCommunity.get(l.community_id)?.slug ?? null,
    }));

  // Communities with their own location: scope follows their links (local if none) so the filter still works.
  const communityPoints: (MapPoint & { scope: LinkScope })[] = communities
    .filter((c): c is typeof c & { lat: number; lng: number } => c.lat !== null && c.lng !== null)
    .map((c) => ({
      id: c.id,
      lat: c.lat,
      lng: c.lng,
      title: c.name,
      type: 'community' as const,
      city: c.city,
      scope: SCOPE_ORDER.find((s) => links.some((l) => l.community_id === c.id && l.scope === s)) ?? 'local',
      communityName: c.name,
      communitySlug: c.slug,
    }));

  return <FeedExplorer cards={cards} points={[...communityPoints, ...points]} />;
}
