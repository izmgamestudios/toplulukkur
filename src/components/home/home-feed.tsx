// src/components/home/home-feed.tsx
import type { MapPoint } from '@/components/map/link-map';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { FeedExplorer, placeLabel, type FeedCard } from './feed-explorer';

const SCOPE_ORDER: LinkScope[] = ['local', 'national', 'international'];

/** Server part of the home feed: public communities + their approved links (RLS: anon-readable). */
export async function HomeFeed() {
  if (!hasSupabaseEnv()) return <FeedExplorer cards={[]} points={[]} />;

  const supabase = await createSupabaseServerClient();
  const [communitiesResult, linksResult] = await Promise.all([
    supabase.from('communities').select('id, slug, name, description, cover_url, verified, created_at').eq('is_public', true).order('created_at', { ascending: false }).limit(60),
    supabase.from('community_links').select('id, community_id, type, title, scope, country_code, city, lat, lng').eq('status', 'approved').limit(500),
  ]);

  if (communitiesResult.error) console.error('[HomeFeed]', communitiesResult.error.code, communitiesResult.error.message);

  const communities = communitiesResult.data ?? [];
  const links = linksResult.data ?? [];
  const byCommunity = new Map(communities.map((c) => [c.id, c]));

  const cards: FeedCard[] = communities.map((c) => {
    const own = links.filter((l) => l.community_id === c.id);
    const scopes = SCOPE_ORDER.filter((s) => own.some((l) => l.scope === s));
    const first = own.find((l) => l.scope === scopes[0]);
    return {
      slug: c.slug,
      name: c.name,
      description: c.description,
      coverUrl: c.cover_url,
      verified: c.verified,
      scopes,
      place: first ? placeLabel(first.scope, first.country_code, first.city) : null,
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

  return <FeedExplorer cards={cards} points={points} />;
}
