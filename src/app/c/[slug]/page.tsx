// src/app/c/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PublicLinkList, type PublicLink } from '@/components/public-link-list';
import { SLUG_PATTERN } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/time';
import { JoinForm } from './join-form';

export default function PublicCommunityPage({ params }: PageProps<'/c/[slug]'>) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-14">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <PublicCommunity params={params} />
      </Suspense>
    </main>
  );
}

async function PublicCommunity({ params }: { params: PageProps<'/c/[slug]'>['params'] }) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase
    .from('communities')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .eq('is_public', true)
    .maybeSingle();

  if (!community) notFound();

  const nowIso = new Date().toISOString();
  const [linksResult, eventsResult] = await Promise.all([
    supabase
      .from('community_links')
      .select('id, type, title, scope, country_code, city')
      .eq('community_id', community.id)
      .eq('status', 'approved')
      .order('scope')
      .order('created_at'),
    supabase
      .from('events')
      .select('id, title, starts_at, mode, location')
      .eq('community_id', community.id)
      .gte('starts_at', nowIso)
      .order('starts_at')
      .limit(5),
  ]);

  const links: PublicLink[] = linksResult.data ?? [];
  const events = eventsResult.data ?? [];

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <div className="space-y-10">
        <section>
          <p className="text-sm font-semibold text-brand-700">Topluluk Kur ile kuruldu</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">{community.name}</h1>
          {community.description ? (
            <p className="mt-4 whitespace-pre-line text-lg text-muted">{community.description}</p>
          ) : null}
        </section>

        {links.length > 0 ? (
          <section aria-labelledby="links-title">
            <h2 id="links-title" className="mb-3 text-lg font-semibold">
              Bize buradan ulaş
            </h2>
            <PublicLinkList links={links} />
            <p className="mt-2 text-xs text-muted">Linkler Topluluk Kur ekibi tarafından onaylanmıştır.</p>
          </section>
        ) : null}

        {events.length > 0 ? (
          <section aria-labelledby="events-title">
            <h2 id="events-title" className="mb-3 text-lg font-semibold">
              Yaklaşan etkinlikler
            </h2>
            <ul className="space-y-3">
              {events.map((event) => (
                <li key={event.id} className="rounded-2xl border border-line bg-white p-4">
                  <p className="text-sm font-medium text-brand-700">{formatDateTime(event.starts_at)}</p>
                  <p className="font-semibold">{event.title}</p>
                  {event.location ? <p className="text-sm text-muted">{event.location}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="h-fit rounded-2xl border border-line bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Topluluğa katıl</h2>
        <JoinForm slug={community.slug} communityName={community.name} />
      </aside>
    </div>
  );
}
