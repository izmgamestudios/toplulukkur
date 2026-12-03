// src/app/c/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SLUG_PATTERN } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { JoinForm } from './join-form';

export default function PublicCommunityPage({ params }: PageProps<'/c/[slug]'>) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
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
    .select('name, slug, description')
    .eq('slug', slug)
    .eq('is_public', true)
    .maybeSingle();

  if (!community) notFound();

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <section>
        <p className="text-sm font-semibold text-brand-700">Topluluk Kur ile kuruldu</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">{community.name}</h1>
        {community.description ? (
          <p className="mt-4 whitespace-pre-line text-lg text-muted">{community.description}</p>
        ) : null}
      </section>
      <aside className="h-fit rounded-2xl border border-line bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Topluluğa katıl</h2>
        <JoinForm slug={community.slug} communityName={community.name} />
      </aside>
    </div>
  );
}
